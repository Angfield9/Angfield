"use server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import { isRecordTable, recordSchemas, settingsSchema, type SettingsInput } from "@/lib/schemas";

/**
 * Every change the owner makes goes through here. Each action checks the session, the owner list and the
 * authenticator code again, then checks the data. The database's own row rules are a second, separate lock.
 */
type Result<T = null> = { error: string; data: null } | { error: null; data: T };
const fail = (error: string) => ({ error, data: null });
const firstIssue = (error: z.ZodError) => {
  const issue = error.issues[0];
  return fail(issue.code === "custom" || /[A-Z].*\.$|https:/.test(issue.message) ? issue.message : `Check this field: ${issue.path.join(" ").replaceAll("_", " ")}.`);
};
/** Database messages can reveal how the site is built, so the owner sees a plain sentence and the log keeps the detail. */
function dbFailure(error: { code?: string; message: string }) {
  if (error.code === "23505") return fail("Another entry already uses this web address. Change the web address and save again.");
  console.error("Admin save failed", error.code, error.message);
  return fail("The change could not be saved. Please try again.");
}
const idSchema = z.uuid();

/** Adds a record, or updates only the fields that were sent when an id is given. */
export async function saveRecord(table: string, id: string | null, values: unknown): Promise<Result<{ id: string; number?: number }>> {
  const { supabase } = await requireAdmin();
  if (!isRecordTable(table) || (id !== null && !idSchema.safeParse(id).success)) return fail("The request was not valid.");
  const schema: z.ZodObject = recordSchemas[table];
  const parsed = (id ? schema.partial() : schema).safeParse(values);
  if (!parsed.success) return firstIssue(parsed.error);
  // An optional text field that was not sent must stay as it is, not become blank.
  const sent = Object.fromEntries(Object.entries(parsed.data).filter(([key]) => key in (values as object)));
  if (!Object.keys(sent).length) return fail("There is nothing to save.");
  if (table === "products" && sent.sale_price != null && "price" in sent && (sent.price == null || Number(sent.sale_price) >= Number(sent.price))) return fail("The sale price must be lower than the normal price.");
  const row = table === "products" || table === "projects" ? { ...sent, updated_at: new Date().toISOString() } : sent;
  const columns = table === "quotes" ? "id,number" : "id";
  const { data, error } = id
    ? await supabase.from(table).update(row).eq("id", id).select(columns).maybeSingle()
    : await supabase.from(table).insert(row).select(columns).maybeSingle();
  if (error) return dbFailure(error);
  if (!data) return fail("This entry no longer exists. Reload the page.");
  return { error: null, data: data as unknown as { id: string; number?: number } };
}

export async function deleteRecord(table: string, id: string): Promise<Result> {
  const { supabase } = await requireAdmin();
  if (!isRecordTable(table) || !idSchema.safeParse(id).success) return fail("The request was not valid.");
  const { error } = await supabase.from(table).delete().eq("id", id);
  return error ? dbFailure(error) : { error: null, data: null };
}

/** Saves a new display order. `ids` is the whole list in the order it should appear. */
export async function reorderRecords(table: string, ids: string[]): Promise<Result> {
  const { supabase } = await requireAdmin();
  const parsed = z.array(idSchema).min(1).max(500).safeParse(ids);
  if (!isRecordTable(table) || !("sort_order" in recordSchemas[table].shape) || !parsed.success) return fail("The request was not valid.");
  const { data: rows, error } = await supabase.from(table).select("id,sort_order").in("id", parsed.data);
  if (error) return dbFailure(error);
  const current = new Map((rows || []).map(r => [r.id as string, r.sort_order as number]));
  const results = await Promise.all(parsed.data.flatMap((id, i) => current.has(id) && current.get(id) !== i ? [supabase.from(table).update({ sort_order: i }).eq("id", id)] : []));
  const failed = results.find(r => r.error)?.error;
  return failed ? dbFailure(failed) : { error: null, data: null };
}

/** Saves only the settings that were sent. */
export async function saveSettings(values: SettingsInput): Promise<Result> {
  const { supabase } = await requireAdmin();
  const parsed = settingsSchema.partial().safeParse(values);
  if (!parsed.success) return firstIssue(parsed.error);
  const updated_at = new Date().toISOString();
  const rows = Object.entries(parsed.data).filter(([, value]) => value !== undefined).map(([key, value]) => ({ key, value, updated_at }));
  if (!rows.length) return fail("There is nothing to save.");
  const { error } = await supabase.from("settings").upsert(rows, { onConflict: "key" });
  return error ? dbFailure(error) : { error: null, data: null };
}

export async function adjustPrices(input: { percent: number; currency: string; round: number; category: string | null }): Promise<Result<number>> {
  const { supabase } = await requireAdmin();
  const parsed = z.object({ percent: z.number().min(-90).max(500), currency: z.string().regex(/^[A-Z]{3}$/), round: z.number().positive().max(1000000), category: idSchema.nullable() }).safeParse(input);
  if (!parsed.success) return fail("Enter a percentage between -90 and 500.");
  const { data, error } = await supabase.rpc("adjust_prices", { p_percent: parsed.data.percent, p_currency: parsed.data.currency, p_round: parsed.data.round, p_category: parsed.data.category });
  return error ? dbFailure(error) : { error: null, data: Number(data) };
}

const FOLDERS = ["products", "projects", "services", "sections", "brand"] as const;
const MAX_BYTES = 4 * 1024 * 1024;

/** Recognises an image by its first bytes. The file name and the type the browser claims are never trusted. */
function imageType(b: Uint8Array) {
  const ascii = (from: number, to: number) => String.fromCharCode(...b.subarray(from, to));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { extension: "jpg", mime: "image/jpeg" };
  if (b[0] === 0x89 && ascii(1, 4) === "PNG" && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return { extension: "png", mime: "image/png" };
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return { extension: "webp", mime: "image/webp" };
  return null;
}

/** Stores one image under a random name in the owner's own folder and returns its public address. */
export async function uploadImageAction(form: FormData): Promise<Result<string>> {
  const { supabase, user } = await requireAdmin();
  const file = form.get("file"), folder = z.enum(FOLDERS).safeParse(form.get("folder"));
  if (!(file instanceof File) || !folder.success) return fail("The request was not valid.");
  if (!file.size || file.size > MAX_BYTES) return fail("The image is too large. Use one up to 4 MB.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = imageType(bytes);
  if (!type) return fail("This file is not a JPG, PNG or WebP image.");
  const path = `${user.id}/${folder.data}/${crypto.randomUUID()}.${type.extension}`;
  const { error } = await supabase.storage.from("site-media").upload(path, bytes, { contentType: type.mime, upsert: false, cacheControl: "31536000" });
  if (error) { console.error("Image upload failed", error.message); return fail("The image could not be uploaded. Please try again."); }
  return { error: null, data: supabase.storage.from("site-media").getPublicUrl(path).data.publicUrl };
}
