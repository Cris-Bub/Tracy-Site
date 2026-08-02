-- Seeds the 17 fits + image content-keys + the clips embed key, all holding the
-- EXISTING /assets paths (or empty) so the site renders day-one against an empty
-- R2 bucket. Idempotent (INSERT OR IGNORE). Apply to BOTH --local AND --remote.

-- ---- FITS (order preserved from lib/config.ts FITS) ----
INSERT OR IGNORE INTO fits (name, r2_key, sort_order, is_active) VALUES
 ('sunday_fit',     '/assets/photos/tracy-fitPics.jpg',     0,  1),
 ('thrift_haul',    '/assets/photos/tracy-fitPics-2.jpg',   1,  1),
 ('denim_on_denim', '/assets/photos/tracy-fitPics-3.jpg',   2,  1),
 ('varsity_szn',    '/assets/photos/tracy-fitPics-4.jpg',   3,  1),
 ('loafers',        '/assets/photos/tracy-fitPics-5.jpg',   4,  1),
 ('fit_check_04',   '/assets/photos/tracy-fitPics-7.jpg',   5,  1),
 ('puffer_szn',     '/assets/photos/tracy-fitPics-9.jpg',   6,  1),
 ('vintage_levis',  '/assets/photos/tracy-fitPics-11.jpg',  7,  1),
 ('the_drip',       '/assets/photos/tracy-fitPics-13.jpg',  8,  1),
 ('layered_up',     '/assets/photos/tracy-fitPics-15.jpg',  9,  1),
 ('clean_drip',     '/assets/photos/tracy-fitPics-16.jpg',  10, 1),
 ('weekend_fit',    '/assets/photos/tracy-fitPics-17.jpg',  11, 1),
 ('city_fit',       '/assets/photos/tracy-fitPics-19.jpg',  12, 1),
 ('all_black',      '/assets/photos/tracy-fitPics-22.jpg',  13, 1),
 ('fresh_set',      '/assets/photos/tracy-fitPics-24.jpg',  14, 1),
 ('fit_26',         '/assets/photos/tracy-fitPics-26.jpg',  15, 1),
 ('the_look',       '/assets/photos/tracy-fitPics-27.jpg',  16, 1);

-- ---- IMAGE content-keys (singleton site images; value = current /assets path) ----
INSERT OR IGNORE INTO content (key, value_text, type, label, tab) VALUES
 ('about.headshot_img', '/assets/photos/slice-BW-headshot.jpg',                  'image', 'About headshot photo',         'About'),
 ('book.hero_img',      '/assets/photos/slice-smilingWithClippers-studio.jpg',   'image', 'Booking window hero photo',    'Booking'),
 ('desktop.icon1_img',  '/assets/photos/slice-smilingWithClippers-studio-2.jpg', 'image', 'Desktop photo 1 (fresh_fade)', 'Branding'),
 ('desktop.icon2_img',  '/assets/photos/slice-happy-playful.jpg',                'image', 'Desktop photo 2 (shop_vibes)', 'Branding'),
 ('desktop.icon3_img',  '/assets/photos/slice-thinking-upperbody-studioshot.jpg','image', 'Desktop photo 3 (IMG_4302)',   'Branding'),
 ('boot.logo_img',      '/assets/slice-hause-logo-boot.png',                     'image', 'Boot splash logo',             'Branding');

-- ---- CLIPS (embed URL, not an upload) ----
INSERT OR IGNORE INTO content (key, value_text, type, label, tab) VALUES
 ('clips.video', '', 'url',  'Video link (YouTube / Vimeo) — paste a URL', 'Clips'),
 ('clips.title', 'tracy_clips.mov', 'text', 'Clips window title', 'Clips');
