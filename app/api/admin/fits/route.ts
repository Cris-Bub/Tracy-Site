import { getDB } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Admin: add a fit row after its photo has been uploaded via
// POST /api/admin/upload/photo (which returns the r2_key to pass here).
export async function POST(request: Request) {
  if (!(await requireAdmin(request))) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  let data: { name?: string; r2_key?: string };
  try {
    data = await request.json();
  } catch {
    return Response.json({ error: "bad request" }, { status: 400 });
  }
  const name = (data.name ?? "").trim().slice(0, 60) || "new_fit";
  const r2_key = (data.r2_key ?? "").trim();
  if (!r2_key) return Response.json({ error: "missing r2_key" }, { status: 400 });

  const db = getDB();
  const count = await db.prepare("SELECT COUNT(*) AS n FROM fits").first<{ n: number }>();
  if ((count?.n ?? 0) >= 60) {
    return Response.json({ error: "60 photo limit reached" }, { status: 409 });
  }

  const max = await db.prepare("SELECT COALESCE(MAX(sort_order), -1) AS m FROM fits").first<{ m: number }>();
  const row = await db
    .prepare("INSERT INTO fits (name, r2_key, sort_order) VALUES (?, ?, ?) RETURNING id")
    .bind(name, r2_key, (max?.m ?? -1) + 1)
    .first<{ id: number }>();

  return Response.json({ id: row?.id, name, r2_key });
}
