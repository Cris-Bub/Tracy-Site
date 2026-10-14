import { getCloudflareContext } from "@opennextjs/cloudflare";
import { isCrossSiteWrite, verifyAccessToken } from "./access";

// Every admin route verifies Access itself as well as relying on the edge gate.
// Missing configuration, missing tokens and invalid tokens all fail closed.
export async function hasAdminAccess(headers: Pick<Headers, "get">): Promise<boolean> {
  const { env } = getCloudflareContext();
  return verifyAccessToken(
    headers.get("cf-access-jwt-assertion"),
    env.ACCESS_TEAM_DOMAIN,
    env.ACCESS_AUD,
  );
}

export async function requireAdmin(request: Request): Promise<boolean> {
  if (isCrossSiteWrite(request)) return false;
  return hasAdminAccess(request.headers);
}
