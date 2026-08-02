'use client';

import { createContext, useContext, useEffect, useState } from 'react';

type ContentMap = Record<string, string>;

// Module-level cache so non-React code (e.g. DesktopContext.doAction) can read
// content too. Populated by ContentProvider's fetch of /api/content.
let store: ContentMap = {};

export function getContent(key: string, fallback = ''): string {
  const v = store[key];
  return v == null || v === '' ? fallback : v;
}

type ContentValue = { c: (key: string, fallback?: string) => string; ready: boolean };
const Ctx = createContext<ContentValue>({ c: (_k, f = '') => f, ready: false });

export function ContentProvider({ children }: { children: React.ReactNode }) {
  const [map, setMap] = useState<ContentMap>(store);
  const [ready, setReady] = useState(Object.keys(store).length > 0);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/content')
      .then((r) => r.json() as Promise<{ content?: { key: string; value: string }[] }>)
      .then((d) => {
        const m: ContentMap = {};
        (d.content ?? []).forEach(({ key, value }) => { m[key] = value; });
        store = m;
        if (cancelled) return;
        setMap(m);
        setReady(true);
        if (m['site.title']) document.title = m['site.title'];
      })
      .catch(() => { /* keep static fallbacks */ });
    return () => { cancelled = true; };
  }, []);

  const c = (key: string, fallback = '') => {
    const v = map[key];
    return v == null || v === '' ? fallback : v;
  };

  return <Ctx.Provider value={{ c, ready }}>{children}</Ctx.Provider>;
}

export function useContent(): ContentValue {
  return useContext(Ctx);
}
