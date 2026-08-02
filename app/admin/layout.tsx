import type { Metadata } from 'next';
import './admin.css';

// Route-scoped layout so the admin stylesheet is imported from a Server
// Component. Importing it from page.tsx ('use client') resolves fine in
// `next build` but fails in the Turbopack dev server, so the panel would
// look correct in production and throw module-not-found while developing.
// This is also just where route-level global CSS belongs.

export const metadata: Metadata = {
  title: 'Slice Haus — admin',
  // The panel should never show up in search results.
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
