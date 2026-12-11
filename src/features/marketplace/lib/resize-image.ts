/** The longest side a listing photo is stored at, in pixels. */
const MAX_SIDE = 1600;
const QUALITY = 0.85;
/** Files larger than this are refused before any work is done. */
export const MAX_SOURCE_BYTES = 25 * 1024 * 1024;

/**
 * Shrinks a photo to at most MAX_SIDE pixels on its longest side and re-encodes
 * it as JPEG. Re-encoding also drops hidden metadata such as the camera's GPS
 * location, and turns formats the API does not take into one it does.
 */
export async function resizeImage(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new Error("Choose a photo (JPEG, PNG or WebP).");
  if (file.size > MAX_SOURCE_BYTES)
    throw new Error("That photo is too large. Choose one under 25 MB.");

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("This photo could not be read. Try a JPEG or PNG.");
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser cannot prepare the photo.");
  // JPEG has no transparency: paint white behind transparent PNGs.
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", QUALITY),
  );
  if (!blob) throw new Error("This photo could not be prepared. Try another one.");
  return blob;
}
