-- The seven icons that ship with the site (lib/config.ts ICONS) used to be
-- pure code, so the Files & Folders tab showed Tracy an empty desktop while his
-- actual desktop had seven things on it. These keys make their NAMES editable,
-- and the three loose photos swappable, without moving them: their x/y stay in
-- lib/config.ts because that layout is art-directed.
--
-- Reverses the earlier "leave desktop icons static" product call — Cris asked
-- for it on 2026-08-02 so the admin matches what Tracy sees.
--
-- Seeded with the exact current values, so the desktop renders identically
-- until he edits something. Idempotent: INSERT OR IGNORE never clobbers an edit.
--
-- Apply to BOTH databases:
--   npx wrangler d1 execute slice-hause-db --local  --file=./migrations/0006_desktop_icons.sql
--   npx wrangler d1 execute slice-hause-db --remote --file=./migrations/0006_desktop_icons.sql

INSERT OR IGNORE INTO content (key, value_text, type, label, tab) VALUES
 ('icon.book_label',   'Book a Cut',                                              'text',  'Book a Cut icon name',   'Files'),
 ('icon.about_label',  'about_tracy.html',                                        'text',  'About icon name',        'Files'),
 ('icon.clips_label',  'tracy_clips.mov',                                         'text',  'Clips icon name',        'Files'),
 ('icon.fits_label',   'fits 🔥',                                                 'text',  'fits folder name',       'Files'),
 ('icon.photo1_label', 'fresh_fade_07.JPG',                                       'text',  'Desktop photo 1 name',   'Files'),
 ('icon.photo1_img',   '/assets/photos/slice-smilingWithClippers-studio-2.jpg',   'image', 'Desktop photo 1',        'Files'),
 ('icon.photo2_label', 'shop_vibes.JPG',                                          'text',  'Desktop photo 2 name',   'Files'),
 ('icon.photo2_img',   '/assets/photos/slice-happy-playful.jpg',                  'image', 'Desktop photo 2',        'Files'),
 ('icon.photo3_label', 'IMG_4302.JPG',                                            'text',  'Desktop photo 3 name',   'Files'),
 ('icon.photo3_img',   '/assets/photos/slice-thinking-upperbody-studioshot.jpg',  'image', 'Desktop photo 3',        'Files');
