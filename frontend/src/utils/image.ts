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


/**
 * Колдун же мөөрдүн сүрөтү: ак кагаздын фонун тунук кылып, PNG/WebP (тунуктук сакталат) кайтарат.
 * Ачык пикселдер толук тунук, орто түстөгүлөрү жарым-жартылай — сызыктын четтери тегиз калат.
 */
export async function prepareSignatureImage(file: File, maxSide = 900, removeBackground = true): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('canvas');
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  if (removeBackground) {
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const px = img.data;
    const HI = 215; // мындан ачык — фон
    const LO = 150; // мындан күңүрт — толук сыя
    for (let i = 0; i < px.length; i += 4) {
      const lum = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
      if (lum >= HI) px[i + 3] = 0;
      else if (lum > LO) px[i + 3] = Math.round((px[i + 3] * (HI - lum)) / (HI - LO));
    }
    ctx.putImageData(img, 0, 0);
  }

  const toBlob = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.92));
  const webp = await toBlob('image/webp');
  if (webp?.type === 'image/webp') return webp;
  const png = await toBlob('image/png');
  if (!png) throw new Error('encode');
  return png;
}
