import { getBucket } from "@/lib/db";

export const runtime = "nodejs";
// Must be dynamic: we read the Range header so audio scrubbing works (206).
export const dynamic = "force-dynamic";

// Parse a `Range: bytes=start-end` header into R2's { offset, length }.
// Plain numbers (not a Headers object) so it survives the next-dev binding proxy.
function parseRange(header: string, size: number): { offset: number; length: number } | null {
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!m) return null;
  let start = m[1] ? parseInt(m[1], 10) : NaN;
  let end = m[2] ? parseInt(m[2], 10) : NaN;
  if (Number.isNaN(start)) {
    if (Number.isNaN(end) || end === 0) return null; // suffix range: last N bytes
    start = Math.max(0, size - end);
    end = size - 1;
  } else if (Number.isNaN(end)) {
    end = size - 1;
  }
  if (start > end || start >= size) return null;
  end = Math.min(end, size - 1);
  return { offset: start, length: end - start + 1 };
}

// Public read path for all uploaded media. Streams the R2 object to the client.
// Note: the global response hardening lives in next.config.ts `headers()` and is
// applied to these media responses too (X-Content-Type-Options: nosniff stops a
// mislabeled object from being sniffed into executable HTML; frame-ancestors 'none'
// blocks framing). Script-capable uploads (image/svg+xml) are refused at the
// upload layer, so no stored object can execute as a document.
export async function GET(request: Request, ctx: { params: Promise<{ key: string[] }> }) {
  const { key: segments } = await ctx.params;
  let key: string;
  try {
    key = segments.map(decodeURIComponent).join("/");
  } catch {
    // Malformed percent-encoding — same clean 404 as any other bad key, not a 500.
    return new Response("Not Found", { status: 404 });
  }
  if (!key) return new Response("Not Found", { status: 404 });

  const bucket = getBucket();
  const rangeHeader = request.headers.get("range");

  // Range request (audio seek) — need the size first, then a partial get.
  if (rangeHeader) {
    const head = await bucket.head(key);
    if (!head) return new Response("Not Found", { status: 404 });
    const r = parseRange(rangeHeader, head.size);
    if (!r) {
      return new Response("Range Not Satisfiable", {
        status: 416,
        headers: { "content-range": `bytes */${head.size}` },
      });
    }
    const object = await bucket.get(key, { range: { offset: r.offset, length: r.length } });
    if (!object || !("body" in object)) return new Response("Not Found", { status: 404 });
    return new Response((object as R2ObjectBody).body, {
      status: 206,
      headers: {
        "content-type": object.httpMetadata?.contentType || "application/octet-stream",
        "content-range": `bytes ${r.offset}-${r.offset + r.length - 1}/${head.size}`,
        "content-length": String(r.length),
        "accept-ranges": "bytes",
        etag: object.httpEtag,
        "cache-control": "public, max-age=31536000, immutable",
      },
    });
  }

  // Full GET (images, audio play-from-start).
  const object = await bucket.get(key);
  if (!object || !("body" in object)) return new Response("Not Found", { status: 404 });
  return new Response((object as R2ObjectBody).body, {
    status: 200,
    headers: {
      "content-type": object.httpMetadata?.contentType || "application/octet-stream",
      "content-length": String(object.size),
      "accept-ranges": "bytes",
      etag: object.httpEtag,
      "cache-control": "public, max-age=31536000, immutable",
    },
  });
}
