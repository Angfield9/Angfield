import "./admin.css";
import Link from "next/link";
export default function AdminLayout({children}:{children:React.ReactNode}) {
  return <div className="admin-shell"><aside className="sidebar"><h2>Owner CMS</h2><Link href="/admin">Overview</Link><Link href="/admin/pages">Pages & Sections</Link><Link href="/admin/products">Products</Link><Link href="/admin/projects">Projects</Link><Link href="/admin/categories">Categories</Link><Link href="/admin/messages">Messages</Link><Link href="/admin/quotes">Quotations</Link><Link href="/admin/currencies">Currencies</Link><Link href="/admin/audit">Audit log</Link><Link href="/admin/settings">Settings</Link><Link href="/admin/security">Account security</Link><Link href="/">View Website</Link></aside><main className="admin-main">{children}</main></div>;
}
