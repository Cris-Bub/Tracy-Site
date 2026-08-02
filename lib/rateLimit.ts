import { getDB } from "@/lib/db";

// Lightweight per-IP rate limiting backed by a single D1 table. Used to blunt
// admin-login brute force and visitor-counter spam. Deliberately FAIL-OPEN: any
// DB hiccup lets the request through rather than locking legit users out — this
// is defense-in-depth, not the primary control (a strong ADMIN_PASSWORD is).
//
// The table is created lazily (CREATE TABLE IF NOT EXISTS) so this needs no
// separate migration run against --local/--remote to start working.

let ensured = false;

async function ensureTable(db: ReturnType<typeof getDB>) {
  if (ensured) return;
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS rate_hits (
         bucket TEXT NOT NULL,
         ip_hash TEXT NOT NULL,
         created_at INTEGER NOT NULL DEFAULT (unixepoch())
       )`
    )
    .run();
  await db
    .prepare("CREATE INDEX IF NOT EXISTS idx_rate_hits ON rate_hits (bucket, ip_hash, created_at)")
    .run();
  ensured = true;
}

// Hash the visitor IP so we never store raw IPs (same approach as the board).
export async function hashIp(ip: string): Promise<string> {
  const data = new TextEncoder().encode(`${ip}::slice-hause`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 32);
}

export function clientIp(request: Request): string {
  return request.headers.get("CF-Connecting-IP") ?? "local";
}

/** True if this bucket+IP has already hit `limit` times within `windowS` seconds. */
export async function tooMany(
  request: Request,
  bucket: string,
  limit: number,
  windowS: number
): Promise<boolean> {
  try {
    const db = getDB();
    await ensureTable(db);
    const ipHash = await hashIp(clientIp(request));
    const since = Math.floor(Date.now() / 1000) - windowS;
    const row = await db
      .prepare("SELECT COUNT(*) AS n FROM rate_hits WHERE bucket = ? AND ip_hash = ? AND created_at >= ?")
      .bind(bucket, ipHash, since)
      .first<{ n: number }>();
    return (row?.n ?? 0) >= limit;
  } catch {
    return false; // fail open — never block on infra error
  }
}

/** Record one hit for this bucket+IP (and opportunistically prune old rows). */
export async function recordHit(request: Request, bucket: string): Promise<void> {
  try {
    const db = getDB();
    await ensureTable(db);
    const ipHash = await hashIp(clientIp(request));
    await db.prepare("INSERT INTO rate_hits (bucket, ip_hash) VALUES (?, ?)").bind(bucket, ipHash).run();
    // Keep the table tiny: drop anything older than a day.
    await db
      .prepare("DELETE FROM rate_hits WHERE created_at < ?")
      .bind(Math.floor(Date.now() / 1000) - 86400)
      .run();
  } catch {
    /* fail open */
  }
}
