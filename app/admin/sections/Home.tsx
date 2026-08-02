'use client';

import { useEffect, useState } from 'react';
import { useStore } from '../store';
import { CRITICAL_FIELDS, SECTION_BY_ID, SECTION_OF_KEY, isUnset, type FieldDef } from '../schema';
import { PageHead } from '../ui';

// ---------------------------------------------------------------
// Start Here — the answer to "the Booksy link sat on its placeholder
// for 438 visitors".
//
// Anything the site still needs is surfaced the moment he logs in, with
// the fix editable inline: no hunting through tabs, no guessing which
// of twenty fields is the one that matters. Once everything's set the
// whole list collapses to a single done state, so it stops nagging.
// ---------------------------------------------------------------

export default function HomeSection({ onGo }: { onGo: (sectionId: string) => void }) {
  const store = useStore();
  const section = SECTION_BY_ID.get('home')!;
  const [visits, setVisits] = useState<number | null>(null);

  useEffect(() => {
    fetch('/api/visits', { cache: 'no-store' })
      .then((r) => r.json() as Promise<{ count?: number }>)
      .then((d) => setVisits(d.count ?? null))
      .catch(() => {});
  }, []);

  const todoFields = CRITICAL_FIELDS.filter((f) => isUnset(f, store.content[f.key] ?? ''));
  const noSongs = store.songs.length === 0;
  const todoCount = todoFields.length + (noSongs ? 1 : 0);

  return (
    <>
      <PageHead icon={section.icon} title={section.title} blurb={section.blurb} />

      {todoCount === 0 ? (
        <div className="ad-alldone">
          <span aria-hidden>✓</span>
          <div>
            <h2>Everything’s set up</h2>
            <p>Your booking link, your Instagram, your video and your music are all filled in. Nice.</p>
          </div>
        </div>
      ) : (
        <section className="ad-group">
          <div className="ad-group-head">
            <h2>{todoCount} thing{todoCount === 1 ? '' : 's'} still need{todoCount === 1 ? 's' : ''} you</h2>
            <p>These are the ones that actually affect people visiting your site.</p>
          </div>
          <div className="ad-todos">
            {todoFields.map((f) => <TodoField key={f.key} field={f} onGo={onGo} />)}
            {noSongs && (
              <div className="ad-todo">
                <div className="ad-todo-head">
                  <span className="ad-todo-mark" aria-hidden>♫</span>
                  <div>
                    <h3>Slice FM has no music</h3>
                    <p>Your player sits on the desktop but stays silent until you add a song.</p>
                  </div>
                </div>
                <button type="button" className="ad-btn ad-btn-solid" onClick={() => onGo('music')}>
                  Add music
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      <section className="ad-group">
        <div className="ad-group-head">
          <h2>Your site right now</h2>
        </div>
        <div className="ad-stats">
          <Stat label="Visitors" value={visits === null ? '—' : visits.toLocaleString()} />
          <Stat label="Photos" value={String(store.fits.length)} onClick={() => onGo('photos')} />
          <Stat label="Songs" value={String(store.songs.length)} onClick={() => onGo('music')} />
          <Stat label="Messages" value={String(store.messages.length)} onClick={() => onGo('board')} />
        </div>
      </section>

      <section className="ad-group">
        <div className="ad-group-head">
          <h2>How this works</h2>
        </div>
        <div className="ad-card ad-howto">
          <p><b>Each tab is one window on your site.</b> Tap “Book a Cut” here and you’re editing the Book a Cut window people see.</p>
          <p><b>Most screens have a Save button</b> that slides up from the bottom once you change something. Nothing goes live until you tap it.</p>
          <p><b>Photos, music and messages are different</b> — adding or deleting on those screens happens straight away. Those screens tell you so at the top.</p>
          <p><b>Nothing here can break your site.</b> If a box looks wrong, change it back and save again.</p>
        </div>
      </section>

      <div className="ad-bottompad" />
    </>
  );
}

// One inline-fixable to-do: edit and save without leaving this screen.
function TodoField({ field, onGo }: { field: FieldDef; onGo: (id: string) => void }) {
  const store = useStore();
  const [value, setValue] = useState(store.content[field.key] ?? '');
  const [saving, setSaving] = useState(false);

  const stillUnset = isUnset(field, value);

  const save = async () => {
    setSaving(true);
    try {
      await store.saveContent({ [field.key]: value });
      store.toast('Saved — your site is updated ✂');
    } catch {
      store.toast('Couldn’t save — try again', 'bad');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="ad-todo">
      <div className="ad-todo-head">
        <span className="ad-todo-mark" aria-hidden>!</span>
        <div>
          <h3>{field.label}</h3>
          <p>{field.todo}</p>
        </div>
      </div>
      {field.help && <p className="ad-help">{field.help}</p>}
      <input
        className="ad-input"
        type="url"
        inputMode="url"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        placeholder={field.placeholder}
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      <div className="ad-todo-btns">
        <button
          type="button"
          className="ad-btn ad-btn-solid"
          disabled={saving || stillUnset || value === (store.content[field.key] ?? '')}
          onClick={() => void save()}
        >
          {saving ? 'Saving…' : 'Save it'}
        </button>
        <button type="button" className="ad-btn ad-btn-quiet" onClick={() => onGo(SECTION_OF_KEY.get(field.key) ?? 'home')}>
          Open {SECTION_BY_ID.get(SECTION_OF_KEY.get(field.key) ?? 'home')?.nav}
        </button>
      </div>
    </div>
  );
}

function Stat({ label, value, onClick }: { label: string; value: string; onClick?: () => void }) {
  const inner = (
    <>
      <span className="ad-stat-val">{value}</span>
      <span className="ad-stat-lbl">{label}</span>
    </>
  );
  return onClick
    ? <button type="button" className="ad-stat ad-stat-btn" onClick={onClick}>{inner}</button>
    : <div className="ad-stat">{inner}</div>;
}
