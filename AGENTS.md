<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

---

# Slice Hause — Project Plan & Status

**What this is:** a Y2K desktop-OS website for Tracy ("Slice"), a barber. The whole
UI is a fake retro OS (windows, dock, boot splash, CRT overlay). It has client
approval. We are now (1) making the faked-out parts **real** (message board, visitor
counter, music player) and (2) building a **client-editable admin** so Tracy can change
text/photos/video/songs herself.

This file is the source of truth for the build. **Check boxes as we go.** `[x]` = done,
`[ ]` = todo, `(Cris)` = needs the human (account/secrets/domain), not an agent.

## Locked architecture — do not re-litigate

| Concern | Decision |
|---|---|
| Host | **Cloudflare Workers** (NOT Pages) via the **`@opennextjs/cloudflare`** adapter |
| DB | **Cloudflare D1** (SQLite), binding `DB` |
| File storage | **Cloudflare R2**, binding `BUCKET`, zero egress fees |
| Admin auth | **Cloudflare Access** (email allow-list) + **per-route JWT check** |
| Cost | $0/mo on free tiers (R2 10GB, D1 5GB, Access ≤50 users); only ~$10/yr domain |
| Versions | next `16.2.9` · `@opennextjs/cloudflare@1.19.11` · `wrangler@4.101.0` (pinned) |

Why Workers+OpenNext: `@cloudflare/next-on-pages` and Cloudflare Pages-for-Next are
**deprecated**; OpenNext runs on the Workers **Node.js** runtime (needs `nodejs_compat`),
which the D1 driver + R2 binding require. Confirmed: OpenNext 1.19.11 supports Next 16.2.x.

## ⚠️ Critical notes for any agent (these are landmines — an adversarial review found them)

1. **NEVER use `middleware.ts` / `proxy.ts` for auth.** Next 16 renamed middleware→proxy,
   and `proxy.ts` is **Node-runtime only**, which **OpenNext/Cloudflare does not support** →
   build/deploy breaks (workerd lacks `async_hooks`; all API routes 500). Do admin auth in a
   **per-route helper** `lib/requireAdmin.ts` (verify the `Cf-Access-Jwt-Assertion` JWT with
   `jose` against the team JWKS + `aud`). There is no middleware/proxy file today — keep it that way.
2. **Visitor counter must be ONE atomic SQL statement** — never read-then-write (lost-update
   race): `INSERT INTO visitor_counter (id, value) VALUES (1, 1) ON CONFLICT(id) DO UPDATE SET value = value + 1 RETURNING value;`
3. **100 MB request-body cap applies to Free AND Pro** (only Business/Enterprise raise it).
   So **video uploads must go browser→R2 directly** via S3 presigned **multipart** URLs —
   never proxied through the Worker. Enforce per-kind size caps server-side before signing.
4. **D1 `--local` and `--remote` are SEPARATE databases.** Every migration AND seed must run
   against **both** or prod launches with empty tables (site renders blank). Deploy checklist
   must `curl` `/api/content` on the live URL to confirm non-empty before declaring done.
5. **`getCloudflareContext()` is sync** inside request handlers, but the **async form**
   `await getCloudflareContext({ async: true })` is required in static/prerender contexts
   (e.g. the ContentProvider during build). Sync form throws outside a request → build fails.
   Keep `/api/board` and `/api/visits` `export const dynamic = 'force-dynamic'`.
6. **Cloudflare Access needs a real custom domain** to gate `/admin` — you can't reliably
   protect a raw `*.workers.dev`. Stand up the domain + Access app and confirm an
   unauthenticated `/admin` is blocked **before** building the admin UI (don't ship an open panel).
7. **Build/deploy on Node 22 LTS**, not this machine's Node 25 (OpenNext build is unverified on
   25). `next dev` on 25 is fine. R2 S3 keys live as `wrangler secret`, never in `wrangler.jsonc`.
8. Caching model: project is on the **previous model** (no `cacheComponents` in next.config),
   so `export const dynamic`, `{ cache: 'no-store' }`, `revalidate` all work normally.

## Media size limits (strictest on the biggest media)

| Kind | Max/file | Max count | Upload path | Notes |
|---|---|---|---|---|
| **Photo** (fits, headshot, hero, icons) | **4 MB** | ~60 | Worker proxy or presigned PUT | Client-side resize to 1600px long edge + JPEG q0.8 before upload |
| **Audio** (Slice FM songs) | **12 MB** | **24 songs** | presigned PUT direct-to-R2 | ~192kbps MP3; admin hint to keep small |
| **Video** (tracy_clips) | **60 MB** | **3 clips** | **S3 multipart** presigned (required) | 720p/H.264/≤60s; CORS `ExposeHeaders:[ETag]` mandatory |

