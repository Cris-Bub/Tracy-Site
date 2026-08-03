import { getDB } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Persist the order of one level of the tree — either the desktop itself
// (parent_id omitted) or the contents of a single folder. The ids are scoped to
// that level in the UPDATE so a bad payload can't reshuffle a different folder.
export async function POST(request: Request) {
  if (!(await requireAdmin(request))) return Response.json({ error: "unauthorized" }, { status: 401 });

  let data: { ids?: number[]; parent_id?: number | null };
  try {
    data = await request.json();
  } catch {
    return Response.json({ error: "bad request" }, { status: 400 });
  }

  const ids = Array.isArray(data.ids) ? data.ids.filter((n) => typeof n === "number") : [];
  if (!ids.length) return Response.json({ ok: true });

  const parentId = typeof data.parent_id === "number" ? data.parent_id : null;
  const db = getDB();
  const sql =
    parentId == null
      ? "UPDATE desktop_items SET sort_order = ? WHERE id = ? AND parent_id IS NULL"
      : "UPDATE desktop_items SET sort_order = ? WHERE id = ? AND parent_id = ?";

  await db.batch(
    ids.map((id, i) =>
      db.prepare(sql).bind(...(parentId == null ? [i, id] : [i, id, parentId])),
    ),
  );

  return Response.json({ ok: true });
}
