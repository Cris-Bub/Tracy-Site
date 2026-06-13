'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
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
import { ICONS } from '@/lib/config';

function SparkleTrail({ containerRef }: { containerRef: React.RefObject<HTMLDivElement | null> }) {
  const lastRef = useRef(0);
  const cols = ['#ff7a2f', '#e85a8f', '#8a5ad9', '#2f7ad6', '#2ec5a8', '#ffd23f'];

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
      const c = cols[Math.floor(Math.random() * cols.length)];
      spark.style.color = c;
      spark.style.background = c;
      container.appendChild(spark);
      setTimeout(() => spark.remove(), 720);
    };
    window.addEventListener('pointermove', handleMove, { passive: true });
    return () => window.removeEventListener('pointermove', handleMove);
  }, [containerRef, cols]);

  return null;
}

function DesktopInner() {
  const { state, init, toggleCRT } = useDesktop();
  const [booted, setBooted] = useState(false);
  const screenRef = useRef<HTMLDivElement>(null);
  const tubeRef = useRef<HTMLDivElement>(null);

  // Visitor count
  const [visitCount, setVisitCount] = useState('000420');
  useEffect(() => {
    const visits = (+( localStorage.getItem('sh-visits') || 419)) + 1;
    localStorage.setItem('sh-visits', String(visits));
    setVisitCount(String(visits).padStart(6, '0'));

    // CRT preference
    const crtPref = localStorage.getItem('sh-crt');
    if (crtPref === 'off') {
      // context starts with crtEnabled=true, toggle if needed
      // We read this once on mount; toggleCRT is handled by context
    }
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
    const timer = setTimeout(() => setBooted(true), 2200);
    return () => clearTimeout(timer);
  }, []);

  // Deselect icons on desktop click
  const handleDesktopClick = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      document.querySelectorAll('.icon.sel').forEach(el => el.classList.remove('sel'));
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

          {/* Stickies */}
          <Sticky x={168} y={446} rot={-2.5} color="pink" html="HRS:<br/>tue–sat · 10–7<br/><b>walk-ins</b> if i'm free<br/>dm to lock a time" />

          {/* Decals */}
          <Decal x={170}  y={46}  rot={-3} bg="linear-gradient(#3aa0ff,#2f6ad6)" html="best viewed @ 800×600" />
          <Decal rx={24}  y={418} rot={5}  bg="linear-gradient(#b06bff,#7a2fd0)" html="◄ ✦ slice webring ✦ ►" />
          <Decal x={280}  y={500} rot={2}  cls="lcd"                              html={`YOU R VISITOR #${visitCount}`} />
          <Decal x={455}  y={108} rot={-6} cls="star" bg="linear-gradient(#ffd23f,#e8732a)" html="★ NEW ★ fall fades" />

          {/* Windows — only render after positions are initialized */}
          {state.initialized && (
            <>
              <Window id="book" title="Book a Cut" className="book" width={350}>
                <BookACut />
              </Window>
              <Window id="fm" title="Slice FM" subtitle="tracy's rotation" className="metal player dark" width={330}>
                <SliceFM />
              </Window>
              <Window id="gallery" title="fits 🔥" subtitle="41 items" className="gallery" width={430}>
                <Gallery />
              </Window>
              <Window id="browser" title="SliceScape" className="browser" width={404}>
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
      <DesktopInner />
    </DesktopProvider>
  );
}
