<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

---

# Slice Hause — Project Plan & Status

**What this is:** a Y2K desktop-OS website for Tracy ("Slice"), a barber. The whole
UI is a fake retro OS (windows, dock, boot splash, CRT overlay). It has client
approval.

**Status: functionally done and deployed.** The board, visitor counter, and music
player are real (not faked), and Tracy has a working `/admin` where he edits all
site text/links, uploads/manages photos and songs, sets the video via an embed
link, and moderates the board — all live on **https://slicemethod.com** (bought through Cloudflare, connected 2026-10-09).
As of 2026-10-13 the admin uses **Cloudflare Access email-code sign-in**, with
server-side JWT verification on the admin page and every admin API handler.
The old workers.dev and preview URLs are disabled. See the checklist near the bottom.

This file is the source of truth for the build. **Check boxes as we go.** `[x]` = done,
`[ ]` = todo, `(Cris)` = needs the human (account/secrets/domain), not an agent.
The **"How it currently works"** section below is the architecture reference —
keep it accurate as the source of truth for a fresh agent picking this up cold.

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
   **per-route helper** `lib/auth.ts` (verify the `Cf-Access-Jwt-Assertion` JWT with
   `jose` against the team JWKS + `aud`). There is no middleware/proxy file today — keep it that way.
2. **Visitor counter must be ONE atomic SQL statement** — never read-then-write (lost-update
   race): `INSERT INTO visitor_counter (id, value) VALUES (1, 1) ON CONFLICT(id) DO UPDATE SET value = value + 1 RETURNING value;`
3. **100 MB request-body cap applies to Free AND Pro** (only Business/Enterprise raise it).
   This is why **video is an embed link (YouTube/Vimeo/Google Drive), not a file upload** —
   sidesteps the cap entirely and needs zero R2 storage. Photos (≤4MB) and audio (≤12MB)
   are small enough to upload straight through the Worker: `POST /api/admin/upload/[kind]`
   buffers the body (`request.arrayBuffer()`) and writes it to R2 via `env.BUCKET.put()`.
   **Do NOT try to stream `request.body` straight into `put()`** — Next 16's request stream
   doesn't carry a known length through to R2, and you'll hit `Provided readable stream must
   have a known length`. Buffering is safe here specifically because nothing uploaded is
   bigger than 12MB (well under the 128MB Worker heap) — if a future kind needs bigger
   uploads, that's when presigned S3 multipart direct-to-R2 becomes necessary again.
4. **D1 `--local` and `--remote` are SEPARATE databases.** Every migration AND seed must run
   against **both** or prod launches with empty tables (site renders blank). Deploy checklist
   must `curl` `/api/content` on the live URL to confirm non-empty before declaring done.
5. **`getCloudflareContext()` is sync** inside request handlers, but the **async form**
   `await getCloudflareContext({ async: true })` is required in static/prerender contexts
   (e.g. the ContentProvider during build). Sync form throws outside a request → build fails.
   Keep `/api/board` and `/api/visits` `export const dynamic = 'force-dynamic'`.
6. **Access protects `slicemethod.com/admin*` and `slicemethod.com/api/admin*`.**
   Keep `workers_dev: false` and `preview_urls: false` in Wrangler so alternate
   hostnames cannot bypass that gate. Keep all admin writes under `/api/admin/`.
   Current Cloudflare also supports Access on workers.dev; this deployment deliberately
   uses only the custom domain. Never remove Access without a replacement auth boundary.
7. **Build/deploy on Node 22 LTS**, not this machine's Node 25 (OpenNext build is unverified on
   25). `next dev` on 25 is fine. R2 S3 keys live as `wrangler secret`, never in `wrangler.jsonc`.
8. Caching model: project is on the **previous model** (no `cacheComponents` in next.config),
   so `export const dynamic`, `{ cache: 'no-store' }`, `revalidate` all work normally.

## How it currently works (architecture reference)

Read this before touching the backend — it's the fast-orientation map so you don't have
to re-derive the system from scratch. Update it whenever the shape of something changes.

**Data model** — 7 tables, `migrations/0001_init.sql` (schema) + `0002_seed_content.sql`
(23 text/link/richtext/image keys) + `0003_seed_media.sql` (17 fits + image content-keys,
all pointing at the original `/public` paths so the site never renders blank before Tracy
uploads anything):
- `content` — key/value store for every editable string/url/richtext/image. Columns:
  `key` (PK, e.g. `book.hero_img`, `about.bio`), `value_text`, `type`
  (`text|url|richtext|image|list|json`), `label` (shown in admin), `tab` (which admin tab
  it renders under). This is the backbone of the whole editable-site system.
- `messages` — the board. Soft-delete via `status` (`visible|hidden|deleted`), `ip_hash`
  for rate-limiting.
