// Shared shape + rules for Tracy's desktop folders and files.
// Imported by the API routes, the public desktop, and the admin — one place to
// change a cap or a folder colour rather than three.

export type DesktopKind = 'folder' | 'photo' | 'note' | 'link';

export interface DesktopItem {
  id: number;
  kind: DesktopKind;
  name: string;
  /** note: HTML · link: the URL · folder/photo: '' */
  body: string;
  /** photo: the R2 key (or a seeded /assets path) — run it through resolveSrc. */
  r2_key: string;
  /** folder colour key, see FOLDER_COLORS. */
  style: string;
  /** Only present on desktop-level folders. */
  children?: DesktopItem[];
}

/** How many icons Tracy can put on the desktop itself. Six is what the free
 *  lane holds at BOTH sizes — 2 columns × 3 rows on a laptop, 3 × 2 on a phone
 *  (see layoutDesktopItems). Seven built-in icons are already up there; past
 *  thirteen total the desktop stops reading as art-direction and starts
 *  reading as clutter. Anything else goes in a folder. */
export const DESKTOP_CAP = 6;

/** How many files can live inside one folder. */
export const FOLDER_CAP = 30;

export const FOLDER_COLORS = [
  { key: 'pnk', label: 'Pink' },
  { key: 'blu', label: 'Blue' },
  { key: 'org', label: 'Orange' },
  { key: 'pur', label: 'Purple' },
  { key: 'ylw', label: 'Yellow' },
] as const;

export const DEFAULT_FOLDER_COLOR = 'pnk';

export function isFolderColor(v: unknown): v is string {
  return typeof v === 'string' && FOLDER_COLORS.some((c) => c.key === v);
}

/** Only http(s) links get to be a shortcut — a javascript: or data: URL on a
 *  desktop icon would be a one-click XSS against every visitor. */
export function isSafeUrl(v: string): boolean {
  try {
    const u = new URL(v.trim());
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

/** The small grey line under an icon — Finder-ish, derived not stored. */
export function itemMeta(item: DesktopItem): string {
  if (item.kind === 'folder') {
    const n = item.children?.length ?? 0;
    return `${n} item${n === 1 ? '' : 's'}`;
  }
  if (item.kind === 'photo') return 'JPG image';
  if (item.kind === 'note') return 'text document';
  if (item.kind === 'link') {
    try { return new URL(item.body).hostname.replace(/^www\./, ''); } catch { return 'shortcut'; }
  }
  return '';
}

/** The filename shown under an icon: notes and photos get a fake extension,
 *  because half the joke of the site is that everything looks like a file. */
export function itemFilename(item: DesktopItem): string {
  if (item.kind === 'photo') return `${item.name}.JPG`;
  if (item.kind === 'note') return `${item.name}.txt`;
  return item.name;
}

// ---- auto-layout --------------------------------------------------
//
// Tracy's icons are NOT positioned by hand (no x/y in the DB) — he manages
// this from a phone, and the built-in icons in lib/config.ts are art-directed
// at fixed coords for a wide screen, so any stored position would be wrong at
// some other size. Instead they fill the lane the built-in icons deliberately
// leave empty: the middle column on a laptop, the band under the last row on a
// phone. Both lanes hold exactly DESKTOP_CAP icons, which is why the cap is 6.

export interface IconSlot { x: number; y: number }

export function layoutDesktopItems(n: number, sw: number, sh: number): IconSlot[] {
  if (n <= 0) return [];

  if (sw <= 700) {
    // Phone: three across, starting under the last built-in row and stopping
    // short of the bottom shelf (sticky + decals + dock). The row pitch tightens
    // rather than overflowing when the band is short.
    const cols = 3;
    const colW = Math.max(88, Math.floor((sw - 24) / cols));
    const top = 424;
    const bottom = Math.max(top + 96, sh - 210);
    const rows = Math.max(1, Math.ceil(n / cols));
    const rowH = Math.max(82, Math.min(104, Math.floor((bottom - top) / rows)));
    return Array.from({ length: n }, (_, i) => ({
      x: 12 + (i % cols) * colW,
      y: top + Math.floor(i / cols) * rowH,
    }));
  }

  // Laptop and up: the empty lane between the built-in left column (x≈38) and
  // the right-hand cluster. Fills top-to-bottom then starts a new column, the
  // way Finder arranges a desktop. Stops above the hours sticky at y≈446.
  const rows = 3;
  return Array.from({ length: n }, (_, i) => ({
    x: 168 + Math.floor(i / rows) * 122,
    y: 50 + (i % rows) * 134,
  }));
}
