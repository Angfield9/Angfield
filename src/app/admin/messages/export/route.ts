import { requireAdmin } from "@/lib/admin";
export const dynamic = "force-dynamic";

// A leading =, +, - or @ would run as a formula in Excel, so those cells are marked as text.
const cell = (v: unknown) => `"${String(v ?? "").replace(/^(?=[=+\-@\t\r])/, "'").replace(/"/g, '""')}"`;

export async function GET() {
  const { supabase } = await requireAdmin();
  const rows: Record<string, unknown>[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from("messages").select("*").order("created_at", { ascending: false }).order("id").range(from, from + 999);
    if (error) return new Response("The export could not be created. Please try again.", { status: 500 });
    rows.push(...data);
    if (data.length < 1000) break;
  }
  const columns = ["created_at", "name", "phone", "email", "service", "message", "status", "owner_notes"];
  const csv = "\uFEFF" + [["Received", "Name", "Phone", "Email", "Service", "Message", "Stage", "Your notes"].map(cell).join(","), ...rows.map(r => columns.map(c => cell(r[c])).join(","))].join("\r\n");
  return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="enquiries.csv"', "Cache-Control": "no-store" } });
}
