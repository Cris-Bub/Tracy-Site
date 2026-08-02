import { getDB } from "@/lib/db";

export const dynamic = "force-dynamic";

// Public gallery list for the fits window.
export async function GET() {
  const { results } = await getDB()
    .prepare("SELECT id, name, r2_key, sort_order FROM fits WHERE is_active = 1 ORDER BY sort_order ASC, id ASC")
    .all();
  return Response.json({ fits: results ?? [] });
}