- `visitor_counter` — single row, atomic increment only (see landmine #2).
- `songs` — `title, artist, r2_key, duration, duration_s, sort_order, is_active`.
- `fits` — the gallery. `name, r2_key, sort_order, is_active`. `r2_key` holds EITHER a
  seeded `/assets/...` path OR a bare R2 object key like `photos/<uuid>.jpg` — see
  `resolveSrc` below, that's what makes both interchangeable.
- `media` — one row per uploaded R2 object (`r2_key, kind, bytes, mime`), written on every
  upload and deleted alongside its R2 object on every delete/replace. Not yet surfaced in
  a Storage-usage UI (nobody's built that tab), but the accounting is already there.
- `desktop_items` — **Tracy's own folders and files on the desktop** (migration `0005`,
  added 2026-08-02). Self-referencing: `parent_id NULL` = sits on the desktop,
  `parent_id = <folder id>` = inside that folder. `kind` is `folder|photo|note|link`;
  `body` holds a note's HTML or a link's URL, `r2_key` a photo, `style` a folder colour
  (`pnk|blu|org|pur|ylw`). See "Desktop folders & files" below for the three rules that
  are enforced in the API rather than the schema.

**The content system** — `context/ContentContext.tsx` fetches `GET /api/content` once on
mount and exposes `useContent().c(key, fallback)`. Every component that shows editable
copy calls `c('some.key', 'the original hardcoded string')` — the fallback IS the
original static value, so the site never breaks even if a key is missing or the fetch is
slow. `getContent(key, fallback)` (module-level, non-hook) exists for the one non-React
call site (`DesktopContext.doAction`'s Booksy link). **Convention:** dotted keys grouped
by area (`about.*`, `book.*`, `board.*`, `boot.*`), image keys end in `_img`.

**Media resolution** — `lib/media.ts` → `resolveSrc(key)` is the ONE place that turns a
stored key into a usable `<img>/<audio>/<video>` src: empty → `''`; starts with `/` or
`http` → returned as-is (covers both seeded `/assets/...` paths and `/api/media/...`
paths); otherwise treated as a bare R2 key and prefixed with `/api/media/`. Every
component that renders a photo/song calls this — never construct a media URL by hand.

**Media upload/serve flow** (photos + audio only — video is an embed link, see landmine
#3): `POST /api/admin/upload/[kind]` (`kind` = `photo|audio|logo`, auth-gated) validates
content-type + a `Content-Length` cap, buffers the body, writes it to R2 via
`env.BUCKET.put()`, inserts a `media` row, returns `{key, src, size}`. The caller (admin
UI) then does something with that key — `POST /api/admin/songs` / `POST /api/admin/fits`
to create a row, or `PUT /api/content` to set an image key. `GET /api/media/[...key]`
serves it back — **manually parses the `Range` header into `{offset,length}`** (don't
pass a `Headers` object into `bucket.get()`, it doesn't survive the dev-mode binding
proxy — this bit us once, see git history) so audio scrubbing/seeking works via 206
partial responses.

**Admin auth (Cloudflare Access, migrated 2026-10-13)** — self-hosted app
**Slice Haus admin**, ID `7b07411b-0aaa-4e5e-ae52-799a8b39161a`, protects
`slicemethod.com/admin` (canonical return URL), `slicemethod.com/admin*` and
`slicemethod.com/api/admin*`. The explicit canonical destination keeps Access logout
from returning a user to the literal wildcard `/admin*`. Policy **Tracy and Cris**
(`20d8dbbf-582c-41f7-bc7c-3add78bace00`) allows only `Traymays20@gmail.com` and
`cri3tianv@gmail.com`. One-time email PIN, 24-hour application sessions, HTTP-only
and binding cookies enabled. Access app launcher visibility is off (direct admin URL).

`lib/auth.ts` reads the typed Worker config and calls `lib/access.ts`, which uses
`jose` to verify the `Cf-Access-Jwt-Assertion` signature against the team's public
JWKS, exact issuer, this app's audience, expiry and required identity claims.
`ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` are public identifiers stored in Wrangler.
Missing configuration/token or invalid tokens fail closed. The server-rendered
admin page verifies the token before rendering; every admin API handler separately
calls `requireAdmin(request)`. No middleware/proxy and no password/cookie fallback.

All admin writes are now under `/api/admin/`: text saves moved from `PUT /api/content`
to `PUT /api/admin/content`, and moderation from `DELETE /api/board/[id]` to
`DELETE /api/admin/board/[id]`. Public content reads and board posting stay public.
The old public write paths return 405/404. Password login/logout routes are removed;
**Log out** navigates to `/cdn-cgi/access/logout` to end the Access session.

`isCrossSiteWrite` rejects cross-site mutations using **both** Origin and
Sec-Fetch-Site, comparing the entire origin (scheme, host, port). Visitor throttling
in `lib/rateLimit.ts` stays in place. Global framing/nosniff/referrer headers and
SVG upload refusal are unchanged. Admin-authored rich HTML remains intentionally
trusted; an HTML sanitizer is still deferred under this two-trusted-admin model.

**Checks:** `npm run test:auth` covers valid signatures, expired/premature tokens,
wrong issuer/audience/key, missing identity/configuration and CSRF. Test in real
workerd before deploy; live probes must confirm Access redirects for admin paths,
404s on workers.dev, public feeds still open and existing content preserved.

**API route map** (`app/api/`):
| Route | Method(s) | Auth | Purpose |
|---|---|---|---|
| `/api/content` | GET | no | read all content keys |
| `/api/admin/content` | PUT | yes | update one content key |
| `/api/desktop` | GET | no | Tracy's folders + files as a two-level tree |
| `/api/admin/desktop`, `/[id]`, `/reorder` | POST/PUT/DELETE | yes | desktop item CRUD + per-level reorder |
| `/api/board` | GET, POST | no | public board feed and posting |
| `/api/admin/board/[id]` | DELETE | yes | board moderation |
| `/api/visits` | GET, POST | no | read count / atomic increment |
| `/api/songs`, `/api/fits` | GET | no | public feeds (active rows only) |
| `/api/media/[...key]` | GET | no | stream an R2 object, Range-aware |
| `/api/admin/upload/[kind]` | POST | yes | buffered upload → R2 + `media` row |
| `/api/admin/songs`, `/[id]`, `/reorder` | POST/PUT/DELETE | yes | song CRUD + drag-order persistence |
| `/api/admin/fits`, `/[id]`, `/reorder` | POST/PUT/DELETE | yes | fit CRUD + reorder (also handles photo replace) |
| `/api/admin/me` | GET | yes | authenticated session probe |

**Admin UI** (`app/admin/`, rebuilt 2026-08-02 — see "Admin rebuild" below for the why).
Files: `page.tsx` (server-side Access check) → `AdminClient.tsx` → `store.tsx` (`AdminProvider`:
one load of content/songs/fits/board/desktop, save actions, toasts, debounced writes) →
`Panel.tsx` (shell + nav + hash routing) → `SectionForm.tsx` (generic schema-driven
form) → `sections/{Home,Media,Board,Clips,Files}.tsx` (bespoke screens) → `ui.tsx`
(shared primitives) → `admin.css`.

**`schema.ts` is the important file.** It holds the panel's entire information
architecture — sections, groups, field order, labels, plain-language `help`, and
`unsetWhen` placeholder predicates — in code rather than in the `content` table's
`label`/`tab` columns. The table is now a dumb key/value store; those two columns are
vestigial and only act as a fallback for keys the schema doesn't know. **Copy changes
never need a migration**, which is the whole point (a migration would have to run
against two separate D1 databases just to reword a label). To add an editable field:
add a `FieldDef` to the right group in `schema.ts`, seed the key in a migration, and
read it with `c('the.key', 'fallback')` on the public side.

Conventions worth keeping:
- **Nav is named after the windows on the live site** (`Book a Cut`, `Slice FM`, `fits`),
  not after data shapes (`Links`, `Branding`). Tracy navigates by what he can see.
- **`help` text says WHERE ON THE SITE a field appears**, and if it needs something from
  another app, how to go get it. That's the fix for the Booksy link sitting on its
  placeholder through 438 visitors.
- **Two editing models, and only two.** Form sections stage edits and commit via the
  `SaveBar` (nothing is live until Save). The media/board list screens act immediately
  and say so on screen via `.ad-instant`. Don't add a third.
- **Inline renames go through `store.queueSave`** (600ms debounce, keyed per row). The
  old panel fired one PUT per keystroke, so a rename raced itself on a phone connection.
- **`admin.css` is mobile-first.** Base styles target ~375px; the sidebar only appears at
  `min-width: 900px`. Inputs are 16px so iOS doesn't zoom on focus. The old panel had
  zero media queries and a fixed 208px rail, which left ~90px of content on a phone —
  and a barber edits his site standing in the shop, not at a desk.
- `.sh-admin-root` re-asserts `cursor`/`box-sizing`/font over `globals.css`, which is the Y2K
  desktop stylesheet and still loads on this route.

**Public component ↔ content-key wiring** (who reads what): `Ticker` → `ticker.text` ·
`Sticky` (hours) → `sticky.hours` · `Decal`s → `decal.webring`/`decal.new` · `MenuBar` →
`menubar.brand` · `Boot` → `boot.logo_img` · `BookACut` → `book.*` (+`book.hero_img`) ·
`Browser`/`AboutTracy` → `about.*` (+`about.headshot_img`) · `MessageBoard` →
`board.pinned`/`board.rules` (messages themselves come from `/api/board`, not `content`)
· `Gallery` → `/api/fits` (static `FITS` from `lib/config.ts` is only a pre-load flash
guard, not a fallback of record) · `SliceFM` → `/api/songs` · the built-in desktop icons
→ `icon.<key>_label` for every one, plus `icon.<key>_img` for the three loose photos
(migration `0006`; `<key>` is `IconConfig.key` in `lib/config.ts` — `book`, `about`,
`clips`, `fits`, `photo1..3`).

**`ICONS` positions and `DOCK_ITEMS` are still static** in `lib/config.ts`. The icon
*names and photos* became editable on 2026-08-02 (Cris asked, reversing the earlier
"leave desktop icons alone" call) but their **x/y stays in code** — that arrangement is
art-directed around the empty middle lane Tracy's own items fill. `DOCK_ITEMS` is
unchanged and still a product call: don't wire it without checking with Cris.

## Admin rebuild (2026-08-02) — what the production data proved

The v1 admin worked and Tracy used it, but reading the **live** D1 against what he'd
actually changed showed exactly where it failed him. Don't undo these fixes without
understanding the evidence behind them:

**What he did edit:** his whole bio, likes, tagline, CTA label, the brand spelling
(`slice hause` → `slice haus`), and he uploaded 7 gallery photos, renamed several and
deleted others. Photo upload was never the problem.

**What he never touched, after 438 visitors:** `booksy_url` (still `https://booksy.com`
— the booking button, the entire commercial point of the site), `insta_url` (still
pointing at Cris's account), `clips.video` (empty), and **zero songs**.

The pattern: he completed every task that was *a labelled text box in a tab he
understood*, and completed none that required leaving the admin to go fetch something,
or a file he doesn't have. So the rebuild targets exactly that:

1. **Start Here screen** (`sections/Home.tsx`) — anything still on a placeholder is
   surfaced on login with an inline input and a Save button, driven by `unsetWhen`
   predicates in `schema.ts`. No hunting; the one field that matters is the first thing
   he sees. Clears itself once everything's real.
2. **`help` text that says where a thing appears and how to get it** — e.g. the Booksy
   field spells out "open the Booksy app → your profile → Share my page → Copy link".
3. **Mobile-first CSS** — see the `admin.css` note above. This was the silent blocker:
   the old panel was structurally unusable on the device he actually holds.
4. **One SaveBar per screen** instead of ~20 per-field save buttons, plus a
   `beforeunload` guard so unsaved edits can't vanish.
5. **Rich-text fields get a formatting toolbar and a live "how it looks" preview** —
   he was editing raw `<br/>`/`<b>` HTML blind for `ticker.text`, `sticky.hours`, bio.
6. **Debounced renames** (`store.queueSave`) — the old inline rename fired one PUT per
   keystroke.
7. **Real `ConfirmDialog` + toasts** instead of `confirm()` and per-field "saved ✓".
8. **Booking badges made editable** (`book.chip1/2/3`, migration `0004`) — they were
   hardcoded in `BookACut.tsx`. An empty badge now hides itself.

**Deliberately NOT done** (product calls made with Cris, don't "fix" these):
- **Music stays MP3-upload only.** Considered adding a Spotify/SoundCloud embed mode the
  way video works, and rejected it — an embedded player can't be made to look native to
  the Winamp-style Slice FM window. The empty state now explains plainly that he needs an
  actual audio file and that a streaming link won't work, rather than leaving him stuck.
- **No services/pricing feature.** Only the three existing badges became editable.
- **Desktop icons + `DOCK_ITEMS` stay static** in `lib/config.ts` (unchanged prior call).
  → **Partly reversed 2026-08-02**: the icons' names and photos are now editable (see
  "Desktop folders & files"). Their positions, and all of `DOCK_ITEMS`, remain static.

## Desktop folders & files (2026-08-02)

Tracy can now put his **own** folders and files on the desktop from `/admin` →
**Files & Folders**. Four kinds: `folder`, `photo`, `note` (opens in a TextEdit-style
window), `link` (an internet shortcut). Files: `lib/desktopItems.ts` (types, caps,
colours, `layoutDesktopItems`) · `app/api/desktop` + `app/api/admin/desktop/*` ·
`components/windows/{FolderWindow,NoteWindow}.tsx` · `app/admin/sections/Files.tsx`.

Three rules, all enforced in the **API**, not the schema — don't relax them without
understanding why they're there:

1. **Depth is capped at one level** (desktop → folder → files). A folder may never have
   a parent and a folder may never be a child. Real nesting needs a real file browser;
   this needs to stay double-click-simple.
2. **Positions are NOT stored.** There is no x/y column. `layoutDesktopItems(n, sw, sh)`
   places icons client-side from `sort_order` against the live screen size, filling the
   lane the built-in icons deliberately leave empty — the middle column (x=168, 2 cols ×
   3 rows) on a laptop, the band under the last row (3 cols × 2 rows) on a phone. Both
   lanes hold exactly 6, which is why `DESKTOP_CAP = 6`. Tracy manages this from a phone
   and the built-in icons are art-directed at fixed coords for a wide screen, so any
   stored position would be wrong at some other size.
3. **`link` bodies must be http(s)** (`isSafeUrl`). A `javascript:` or `data:` URL on a
   desktop icon would be one-click XSS against every visitor.

Caps: **6** desktop icons, **30** files per folder. Tracy's items are additive to the
built-in `ICONS`, which keep their own art-directed positions.

### The built-in icons are listed here too

The tab originally showed only what Tracy added, so it read like his desktop was empty
while his real one had seven icons on it. It now opens with **"Already on your
desktop"** — all seven built-ins — above **"Your own files"**. Editable surface is
deliberately narrow:

- **every icon's name** → `icon.<key>_label`
- **the three loose photos' image** → `icon.<key>_img` (upload → resize → R2, same
  pipeline as everything else)
- **nothing is deletable, and positions aren't editable.** "Book a Cut" *is* the booking
  button and the fits folder *is* the gallery — a delete control there is a foot-gun with
  no upside. Each shortcut instead links to the tab that edits its contents
  (`ICON_EDITED_IN` in `lib/config.ts`), so the panel teaches Tracy where things live.
  If he ever wants to hide one, add a reversible `icon.<key>_hidden` key — don't add
  delete.

`Icon.tsx` no longer owns the Quick-Look list for these: `Desktop.tsx` builds it from the
live content keys and passes `onOpen`, because the photos are swappable now. The old
`DESKTOP_PHOTOS` export is gone; `PHOTO_ICONS` replaced it.

The `fits` icon's "N items" line and the gallery window's subtitle now come from the real
`/api/fits` count instead of a hardcoded `17`, which went stale the moment Tracy added a
photo.

**`store.setContentValue(key, value)`** is the instant-save path this section uses —
optimistic local echo + debounced PUT, so a single screen doesn't mix the two editing
models. Form screens still stage and commit through the SaveBar with `saveContent`.

Windows: folders and notes each get **one** window whose *contents* swap, driven by
`state.folderId` / `state.noteId` — exactly the pattern `state.browserPage` already uses.
Double-clicking a second folder re-points the existing window. No dynamic window
registry, so every window id stays known to `calcInitialWindows`.

### Landmine found while building this: zero-size mount

`Desktop.tsx` used to call `init(sw, sh)` once in a mount effect. A page that mounts
while its tab isn't laid out yet — a background tab, a restored session, an embedded
webview, the Claude-Browser preview — reports `clientWidth/clientHeight` of **0**. That
made `calcInitialWindows(0, 0)` take the phone branch on a 1254px desktop (every window
stacked at x=7), and `Sticky`/`Decal` computed `y = 0 - offset` and vanished above the
top of the screen — the hours sticky and two decals were simply **not visible**. It never
recovered, because the placement only ever ran once.

Fixed in two places, and both must stay:
- `Desktop.tsx` measures under a `ResizeObserver` and only calls `init` once a **real**
  size arrives; it also keeps a live `screenSize` in local state so Tracy's icons re-flow
  on resize while window positions stay where the visitor dragged them.
- `hooks/usePlaceOnce.ts` does the same for `Sticky` and `Decal` — run the placement once
  the screen is genuinely measurable, then stop observing.

Anything else that derives a position from `#desktop-screen`'s size must go through
`usePlaceOnce` rather than a bare mount effect.

## Admin visual language (restyled 2026-08-02)

The panel used to look like generic admin boilerplate. It now wears the **same material
language as the site it edits — Aqua**: brushed-metal title bar with traffic lights, a
pinstriped desktop, a Finder source list with aqua-gel selection, gel pill buttons,
inset form wells, a metal save-bar drawer, and a login card dressed as an OS window.
Orange stays the *action* colour (the site's accent — Start Here, Save, page icons);
aqua is *OS chrome* (selection, focus, navigation). Mirrors what the portfolio's admin
does with its own site's material language.

**What the styling is not allowed to cost** — these came out of watching what Tracy
actually managed to edit, and a restyle must never regress them:
- mobile-first; the sidebar only appears from 900px up
- 16px inputs (iOS won't zoom on focus) and 44px minimum touch targets
- body copy stays plain dark-on-white — **texture on chrome only**, never behind a
  paragraph, a field or a label
- no CRT, no scanlines, no custom cursor, no marquee, no motion behind content

Two structural notes: the file rows in `sections/Files.tsx` are **cards** (icon+name on
top, body full-width, controls in a footer) rather than three-column rows, because a
note's rich-text editor squeezed into a middle column was ~180px wide on a phone. And
folder/note thumbnails are **drawn in CSS**, not set as glyphs — the folder (`🗀`) and
document characters render nearly identically in most system fonts, which made the two
kinds indistinguishable at thumbnail size.

## Media size limits (as actually implemented)

| Kind | Max/file | Max count | Upload path | Notes |
|---|---|---|---|---|
| **Photo** (fits, headshot, hero, boot logo) | **4 MB** enforced server-side in `upload/[kind]/route.ts`; client resizes to 1600px long edge (JPEG q0.8, PNG kept as PNG for transparency) via `lib/resizeImage.ts` before upload | **60** (enforced in `POST /api/admin/fits`) | Buffered Worker proxy → `env.BUCKET.put()` | ~17 seeded originals still served straight from `/public` — see resolveSrc below |
| **Audio** (Slice FM songs) | **12 MB** enforced server-side | **24 songs** (enforced in `POST /api/admin/songs`) | Buffered Worker proxy → `env.BUCKET.put()` | Duration probed client-side via a temp `<audio>` element and stored in `songs.duration_s` |
| **Video** (Tracy Clips) | n/a — **not a file upload** | n/a | **Embed URL only** (`content.clips.video`) | YouTube/Vimeo/Google Drive/direct-file link, parsed by `lib/embedUrl.ts`. Zero R2 storage, zero upload-size concerns. |

Combined worst case (photos + audio only, video needs none) is well under **1 GB** vs the
10 GB R2 free cap — server-enforced caps make blowing the limit structurally difficult.
No Storage-usage tab exists yet (optional, not built — see checklist).

## Build checklist

### Phase 0 — Foundation & toolchain
- [x] Lock stack + write this plan
- [x] Install `@opennextjs/cloudflare@1.19.11` + `wrangler@4.101.0` (pinned)
- [x] `open-next.config.ts` (`defineCloudflareConfig`) + `initOpenNextCloudflareForDev()` in `next.config.ts`
- [x] `wrangler.jsonc` (DB + BUCKET bindings, `nodejs_compat` + `global_fetch_strictly_public`)
- [x] `package.json` scripts (`preview`/`deploy`/`upload`/`cf-typegen`) + `engines.node >=22`
- [x] D1 schema migration `migrations/0001_init.sql`
- [x] (Cris) `wrangler login` ✅ · `d1 create` ✅ (id `48ca479c…` wired into `wrangler.jsonc`) · R2 enabled + `slice-hause-media` bucket created ✅
- [x] Schema applied `--local` AND `--remote` (6 tables live) · content + fits seeded (`0002`/`0003`, both DBs); `songs` intentionally starts empty — that's Tracy's to fill via `/admin`
- [x] `npx wrangler types` → typed `env.DB` / `env.BUCKET`
- [x] **Binding spike**: `env.DB` verified in `next dev` AND live in production (`slice-hause.cri3tianv.workers.dev`) ✅

### Phase 1 — Data layer + public read APIs
- [x] `lib/db.ts` wrapper around `getCloudflareContext().env.DB`
- [x] `/api/board`, `/api/visits`, `/api/content`, `/api/songs`, `/api/fits` — all force-dynamic, D1-backed, tested ✅
- [x] `ContentProvider` feeds the site; static `lib/config` imports replaced across Browser/BookACut/Gallery/Ticker/Sticky/Decal/MenuBar/Boot. `Icon`/`Dock`/`DOCK_ITEMS` deliberately **left on static `lib/config`** (product call, see architecture section above) — not an oversight, don't wire without checking with Cris.

### Phase 2 — Make the fake parts real
- [x] **Board**: real shared D1 board (`GET/POST /api/board`), 280-char cap + IP-hash rate-limit (5/min), live-polls while open, pinned msg + rules from `content.board.pinned`/`board.rules` ✅
- [x] **Counter**: atomic D1 increment once/session, single shared source, `sh-visits` removed from Desktop.tsx + Browser.tsx ✅
- [x] **Slice FM**: real `<audio>` element, `src` from songs' R2 URL, starts **paused** (autoplay-safe, verified: readyState 4 / no errors); fake `setInterval` deleted ✅

### Phase 3 — Admin (`/admin`)
**v1 — text + links + board (this build):**
- [x] Interim **password login** — `lib/auth.ts` (HMAC-signed cookie, per-route check, **NO proxy.ts**); `/api/admin/login|logout|me`. Access-JWT swap deferred to when the domain lands.
- [x] Content API: `GET /api/content` (public) + `PUT /api/content` (auth) · `DELETE /api/board/[id]` (auth). Unauthed writes return 401 (verified).
- [x] Seed 23 editable content keys (`migrations/0002_seed_content.sql`, applied `--local`; `--remote` at deploy)
- [x] `/admin` shell + tabs **Links · Booking · About · Hours & Promo · Branding · Board**; every field prefilled, per-field save w/ "saved ✓", board moderation (delete) — verified working locally ✅
- [x] **ContentProvider** (`context/ContentContext.tsx`) — public site reads content from D1; edit→live loop verified (Browser/BookACut/MessageBoard/Ticker/Sticky/Decal/MenuBar/Desktop wired, static `lib/config` kept as fallbacks) ✅
- [x] (Cris) production admin password set via `wrangler secret put ADMIN_PASSWORD` ✅
- [x] **Deployed v1 LIVE** — `slice-hause.cri3tianv.workers.dev/admin` (login + edit text/links + board moderation), content seeded `--remote` (23 keys), prod auth verified ✅

**v2 — media uploads (DONE — deployed & verified):**
- [x] **Upload foundation**: `POST /api/admin/upload/[kind]` (auth + per-kind caps + type-check + buffered put → R2 + media row) · `GET /api/media/[...key]` (public, manual Range parse → 206/200/404, verified in real workerd) · `lib/media.ts` resolveSrc · seed 17 fits + image-keys (migration 0003, local+remote) ✅
- [x] Video = **embed** (YouTube/Vimeo/Google Drive/direct-file link via `lib/embedUrl.ts`) → no file upload, stays $0/mo, no @aws-sdk needed ✅
- [x] **Music**: real `<audio>` SliceFM + `GET /api/songs` + admin song routes (POST/PUT/DELETE/`reorder`, 24-song cap) + Music tab (upload, inline rename, ▲▼ reorder, per-row preview, client duration probe) — verified live: upload → real playback wiring → delete, all confirmed against remote R2/D1 ✅
- [x] **Photos**: Gallery.tsx wired to `/api/fits` (static list kept only as pre-load fallback) + admin fit routes (CRUD/`reorder`, 60-photo cap) + Photos tab (upload w/ client resize `lib/resizeImage.ts`, replace, rename, ▲▼ reorder, delete) — verified live end-to-end (upload → gallery reflects it → delete cleans up R2) ✅
- [x] **Image pickers**: headshot (`about.headshot_img`) + booking hero (`book.hero_img`) + boot logo (`boot.logo_img`) wired via `ImageFieldRow` (auto-resize, auto-save on upload) — logo swap verified live. Desktop icon photos deliberately left static per product call (their seeded-but-unwired content keys were removed so the admin never shows a dead control).
- [x] **Clips tab**: URL field + live preview (YouTube/Vimeo/Drive iframe or native `<video>` for direct links) → same parser drives the public TracyClips window — verified live with a real YouTube link.
- [x] Full **workerd** smoke test (`opennextjs-cloudflare preview`, Node 22) before deploy: upload, Range-serve, auth-gate, feeds all confirmed in real Cloudflare runtime, not just `next dev`.
- [x] **Deployed v2 LIVE** — verified in production: upload→R2→serve→Range all confirmed against the real bucket/database, unauth upload still 401s, test data cleaned from prod after verification ✅
- [ ] Storage tab (usage vs 10GB) — not built; optional nice-to-have, not required for Tracy to manage his media today

**v3 — desktop folders/files + admin restyle (2026-08-02):**
- [x] `desktop_items` table (migration `0005`) applied `--local` **and** `--remote` (2026-08-02) — 8 tables live in prod, verified via `sqlite_master`
- [x] `GET /api/desktop` + `POST/PUT/DELETE /api/admin/desktop[/id|/reorder]`, depth/cap/URL rules enforced server-side
- [x] Public side: new icon glyphs (folder colours, note, shortcut), `FolderWindow`, `NoteWindow`, viewport-aware auto-layout
- [x] Admin **Files & Folders** section — create/rename/reorder/delete, drill into a folder, folder colours, note rich-text, link validation
- [x] Admin restyled to the site's Aqua material language (mobile rules preserved — see "Admin visual language")
- [x] Fixed the zero-size-mount bug that hid the hours sticky + two decals and laid the desktop out in phone mode (see the landmine above)
- [x] Browser window (`.bpage`) scrolls again — `flex: 1` had cancelled its `height`, so the page grew instead of scrolling
- [x] Built-in `ICONS` surfaced in the Files & Folders tab — names editable, the three loose photos swappable, shortcuts deep-link to the tab that edits their contents (migration `0006`, applied `--local` and `--remote`). Partly reverses the old "desktop icons stay static" call, at Cris's request.
- [x] **Deployed LIVE 2026-08-02** (version `7c46d44f`). Verified against production: `/api/desktop` 200, all four `/api/admin/desktop*` writes 401 unauthenticated, existing feeds (content/songs/fits/visits) still 200, security headers intact, `.bpage` scrolls (392 visible / 747 content), sticky + all three decals back on-screen. Note: a newly deployed route can 404 for ~a minute while it propagates — retry before assuming the build dropped it.

**later — on custom domain:**
- [x] Cloudflare Access on `slicemethod.com/admin*` + `/api/admin*`; password replaced with Access JWT verification (2026-10-13).

### Phase 4 — Ship
- [x] **DEPLOYED LIVE** → `https://slicemethod.com` (Workers); build runs on Node 22 via nvm; D1/R2 verified. The original `slice-hause.cri3tianv.workers.dev` deployment is now disabled in favor of the custom domain ✅
- [x] seed content/songs/fits `--remote` (done — no separate R2 secrets needed: uploads proxy through the Worker via the `env.BUCKET` binding, not presigned S3 URLs, so `R2_ACCESS_KEY_ID`/`R2_SECRET_ACCESS_KEY` were never required)
- [x] `slicemethod.com` live on Cloudflare; Access blocks unauthenticated admin requests; public D1/R2 feeds verified (2026-10-13).
- [x] Replace placeholder Booksy URL — `booksy_url` set to `http://slicehaus.booksy.com/k/` in local and remote D1 (2026-10-09); confirmed through the live `/api/content` feed.
- [x] Add “Alter Ego (KAYTRANADA Remix / End Part Loop)” — Doechii & JT ([supplied video](https://www.youtube.com/watch?v=floAJubfdP8)) as Slice FM's first track (2026-10-09). MP3 saved to Cris's Desktop and uploaded to local + remote R2, with song/media records in both D1 databases; 8:34, 192 kbps, 12,339,692 bytes (under the 12 MB cap). Live feed has 13 songs; the previous 12 retain their order. Audio verified against the Desktop file, including HTTP 206 seeking.
- [ ] Replace placeholder IG URL + add Tracy's real songs/photos/clip. **Outstanding as of 2026-08-02** — `insta_url` pointed at Cris's account. The rebuilt admin surfaces placeholder links on the Start Here screen with inline fix-it inputs, so this is Tracy's to finish. Booksy was completed separately above.
- [ ] **OOOO CHILE** 🎉

## Human to-dos (Cris) — the parts an agent can't do
1. **Cloudflare account**: `wrangler login`, then create the D1 db + R2 bucket (commands above), paste the `database_id` into `wrangler.jsonc`. ✅ done
2. **Domain**: `slicemethod.com` bought through Cloudflare and connected to the Worker ✅. The older Wix `slicehaus.net` plan is superseded.
3. **Cloudflare Access**: configured for Tracy and Cris ✅; see current auth architecture above.
4. **Node 22 LTS** for `npm run preview`/`deploy` (nvm/volta). ✅ handled per-deploy via nvm.
5. **Real content**: Tracy's Booksy URL is set ✅ (2026-10-09). IG handle remains to be confirmed — everything else (songs/photos/clip link) he can now set himself via `/admin`.
6. **Migration `0005_desktop_items.sql`** — applied `--local` and `--remote` ✅ (2026-08-02).
   Production starts empty (`/api/desktop` → `{"items":[]}`), which is correct: it's
   Tracy's to fill from `/admin` → Files & Folders. Local D1 additionally has three sample
   items (a "shop pics" folder, a prices note, a booksy shortcut) seeded while building the
   feature — they exist **only** locally and never reach production; delete them whenever.
7. **Legacy password secrets**: `ADMIN_PASSWORD` and `SESSION_SECRET` deleted from the Worker and local `.dev.vars` after live verification ✅ (2026-10-13).


## 🎉 The payoff
When **every box above is checked**, the assistant gets to yell **"OOOO CHILE 🎉"** — and not one second before.

## Access migration notes (2026-10-13)

- All admin CSS class/animation names now use `sh-admin-*`, replacing `ad-*`: browser cosmetic filters hid both `.ad-root` and `.ad-main` (`display:none` despite the site stylesheet). CSS was compared against the original with just that prefix substitution and was otherwise byte-identical; the Aqua materials and layout are preserved.
- Existing dependency audit findings remain outside this auth migration: the pinned Next/OpenNext/Wrangler stack needs a separate compatibility-tested security update. Do not claim a clean dependency audit.
- Deployed code release `8bd9ea4c-2b21-4b28-86a3-a0d243fea1ee` (then retired the two legacy secrets). Live email-code sign-in, authenticated text save/restore, logout, and desktop/390px mobile layouts verified. Existing content, song order and gallery data match the pre-migration snapshots; audio Range seeking remains 206. Unauthenticated admin traffic redirects to Access, old public writes return 405/404, workers.dev is 404.
