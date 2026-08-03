'use client';

import { useLayoutEffect } from 'react';

/**
 * Run `place` exactly once, as soon as the desktop screen can actually be
 * measured — then stop watching.
 *
 * A page that mounts while its tab isn't laid out yet (a background tab, a
 * restored session, an embedded webview) reports clientWidth/clientHeight of 0.
 * Anything that derived a position from that number placed itself wrong and
 * stayed wrong forever, because the placement only ever ran on mount: the
 * stickies and decals compute `y` as `clientHeight - offset`, so at 0 they went
 * to a negative y and vanished above the top of the screen.
 *
 * Deliberately once-only. These elements are draggable, and re-placing them on
 * every resize would yank back whatever the visitor moved.
 */
export function usePlaceOnce(place: (screen: HTMLElement) => void) {
  useLayoutEffect(() => {
    const screen = document.getElementById('desktop-screen');
    if (!screen) return;

    let done = false;
    const tryPlace = () => {
      if (done || !screen.clientWidth || !screen.clientHeight) return;
      done = true;
      place(screen);
      ro.disconnect();
    };

    const ro = new ResizeObserver(tryPlace);
    tryPlace();
    if (!done) ro.observe(screen);
    return () => ro.disconnect();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
}
