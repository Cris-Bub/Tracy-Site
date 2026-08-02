import { getCloudflareContext } from "@opennextjs/cloudflare";

// Simple password-based admin auth for the workers.dev phase.
// Login compares against the ADMIN_PASSWORD secret; on success we set a signed,
// HttpOnly cookie. requireAdmin() verifies the cookie's HMAC signature + expiry.
// (Later, on the custom domain, this gets swapped for Cloudflare Access.)

export const ADMIN_COOKIE = "sh_admin";
export const SESSION_TTL_S = 60 * 60 * 24 * 7; // 7 days

function env() {
  return getCloudflareContext().env as unknown as {
    ADMIN_PASSWORD?: string;
    SESSION_SECRET?: string;
  };
}

function adminPassword(): string {
  return env().ADMIN_PASSWORD ?? "";
}

// The key used to sign/verify the session cookie. Deliberately NOT the admin
// password: keying the HMAC with the password turns any leaked cookie into an
// offline password-cracking oracle (known plaintext `exp` + its tag). Prefer a
// dedicated high-entropy SESSION_SECRET; fall back to the password only so
// existing deploys keep working until `wrangler secret put SESSION_SECRET` runs.
function signingKey(): string {
  const e = env();
  return e.SESSION_SECRET || e.ADMIN_PASSWORD || "";
}

async function hmacHex(message: string, key: string): Promise<string> {
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(key),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", cryptoKey, new TextEncoder().encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function checkPassword(input: string): boolean {
  const pw = adminPassword();
  return pw.length > 0 && timingSafeEqual(input, pw);
}

export async function createSession(): Promise<string> {
  const key = signingKey();
  if (!key) throw new Error("cannot mint session: no signing key configured");
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_S;
  const sig = await hmacHex(String(exp), key);
  return `${exp}.${sig}`;
}

async function verifySession(value: string | undefined): Promise<boolean> {
  if (!value) return false;
  // Fail CLOSED if no signing key is configured: with an empty key the HMAC is
  // computable by anyone, so any cookie would verify. Never authorize in that state.
  const key = signingKey();
  if (!key) return false;
  const [expStr, sig] = value.split(".");
  if (!expStr || !sig) return false;
  const exp = parseInt(expStr, 10);
  if (!exp || exp < Math.floor(Date.now() / 1000)) return false;
  const expected = await hmacHex(expStr, key);
  return timingSafeEqual(expected, sig);
}

// Reject cross-site state-changing requests (CSRF defense in code, not just the
// SameSite cookie default). A real cross-site browser attack always carries a
// Sec-Fetch-Site or Origin header; when neither is present (non-browser client)
// we don't block, so this never breaks the same-origin admin UI or legit tools.
export function isCrossSiteWrite(request: Request): boolean {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return false;
  const sfs = request.headers.get("sec-fetch-site");
  if (sfs) return !(sfs === "same-origin" || sfs === "none");
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      return new URL(origin).host !== new URL(request.url).host;
    } catch {
      return true;
    }
  }
  return false;
}

function readCookie(request: Request, name: string): string | undefined {
  const header = request.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    if (part.slice(0, eq).trim() === name) return decodeURIComponent(part.slice(eq + 1).trim());
  }
  return undefined;
}

export async function requireAdmin(request: Request): Promise<boolean> {
  if (isCrossSiteWrite(request)) return false;
  return verifySession(readCookie(request, ADMIN_COOKIE));
}

// Build the Set-Cookie header value. Secure flag only over https (so localhost works).
// SameSite=Strict: /admin is never linked cross-site, so the cookie should never
// ride a cross-site request — this is our primary CSRF barrier alongside isCrossSiteWrite.
export function sessionCookie(request: Request, value: string, maxAge: number): string {
  const secure = new URL(request.url).protocol === "https:" ? "Secure; " : "";
  return `${ADMIN_COOKIE}=${value}; HttpOnly; ${secure}SameSite=Strict; Path=/; Max-Age=${maxAge}`;
}
