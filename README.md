# Slice Hause

A Y2K desktop-OS website for Tracy ("Slice"), a barber. The whole site is a fake retro
operating system — draggable windows, a dock, a boot splash, a CRT overlay — and every
window is a real feature, not a prop. Live at
**[slicemethod.com](https://slicemethod.com)**. The older Wix domain plan is superseded.

## What's here

- **The desktop** (`/`) — Book a Cut (the Booksy CTA), Slice FM (a real audio player),
  the fits gallery, a shared message board, a video window, a fake browser holding
  Tracy's "about" page, plus folders and files Tracy puts on the desktop himself.
- **Admin** (`/admin`) — where Tracy edits every string, link, photo, song, folder and
  note on the site, from his phone. Styled as one more window in his own OS.
  Cloudflare Access sends a sign-in code to the approved Tracy/Cris email addresses.
- **Backend** — one Cloudflare Worker (Next.js via OpenNext), D1 for content, R2 for
  uploaded photos and audio. Runs entirely on free tiers.

## Stack

Next.js 16 + React 19 + TypeScript, deployed as a single **Cloudflare Worker** via
`@opennextjs/cloudflare` — *not* Pages, and not `@cloudflare/next-on-pages` (both of
those paths are deprecated for Next). D1 (`DB`) for data, R2 (`BUCKET`) for media.

## Local development

```bash
npm install
```

```bash
npm run dev
```

`next dev` on http://localhost:3000, backed by the **local** D1/R2 simulation in
`.wrangler/state` — completely separate from production data, safe to experiment
against. Public routes work locally. Admin routes deliberately require a valid
Cloudflare Access JWT even locally; there is no development/password bypass.
`npm run test:auth` verifies authentication with signed test identities without
using production credentials. Use the protected live admin for browser sign-in.

To exercise the real Cloudflare runtime (workerd) before deploying:

```bash
npm run preview
```

Build and deploy both need **Node 22 LTS** (`nvm use 22`) — the OpenNext build is
unverified on newer. `next dev` is fine on anything.

## Deploy

```bash
npm run deploy
```

Straight to production. There is no staging environment.

## Migrations

`--local` and `--remote` D1 are **separate databases**. Every migration has to run
against both, or production launches with empty tables and the site renders blank:

```bash
npx wrangler d1 execute slice-hause-db --local --file=./migrations/0005_desktop_items.sql
```

```bash
npx wrangler d1 execute slice-hause-db --remote --file=./migrations/0005_desktop_items.sql
```

Then confirm the live site actually reads data back before calling it done:

```bash
curl -s https://slicemethod.com/api/content | head -c 300
```

## Other useful commands

- `npx tsc --noEmit` — typecheck
- `npm run lint` — eslint
- `npm run test:auth` — signed-token and cross-site mutation checks (Node 22)
- Access app **Slice Haus admin** protects `/admin*` and `/api/admin*`. Keep those
  paths covered, JWT verification enabled, and workers.dev/preview URLs disabled.
- `npx wrangler d1 execute slice-hause-db --remote --command "SELECT * FROM content"` —
  query production data directly

---

## 📌 Keeping the docs current — read this before you finish

**[`AGENTS.md`](./AGENTS.md) is the source of truth for this project.** It holds the
locked architecture decisions, the landmines that have already bitten someone, the
product calls that were made deliberately (and shouldn't be "fixed"), and the build
checklist. `CLAUDE.md` just includes it.

**Every Claude Code instance — or any other agent, or any human — working in this repo
is expected to update the docs as part of the change, not afterwards.** Specifically:

1. **Update `AGENTS.md`** whenever the shape of the system changes: a new table, a new
   API route, a new component wired to a content key, a changed cap or limit, a landmine
   you hit, or a product decision made with Cris. The "How it currently works" section
   exists to orient a fresh agent picking this up cold — if it's stale it's worse than
   nothing.
2. **Update this README** when the setup, commands, stack or top-level feature list
   change — anything someone needs before they can run the thing.
3. **Tick the checklist boxes** in `AGENTS.md` as work lands. `[x]` done, `[ ]` todo,
   `(Cris)` means it needs the human (an account, a secret, a domain).
4. **If you notice the docs are already wrong**, fix them in the same pass, even if it
   wasn't your change that made them wrong. Don't leave it for the next agent.

A change that alters behaviour but leaves the docs describing the old behaviour is not
finished.
