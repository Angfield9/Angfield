import { requireAdmin } from "@/lib/admin";
import { getCurrencySettings } from "@/lib/price";
import ProductManager from "@/components/admin/product-manager";
export const dynamic = "force-dynamic";

export default async function AdminProducts() {
  await requireAdmin();
  const { list } = await getCurrencySettings();
  return <><h1>Products</h1><p className="muted">Add, price, publish and organise your catalogue.</p><ProductManager currencies={list.map(r => r.code)} /></>;
}
