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
  /** Stable id. Addresses this icon's editable content keys
   *  (`icon.<key>_label`, and `icon.<key>_img` for the photos) and gives the
   *  admin's Files & Folders tab something to list it under. Never change one
   *  without a migration — the keys are already in the DB. */
  key: string;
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

// The icons that ship with the site. Their POSITIONS stay here on purpose —
// this arrangement is art-directed around a deliberately empty middle lane
// (which is where Tracy's own items land, see lib/desktopItems.ts). Their names
// and photos are editable via the content keys above; see migration 0006.
export const ICONS: IconConfig[] = [
  { key: 'book',   x: 38,  y: 50,  label: 'Book a Cut',       meta: 'Booksy.app',  open: 'book',     type: 'squircle-orange', badge: '1' },
  { key: 'about',  x: 42,  y: 188, label: 'about_tracy.html', meta: '6 KB',        open: 'aboutPage',type: 'doc-html' },
  { key: 'clips',  x: 38,  y: 322, label: 'tracy_clips.mov',  meta: '00:48',       open: 'mov',      type: 'photo-dark', ph: '▶ .MOV' },
  { key: 'fits',   rx: 34, y: 46,  label: 'fits 🔥',          meta: '17 items',    open: 'gallery',  type: 'folder-pnk' },
  { key: 'photo1', rx: 152,y: 74,  label: 'fresh_fade_07.JPG',meta: '4608×3072',   open: 'gallery',  type: 'photo', src: '/assets/photos/slice-smilingWithClippers-studio-2.jpg' },
  { key: 'photo2', rx: 34, y: 196, label: 'shop_vibes.JPG',   meta: '4608×3072',   open: 'gallery',  type: 'photo', src: '/assets/photos/slice-happy-playful.jpg' },
  { key: 'photo3', rx: 150,y: 320, label: 'IMG_4302.JPG',     meta: '1.2 MB',      open: 'gallery',  type: 'photo', src: '/assets/photos/slice-thinking-upperbody-studioshot.jpg' },
];

/** The loose photo files on the desktop — the ones Tracy can rename and swap.
 *  Everything else is a shortcut to a window. */
export const PHOTO_ICONS = ICONS.filter((i) => i.type === 'photo');

/** Which admin section edits what's *inside* each built-in icon. Powers the
 *  "Edit what's in it →" deep-link on the Files & Folders tab. */
export const ICON_EDITED_IN: Record<string, { section: string; what: string }> = {
  book:  { section: 'booking', what: 'Book a Cut' },
  about: { section: 'about',   what: 'About Me' },
  clips: { section: 'clips',   what: 'Tracy Clips' },
  fits:  { section: 'photos',  what: 'fits' },
};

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
