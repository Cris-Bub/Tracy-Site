'use client';

import { useDesktop } from '@/context/DesktopContext';
import { useContent } from '@/context/ContentContext';
import { useClock } from '@/hooks/useClock';

export default function MenuBar() {
  const { toggleCRT } = useDesktop();
  const { c } = useContent();
  const time = useClock();

  return (
    <div id="menubar">
      <div className="apple" title="slice" />
      <span className="mname">{c('menubar.brand', 'slice hause')}</span>
      <span className="mi hide-sm">File</span>
      <span className="mi hide-sm">Edit</span>
      <span className="mi hide-sm">Cuts</span>
      <span className="mi" onClick={toggleCRT} style={{ cursor: 'pointer' }} title="toggle CRT screen">Vibes</span>
      <span className="mi hide-sm">Window</span>
      <span className="mi hide-sm">Help</span>
      <div className="right">
        <span className="glassy spot">⌕</span>
        <span className="wifi glassy"><i /><i /><i /></span>
        <span className="batt glassy"><i /></span>
        <span className="clock">{time}</span>
      </div>
    </div>
  );
}
