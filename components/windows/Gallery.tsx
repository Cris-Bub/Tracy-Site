'use client';

import { useState, useEffect } from 'react';
import { FITS } from '@/lib/config';
import { resolveSrc } from '@/lib/media';
import Lightbox from '@/components/Lightbox';

type Fit = { id: number; name: string; r2_key: string };

export default function Gallery() {
  // null = DB fits haven't loaded yet — render the static list so there's no
  // empty flash; once /api/fits resolves it takes over (and reflects admin edits).
  const [fits, setFits] = useState<Fit[] | null>(null);
  const [idx, setIdx] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/fits')
      .then((r) => r.json() as Promise<{ fits: Fit[] }>)
      .then((d) => { if (!cancelled && d.fits) setFits(d.fits); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const items = fits ?? FITS.map((f, i) => ({ id: -(i + 1), name: f.name, r2_key: f.src }));

  return (
    <>
      <div className="toolbar">
        <span className="chip">◳ icon</span>
        <span className="chip">≣ list</span>
        <span style={{ marginLeft: 'auto' }}>{items.length} items</span>
      </div>
      <div className="grid">
        {items.map((f, i) => (
          <div key={f.id} className="cell" onClick={() => setIdx(i)} title={`open ${f.name}.JPG`}>
            <div className="photo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={resolveSrc(f.r2_key)} alt={f.name} loading="lazy" decoding="async" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
            <div className="cap">{f.name}.JPG</div>
          </div>
        ))}
      </div>

      {idx !== null && (
        <Lightbox
          items={items.map((f) => ({ name: `${f.name}.JPG`, src: resolveSrc(f.r2_key) }))}
          startIndex={idx}
          onClose={() => setIdx(null)}
        />
      )}
    </>
  );
}
