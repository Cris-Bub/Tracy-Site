'use client';

import { useRef, useState } from 'react';
import { useDraggable } from '@/hooks/useDraggable';
import { usePlaceOnce } from '@/hooks/usePlaceOnce';
import { isMobileViewport } from '@/lib/viewport';

interface StickyProps {
  x: number;
  y: number;
  rot?: number;
  color?: string;
  html: string;
  /** Phone placement: left offset + distance from the bottom of the screen
   *  (so it lands on the "shelf" above the dock regardless of phone height). */
  mLeft?: number;
  mBottom?: number;
  /** Web placement: distance from the top, horizontally centered with an
   *  optional nudge (negative = left of center). */
  wTop?: number;
  wNudge?: number;
}

export default function Sticky({ x, y, rot = 0, color = '', html, mLeft, mBottom, wTop, wNudge }: StickyProps) {
  const elmRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x, y });

  const getContainer = () => document.getElementById('desktop-screen');

  // Intentional starting position: bottom shelf on phones, top-center on web.
  // Runs once the screen is genuinely measurable — see usePlaceOnce.
  usePlaceOnce((c) => {
    const elm = elmRef.current;
    if (!elm) return;
    if (isMobileViewport()) {
      if (mLeft == null || mBottom == null) return;
      setPos({ x: mLeft, y: c.clientHeight - mBottom - elm.offsetHeight });
    } else {
      if (wTop == null) return;
      setPos({ x: Math.round(c.clientWidth / 2 - elm.offsetWidth / 2 + (wNudge ?? 0)), y: wTop });
    }
  });

  const onPointerDown = useDraggable(elmRef, {
    onDragEnd: (nx, ny) => setPos({ x: nx, y: ny }),
    getContainer,
    minY: 45,
  });

  return (
    <div
      ref={elmRef}
      className={`sticky ${color}`}
      style={{ left: pos.x, top: pos.y, transform: `rotate(${rot}deg)`, position: 'absolute', zIndex: 6000 }}
      onPointerDown={() => { const el = elmRef.current; if (el) el.style.zIndex = '6100'; }}
    >
      <div className="bar" onPointerDown={onPointerDown} />
      <div className="body" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}
