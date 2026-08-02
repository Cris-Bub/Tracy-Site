'use client';

import { useEffect, useRef, useState } from 'react';
import { useDesktop } from '@/context/DesktopContext';
import { useContent } from '@/context/ContentContext';
import { resolveSrc } from '@/lib/media';
import { INSTA, BOOKSY } from '@/lib/config';

function AboutTracy({ visitCount }: { visitCount: string }) {
  const { c } = useContent();
  const booksy = c('booksy_url', BOOKSY);
  const insta = c('insta_url', INSTA);
  const headshotSrc = resolveSrc(c('about.headshot_img', '/assets/photos/slice-BW-headshot.jpg'));
  return (
    <div className="y2k">
      <div className="ymq">
        <span>{c('about.welcome', '★·.·´¯`·.·★ welcome 2 tracy’s page ★ thanx 4 stopping by ★ u r appreciated ★ tell ur friends ★·.·´¯`·.·★')}</span>
      </div>
      <h1>{c('about.h1', '~*~ aBoUt TrAcY ~*~')}</h1>
      <div className="yphoto">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={headshotSrc} alt="Tracy" width={130} height={118} loading="lazy" decoding="async" style={{ width: 130, height: 118, objectFit: 'cover', display: 'block' }} />
        <div className="ycap">{c('about.caption', 'me, circa rn')}</div>
      </div>
      <p dangerouslySetInnerHTML={{ __html: c('about.bio', 'yo!! u found my page. i’m <b>tracy</b> a.k.a. <span class="rainbow">SLICE</span> ✂ — barber, archivist of the fresh, certified menace w/ the clippers. been shaping heads + fits in the city for 9 years.') }} />
      <div className="ybox"><b>likes:</b> {c('about.likes', 'vintage tailoring · soul on vinyl · film cameras · stardew valley (don’t ask about the chickens) · a clean line-up that lasts')}</div>
      <div className="ybox b2"><b>dislikes:</b> {c('about.dislikes', 'crooked hairlines · dull blades · ppl who no-show · when the fit don’t match the fade')}</div>
      <p>{c('about.tagline', 'the chair is a vibe. pull up.')}</p>
      <div className="yuc">▲▲ UNDER CONSTRUCTION 4EVER ▲▲</div>
      <div className="ylinks">
        [ <a onClick={() => window.open(booksy, '_blank')}>book a cut</a> ]
        {' '}·{' '}
        [ <a onClick={() => window.open(insta, '_blank')}>my insta</a> ]
        {' '}·{' '}
        [ <a onClick={() => (document.querySelector('.dock-item[data-win="board"]') as HTMLElement)?.click()}>sign my board</a> ]
      </div>
      <div className="ycount">you are visitor # {visitCount}</div>
      <div className="yfoot">{c('about.footer', 'made by tracy w/ notepad.exe · best viewed 800×600 · © 2003 5ever')}</div>
    </div>
  );
}

export default function Browser() {
  const { state, openBrowser } = useDesktop();
  const { c } = useContent();
  const page = state.browserPage;
  const igLoadedRef = useRef(false);
  const insta = c('insta_url', INSTA);

  // Real global visit count from D1 (display only; increment happens in Desktop).
  const [visits, setVisits] = useState('000000');
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/visits');
        const data = (await res.json()) as { count?: number };
        if (!cancelled && typeof data.count === 'number') setVisits(String(data.count).padStart(6, '0'));
      } catch {
        /* offline — keep placeholder */
      }
    })();
    return () => { cancelled = true; };
  }, []);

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

  const urlLabel = page === 'insta' ? `www.instagram.com/${insta.split('/').filter(Boolean).pop()}`
    : page === 'about' ? 'file:///tracy/about_tracy.html' : 'about:blank';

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
      <div className="bpage" id="b-page">
        {page === 'insta' && (
          <div className="igwrap">
            <blockquote
              className="instagram-media"
              data-instgrm-permalink={`${insta}?utm_source=ig_embed&utm_campaign=loading`}
              data-instgrm-version="14"
              style={{ background: '#FFF', border: 0, borderRadius: 3, boxShadow: '0 0 1px 0 rgba(0,0,0,0.5),0 1px 10px 0 rgba(0,0,0,0.15)', margin: 1, maxWidth: 540, minWidth: 300, padding: 0, width: 'calc(100% - 2px)' }}
            >
              <a href={insta} target="_blank" rel="noreferrer" style={{ display: 'block', padding: '28px 16px', textAlign: 'center', fontFamily: 'Arial,sans-serif', color: '#3897f0', fontSize: 14, fontWeight: 600, textDecoration: 'none' }}>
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
