import { requireAdmin } from "@/lib/admin";
import { getCurrencySettings } from "@/lib/price";
import CurrencyManager from "@/components/admin/currency-manager";
export const dynamic = "force-dynamic";

export default async function Currencies() {
  await requireAdmin();
  return <><h1>Currencies</h1><p className="muted">Prices always show in naira first. Visitors can switch to any currency you switch on here.</p><CurrencyManager initial={await getCurrencySettings()} /></>;
}
