'use client';

import { useCallback, useEffect, useId, useRef, useState, type DragEvent, type ReactNode } from 'react';
import { resizeImage } from '@/lib/resizeImage';

// ---------------------------------------------------------------
// Shared admin primitives.
//
// The load-bearing one is useFilePick: it owns the hidden <input>,
// drag & drop, client-side type/size checks with human-readable
// failures, the optional downscale, and the upload itself — so every
// upload surface in the panel goes through one validated pipeline and
// fails the same understandable way.
// ---------------------------------------------------------------

export function fmtBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export function fmtTime(s: number): string {
  if (!Number.isFinite(s) || s <= 0) return '--:--';
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
}

export async function uploadFile(kind: 'photo' | 'audio', blob: Blob): Promise<{ key: string; src: string; size: number }> {
  const res = await fetch(`/api/admin/upload/${kind}`, {
    method: 'POST',
    headers: { 'content-type': blob.type || (kind === 'audio' ? 'audio/mpeg' : 'image/jpeg') },
    body: blob,
  });
  const data = (await res.json().catch(() => ({}))) as { key?: string; src?: string; size?: number; error?: string };
  if (!res.ok || !data.key) throw new Error(data.error || 'Upload failed — try again');
  return { key: data.key, src: data.src ?? '', size: data.size ?? 0 };
}

// ---- file picking ------------------------------------------------

const FRIENDLY_TYPE: Record<string, string> = {
  'image/jpeg': 'JPG', 'image/png': 'PNG', 'image/webp': 'WEBP', 'image/gif': 'GIF',
  'audio/mpeg': 'MP3', 'audio/mp4': 'M4A', 'audio/x-m4a': 'M4A', 'audio/aac': 'AAC',
  'audio/wav': 'WAV', 'audio/ogg': 'OGG',
};

export function friendlyTypes(accept: string[]): string {
  return [...new Set(accept.map((t) => FRIENDLY_TYPE[t] ?? t.split('/')[1]?.toUpperCase() ?? t))].join(', ');
}

export interface FilePickOpts {
  kind: 'photo' | 'audio';
  accept: string[];
  maxBytes: number;
  /** Photos get downscaled client-side before the size check, so a 12MP phone shot still fits. */
  resize?: boolean;
  /** Accept and upload every file picked/dropped, one request each, instead of just the first. */
  multiple?: boolean;
  onPicked: (up: { key: string; src: string; size: number }, file: File) => void | Promise<void>;
}

export function useFilePick({ kind, accept, maxBytes, resize, multiple, onPicked }: FilePickOpts) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const errTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => clearTimeout(errTimer.current), []);

  const fail = useCallback((msg: string) => {
    setError(msg);
    clearTimeout(errTimer.current);
    errTimer.current = window.setTimeout(() => setError(null), 6000);
  }, []);

  const handle = useCallback(
    async (fileList: FileList | null) => {
      const all = fileList ? Array.from(fileList) : [];
      const files = multiple ? all : all.slice(0, 1);
      if (!files.length) return;

      setError(null);
      setBusy(true);
      try {
        // Uploaded one at a time (not in parallel) so a batch drop doesn't
        // slam the Worker with N simultaneous buffered uploads.
        for (const file of files) {
          // An empty file.type happens on some Android pickers — fall back to
          // the extension rather than rejecting a file that's actually fine.
          const type = file.type || guessType(file.name);
          if (!accept.includes(type)) {
            fail(`“${file.name}” isn’t a file type this takes. Needs to be ${friendlyTypes(accept)}.`);
            continue;
          }
          try {
            let blob: Blob = file;
            if (resize) blob = await resizeImage(file);
            if (blob.size > maxBytes) {
              fail(`“${file.name}” is ${fmtBytes(blob.size)} — the limit is ${fmtBytes(maxBytes)}. Try a shorter or smaller one.`);
              continue;
            }
            const up = await uploadFile(kind, blob);
            await onPicked(up, file);
          } catch (e) {
            fail(e instanceof Error ? e.message : `“${file.name}” failed to upload`);
          }
        }
      } finally {
        setBusy(false);
      }
    },
    [accept, maxBytes, resize, multiple, kind, onPicked, fail],
  );

  const open = useCallback(() => inputRef.current?.click(), []);

  const dragProps = {
    onDragOver: (e: DragEvent) => { e.preventDefault(); setDrag(true); },
    onDragLeave: () => setDrag(false),
    onDrop: (e: DragEvent) => { e.preventDefault(); setDrag(false); void handle(e.dataTransfer.files); },
  };

  const input = (
    <input
      ref={inputRef}
      type="file"
      accept={accept.join(',')}
      multiple={multiple}
      style={{ display: 'none' }}
      onChange={(e) => { void handle(e.target.files); e.target.value = ''; }}
    />
  );

  return { busy, drag, error, open, dragProps, input };
}

