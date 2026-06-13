'use client';

import { useDesktop } from '@/context/DesktopContext';
import { useClock } from '@/hooks/useClock';

export default function MenuBar() {
  const { toggleCRT } = useDesktop();
  const time = useClock();

  return (
    <div id="menubar">
      <div className="apple" title="slice" />
      <span className="mname">slice hause</span>
      <span className="mi">File</span>
      <span className="mi">Edit</span>
      <span className="mi">Cuts</span>
      <span className="mi" onClick={toggleCRT} style={{ cursor: 'pointer' }} title="toggle CRT screen">Vibes</span>
      <span className="mi">Window</span>
      <span className="mi">Help</span>
      <div className="right">
        <span className="glassy spot">⌕</span>
        <span className="wifi glassy"><i /><i /><i /></span>
        <span className="batt glassy"><i /></span>
        <span className="clock">{time}</span>
      </div>
    </div>
  );
}
