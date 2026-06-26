'use client';

import { useDesktop } from '@/context/DesktopContext';
import { DOCK_ITEMS } from '@/lib/config';

export default function Dock() {
  const { state, openWindow, focusWindow, doAction } = useDesktop();

  return (
    <div id="dock">
      {DOCK_ITEMS.map((item, i) => {
        if (item.sep) return <div key={i} className="dock-sep" />;
        if (!item.win) return null;

        const winState = state.windows[item.win];
        const isOpen = winState?.isOpen ?? false;

        const handleClick = () => {
          if (!winState) return;
          if (!isOpen) {
            item.act ? doAction(item.act) : openWindow(item.win!);
          } else {
            focusWindow(item.win!);
          }
        };

        // The browser gets a CSS globe glyph instead of a flat symbol.
        const glyph = item.win === 'browser' ? <span className="gicon" aria-hidden /> : item.sym;

        return (
          <div
            key={item.win}
            className={`dock-item ${isOpen ? 'open' : ''}`}
            data-win={item.win}
            onClick={handleClick}
          >
            <div className="di" style={{ background: item.bg }}>{glyph}</div>
            <div className="refl" style={{ background: item.bg }}>{glyph}</div>
            <div className="tip">{item.label}</div>
            <div className="run" />
          </div>
        );
      })}
    </div>
  );
}