function guessType(name: string): string {
  const ext = name.toLowerCase().split('.').pop() ?? '';
  const map: Record<string, string> = {
    jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif',
    mp3: 'audio/mpeg', m4a: 'audio/x-m4a', aac: 'audio/aac', wav: 'audio/wav', ogg: 'audio/ogg',
  };
  return map[ext] ?? '';
}

// ---- layout ------------------------------------------------------

export function PageHead({ icon, title, blurb }: { icon: string; title: string; blurb: string }) {
  return (
    <header className="sh-admin-pagehead">
      <h1><span className="sh-admin-pagehead-icon" aria-hidden>{icon}</span>{title}</h1>
      <p>{blurb}</p>
    </header>
  );
}

export function Group({ title, blurb, children }: { title: string; blurb?: string; children: ReactNode }) {
  return (
    <section className="sh-admin-group">
      <div className="sh-admin-group-head">
        <h2>{title}</h2>
        {blurb && <p>{blurb}</p>}
      </div>
      <div className="sh-admin-card">{children}</div>
    </section>
  );
}

export function FieldShell({
  label, help, error, warn, children, htmlFor,
}: { label: string; help?: string; error?: string | null; warn?: string | null; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="sh-admin-field">
      <label className="sh-admin-label" htmlFor={htmlFor}>{label}</label>
      {help && <p className="sh-admin-help">{help}</p>}
      {children}
      {warn && <p className="sh-admin-warn">{warn}</p>}
      {error && <p className="sh-admin-fielderr">{error}</p>}
    </div>
  );
}

// ---- dialogs, toasts, save bar -----------------------------------

