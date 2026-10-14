'use client';

import { useState } from 'react';
import { resolveSrc } from '@/lib/media';
import { useStore, type Fit, type Song } from '../store';
import { SECTION_BY_ID } from '../schema';
import { ConfirmDialog, PageHead, fmtTime, useFilePick } from '../ui';

// ---------------------------------------------------------------
// The two list-shaped screens: Slice FM (songs) and fits (photos).
//
// These are the stated exception to the panel's save-on-purpose rule —
// adding, deleting and reordering apply immediately, because a list
// operation has no meaningful "draft" state. Renames autosave, but
// debounced through the store so a rename is one request, not one per
// keystroke (which is what the old panel did).
// ---------------------------------------------------------------

const AUDIO_TYPES = ['audio/mpeg', 'audio/mp4', 'audio/x-m4a', 'audio/aac', 'audio/wav', 'audio/ogg'];
const AUDIO_MAX = 12 * 1024 * 1024;
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const PHOTO_MAX = 4 * 1024 * 1024;
const SONG_CAP = 24;
const PHOTO_CAP = 60;

function probeDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const a = new Audio();
    const done = (d: number) => { URL.revokeObjectURL(url); resolve(d); };
    a.preload = 'metadata';
    a.onloadedmetadata = () => done(Number.isFinite(a.duration) ? a.duration : 0);
    a.onerror = () => done(0);
    a.src = url;
  });
}

/** "Artist - Title.mp3" is how most downloads are named, so split on it. */
function splitName(filename: string): { title: string; artist: string } {
  const base = filename.replace(/\.[^.]+$/, '');
  const m = base.split(/\s+-\s+/);
  if (m.length >= 2) return { artist: m[0].trim(), title: m.slice(1).join(' - ').trim() };
  return { title: base, artist: 'tracy' };
}

// =================================================================
// Slice FM
// =================================================================

