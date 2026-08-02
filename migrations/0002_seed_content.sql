-- Seed editable content. Idempotent: INSERT OR IGNORE never clobbers admin edits.
-- Apply to BOTH: wrangler d1 execute slice-hause-db --local  --file=./migrations/0002_seed_content.sql
--                wrangler d1 execute slice-hause-db --remote --file=./migrations/0002_seed_content.sql

INSERT OR IGNORE INTO content (key, value_text, type, label, tab) VALUES
 ('booksy_url','https://booksy.com','url','Booksy booking URL','Links'),
 ('insta_url','https://www.instagram.com/cris.villl/','url','Instagram URL (keep trailing slash)','Links'),
 ('menubar.brand','slice hause','text','Menu bar name','Branding'),
 ('site.title','slice hause','text','Browser tab title','Branding'),
 ('site.description','tracy''s desktop','text','Site description','Branding'),
 ('sticky.hours','HRS:<br/>tue–sat · 10–7<br/><b>walk-ins</b> if i''m free<br/>dm to lock a time','richtext','Sticky note — hours (use <br/> for new lines)','Hours & Promo'),
 ('ticker.text','★ welcome 2 slice hause ★ now booking fall fades ★ turn ur sound on ♫ ★ walk a guy in, walk that guy out ✂ ★ tracy iz IN ★ drop a msg on the board ✉ ★ best viewed in living color ★','richtext','News ticker','Hours & Promo'),
 ('decal.webring','◄ ✦ slice webring ✦ ►','text','Webring decal','Hours & Promo'),
 ('decal.new','★ NEW ★ fall fades','text','NEW star decal','Hours & Promo'),
 ('book.hero_burst','FALL'||char(10)||'FADES','text','Booking hero burst','Booking'),
 ('book.headline','fresh cuts, high end.','text','Booking headline','Booking'),
 ('book.tagline','walk in a guy. walk out that guy. ✂','text','Booking tagline','Booking'),
 ('book.cta_label','✂ BOOK ON BOOKSY','text','Booking button label','Booking'),
 ('book.urgency','✦ only a few slots left this week ✦','text','Booking urgency line','Booking'),
 ('about.welcome','★·.·´¯`·.·★ welcome 2 tracy''s page ★ thanx 4 stopping by ★ u r appreciated ★ tell ur friends ★·.·´¯`·.·★','text','About welcome marquee','About'),
 ('about.bio','yo!! u found my page. i''m <b>tracy</b> a.k.a. <span class="rainbow">SLICE</span> ✂ — barber, archivist of the fresh, certified menace w/ the clippers. been shaping heads + fits in the city for 9 years.','richtext','About bio (HTML ok)','About'),
 ('about.likes','vintage tailoring · soul on vinyl · film cameras · stardew valley (don''t ask about the chickens) · a clean line-up that lasts','richtext','About — likes','About'),
 ('about.dislikes','crooked hairlines · dull blades · ppl who no-show · when the fit don''t match the fade','richtext','About — dislikes','About'),
 ('about.tagline','the chair is a vibe. pull up.','text','About closing line','About'),
 ('about.caption','me, circa rn','text','About headshot caption','About'),
 ('about.footer','made by tracy w/ notepad.exe · best viewed 800×600 · © 2003 5ever','text','About footer','About'),
 ('board.pinned','welcome 2 the board — hype only in here. no haters, no no-shows. now say sumthin ✂','richtext','Board pinned message','Board'),
 ('board.rules','★ keep it crispy ★ no haters ★ no no-shows ★ tracy iz watching 👁 ★ hype only ★ sign the book ✂','richtext','Board rules marquee','Board');
