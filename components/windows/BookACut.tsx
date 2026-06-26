'use client';

import { BOOKSY } from '@/lib/config';

export default function BookACut() {
  return (
    <>
      <div className="hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/photos/slice-smilingWithClippers-studio.jpg" alt="Tracy at the chair" decoding="async" fetchPriority="high" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 15%' }} />
        <div className="hero-burst"><span>FALL<br />FADES</span></div>
      </div>
      <div className="pad">
        <h2 className="book-head">fresh cuts, high end.</h2>
        <div className="tagline">walk in a guy. walk out <b>that</b> guy. ✂</div>
        <div className="book-chips">
          <span>✂ 9 yrs sharp</span>
          <span>★ high-end fades</span>
          <span>✦ walk-ins ok</span>
        </div>
        <div className="cta-row">
          <button className="aqua-btn cta cta-glow" onClick={() => window.open(BOOKSY, '_blank')}>
            ✂ &nbsp;BOOK ON BOOKSY
          </button>
          <div className="micro book-urgent">✦ only a few slots left this week ✦</div>
        </div>
      </div>
    </>
  );
}
