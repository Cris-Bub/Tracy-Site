'use client';

import { useMemo, useState, type ReactNode } from 'react';

import { resolveSrc } from '@/lib/media';
import { useStore } from './store';
import { isUnset, type FieldDef, type SectionDef } from './schema';
import { FieldShell, Group, ImagePicker, PageHead, RichText, SaveBar, useUid } from './ui';

// ---------------------------------------------------------------
// Renders any schema-driven section: page head, groups of fields, and
// one SaveBar for the lot.
//
// Editing model, deliberately uniform across every form section:
// nothing here touches the live site until "Save changes" is pressed.
// One rule to learn, and it covers image uploads too (an upload stages
// the new photo; Save publishes it). The media list screens are the
// stated exception and say so on screen.
// ---------------------------------------------------------------

export default function SectionForm({
  section, before, after,
}: { section: SectionDef; before?: ReactNode; after?: ReactNode }) {
  const store = useStore();
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  // A key is dirty only while it differs from the server value — so typing a
  // change and typing it back leaves you clean, and Save writes the minimum.
  const dirtyKeys = useMemo(
    () => Object.keys(edits).filter((k) => edits[k] !== (store.content[k] ?? '')),
    [edits, store.content],
  );

  const valueOf = (key: string) => edits[key] ?? store.content[key] ?? '';
  const setValue = (key: string, v: string) => setEdits((e) => ({ ...e, [key]: v }));

  const save = async () => {
    setSaving(true);
    try {
      const patch: Record<string, string> = {};
      dirtyKeys.forEach((k) => { patch[k] = edits[k]; });
      await store.saveContent(patch);
      setEdits({});
      store.toast(`Saved — your site is updated ✂`);
    } catch (e) {
      store.toast(e instanceof Error ? e.message : 'Couldn’t save — try again', 'bad');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHead icon={section.icon} title={section.title} blurb={section.blurb} />
      {before}
      {section.groups.map((g) => (
        <Group key={g.title} title={g.title} blurb={g.blurb}>
          {g.fields.map((f) => (
            <FieldRow key={f.key} field={f} value={valueOf(f.key)} onChange={(v) => setValue(f.key, v)} />
          ))}
        </Group>
      ))}
      {after}
      {/* Spacer so the fixed SaveBar can never cover the last field. */}
      <div className="sh-admin-bottompad" />
      <SaveBar
        dirty={dirtyKeys.length > 0}
        saving={saving}
        count={dirtyKeys.length}
        onSave={() => void save()}
        onDiscard={() => setEdits({})}
      />
    </>
  );
}

export function FieldRow({
  field, value, onChange,
}: { field: FieldDef; value: string; onChange: (v: string) => void }) {
  const id = useUid('f');
  const unset = field.critical && isUnset(field, value);
  const over = field.maxLength ? value.length > field.maxLength : false;

  return (
    <FieldShell
      label={field.label}
      help={field.help}
      htmlFor={id}
      warn={unset ? 'This still needs your real link — the site is using a placeholder right now.' : null}
      error={over ? `That’s ${value.length} characters — it’ll look best under ${field.maxLength}.` : null}
    >
      {field.kind === 'image' ? (
        <ImagePicker src={resolveSrc(value)} alt={field.label} onUploaded={onChange} />
      ) : field.kind === 'richtext' ? (
        <RichText id={id} value={value} onChange={onChange} placeholder={field.placeholder} />
      ) : field.kind === 'textarea' ? (
        <textarea
          id={id}
          className="sh-admin-input sh-admin-textarea sh-admin-textarea-sm"
          value={value}
          placeholder={field.placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          id={id}
          className={`sh-admin-input${unset ? ' warn' : ''}`}
          type={field.kind === 'url' ? 'url' : 'text'}
          inputMode={field.kind === 'url' ? 'url' : undefined}
          autoCapitalize={field.kind === 'url' ? 'none' : undefined}
          autoCorrect={field.kind === 'url' ? 'off' : undefined}
          spellCheck={field.kind !== 'url'}
          value={value}
          placeholder={field.placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {field.kind === 'url' && value.trim() !== '' && (
        <a className="sh-admin-testlink" href={value} target="_blank" rel="noreferrer noopener">
          Open this link to check it ↗
        </a>
      )}
    </FieldShell>
  );
}
