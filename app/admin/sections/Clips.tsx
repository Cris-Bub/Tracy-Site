'use client';

import { parseEmbed } from '@/lib/embedUrl';
import { useStore } from '../store';
import { SECTION_BY_ID } from '../schema';
import SectionForm from '../SectionForm';

// Clips is a normal form section plus a live preview of whatever link is
// currently saved — so he can see the video actually play before trusting it.

export default function ClipsSection() {
  const store = useStore();
  const section = SECTION_BY_ID.get('clips')!;
  const url = store.content['clips.video'] ?? '';
  const { kind, embedSrc } = parseEmbed(url);

  const preview = (
    <section className="ad-group">
      <div className="ad-group-head">
        <h2>What’s on your site now</h2>
        <p>This is exactly what visitors see in the Tracy Clips window.</p>
      </div>
      <div className="ad-card">
        {!url.trim() ? (
          <div className="ad-empty-inline">
            No video yet — paste a link below and save, and it’ll play right here.
          </div>
        ) : kind === 'video' && embedSrc ? (
          <video src={embedSrc} controls className="ad-clip" />
        ) : embedSrc ? (
          <iframe src={embedSrc} className="ad-clip" allow="autoplay; encrypted-media" title="Your clip" />
        ) : (
          <div className="ad-fielderr">
            That link isn’t one we recognise. It needs to be a YouTube, Vimeo or Google Drive link —
            check you copied the whole thing.
          </div>
        )}
      </div>
    </section>
  );

  return <SectionForm section={section} after={preview} />;
}
