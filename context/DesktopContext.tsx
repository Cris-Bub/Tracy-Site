'use client';

import { createContext, useContext, useReducer, useCallback, useState } from 'react';
import { BOOKSY } from '@/lib/config';
import { getContent } from '@/context/ContentContext';
import type { LightboxItem } from '@/components/Lightbox';

interface QuickLook {
  items: LightboxItem[];
  index: number;
}

export interface WinState {
  isOpen: boolean;
  zIndex: number;
  x: number;
  y: number;
}

interface DesktopState {
  windows: Record<string, WinState>;
  zTop: number;
  crtEnabled: boolean;
  browserPage: 'insta' | 'about' | null;
  /** Which of Tracy's folders the (single) folder window is showing. */
  folderId: number | null;
  /** Which of his notes the (single) note window is showing. */
  noteId: number | null;
  initialized: boolean;
  showDesktop: boolean;
  sw: number;
  sh: number;
}

type Action =
  | { type: 'INIT'; sw: number; sh: number }
  | { type: 'FOCUS'; id: string }
  | { type: 'OPEN'; id: string }
  | { type: 'CLOSE'; id: string }
  | { type: 'MOVE'; id: string; x: number; y: number }
  | { type: 'TOGGLE_CRT' }
  | { type: 'TOGGLE_PEEL' }
  | { type: 'SET_BROWSER_PAGE'; page: 'insta' | 'about' }
  | { type: 'SET_FOLDER'; id: number }
  | { type: 'SET_NOTE'; id: number };

function calcInitialWindows(sw: number, sh: number): Record<string, WinState> {
  const BW = 350;
  const bx = Math.max(140, Math.round((sw - BW) / 2));
  // Centered vertically, but on short windows ride up a little so the bottom
  // row of decals keeps its room (no change on tall/normal screens).
  const by = Math.max(56, Math.min(Math.round((sh - 470) / 2), sh - 620));

  // Phones: every window centers itself when it opens (see Window.tsx), so
  // these coords are just a fallback. Start with ONLY the Book card open
  // (centered) so it's unmistakably the first thing to notice.
  if (sw <= 700) {
    const cx = Math.max(7, Math.round((sw - BW) / 2));
    const mk = (zIndex: number, isOpen = false): WinState => ({ isOpen, x: cx, y: 56, zIndex });
    return {
      book:    mk(106, true),
      fm:      mk(102),
      gallery: mk(103),
      browser: mk(104),
      mov:     mk(105),
      board:   mk(101),
      // Tracy's folders and notes share one window each — the *contents* swap,
      // the way `browser` swaps between its two pages. Keeps every window a
      // known id, so nothing here needs a dynamic window registry.
      folder:  mk(100),
      note:    mk(100),
    };
  }

  // Slice FM and the board tuck *behind* the centered book (book z is highest),
  // each peeking out one side — the "mostly behind the booksy" look.
  return {
    book:    { isOpen: true,  x: bx,                              y: by,                    zIndex: 106 },
    fm:      { isOpen: true,  x: Math.max(12, bx - 150),          y: Math.max(46, by - 16), zIndex: 102 },
    gallery: { isOpen: false, x: Math.min(sw - 460, bx + 90),     y: by + 90,               zIndex: 103 },
    browser: { isOpen: false, x: Math.max(40, bx - 120),          y: Math.max(44, by - 14), zIndex: 104 },
    mov:     { isOpen: false, x: Math.min(sw - 470, bx + 130),    y: by + 50,               zIndex: 105 },
    board:   { isOpen: true,  x: Math.min(sw - 280, bx + 195),    y: Math.max(46, by - 48), zIndex: 101 },
    // Open to the right of the icon lane Tracy's items sit in, so a folder
    // doesn't land on top of the icon that was just double-clicked.
    folder:  { isOpen: false, x: Math.min(sw - 400, 330),         y: 96,                    zIndex: 100 },
    note:    { isOpen: false, x: Math.min(sw - 340, 372),         y: 140,                   zIndex: 100 },
  };
}

