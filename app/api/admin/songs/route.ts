import { getDB } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Admin: add a song row after its audio file has been uploaded via
// POST /api/admin/upload/audio (which returns the r2_key to pass here).
export async function POST(request: Request) {
  if (!(await requireAdmin(request))) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  let data: { title?: string; artist?: string; r2_key?: string; duration_s?: number };
  try {
    data = await request.json();
  } catch {
    return Response.json({ error: "bad request" }, { status: 400 });
  }
  const title = (data.title ?? "").trim().slice(0, 120) || "untitled";
  const artist = (data.artist ?? "").trim().slice(0, 80) || "tracy";
  const r2_key = (data.r2_key ?? "").trim();
  if (!r2_key) return Response.json({ error: "missing r2_key" }, { status: 400 });

  const db = getDB();
  const count = await db.prepare("SELECT COUNT(*) AS n FROM songs").first<{ n: number }>();
  if ((count?.n ?? 0) >= 24) {
    return Response.json({ error: "24 song limit reached" }, { status: 409 });
  }

  const duration_s = typeof data.duration_s === "number" && Number.isFinite(data.duration_s)
    ? Math.round(data.duration_s) : null;
  const duration = duration_s ? `${Math.floor(duration_s / 60)}:${String(duration_s % 60).padStart(2, "0")}` : null;

  const max = await db.prepare("SELECT COALESCE(MAX(sort_order), -1) AS m FROM songs").first<{ m: number }>();
  const row = await db
    .prepare("INSERT INTO songs (title, artist, r2_key, duration, duration_s, sort_order) VALUES (?, ?, ?, ?, ?, ?) RETURNING id")
    .bind(title, artist, r2_key, duration, duration_s, (max?.m ?? -1) + 1)
    .first<{ id: number }>();

  return Response.json({ id: row?.id, title, artist, r2_key, duration, duration_s });
}
