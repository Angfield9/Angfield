import { requireAdmin } from "@/lib/admin";
import { parseHome } from "@/lib/home";
import HomeManager from "@/components/admin/home-manager";
export const dynamic = "force-dynamic";

export default async function AdminHomepage() {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("settings").select("value").eq("key", "home").maybeSingle();
  return <><h1>Homepage</h1><p className="muted">The words and figures on your homepage. Logo, phone and address are in Settings.</p><HomeManager initial={parseHome(data?.value)} /></>;
}
