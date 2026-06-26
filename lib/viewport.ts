// Single source of truth for the "is this a phone-sized screen" check.
// Matches the `@media (max-width: 700px)` breakpoint used across the CSS.
export const isMobileViewport = () =>
  typeof window !== 'undefined' && window.matchMedia('(max-width: 700px)').matches;
