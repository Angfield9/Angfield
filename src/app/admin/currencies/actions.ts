"use server";
import { requireAdmin } from "@/lib/admin";
import { downloadRates, type LiveRates } from "@/lib/rates";

export async function fetchLatestRates(): Promise<LiveRates | null> {
  await requireAdmin();
  try { return await downloadRates(); } catch { return null; }
}
