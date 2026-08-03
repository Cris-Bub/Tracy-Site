'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { SECTIONS, SECTION_BY_ID } from './schema';
import { useStore } from './store';
import SectionForm from './SectionForm';
import HomeSection from './sections/Home';
import BoardSection from './sections/Board';
import ClipsSection from './sections/Clips';
import FilesSection from './sections/Files';
import { MusicSection, PhotosSection } from './sections/Media';

// ---------------------------------------------------------------
// The panel shell.
//
// Navigation is named after the windows on Tracy's own site — "Book a
// Cut", "Slice FM", "fits" — rather than after the shape of the data
// ("Links", "Branding"). The nav is a sidebar on a laptop and a
// horizontally-scrolling tab strip on a phone, which is where he
// actually is: standing in the shop.
//
// Routing is the URL hash, so a section survives a refresh and the
// checklist can deep-link into one.
// ---------------------------------------------------------------

// The hash is external state, so it's read through useSyncExternalStore rather
// than mirrored into useState — no setState-in-effect, and it renders correctly
// on the very first paint after a refresh.
function subscribeHash(onChange: () => void) {
  addEventListener('hashchange', onChange);
  return () => removeEventListener('hashchange', onChange);
}
function readHash(): string {
  const h = location.hash.replace(/^#\/?/, '');
  return SECTION_BY_ID.has(h) ? h : 'home';
}

export default function Panel({ onLogout }: { onLogout: () => void }) {
  const store = useStore();
  const id = useSyncExternalStore(subscribeHash, readHash, () => 'home');

  // .ad-root is the scroll container (it's position:fixed), so a section change
  // has to reset that rather than the document.
  useEffect(() => {
    document.querySelector('.ad-root')?.scrollTo(0, 0);
  }, [id]);

  const go = (next: string) => { location.assign(`#/${next}`); };

  const logout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    onLogout();
  };

  if (store.loading) {
    return (
      <div className="ad-loading">
        <span className="ad-loading-mark" aria-hidden>✂</span>
        <span>Loading your site…</span>
      </div>
    );
  }

  const section = SECTION_BY_ID.get(id)!;

  return (
    <div className="ad-shell">
      {/* The panel is one more window in Tracy's OS: traffic lights on the
          left, the title centred, the actions where a toolbar would be. */}
      <header className="ad-topbar">
        <span className="ad-lights" aria-hidden><i /><i /><i /></span>
        <span className="ad-brand">✂ Slice Haus<span className="ad-brand-sub"> — control panel</span></span>
        <div className="ad-topbar-actions">
          <a href="/" target="_blank" rel="noreferrer noopener" className="ad-toplink">View site ↗</a>
          <button type="button" className="ad-toplink" onClick={() => void logout()}>Log out</button>
        </div>
      </header>

      <nav className="ad-nav" aria-label="Sections">
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`ad-navbtn${s.id === id ? ' on' : ''}`}
            onClick={() => go(s.id)}
            aria-current={s.id === id ? 'page' : undefined}
          >
            <span className="ad-navicon" aria-hidden>{s.icon}</span>
            <span className="ad-navlabel">{s.nav}</span>
          </button>
        ))}
      </nav>

      <main className="ad-main">
        <div className="ad-col">
          {section.custom === 'home' && <HomeSection onGo={go} />}
          {section.custom === 'music' && <MusicSection />}
          {section.custom === 'photos' && <PhotosSection />}
          {section.custom === 'board' && <BoardSection />}
          {section.custom === 'clips' && <ClipsSection />}
          {section.custom === 'files' && <FilesSection onGo={go} />}
          {!section.custom && <SectionForm key={section.id} section={section} />}
        </div>
      </main>

      {store.toastMsg && (
        <div className={`ad-toast ${store.toastMsg.tone}`} key={store.toastMsg.key} role="status">
          {store.toastMsg.msg}
        </div>
      )}
    </div>
  );
}
