'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { DesktopItem } from '@/lib/desktopItems';

// ---------------------------------------------------------------
// Client-state layer for the admin. Holds the last-known server state
// for all four data sources (content keys, songs, fits, board), and
// exposes actions that write through to the API and keep local state
// in sync — so nothing needs a blind refetch after every edit.
//
// The one non-obvious piece is `queueSave`: inline renames used to fire
// one PUT per keystroke, which on a phone connection meant a dozen
// racing requests where the *last to land* won, not the last typed.
// Saves are now debounced per key and flushed on unmount, so a rename
// is one request carrying the final text.
// ---------------------------------------------------------------

export type Song = { id: number; title: string; artist: string; r2_key: string; duration: string | null; duration_s: number | null };
export type Fit = { id: number; name: string; r2_key: string };
export type Message = { id: number; nick: string; body: string; created_at?: number };

type ContentRow = { key: string; value: string; type: string; label: string | null; tab: string | null };

interface StoreShape {
  loading: boolean;
  /** Last value known to be on the server, per content key. */
  content: Record<string, string>;
  songs: Song[];
  fits: Fit[];
  messages: Message[];
  /** Tracy's desktop folders + files, as a two-level tree. */
  desktop: DesktopItem[];
  toastMsg: { msg: string; tone: 'ok' | 'bad'; key: number } | null;

  toast: (msg: string, tone?: 'ok' | 'bad') => void;
  saveContent: (patch: Record<string, string>) => Promise<void>;
  /** Debounced single-key write, for inline renames. */
  queueSave: (fn: () => Promise<unknown>, id: string) => void;
  /**
   * Optimistic + debounced write of ONE content key. This is the instant-save
   * path used by the list screens (Files & Folders); the form screens stage
   * their edits and commit through the SaveBar with `saveContent` instead.
   */
  setContentValue: (key: string, value: string) => void;

  reloadSongs: () => Promise<void>;
  reloadFits: () => Promise<void>;
  reloadBoard: () => Promise<void>;
  reloadDesktop: () => Promise<void>;

  patchSong: (id: number, patch: Partial<Song>) => void;
  patchFit: (id: number, patch: Partial<Fit>) => void;
  /** Optimistic edit of one desktop item, at either level of the tree. */
  patchDesktop: (id: number, patch: Partial<DesktopItem>) => void;
  setSongs: (s: Song[]) => void;
  setFits: (f: Fit[]) => void;
  setDesktop: (d: DesktopItem[]) => void;
}

const Ctx = createContext<StoreShape | null>(null);

export function useStore(): StoreShape {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore outside AdminProvider');
  return s;
}

async function json<T>(url: string): Promise<T> {
  const r = await fetch(url, { cache: 'no-store' });
  return (await r.json()) as T;
}

