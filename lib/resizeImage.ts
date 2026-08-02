// Resize an image File to a max long-edge of `maxEdge` px (preserving aspect
// ratio) before upload. PNGs stay PNG (keeps transparency — e.g. the boot
// logo); everything else becomes JPEG at `quality`. Never upscales.
export async function resizeImage(file: File, maxEdge = 1600, quality = 0.8): Promise<Blob> {
  if (!file.type.startsWith('image/')) throw new Error('not an image file');
  const keepPng = file.type === 'image/png';

  let width: number;
  let height: number;
  let source: CanvasImageSource;
  let cleanup = () => {};

  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions);
    width = bitmap.width;
    height = bitmap.height;
    source = bitmap;
    cleanup = () => bitmap.close();
  } else {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('image decode failed'));
        el.src = url;
      });
      width = img.naturalWidth;
      height = img.naturalHeight;
      source = img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  const longEdge = Math.max(width, height);
  const scale = longEdge > maxEdge ? maxEdge / longEdge : 1;
  const targetW = Math.max(1, Math.round(width * scale));
  const targetH = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) { cleanup(); throw new Error('canvas unavailable'); }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, targetW, targetH);
  cleanup();

  const blob = await new Promise<Blob | null>((resolve) =>
    keepPng ? canvas.toBlob(resolve, 'image/png') : canvas.toBlob(resolve, 'image/jpeg', quality)
  );
  if (!blob) throw new Error('image encode failed');
  return blob;
}
