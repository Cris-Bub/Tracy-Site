'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { MSG_SEED, NICK_ADJ, NICK_CUT } from '@/lib/config';
import { useDesktop } from '@/context/DesktopContext';

type Msg = { k: string; x: string };

const KEY = 'sh-board';
const NICK_KEY = 'sh-nick';
const MAX = 10;
const COLS = ['#e8732a', '#2f7ad6', '#e85a8f', '#8a5ad9', '#2e9b57', '#d8261f', '#0a8f8f'];

function colorOf(name: string) {
  const sum = [...name].reduce((a, c) => a + c.charCodeAt(0), 0);
  return COLS[sum % COLS.length];
}

function loadMsgs(): Msg[] {
  try {
    const m = JSON.parse(localStorage.getItem(KEY) || '');
    if (Array.isArray(m)) return m;
  } catch {}
  return MSG_SEED;
}

function saveMsgs(msgs: Msg[]) {
  localStorage.setItem(KEY, JSON.stringify(msgs.slice(-MAX)));
}

function getOrCreateNick() {
  let nick = localStorage.getItem(NICK_KEY);
  if (!nick) {
    nick = `${NICK_ADJ[Math.floor(Math.random() * NICK_ADJ.length)]}_${NICK_CUT[Math.floor(Math.random() * NICK_CUT.length)]}_${10 + Math.floor(Math.random() * 89)}`;
    localStorage.setItem(NICK_KEY, nick);
  }
  return nick;
}

export default function MessageBoard() {
  const { state } = useDesktop();
  const isOpen = state.windows.board?.isOpen ?? false;
  // Client-only app → read localStorage synchronously via lazy initializers
  // (no flash of an empty board, and no setState-in-effect on mount).
  const [msgs, setMsgs] = useState<Msg[]>(() => loadMsgs().slice(-MAX));
  const [input, setInput] = useState('');
  const [nick] = useState(getOrCreateNick);
  const [online, setOnline] = useState(() => 4 + Math.floor(Math.random() * 9));
  const msgsRef = useRef<HTMLDivElement>(null);

  // keep the "online" count breathing so the room feels alive — but only
  // while the board window is actually open (no idle timer when it's closed).
  useEffect(() => {
    if (!isOpen) return;
    const id = setInterval(() => {
      setOnline(n => Math.min(15, Math.max(3, n + (Math.random() < 0.5 ? -1 : 1))));
    }, 5200);
    return () => clearInterval(id);
  }, [isOpen]);

  useEffect(() => {
    if (msgsRef.current) msgsRef.current.scrollTop = msgsRef.current.scrollHeight;
  }, [msgs]);

  const send = useCallback(() => {
    const txt = input.trim();
    if (!txt) return;
    const updated = [...loadMsgs(), { k: nick, x: txt }];
    saveMsgs(updated);
    setMsgs(updated.slice(-MAX));
    setInput('');
  }, [input, nick]);

  return (
    <>
      <div className="bhead">
        <div className="av">✉</div>
        <div className="bhead-main">
          <div className="who">slice shoutbox <span className="live">LIVE</span></div>
          <div className="mesub">posting as <b>{nick || '…'}</b></div>
        </div>
        <div className="online" title="freshlings online rn">
          {online}<small>ONLINE</small>
        </div>
      </div>

      <div className="bmq">
        <span>★ keep it crispy ★ no haters ★ no no-shows ★ tracy iz watching 👁 ★ hype only ★ sign the book ✂ &nbsp;&nbsp;&nbsp;</span>
      </div>

      <div className="bpin">
        <b>📌 tracy</b><span className="pintag">MOD</span>
        <div className="px">welcome 2 the board — hype only in here. no haters, no no-shows. now say sumthin ✂</div>
      </div>

      <div className="msgs" ref={msgsRef}>
        {msgs.length === 0
          ? <div className="msg sys">board&apos;s empty… break the ice ✦</div>
          : msgs.map((m, i) => {
              const c = colorOf(m.k);
              return (
                <div key={i} className="msg" style={{ borderLeftColor: c }}>
                  <b style={{ color: c }}>{m.k}</b> {m.x}
                </div>
              );
            })}
      </div>

      <div className="inrow">
        <input
          id="bd-in"
          maxLength={120}
          placeholder="drop sum hype…"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') send(); }}
        />
        <button className="aqua-btn mini" onClick={send}>send</button>
      </div>

      <div className="foot">SliceBoard™ v2.0 · last 10 msgs only · be nice or get faded ✂</div>
    </>
  );
}
