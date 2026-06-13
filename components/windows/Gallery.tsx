'use client';

import { FITS } from '@/lib/config';

export default function Gallery() {
  return (
    <>
      <div className="toolbar">
        <span className="chip">◳ icon</span>
        <span className="chip">≣ list</span>
        <span style={{ marginLeft: 'auto' }}>41 items · 3.2 GB</span>
      </div>
      <div className="grid">
        {FITS.map(name => (
          <div key={name} className="cell">
            <div className="photo">
              <div className="ph"><span>{name}</span></div>
            </div>
            <div className="cap">{name}.JPG</div>
          </div>
        ))}
      </div>
    </>
  );
}
