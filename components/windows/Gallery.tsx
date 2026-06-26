'use client';

import { useState } from 'react';
import { FITS } from '@/lib/config';
import Lightbox from '@/components/Lightbox';

export default function Gallery() {
  const [idx, setIdx] = useState<number | null>(null);

  return (
    <>
      <div className="toolbar">
        <span className="chip">◳ icon</span>
        <span className="chip">≣ list</span>
        <span style={{ marginLeft: 'auto' }}>{FITS.length} items</span>
      </div>
      <div className="grid">
        {FITS.map((f, i) => (
          <div key={f.name} className="cell" onClick={() => setIdx(i)} title={`open ${f.name}.JPG`}>
            <div className="photo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.src} alt={f.name} loading="lazy" decoding="async" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
            <div className="cap">{f.name}.JPG</div>
          </div>
        ))}
      </div>

      {idx !== null && (
        <Lightbox
          items={FITS.map(f => ({ name: `${f.name}.JPG`, src: f.src }))}
          startIndex={idx}
          onClose={() => setIdx(null)}
        />
      )}
    </>
  );
}
