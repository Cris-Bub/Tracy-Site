import { getDB } from "@/lib/db";

// Live shared message board — never cache/prerender.
export const dynamic = "force-dynamic";

const MAX_LEN = 280;
const RATE_LIMIT = 5; // max posts...
const RATE_WINDOW_S = 60; // ...per this many seconds, per IP

type Msg = {
  id: number;
  nick: string;
  body: string;
  is_pinned: number;
  is_mod: number;
  created_at: number;
};

// Most-recent 50, returned in chronological order (oldest→newest) for display.
async function listMessages(db: ReturnType<typeof getDB>) {
  const { results } = await db
    .prepare(
      `SELECT id, nick, body, is_pinned, is_mod, created_at FROM (
         SELECT id, nick, body, is_pinned, is_mod, created_at FROM messages
         WHERE status = 'visible' ORDER BY created_at DESC, id DESC LIMIT 50
       ) ORDER BY created_at ASC, id ASC`
    )
    .all<Msg>();
  return results ?? [];
}

// Hash the visitor IP so we can rate-limit without storing raw IPs.
async function hashIp(ip: string) {
  const data = new TextEncoder().encode(`${ip}::slice-hause`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 32);
}

export async function GET() {
  return Response.json({ messages: await listMessages(getDB()) });
}

export async function POST(request: Request) {
  const db = getDB();

  let data: { nick?: string; body?: string };
  try {
    data = await request.json();
  } catch {
    return Response.json({ error: "bad request" }, { status: 400 });
  }

  const nick = (data.nick ?? "").trim().slice(0, 40) || "anon";
  const body = (data.body ?? "").trim().slice(0, MAX_LEN);
  if (!body) return Response.json({ error: "say something first ✂" }, { status: 400 });

  const ip = request.headers.get("CF-Connecting-IP") ?? "local";
  const ipHash = await hashIp(ip);

  // Rate limit: how many has this IP posted in the window?
  const since = Math.floor(Date.now() / 1000) - RATE_WINDOW_S;
  const recent = await db
    .prepare("SELECT COUNT(*) AS n FROM messages WHERE ip_hash = ? AND created_at >= ?")
    .bind(ipHash, since)
    .first<{ n: number }>();
  if ((recent?.n ?? 0) >= RATE_LIMIT) {
    return Response.json({ error: "slow down — too many msgs ✂" }, { status: 429 });
  }

  await db
    .prepare("INSERT INTO messages (nick, body, ip_hash) VALUES (?, ?, ?)")
    .bind(nick, body, ipHash)
    .run();

  return Response.json({ messages: await listMessages(db) });
}
