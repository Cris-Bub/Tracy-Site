import { getDB } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!(await requireAdmin(request))) return Response.json({ error: "unauthorized" }, { status: 401 });
  let data: { ids?: number[] };
  try {
    data = await request.json();
  } catch {
    return Response.json({ error: "bad request" }, { status: 400 });
  }
  const ids = Array.isArray(data.ids) ? data.ids : [];
  const db = getDB();
  const stmts = ids.map((id, i) => db.prepare("UPDATE songs SET sort_order = ? WHERE id = ?").bind(i, id));
  if (stmts.length) await db.batch(stmts);
  return Response.json({ ok: true });
}
