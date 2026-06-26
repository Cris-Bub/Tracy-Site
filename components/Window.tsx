'use client';

import { useRef, useLayoutEffect } from 'react';
import { useDesktop } from '@/context/DesktopContext';
import { useDraggable } from '@/hooks/useDraggable';
import { isMobileViewport } from '@/lib/viewport';

interface WindowProps {
  id: string;
  title: string;
  subtitle?: string;
  className?: string;
  width?: number;
  /** On phones, keep at least this many px free below the window (for the
   *  desktop "shelf" of stickies/decals) instead of centering it vertically. */
  mobileReserveBottom?: number;
  /** Pin this window to a fixed z-index (overrides focus stacking). Used to
   *  float the browser above the always-on-top stickies/decals layer. */
  fixedZ?: number;
  children: React.ReactNode;
}

export default function Window({ id, title, subtitle, className = '', width, mobileReserveBottom, fixedZ, children }: WindowProps) {
  const { state, focusWindow, closeWindow, moveWindow } = useDesktop();
  const winState = state.windows[id];
  const elmRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLDivElement>(null);

  const getContainer = () => document.getElementById('desktop-screen');

  const onPointerDown = useDraggable(elmRef, {
    onDragEnd: (x, y) => moveWindow(id, x, y),
    getContainer,
    minY: 45,
  });

  useLayoutEffect(() => {
    const elm = elmRef.current;
    if (!elm || !winState) return;
    elm.style.left = winState.x + 'px';
    elm.style.top  = winState.y + 'px';
  }, [winState?.x, winState?.y]); // eslint-disable-line react-hooks/exhaustive-deps

  // On phones, center a window each time it opens (it stays fully draggable).
  const prevOpen = useRef(false);
  useLayoutEffect(() => {
    const elm = elmRef.current;
    if (!elm || !winState) return;
    const justOpened = winState.isOpen && !prevOpen.current;
    prevOpen.current = winState.isOpen;
    if (!justOpened || !isMobileViewport()) return;

    const container = getContainer();
    if (!container) return;
    const x = Math.max(7, Math.round((container.clientWidth - elm.offsetWidth) / 2));
    const centerY = Math.round((container.clientHeight - elm.offsetHeight) / 2);
    // The landing card (book) reserves a band at the bottom for the desktop
    // shelf, so it rides higher than dead-center on tall phones; everything
    // else opens vertically centered.
    const y = mobileReserveBottom != null
      ? Math.max(48, Math.min(centerY, container.clientHeight - elm.offsetHeight - mobileReserveBottom))
      : Math.max(48, centerY);
    elm.style.left = x + 'px';
    elm.style.top  = y + 'px';
    elm.style.right = 'auto';
    elm.style.bottom = 'auto';
    moveWindow(id, x, y);
  }, [winState?.isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!winState) return null;

  const isActive = winState.zIndex === state.zTop;

  // "Show desktop": fly each window out toward the nearest screen edge,
  // along the vector from screen-center to the window's center.
  const peeled = state.showDesktop;
  let peelTransform: string | undefined;
  if (peeled && state.sw) {
    const w = width ?? 320;
    const vx = (winState.x + w / 2) - state.sw / 2;
    const vy = (winState.y + 170) - state.sh / 2;
    const mag = Math.hypot(vx, vy) || 1;
    const dist = Math.max(state.sw, state.sh) * 1.15;
    peelTransform = `translate(${(vx / mag) * dist}px, ${(vy / mag) * dist}px) scale(.72) rotate(${vx >= 0 ? 5 : -5}deg)`;
  }

  return (
    <div
      ref={elmRef}
      className={`window ${className} ${winState.isOpen ? '' : 'hidden'} ${isActive ? 'active' : ''} ${peeled ? 'peeled' : ''}`}
      style={{
        zIndex: fixedZ ?? winState.zIndex,
        width: width ? width + 'px' : undefined,
        position: 'absolute',
        ...(peeled ? { transform: peelTransform, opacity: 0, pointerEvents: 'none' as const } : null),
      }}
      onPointerDown={() => focusWindow(id)}
    >
      <div
        ref={handleRef}
        className="titlebar"
        onPointerDown={onPointerDown}
      >
        <div className="lights">
          <div className="light close" onPointerDown={e => e.stopPropagation()} onClick={() => closeWindow(id)} />
          <div className="light min" />
          <div className="light zoom" />
        </div>
        <div className="ttl">
          {title}{subtitle && <small> — {subtitle}</small>}
        </div>
      </div>
      <div className="winbody">{children}</div>
    </div>
  );
}
