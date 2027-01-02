import { NextResponse, type NextRequest } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";

/** First lock on the admin area. Every admin page and action checks the owner again on the server. */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const toLogin = (error?: string) => {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login"; url.search = error ? `?error=${error}` : "";
    return NextResponse.redirect(url);
  };
  const isLogin = pathname === "/admin/login";
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return isLogin ? NextResponse.next() : toLogin();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, { cookies: {
    getAll: () => request.cookies.getAll(),
    setAll(cookies: { name: string; value: string; options: CookieOptions }[]) {
      cookies.forEach(({ name, value }) => request.cookies.set(name, value));
      response = NextResponse.next({ request });
      cookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
    },
  } });
  const { data: { user } } = await supabase.auth.getUser();
  if (isLogin) return response;

  let denied: NextResponse | null = null;
  if (!user) denied = toLogin();
  else {
    const { data: owner } = await supabase.from("admin_users").select("user_id").eq("user_id", user.id).maybeSingle();
    if (!owner) denied = toLogin("not-authorized");
  }
  if (!denied) return response;
  // Keep any refreshed or cleared session cookies on the redirect.
  response.cookies.getAll().forEach(c => denied.cookies.set(c));
  return denied;
}
export const config = { matcher: ["/admin/:path*"] };
