'use client';

import { BOOKSY } from '@/lib/config';

export default function BookACut() {
  return (
    <>
      <div className="hero">
        <div className="ph"><span>TRACY @ THE CHAIR — drop hero photo</span></div>
      </div>
      <div className="pad">
        <h2>fresh cuts, high end.</h2>
        <div className="tagline">walk in a guy. walk out <b>that</b> guy. ✂</div>
        <div className="cta-row">
          <button className="aqua-btn cta" onClick={() => window.open(BOOKSY, '_blank')}>
            ✂ &nbsp;BOOK ON BOOKSY
          </button>
          <div className="micro">real-time availability · opens booksy ↗</div>
        </div>
      </div>
    </>
  );
}
