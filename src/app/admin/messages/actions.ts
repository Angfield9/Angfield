"use server";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin";

const confirmSchema = z.object({
  password: z.string().min(1).max(256),
  confirmation: z.string().trim().min(1).max(40),
});

async function verifyOwnerPassword(password: string) {
  const { supabase, user } = await requireAdmin(true);
  if (!user.email) throw new Error("The owner account has no email address. Contact support.");

  const verifier = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } },
  );
  const { data, error } = await verifier.auth.signInWithPassword({ email: user.email, password });
  if (error || data.user?.id !== user.id) throw new Error("Password verification failed. No enquiries were deleted.");
  return { supabase, user };
}

export async function markEnquiryRead(formData: FormData) {
  const id = z.string().uuid().safeParse(formData.get("id"));
  if (!id.success) redirect("/admin/messages?status=invalid");
  const { supabase } = await requireAdmin(true);
  const { error } = await supabase.from("messages").update({ is_read: formData.get("read") !== "false" }).eq("id", id.data);
  if (error) redirect("/admin/messages?status=error");
  revalidatePath("/admin/messages");
  redirect("/admin/messages?status=updated");
}

/** Saves the follow-up stage and the owner's private notes, and marks the enquiry as read. */
export async function updateEnquiry(formData: FormData) {
  const parsed = z.object({ id: z.string().uuid(), status: z.enum(["New", "Contacted", "Quoted", "Won", "Lost"]), notes: z.string().max(5000) }).safeParse({
    id: formData.get("id"), status: formData.get("status"), notes: formData.get("notes"),
  });
  if (!parsed.success) redirect("/admin/messages?status=invalid");
  const { supabase } = await requireAdmin(true);
  const { error } = await supabase.from("messages").update({ status: parsed.data.status, owner_notes: parsed.data.notes.trim() || null, is_read: true }).eq("id", parsed.data.id);
  if (error) redirect("/admin/messages?status=error");
  revalidatePath("/admin/messages");
  redirect("/admin/messages?status=updated");
}

export async function deleteEnquiry(formData: FormData) {
  const parsed = z.object({ id: z.string().uuid(), password: z.string().min(1).max(256) }).safeParse({
    id: formData.get("id"), password: formData.get("password"),
  });
  if (!parsed.success) redirect("/admin/messages?status=invalid");
  let supabase: Awaited<ReturnType<typeof verifyOwnerPassword>>["supabase"] | undefined;
  try { ({ supabase } = await verifyOwnerPassword(parsed.data.password)); }
  catch { redirect("/admin/messages?status=reauth-failed"); }
  const { error } = await supabase!.from("messages").delete().eq("id", parsed.data.id);
  if (error) redirect("/admin/messages?status=error");
  revalidatePath("/admin/messages");
  redirect("/admin/messages?status=deleted");
}

export async function clearAllEnquiries(formData: FormData) {
  const parsed = confirmSchema.safeParse({ password: formData.get("password"), confirmation: formData.get("confirmation") });
  if (!parsed.success || parsed.data.confirmation !== "DELETE ALL ENQUIRIES") {
    redirect("/admin/messages?status=confirmation-failed");
  }
  let supabase: Awaited<ReturnType<typeof verifyOwnerPassword>>["supabase"] | undefined;
  try { ({ supabase } = await verifyOwnerPassword(parsed.data.password)); }
  catch { redirect("/admin/messages?status=reauth-failed"); }

  // The authenticated, MFA-verified server session and a fresh password check are both required.
  // The delete is executed here on the server; browser state never grants deletion authority.
  const { error } = await supabase!.from("messages").delete().not("id", "is", null);
  if (error) redirect("/admin/messages?status=error");
  revalidatePath("/admin/messages");
  redirect("/admin/messages?status=cleared");
}
