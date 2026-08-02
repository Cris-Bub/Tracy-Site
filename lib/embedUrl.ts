export type EmbedKind = 'youtube' | 'vimeo' | 'drive' | 'video' | 'unknown';

// Turn a pasted link (YouTube / Vimeo / Google Drive / direct file) into an
// embeddable src. Direct video files render with a native <video> tag;
// everything else renders in an <iframe>.
export function parseEmbed(url: string): { kind: EmbedKind; embedSrc?: string } {
  const u = url.trim();
  if (!u) return { kind: 'unknown' };

  const yt = u.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{6,})/);
  if (yt) return { kind: 'youtube', embedSrc: `https://www.youtube.com/embed/${yt[1]}` };

  const vim = u.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vim) return { kind: 'vimeo', embedSrc: `https://player.vimeo.com/video/${vim[1]}` };

  const drive = u.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (drive) return { kind: 'drive', embedSrc: `https://drive.google.com/file/d/${drive[1]}/preview` };

  // Direct file: only reflect it into <video src> if it's an https URL, so a
  // non-http(s) scheme can never reach the sink (defense-in-depth on admin input).
  if (/\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(u) && /^https:\/\//i.test(u)) {
    return { kind: 'video', embedSrc: u };
  }

  return { kind: 'unknown' };
}
