// ---------------------------------------------------------------
// The admin's field schema — the single source of truth for how the
// panel is organised, labelled and explained.
//
// Why this lives in code and not in the `content` table: the DB's
// `label`/`tab` columns can only hold a short string, and every copy
// tweak would need a migration against two separate D1 databases. Here
// we get grouping, ordering, help text, placeholder detection and
// per-field input hints for free, and the table goes back to being
// what it should be — a dumb key/value store.
//
// House rule for `help`: say WHERE ON THE SITE the thing shows up, in
// Tracy's words, not the codebase's. "The orange button in Book a Cut"
// beats "CTA label". If a field needs him to go get something from
// another app, the help text tells him exactly how.
// ---------------------------------------------------------------

export type FieldKind = 'text' | 'textarea' | 'richtext' | 'url' | 'image';

export interface FieldDef {
  key: string;
  label: string;
  /** Plain-language "where does this show up on my site". */
  help?: string;
  kind: FieldKind;
  placeholder?: string;
  /** Surfaced on the Start Here checklist until it holds a real value. */
  critical?: boolean;
  /** Seeded/placeholder values that should NOT count as "set by Tracy". */
  unsetWhen?: (value: string) => boolean;
  /** Short nudge shown on the checklist card when this is still unset. */
  todo?: string;
  maxLength?: number;
}

export interface GroupDef {
  title: string;
  blurb?: string;
  fields: FieldDef[];
}

export interface SectionDef {
  id: string;
  /** Label in the nav — matches the window name on the live site. */
  nav: string;
  icon: string;
  title: string;
  /** Sits under the section title: what this whole screen controls. */
  blurb: string;
  /** Bespoke sections (media, moderation) render their own body. */
  custom?: 'home' | 'music' | 'photos' | 'board' | 'clips' | 'files';
  groups: GroupDef[];
}

const blank = (v: string) => v.trim() === '';

