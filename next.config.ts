import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["*.ngrok-free.dev", "*.ngrok-free.app", "*.ngrok.io"],
};

export default nextConfig;

// Enables real Cloudflare bindings (env.DB / env.BUCKET) inside `next dev`,
// backed by local Miniflare state in .wrangler/state. (OpenNext adapter.)
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
initOpenNextCloudflareForDev();
