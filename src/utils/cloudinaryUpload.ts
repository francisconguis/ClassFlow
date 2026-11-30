import { isImageFile } from './officePreview';

const CLOUD_NAME = process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME || '';
const UPLOAD_PRESET = process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET || '';

export const isCloudinaryConfigured = Boolean(CLOUD_NAME && UPLOAD_PRESET);

// Cloudinary free tier max upload size is 10 MB per raw/image file
export const CLOUDINARY_MAX_BYTES = 10 * 1024 * 1024;

export interface CloudinaryUploadResult {
  url: string | null;
  error?: string;
}

/**
 * Uploads any file (PDF, PPTX, DOCX, XLSX, CSV, PNG, JPG, ZIP, etc.) directly to
 * Cloudinary using an unsigned upload preset and returns its permanent HTTPS `secure_url`.
 */
export async function uploadToCloudinary(
  uri: string,
  filename: string,
  mimeType?: string,
  webFile?: File
): Promise<CloudinaryUploadResult> {
  if (!isCloudinaryConfigured || (!uri && !webFile)) {
    return { url: null };
  }

  try {
    const fileBlob: Blob = webFile ?? (await (await fetch(uri)).blob());

    if (fileBlob.size > CLOUDINARY_MAX_BYTES) {
      const mb = (fileBlob.size / (1024 * 1024)).toFixed(1);
      return {
        url: null,
        error: `"${filename}" is ${mb} MB. Free cloud storage supports files up to 10 MB — compress the file under 10 MB or share it via "Insert link" (e.g. Google Drive).`,
      };
    }

    const resourceType = isImageFile(filename, mimeType) ? 'image' : 'raw';
    const endpoint = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/${resourceType}/upload`;

    const formData = new FormData();
    formData.append('file', fileBlob, filename);
    formData.append('upload_preset', UPLOAD_PRESET);
    formData.append('folder', 'classflow_uploads');

    const res = await fetch(endpoint, {
      method: 'POST',
      body: formData,
    });

    if (!res.ok) {
      let msg = `Cloud upload failed (HTTP ${res.status}).`;
      try {
        const errJson = (await res.json()) as { error?: { message?: string } };
        if (errJson?.error?.message) msg = errJson.error.message;
      } catch {
        // keep default
      }
      console.warn('Cloudinary upload failed:', res.status, msg);
      return { url: null, error: msg };
    }

    const json = (await res.json()) as { secure_url?: string };
    return { url: json.secure_url || null };
  } catch (err: any) {
    console.warn('Cloudinary upload error:', err);
    return { url: null, error: err?.message || 'Cloud upload error.' };
  }
}
