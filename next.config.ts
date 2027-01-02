import type { NextConfig } from "next";
// The development server needs eval() for hot reloading; production does not.
const devEval = process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "";
// Images and data may only come from this site's own Supabase project.
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin : "https://*.supabase.co";
const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Photos are shrunk in the browser first. Vercel itself stops anything above 4.5 MB.
  experimental: { serverActions: { bodySizeLimit: "4.5mb" } },
  images: { remotePatterns: [{ protocol: "https", hostname: "**.supabase.co" }] },
  async headers() {
    return [{ source: "/(.*)", headers: [
      { key: "X-Frame-Options", value: "DENY" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      { key: "Content-Security-Policy", value: `default-src 'self'; img-src 'self' data: blob: ${supabase}; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'${devEval} https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; connect-src 'self' ${supabase} ${supabase.replace(/^http/, "ws")} https://challenges.cloudflare.com; font-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self' https://wa.me` }
    ] },
    { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }, { key: "Cache-Control", value: "private, no-store" }] }];
  }
};
export default nextConfig;
