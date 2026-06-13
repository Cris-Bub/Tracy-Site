interface BootProps {
  visible: boolean;
}

export default function Boot({ visible }: BootProps) {
  return (
    <div id="boot" className={visible ? '' : 'gone'}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="blogo" src="/assets/slice-hause-logo-cut.png" alt="slice hause" />
      <div className="bbar"><i /></div>
      <div className="bt">booting slice hause os…</div>
    </div>
  );
}
