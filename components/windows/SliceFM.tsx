'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { MediaIcon } from '@/components/MediaIcons';
import { resolveSrc } from '@/lib/media';

type Song = { id: number; title: string; artist: string; r2_key: string; duration: string | null; duration_s: number | null };

function fmtTime(s: number) {
  if (!Number.isFinite(s) || s < 0) return '0:00';
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
}

export default function SliceFM() {
  const [songs, setSongs] = useState<Song[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [cur, setCur] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  // True once playback has started (either the browser allowed real
  // autoplay, or we fell back to muted autoplay) — gates autoplay on
  // track-change so skip/shuffle keep playing without needing a fresh gesture.
  const userStartedRef = useRef(false);
  // True while we're in the muted-autoplay fallback, waiting for the
  // visitor's first interaction with the page to unmute.
  const autoplayMutedRef = useRef(false);

  useEffect(() => {
    fetch('/api/songs')
      .then((r) => r.json() as Promise<{ songs: Song[] }>)
      .then((d) => setSongs(d.songs ?? []))
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  const song = songs[cur];

  // Load the new track whenever the current index (or its src) changes, and
  // try to play it — the very first load is where we attempt real autoplay.
  useEffect(() => {
    const a = audioRef.current;
    if (!a || !song) return;
    a.src = resolveSrc(song.r2_key);
    a.currentTime = 0;
    setT(0);
    setDur(0);
    a.load();
    userStartedRef.current = true;
    a.play().catch(() => {
      // Autoplay-with-sound was blocked — fall back to muted autoplay, then
      // unmute on the visitor's first interaction with the page (see the
      // window-level listener below).
      a.muted = true;
      autoplayMutedRef.current = true;
      a.play().catch(() => {});
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cur, song?.r2_key]);

  // Unmute the moment the visitor interacts with the page at all, if we're
  // still in the muted-autoplay fallback from above.
  useEffect(() => {
    const unmute = () => {
      const a = audioRef.current;
      if (!a || !autoplayMutedRef.current) return;
      a.muted = false;
      autoplayMutedRef.current = false;
      a.play().catch(() => {});
    };
    addEventListener('pointerdown', unmute);
    addEventListener('keydown', unmute);
    return () => {
      removeEventListener('pointerdown', unmute);
      removeEventListener('keydown', unmute);
    };
  }, []);

  const next = useCallback(() => {
    setCur((c) => (songs.length ? (c + 1) % songs.length : 0));
  }, [songs.length]);

  const prev = useCallback(() => {
    const a = audioRef.current;
    if (a && a.currentTime > 3) { a.currentTime = 0; setT(0); return; }
    setCur((c) => (songs.length ? (c - 1 + songs.length) % songs.length : 0));
  }, [songs.length]);

  const shuffle = useCallback(() => {
    userStartedRef.current = true;
    setCur((c) => {
      if (songs.length < 2) return c;
      let n = c;
      while (n === c) n = Math.floor(Math.random() * songs.length);
      return n;
    });
  }, [songs.length]);

  const togglePlay = useCallback(() => {
    const a = audioRef.current;
    if (!a || !song) return;
    if (a.paused) { userStartedRef.current = true; a.play().catch(() => {}); }
    else a.pause();
  }, [song]);

  const handleScrub = (e: React.MouseEvent<HTMLDivElement>) => {
    const a = audioRef.current;
    if (!a || !dur) return;
    const r = e.currentTarget.getBoundingClientRect();
    const pct = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    a.currentTime = pct * dur;
    setT(a.currentTime);
  };

  const barPct = dur ? Math.min(100, (t / dur) * 100) : 0;

  if (loaded && songs.length === 0) {
    return (
      <div className="lcd">
        <div className="marquee"><b>no tracks yet</b></div>
        <div className="sub"><span>tracy&apos;s loading the aux ♫</span></div>
      </div>
    );
  }

  return (
    <>
      <audio
        ref={audioRef}
        preload="metadata"
        onLoadedMetadata={(e) => setDur(e.currentTarget.duration || 0)}
        onTimeUpdate={(e) => setT(e.currentTarget.currentTime)}
        onEnded={next}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <div className="lcd">
        <div className="marquee"><b>{song ? `${song.title} — ${song.artist}` : '…'}</b></div>
        <div className="sub">
          <span>{playing ? '▶ playing' : '❚❚ paused'}</span>
          <span>{fmtTime(t)} / {dur ? fmtTime(dur) : (song?.duration || '--:--')}</span>
        </div>
        <div className="scrub" onClick={handleScrub}>
          <i style={{ width: barPct + '%' }} />
        </div>
      </div>
      <div className={`viz ${playing ? 'playing' : ''}`}>
        {Array.from({ length: 18 }, (_, i) => <i key={i} />)}
      </div>
      <div className="controls">
        <div className="tbtn" onClick={prev} title="previous"><MediaIcon name="prev" /></div>
        <div className="tbtn play" onClick={togglePlay} title={playing ? 'pause' : 'play'}>
          <MediaIcon name={playing ? 'pause' : 'play'} size={17} />
        </div>
        <div className="tbtn" onClick={next} title="next"><MediaIcon name="next" /></div>
        <div className="tbtn" title="shuffle" onClick={shuffle}><MediaIcon name="shuffle" /></div>
      </div>
      <div className="playlist">
        {songs.map((s, i) => (
          <div
            key={s.id}
            className={`track ${i === cur ? 'now' : ''}`}
            onClick={() => { userStartedRef.current = true; setCur(i); }}
          >
            <span className="num">{i === cur ? '▶' : i + 1}</span>
            <span className="tname">{s.title} — {s.artist}</span>
            <span className="dur">{s.duration_s ? fmtTime(s.duration_s) : (s.duration || '--:--')}</span>
          </div>
        ))}
      </div>
    </>
  );
}
