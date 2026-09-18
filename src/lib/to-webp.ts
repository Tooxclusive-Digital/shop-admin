/**
 * Formats that must pass through untouched.
 *
 * SVG is vector — rasterising it to WebP fixes it at one size and loses
 * the reason to use it. GIF may be animated, and createImageBitmap
 * keeps only the first frame, so converting silently drops the
 * animation. Neither is worth the bytes saved.
 */
const PASS_THROUGH = ["image/webp", "image/svg+xml", "image/gif"];

export async function toWebP(file: File, quality = 0.82): Promise<File> {
  if (PASS_THROUGH.includes(file.type)) return file;

  // A conversion failure must not block the upload — better a JPEG than
  // a dropped image. Callers treat the return as "the file to upload".
  try {
    return await convert(file, quality);
  } catch {
    return file;
  }
}

async function convert(file: File, quality: number): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) return reject(new Error("WebP conversion failed"));
        const name = file.name.replace(/\.[^.]+$/, ".webp");
        resolve(new File([blob], name, { type: "image/webp" }));
      },
      "image/webp",
      quality,
    );
  });
}
