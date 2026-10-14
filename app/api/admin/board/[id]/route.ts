import { getDB } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Admin: soft-delete a board message (reversible; keeps the row).
export async function DELETE(request: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!(await requireAdmin(request))) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const { id } = await ctx.params;
  await getDB()
    .prepare("UPDATE messages SET status = 'deleted', deleted_at = unixepoch() WHERE id = ?")
    .bind(id)
    .run();
  return Response.json({ ok: true });
}