export const SECTIONS: SectionDef[] = [
  // ------------------------------------------------------------------
  {
    id: 'home',
    nav: 'Start Here',
    icon: '✦',
    title: 'Start Here',
    blurb: 'A quick check of anything on your site that still needs you. Everything else lives in the tabs below.',
    custom: 'home',
    groups: [],
  },

  // ------------------------------------------------------------------
  {
    id: 'booking',
    nav: 'Book a Cut',
    icon: '✂',
    title: 'Book a Cut',
    blurb: 'The orange window most people open first — your photo, your pitch, and the button that sends them to Booksy.',
    groups: [
      {
        title: 'Your booking link',
        blurb: 'The most important setting on the whole site. If this is wrong, nobody can book you.',
        fields: [
          {
            key: 'booksy_url',
            label: 'Booksy link',
            kind: 'url',
            critical: true,
            todo: 'Your booking button still goes to Booksy’s homepage instead of your page.',
            unsetWhen: (v) => blank(v) || /^https?:\/\/(www\.)?booksy\.com\/?$/i.test(v.trim()),
            placeholder: 'https://booksy.com/en-us/...',
            help:
              'Where the ✂ BOOK ON BOOKSY button sends people. To find it: open the Booksy app → tap your profile → Share my page → Copy link. Then paste it here.',
          },
        ],
      },
      {
        title: 'Photo & headline',
        fields: [
          {
            key: 'book.hero_img',
            label: 'Top photo',
            kind: 'image',
            help: 'The big photo across the top of the Book a Cut window. A wide shot of you at the chair works best — it gets cropped to a letterbox shape.',
          },
          {
            key: 'book.hero_burst',
            label: 'Sticker on the photo',
            kind: 'textarea',
            maxLength: 40,
            help: 'The starburst sticker sitting on top of that photo. Two short words is the sweet spot. Press Enter to put the second word on its own line.',
          },
          {
            key: 'book.headline',
            label: 'Headline',
            kind: 'text',
            maxLength: 60,
            help: 'The big bold line right under the photo.',
          },
          {
            key: 'book.tagline',
            label: 'Line under the headline',
            kind: 'text',
            maxLength: 90,
            help: 'One smaller line of personality underneath the headline.',
          },
        ],
      },
      {
        title: 'The three badges',
        blurb: 'The little pill-shaped badges in a row under your tagline. Leave one empty to hide it.',
        fields: [
          { key: 'book.chip1', label: 'Badge 1', kind: 'text', maxLength: 28, help: 'Something you want people to know at a glance — how long you’ve been cutting, for example.' },
          { key: 'book.chip2', label: 'Badge 2', kind: 'text', maxLength: 28, help: 'What you specialise in.' },
          { key: 'book.chip3', label: 'Badge 3', kind: 'text', maxLength: 28, help: 'Your walk-in policy, or anything else worth a badge.' },
        ],
      },
      {
        title: 'Button & urgency',
        fields: [
          {
            key: 'book.cta_label',
            label: 'Button text',
            kind: 'text',
            maxLength: 40,
            help: 'What the orange booking button actually says.',
          },
          {
            key: 'book.urgency',
            label: 'Line under the button',
            kind: 'text',
            maxLength: 70,
            help: 'The small nudge under the button. Change it when your week fills up — or clear it to hide it.',
          },
        ],
      },
    ],
  },

  // ------------------------------------------------------------------
  {
    id: 'music',
    nav: 'Slice FM',
    icon: '♫',
    title: 'Slice FM',
    blurb: 'The green music player on your desktop. Songs you add here play right on the site — no Spotify needed.',
    custom: 'music',
    groups: [],
  },

  // ------------------------------------------------------------------
  {
    id: 'photos',
    nav: 'fits',
    icon: '❖',
    title: 'fits',
    blurb: 'The pink photo folder. Everything here shows up in the gallery, in the order you set.',
    custom: 'photos',
    groups: [],
  },

  // ------------------------------------------------------------------
  {
    id: 'files',
    nav: 'Files & Folders',
    icon: '❐',
    title: 'Files & Folders',
    blurb:
      'Everything sitting on your desktop. The icons that came with your site are up top — rename them or swap their photos. Below that, folders, notes and shortcuts you add yourself.',
    custom: 'files',
    groups: [],
  },

  // ------------------------------------------------------------------
  {
    id: 'board',
    nav: 'Message Board',
    icon: '✉',
    title: 'Message Board',
    blurb: 'The yellow shoutbox where visitors leave you notes. Read them here and delete anything you don’t want up.',
    custom: 'board',
    groups: [
      {
        title: 'Your board',
        fields: [
          {
            key: 'board.pinned',
            label: 'Pinned message',
            kind: 'richtext',
            help: 'Your note stuck to the top of the board, above everyone else’s messages.',
          },
          {
            key: 'board.rules',
            label: 'Scrolling rules banner',
            kind: 'richtext',
            help: 'The text that scrolls sideways across the top of the board window.',
          },
        ],
      },
    ],
  },

  // ------------------------------------------------------------------
  {
    id: 'clips',
    nav: 'Tracy Clips',
    icon: '▶',
    title: 'Tracy Clips',
    blurb: 'The video window. Paste a link to a video you’ve already posted — nothing to upload.',
    custom: 'clips',
    groups: [
      {
        title: 'Your video',
        fields: [
          {
            key: 'clips.video',
            label: 'Video link',
            kind: 'url',
            critical: true,
            todo: 'Your video window is empty — no clip has been added yet.',
            unsetWhen: blank,
            placeholder: 'https://youtube.com/watch?v=...',
            help:
              'Paste a YouTube, Vimeo or Google Drive link and it plays right here on your site. On YouTube: tap Share → Copy link. Google Drive links need to be set to "Anyone with the link".',
          },
          {
            key: 'clips.title',
            label: 'Window title',
            kind: 'text',
            maxLength: 40,
            help: 'The filename shown in the window’s title bar. Keeping the .mov on the end is part of the joke.',
          },
        ],
      },
    ],
  },

  // ------------------------------------------------------------------
  {
    id: 'about',
    nav: 'About Me',
    icon: '◎',
    title: 'About Me',
    blurb: 'Your personal page inside the blue SliceScape browser window — the story, the likes, the headshot.',
    groups: [
      {
        title: 'Your Instagram',
        fields: [
          {
            key: 'insta_url',
            label: 'Instagram link',
            kind: 'url',
            critical: true,
            todo: 'Your Instagram link still points at someone else’s account.',
            unsetWhen: (v) => blank(v) || /cris\.villl/i.test(v),
            placeholder: 'https://www.instagram.com/yourhandle/',
            help:
              'The "my insta" bookmark in your browser window. Open Instagram → your profile → Share profile → Copy link, then paste it here.',
          },
        ],
      },
      {
        title: 'Photo & intro',
        fields: [
          { key: 'about.headshot_img', label: 'Headshot', kind: 'image', help: 'The photo of you on your About page.' },
          { key: 'about.caption', label: 'Caption under the headshot', kind: 'text', maxLength: 40, help: 'The tiny line printed under that photo.' },
          { key: 'about.welcome', label: 'Scrolling welcome banner', kind: 'text', help: 'The sparkly text that scrolls across the top of your About page.' },
        ],
      },
      {
        title: 'Your story',
        fields: [
          { key: 'about.bio', label: 'Bio', kind: 'richtext', help: 'The main paragraph about you — the heart of the page.' },
          { key: 'about.likes', label: 'Likes', kind: 'richtext', help: 'Shows up next to "likes:". Separate things with a · dot.' },
          { key: 'about.dislikes', label: 'Dislikes', kind: 'richtext', help: 'Shows up next to "dislikes:". Same dot-separated style.' },
          { key: 'about.tagline', label: 'Closing line', kind: 'text', maxLength: 90, help: 'The last line of the page, right before the footer.' },
          { key: 'about.footer', label: 'Footer', kind: 'text', help: 'The small print at the very bottom of your About page.' },
        ],
      },
    ],
  },

  // ------------------------------------------------------------------
  {
    id: 'desktop',
    nav: 'Desktop & Vibes',
    icon: '▤',
    title: 'Desktop & Vibes',
    blurb: 'The bits of the desktop itself — the scrolling news bar, your sticky note of hours, the stickers, and your site’s name.',
    groups: [
      {
        title: 'Hours sticky note',
        fields: [
          {
            key: 'sticky.hours',
            label: 'Your hours',
            kind: 'richtext',
            help: 'The yellow sticky note pinned to the desktop. This is where people look for your hours, so keep it current.',
          },
        ],
      },
      {
        title: 'Scrolling news bar',
        fields: [
          {
            key: 'ticker.text',
            label: 'Ticker text',
            kind: 'richtext',
            help: 'The bar of text scrolling across the bottom of the screen. Good spot for what you’re booking right now. Separate announcements with a ★.',
          },
        ],
      },
      {
        title: 'Desktop stickers',
        fields: [
          { key: 'decal.webring', label: 'Webring sticker', kind: 'text', maxLength: 40, help: 'The little sticker on the desktop.' },
          { key: 'decal.new', label: 'NEW sticker', kind: 'text', maxLength: 40, help: 'The starburst "NEW" sticker — point it at whatever you’re pushing this season.' },
        ],
      },
      {
        title: 'Your site’s name',
        fields: [
          { key: 'menubar.brand', label: 'Name in the top bar', kind: 'text', maxLength: 40, help: 'Shown in the menu bar across the very top of the screen.' },
          { key: 'site.title', label: 'Browser tab title', kind: 'text', maxLength: 60, help: 'What shows in the browser tab, and the name people see if they bookmark you.' },
          { key: 'site.description', label: 'Search-result description', kind: 'text', maxLength: 160, help: 'The line under your name in Google results and when the site gets shared in a text.' },
          { key: 'boot.logo_img', label: 'Startup logo', kind: 'image', help: 'The logo on the loading screen people see for a second before the desktop appears.' },
        ],
      },
    ],
  },
];

// ---- lookups -----------------------------------------------------

export const SECTION_BY_ID = new Map(SECTIONS.map((s) => [s.id, s]));

export const ALL_FIELDS: FieldDef[] = SECTIONS.flatMap((s) => s.groups.flatMap((g) => g.fields));

export const FIELD_BY_KEY = new Map(ALL_FIELDS.map((f) => [f.key, f]));

/** Which section a given content key is edited in — powers checklist deep-links. */
export const SECTION_OF_KEY = new Map<string, string>(
  SECTIONS.flatMap((s) => s.groups.flatMap((g) => g.fields.map((f) => [f.key, s.id] as const))),
);

/** True when a field still holds its seeded placeholder rather than Tracy's own value. */
export function isUnset(field: FieldDef, value: string): boolean {
  return field.unsetWhen ? field.unsetWhen(value ?? '') : blank(value ?? '');
}

export const CRITICAL_FIELDS = ALL_FIELDS.filter((f) => f.critical);
