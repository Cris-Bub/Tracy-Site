'use client';

import { useEffect, useRef, useState } from 'react';
import { useDesktop } from '@/context/DesktopContext';
import { INSTA, BOOKSY } from '@/lib/config';

function AboutTracy({ visitCount }: { visitCount: string }) {
  return (
    <div className="y2k">
      <div className="ymq">
        <span>★·.·´¯`·.·★ welcome 2 tracy&apos;s page ★ thanx 4 stopping by ★ u r appreciated ★ tell ur friends ★·.·´¯`·.·★</span>
      </div>
      <h1>~*~ aBoUt TrAcY ~*~</h1>
      <div className="yphoto">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/photos/slice-BW-headshot.jpg" alt="Tracy" width={130} height={118} loading="lazy" decoding="async" style={{ width: 130, height: 118, objectFit: 'cover', display: 'block' }} />
        <div className="ycap">me, circa rn</div>
      </div>
      <p>yo!! u found my page. i&apos;m <b>tracy</b> a.k.a. <span className="rainbow">SLICE</span> ✂ — barber, archivist of the fresh, certified menace w/ the clippers. been shaping heads + fits in the city for 9 years.</p>
      <div className="ybox"><b>likes:</b> vintage tailoring · soul on vinyl · film cameras · stardew valley (don&apos;t ask about the chickens) · a clean line-up that lasts</div>
      <div className="ybox b2"><b>dislikes:</b> crooked hairlines · dull blades · ppl who no-show · when the fit don&apos;t match the fade</div>
      <p>the chair is a vibe. pull up.</p>
      <div className="yuc">▲▲ UNDER CONSTRUCTION 4EVER ▲▲</div>
      <div className="ylinks">
        [ <a onClick={() => window.open(BOOKSY, '_blank')}>book a cut</a> ]
        {' '}·{' '}
        [ <a onClick={() => window.open(INSTA, '_blank')}>my insta</a> ]
        {' '}·{' '}
        [ <a onClick={() => (document.querySelector('.dock-item[data-win="board"]') as HTMLElement)?.click()}>sign my board</a> ]
      </div>
      <div className="ycount">you are visitor # {visitCount}</div>
      <div className="yfoot">made by tracy w/ notepad.exe · best viewed 800×600 · © 2003 5ever</div>
    </div>
  );
}

export default function Browser() {
  const { state, doAction, openBrowser } = useDesktop();
  const page = state.browserPage;
  const igLoadedRef = useRef(false);
  // Faked visit count, read synchronously (client-only app). Replaced by /api/visits later.
  const [visits] = useState(() =>
    (+(localStorage.getItem('sh-visits') || 419)).toString().padStart(6, '0'));

  useEffect(() => {
    if (page !== 'insta') return;
    if (!igLoadedRef.current) {
      igLoadedRef.current = true;
      const s = document.createElement('script');
      s.src = 'https://www.instagram.com/embed.js';
      s.async = true;
      s.onload = () => { if (window.instgrm?.Embeds) window.instgrm.Embeds.process(); };
      document.body.appendChild(s);
    } else {
      setTimeout(() => { if (window.instgrm?.Embeds) window.instgrm.Embeds.process(); }, 60);
    }
  }, [page]);

  const urlLabel = page === 'insta' ? `www.instagram.com/${INSTA.split('/').filter(Boolean).pop()}`
    : page === 'about' ? 'file:///tracy/about_tracy.html' : 'about:blank';

  const ttlLabel = page === 'insta' ? 'Tracy — Instagram'
    : page === 'about' ? 'about_tracy.html' : '';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div className="btoolbar">
        <div className="bnav">◀</div>
        <div className="bnav">▶</div>
        <div className="bnav">⟳</div>
        <div className="burl">
          <span className="fav" />
          <span>{urlLabel}</span>
        </div>
      </div>
      <div className="bmarks">
        <span className={`bmk ${page === 'insta' ? 'on' : ''}`} onClick={() => openBrowser('insta')}>★ tracy&apos;s insta</span>
        <span className={`bmk ${page === 'about' ? 'on' : ''}`} onClick={() => openBrowser('about')}>★ about_tracy.html</span>
      </div>
      {/* Update window title dynamically */}
      <div className="bpage" id="b-page">
        {page === 'insta' && (
          <div className="igwrap">
            <blockquote
              className="instagram-media"
              data-instgrm-permalink={`${INSTA}?utm_source=ig_embed&utm_campaign=loading`}
              data-instgrm-version="14"
              style={{ background: '#FFF', border: 0, borderRadius: 3, boxShadow: '0 0 1px 0 rgba(0,0,0,0.5),0 1px 10px 0 rgba(0,0,0,0.15)', margin: 1, maxWidth: 540, minWidth: 300, padding: 0, width: 'calc(100% - 2px)' }}
            >
              <a href={INSTA} target="_blank" rel="noreferrer" style={{ display: 'block', padding: '28px 16px', textAlign: 'center', fontFamily: 'Arial,sans-serif', color: '#3897f0', fontSize: 14, fontWeight: 600, textDecoration: 'none' }}>
                loading tracy&apos;s instagram…<br /><br />View this profile on Instagram ↗
              </a>
            </blockquote>
          </div>
        )}
        {page === 'about' && <AboutTracy visitCount={visits} />}
        {!page && <div style={{ padding: 20, color: '#666', fontFamily: 'var(--ui)', fontSize: 13 }}>Use the bookmarks above to navigate ↑</div>}
      </div>
    </div>
  );
}

declare global {
  interface Window {
    instgrm?: { Embeds: { process: () => void } };
  }
}
