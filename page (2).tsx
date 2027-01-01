import {requireAdmin} from "@/lib/admin";import CategoryManager from "@/components/admin/category-manager";
export default async function Categories(){await requireAdmin();return <><h1>Product Categories</h1><p className="muted">Create, rename, reorder and remove catalogue categories.</p><CategoryManager/></>}
