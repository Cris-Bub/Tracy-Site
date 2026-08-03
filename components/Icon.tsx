'use client';

import { useRef, useState } from 'react';
import { useDraggable } from '@/hooks/useDraggable';
import { useDesktop } from '@/context/DesktopContext';
import { type IconConfig } from '@/lib/config';

function IconGlyph({ type, ph, badge, src }: { type: string; ph?: string; badge?: string; src?: string }) {
  const phHtml = src
    ? <img src={src} alt={ph} decoding="async" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> // eslint-disable-line @next/next/no-img-element
    : <div className="ph"><span>{ph}</span></div>;

  if (type === 'squircle-orange') return (
    <div className="squircle" style={{ background: 'linear-gradient(#ffb877,#e8732a)' }}>
      <span style={{ fontSize: 30 }}>✂</span>
      {badge && <span className="badge">{badge}</span>}
    </div>
  );
  if (type === 'doc-html') return (
    <div className="doc htm">
      <div className="mark" style={{ fontFamily: "'Courier New'", fontWeight: 800 }}>&lt;/&gt;</div>
      <div className="ribbon">HTML</div>
    </div>
  );
  if (type === 'photo-dark') return (
    <div className="photo" style={{ background: '#0d0d0d' }}>{phHtml}</div>
  );
  // folder-pnk / folder-blu / folder-org / folder-pur / folder-ylw — the colour
  // suffix is a class, so Tracy's folders and the built-in "fits" folder are
  // the same object with a different paint job.
  if (type.startsWith('folder-')) return (
    <div className={`folder ${type.slice(7)}`}>
      <div className="back" /><div className="tab" /><div className="front" />
    </div>
  );
  if (type === 'doc-note') return (
    <div className="doc note">
      <div className="lines"><i /><i /><i /><i /><i /></div>
      <div className="ribbon">TXT</div>
    </div>
  );
  if (type === 'link') return (
    <div className="alias">
      <div className="globe">◎</div>
      <span className="arrow">↗</span>
    </div>
  );
  if (type === 'photo') return (
    <div className="photo">{phHtml}</div>
  );
  return null;
}

/** Anything that opens something other than a plain window action passes
 *  `onOpen` to take over the double-click — Tracy's own items, and the built-in
 *  photo icons (whose Quick-Look list is built from live content in
 *  Desktop.tsx, since the photos are swappable now). */
// `key` is omitted: it addresses the icon's content keys and is used as React's
// list key by the caller, but the component itself has no use for it — and
// leaving it in the props type makes `<Icon key={k} {...icon} />` a collision.
export default function Icon({ label, meta, open, x, y, rx, type, ph, badge, src, onOpen }: Omit<IconConfig, 'key'> & { onOpen?: () => void }) {
  const { doAction } = useDesktop();
  const [selected, setSelected] = useState(false);
  const elmRef = useRef<HTMLDivElement>(null);

  const getContainer = () => document.getElementById('desktop-screen');

  const onPointerDown = useDraggable(elmRef, {
    getContainer,
    onClick: () => {
      document.querySelectorAll('.icon.sel').forEach(el => el.classList.remove('sel'));
      setSelected(true);
    },
    onDoubleClick: () => {
      if (onOpen) onOpen();
      else doAction(open);
    },
    minY: 45,
  });

  const style: React.CSSProperties = {
    position: 'absolute',
    top: y,
    ...(rx != null ? { right: rx } : { left: x }),
  };

  return (
    <div
      ref={elmRef}
      className={`icon ${selected ? 'sel' : ''}`}
      style={style}
      onPointerDown={onPointerDown}
    >
      <div className="glyph">
        <IconGlyph type={type} ph={ph} badge={badge} src={src} />
      </div>
      <div className="label">{label}</div>
      {meta && <div className="meta">{meta}</div>}
    </div>
  );
}
