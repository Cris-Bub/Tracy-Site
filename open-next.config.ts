import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Minimal config. Extend later for R2 incremental cache if needed:
//   import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";
//   export default defineCloudflareConfig({ incrementalCache: r2IncrementalCache });
export default defineCloudflareConfig({});
