import { getDB } from "@/lib/db";

export const dynamic = "force-dynamic";

// Public tracklist for Slice FM.
export async function GET() {
  const { results } = await getDB()
    .prepare("SELECT id, title, artist, r2_key, duration, duration_s, sort_order FROM songs WHERE is_active = 1 ORDER BY sort_order ASC, id ASC")
    .all();
  return Response.json({ songs: results ?? [] });
}
