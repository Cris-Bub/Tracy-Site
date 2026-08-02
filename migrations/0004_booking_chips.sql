-- The three badges under the Book a Cut tagline used to be hardcoded in
-- components/windows/BookACut.tsx, so Tracy couldn't touch them. Seed them
-- with their existing values so the window renders identically until he edits.
--
-- Idempotent: INSERT OR IGNORE never clobbers an admin edit.
-- Apply to BOTH: wrangler d1 execute slice-hause-db --local  --file=./migrations/0004_booking_chips.sql
--                wrangler d1 execute slice-hause-db --remote --file=./migrations/0004_booking_chips.sql

INSERT OR IGNORE INTO content (key, value_text, type, label, tab) VALUES
 ('book.chip1','✂ 9 yrs sharp','text','Booking badge 1','Booking'),
 ('book.chip2','★ high-end fades','text','Booking badge 2','Booking'),
 ('book.chip3','✦ walk-ins ok','text','Booking badge 3','Booking');
