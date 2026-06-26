'use client';

// Crisp vector transport icons — replaces the emoji glyphs that render
// inconsistently (and look cheap) across mobile browsers.
const PATHS = {
  prev:    'M6 6h2v12H6zM18 6 9.5 12 18 18Z',
  next:    'M6 6 14.5 12 6 18ZM16 6h2v12h-2z',
  play:    'M8 5v14l11-7z',
  pause:   'M6 5h4v14H6zM14 5h4v14h-4z',
  shuffle: 'M10.59 9.17 5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4zm.33 9.41-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z',
} as const;

export type MediaIconName = keyof typeof PATHS;

export function MediaIcon({ name, size = 14 }: { name: MediaIconName; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true" style={{ display: 'block' }}>
      <path d={PATHS[name]} />
    </svg>
  );
}
