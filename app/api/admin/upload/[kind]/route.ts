import { getBucket, getDB } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Per-kind size caps (MB). Photos are also client-resized before upload.
const CAPS: Record<string, number> = { photo: 4, audio: 12, logo: 4 };
const MB = 1024 * 1024;
// SVG is intentionally excluded: an image/svg+xml served same-origin can carry
// executable script (stored-XSS document). Raster-only for photos and the logo.
const TYPES: Record<string, RegExp> = {
  photo: /^image\/(jpeg|png|webp|gif)$/,
  logo: /^image\/(jpeg|png|webp|gif)$/,
  audio: /^audio\/(mpeg|mp4|aac|ogg|wav|x-m4a)$/,
};

function extFor(ct: string): string {
  if (ct.includes("png")) return ".png";
  if (ct.includes("webp")) return ".webp";
  if (ct.includes("gif")) return ".gif";
  if (ct.includes("jpeg")) return ".jpg";
  if (ct.includes("mpeg")) return ".mp3";
  if (ct.includes("ogg")) return ".ogg";
  if (ct.includes("wav")) return ".wav";
  if (ct.includes("mp4") || ct.includes("m4a") || ct.includes("aac")) return ".m4a";
  return "";
}

// Stream a browser upload straight into R2 via the binding. The request carries a
// Content-Length, so put() accepts request.body and streams it through without
// buffering the file in memory. Auth-gated; per-kind cap enforced before the body.
export async function POST(request: Request, ctx: { params: Promise<{ kind: string }> }) {
  if (!(await requireAdmin(request))) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const { kind } = await ctx.params;
  if (!(kind in CAPS)) return Response.json({ error: "bad kind" }, { status: 400 });

  const contentType = request.headers.get("content-type") ?? "";
  if (!TYPES[kind].test(contentType)) {
    return Response.json({ error: "unsupported file type" }, { status: 415 });
  }
  const cap = CAPS[kind] * MB;
  const len = Number(request.headers.get("content-length") ?? "");
  // Early-out on a missing/oversized declared length — but this header is client-
  // controlled, so it is NOT the enforcement boundary; the real cap is applied to
  // the actual bytes read below.
  if (!Number.isFinite(len) || len <= 0) {
    return Response.json({ error: "content-length required" }, { status: 411 });
  }
  if (len > cap) {
    return Response.json({ error: `file exceeds ${CAPS[kind]}MB limit` }, { status: 413 });
  }

  // Read the body with a hard byte ceiling so a spoofed Content-Length can't force
  // us to buffer more than the cap. R2 put() needs a known length, so we gather the
  // (capped) bytes into one Uint8Array — we do NOT stream request.body into put()
  // (that fails with "readable stream must have a known length" on this stack).
  let buf: Uint8Array;
  const reader = request.body?.getReader?.();
  if (reader) {
    const chunks: Uint8Array[] = [];
    let total = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > cap) {
        await reader.cancel().catch(() => {});
        return Response.json({ error: `file exceeds ${CAPS[kind]}MB limit` }, { status: 413 });
      }
      chunks.push(value);
    }
    buf = new Uint8Array(total);
    let off = 0;
    for (const c of chunks) { buf.set(c, off); off += c.byteLength; }
  } else {
    buf = new Uint8Array(await request.arrayBuffer());
  }
  if (buf.byteLength === 0) return Response.json({ error: "empty body" }, { status: 400 });
  if (buf.byteLength > cap) {
    return Response.json({ error: `file exceeds ${CAPS[kind]}MB limit` }, { status: 413 });
  }

  const folder = kind === "audio" ? "audio" : "photos";
  const key = `${folder}/${crypto.randomUUID()}${extFor(contentType)}`;

  await getBucket().put(key, buf, { httpMetadata: { contentType } });
  const mediaKind = kind === "audio" ? "audio" : kind === "logo" ? "logo" : "photo";
  await getDB()
    .prepare("INSERT INTO media (r2_key, kind, bytes, mime) VALUES (?, ?, ?, ?)")
    .bind(key, mediaKind, buf.byteLength, contentType)
    .run();

  return Response.json({ key, src: "/api/media/" + key, size: buf.byteLength });
}
