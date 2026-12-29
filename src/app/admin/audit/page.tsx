import { requireAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

type AuditRow = { id: number; actor: string | null; table_name: string; operation: string; row_id: string | null; occurred_at: string };

export default async function AuditLogPage() {
  const { supabase } = await requireAdmin(true);
  const { data, error } = await supabase.from("admin_audit_log")
    .select("id,actor,table_name,operation,row_id,occurred_at")
    .order("occurred_at", { ascending: false }).limit(200);
  if (error) throw new Error("Unable to load the audit log. Confirm that the security migration has been applied.");
  const rows = (data || []) as AuditRow[];
  return <section className="cms-stack">
    <header><span className="eyebrow">SECURITY / ACTIVITY RECORD</span><h1>Audit log</h1><p className="muted">Latest 200 database-recorded changes. The application account can read this log but cannot edit or delete it.</p></header>
    <div className="card" style={{ overflowX: "auto", padding: 16 }}>
      {rows.length === 0 ? <p>No recorded activity yet.</p> : <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 680 }}>
        <thead><tr>{["Time", "Actor", "Table", "Action", "Record"].map(label => <th key={label} style={{ textAlign: "left", padding: 12, borderBottom: "1px solid #ddd" }}>{label}</th>)}</tr></thead>
        <tbody>{rows.map(row => <tr key={row.id}><td style={{ padding: 12, borderBottom: "1px solid #eee", whiteSpace: "nowrap" }}>{new Date(row.occurred_at).toLocaleString("en-GB")}</td><td style={{ padding: 12, borderBottom: "1px solid #eee" }}>{row.actor || "Public submission"}</td><td style={{ padding: 12, borderBottom: "1px solid #eee" }}>{row.table_name}</td><td style={{ padding: 12, borderBottom: "1px solid #eee" }}>{row.operation}</td><td style={{ padding: 12, borderBottom: "1px solid #eee" }}>{row.row_id || "—"}</td></tr>)}</tbody>
      </table>}
    </div>
  </section>;
}
