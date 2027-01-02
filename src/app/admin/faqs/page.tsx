import { requireAdmin } from "@/lib/admin";
import ContentManager from "@/components/admin/content-manager";
export const dynamic = "force-dynamic";

export default async function AdminFaqs() {
  await requireAdmin();
  return <><h1>Questions and answers</h1><p className="muted">Common questions on the homepage.</p><ContentManager kind="faqs" /></>;
}
