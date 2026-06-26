'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

export interface LightboxItem {
  /** Full caption to show under the image (already includes any extension). */
  name: string;
  src: string;
}

interface LightboxProps {
  items: LightboxItem[];
  startIndex?: number;
  onClose: () => void;
}

/** Quick-Look style lightbox: Esc / ←→ / swipe, with prev-next when there's
 *  more than one image. Shared by the fits gallery and the desktop photos. */
export default function Lightbox({ items, startIndex = 0, onClose }: LightboxProps) {
  const [idx, setIdx] = useState(startIndex);
  const touchX = useRef<number | null>(null);

  const go = useCallback(
    (dir: number) => setIdx(i => (i + dir + items.length) % items.length),
    [items.length],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, go]);

  const onTouchStart = (e: React.TouchEvent) => { touchX.current = e.touches[0].clientX; };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
    touchX.current = null;
  };

  const item = items[idx];
  if (!item) return null;
  const multi = items.length > 1;

  return (
    <div className="lightbox" onPointerDown={onClose}>
      <div className="lb-stage" onPointerDown={e => e.stopPropagation()} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        {multi && <button className="lb-arrow lb-prev" onClick={() => go(-1)} aria-label="previous">‹</button>}
        <div className="lb-frame">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.src} alt={item.name} decoding="async" />
          <div className="lb-cap">
            <span>{item.name}</span>
            {multi && <span className="lb-count">{idx + 1} / {items.length}</span>}
          </div>
        </div>
        {multi && <button className="lb-arrow lb-next" onClick={() => go(1)} aria-label="next">›</button>}
      </div>
      <button className="lb-close" onClick={onClose} aria-label="close">✕</button>
    </div>
  );
}