function reducer(state: DesktopState, action: Action): DesktopState {
  switch (action.type) {
    case 'INIT': {
      return {
        ...state,
        windows: calcInitialWindows(action.sw, action.sh),
        // Matches book's starting zIndex (106, the highest in
        // calcInitialWindows) so it renders `active` — focused — on first
        // paint instead of dulled until the visitor clicks it.
        zTop: 106,
        initialized: true,
        sw: action.sw,
        sh: action.sh,
      };
    }
    case 'FOCUS': {
      if (!state.windows[action.id]) return state;
      const z = state.zTop + 1;
      return {
        ...state,
        zTop: z,
        showDesktop: false,
        windows: { ...state.windows, [action.id]: { ...state.windows[action.id], zIndex: z } },
      };
    }
    case 'OPEN': {
      if (!state.windows[action.id]) return state;
      const z = state.zTop + 1;
      return {
        ...state,
        zTop: z,
        showDesktop: false,
        windows: { ...state.windows, [action.id]: { ...state.windows[action.id], isOpen: true, zIndex: z } },
      };
    }
    case 'CLOSE': {
      if (!state.windows[action.id]) return state;
      return {
        ...state,
        windows: { ...state.windows, [action.id]: { ...state.windows[action.id], isOpen: false } },
      };
    }
    case 'MOVE': {
      if (!state.windows[action.id]) return state;
      return {
        ...state,
        windows: { ...state.windows, [action.id]: { ...state.windows[action.id], x: action.x, y: action.y } },
      };
    }
    case 'TOGGLE_CRT':
      return { ...state, crtEnabled: !state.crtEnabled };
    case 'TOGGLE_PEEL':
      return { ...state, showDesktop: !state.showDesktop };
    case 'SET_BROWSER_PAGE':
      return { ...state, browserPage: action.page };
    case 'SET_FOLDER':
      return { ...state, folderId: action.id };
    case 'SET_NOTE':
      return { ...state, noteId: action.id };
    default:
      return state;
  }
}

interface DesktopContextType {
  state: DesktopState;
  focusWindow: (id: string) => void;
  openWindow: (id: string) => void;
  closeWindow: (id: string) => void;
  moveWindow: (id: string, x: number, y: number) => void;
  toggleCRT: () => void;
  togglePeel: () => void;
  doAction: (action: string) => void;
  openBrowser: (page: 'insta' | 'about') => void;
  openFolder: (id: number) => void;
  openNote: (id: number) => void;
  init: (sw: number, sh: number) => void;
  quickLook: QuickLook | null;
  openQuickLook: (items: LightboxItem[], index: number) => void;
  closeQuickLook: () => void;
}

const DesktopContext = createContext<DesktopContextType | null>(null);

export function DesktopProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, {
    windows: {},
    zTop: 100,
    crtEnabled: true,
    browserPage: 'about',
    folderId: null,
    noteId: null,
    initialized: false,
    showDesktop: false,
    sw: 0,
    sh: 0,
  });

  const focusWindow  = useCallback((id: string) => dispatch({ type: 'FOCUS', id }), []);
  const openWindow   = useCallback((id: string) => dispatch({ type: 'OPEN', id }), []);
  const closeWindow  = useCallback((id: string) => dispatch({ type: 'CLOSE', id }), []);
  const moveWindow   = useCallback((id: string, x: number, y: number) => dispatch({ type: 'MOVE', id, x, y }), []);
  const toggleCRT    = useCallback(() => dispatch({ type: 'TOGGLE_CRT' }), []);
  const togglePeel   = useCallback(() => dispatch({ type: 'TOGGLE_PEEL' }), []);
  const init         = useCallback((sw: number, sh: number) => dispatch({ type: 'INIT', sw, sh }), []);

  const openBrowser = useCallback((page: 'insta' | 'about') => {
    dispatch({ type: 'OPEN', id: 'browser' });
    dispatch({ type: 'SET_BROWSER_PAGE', page });
  }, []);

  const openFolder = useCallback((id: number) => {
    dispatch({ type: 'SET_FOLDER', id });
    dispatch({ type: 'OPEN', id: 'folder' });
  }, []);

  const openNote = useCallback((id: number) => {
    dispatch({ type: 'SET_NOTE', id });
    dispatch({ type: 'OPEN', id: 'note' });
  }, []);

  const [quickLook, setQuickLook] = useState<QuickLook | null>(null);
  const openQuickLook = useCallback((items: LightboxItem[], index: number) =>
    setQuickLook({ items, index: Math.max(0, index) }), []);
  const closeQuickLook = useCallback(() => setQuickLook(null), []);

  const doAction = useCallback((action: string) => {
    if (action === 'booksy')    { window.open(getContent('booksy_url', BOOKSY), '_blank'); return; }
    if (action === 'insta')     { openBrowser('insta'); return; }
    if (action === 'aboutPage') { openBrowser('about'); return; }
    if (action === 'about')     { openBrowser('about'); return; }
    if (action === 'playFM')    { openWindow('fm'); return; }
    openWindow(action);
  }, [openWindow, openBrowser]);

  return (
    <DesktopContext.Provider value={{ state, focusWindow, openWindow, closeWindow, moveWindow, toggleCRT, togglePeel, doAction, openBrowser, openFolder, openNote, init, quickLook, openQuickLook, closeQuickLook }}>
      {children}
    </DesktopContext.Provider>
  );
}

export function useDesktop() {
  const ctx = useContext(DesktopContext);
  if (!ctx) throw new Error('useDesktop must be used within DesktopProvider');
  return ctx;
}
