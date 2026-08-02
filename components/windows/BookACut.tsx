'use client';

import { BOOKSY } from '@/lib/config';
import { useContent } from '@/context/ContentContext';
import { resolveSrc } from '@/lib/media';

export default function BookACut() {
  const { c } = useContent();
  const heroBurst = c('book.hero_burst', 'FALL\nFADES');
  const heroSrc = resolveSrc(c('book.hero_img', '/assets/photos/slice-smilingWithClippers-studio.jpg'));
  return (
    <>
      <div className="hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={heroSrc} alt="Tracy at the chair" decoding="async" fetchPriority="high" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 15%' }} />
        <div className="hero-burst"><span dangerouslySetInnerHTML={{ __html: heroBurst.replace(/\n/g, '<br/>') }} /></div>
      </div>
      <div className="pad">
        <h2 className="book-head">{c('book.headline', 'fresh cuts, high end.')}</h2>
        <div className="tagline">{c('book.tagline', 'walk in a guy. walk out that guy. ✂')}</div>
        <div className="book-chips">
          {/* Editable in /admin → Book a Cut. An empty badge hides itself, so
              Tracy can run two (or none) without leaving a blank pill behind. */}
          {[
            c('book.chip1', '✂ 9 yrs sharp'),
            c('book.chip2', '★ high-end fades'),
            c('book.chip3', '✦ walk-ins ok'),
          ]
            .filter((chip) => chip.trim() !== '')
            .map((chip) => <span key={chip}>{chip}</span>)}
        </div>
        <div className="cta-row">
          <button className="aqua-btn cta cta-glow" onClick={() => window.open(c('booksy_url', BOOKSY), '_blank')}>
            {c('book.cta_label', '✂  BOOK ON BOOKSY')}
          </button>
          <div className="micro book-urgent">{c('book.urgency', '✦ only a few slots left this week ✦')}</div>
        </div>
      </div>
    </>
  );
}
