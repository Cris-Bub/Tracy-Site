'use client';

import { useContent } from '@/context/ContentContext';
import { resolveSrc } from '@/lib/media';

interface BootProps {
  visible: boolean;
}

export default function Boot({ visible }: BootProps) {
  const { c } = useContent();
  const logoSrc = resolveSrc(c('boot.logo_img', '/assets/slice-hause-logo-boot.png'));

  return (
    <div id="boot" className={visible ? '' : 'gone'}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="blogo" src={logoSrc} alt="slice hause" decoding="async" fetchPriority="high" />
      <div className="bbar"><i /></div>
      <div className="bt">booting slice hause os…</div>
    </div>
  );
}
