import type { NextConfig } from "next";

// Global response hardening. `frame-ancestors 'none'` + X-Frame-Options block the
// whole site (incl. /admin) from being framed for clickjacking; note this only
// governs who may frame US and does NOT affect the YouTube/Vimeo/Drive iframes the
// site itself embeds. nosniff + a conservative Referrer-Policy round it out. We do
// NOT set a full CSP here — the Y2K UI relies on inline styles and the media route
// sets its own strict per-response CSP.
const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
];

const nextConfig: NextConfig = {
  allowedDevOrigins: ["*.ngrok-free.dev", "*.ngrok-free.app", "*.ngrok.io"],
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;

// Enables real Cloudflare bindings (env.DB / env.BUCKET) inside `next dev`,
// backed by local Miniflare state in .wrangler/state. (OpenNext adapter.)
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
initOpenNextCloudflareForDev();
