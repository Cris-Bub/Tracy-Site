import { getDB } from "@/lib/db";
import { recordHit, tooMany } from "@/lib/rateLimit";

// Live global counter — never cache/prerender this.
export const dynamic = "force-dynamic";

// The counter is public/vanity, so cap how fast one IP can bump it — otherwise a
// curl loop trivially inflates the shared number and burns D1 writes.
const VISIT_MAX = 3;
const VISIT_WINDOW_S = 3600;

async function readCount() {
  const row = await getDB()
    .prepare("SELECT value FROM visitor_counter WHERE id = 1")
    .first<{ value: number }>();
  return row?.value ?? 0;
}

// Read the current count (no increment). Used for display.
export async function GET() {
  return Response.json({ count: await readCount() });
}

// Atomically increment and return the new total. ONE statement — never
// read-then-write (that races and loses counts under concurrent visitors).
// The row is seeded at 419, so the first POST returns 420 (the vanity start).
export async function POST(request: Request) {
  if (await tooMany(request, "visit", VISIT_MAX, VISIT_WINDOW_S)) {
    // Over the per-IP cap — return the current total without incrementing.
    return Response.json({ count: await readCount() });
  }
  const row = await getDB()
    .prepare(
      `INSERT INTO visitor_counter (id, value) VALUES (1, 1)
       ON CONFLICT(id) DO UPDATE SET value = value + 1, updated_at = unixepoch()
       RETURNING value`
    )
    .first<{ value: number }>();
  await recordHit(request, "visit");
  return Response.json({ count: row?.value ?? 0 });
}
