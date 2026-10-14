'use client';

import { useState } from 'react';
import { resolveSrc } from '@/lib/media';
import {
  DESKTOP_CAP,
  FOLDER_CAP,
  FOLDER_COLORS,
  isSafeUrl,
  type DesktopItem,
  type DesktopKind,
} from '@/lib/desktopItems';
import { ICONS, ICON_EDITED_IN, type IconConfig } from '@/lib/config';
import { useStore } from '../store';
import { SECTION_BY_ID } from '../schema';
import { ConfirmDialog, PageHead, RichText, useFilePick } from '../ui';

// ---------------------------------------------------------------
// Files & Folders — what actually sits on Tracy's desktop.
//
// Two screens, not a nested tree: the desktop itself, and the inside of one
// folder. Drilling in swaps the whole screen and leaves a back link, which on a
// phone beats an accordion that pushes everything below the fold. Depth stops
// there on purpose (the API refuses a folder inside a folder).
//
// Like the other list screens, everything here applies immediately — a list
// operation has no meaningful draft state — so it carries the .sh-admin-instant note.
// ---------------------------------------------------------------

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const PHOTO_MAX = 4 * 1024 * 1024;

const KIND_LABEL: Record<DesktopKind, string> = {
  folder: 'Folder',
  photo: 'Photo',
  note: 'Note',
  link: 'Link',
};

