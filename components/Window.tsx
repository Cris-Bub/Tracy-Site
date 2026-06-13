'use client';

import { useRef, useLayoutEffect } from 'react';
import { useDesktop } from '@/context/DesktopContext';
import { useDraggable } from '@/hooks/useDraggable';

interface WindowProps {
  id: string;
  title: string;
  subtitle?: string;
  className?: string;
  width?: number;
  children: React.ReactNode;
}

export default function Window({ id, title, subtitle, className = '', width, children }: WindowProps) {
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

  if (!winState) return null;

  const isActive = winState.zIndex === state.zTop;

  return (
    <div
      ref={elmRef}
      className={`window ${className} ${winState.isOpen ? '' : 'hidden'} ${isActive ? 'active' : ''}`}
      style={{ zIndex: winState.zIndex, width: width ? width + 'px' : undefined, position: 'absolute' }}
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
