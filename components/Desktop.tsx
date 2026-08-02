'use client';

import { useEffect, useRef, useState } from 'react';
import { DesktopProvider, useDesktop } from '@/context/DesktopContext';
import Window from '@/components/Window';
import MenuBar from '@/components/MenuBar';
import Dock from '@/components/Dock';
import Ticker from '@/components/Ticker';
import Boot from '@/components/Boot';
import Icon from '@/components/Icon';
import Sticky from '@/components/Sticky';
import Decal from '@/components/Decal';
import BookACut from '@/components/windows/BookACut';
import SliceFM from '@/components/windows/SliceFM';
import Browser from '@/components/windows/Browser';
import MessageBoard from '@/components/windows/MessageBoard';
import Gallery from '@/components/windows/Gallery';
import TracyClips from '@/components/windows/TracyClips';
import Lightbox from '@/components/Lightbox';
import { ICONS } from '@/lib/config';
import { ContentProvider, useContent } from '@/context/ContentContext';

const SPARK_COLORS = ['#ff7a2f', '#e85a8f', '#8a5ad9', '#2f7ad6', '#2ec5a8', '#ffd23f'];

function SparkleTrail({ containerRef }: { containerRef: React.RefObject<HTMLDivElement | null> }) {
  const lastRef = useRef(0);

  useEffect(() => {
    const handleMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastRef.current < 46) return;
      lastRef.current = now;
      const container = containerRef.current;
      if (!container) return;
      const r = container.getBoundingClientRect();
      const spark = document.createElement('div');
      spark.className = 'spark';
      spark.style.left = (e.clientX - r.left) + 'px';
      spark.style.top  = (e.clientY - r.top) + 'px';
      const c = SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)];
      spark.style.color = c;
      spark.style.background = c;
      container.appendChild(spark);
      setTimeout(() => spark.remove(), 720);
    };
    window.addEventListener('pointermove', handleMove, { passive: true });
    return () => window.removeEventListener('pointermove', handleMove);
  }, [containerRef]);

  return null;
}

function DesktopInner() {
  const { state, init, togglePeel, quickLook, closeQuickLook } = useDesktop();
  const { c } = useContent();
  const [booted, setBooted] = useState(false);
  const screenRef = useRef<HTMLDivElement>(null);
  const tubeRef = useRef<HTMLDivElement>(null);

  // Real global visitor count from D1 (/api/visits). POST once per browser session
  // (atomic increment server-side), GET thereafter so refreshes don't inflate it.
  const [visitCount, setVisitCount] = useState('000000');
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const first = !sessionStorage.getItem('sh-visited');
        const res = await fetch('/api/visits', { method: first ? 'POST' : 'GET' });
        const data = (await res.json()) as { count?: number };
        if (first) sessionStorage.setItem('sh-visited', '1');
        if (!cancelled && typeof data.count === 'number') {
          setVisitCount(String(data.count).padStart(6, '0'));
        }
      } catch {
        /* offline — keep the placeholder */
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // Initialize window positions after mount
  useEffect(() => {
    const screen = screenRef.current;
    if (!screen) return;
    const { clientWidth: sw, clientHeight: sh } = screen;
    init(sw, sh);
  }, [init]);

  // Boot splash
  useEffect(() => {
    const timer = setTimeout(() => setBooted(true), 1300);
    return () => clearTimeout(timer);
  }, []);

  // Clicking the bare desktop deselects icons and toggles "show desktop"
  // (windows fly out to the edges to reveal the wallpaper, then fly back).
  const handleDesktopClick = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      document.querySelectorAll('.icon.sel').forEach(el => el.classList.remove('sel'));
      togglePeel();
    }
  };

  const crtClass = state.crtEnabled ? '' : 'nocrt';

  return (
    <>
      <div id="tube" ref={tubeRef} className={crtClass}>
        <div id="desktop-screen" ref={screenRef} onPointerDown={handleDesktopClick}>
          <div id="wallmark" />

          {/* Desktop icons */}
          {ICONS.map(icon => (
            <Icon key={icon.label} {...icon} />
          ))}

          {/* Stickies — deliberate start: top-center on web, bottom shelf on phones. */}
          <Sticky x={168} y={446} rot={-2.5} color="pink" mLeft={12} mBottom={72} wTop={555} wNudge={-324} html={c('sticky.hours', "HRS:<br/>tue–sat · 10–7<br/><b>walk-ins</b> if i'm free<br/>dm to lock a time")} />

          {/* Decals — deliberate start: a centered row across the bottom on web,
              a bottom shelf on phones. */}
          <Decal rx={24}  y={418} rot={5}  mRight={12} mBottom={112} wBottom={120} wDx={285}  bg="linear-gradient(#b06bff,#7a2fd0)" html={c('decal.webring', '◄ ✦ slice webring ✦ ►')} />
          <Decal x={280}  y={500} rot={2}  mRight={12} mBottom={74}  wBottom={120} wDx={0}    cls="lcd"                              html={`YOU R VISITOR #${visitCount}`} />
          <Decal x={455}  y={108} rot={-6} wBottom={120} wDx={-285} cls="star" bg="linear-gradient(#ffd23f,#e8732a)" html={c('decal.new', '★ NEW ★ fall fades')} />

          {/* Windows — only render after positions are initialized */}
          {state.initialized && (
            <>
              <Window id="book" title="Book a Cut" className="book" width={350} mobileReserveBottom={200}>
                <BookACut />
              </Window>
              <Window id="fm" title="Slice FM" subtitle="tracy's rotation" className="metal player dark" width={330}>
                <SliceFM />
              </Window>
              <Window id="gallery" title="fits 🔥" subtitle="17 items" className="gallery" width={430}>
                <Gallery />
              </Window>
              <Window id="browser" title="SliceScape" className="browser" width={404} fixedZ={6500}>
                <Browser />
              </Window>
              <Window id="mov" title="tracy_clips.mov" subtitle="00:48" className="mov" width={430}>
                <TracyClips />
              </Window>
              <Window id="board" title="Slice's Message Board" className="board" width={268}>
                <MessageBoard />
              </Window>
            </>
          )}
        </div>

        <MenuBar />
        <Ticker />
        <Dock />
        <div id="glass" />
        <div id="crt" />
        {quickLook && (
          <Lightbox items={quickLook.items} startIndex={quickLook.index} onClose={closeQuickLook} />
        )}
        <Boot visible={!booted} />
        <SparkleTrail containerRef={tubeRef} />
      </div>
      <div id="bezel" />
    </>
  );
}

export default function Desktop() {
  return (
    <DesktopProvider>
      <ContentProvider>
        <DesktopInner />
      </ContentProvider>
    </DesktopProvider>
  );
}
