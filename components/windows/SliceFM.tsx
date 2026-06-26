'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { TRACKS } from '@/lib/config';
import { MediaIcon } from '@/components/MediaIcons';
import { useDesktop } from '@/context/DesktopContext';

function parseDur(d: string) {
  const [m, s] = d.split(':');
  return +m * 60 + +s;
}
function fmtTime(s: number) {
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
}

export default function SliceFM() {
  const { state } = useDesktop();
  const isOpen = state.windows.fm?.isOpen ?? false;
  const [cur, setCur] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [t, setT] = useState(121);
  const scrubRef = useRef<HTMLDivElement>(null);

  const dur = parseDur(TRACKS[cur].d);

  // Don't tick the (faked) playback clock while the window is closed.
  useEffect(() => {
    if (!playing || !isOpen) return;
    const id = setInterval(() => {
      setT(prev => {
        if (prev >= dur) { setCur(c => (c + 1) % TRACKS.length); return 0; }
        return prev + 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [playing, dur, isOpen]);

  const next = useCallback(() => { setCur(c => (c + 1) % TRACKS.length); setT(0); }, []);
  const prev = useCallback(() => { setT(p => { if (p > 3) { return 0; } setCur(c => (c - 1 + TRACKS.length) % TRACKS.length); return 0; }); }, []);
  const shuffle = useCallback(() => { setCur(Math.floor(Math.random() * TRACKS.length)); setT(0); setPlaying(true); }, []);

  const handleScrub = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const pct = (e.clientX - r.left) / r.width;
    setT(Math.floor(pct * dur));
  };

  const barPct = Math.min(100, (t / dur) * 100);

  return (
    <>
      <div className="lcd">
        <div className="marquee"><b>{TRACKS[cur].t}</b></div>
        <div className="sub">
          <span>{playing ? '▶ playing' : '❚❚ paused'}</span>
          <span>{fmtTime(t)} / {TRACKS[cur].d}</span>
        </div>
        <div className="scrub" ref={scrubRef} onClick={handleScrub}>
          <i style={{ width: barPct + '%' }} />
        </div>
      </div>
      <div className={`viz ${playing ? 'playing' : ''}`}>
        {Array.from({ length: 18 }, (_, i) => <i key={i} />)}
      </div>
      <div className="controls">
        <div className="tbtn" onClick={prev} title="previous"><MediaIcon name="prev" /></div>
        <div className="tbtn play" onClick={() => setPlaying(p => !p)} title={playing ? 'pause' : 'play'}>
          <MediaIcon name={playing ? 'pause' : 'play'} size={17} />
        </div>
        <div className="tbtn" onClick={next} title="next"><MediaIcon name="next" /></div>
        <div className="tbtn" title="shuffle" onClick={shuffle}><MediaIcon name="shuffle" /></div>
      </div>
      <div className="playlist">
        {TRACKS.map((tr, i) => (
          <div
            key={i}
            className={`track ${i === cur ? 'now' : ''}`}
            onClick={() => { setCur(i); setT(0); setPlaying(true); }}
          >
            <span className="num">{i === cur ? '▶' : i + 1}</span>
            <span className="tname">{tr.t}</span>
            <span className="dur">{tr.d}</span>
          </div>
        ))}
      </div>
    </>
  );
}
