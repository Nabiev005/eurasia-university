export const MAX_SOURCE_BYTES = 25 * 1024 * 1024;

/**
 * Сүрөттү браузерде кичирейтип (WebP/JPEG) серверге жүктөйт.
 * 5 МБ'лык телефон сүрөтү ~200–400 КБ болуп калат — база тез толбойт.
 */
export async function compressImage(file: File, maxSide: number): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas');
  ctx.fillStyle = '#ffffff'; // PNG'нин тунук жерлери JPEG'де кара болбосун
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const toBlob = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.82));
  const webp = await toBlob('image/webp');
  if (webp?.type === 'image/webp') return webp;
  const jpeg = await toBlob('image/jpeg'); // WebP'ни колдобогон эски браузерлер
  if (!jpeg) throw new Error('encode');
  return jpeg;
}

