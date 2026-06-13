'use client';

import { useRef, useState } from 'react';
import { useDraggable } from '@/hooks/useDraggable';
import { useDesktop } from '@/context/DesktopContext';
import type { IconConfig } from '@/lib/config';

function IconGlyph({ type, ph, badge }: { type: string; ph?: string; badge?: string }) {
  const phHtml = <div className="ph"><span>{ph}</span></div>;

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
  if (type === 'folder-pnk') return (
    <div className="folder pnk">
      <div className="back" /><div className="tab" /><div className="front" />
    </div>
  );
  if (type === 'photo') return (
    <div className="photo">{phHtml}</div>
  );
  return null;
}

export default function Icon({ label, meta, open, x, y, rx, type, ph, badge }: IconConfig) {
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
    onDoubleClick: () => doAction(open),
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
        <IconGlyph type={type} ph={ph} badge={badge} />
      </div>
      <div className="label">{label}</div>
      {meta && <div className="meta">{meta}</div>}
    </div>
  );
}
