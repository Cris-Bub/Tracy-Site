'use client';

import { useRef, useState } from 'react';
import { useDraggable } from '@/hooks/useDraggable';
import { usePlaceOnce } from '@/hooks/usePlaceOnce';
import { isMobileViewport } from '@/lib/viewport';

interface DecalProps {
  x?: number;
  rx?: number;
  y: number;
  rot?: number;
  bg?: string;
  cls?: string;
  html: string;
  /** Phone placement: distance from the bottom of the screen, plus either a
   *  left offset or (default) a right offset, so it lands on the bottom shelf. */
  mBottom?: number;
  mLeft?: number;
  mRight?: number;
  /** Web placement: distance from the bottom, centered horizontally with an
   *  offset from center (negative = left), forming the bottom row of tags. */
  wBottom?: number;
  wDx?: number;
}

export default function Decal({ x, rx, y, rot = 0, bg, cls = '', html, mBottom, mLeft, mRight, wBottom, wDx }: DecalProps) {
  const elmRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: x ?? 0, y, useRight: rx != null, rx: rx ?? 0 });

  const getContainer = () => document.getElementById('desktop-screen');

  // Intentional starting position: bottom shelf on phones, bottom-center row on
  // web. Runs once the screen is genuinely measurable — see usePlaceOnce.
  usePlaceOnce((c) => {
    const elm = elmRef.current;
    if (!elm) return;
    if (isMobileViewport()) {
      if (mBottom == null) return;
      const left = mLeft != null ? mLeft : c.clientWidth - (mRight ?? 12) - elm.offsetWidth;
      setPos(p => ({ ...p, x: left, y: c.clientHeight - mBottom - elm.offsetHeight, useRight: false }));
    } else {
      if (wBottom == null) return;
      const left = Math.round(c.clientWidth / 2 - elm.offsetWidth / 2 + (wDx ?? 0));
      setPos(p => ({ ...p, x: left, y: c.clientHeight - wBottom - elm.offsetHeight, useRight: false }));
    }
  });

  const onPointerDown = useDraggable(elmRef, {
    onDragEnd: (nx, ny) => setPos(p => ({ ...p, x: nx, y: ny, useRight: false })),
    getContainer,
    minY: 45,
  });

  const style: React.CSSProperties = {
    position: 'absolute',
    top: pos.y,
    zIndex: 6000,
    transform: `rotate(${rot}deg)`,
    ...(pos.useRight ? { right: pos.rx } : { left: pos.x }),
    ...(bg ? { background: bg } : {}),
  };

  return (
    <div
      ref={elmRef}
      className={`decal ${cls}`}
      style={style}
      onPointerDown={e => { onPointerDown(e); const el = elmRef.current; if (el) el.style.zIndex = '6100'; }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
