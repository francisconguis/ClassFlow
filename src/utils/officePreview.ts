import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import {
  DocPreviewBlock,
  OfficePreviewData,
  SheetPreviewItem,
  SlidePreviewItem,
} from '../types/classroom';

export function isImageFile(name?: string, mimeType?: string): boolean {
  if (mimeType && mimeType.startsWith('image/')) return true;
  const lower = (name || '').toLowerCase();
  return /\.(png|jpe?g|gif|webp|bmp|heic|svg)$/.test(lower);
}

export function isPdfFile(name?: string, mimeType?: string): boolean {
  if (mimeType === 'application/pdf') return true;
  return (name || '').toLowerCase().endsWith('.pdf');
}

export function getOfficeKind(
  name?: string,
  mimeType?: string
): 'word' | 'slides' | 'sheets' | null {
  const lower = (name || '').toLowerCase();
  const mime = (mimeType || '').toLowerCase();

  if (
    /\.(docx?|rtf)$/.test(lower) ||
    mime.includes('wordprocessingml') ||
    mime.includes('msword')
  ) {
    return 'word';
  }
  if (
    /\.(pptx?|odp)$/.test(lower) ||
    mime.includes('presentationml') ||
    mime.includes('powerpoint')
  ) {
    return 'slides';
  }
  if (
    /\.(xlsx?|csv)$/.test(lower) ||
    mime.includes('spreadsheetml') ||
    mime.includes('ms-excel') ||
    mime === 'text/csv'
  ) {
    return 'sheets';
  }
  return null;
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

async function toArrayBuffer(input: Blob | ArrayBuffer | Uint8Array): Promise<ArrayBuffer> {
  if (input instanceof ArrayBuffer) return input;
  if (input instanceof Uint8Array) {
    return input.buffer.slice(input.byteOffset, input.byteOffset + input.byteLength) as ArrayBuffer;
  }
  return await input.arrayBuffer();
}

/**
 * Extracts structured Google Classroom-style preview data for:
 * - PowerPoint (.pptx) -> slide-by-slide title & bullets
 * - Excel & CSV (.xlsx, .xls, .csv) -> multi-sheet 2D grid rows
 * - Word (.docx) -> headings & formatted paragraphs
 * Runs 100% client-side identically on iOS, Android, and Desktop Web.
 */
export async function extractOfficePreviewData(
  input: Blob | ArrayBuffer | Uint8Array,
  filename: string
): Promise<OfficePreviewData | undefined> {
  const lower = filename.toLowerCase();

  try {
    // 1. Excel (.xlsx, .xls) & CSV (.csv) via SheetJS
    if (/\.(xlsx|xls|csv)$/.test(lower)) {
      const buf = await toArrayBuffer(input);
      const workbook = XLSX.read(buf, { type: 'array' });
      const sheets: SheetPreviewItem[] = workbook.SheetNames.slice(0, 10).map((sheetName) => {
        const ws = workbook.Sheets[sheetName];
        const rawRows = XLSX.utils.sheet_to_json<any[]>(ws, {
          header: 1,
          defval: '',
          blankrows: false,
        });
        const rows = rawRows.slice(0, 200).map((r) =>
          (Array.isArray(r) ? r : [r]).slice(0, 26).map((cell) =>
            cell === null || cell === undefined ? '' : String(cell)
          )
        );
        return { name: sheetName, rows };
      });
      if (sheets.length > 0) {
        return { kind: 'spreadsheet', sheets };
      }
      return undefined;
    }

    // 2. PowerPoint (.pptx) -> Visual 16:9 Slide cards with background color & embedded images
    if (lower.endsWith('.pptx')) {
      const zip = await JSZip.loadAsync(input);
      const slideNames = Object.keys(zip.files)
        .filter((k) => /^ppt\/slides\/slide\d+\.xml$/i.test(k))
        .sort((a, b) => {
          const na = parseInt(a.match(/slide(\d+)/i)?.[1] || '0', 10);
          const nb = parseInt(b.match(/slide(\d+)/i)?.[1] || '0', 10);
          return na - nb;
        });

      const slides: SlidePreviewItem[] = [];
      for (let i = 0; i < slideNames.length; i++) {
        const slidePath = slideNames[i];
        const xml = await zip.file(slidePath)?.async('string');
        if (!xml) continue;

        // Extract slide background color if explicitly defined
        const bgMatch = xml.match(/<p:bg>[\s\S]*?<a:srgbClr\s+val="([0-9A-Fa-f]{6})"/i);
        const bgColor = bgMatch ? `#${bgMatch[1]}` : undefined;

        // Extract embedded images referenced by this slide's .rels file (up to 3 per slide)
        const images: string[] = [];
        const slideFile = slidePath.split('/').pop();
        const relsPath = `ppt/slides/_rels/${slideFile}.rels`;
        const relsXml = await zip.file(relsPath)?.async('string');
        if (relsXml) {
          const imgTargets = [
            ...relsXml.matchAll(/Target="\.\.\/media\/([^"]+\.(?:png|jpe?g|gif|webp))"/gi),
          ]
            .map((m) => m[1])
            .slice(0, 3);

          for (const mediaName of imgTargets) {
            const mediaEntry = zip.file(`ppt/media/${mediaName}`);
            if (!mediaEntry) continue;
            try {
              const base64 = await mediaEntry.async('base64');
              // Skip huge individual images (>1.2MB base64) to keep mobile smooth
              if (base64.length > 1_600_000) continue;
              const ext = mediaName.split('.').pop()?.toLowerCase() || 'png';
              const mime = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : `image/${ext}`;
              images.push(`data:${mime};base64,${base64}`);
            } catch {
              // ignore unreadable image
            }
          }
        }

        // Extract paragraphs (<a:p>) so bullet lines stay cleanly separated
        const pBlocks = xml.split(/<a:p[\s>]/);
        const lines: string[] = [];
        for (const p of pBlocks) {
          const matches = [...p.matchAll(/<a:t[^>]*>([\s\S]*?)<\/a:t>/g)];
          const text = matches.map((m) => decodeXmlEntities(m[1])).join('').trim();
          if (text) lines.push(text);
        }

        const title = lines[0] || `Slide ${i + 1}`;
        const bullets = lines.slice(1);
        slides.push({
          index: i + 1,
          title,
          bullets,
          bgColor,
          images: images.length > 0 ? images : undefined,
        });
      }

      if (slides.length > 0) {
        return { kind: 'slides', slides };
      }
      return undefined;
    }

    // 3. Word (.docx) -> Headings & paragraphs
    if (lower.endsWith('.docx')) {
      const zip = await JSZip.loadAsync(input);
      const docXml = await zip.file('word/document.xml')?.async('string');
      if (!docXml) return undefined;

      const paragraphs = docXml.split(/<w:p[\s>]/);
      const blocks: DocPreviewBlock[] = [];
      for (const p of paragraphs) {
        const matches = [...p.matchAll(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g)];
        const text = matches.map((m) => decodeXmlEntities(m[1])).join('').trim();
        if (!text) continue;
        const isHeading = /<w:pStyle[^>]+w:val="Heading/i.test(p) || /<w:pStyle[^>]+w:val="Title"/i.test(p);
        blocks.push({ type: isHeading ? 'heading' : 'paragraph', text });
      }
      if (blocks.length > 0) {
        return { kind: 'document', blocks };
      }
      return undefined;
    }
  } catch (err) {
    console.warn('Office preview extraction failed:', err);
  }
  return undefined;
}
