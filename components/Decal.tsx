'use client';

import { useRef, useState } from 'react';
import { useDraggable } from '@/hooks/useDraggable';

interface DecalProps {
  x?: number;
  rx?: number;
  y: number;
  rot?: number;
  bg?: string;
  cls?: string;
  html: string;
}

export default function Decal({ x, rx, y, rot = 0, bg, cls = '', html }: DecalProps) {
  const elmRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: x ?? 0, y, useRight: rx != null, rx: rx ?? 0 });

  const getContainer = () => document.getElementById('desktop-screen');

  const onPointerDown = useDraggable(elmRef, {
    onDragEnd: (nx, ny) => setPos(p => ({ ...p, x: nx, y: ny, useRight: false })),
    getContainer,
    minY: 45,
  });

  const style: React.CSSProperties = {
    position: 'absolute',
    top: pos.y,
    transform: `rotate(${rot}deg)`,
    ...(pos.useRight ? { right: pos.rx } : { left: pos.x }),
    ...(bg ? { background: bg } : {}),
  };

  return (
    <div
      ref={elmRef}
      className={`decal ${cls}`}
      style={style}
      onPointerDown={e => { onPointerDown(e); const el = elmRef.current; if (el) el.style.zIndex = '200'; }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
