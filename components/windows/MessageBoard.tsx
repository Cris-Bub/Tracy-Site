'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { NICK_ADJ, NICK_CUT } from '@/lib/config';
import { useDesktop } from '@/context/DesktopContext';
import { useContent } from '@/context/ContentContext';

type Msg = { id: number; nick: string; body: string; is_pinned?: number; is_mod?: number; created_at?: number };

const NICK_KEY = 'sh-nick';
const COLS = ['#e8732a', '#2f7ad6', '#e85a8f', '#8a5ad9', '#2e9b57', '#d8261f', '#0a8f8f'];

function colorOf(name: string) {
  const sum = [...name].reduce((a, c) => a + c.charCodeAt(0), 0);
  return COLS[sum % COLS.length];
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
  const { c } = useContent();
  const isOpen = state.windows.board?.isOpen ?? false;
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [nick] = useState(getOrCreateNick);
  const [online, setOnline] = useState(() => 4 + Math.floor(Math.random() * 9));
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState('');
  const [loaded, setLoaded] = useState(false);
  const msgsRef = useRef<HTMLDivElement>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/board');
      const data = (await res.json()) as { messages?: Msg[] };
      setMsgs(data.messages ?? []);
    } catch {
      /* offline — keep whatever we have */
    } finally {
      setLoaded(true);
    }
  }, []);

  // Load once on mount; then poll while the board is open so it feels live.
  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => {
    if (!isOpen) return;
    refresh();
    const id = setInterval(refresh, 8000);
    return () => clearInterval(id);
  }, [isOpen, refresh]);

  // keep the "online" count breathing while the board window is open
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

  const send = useCallback(async () => {
    const txt = input.trim();
    if (!txt || sending) return;
    setSending(true);
    setErr('');
    try {
      const res = await fetch('/api/board', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ nick, body: txt }),
      });
      const data = (await res.json()) as { messages?: Msg[]; error?: string };
      if (!res.ok) {
        setErr(data.error || 'couldn’t send — try again');
      } else {
        setMsgs(data.messages ?? []);
        setInput('');
      }
    } catch {
      setErr('offline — try again ✂');
    } finally {
      setSending(false);
    }
  }, [input, nick, sending]);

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
        <span>{c('board.rules', '★ keep it crispy ★ no haters ★ no no-shows ★ tracy iz watching 👁 ★ hype only ★ sign the book ✂')} &nbsp;&nbsp;&nbsp;</span>
      </div>

      <div className="bpin">
        <b>📌 tracy</b><span className="pintag">MOD</span>
        <div className="px">{c('board.pinned', 'welcome 2 the board — hype only in here. no haters, no no-shows. now say sumthin ✂')}</div>
      </div>

      <div className="msgs" ref={msgsRef}>
        {loaded && msgs.length === 0
          ? <div className="msg sys">board&apos;s empty… break the ice ✦</div>
          : msgs.map((m) => {
              const c = colorOf(m.nick);
              return (
                <div key={m.id} className="msg" style={{ borderLeftColor: c }}>
                  <b style={{ color: c }}>{m.nick}</b> {m.body}
                </div>
              );
            })}
      </div>

      <div className="inrow">
        <input
          id="bd-in"
          maxLength={280}
          placeholder="drop sum hype…"
          value={input}
          onChange={e => { setInput(e.target.value); if (err) setErr(''); }}
          onKeyDown={e => { if (e.key === 'Enter') send(); }}
        />
        <button className="aqua-btn mini" onClick={send} disabled={sending}>send</button>
      </div>

      <div className="foot" style={err ? { color: '#d8261f' } : undefined}>
        {err || 'SliceBoard™ v2.0 · last 50 msgs · be nice or get faded ✂'}
      </div>
    </>
  );
}
