import { getBucket, getDB } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function PUT(request: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!(await requireAdmin(request))) return Response.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  let data: { name?: string; r2_key?: string; is_active?: boolean };
  try {
    data = await request.json();
  } catch {
    return Response.json({ error: "bad request" }, { status: 400 });
  }

  const db = getDB();

  // If replacing the photo, remember the old key so we can clean it up after —
  // but ONLY if it's an R2-managed key, never a seeded "/assets/..." path.
  let oldKey: string | null = null;
  if (typeof data.r2_key === "string" && data.r2_key) {
    const row = await db.prepare("SELECT r2_key FROM fits WHERE id = ?").bind(id).first<{ r2_key: string }>();
    oldKey = row?.r2_key ?? null;
  }

  const sets: string[] = [];
  const binds: unknown[] = [];
  if (typeof data.name === "string") { sets.push("name = ?"); binds.push(data.name.trim().slice(0, 60) || "fit"); }
  if (typeof data.r2_key === "string" && data.r2_key) { sets.push("r2_key = ?"); binds.push(data.r2_key); }
  if (typeof data.is_active === "boolean") { sets.push("is_active = ?"); binds.push(data.is_active ? 1 : 0); }
  if (sets.length) {
    binds.push(id);
    await db.prepare(`UPDATE fits SET ${sets.join(", ")} WHERE id = ?`).bind(...binds).run();
  }

  if (oldKey && !oldKey.startsWith("/")) {
    await getBucket().delete(oldKey).catch(() => {});
    await db.prepare("DELETE FROM media WHERE r2_key = ?").bind(oldKey).run();
  }

  return Response.json({ ok: true });
}

export async function DELETE(request: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!(await requireAdmin(request))) return Response.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  const db = getDB();
  const row = await db.prepare("SELECT r2_key FROM fits WHERE id = ?").bind(id).first<{ r2_key: string }>();
  await db.prepare("DELETE FROM fits WHERE id = ?").bind(id).run();
  if (row?.r2_key && !row.r2_key.startsWith("/")) {
    await getBucket().delete(row.r2_key).catch(() => {});
    await db.prepare("DELETE FROM media WHERE r2_key = ?").bind(row.r2_key).run();
  }
  return Response.json({ ok: true });
}
