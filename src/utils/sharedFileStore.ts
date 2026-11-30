import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../config/firebase';
import { Attachment, OfficePreviewData } from '../types/classroom';
import { isCloudinaryConfigured, uploadToCloudinary } from './cloudinaryUpload';
import { isSupabaseStorageConfigured, uploadToSupabaseStorage } from './supabaseStorage';

const CHUNK_SIZE = 620_000; // ~620KB chars per Firestore doc (safely under 1MB limit)
const MAX_TOTAL_CHARS = 12_000_000; // ~9MB file cap for free Firestore Spark storage

const memoryCache = new Map<string, Partial<Attachment>>();

/**
 * Uploads an attachment to Cloudinary (if configured, returning a permanent HTTPS URL
 * that supports large files & Microsoft PowerPoint Online viewer) and saves metadata +
 * previewData in Firestore `shared_files/{attachmentId}`.
 * Falls back to chunked Firestore storage when Cloudinary is not configured.
 */
export async function uploadSharedAttachmentToFirestore(
  att: Attachment
): Promise<string | null> {
  if (!db || !isFirebaseConfigured) return null;
  const hasPayload = Boolean(att.uri || att.url || att.docContent || att.previewData);
  if (!hasPayload) return null;

  try {
    let cloudUrl = att.url && /^https?:\/\//i.test(att.url) ? att.url : '';

    // 1. Prefer Supabase Storage (up to 50MB/file), then Cloudinary (up to 10MB/file)
    if (!cloudUrl && isSupabaseStorageConfigured && att.uri) {
      const uploaded = await uploadToSupabaseStorage(att.uri, att.name, att.mimeType);
      if (uploaded.url) {
        cloudUrl = uploaded.url;
      }
    }
    if (!cloudUrl && isCloudinaryConfigured && att.uri) {
      const uploaded = await uploadToCloudinary(att.uri, att.name, att.mimeType);
      if (uploaded.url) {
        cloudUrl = uploaded.url;
      }
    }

    const previewDataJson = att.previewData ? JSON.stringify(att.previewData) : '';
    const docContentStr = att.docContent || '';
    const inlinePreview = previewDataJson.length <= 500_000 ? previewDataJson : '';
    const inlineDoc =
      docContentStr.length <= 200_000 ? docContentStr : docContentStr.slice(0, 200_000);

    // If Cloudinary succeeded, store lightweight pointer in shared_files (0 chunks needed!)
    if (cloudUrl) {
      await setDoc(doc(db, 'shared_files', att.id), {
        id: att.id,
        name: att.name,
        mimeType: att.mimeType || '',
        sizeBytes: att.sizeBytes || 0,
        url: cloudUrl,
        chunkCount: 0,
        previewDataJson: inlinePreview,
        docContent: inlineDoc,
        updatedAt: new Date().toISOString(),
      });

      memoryCache.set(att.id, {
        url: cloudUrl,
        uri: att.uri,
        docContent: att.docContent,
        previewData: att.previewData,
      });
      return cloudUrl;
    }

    // 2. Fallback: chunked Firestore storage (up to ~9MB) when Cloudinary is not configured
    let uriStr = att.uri || '';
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

    const safeUri = uriStr.length <= MAX_TOTAL_CHARS ? uriStr : '';
    const chunkCount = safeUri ? Math.ceil(safeUri.length / CHUNK_SIZE) : 0;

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
    return null;
  } catch (err) {
    console.warn(`Failed to upload shared file ${att.id}:`, err);
    return null;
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
      url: att.url || cached.url,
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
      url?: string;
      chunkCount?: number;
      previewDataJson?: string;
      docContent?: string;
    };

    let fullUri = att.uri;
    const chunkCount = meta.chunkCount || 0;
    if (!meta.url && !fullUri && chunkCount > 0) {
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
      url: att.url || meta.url || undefined,
      uri: fullUri,
      docContent: att.docContent || meta.docContent || undefined,
      previewData,
    };

    memoryCache.set(att.id, {
      url: hydrated.url,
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
