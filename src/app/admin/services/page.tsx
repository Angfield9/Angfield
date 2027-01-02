import { requireAdmin } from "@/lib/admin";
import ContentManager from "@/components/admin/content-manager";
export const dynamic = "force-dynamic";

export default async function AdminServices() {
  await requireAdmin();
  return <><h1>Services</h1><p className="muted">The service cards on the homepage and the Services page. They are also the choices in the enquiry form.</p><ContentManager kind="services" /></>;
}
