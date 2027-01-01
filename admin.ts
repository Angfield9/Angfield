import "server-only";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

/** Server-side authorization. Never rely on middleware or hidden UI alone. */
export async function requireAdmin(requireMfa = true) {
  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) redirect("/admin/login");

  const { data: allowlisted, error: allowlistError } = await supabase
    .from("admin_users").select("user_id").eq("user_id", user.id).maybeSingle();
  if (allowlistError || !allowlisted) redirect("/admin/login?error=not-authorized");

  if (requireMfa) {
    const { data: assurance, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (error || assurance?.currentLevel !== "aal2") redirect("/admin/security");
  }
  return { supabase, user };
}
