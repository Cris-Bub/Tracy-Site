export const BOOKSY = 'https://booksy.com'; // TODO: swap for Tracy's real Booksy URL
export const INSTA = 'https://www.instagram.com/cris.villl/'; // TODO: swap for Tracy's IG

export const TRACKS = [
  { t: 'We Find Love — Daniel Caesar', d: '5:25' },
  { t: 'Ne Me Quitte Pas — Nina Simone', d: '2:49' },
  { t: 'Telephones — Vince Staples', d: '3:14' },
  { t: 'After The Storm — Kali Uchis', d: '3:59' },
  { t: 'Gold — Brockhampton', d: '3:01' },
  { t: "Best Part — H.E.R.", d: '3:35' },
  { t: 'Lost — Frank Ocean', d: '3:55' },
];

export interface IconConfig {
  label: string;
  meta?: string;
  open: string;
  x?: number;
  y?: number;
  rx?: number;
  type: string;
  ph?: string;
  badge?: string;
  src?: string;
}

export const ICONS: IconConfig[] = [
  { x: 38,  y: 50,  label: 'Book a Cut',           meta: 'Booksy.app',  open: 'book',     type: 'squircle-orange', badge: '1' },
  { x: 42,  y: 188, label: 'about_tracy.html',      meta: '6 KB',        open: 'aboutPage',type: 'doc-html' },
  { x: 38,  y: 322, label: 'tracy_clips.mov',       meta: '00:48',       open: 'mov',      type: 'photo-dark', ph: '▶ .MOV' },
  { rx: 34, y: 46,  label: 'fits 🔥',               meta: '17 items',    open: 'gallery',  type: 'folder-pnk' },
  { rx: 152,y: 74,  label: 'fresh_fade_07.JPG',     meta: '4608×3072',   open: 'gallery',  type: 'photo', src: '/assets/photos/slice-smilingWithClippers-studio-2.jpg' },
  { rx: 34, y: 196, label: 'shop_vibes.JPG',        meta: '4608×3072',   open: 'gallery',  type: 'photo', src: '/assets/photos/slice-happy-playful.jpg' },
  { rx: 150,y: 320, label: 'IMG_4302.JPG',          meta: '1.2 MB',      open: 'gallery',  type: 'photo', src: '/assets/photos/slice-thinking-upperbody-studioshot.jpg' },
];

// The real image files sitting on the desktop (the .JPG icons) — double-clicking
// one opens it in the same Quick-Look lightbox the gallery uses, and you can
// flip between them. The .mov placeholder has no `src`, so it's excluded.
export const DESKTOP_PHOTOS: { name: string; src: string }[] = ICONS
  .filter((i): i is IconConfig & { src: string } => !!i.src && i.type.startsWith('photo'))
  .map(i => ({ name: i.label, src: i.src }));

export interface DockItemConfig {
  sep?: boolean;
  win?: string;
  label?: string;
  sym?: string;
  bg?: string;
  act?: string;
}

export const DOCK_ITEMS: DockItemConfig[] = [
  { win: 'book',    label: 'Book a Cut',    sym: '✂', bg: 'linear-gradient(#ffb877,#e8732a)' },
  { win: 'fm',      label: 'Slice FM',      sym: '♫', bg: 'linear-gradient(#37e272,#128a40)' },
  { win: 'browser', label: 'SliceScape',   sym: '◎', bg: 'linear-gradient(#7fc0ff,#2f7ad6)', act: 'about' },
  { win: 'board',   label: 'Message Board',sym: '✉', bg: 'linear-gradient(#ffe07a,#f4b43a)' },
  { sep: true },
  { win: 'gallery', label: 'fits 🔥',      sym: '❖', bg: 'linear-gradient(#f7a0c0,#e85a8f)' },
  { win: 'mov',     label: 'Tracy Clips',  sym: '▶', bg: 'linear-gradient(#d3a0ff,#8a5ad9)' },
];

export const MSG_SEED = [
  { k: 'velvet_taper_07', x: 'first!!! lol' },
  { k: 'fresh_fade_22', x: 'the lineup tracy gave me friday is STILL crispy' },
  { k: 'chrome_buzz_91', x: 'playlist in the shop goes crazy' },
  { k: 'lowkey_mullet_13', x: 'walked in a guy. walked out THAT guy.' },
];

export const NICK_ADJ = ['fresh','wavy','crispy','velvet','chrome','lowkey','turbo','golden','silky','mystic'];
export const NICK_CUT = ['fade','taper','mullet','buzz','lineup','caesar','flattop','blowout','waves','part'];

export const FITS: { name: string; src: string }[] = [
  { name: 'sunday_fit',     src: '/assets/photos/tracy-fitPics.jpg' },
  { name: 'thrift_haul',    src: '/assets/photos/tracy-fitPics-2.jpg' },
  { name: 'denim_on_denim', src: '/assets/photos/tracy-fitPics-3.jpg' },
  { name: 'varsity_szn',    src: '/assets/photos/tracy-fitPics-4.jpg' },
  { name: 'loafers',        src: '/assets/photos/tracy-fitPics-5.jpg' },
  { name: 'fit_check_04',   src: '/assets/photos/tracy-fitPics-7.jpg' },
  { name: 'puffer_szn',     src: '/assets/photos/tracy-fitPics-9.jpg' },
  { name: 'vintage_levis',  src: '/assets/photos/tracy-fitPics-11.jpg' },
  { name: 'the_drip',       src: '/assets/photos/tracy-fitPics-13.jpg' },
  { name: 'layered_up',     src: '/assets/photos/tracy-fitPics-15.jpg' },
  { name: 'clean_drip',     src: '/assets/photos/tracy-fitPics-16.jpg' },
  { name: 'weekend_fit',    src: '/assets/photos/tracy-fitPics-17.jpg' },
  { name: 'city_fit',       src: '/assets/photos/tracy-fitPics-19.jpg' },
  { name: 'all_black',      src: '/assets/photos/tracy-fitPics-22.jpg' },
  { name: 'fresh_set',      src: '/assets/photos/tracy-fitPics-24.jpg' },
  { name: 'fit_26',         src: '/assets/photos/tracy-fitPics-26.jpg' },
  { name: 'the_look',       src: '/assets/photos/tracy-fitPics-27.jpg' },
];
