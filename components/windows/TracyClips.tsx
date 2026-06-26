'use client';

import { useState, useEffect, useRef } from 'react';
import { MediaIcon } from '@/components/MediaIcons';

const DUR = 48;
const fmt = (s: number) => `00:${String(Math.floor(s)).padStart(2, '0')}`;

export default function TracyClips() {
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!playing) return;
    intervalRef.current = setInterval(() => {
      setT(prev => {
        if (prev >= DUR) { setPlaying(false); return 0; }
        return prev + 0.25;
      });
    }, 250);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [playing]);

  const toggle = () => setPlaying(p => !p);
  const barPct = (t / DUR) * 100;

  return (
    <>
      <div className="vscreen">
        <div className="ph"><span>TRACY CLIPS — drop ur .mov here</span></div>
        <div className={`vplay ${playing ? 'hidden-play' : ''}`} onClick={toggle}
          style={{ position: 'absolute', inset: 0, margin: 'auto', width: 58, height: 58, borderRadius: '50%', cursor: 'pointer', display: playing ? 'none' : 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', paddingLeft: 3, background: 'rgba(20,20,24,.65)', border: '2px solid rgba(255,255,255,.7)', boxShadow: '0 4px 14px rgba(0,0,0,.5)' }}>
          <MediaIcon name="play" size={24} />
        </div>
      </div>
      <div className="vctl">
        <div className="vbtn" onClick={toggle}>{playing ? <MediaIcon name="pause" size={12} /> : <MediaIcon name="play" size={12} />}</div>
        <div className="vtrack"><i style={{ width: barPct + '%' }} /></div>
        <span className="vtime">{fmt(t)} / {fmt(DUR)}</span>
      </div>
    </>
  );
}