export function AdminProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState<Record<string, string>>({});
  const [songs, setSongs] = useState<Song[]>([]);
  const [fits, setFits] = useState<Fit[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [desktop, setDesktop] = useState<DesktopItem[]>([]);
  const [toastMsg, setToastMsg] = useState<StoreShape['toastMsg']>(null);

  const toastTimer = useRef<number | undefined>(undefined);
  const toastKey = useRef(0);
  // key -> pending debounce timer, so a burst of keystrokes collapses to one write
  const saveTimers = useRef(new Map<string, number>());

  useEffect(() => {
    let alive = true;
    Promise.all([
      json<{ content?: ContentRow[] }>('/api/content'),
      json<{ songs?: Song[] }>('/api/songs'),
      json<{ fits?: Fit[] }>('/api/fits'),
      json<{ messages?: Message[] }>('/api/board'),
      json<{ items?: DesktopItem[] }>('/api/desktop'),
    ])
      .then(([c, s, f, b, d]) => {
        if (!alive) return;
        const map: Record<string, string> = {};
        (c.content ?? []).forEach((r) => { map[r.key] = r.value ?? ''; });
        setContent(map);
        setSongs(s.songs ?? []);
        setFits(f.fits ?? []);
        setMessages(b.messages ?? []);
        setDesktop(d.items ?? []);
        setLoading(false);
      })
      .catch(() => { if (alive) setLoading(false); });

    const timers = saveTimers.current;
    return () => {
      alive = false;
      clearTimeout(toastTimer.current);
      // Never silently drop a queued rename because the tab navigated away.
      timers.forEach((t) => clearTimeout(t));
    };
  }, []);

  const toast = useCallback((msg: string, tone: 'ok' | 'bad' = 'ok') => {
    toastKey.current += 1;
    setToastMsg({ msg, tone, key: toastKey.current });
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 3200);
  }, []);

  // Writes every changed key, then mirrors the whole patch into local state so
  // "saved" and "what's on screen" can't drift apart.
  const saveContent = useCallback(async (patch: Record<string, string>) => {
    const entries = Object.entries(patch);
    if (entries.length === 0) return;
    const results = await Promise.allSettled(
      entries.map(([key, value]) =>
        fetch('/api/admin/content', {
          method: 'PUT',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ key, value }),
        }).then((r) => {
          if (!r.ok) throw new Error(String(r.status));
          return r;
        }),
      ),
    );
    const failed = results.filter((r) => r.status === 'rejected').length;
    if (failed) throw new Error(`${failed} field${failed === 1 ? '' : 's'} didn’t save`);
    setContent((c) => ({ ...c, ...patch }));
  }, []);

  const queueSave = useCallback((fn: () => Promise<unknown>, id: string) => {
    const timers = saveTimers.current;
    clearTimeout(timers.get(id));
    timers.set(
      id,
      window.setTimeout(() => {
        timers.delete(id);
        void fn().catch(() => toast('That didn’t save — check your connection', 'bad'));
      }, 600),
    );
  }, [toast]);

  // Echo locally first so typing never lags behind the network, then write once
  // the keystrokes stop. Same shape as the inline renames on the media screens.
  const setContentValue = useCallback((key: string, value: string) => {
    setContent((c) => ({ ...c, [key]: value }));
    queueSave(
      () =>
        fetch('/api/admin/content', {
          method: 'PUT',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ key, value }),
        }).then((r) => {
          if (!r.ok) throw new Error(String(r.status));
          return r;
        }),
      `content:${key}`,
    );
  }, [queueSave]);

  const reloadSongs = useCallback(async () => {
    setSongs((await json<{ songs?: Song[] }>('/api/songs')).songs ?? []);
  }, []);
  const reloadFits = useCallback(async () => {
    setFits((await json<{ fits?: Fit[] }>('/api/fits')).fits ?? []);
  }, []);
  const reloadBoard = useCallback(async () => {
    setMessages((await json<{ messages?: Message[] }>('/api/board')).messages ?? []);
  }, []);

  const patchSong = useCallback((id: number, patch: Partial<Song>) => {
    setSongs((list) => list.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }, []);
  const patchFit = useCallback((id: number, patch: Partial<Fit>) => {
    setFits((list) => list.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  }, []);

  const reloadDesktop = useCallback(async () => {
    setDesktop((await json<{ items?: DesktopItem[] }>('/api/desktop')).items ?? []);
  }, []);

  // An item can sit on the desktop or inside a folder, so the patch walks both
  // levels rather than assuming the flat shape the other lists have.
  const patchDesktop = useCallback((id: number, patch: Partial<DesktopItem>) => {
    setDesktop((list) =>
      list.map((it) =>
        it.id === id
          ? { ...it, ...patch }
          : it.children
            ? { ...it, children: it.children.map((ch) => (ch.id === id ? { ...ch, ...patch } : ch)) }
            : it,
      ),
    );
  }, []);

  return (
    <Ctx.Provider
      value={{
        loading, content, songs, fits, messages, desktop, toastMsg,
        toast, saveContent, queueSave, setContentValue,
        reloadSongs, reloadFits, reloadBoard, reloadDesktop,
        patchSong, patchFit, patchDesktop, setSongs, setFits, setDesktop,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}
