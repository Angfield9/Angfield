import { requireAdmin } from "@/lib/admin";
import ContentManager from "@/components/admin/content-manager";
export const dynamic = "force-dynamic";

export default async function AdminTestimonials() {
  await requireAdmin();
  return <><h1>Testimonials</h1><p className="muted">Client feedback on the homepage.</p><ContentManager kind="testimonials" /></>;
}