export function MusicSection() {
  const store = useStore();
  const section = SECTION_BY_ID.get('music')!;
  const [pending, setPending] = useState<Song | null>(null);
  const full = store.songs.length >= SONG_CAP;

  const pick = useFilePick({
    kind: 'audio',
    accept: AUDIO_TYPES,
    maxBytes: AUDIO_MAX,
    multiple: true,
    onPicked: async (up, file) => {
      const duration_s = Math.round(await probeDuration(file));
      const { title, artist } = splitName(file.name);
      const res = await fetch('/api/admin/songs', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ title, artist, r2_key: up.key, duration_s }),
      });
      if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error || 'Couldn’t add that song');
      await store.reloadSongs();
      store.toast(`Added “${title}” ♫`);
    },
  });

  const rename = (id: number, patch: Partial<Song>) => {
    store.patchSong(id, patch);
    store.queueSave(
      () => fetch(`/api/admin/songs/${id}`, {
        method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(patch),
      }),
      `song:${id}`,
    );
  };

  const move = async (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= store.songs.length) return;
    const arr = [...store.songs];
    [arr[i], arr[j]] = [arr[j], arr[i]];
    store.setSongs(arr);
    await fetch('/api/admin/songs/reorder', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ids: arr.map((x) => x.id) }),
    });
  };

  const doDelete = async () => {
    if (!pending) return;
    await fetch(`/api/admin/songs/${pending.id}`, { method: 'DELETE' });
    setPending(null);
    await store.reloadSongs();
    store.toast('Song removed');
  };

  return (
    <>
      <PageHead icon={section.icon} title={section.title} blurb={section.blurb} />
      <p className="sh-admin-instant">Changes on this screen happen right away — there’s nothing to save.</p>

      {store.songs.length === 0 ? (
        <div className="sh-admin-empty-hero">
          <span className="sh-admin-empty-glyph" aria-hidden>♫</span>
          <h2>Your player is empty</h2>
          <p>
            Slice FM shows up on your desktop but has no songs in it yet, so it stays quiet.
            Add a few and they’ll play right on your site.
          </p>
          <p className="sh-admin-empty-note">
            You need the actual music file (an MP3 or M4A) saved on your phone or computer —
            a Spotify or Apple Music link won’t work here, since those apps don’t let songs
            play outside them. Files you already own, beats you’ve been sent, or anything
            royalty-free all work.
          </p>
          <UploadButton pick={pick} label="Add your first song" busyLabel="Uploading…" />
        </div>
      ) : (
        <>
          <div className="sh-admin-listhead">
            <h2>{store.songs.length} song{store.songs.length === 1 ? '' : 's'}</h2>
            <span className="sh-admin-hint">{SONG_CAP - store.songs.length} slot{SONG_CAP - store.songs.length === 1 ? '' : 's'} left</span>
          </div>
          <ul className="sh-admin-list">
            {store.songs.map((s, i) => (
              <li key={s.id} className="sh-admin-row">
                <div className="sh-admin-reorder">
                  <button type="button" className="sh-admin-icon-btn" disabled={i === 0} onClick={() => void move(i, -1)} aria-label="Move up">▲</button>
                  <span className="sh-admin-rownum">{i + 1}</span>
                  <button type="button" className="sh-admin-icon-btn" disabled={i === store.songs.length - 1} onClick={() => void move(i, 1)} aria-label="Move down">▼</button>
                </div>
                <div className="sh-admin-row-main">
                  <input
                    className="sh-admin-input sh-admin-input-sm"
                    value={s.title}
                    onChange={(e) => rename(s.id, { title: e.target.value })}
                    placeholder="Song name"
                    aria-label="Song name"
                  />
                  <input
                    className="sh-admin-input sh-admin-input-sm sh-admin-input-dim"
                    value={s.artist}
                    onChange={(e) => rename(s.id, { artist: e.target.value })}
                    placeholder="Artist"
                    aria-label="Artist"
                  />
                  <audio controls preload="none" src={resolveSrc(s.r2_key)} className="sh-admin-audio" />
                </div>
                <div className="sh-admin-row-side">
                  <span className="sh-admin-dur">{s.duration_s ? fmtTime(s.duration_s) : (s.duration || '--:--')}</span>
                  <button type="button" className="sh-admin-btn sh-admin-btn-danger sh-admin-btn-sm" onClick={() => setPending(s)}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
          {!full && <UploadButton pick={pick} label="+ Add another song" busyLabel="Uploading…" />}
          {full && <p className="sh-admin-hint">You’ve hit the {SONG_CAP}-song limit. Delete one to add another.</p>}
        </>
      )}

      <p className="sh-admin-foot-note">
        MP3, M4A, WAV or OGG — up to 12 MB each ({SONG_CAP} songs max). Only add music you own
        or that’s royalty-free; it plays publicly on your site.
      </p>

      {pending && (
        <ConfirmDialog
          title="Delete this song?"
          body={<>“<b>{pending.title}</b>” will be removed from Slice FM and the file deleted. This can’t be undone.</>}
          confirmLabel="Delete song"
          onConfirm={() => void doDelete()}
          onCancel={() => setPending(null)}
        />
      )}
      <div className="sh-admin-bottompad" />
    </>
  );
}

// =================================================================
// fits
// =================================================================

export function PhotosSection() {
  const store = useStore();
  const section = SECTION_BY_ID.get('photos')!;
  const [pending, setPending] = useState<Fit | null>(null);
  const [replacing, setReplacing] = useState<number | null>(null);
  const full = store.fits.length >= PHOTO_CAP;

  const addPick = useFilePick({
    kind: 'photo',
    accept: PHOTO_TYPES,
    maxBytes: PHOTO_MAX,
    resize: true,
    multiple: true,
    onPicked: async (up, file) => {
      const name = file.name.replace(/\.[^.]+$/, '').slice(0, 40) || 'new_fit';
      const res = await fetch('/api/admin/fits', {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, r2_key: up.key }),
      });
      if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error || 'Couldn’t add that photo');
      await store.reloadFits();
      store.toast('Photo added ❖');
    },
  });

  const replacePick = useFilePick({
    kind: 'photo',
    accept: PHOTO_TYPES,
    maxBytes: PHOTO_MAX,
    resize: true,
    onPicked: async (up) => {
      if (replacing == null) return;
      await fetch(`/api/admin/fits/${replacing}`, {
        method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ r2_key: up.key }),
      });
      setReplacing(null);
      await store.reloadFits();
      store.toast('Photo swapped');
    },
  });

  const rename = (id: number, name: string) => {
    store.patchFit(id, { name });
    store.queueSave(
      () => fetch(`/api/admin/fits/${id}`, {
        method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name }),
      }),
      `fit:${id}`,
    );
  };

  const move = async (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= store.fits.length) return;
    const arr = [...store.fits];
    [arr[i], arr[j]] = [arr[j], arr[i]];
    store.setFits(arr);
    await fetch('/api/admin/fits/reorder', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ids: arr.map((x) => x.id) }),
    });
  };

  const doDelete = async () => {
    if (!pending) return;
    await fetch(`/api/admin/fits/${pending.id}`, { method: 'DELETE' });
    setPending(null);
    await store.reloadFits();
    store.toast('Photo removed');
  };

  return (
    <>
      <PageHead icon={section.icon} title={section.title} blurb={section.blurb} />
      <p className="sh-admin-instant">Changes on this screen happen right away — there’s nothing to save.</p>

      {replacePick.input}

      <div className="sh-admin-listhead">
        <h2>{store.fits.length} photo{store.fits.length === 1 ? '' : 's'}</h2>
        <span className="sh-admin-hint">The first one shows first in your gallery</span>
      </div>

      {store.fits.length === 0 ? (
        <div className="sh-admin-empty-hero">
          <span className="sh-admin-empty-glyph" aria-hidden>❖</span>
          <h2>No photos yet</h2>
          <p>Add cuts, fits, shop shots — anything you want in the gallery.</p>
          <UploadButton pick={addPick} label="Add your first photo" busyLabel="Uploading…" />
        </div>
      ) : (
        <div className="sh-admin-photogrid">
          {store.fits.map((f, i) => (
            <div key={f.id} className="sh-admin-photocell">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={resolveSrc(f.r2_key)} alt={f.name} className="sh-admin-photoimg" loading="lazy" />
              <input
                className="sh-admin-input sh-admin-input-sm"
                value={f.name}
                onChange={(e) => rename(f.id, e.target.value)}
                aria-label="Photo name"
              />
              <div className="sh-admin-photobtns">
                <button type="button" className="sh-admin-icon-btn" disabled={i === 0} onClick={() => void move(i, -1)} aria-label="Move earlier">▲</button>
                <button type="button" className="sh-admin-icon-btn" disabled={i === store.fits.length - 1} onClick={() => void move(i, 1)} aria-label="Move later">▼</button>
                <button
                  type="button"
                  className="sh-admin-icon-btn"
                  onClick={() => { setReplacing(f.id); replacePick.open(); }}
                  aria-label="Replace photo"
                  title="Replace this photo"
                >⟳</button>
                <button type="button" className="sh-admin-btn sh-admin-btn-danger sh-admin-btn-sm" onClick={() => setPending(f)}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {replacePick.error && <p className="sh-admin-fielderr">{replacePick.error}</p>}
      {store.fits.length > 0 && !full && <UploadButton pick={addPick} label="+ Add photo" busyLabel="Uploading…" />}
      {full && <p className="sh-admin-hint">You’ve hit the {PHOTO_CAP}-photo limit. Delete one to add another.</p>}

      <p className="sh-admin-foot-note">
        Photos from your phone are fine — they get shrunk automatically before upload. Up to {PHOTO_CAP} photos.
      </p>

      {pending && (
        <ConfirmDialog
          title="Delete this photo?"
          body={<>“<b>{pending.name}</b>” will be removed from your gallery for good.</>}
          confirmLabel="Delete photo"
          onConfirm={() => void doDelete()}
          onCancel={() => setPending(null)}
        />
      )}
      <div className="sh-admin-bottompad" />
    </>
  );
}

// ---- shared upload button ----------------------------------------

function UploadButton({
  pick, label, busyLabel,
}: { pick: ReturnType<typeof useFilePick>; label: string; busyLabel: string }) {
  return (
    <div className="sh-admin-uploadwrap">
      <button
        type="button"
        className={`sh-admin-uploadbtn${pick.drag ? ' drag' : ''}`}
        onClick={pick.open}
        disabled={pick.busy}
        {...pick.dragProps}
      >
        {pick.input}
        {pick.busy ? busyLabel : label}
      </button>
      <span className="sh-admin-hint sh-admin-uploadhint">or drag a file here</span>
      {pick.error && <p className="sh-admin-fielderr">{pick.error}</p>}
    </div>
  );
}
