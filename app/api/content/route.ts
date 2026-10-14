import { getDB } from "@/lib/db";

export const dynamic = "force-dynamic";

type Row = {
  key: string;
  value_text: string | null;
  value_json: string | null;
  type: string;
  label: string | null;
  tab: string | null;
};

// Public: all editable content. The site's ContentProvider reads this; the admin
// uses the label/tab/type to render its forms.
export async function GET() {
  const { results } = await getDB()
    .prepare("SELECT key, value_text, value_json, type, label, tab FROM content ORDER BY tab, key")
    .all<Row>();
  const content = (results ?? []).map((r) => ({
    key: r.key,
    value: r.value_text ?? r.value_json ?? "",
    type: r.type,
    label: r.label,
    tab: r.tab,
  }));
  return Response.json({ content });
}
