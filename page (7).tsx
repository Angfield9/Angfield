import {requireAdmin} from "@/lib/admin";import ProductManager from "@/components/admin/product-manager";
export default async function AdminProducts(){await requireAdmin();return <><h1>Products</h1><p className="muted">Create, update, publish, reorder and remove catalogue products. Images are stored in Supabase Storage.</p><ProductManager/></>}