Combined worst case ≈ **0.7 GB** vs the 10 GB R2 free cap — server-enforced caps make
blowing the limit structurally impossible. A Storage tab shows usage vs 10 GB.

## Build checklist

### Phase 0 — Foundation & toolchain
- [x] Lock stack + write this plan
- [x] Install `@opennextjs/cloudflare@1.19.11` + `wrangler@4.101.0` (pinned)
- [x] `open-next.config.ts` (`defineCloudflareConfig`) + `initOpenNextCloudflareForDev()` in `next.config.ts`
- [x] `wrangler.jsonc` (DB + BUCKET bindings, `nodejs_compat` + `global_fetch_strictly_public`)
- [x] `package.json` scripts (`preview`/`deploy`/`upload`/`cf-typegen`) + `engines.node >=22`
- [x] D1 schema migration `migrations/0001_init.sql`
- [ ] (Cris) `wrangler login` → `wrangler d1 create slice-hause-db` + `wrangler r2 bucket create slice-hause-media` → paste real `database_id` into `wrangler.jsonc`
- [ ] Apply migration `--local` AND `--remote`; seed content/songs/fits from current `lib/config.ts`
- [ ] `npx wrangler types` → typed `env.DB` / `env.BUCKET`
- [ ] **Binding spike**: one route calls `getCloudflareContext().env.DB`; verify in `next dev` + `npm run preview` (workerd) before the big build

### Phase 1 — Data layer + public read APIs
- [ ] `lib/db.ts` wrapper around `getCloudflareContext().env.DB`
- [ ] `GET /api/content`, `/api/songs`, `/api/fits`, `/api/board` (force-dynamic), `/api/visits` (force-dynamic)
- [ ] `ContentProvider` (async `getCloudflareContext`) feeds the site; replace static `lib/config` imports across Browser/BookACut/Gallery/Ticker/Sticky/Decal/Icon/Dock/MenuBar/Boot

### Phase 2 — Make the fake parts real
- [ ] **Board**: replace localStorage with `GET/POST /api/board`; server length/sanitize/IP-hash rate-limit; pinned msg from `content.board.pinned`
- [ ] **Counter**: atomic increment once per session; single shared source; drop `sh-visits` from Desktop.tsx + Browser.tsx
- [ ] **Slice FM**: real `<audio>` element, `src` from songs' R2 URL, start **paused** (autoplay policy); delete the fake `setInterval`

### Phase 3 — Admin (`/admin`)
- [ ] (Cris) Cloudflare Access app on `<domain>/admin`, allow only Tracy's email; note the AUD tag + team domain
- [ ] `lib/requireAdmin.ts` (jose JWT verify) — **NO proxy.ts**
- [ ] Admin write APIs (content/songs/fits/board/upload/media/storage), all auth-gated
- [ ] R2 presign + S3 multipart for video; bucket CORS `ExposeHeaders:[ETag]`; secrets via `wrangler secret put`
- [ ] `/admin` shell (tab rail + "signed in as" header) + tabs: Links · Booking · About · Hours&Promo · Music · Fits · Clips · Branding · Board Moderation · Storage
- [ ] Every field prefilled from current value; per-field Save with in-place "saved ✓"; client-side image resize; per-kind caps enforced client+server
- [ ] On save, revalidate the public content cache so edits reflect live

### Phase 4 — Ship
- [ ] `npm run preview` smoke test in workerd (bindings, uploads, board, counter, audio, admin auth)
- [ ] `npm run deploy`; apply migrations + seed `--remote`; set prod secrets
- [ ] (Cris) custom domain live; verify Access blocks `/admin`; confirm site reads live D1/R2
- [ ] Replace placeholder Booksy/IG URLs + add Tracy's real songs/photos/clip
- [ ] **OOOO CHILE** 🎉

## Human to-dos (Cris) — the parts an agent can't do
1. **Cloudflare account**: `wrangler login`, then create the D1 db + R2 bucket (commands above), paste the `database_id` into `wrangler.jsonc`.
2. **Domain** (~$10/yr, Cloudflare Registrar at cost) — needed for Cloudflare Access on `/admin`.
3. **Cloudflare Access**: create a self-hosted app for `/admin`, allow Tracy's email.
4. **Secrets**: `wrangler secret put R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` / `R2_ACCOUNT_ID` (R2 → Manage API tokens).
5. **Node 22 LTS** for `npm run preview`/`deploy` (nvm/volta).
6. **Real content**: Tracy's Booksy URL, IG handle, song files (licensed/own audio), photos, the clip.

## 🎉 The payoff
When **every box above is checked**, the assistant gets to yell **"OOOO CHILE 🎉"** — and not one second before.
