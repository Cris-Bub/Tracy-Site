import { getDB } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import {
  DEFAULT_FOLDER_COLOR,
  DESKTOP_CAP,
  FOLDER_CAP,
  isFolderColor,
  isSafeUrl,
  type DesktopKind,
} from "@/lib/desktopItems";

export const dynamic = "force-dynamic";

const KINDS: DesktopKind[] = ["folder", "photo", "note", "link"];

// Admin: create a desktop item. Photos arrive here AFTER their file has gone
// through POST /api/admin/upload/photo, which hands back the r2_key.
export async function POST(request: Request) {
  if (!(await requireAdmin(request))) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  let data: { kind?: string; name?: string; parent_id?: number | null; body?: string; r2_key?: string; style?: string };
  try {
    data = await request.json();
  } catch {
    return Response.json({ error: "bad request" }, { status: 400 });
  }

  const kind = data.kind as DesktopKind;
  if (!KINDS.includes(kind)) return Response.json({ error: "bad kind" }, { status: 400 });

  const parentId = typeof data.parent_id === "number" ? data.parent_id : null;
  const db = getDB();

  // ---- depth rule: desktop → folder → files, and no deeper -------------
  if (kind === "folder" && parentId != null) {
    return Response.json({ error: "folders can’t go inside folders" }, { status: 400 });
  }
  if (parentId != null) {
    const parent = await db
      .prepare("SELECT kind, parent_id FROM desktop_items WHERE id = ?")
      .bind(parentId)
      .first<{ kind: string; parent_id: number | null }>();
    if (!parent) return Response.json({ error: "that folder doesn’t exist" }, { status: 404 });
    if (parent.kind !== "folder" || parent.parent_id != null) {
      return Response.json({ error: "that isn’t a folder" }, { status: 400 });
    }
  }

  // ---- caps -----------------------------------------------------------
  const cap = parentId == null ? DESKTOP_CAP : FOLDER_CAP;
  const count = await db
    .prepare(
      parentId == null
        ? "SELECT COUNT(*) AS n FROM desktop_items WHERE parent_id IS NULL"
        : "SELECT COUNT(*) AS n FROM desktop_items WHERE parent_id = ?",
    )
    .bind(...(parentId == null ? [] : [parentId]))
    .first<{ n: number }>();
  if ((count?.n ?? 0) >= cap) {
    return Response.json(
      {
        error:
          parentId == null
            ? `Your desktop is full (${DESKTOP_CAP} icons). Put some in a folder, or delete one.`
            : `That folder is full (${FOLDER_CAP} files). Delete something to add more.`,
      },
      { status: 409 },
    );
  }

  // ---- per-kind payload -----------------------------------------------
  const name = (data.name ?? "").trim().slice(0, 40) || defaultName(kind);
  let body = "";
  let r2Key = "";
  let style = "";

  if (kind === "photo") {
    r2Key = (data.r2_key ?? "").trim();
    if (!r2Key) return Response.json({ error: "missing r2_key" }, { status: 400 });
  } else if (kind === "link") {
    body = (data.body ?? "").trim();
    if (!isSafeUrl(body)) {
      return Response.json({ error: "That needs to be a web address starting with https://" }, { status: 400 });
    }
  } else if (kind === "note") {
    body = (data.body ?? "").slice(0, 4000);
  } else {
    style = isFolderColor(data.style) ? data.style : DEFAULT_FOLDER_COLOR;
  }

  const max = await db
    .prepare(
      parentId == null
        ? "SELECT COALESCE(MAX(sort_order), -1) AS m FROM desktop_items WHERE parent_id IS NULL"
        : "SELECT COALESCE(MAX(sort_order), -1) AS m FROM desktop_items WHERE parent_id = ?",
    )
    .bind(...(parentId == null ? [] : [parentId]))
    .first<{ m: number }>();

  const row = await db
    .prepare(
      `INSERT INTO desktop_items (parent_id, kind, name, body, r2_key, style, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id`,
    )
    .bind(parentId, kind, name, body, r2Key, style, (max?.m ?? -1) + 1)
    .first<{ id: number }>();

  return Response.json({ id: row?.id, kind, name, body, r2_key: r2Key, style });
}

function defaultName(kind: DesktopKind): string {
  if (kind === "folder") return "new folder";
  if (kind === "photo") return "photo";
  if (kind === "note") return "untitled";
  return "link";
}
