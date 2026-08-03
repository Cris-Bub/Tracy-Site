'use client';

import type { DesktopItem } from '@/lib/desktopItems';

// ---------------------------------------------------------------
// One of Tracy's notes, opened as a TextEdit-ish document window. Like the
// folder window there's only one of these; `state.noteId` picks the note.
// ---------------------------------------------------------------

export default function NoteWindow({ note }: { note: DesktopItem | null }) {
  if (!note) return null;

  return (
    <div className="note-doc">
      <div className="note-ruler">
        {Array.from({ length: 9 }, (_, i) => <span key={i} />)}
      </div>
      {/* Admin-authored copy, exactly the same trust boundary as the bio and the
          ticker: the Y2K formatting IS the content, so it renders as written. */}
      <div className="note-body" dangerouslySetInnerHTML={{ __html: note.body || '<i>this note is blank</i>' }} />
    </div>
  );
}