export function ConfirmDialog({
  title, body, confirmLabel, busy, onConfirm, onCancel,
}: {
  title: string; body: ReactNode; confirmLabel: string; busy?: boolean;
  onConfirm: () => void; onCancel: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel(); };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [onCancel]);

  return (
    <div className="sh-admin-scrim" onClick={onCancel}>
      <div className="sh-admin-dlg" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <h3>{title}</h3>
        <div className="sh-admin-dlg-body">{body}</div>
        <div className="sh-admin-dlg-btns">
          <button type="button" className="sh-admin-btn sh-admin-btn-quiet" onClick={onCancel}>Cancel</button>
          <button type="button" className="sh-admin-btn sh-admin-btn-danger" disabled={busy} onClick={onConfirm}>
            {busy ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function SaveBar({
  dirty, saving, count, onSave, onDiscard,
}: { dirty: boolean; saving: boolean; count: number; onSave: () => void; onDiscard: () => void }) {
  // Warn before a tab close would throw away unsaved edits.
  useEffect(() => {
    if (!dirty) return;
    const onLeave = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    addEventListener('beforeunload', onLeave);
    return () => removeEventListener('beforeunload', onLeave);
  }, [dirty]);

  return (
    <div className={`sh-admin-savebar${dirty ? ' show' : ''}`} aria-hidden={!dirty}>
      <span className="sh-admin-savebar-msg">
        <span className="sh-admin-dot" />
        {count} unsaved change{count === 1 ? '' : 's'}
      </span>
      <div className="sh-admin-savebar-btns">
        <button type="button" className="sh-admin-btn sh-admin-btn-quiet" onClick={onDiscard} disabled={saving}>Undo</button>
        <button type="button" className="sh-admin-btn sh-admin-btn-solid" onClick={onSave} disabled={saving}>
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </div>
  );
}

// ---- rich text ---------------------------------------------------

/** Wrap the selection in a tag (or insert the tag at the cursor when nothing is selected). */
function wrapSelection(el: HTMLTextAreaElement, before: string, after: string): { value: string; caret: number } {
  const { selectionStart: s, selectionEnd: e, value } = el;
  const picked = value.slice(s, e);
  const next = value.slice(0, s) + before + picked + after + value.slice(e);
  return { value: next, caret: s + before.length + picked.length + (picked ? after.length : 0) };
}

export function RichText({
  id, value, onChange, placeholder,
}: { id?: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [showSource, setShowSource] = useState(false);

  const apply = (before: string, after: string) => {
    const el = ref.current;
    if (!el) return;
    const { value: next, caret } = wrapSelection(el, before, after);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(caret, caret);
    });
  };

  return (
    <div className="sh-admin-rich">
      <div className="sh-admin-rich-bar">
        <button type="button" onClick={() => apply('<b>', '</b>')} title="Bold"><b>B</b></button>
        <button type="button" onClick={() => apply('<i>', '</i>')} title="Italic"><i>I</i></button>
        <button type="button" onClick={() => apply('<br/>', '')} title="New line">↵ line</button>
        <button type="button" onClick={() => apply('<span class="rainbow">', '</span>')} title="Rainbow text">🌈</button>
        <span className="sh-admin-rich-spacer" />
        <button
          type="button"
          className={showSource ? 'on' : ''}
          onClick={() => setShowSource((v) => !v)}
          title="Show the underlying code"
        >
          {showSource ? 'hide code' : 'code'}
        </button>
      </div>
      <textarea
        id={id}
        ref={ref}
        className="sh-admin-input sh-admin-textarea"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        spellCheck
      />
      <div className="sh-admin-rich-prev">
        <span className="sh-admin-rich-prev-tag">how it looks</span>
        {/* Admin-authored copy, same trust boundary as the live site: the Y2K
            formatting IS the content, so it renders as written. */}
        <div className="sh-admin-rich-prev-body" dangerouslySetInnerHTML={{ __html: value || '<span style="opacity:.4">nothing here yet</span>' }} />
      </div>
      {showSource && (
        <p className="sh-admin-help sh-admin-rich-hint">
          Tags let you style text: <code>&lt;b&gt;bold&lt;/b&gt;</code>, <code>&lt;i&gt;italic&lt;/i&gt;</code>, and{' '}
          <code>&lt;br/&gt;</code> to start a new line. The buttons above add them for you.
        </p>
      )}
    </div>
  );
}

// ---- image field -------------------------------------------------

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const PHOTO_MAX = 4 * 1024 * 1024;

export function ImagePicker({
  src, onUploaded, alt,
}: { src: string; onUploaded: (key: string) => void; alt: string }) {
  const pick = useFilePick({
    kind: 'photo',
    accept: PHOTO_TYPES,
    maxBytes: PHOTO_MAX,
    resize: true,
    onPicked: (up) => onUploaded(up.key),
  });

  return (
    <div className="sh-admin-imgfield">
      <div
        className={`sh-admin-imgdrop${pick.drag ? ' drag' : ''}${pick.busy ? ' busy' : ''}`}
        onClick={pick.open}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick.open(); } }}
        {...pick.dragProps}
      >
        {pick.input}
        {src
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={src} alt={alt} className="sh-admin-imgprev" />
          : <div className="sh-admin-imgprev sh-admin-imgprev-empty">no photo yet</div>}
        <div className="sh-admin-imgdrop-over">
          <span>{pick.busy ? 'Uploading…' : src ? 'Tap to change' : 'Tap to add a photo'}</span>
        </div>
      </div>
      <div className="sh-admin-imgmeta">
        <button type="button" className="sh-admin-btn sh-admin-btn-quiet" disabled={pick.busy} onClick={pick.open}>
          {pick.busy ? 'Uploading…' : src ? 'Change photo' : 'Add photo'}
        </button>
        <span className="sh-admin-hint">Any photo from your phone works — it gets shrunk to fit automatically.</span>
        {pick.error && <span className="sh-admin-fielderr">{pick.error}</span>}
      </div>
    </div>
  );
}

// ---- misc --------------------------------------------------------

export function useUid(prefix: string): string {
  const id = useId();
  return `${prefix}${id}`;
}
