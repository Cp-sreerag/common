import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { storage, isFirebaseConfigured } from './firebase';

/**
 * Client-side image compression before uploading to Firebase Storage.
 * Targets max 1400px dimension & quality 0.82 JPEG for fast India-first uploads.
 */
export async function compressImageFile(file: File, maxDim = 1400, quality = 0.82): Promise<Blob> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') {
    return file;
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width >= height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          resolve(blob);
        },
        'image/jpeg',
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read the selected image file.'));
    };
    img.src = objectUrl;
  });
}

export async function uploadMediaFile(
  path: string,
  file: File,
  onProgress?: (pct: number) => void
): Promise<string> {
  if (!isFirebaseConfigured || !storage) {
    throw new Error('Firebase Storage is not configured in this environment.');
  }

  const isImg = file.type.startsWith('image/');
  const isVid = file.type.startsWith('video/');
  if (!isImg && !isVid) {
    throw new Error('Please choose a valid image (JPG, PNG, WebP) or video (MP4, WebM).');
  }
  if (isImg && file.size > 15 * 1024 * 1024) {
    throw new Error('Image is too large (max 15 MB before compression).');
  }
  if (isVid && file.size > 40 * 1024 * 1024) {
    throw new Error('Video is too large (max 40 MB).');
  }

  const payload = isImg ? await compressImageFile(file) : file;
  const contentType = isImg && file.type !== 'image/gif' ? 'image/jpeg' : file.type;
  const storageRef = ref(storage, path);

  return new Promise((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, payload, { contentType });
    task.on(
      'state_changed',
      (snap) => {
        if (onProgress && snap.totalBytes > 0) {
          onProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100));
        }
      },
      (err) => {
        if (err.code === 'storage/unauthorized' || err.code === 'storage/bucket-not-found') {
          reject(
            new Error(
              'Media storage is not enabled or rules are not published yet in Firebase Console. You can still post text or paste an external HTTPS image link.'
            )
          );
        } else {
          reject(new Error('Upload failed. Please check your connection and try again.'));
        }
      },
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve(url);
        } catch {
          reject(new Error('Uploaded file could not be retrieved.'));
        }
      }
    );
  });
}
