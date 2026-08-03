import { getBucket, getDB } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { isFolderColor, isSafeUrl } from "@/lib/desktopItems";

export const dynamic = "force-dynamic";

export async function PUT(request: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!(await requireAdmin(request))) return Response.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await ctx.params;

  let data: { name?: string; body?: string; r2_key?: string; style?: string; is_active?: boolean };
  try {
    data = await request.json();
  } catch {
    return Response.json({ error: "bad request" }, { status: 400 });
  }

  const db = getDB();
  const row = await db
    .prepare("SELECT kind, r2_key FROM desktop_items WHERE id = ?")
    .bind(id)
    .first<{ kind: string; r2_key: string | null }>();
  if (!row) return Response.json({ error: "not found" }, { status: 404 });

  const sets: string[] = [];
  const binds: unknown[] = [];

  if (typeof data.name === "string") {
    sets.push("name = ?");
    binds.push(data.name.trim().slice(0, 40) || "untitled");
  }
  if (typeof data.body === "string") {
    if (row.kind === "link") {
      if (!isSafeUrl(data.body)) {
        return Response.json({ error: "That needs to be a web address starting with https://" }, { status: 400 });
      }
      sets.push("body = ?");
      binds.push(data.body.trim());
    } else if (row.kind === "note") {
      sets.push("body = ?");
      binds.push(data.body.slice(0, 4000));
    }
  }
  if (typeof data.style === "string" && isFolderColor(data.style)) {
    sets.push("style = ?");
    binds.push(data.style);
  }
  if (typeof data.is_active === "boolean") {
    sets.push("is_active = ?");
    binds.push(data.is_active ? 1 : 0);
  }

  // Swapping a photo: keep the old key so its R2 object can be cleaned up after
  // the row points somewhere else. Never delete a seeded "/assets/..." path.
  let oldKey: string | null = null;
  if (typeof data.r2_key === "string" && data.r2_key && row.kind === "photo") {
    oldKey = row.r2_key;
    sets.push("r2_key = ?");
    binds.push(data.r2_key);
  }

  if (sets.length) {
    binds.push(id);
    await db.prepare(`UPDATE desktop_items SET ${sets.join(", ")} WHERE id = ?`).bind(...binds).run();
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

  // Deleting a folder takes its contents with it. The FK is ON DELETE CASCADE,
  // but the children are collected explicitly anyway — we need their R2 keys to
  // clean up the bucket, and relying on the cascade for correctness would leave
  // orphaned objects paying rent forever.
  const { results } = await db
    .prepare("SELECT id, r2_key FROM desktop_items WHERE id = ? OR parent_id = ?")
    .bind(id, id)
    .all<{ id: number; r2_key: string | null }>();
  const doomed = results ?? [];
  if (!doomed.length) return Response.json({ error: "not found" }, { status: 404 });

  await db.prepare("DELETE FROM desktop_items WHERE id = ? OR parent_id = ?").bind(id, id).run();

  const keys = doomed.map((r) => r.r2_key).filter((k): k is string => !!k && !k.startsWith("/"));
  for (const key of keys) {
    await getBucket().delete(key).catch(() => {});
    await db.prepare("DELETE FROM media WHERE r2_key = ?").bind(key).run();
  }

  return Response.json({ ok: true, removed: doomed.length });
}
