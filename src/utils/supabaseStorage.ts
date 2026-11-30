const SUPABASE_URL = (process.env.EXPO_PUBLIC_SUPABASE_URL || '').replace(/\/+$/, '');
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';
const SUPABASE_BUCKET = process.env.EXPO_PUBLIC_SUPABASE_BUCKET || 'classflow-files';

export const isSupabaseStorageConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

// Supabase free tier supports up to 50 MB per uploaded file
export const SUPABASE_MAX_BYTES = 50 * 1024 * 1024;

export interface SupabaseUploadResult {
  url: string | null;
  error?: string;
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_');
}

/**
 * Uploads any file (up to 50 MB) directly to a public Supabase Storage bucket
 * using the Supabase Storage REST API and returns its permanent public HTTPS URL.
 */
export async function uploadToSupabaseStorage(
  uri: string,
  filename: string,
  mimeType?: string,
  webFile?: File
): Promise<SupabaseUploadResult> {
  if (!isSupabaseStorageConfigured || (!uri && !webFile)) {
    return { url: null };
  }

  try {
    const fileBlob: Blob = webFile ?? (await (await fetch(uri)).blob());

    if (fileBlob.size > SUPABASE_MAX_BYTES) {
      const mb = (fileBlob.size / (1024 * 1024)).toFixed(1);
      return {
        url: null,
        error: `"${filename}" is ${mb} MB. Supabase free storage supports up to 50 MB per file — compress it under 50 MB or attach a Google Drive link via "Insert link".`,
      };
    }

    const safeName = sanitizeFilename(filename || 'file');
    const objectPath = `uploads/${Date.now()}_${Math.random().toString(36).slice(2, 7)}_${safeName}`;
    const uploadEndpoint = `${SUPABASE_URL}/storage/v1/object/${SUPABASE_BUCKET}/${objectPath}`;

    const res = await fetch(uploadEndpoint, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': mimeType || fileBlob.type || 'application/octet-stream',
        'x-upsert': 'true',
      },
      body: fileBlob,
    });

    if (!res.ok) {
      let msg = `Supabase upload failed (HTTP ${res.status}).`;
      try {
        const errJson = (await res.json()) as { message?: string; error?: string };
        if (errJson?.message || errJson?.error) {
          msg = errJson.message || errJson.error || msg;
        }
      } catch {
        // keep default
      }
      console.warn('Supabase Storage upload failed:', res.status, msg);
      return { url: null, error: msg };
    }

    const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/${SUPABASE_BUCKET}/${objectPath}`;
    return { url: publicUrl };
  } catch (err: any) {
    console.warn('Supabase Storage upload error:', err);
    return { url: null, error: err?.message || 'Supabase Storage upload error.' };
  }
}
