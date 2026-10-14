import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const authed = await requireAdmin(request);
  return Response.json({ authed }, {
    status: authed ? 200 : 401,
    headers: { 'cache-control': 'no-store' },
  });
}
