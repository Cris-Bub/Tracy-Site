'use client';

import React, { useEffect, useState } from 'react';
import { AdminProvider } from './store';
import Panel from './Panel';

// Thin entry: session check, then either the sign-in card or the panel.
// Everything else lives in ./Panel, ./sections and ./schema.

export default function AdminPage() {
  const [authed, setAuthed] = useState<boolean | null>(null);

  useEffect(() => {
    fetch('/api/admin/me')
      .then((r) => r.json() as Promise<{ authed?: boolean }>)
      .then((d) => setAuthed(!!d.authed))
      .catch(() => setAuthed(false));
  }, []);

  return (
    <div className="ad-root">
      {authed === null ? (
        <div className="ad-loading"><span className="ad-loading-mark" aria-hidden>✂</span></div>
      ) : authed ? (
        <AdminProvider>
          <Panel onLogout={() => setAuthed(false)} />
        </AdminProvider>
      ) : (
        <Login onAuthed={() => setAuthed(true)} />
      )}
    </div>
  );
}

function Login({ onAuthed }: { onAuthed: () => void }) {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ password: pw }),
      });
      if (res.ok) { onAuthed(); return; }
      // Surface the server's own reason (e.g. the rate-limit message) rather
      // than always claiming the password was wrong.
      let msg = 'That password didn’t work';
      try {
        const d = (await res.json()) as { error?: string };
        if (d?.error) msg = d.error;
      } catch { /* keep the default */ }
      setErr(msg);
    } catch {
      setErr('Something went wrong — check your connection and try again');
    } finally {
      setBusy(false);
    }
  };

  return (
    // Dressed as an OS window so the very first screen already looks like the
    // site it edits, not like a generic admin login.
    <form className="ad-login" onSubmit={submit}>
      <div className="ad-login-bar">
        <span className="ad-login-lights" aria-hidden><i /><i /><i /></span>
        <span>Authenticate</span>
      </div>
      <div className="ad-login-inner">
        <div className="ad-login-mark" aria-hidden>✂</div>
        <h1>Slice Haus</h1>
        <p>Sign in to edit your site</p>
        <input
          type="password"
          autoFocus
          autoComplete="current-password"
          placeholder="Password"
          value={pw}
          onChange={(e) => setPw(e.target.value)}
          aria-label="Password"
        />
        {err && <div className="ad-login-err">{err}</div>}
        <button type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </div>
    </form>
  );
}
