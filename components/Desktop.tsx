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
import FolderWindow from '@/components/windows/FolderWindow';
import NoteWindow from '@/components/windows/NoteWindow';
import Lightbox from '@/components/Lightbox';
import { ICONS, PHOTO_ICONS } from '@/lib/config';
import { resolveSrc } from '@/lib/media';
import {
  itemFilename,
  itemMeta,
  layoutDesktopItems,
  type DesktopItem,
} from '@/lib/desktopItems';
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
  const { state, init, togglePeel, quickLook, closeQuickLook, openFolder, openNote, openQuickLook } = useDesktop();
  const { c } = useContent();
  const [booted, setBooted] = useState(false);
  const screenRef = useRef<HTMLDivElement>(null);
  const tubeRef = useRef<HTMLDivElement>(null);

  // The screen's live size. Windows are laid out ONCE from it, but Tracy's
  // icons re-flow on every resize, so it's mirrored into local state too.
  const [screenSize, setScreenSize] = useState({ w: 0, h: 0 });
  const placedRef = useRef(false);
  useEffect(() => {
    const screen = screenRef.current;
    if (!screen) return;

    // A page that mounts while its tab is hidden — a background tab, a restored
    // session, an embedded webview — measures 0×0 here. Initialising off that
    // laid the whole desktop out in phone mode (every window stacked at x=7)
    // and never recovered, because init only ever ran once. So: wait for a real
    // measurement, and keep watching for resizes after it.
    const measure = () => {
      const w = screen.clientWidth;
      const h = screen.clientHeight;
      if (!w || !h) return;
      setScreenSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
      // Window positions are placed once and then belong to the visitor —
      // re-running this on every resize would yank back anything they dragged.
      if (!placedRef.current) {
        placedRef.current = true;
        init(w, h);
      }
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(screen);
    return () => ro.disconnect();
  }, [init]);

  // Tracy's own folders and files (/admin → Files & Folders). These render on
  // TOP of the built-in ICONS, which stay static in lib/config.ts by design.
  const [items, setItems] = useState<DesktopItem[]>([]);
  useEffect(() => {
    let cancelled = false;
    fetch('/api/desktop')
      .then((r) => r.json() as Promise<{ items?: DesktopItem[] }>)
      .then((d) => { if (!cancelled && d.items) setItems(d.items); })
      .catch(() => { /* offline — the desktop just shows the built-ins */ });
    return () => { cancelled = true; };
  }, []);

  const slots = layoutDesktopItems(items.length, screenSize.w, screenSize.h);
  const openItem = (item: DesktopItem) => {
    if (item.kind === 'folder') { openFolder(item.id); return; }
    if (item.kind === 'note')   { openNote(item.id); return; }
    if (item.kind === 'link')   { window.open(item.body, '_blank', 'noopener,noreferrer'); return; }
    // A loose photo flips through the other loose photos in Quick Look.
    const photos = items.filter((i) => i.kind === 'photo');
    openQuickLook(
      photos.map((p) => ({ name: itemFilename(p), src: resolveSrc(p.r2_key) })),
      photos.findIndex((p) => p.id === item.id),
    );
  };

  // The built-in icons: positions stay art-directed in lib/config.ts, but their
  // names (and the three loose photos) come from content keys Tracy edits in
  // /admin → Files & Folders. See migration 0006.
  const builtInPhotos = PHOTO_ICONS.map((i) => ({
    name: c(`icon.${i.key}_label`, i.label),
    src: resolveSrc(c(`icon.${i.key}_img`, i.src ?? '')),
  }));

  // The fits folder's "N items" line, from the real gallery rather than a
  // number baked into the config that goes stale the moment he adds a photo.
  const [fitCount, setFitCount] = useState<number | null>(null);
  useEffect(() => {
    let cancelled = false;
    fetch('/api/fits')
      .then((r) => r.json() as Promise<{ fits?: unknown[] }>)
      .then((d) => { if (!cancelled && Array.isArray(d.fits)) setFitCount(d.fits.length); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);
  const fitsLabel = fitCount == null ? null : `${fitCount} item${fitCount === 1 ? '' : 's'}`;

  const openFolderItem = items.find((i) => i.id === state.folderId && i.kind === 'folder') ?? null;
  // A note can live on the desktop or inside a folder, so look in both.
  const allNotes = items.flatMap((i) => (i.kind === 'note' ? [i] : (i.children ?? []).filter((c2) => c2.kind === 'note')));
  const openNoteItem = allNotes.find((n) => n.id === state.noteId) ?? null;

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

          {/* Desktop icons — the art-directed built-ins, then Tracy's own,
              auto-placed into the lane the built-ins leave empty. */}
          {ICONS.map(({ key, ...rest }) => {
            const photoIdx = PHOTO_ICONS.findIndex(p => p.key === key);
            return (
              <Icon
                key={key}
                {...rest}
                label={c(`icon.${key}_label`, rest.label)}
                meta={key === 'fits' ? (fitsLabel ?? rest.meta) : rest.meta}
                src={photoIdx >= 0 ? builtInPhotos[photoIdx].src : rest.src}
                onOpen={photoIdx >= 0 ? () => openQuickLook(builtInPhotos, photoIdx) : undefined}
              />
            );
          })}
          {state.initialized && items.map((item, i) => (
            <Icon
              key={`di-${item.id}`}
              label={itemFilename(item)}
              meta={itemMeta(item)}
              open=""
              x={slots[i]?.x}
              y={slots[i]?.y}
              type={
                item.kind === 'folder' ? `folder-${item.style || 'pnk'}`
                  : item.kind === 'note' ? 'doc-note'
                  : item.kind === 'link' ? 'link'
                  : 'photo'
              }
              src={item.kind === 'photo' ? resolveSrc(item.r2_key) : undefined}
              onOpen={() => openItem(item)}
            />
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
              <Window id="gallery" title={c('icon.fits_label', 'fits 🔥')} subtitle={fitsLabel ?? '17 items'} className="gallery" width={430}>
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
              {openFolderItem && (
                <Window
                  id="folder"
                  title={openFolderItem.name}
                  subtitle={itemMeta(openFolderItem)}
                  className="gallery folderwin"
                  width={392}
                >
                  <FolderWindow folder={openFolderItem} />
                </Window>
              )}
              {openNoteItem && (
                <Window id="note" title={itemFilename(openNoteItem)} className="notewin" width={330}>
                  <NoteWindow note={openNoteItem} />
                </Window>
              )}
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
