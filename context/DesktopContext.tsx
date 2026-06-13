'use client';

import { createContext, useContext, useReducer, useCallback } from 'react';
import { BOOKSY } from '@/lib/config';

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
  initialized: boolean;
}

type Action =
  | { type: 'INIT'; sw: number; sh: number }
  | { type: 'FOCUS'; id: string }
  | { type: 'OPEN'; id: string }
  | { type: 'CLOSE'; id: string }
  | { type: 'MOVE'; id: string; x: number; y: number }
  | { type: 'TOGGLE_CRT' }
  | { type: 'SET_BROWSER_PAGE'; page: 'insta' | 'about' };

function calcInitialWindows(sw: number, sh: number): Record<string, WinState> {
  const BW = 350;
  const bx = Math.max(140, Math.round((sw - BW) / 2));
  const by = Math.max(56, Math.round((sh - 470) / 2));
  return {
    book:    { isOpen: true,  x: bx,                         y: by,       zIndex: 106 },
    fm:      { isOpen: true,  x: Math.max(12, bx - 364),     y: by + 6,   zIndex: 102 },
    gallery: { isOpen: false, x: Math.min(sw - 460, bx + 90),y: by + 90,  zIndex: 103 },
    browser: { isOpen: false, x: Math.max(40, bx - 120),     y: Math.max(44, by - 14), zIndex: 104 },
    mov:     { isOpen: false, x: Math.min(sw - 470, bx + 130),y: by + 50, zIndex: 105 },
    board:   { isOpen: true,  x: Math.min(sw - 290, bx + BW + 30), y: by + 44, zIndex: 101 },
  };
}

function reducer(state: DesktopState, action: Action): DesktopState {
  switch (action.type) {
    case 'INIT': {
      return {
        ...state,
        windows: calcInitialWindows(action.sw, action.sh),
        zTop: 110,
        initialized: true,
      };
    }
    case 'FOCUS': {
      if (!state.windows[action.id]) return state;
      const z = state.zTop + 1;
      return {
        ...state,
        zTop: z,
        windows: { ...state.windows, [action.id]: { ...state.windows[action.id], zIndex: z } },
      };
    }
    case 'OPEN': {
      if (!state.windows[action.id]) return state;
      const z = state.zTop + 1;
      return {
        ...state,
        zTop: z,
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
    case 'SET_BROWSER_PAGE':
      return { ...state, browserPage: action.page };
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
  doAction: (action: string) => void;
  openBrowser: (page: 'insta' | 'about') => void;
  init: (sw: number, sh: number) => void;
}

const DesktopContext = createContext<DesktopContextType | null>(null);

export function DesktopProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, {
    windows: {},
    zTop: 100,
    crtEnabled: true,
    browserPage: null,
    initialized: false,
  });

  const focusWindow  = useCallback((id: string) => dispatch({ type: 'FOCUS', id }), []);
  const openWindow   = useCallback((id: string) => dispatch({ type: 'OPEN', id }), []);
  const closeWindow  = useCallback((id: string) => dispatch({ type: 'CLOSE', id }), []);
  const moveWindow   = useCallback((id: string, x: number, y: number) => dispatch({ type: 'MOVE', id, x, y }), []);
  const toggleCRT    = useCallback(() => dispatch({ type: 'TOGGLE_CRT' }), []);
  const init         = useCallback((sw: number, sh: number) => dispatch({ type: 'INIT', sw, sh }), []);

  const openBrowser = useCallback((page: 'insta' | 'about') => {
    dispatch({ type: 'OPEN', id: 'browser' });
    dispatch({ type: 'SET_BROWSER_PAGE', page });
  }, []);

  const doAction = useCallback((action: string) => {
    if (action === 'booksy')    { window.open(BOOKSY, '_blank'); return; }
    if (action === 'insta')     { openBrowser('insta'); return; }
    if (action === 'aboutPage') { openBrowser('about'); return; }
    if (action === 'about')     { openBrowser('about'); return; }
    if (action === 'playFM')    { openWindow('fm'); return; }
    openWindow(action);
  }, [openWindow, openBrowser]);

  return (
    <DesktopContext.Provider value={{ state, focusWindow, openWindow, closeWindow, moveWindow, toggleCRT, doAction, openBrowser, init }}>
      {children}
    </DesktopContext.Provider>
  );
}

export function useDesktop() {
  const ctx = useContext(DesktopContext);
  if (!ctx) throw new Error('useDesktop must be used within DesktopProvider');
  return ctx;
}
