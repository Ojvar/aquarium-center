/** Max accepted source file (before compression). */
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('image_decode'));
    };
    img.src = url;
  });
}

/**
 * Downscales an uploaded photo to a JPEG data URL that fits the storage limit
 * (images live inside the product record, so they must stay small).
 */
export async function fileToDataUrl(file: File, maxBytes: number, maxSide = 900): Promise<string> {
  if (!/^image\/(png|jpe?g|webp|gif)$/.test(file.type)) throw new Error('image_type');
  if (file.size > MAX_UPLOAD_BYTES) throw new Error('image_size');
  const img = await loadImage(file);
  let side = maxSide;
  for (let attempt = 0; attempt < 5; attempt++) {
    const scale = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('image_decode');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const url = canvas.toDataURL('image/jpeg', 0.82);
    if (url.length * 0.75 <= maxBytes) return url;
    side = Math.round(side * 0.75);
  }
  throw new Error('image_size');
}