export default function FilesSection({ onGo }: { onGo: (section: string) => void }) {
  const store = useStore();
  const section = SECTION_BY_ID.get('files')!;
  const [openFolderId, setOpenFolderId] = useState<number | null>(null);
  const [pending, setPending] = useState<DesktopItem | null>(null);

  const folder = openFolderId == null
    ? null
    : store.desktop.find((i) => i.id === openFolderId && i.kind === 'folder') ?? null;

  // The level currently on screen: the desktop, or one folder's contents.
  const parentId = folder ? folder.id : null;
  const list = folder ? folder.children ?? [] : store.desktop;
  const cap = folder ? FOLDER_CAP : DESKTOP_CAP;
  const full = list.length >= cap;

  // ---- writes ------------------------------------------------------

  const create = async (payload: { kind: DesktopKind; name?: string; body?: string; r2_key?: string; style?: string }) => {
    const res = await fetch('/api/admin/desktop', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...payload, parent_id: parentId }),
    });
    if (!res.ok) {
      const { error } = (await res.json().catch(() => ({}))) as { error?: string };
      store.toast(error || 'Couldn’t add that', 'bad');
      return false;
    }
    await store.reloadDesktop();
    return true;
  };

  const addPick = useFilePick({
    kind: 'photo',
    accept: PHOTO_TYPES,
    maxBytes: PHOTO_MAX,
    resize: true,
    multiple: true,
    onPicked: async (up, file) => {
      const name = file.name.replace(/\.[^.]+$/, '').slice(0, 40) || 'photo';
      if (await create({ kind: 'photo', name, r2_key: up.key })) store.toast('Photo added to your desktop');
    },
  });

  const rename = (id: number, name: string) => {
    store.patchDesktop(id, { name });
    store.queueSave(
      () => fetch(`/api/admin/desktop/${id}`, {
        method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name }),
      }),
      `di:${id}`,
    );
  };

  const setBody = (id: number, body: string) => {
    store.patchDesktop(id, { body });
    store.queueSave(
      () => fetch(`/api/admin/desktop/${id}`, {
        method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ body }),
      }),
      `di-body:${id}`,
    );
  };

  const setStyle = async (id: number, style: string) => {
    store.patchDesktop(id, { style });
    await fetch(`/api/admin/desktop/${id}`, {
      method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ style }),
    });
  };

  const move = async (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    const arr = [...list];
    [arr[i], arr[j]] = [arr[j], arr[i]];
    // Mirror the new order locally first so the row doesn't visibly bounce.
    store.setDesktop(
      folder
        ? store.desktop.map((it) => (it.id === folder.id ? { ...it, children: arr } : it))
        : arr,
    );
    await fetch('/api/admin/desktop/reorder', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ids: arr.map((x) => x.id), parent_id: parentId }),
    });
  };

  const doDelete = async () => {
    if (!pending) return;
    await fetch(`/api/admin/desktop/${pending.id}`, { method: 'DELETE' });
    if (pending.id === openFolderId) setOpenFolderId(null);
    setPending(null);
    await store.reloadDesktop();
    store.toast('Deleted');
  };

  // ---- render ------------------------------------------------------

  return (
    <>
      {folder ? (
        <>
          <button type="button" className="sh-admin-crumb" onClick={() => setOpenFolderId(null)}>
            ← Back to the desktop
          </button>
          <PageHead
            icon="❐"
            title={folder.name}
            blurb={`What’s inside this folder. Anyone on your site can open it and look through — ${list.length} of ${FOLDER_CAP} slots used.`}
          />
        </>
      ) : (
        <PageHead icon={section.icon} title={section.title} blurb={section.blurb} />
      )}

      <p className="sh-admin-instant">Changes on this screen happen right away — there’s nothing to save.</p>

      {/* Everything that's on the desktop, including the icons that shipped with
          the site — otherwise this screen showed an empty desktop while his real
          one had seven things on it. */}
      {!folder && <BuiltInIcons onGo={onGo} />}

      {!folder && (
        <div className="sh-admin-group-head sh-admin-filesgroup">
          <h2>Your own files</h2>
          <p>Anything you add yourself. These land in the empty space between the icons above.</p>
        </div>
      )}

      {list.length === 0 ? (
        <div className="sh-admin-empty-hero">
          <span className="sh-admin-empty-glyph" aria-hidden>❐</span>
          <h2>{folder ? 'This folder is empty' : 'You haven’t added anything yet'}</h2>
          <p>
            {folder
              ? 'Add photos, a note, or a link and they’ll show up when someone opens this folder.'
              : 'Make a folder for a set of photos, write a note people can open (your prices, your rules), or drop a shortcut to another page. They’ll appear on your desktop alongside the icons above.'}
          </p>
        </div>
      ) : (
        <>
          <div className="sh-admin-listhead">
            <h2>{list.length} item{list.length === 1 ? '' : 's'}</h2>
            <span className="sh-admin-hint">{cap - list.length} slot{cap - list.length === 1 ? '' : 's'} left</span>
          </div>

          <ul className="sh-admin-list">
            {list.map((item, i) => (
              // A card, not a three-column row: the icon and name on top, the
              // kind-specific body at full card width, and the order/delete
              // controls in a footer. A note's editor squeezed into a middle
              // column was ~180px wide on a phone, which is unusable.
              <li key={item.id} className="sh-admin-row sh-admin-filerow">
                <div className="sh-admin-filetop">
                  <FileThumb item={item} />
                  <input
                    className="sh-admin-input sh-admin-input-sm"
                    value={item.name}
                    onChange={(e) => rename(item.id, e.target.value)}
                    aria-label="Name"
                    placeholder="Name"
                  />
                </div>

                {item.kind === 'folder' && (
                  <div className="sh-admin-folderbits">
                    <div className="sh-admin-swatches" role="group" aria-label="Folder colour">
                      {FOLDER_COLORS.map((c) => (
                        <button
                          key={c.key}
                          type="button"
                          className={`sh-admin-swatch sw-${c.key}${(item.style || 'pnk') === c.key ? ' on' : ''}`}
                          title={c.label}
                          aria-label={c.label}
                          onClick={() => void setStyle(item.id, c.key)}
                        />
                      ))}
                    </div>
                    <button type="button" className="sh-admin-btn sh-admin-btn-quiet sh-admin-btn-sm" onClick={() => setOpenFolderId(item.id)}>
                      Open — {(item.children?.length ?? 0)} item{(item.children?.length ?? 0) === 1 ? '' : 's'} →
                    </button>
                  </div>
                )}

                {item.kind === 'link' && (
                  <>
                    <input
                      className={`sh-admin-input sh-admin-input-sm${item.body && !isSafeUrl(item.body) ? ' warn' : ''}`}
                      value={item.body}
                      onChange={(e) => setBody(item.id, e.target.value)}
                      aria-label="Web address"
                      placeholder="https://..."
                      inputMode="url"
                    />
                    {item.body && !isSafeUrl(item.body) && (
                      <p className="sh-admin-fielderr">That doesn’t look like a web address — it needs to start with https://</p>
                    )}
                  </>
                )}

                {item.kind === 'note' && (
                  <RichText value={item.body} onChange={(v) => setBody(item.id, v)} placeholder="Type what this note should say…" />
                )}

                <div className="sh-admin-filefoot">
                  <span className="sh-admin-kindtag">{KIND_LABEL[item.kind]}</span>
                  <span className="sh-admin-rownum">{i + 1} of {list.length}</span>
                  <span className="sh-admin-filefoot-gap" />
                  <button type="button" className="sh-admin-icon-btn" disabled={i === 0} onClick={() => void move(i, -1)} aria-label="Move up">▲</button>
                  <button type="button" className="sh-admin-icon-btn" disabled={i === list.length - 1} onClick={() => void move(i, 1)} aria-label="Move down">▼</button>
                  <button type="button" className="sh-admin-btn sh-admin-btn-danger sh-admin-btn-sm" onClick={() => setPending(item)}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {full ? (
        <p className="sh-admin-hint sh-admin-capnote">
          {folder
            ? `This folder is full (${FOLDER_CAP} files). Delete something to add more.`
            : `Your desktop is full (${DESKTOP_CAP} icons). Put some inside a folder, or delete one.`}
        </p>
      ) : (
        <div className="sh-admin-addbar">
          {!folder && (
            <button type="button" className="sh-admin-addbtn" onClick={() => void create({ kind: 'folder', name: 'new folder', style: 'pnk' }).then((ok) => ok && store.toast('Folder added'))}>
              {/* Same drawn mini-icons as the rows, so "folder" and "note"
                  can't be confused with each other the way the folder and
                  document *characters* are in most system fonts. */}
              <span className="sh-admin-addglyph sh-admin-thumb-folder c-pnk" aria-hidden />
              New folder
            </button>
          )}
          <button type="button" className="sh-admin-addbtn" onClick={addPick.open} disabled={addPick.busy} {...addPick.dragProps}>
            {addPick.input}
            <span className="sh-admin-addglyph sh-admin-thumb-photo" aria-hidden>❖</span>
            {addPick.busy ? 'Uploading…' : 'Add photo'}
          </button>
          <button type="button" className="sh-admin-addbtn" onClick={() => void create({ kind: 'note', name: 'untitled', body: '' }).then((ok) => ok && store.toast('Note added'))}>
            <span className="sh-admin-addglyph sh-admin-thumb-note" aria-hidden />
            New note
          </button>
          <button type="button" className="sh-admin-addbtn" onClick={() => void create({ kind: 'link', name: 'link', body: 'https://' }).then((ok) => ok && store.toast('Link added'))}>
            <span className="sh-admin-addglyph sh-admin-thumb-link" aria-hidden>◎</span>
            Add link
          </button>
        </div>
      )}
      {addPick.error && <p className="sh-admin-fielderr">{addPick.error}</p>}

      <p className="sh-admin-foot-note">
        {folder
          ? 'Photos open full-screen when someone clicks them. Notes open in their own little window.'
          : `Up to ${DESKTOP_CAP} icons on the desktop, ${FOLDER_CAP} files inside each folder. They sit next to the icons that were already there — those stay put.`}
      </p>

      {pending && (
        <ConfirmDialog
          title={pending.kind === 'folder' ? 'Delete this folder?' : 'Delete this?'}
          body={
            pending.kind === 'folder' && (pending.children?.length ?? 0) > 0
              ? <>“<b>{pending.name}</b>” and the {pending.children!.length} file{pending.children!.length === 1 ? '' : 's'} inside it will be removed from your desktop for good.</>
              : <>“<b>{pending.name}</b>” will be removed from your desktop for good.</>
          }
          confirmLabel="Delete"
          onConfirm={() => void doDelete()}
          onCancel={() => setPending(null)}
        />
      )}
      <div className="sh-admin-bottompad" />
    </>
  );
}

// =================================================================
// The icons that shipped with the site
// =================================================================

/**
 * The seven built-in desktop icons (`lib/config.ts` ICONS), listed so Files &
 * Folders shows Tracy his WHOLE desktop rather than only the parts he added.
 *
 * What's editable here is deliberately narrow:
 *   · every icon's NAME (the label under it) — content key `icon.<key>_label`
 *   · the three loose photos' IMAGE — content key `icon.<key>_img`
 * Their positions stay in code (that arrangement is art-directed), and none of
 * them can be deleted — "Book a Cut" is the booking button, and the fits folder
 * is the gallery. Instead, each shortcut links to the tab that edits what's
 * inside it, so the panel teaches where things live.
 */
function BuiltInIcons({ onGo }: { onGo: (section: string) => void }) {
  return (
    <>
      <div className="sh-admin-group-head sh-admin-filesgroup">
        <h2>Already on your desktop</h2>
        <p>
          These came with your site. You can rename them and swap the photos here — what’s
          <i> inside</i> each one is edited in its own tab.
        </p>
      </div>
      <ul className="sh-admin-list sh-admin-builtins">
        {ICONS.map((icon) => (
          <BuiltInRow key={icon.key} icon={icon} onGo={onGo} />
        ))}
      </ul>
    </>
  );
}

function BuiltInRow({ icon, onGo }: { icon: IconConfig; onGo: (section: string) => void }) {
  const store = useStore();
  const isPhoto = icon.type === 'photo';
  const labelKey = `icon.${icon.key}_label`;
  const imgKey = `icon.${icon.key}_img`;
  const name = store.content[labelKey] ?? icon.label;
  const src = resolveSrc(store.content[imgKey] ?? icon.src ?? '');
  const editedIn = ICON_EDITED_IN[icon.key];

  const pick = useFilePick({
    kind: 'photo',
    accept: PHOTO_TYPES,
    maxBytes: PHOTO_MAX,
    resize: true,
    onPicked: (up) => {
      store.setContentValue(imgKey, up.key);
      store.toast('Photo swapped');
    },
  });

  return (
    <li className="sh-admin-row sh-admin-builtin">
      {isPhoto ? (
        <button
          type="button"
          className={`sh-admin-builtin-thumb${pick.drag ? ' drag' : ''}${pick.busy ? ' busy' : ''}`}
          onClick={pick.open}
          disabled={pick.busy}
          title="Swap this photo"
          {...pick.dragProps}
        >
          {pick.input}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="" loading="lazy" />
          <span className="sh-admin-builtin-swap">{pick.busy ? '…' : 'swap'}</span>
        </button>
      ) : icon.key === 'fits' ? (
        // Drawn, not a glyph — same reason as FileThumb below.
        <span className="sh-admin-builtin-thumb sh-admin-builtin-folder sh-admin-thumb-folder c-pnk" aria-hidden />
      ) : (
        <span className={`sh-admin-builtin-thumb sh-admin-builtin-glyph k-${icon.key}`} aria-hidden>
          {icon.key === 'book' ? '✂' : icon.key === 'about' ? '</>' : '▶'}
        </span>
      )}

      <div className="sh-admin-row-main">
        <input
          className="sh-admin-input sh-admin-input-sm"
          value={name}
          onChange={(e) => store.setContentValue(labelKey, e.target.value)}
          aria-label={`Name of the ${icon.label} icon`}
        />
        <span className="sh-admin-builtin-note">
          {isPhoto
            ? 'A photo sitting on your desktop. Clicking it opens it full-screen.'
            : editedIn
              ? <>Opens your <b>{editedIn.what}</b> window.</>
              : null}
        </span>
        {pick.error && <span className="sh-admin-fielderr">{pick.error}</span>}
      </div>

      {editedIn && (
        <button type="button" className="sh-admin-btn sh-admin-btn-quiet sh-admin-btn-sm" onClick={() => onGo(editedIn.section)}>
          Edit what’s in it →
        </button>
      )}
    </li>
  );
}

/** The icon next to a row — a miniature of the object the visitor sees.
 *  Drawn in CSS rather than set as a glyph: the folder and document
 *  characters render nearly identically in a lot of system fonts, which made
 *  a folder and a note indistinguishable at this size. */
function FileThumb({ item }: { item: DesktopItem }) {
  if (item.kind === 'photo') {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={resolveSrc(item.r2_key)} alt="" className="sh-admin-filethumb" loading="lazy" />;
  }
  if (item.kind === 'folder') {
    return <span className={`sh-admin-filethumb sh-admin-thumb-folder c-${item.style || 'pnk'}`} aria-hidden />;
  }
  if (item.kind === 'note') {
    return <span className="sh-admin-filethumb sh-admin-thumb-note" aria-hidden />;
  }
  return <span className="sh-admin-filethumb sh-admin-thumb-link" aria-hidden>◎</span>;
}
