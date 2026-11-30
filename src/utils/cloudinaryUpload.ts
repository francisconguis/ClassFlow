import { isImageFile } from './officePreview';

const CLOUD_NAME = process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME || '';
const UPLOAD_PRESET = process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET || '';

export const isCloudinaryConfigured = Boolean(CLOUD_NAME && UPLOAD_PRESET);

/**
 * Uploads any file (PDF, PPTX, DOCX, XLSX, CSV, PNG, JPG, ZIP, etc.) directly to
 * Cloudinary using an unsigned upload preset and returns its permanent HTTPS `secure_url`.
 * Images use `/image/upload`; documents & binaries use `/raw/upload` so extensions stay intact
 * for Microsoft Office Online viewer and direct downloads.
 */
export async function uploadToCloudinary(
  uri: string,
  filename: string,
  mimeType?: string
): Promise<string | null> {
  if (!isCloudinaryConfigured || !uri) return null;

  try {
    const resourceType = isImageFile(filename, mimeType) ? 'image' : 'raw';
    const endpoint = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/${resourceType}/upload`;

    const response = await fetch(uri);
    const blob = await response.blob();

    const formData = new FormData();
    formData.append('file', blob, filename);
    formData.append('upload_preset', UPLOAD_PRESET);
    formData.append('folder', 'classflow_uploads');

    const res = await fetch(endpoint, {
      method: 'POST',
      body: formData,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      console.warn('Cloudinary upload failed:', res.status, errText);
      return null;
    }

    const json = (await res.json()) as { secure_url?: string };
    return json.secure_url || null;
  } catch (err) {
    console.warn('Cloudinary upload error:', err);
    return null;
  }
}
