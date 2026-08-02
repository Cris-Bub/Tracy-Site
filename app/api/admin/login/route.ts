import { checkPassword, createSession, isCrossSiteWrite, sessionCookie, SESSION_TTL_S } from "@/lib/auth";
import { recordHit, tooMany } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

// Cap failed logins per IP so the single shared password can't be brute-forced online.
const LOGIN_MAX_FAILURES = 8;
const LOGIN_WINDOW_S = 60;

export async function POST(request: Request) {
  // Login mints a cookie without needing one, so SameSite doesn't cover it —
  // reject cross-site submissions explicitly (login-CSRF hygiene).
  if (isCrossSiteWrite(request)) {
    return Response.json({ error: "forbidden" }, { status: 403 });
  }
  if (await tooMany(request, "login", LOGIN_MAX_FAILURES, LOGIN_WINDOW_S)) {
    return Response.json({ error: "too many attempts — wait a minute ✂" }, { status: 429 });
  }

  let data: { password?: string };
  try {
    data = await request.json();
  } catch {
    return Response.json({ error: "bad request" }, { status: 400 });
  }
  if (!checkPassword(data.password ?? "")) {
    await recordHit(request, "login");
    return Response.json({ error: "wrong password" }, { status: 401 });
  }
  const session = await createSession();
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      "content-type": "application/json",
      "set-cookie": sessionCookie(request, session, SESSION_TTL_S),
    },
  });
}
