import "./admin.css";
import type { Metadata } from "next";
import { AdminFrame } from "@/components/admin/sidebar";
export const metadata: Metadata = { title: "Owner area", robots: { index: false, follow: false, nocache: true } };
export default function AdminLayout({ children }: { children: React.ReactNode }) { return <div className="admin"><AdminFrame>{children}</AdminFrame></div>; }
