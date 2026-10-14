import { createRemoteJWKSet, jwtVerify } from "jose";

// This cache contains only public verification keys, never a user's token.
const keySets = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

export async function verifyAccessToken(
  token: string | null,
  teamDomain: string | undefined,
  audience: string | undefined,
): Promise<boolean> {
  if (!token || !teamDomain || !audience) return false;
  try {
    const issuer = new URL(teamDomain);
    if (
      issuer.protocol !== "https:" ||
      !issuer.hostname.endsWith(".cloudflareaccess.com") ||
      issuer.origin !== teamDomain
    ) return false;

    let keys = keySets.get(teamDomain);
    if (!keys) {
      keys = createRemoteJWKSet(new URL("/cdn-cgi/access/certs", issuer));
      keySets.set(teamDomain, keys);
    }
    const { payload } = await jwtVerify(token, keys, {
      issuer: teamDomain,
      audience,
      algorithms: ["RS256"],
      requiredClaims: ["exp", "iat", "sub", "email"],
    });
    return typeof payload.sub === "string" && payload.sub.length > 0 &&
      typeof payload.email === "string" && payload.email.length > 0;
  } catch {
    return false;
  }
}

// Authentication and CSRF protection are separate checks. Check both headers
// when present, including scheme/port, rather than letting either override the other.
export function isCrossSiteWrite(request: Request): boolean {
  if (["GET", "HEAD", "OPTIONS"].includes(request.method.toUpperCase())) return false;
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return true;
  const origin = request.headers.get("origin");
  return origin !== null && origin !== new URL(request.url).origin;
}
