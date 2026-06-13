'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { MSG_SEED, NICK_ADJ, NICK_CUT } from '@/lib/config';

const KEY = 'sh-board';
const NICK_KEY = 'sh-nick';
const MAX = 10;
const COLS = ['#e8732a', '#2f7ad6', '#e85a8f', '#8a5ad9', '#2e9b57', '#d8261f', '#0a8f8f'];

function colorOf(name: string) {
  const sum = [...name].reduce((a, c) => a + c.charCodeAt(0), 0);
  return COLS[sum % COLS.length];
}

function esc(s: string) {
  return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] ?? c));
}

function loadMsgs(): { k: string; x: string }[] {
  try {
    const m = JSON.parse(localStorage.getItem(KEY) || '');
    if (Array.isArray(m)) return m;
  } catch {}
  return MSG_SEED;
}

function saveMsgs(msgs: { k: string; x: string }[]) {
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
  const [msgs, setMsgs] = useState<{ k: string; x: string }[]>([]);
  const [input, setInput] = useState('');
  const [nick, setNick] = useState('');
  const msgsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setNick(getOrCreateNick());
    setMsgs(loadMsgs().slice(-MAX));
  }, []);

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
        <div>
          <div className="who">the board</div>
          <div className="mesub">u r chatting as {nick}</div>
        </div>
      </div>
      <div className="msgs" ref={msgsRef}>
        {msgs.length === 0
          ? <div className="msg sys">nothin yet… say sumthin</div>
          : msgs.map((m, i) => (
              <div key={i} className="msg">
                <b style={{ color: colorOf(m.k) }}>{m.k}:</b> {m.x}
              </div>
            ))}
      </div>
      <div className="inrow">
        <input
          id="bd-in"
          maxLength={120}
          placeholder="say sumthin nice…"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') send(); }}
        />
        <button className="aqua-btn mini" onClick={send}>send</button>
      </div>
      <div className="foot">last 10 msgs only · board cleans itself ✂</div>
    </>
  );
}
