import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../config/firebase';
import { Attachment, OfficePreviewData } from '../types/classroom';

const CHUNK_SIZE = 620_000; // ~620KB chars per Firestore doc (safely under 1MB limit)
const MAX_TOTAL_CHARS = 12_000_000; // ~9MB file cap for free Firestore Spark storage

const memoryCache = new Map<string, Partial<Attachment>>();

/**
 * Stores an attachment's file data URI, docContent, and structured previewData
 * in Firestore `shared_files/{attachmentId}` (chunked if large) so ANY signed-in
 * teacher or student can preview and download the exact file on any device.
 */
export async function uploadSharedAttachmentToFirestore(att: Attachment): Promise<void> {
  if (!db || !isFirebaseConfigured) return;
  const hasPayload = Boolean(att.uri || att.docContent || att.previewData);
  if (!hasPayload) return;

  try {
    let uriStr = att.uri || '';
    // If URI is a blob: or file:// URI (e.g. native iOS/Android or large web file), convert to data: URL
    if (uriStr && !uriStr.startsWith('data:') && !/^https?:\/\//i.test(uriStr)) {
      try {
        const blob = await (await fetch(uriStr)).blob();
        if (blob.size <= 9 * 1024 * 1024) {
          uriStr = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(String(reader.result || ''));
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });
        } else {
          uriStr = '';
        }
      } catch {
        uriStr = '';
      }
    } else if (uriStr && !uriStr.startsWith('data:')) {
      uriStr = '';
    }
    const previewDataJson = att.previewData ? JSON.stringify(att.previewData) : '';
    const docContentStr = att.docContent || '';

    // Skip if raw base64 is larger than 12M chars (~9MB) to avoid excessive Firestore writes
    const safeUri = uriStr.length <= MAX_TOTAL_CHARS ? uriStr : '';
    const chunkCount = safeUri ? Math.ceil(safeUri.length / CHUNK_SIZE) : 0;

    // Store metadata & previewDataJson (chunk previewDataJson too if large, otherwise inline)
    const inlinePreview = previewDataJson.length <= 500_000 ? previewDataJson : '';
    const inlineDoc = docContentStr.length <= 200_000 ? docContentStr : docContentStr.slice(0, 200_000);

    await setDoc(doc(db, 'shared_files', att.id), {
      id: att.id,
      name: att.name,
      mimeType: att.mimeType || '',
      sizeBytes: att.sizeBytes || 0,
      chunkCount,
      previewDataJson: inlinePreview,
      docContent: inlineDoc,
      updatedAt: new Date().toISOString(),
    });

    for (let i = 0; i < chunkCount; i++) {
      const slice = safeUri.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
      await setDoc(doc(db, 'shared_files', att.id, 'chunks', String(i)), {
        index: i,
        data: slice,
      });
    }

    memoryCache.set(att.id, {
      uri: safeUri || att.uri,
      docContent: att.docContent,
      previewData: att.previewData,
    });
  } catch (err) {
    console.warn(`Failed to upload shared file ${att.id} to Firestore:`, err);
  }
}

/**
 * Fetches an attachment's full file data URI, docContent, and previewData from
 * Firestore `shared_files/{attachmentId}` so other users can view & download it.
 */
export async function fetchSharedAttachmentFromFirestore(
  att: Attachment
): Promise<Attachment> {
  const cached = memoryCache.get(att.id);
  if (cached) {
    return {
      ...att,
      uri: att.uri || cached.uri,
      docContent: att.docContent || cached.docContent,
      previewData: att.previewData || cached.previewData,
    };
  }

  if (!db || !isFirebaseConfigured) return att;

  try {
    const metaSnap = await getDoc(doc(db, 'shared_files', att.id));
    if (!metaSnap.exists()) return att;

    const meta = metaSnap.data() as {
      chunkCount?: number;
      previewDataJson?: string;
      docContent?: string;
    };

    let fullUri = att.uri;
    const chunkCount = meta.chunkCount || 0;
    if (!fullUri && chunkCount > 0) {
      const chunkPromises = Array.from({ length: chunkCount }, (_, i) =>
        getDoc(doc(db!, 'shared_files', att.id, 'chunks', String(i)))
      );
      const chunkSnaps = await Promise.all(chunkPromises);
      const parts = chunkSnaps.map((s) => (s.exists() ? (s.data()?.data as string) || '' : ''));
      const joined = parts.join('');
      if (joined) fullUri = joined;
    }

    let previewData: OfficePreviewData | undefined = att.previewData;
    if (!previewData && meta.previewDataJson) {
      try {
        previewData = JSON.parse(meta.previewDataJson) as OfficePreviewData;
      } catch {
        // ignore invalid json
      }
    }

    const hydrated: Attachment = {
      ...att,
      uri: fullUri,
      docContent: att.docContent || meta.docContent || undefined,
      previewData,
    };

    memoryCache.set(att.id, {
      uri: hydrated.uri,
      docContent: hydrated.docContent,
      previewData: hydrated.previewData,
    });

    return hydrated;
  } catch (err) {
    console.warn(`Failed to fetch shared file ${att.id} from Firestore:`, err);
    return att;
  }
}
