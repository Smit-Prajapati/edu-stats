import { apiClient } from '@/services/api/apiClient';

interface Envelope<T> {
  data: T;
}

/** What the server hands out so the browser can upload one photo straight to Cloudinary. */
export interface SignedPhotoUpload {
  cloudName: string;
  apiKey: string;
  uploadUrl: string;
  publicId: string;
  /** Exactly the fields that were signed; they are sent back unchanged. */
  params: Record<string, string>;
  signature: string;
  expiresInSeconds: number;
}

/** Sends the file to Cloudinary with progress (fetch cannot report upload progress, XMLHttpRequest can). */
function uploadToCloudinary(upload: SignedPhotoUpload, blob: Blob, onProgress: (percent: number) => void, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    Object.entries(upload.params).forEach(([key, value]) => form.append(key, value));
    form.append('api_key', upload.apiKey);
    form.append('signature', upload.signature);
    form.append('file', blob);

    const request = new XMLHttpRequest();
    request.open('POST', upload.uploadUrl);
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    request.onload = () => {
      if (request.status >= 200 && request.status < 300) return resolve();
      let reason = '';
      try {
        reason = (JSON.parse(request.responseText) as { error?: { message?: string } }).error?.message ?? '';
      } catch {
        // not JSON: keep the generic message
      }
      reject(new Error(reason ? `The photo could not be uploaded: ${reason}` : 'The photo could not be uploaded. Please try again.'));
    };
    request.onerror = () => reject(new Error('The photo could not be uploaded. Check your connection and try again.'));
    request.onabort = () => reject(new Error('The upload was cancelled.'));
    signal?.addEventListener('abort', () => request.abort());
    request.send(form);
  });
}

/** Student photos: ask the server for a signed upload, send the picture to Cloudinary, then tell the server to keep it. */
export const studentPhotoApi = {
  async signature(studentId: string): Promise<SignedPhotoUpload> {
    const res = await apiClient.post<Envelope<SignedPhotoUpload>>(`/students/${studentId}/photo/signature`);
    return res.data.data;
  },
  upload: uploadToCloudinary,
  async save(studentId: string, publicId: string): Promise<{ photoUrl: string | null }> {
    const res = await apiClient.put<Envelope<{ photoUrl: string | null }>>(`/students/${studentId}/photo`, { publicId });
    return res.data.data;
  },
  async remove(studentId: string): Promise<{ photoUrl: string | null }> {
    const res = await apiClient.delete<Envelope<{ photoUrl: string | null }>>(`/students/${studentId}/photo`);
    return res.data.data;
  },
};
