import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { contactSchema } from "@/lib/validation";
export const runtime = "nodejs";

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(req: NextRequest) {
  // Use the Host header: behind a proxy, req.url can carry an internal host name.
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || "";
  const origin = req.headers.get("origin");
  if (!origin || (!URL.canParse(origin) || new URL(origin).host !== host)) return fail("Invalid request origin.", 403);
  if (Number(req.headers.get("content-length") || 0) > 20000) return fail("Form is too large.", 413);

  let form: FormData;
  try { form = await req.formData(); } catch { return fail("Invalid form submission.", 400); }
  const parsed = contactSchema.safeParse(Object.fromEntries(form.entries()));
  if (!parsed.success) return fail("Please check the form fields and try again.", 400);
  const data = parsed.data;
  // Only bots fill in the hidden "website" field. Accept quietly and store nothing.
  if (data.website) return NextResponse.json({ ok: true });

  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return fail("Contact form verification is not configured.", 503);
  let verdict: { success?: boolean; hostname?: string };
  try {
    const verify = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ secret, response: data.turnstileToken }), cache: "no-store" });
    if (!verify.ok) throw new Error(`siteverify returned ${verify.status}`);
    verdict = await verify.json();
  } catch { return fail("Verification service unavailable.", 503); }
  if (verdict.success !== true || verdict.hostname !== host.replace(/:\d+$/, "")) return fail("Verification failed.", 400);

  const db = await createClient();
  const { error } = await db.from("messages").insert({ name: data.name, phone: data.phone, email: data.email || null, service: data.service || null, message: data.message });
  if (error?.code === "PT429") return fail("We are receiving a lot of messages right now. Please try again in ten minutes, or call us.", 429);
  if (error) return fail("Could not save message.", 500);
  return NextResponse.json({ ok: true });
}
