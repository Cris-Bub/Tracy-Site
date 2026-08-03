'use client';

import { useState } from 'react';
import { useDesktop } from '@/context/DesktopContext';
import { resolveSrc } from '@/lib/media';
import Lightbox from '@/components/Lightbox';
import { itemFilename, itemMeta, type DesktopItem } from '@/lib/desktopItems';

// ---------------------------------------------------------------
// The inside of one of Tracy's folders — a Finder window.
//
// There's exactly ONE of these windows; `state.folderId` decides which folder
// it's showing, the same way `state.browserPage` decides which page the
// browser window shows. Double-clicking a second folder re-points this window
// rather than spawning another one.
// ---------------------------------------------------------------

export default function FolderWindow({ folder }: { folder: DesktopItem | null }) {
  const { openNote } = useDesktop();
  const [lightboxAt, setLightboxAt] = useState<number | null>(null);

  if (!folder) return null;
  const files = folder.children ?? [];

  // Photos flip through each other in Quick Look, so the lightbox index has to
  // be into the photos-only list, not into the mixed folder listing.
  const photos = files.filter((f) => f.kind === 'photo');

  const openItem = (item: DesktopItem) => {
    if (item.kind === 'photo') {
      setLightboxAt(Math.max(0, photos.findIndex((p) => p.id === item.id)));
    } else if (item.kind === 'note') {
      openNote(item.id);
    } else if (item.kind === 'link') {
      window.open(item.body, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <>
      <div className="toolbar">
        <span className="chip">◳ icon</span>
        <span className="chip">≣ list</span>
        <span style={{ marginLeft: 'auto' }}>{files.length} item{files.length === 1 ? '' : 's'}</span>
      </div>

      {files.length === 0 ? (
        <div className="fld-empty">this folder is empty</div>
      ) : (
        <div className="fld-grid">
          {files.map((f) => (
            <div key={f.id} className="fld-cell" onClick={() => openItem(f)} title={`open ${itemFilename(f)}`}>
              <div className="fld-glyph">
                {f.kind === 'photo' && (
                  <div className="photo">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={resolveSrc(f.r2_key)} alt={f.name} loading="lazy" decoding="async"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                )}
                {f.kind === 'note' && (
                  <div className="doc note">
                    <div className="lines"><i /><i /><i /><i /><i /></div>
                    <div className="ribbon">TXT</div>
                  </div>
                )}
                {f.kind === 'link' && (
                  <div className="alias"><div className="globe">◎</div><span className="arrow">↗</span></div>
                )}
              </div>
              <div className="fld-name">{itemFilename(f)}</div>
              <div className="fld-meta">{itemMeta(f)}</div>
            </div>
          ))}
        </div>
      )}

      {lightboxAt !== null && photos.length > 0 && (
        <Lightbox
          items={photos.map((p) => ({ name: itemFilename(p), src: resolveSrc(p.r2_key) }))}
          startIndex={lightboxAt}
          onClose={() => setLightboxAt(null)}
        />
      )}
    </>
  );
}
