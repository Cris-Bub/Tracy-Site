'use client';

import { useRef, useState } from 'react';
import { useDraggable } from '@/hooks/useDraggable';

interface StickyProps {
  x: number;
  y: number;
  rot?: number;
  color?: string;
  html: string;
}

export default function Sticky({ x, y, rot = 0, color = '', html }: StickyProps) {
  const elmRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x, y });

  const getContainer = () => document.getElementById('desktop-screen');

  const onPointerDown = useDraggable(elmRef, {
    onDragEnd: (nx, ny) => setPos({ x: nx, y: ny }),
    getContainer,
    minY: 45,
  });

  return (
    <div
      ref={elmRef}
      className={`sticky ${color}`}
      style={{ left: pos.x, top: pos.y, transform: `rotate(${rot}deg)`, position: 'absolute', zIndex: 90 }}
      onPointerDown={() => { const el = elmRef.current; if (el) el.style.zIndex = '200'; }}
    >
      <div className="bar" onPointerDown={onPointerDown} />
      <div className="body" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}
