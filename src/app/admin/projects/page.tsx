import {requireAdmin} from "@/lib/admin";import ProjectManager from "@/components/admin/project-manager";
export default async function AdminProjects(){await requireAdmin();return <><h1>Projects</h1><p className="muted">Manage project descriptions, cover photographs, galleries and publication.</p><ProjectManager/></>}
