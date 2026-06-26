-- =============================================================
-- Slice Hause — D1 schema (SQLite / Cloudflare D1)
-- Apply: npx wrangler d1 migrations apply slice-hause-db --local
--        npx wrangler d1 migrations apply slice-hause-db --remote
-- NOTE: --local and --remote are SEPARATE databases. Apply to BOTH.
-- =============================================================

-- ---- 1. MESSAGE BOARD ----------------------------------------
-- Shared, server-stored board. Soft-delete (status) so moderation
-- is reversible. Public POST is rate-limited via ip_hash.
CREATE TABLE IF NOT EXISTS messages (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  nick        TEXT    NOT NULL,
  body        TEXT    NOT NULL CHECK (length(body) <= 280),
  color       TEXT,
  is_pinned   INTEGER NOT NULL DEFAULT 0,
  is_mod      INTEGER NOT NULL DEFAULT 0,
  status      TEXT    NOT NULL DEFAULT 'visible' CHECK (status IN ('visible','hidden','deleted')),
  ip_hash     TEXT,
  created_at  INTEGER NOT NULL DEFAULT (unixepoch()),
  deleted_at  INTEGER
);
CREATE INDEX IF NOT EXISTS idx_messages_feed    ON messages (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_ratelim ON messages (ip_hash, created_at);

-- ---- 2. VISITOR COUNTER --------------------------------------
-- Single-row global counter. ALWAYS increment atomically:
--   INSERT INTO visitor_counter (id, value) VALUES (1, 1)
--   ON CONFLICT(id) DO UPDATE SET value = value + 1;
-- Never read-then-write (lost-update race under concurrent visits).
CREATE TABLE IF NOT EXISTS visitor_counter (
  id          INTEGER PRIMARY KEY CHECK (id = 1),
  value       INTEGER NOT NULL DEFAULT 419,   -- preserves the "000420" vanity seed
  updated_at  INTEGER NOT NULL DEFAULT (unixepoch())
);
INSERT OR IGNORE INTO visitor_counter (id, value) VALUES (1, 419);

-- ---- 3. SONGS (Slice FM) -------------------------------------
CREATE TABLE IF NOT EXISTS songs (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  title       TEXT    NOT NULL,
  artist      TEXT    NOT NULL,
  r2_key      TEXT    NOT NULL,                -- audio/<uuid>.mp3
  duration    TEXT,                            -- 'm:ss' fallback label
  duration_s  INTEGER,
  bytes       INTEGER,
  cover_key   TEXT,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  is_active   INTEGER NOT NULL DEFAULT 1,
  created_at  INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS idx_songs_order ON songs (is_active, sort_order);

-- ---- 4. MEDIA REGISTRY ---------------------------------------
-- One row per uploaded R2 object. Powers the storage-usage meter
-- and safe orphan cleanup.
CREATE TABLE IF NOT EXISTS media (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  r2_key      TEXT    NOT NULL UNIQUE,
  kind        TEXT    NOT NULL CHECK (kind IN ('photo','audio','video','cover','logo')),
  bytes       INTEGER NOT NULL DEFAULT 0,
  mime        TEXT,
  width       INTEGER,
  height      INTEGER,
  uploaded_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS idx_media_kind ON media (kind);

-- ---- 5. GALLERY FITS -----------------------------------------
CREATE TABLE IF NOT EXISTS fits (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL,                -- caption, shown as {name}.JPG
  r2_key      TEXT    NOT NULL,                -- photos/fits/<uuid>.jpg
  sort_order  INTEGER NOT NULL DEFAULT 0,
  is_active   INTEGER NOT NULL DEFAULT 1,
  created_at  INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS idx_fits_order ON fits (is_active, sort_order);

-- ---- 6. CONTENT / SETTINGS KEY-VALUE STORE -------------------
-- Every editable string/url/richtext/image-ref/list. type tells
-- the admin which control to render; tab groups them.
CREATE TABLE IF NOT EXISTS content (
  key         TEXT    PRIMARY KEY,
  value_text  TEXT,
  value_json  TEXT,
  type        TEXT    NOT NULL DEFAULT 'text'
              CHECK (type IN ('text','url','richtext','image','list','json')),
  label       TEXT,
  tab         TEXT,
  updated_at  INTEGER NOT NULL DEFAULT (unixepoch())
);
