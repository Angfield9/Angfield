import { requireAdmin } from "@/lib/admin";
import ContentManager from "@/components/admin/content-manager";
export const dynamic = "force-dynamic";

export default async function AdminProjects() {
  await requireAdmin();
  return <><h1>Projects</h1><p className="muted">Your portfolio on the homepage and the Projects page.</p><ContentManager kind="projects" /></>;
}
