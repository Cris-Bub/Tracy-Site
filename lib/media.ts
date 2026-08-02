// Turn a stored media key into a usable src for <img>/<audio>/<video>.
// Keys are interchangeable: seeded "/assets/..." (/public) paths, R2-served
// "/api/media/..." paths, absolute "http..." URLs, or bare R2 object keys.
// One resolver = no component ever branches on "seeded vs uploaded".
export function resolveSrc(key?: string | null): string {
  if (!key) return '';
  if (key.startsWith('/') || key.startsWith('http')) return key;
  return '/api/media/' + key;
}
