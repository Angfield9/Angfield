import {requireAdmin} from "@/lib/admin";import PageManager from "@/components/admin/page-manager";
export default async function AdminPages(){await requireAdmin();return <><h1>Pages</h1><p className="muted">Manage pages, publish status, navigation order, SEO, sections and individual content items. Database RLS remains the final authority for every change.</p><PageManager/></>}
