import { getDB } from "@/lib/db";
import type { DesktopItem } from "@/lib/desktopItems";

export const dynamic = "force-dynamic";

type Row = {
  id: number;
  parent_id: number | null;
  kind: DesktopItem["kind"];
  name: string;
  body: string | null;
  r2_key: string | null;
  style: string | null;
};

// Public feed for Tracy's desktop folders and files. One query for the whole
// (max two-level) tree, assembled here — a folder and its contents always
// arrive together, so opening a folder on the site never needs a second fetch.
export async function GET() {
  const { results } = await getDB()
    .prepare(
      `SELECT id, parent_id, kind, name, body, r2_key, style
         FROM desktop_items
        WHERE is_active = 1
        ORDER BY sort_order ASC, id ASC`,
    )
    .all<Row>();

  const rows = results ?? [];
  const shape = (r: Row): DesktopItem => ({
    id: r.id,
    kind: r.kind,
    name: r.name,
    body: r.body ?? "",
    r2_key: r.r2_key ?? "",
    style: r.style ?? "",
  });

  const top: DesktopItem[] = [];
  const byId = new Map<number, DesktopItem>();
  for (const r of rows) {
    if (r.parent_id == null) {
      const item = shape(r);
      if (item.kind === "folder") item.children = [];
      byId.set(item.id, item);
      top.push(item);
    }
  }
  for (const r of rows) {
    if (r.parent_id == null) continue;
    byId.get(r.parent_id)?.children?.push(shape(r));
  }

  return Response.json({ items: top });
}
