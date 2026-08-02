'use client';

import { useContent } from '@/context/ContentContext';
import { parseEmbed } from '@/lib/embedUrl';

export default function TracyClips() {
  const { c } = useContent();
  const url = c('clips.video', '');
  const { kind, embedSrc } = parseEmbed(url);

  return (
    <div className="vscreen">
      {!url || !embedSrc ? (
        <div className="ph"><span>TRACY CLIPS — drop ur link in the admin</span></div>
      ) : kind === 'video' ? (
        // eslint-disable-next-line jsx-a11y/media-has-caption
        <video
          src={embedSrc}
          controls
          playsInline
          preload="metadata"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain', background: '#000' }}
        />
      ) : (
        <iframe
          src={embedSrc}
          title="tracy clips"
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
        />
      )}
    </div>
  );
}
