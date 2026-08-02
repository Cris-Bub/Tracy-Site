import { getBucket, getDB } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function PUT(request: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!(await requireAdmin(request))) return Response.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  let data: { title?: string; artist?: string; is_active?: boolean };
  try {
    data = await request.json();
  } catch {
    return Response.json({ error: "bad request" }, { status: 400 });
  }

  const sets: string[] = [];
  const binds: unknown[] = [];
  if (typeof data.title === "string") { sets.push("title = ?"); binds.push(data.title.trim().slice(0, 120) || "untitled"); }
  if (typeof data.artist === "string") { sets.push("artist = ?"); binds.push(data.artist.trim().slice(0, 80) || "tracy"); }
  if (typeof data.is_active === "boolean") { sets.push("is_active = ?"); binds.push(data.is_active ? 1 : 0); }
  if (!sets.length) return Response.json({ ok: true });

  binds.push(id);
  await getDB().prepare(`UPDATE songs SET ${sets.join(", ")} WHERE id = ?`).bind(...binds).run();
  return Response.json({ ok: true });
}

export async function DELETE(request: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!(await requireAdmin(request))) return Response.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  const db = getDB();
  const row = await db.prepare("SELECT r2_key FROM songs WHERE id = ?").bind(id).first<{ r2_key: string }>();
  await db.prepare("DELETE FROM songs WHERE id = ?").bind(id).run();
  if (row?.r2_key) {
    await getBucket().delete(row.r2_key).catch(() => {});
    await db.prepare("DELETE FROM media WHERE r2_key = ?").bind(row.r2_key).run();
  }
  return Response.json({ ok: true });
}
