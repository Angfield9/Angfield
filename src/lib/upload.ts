import { uploadImageAction } from "@/app/admin/actions";

const TYPES = ["image/jpeg", "image/png", "image/webp"];
export const IMAGE_ACCEPT = TYPES.join(",");

/** Shrinks a photo in the browser. Redrawing it also removes hidden details such as the GPS position. */
async function resize(file: File, maxSide: number): Promise<Blob | null> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => null);
  if (!bitmap) return null;
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const encode = (type: string) => new Promise<Blob | null>(done => canvas.toBlob(done, type, 0.85));
  const webp = await encode("image/webp");
  // Some browsers cannot write WebP and return a PNG, which is large for photos.
  return webp?.type === "image/webp" || file.type !== "image/jpeg" ? webp : encode("image/jpeg");
}

/** Checks, shrinks and uploads one image. The server checks it again before storing it. */
export async function uploadImage(folder: "products" | "projects" | "services" | "sections" | "brand", file: File): Promise<{ url: string; error: null } | { url: null; error: string }> {
  const bad = (error: string) => ({ url: null, error: `${file.name}: ${error}` });
  if (!TYPES.includes(file.type)) return bad("use a JPG, PNG or WebP image.");
  if (file.size > 25 * 1024 * 1024) return bad("use an image up to 25 MB.");
  const image = await resize(file, folder === "brand" ? 640 : 1920);
  if (!image) return bad("this image could not be read.");
  const form = new FormData();
  form.set("file", image, "image"); form.set("folder", folder);
  const result = await uploadImageAction(form).catch(() => null);
  if (!result) return bad("the upload failed. Check your connection and try again.");
  return result.error !== null ? bad(result.error) : { url: result.data, error: null };
}
