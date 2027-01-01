import type { createClient } from "@/lib/supabase/client";

const EXTENSIONS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/**
 * Uploads an image to the public `site-media` bucket.
 * The storage policies in supabase/security-hardening.sql only accept files inside a
 * folder named after the signed-in owner's user ID, so every path must start with it.
 */
export async function uploadImage(
  db: ReturnType<typeof createClient>,
  folder: "products" | "projects" | "sections" | "brand",
  file: File,
  maxMb = 5,
): Promise<{ url: string; error: null } | { url: null; error: string }> {
  const extension = EXTENSIONS[file.type];
  if (!extension || file.size > maxMb * 1024 * 1024) return { url: null, error: `${file.name}: use JPG, PNG or WebP up to ${maxMb} MB.` };
  const { data: { user } } = await db.auth.getUser();
  if (!user) return { url: null, error: "Your session has expired. Please sign in again." };
  const path = `${user.id}/${folder}/${crypto.randomUUID()}.${extension}`;
  const { error } = await db.storage.from("site-media").upload(path, file, { contentType: file.type });
  if (error) return { url: null, error: error.message };
  return { url: db.storage.from("site-media").getPublicUrl(path).data.publicUrl, error: null };
}
