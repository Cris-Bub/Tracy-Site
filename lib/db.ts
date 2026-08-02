import { getCloudflareContext } from "@opennextjs/cloudflare";

// Cloudflare bindings (configured in wrangler.jsonc).
// getCloudflareContext() is SYNCHRONOUS inside route handlers / server actions on
// the Node.js runtime. In static/prerender contexts use the async form instead:
//   const { env } = await getCloudflareContext({ async: true });

/** D1 database (binding "DB"). */
export function getDB() {
  return getCloudflareContext().env.DB;
}

/** R2 bucket (binding "BUCKET"). */
export function getBucket() {
  return getCloudflareContext().env.BUCKET;
}
