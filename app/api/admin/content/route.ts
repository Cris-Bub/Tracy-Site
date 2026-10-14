import { getDB } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Admin: update one content key.
export async function PUT(request: Request) {
  if (!(await requireAdmin(request))) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  let data: { key?: string; value?: string };
  try {
    data = await request.json();
  } catch {
    return Response.json({ error: "bad request" }, { status: 400 });
  }
  const key = (data.key ?? "").trim();
  const value = data.value ?? "";
  if (!key) return Response.json({ error: "missing key" }, { status: 400 });

  await getDB()
    .prepare(
      `INSERT INTO content (key, value_text, type, updated_at) VALUES (?, ?, 'text', unixepoch())
       ON CONFLICT(key) DO UPDATE SET value_text = excluded.value_text, updated_at = unixepoch()`
    )
    .bind(key, value)
    .run();

  return Response.json({ ok: true, key, value });
}
