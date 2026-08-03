-- Tracy's own desktop: folders he names, and files (photos / notes / links) he
-- drops on the desktop or inside one of those folders.
--
-- Three deliberate constraints, all enforced in the API rather than here:
--   1. Depth is capped at ONE level (desktop → folder → files). A folder may
--      never have a parent, and a folder may never be a child. Real nesting
--      needs a real file browser; this needs to stay double-click-simple.
--   2. Positions are NOT stored. Icons are auto-laid-out client-side from
--      sort_order against the live screen size — the built-in icons in
--      lib/config.ts are art-directed at fixed coords for a wide screen, and
--      Tracy manages this from a phone, so asking him to place things by hand
--      would be both hostile and wrong at other viewport sizes.
--   3. The built-in icons stay static in lib/config.ts (existing product call,
--      see AGENTS.md). Everything in this table is ADDITIVE to those.
--
-- Apply to BOTH databases (--local and --remote are separate):
--   npx wrangler d1 execute slice-hause-db --local  --file=./migrations/0005_desktop_items.sql
--   npx wrangler d1 execute slice-hause-db --remote --file=./migrations/0005_desktop_items.sql

CREATE TABLE IF NOT EXISTS desktop_items (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  parent_id   INTEGER REFERENCES desktop_items(id) ON DELETE CASCADE, -- NULL = sits on the desktop
  kind        TEXT    NOT NULL CHECK (kind IN ('folder','photo','note','link')),
  name        TEXT    NOT NULL,                -- the label under the icon
  body        TEXT,                            -- note: HTML · link: the URL · folder/photo: unused
  r2_key      TEXT,                            -- photo: photos/<uuid>.jpg (or a seeded /assets path)
  style       TEXT,                            -- folder colour: pnk | blu | org | pur | ylw
  sort_order  INTEGER NOT NULL DEFAULT 0,
  is_active   INTEGER NOT NULL DEFAULT 1,
  created_at  INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE INDEX IF NOT EXISTS idx_desktop_items_tree
  ON desktop_items (parent_id, is_active, sort_order);
