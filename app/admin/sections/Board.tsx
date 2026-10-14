'use client';

import { useEffect, useState } from 'react';
import { useStore, type Message } from '../store';
import { SECTION_BY_ID } from '../schema';
import SectionForm from '../SectionForm';
import { ConfirmDialog } from '../ui';

// The board's two content keys are ordinary form fields, so this wraps
// SectionForm and slots the live moderation list in above them.

function timeAgo(ts?: number): string {
  if (!ts) return '';
  const mins = Math.floor((Date.now() / 1000 - ts) / 60);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function BoardSection() {
  const store = useStore();
  const section = SECTION_BY_ID.get('board')!;
  const [pending, setPending] = useState<Message | null>(null);

  // Someone could post while he's looking at the screen.
  useEffect(() => {
    const iv = window.setInterval(() => { void store.reloadBoard(); }, 20000);
    return () => clearInterval(iv);
  }, [store]);

  const doDelete = async () => {
    if (!pending) return;
    try {
      const response = await fetch(`/api/admin/board/${pending.id}`, { method: 'DELETE' });
      if (!response.ok || response.redirected) throw new Error('Delete failed');
      setPending(null);
      await store.reloadBoard();
      store.toast('Message taken down');
    } catch {
      store.toast('That didn’t save — check your connection or sign in again', 'bad');
    }
  };

  const list = (
    <section className="sh-admin-group">
      <div className="sh-admin-group-head">
        <h2>Messages from visitors</h2>
        <p>Everything people have posted on your board. Deleting takes it off the site right away.</p>
      </div>
      {store.messages.length === 0 ? (
        <div className="sh-admin-card sh-admin-empty-inline">
          Nobody’s posted yet. Once they do, their messages show up here for you to read or take down.
        </div>
      ) : (
        <ul className="sh-admin-msglist">
          {store.messages.map((m) => (
            <li key={m.id} className="sh-admin-msg">
              <div className="sh-admin-msg-body">
                <span className="sh-admin-msg-nick">{m.nick}</span>
                <span className="sh-admin-msg-time">{timeAgo(m.created_at)}</span>
                <p>{m.body}</p>
              </div>
              <button type="button" className="sh-admin-btn sh-admin-btn-danger sh-admin-btn-sm" onClick={() => setPending(m)}>Delete</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  return (
    <>
      <SectionForm section={section} before={<><p className="sh-admin-instant">Deleting a message happens right away. The two boxes below need saving.</p>{list}</>} />
      {pending && (
        <ConfirmDialog
          title="Take this message down?"
          body={<>The message from <b>{pending.nick}</b> will stop showing on your board.</>}
          confirmLabel="Delete it"
          onConfirm={() => void doDelete()}
          onCancel={() => setPending(null)}
        />
      )}
    </>
  );
}
