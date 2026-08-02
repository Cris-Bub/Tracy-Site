'use client';

import { useContent } from '@/context/ContentContext';

const FALLBACK =
  '★ welcome 2 slice hause ★ &nbsp; now booking <b>fall fades</b> ★ &nbsp; turn ur sound on ♫ ★ &nbsp; walk a guy in, walk that guy out ✂ ★ &nbsp; tracy iz <b>IN</b> ★ &nbsp; drop a msg on the board ✉ ★ &nbsp; best viewed in living color ★ &nbsp;';

export default function Ticker() {
  const { c } = useContent();
  return (
    <div id="ticker">
      <div className="run" dangerouslySetInnerHTML={{ __html: c('ticker.text', FALLBACK) }} />
    </div>
  );
}
