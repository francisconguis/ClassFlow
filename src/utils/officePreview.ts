import JSZip from 'jszip';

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
    mime.includes('ms-excel')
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

/**
 * Extracts readable preview text from .docx, .pptx, or .xlsx files entirely client-side.
 */
export async function extractOfficePreviewText(
  input: Blob | ArrayBuffer | Uint8Array,
  filename: string
): Promise<string | undefined> {
  const lower = filename.toLowerCase();
  try {
    if (lower.endsWith('.docx')) {
      const zip = await JSZip.loadAsync(input);
      const docXml = await zip.file('word/document.xml')?.async('string');
      if (!docXml) return undefined;
      // Split by paragraphs (<w:p ...>) and extract all <w:t> text runs
      const paragraphs = docXml.split(/<w:p[\s>]/);
      const lines: string[] = [];
      for (const p of paragraphs) {
        const matches = [...p.matchAll(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g)];
        const text = matches.map((m) => decodeXmlEntities(m[1])).join('').trim();
        if (text) lines.push(text);
      }
      return lines.length > 0 ? lines.join('\n\n') : undefined;
    }

    if (lower.endsWith('.pptx')) {
      const zip = await JSZip.loadAsync(input);
      const slideNames = Object.keys(zip.files)
        .filter((k) => /^ppt\/slides\/slide\d+\.xml$/i.test(k))
        .sort((a, b) => {
          const na = parseInt(a.match(/slide(\d+)/i)?.[1] || '0', 10);
          const nb = parseInt(b.match(/slide(\d+)/i)?.[1] || '0', 10);
          return na - nb;
        });

      const slideBlocks: string[] = [];
      for (let i = 0; i < slideNames.length; i++) {
        const xml = await zip.file(slideNames[i])?.async('string');
        if (!xml) continue;
        const matches = [...xml.matchAll(/<a:t[^>]*>([\s\S]*?)<\/a:t>/g)];
        const text = matches
          .map((m) => decodeXmlEntities(m[1]).trim())
          .filter(Boolean)
          .join('\n');
        slideBlocks.push(`── Slide ${i + 1} ──\n${text || '(Visual / image slide)'}`);
      }
      return slideBlocks.length > 0 ? slideBlocks.join('\n\n') : undefined;
    }

    if (lower.endsWith('.xlsx')) {
      const zip = await JSZip.loadAsync(input);
      const sharedXml = await zip.file('xl/sharedStrings.xml')?.async('string');
      if (!sharedXml) return undefined;
      const matches = [...sharedXml.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)];
      const cells = matches
        .map((m) => decodeXmlEntities(m[1]).trim())
        .filter(Boolean)
        .slice(0, 200);
      return cells.length > 0 ? cells.join('  •  ') : undefined;
    }
  } catch {
    return undefined;
  }
  return undefined;
}
