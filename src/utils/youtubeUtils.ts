export interface YouTubeVideoInfo {
  videoId: string;
  originalUrl: string;
  embedUrl: string;
  thumbnailUrl: string;
  fallbackThumbnailUrl: string;
  isShorts: boolean;
}

const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{6,20}$/;

export function extractYouTubeVideoId(rawUrl?: string | null): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  try {
    const trimmed = rawUrl.trim();
    const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');

    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      return id && YOUTUBE_ID_RE.test(id) ? id : null;
    }

    if (host === 'youtube.com' || host === 'music.youtube.com' || host === 'youtube-nocookie.com') {
      const v = parsed.searchParams.get('v');
      if (v && YOUTUBE_ID_RE.test(v)) return v;

      const parts = parsed.pathname.split('/').filter(Boolean);
      if (parts.length >= 2 && ['shorts', 'embed', 'live', 'v'].includes(parts[0])) {
        const id = parts[1];
        return id && YOUTUBE_ID_RE.test(id) ? id : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function parseYouTubeUrl(rawUrl?: string | null): YouTubeVideoInfo | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const videoId = extractYouTubeVideoId(rawUrl);
  if (!videoId) return null;

  let isShorts = false;
  try {
    const parsed = new URL(rawUrl.trim().startsWith('http') ? rawUrl.trim() : `https://${rawUrl.trim()}`);
    isShorts = /\/shorts\//i.test(parsed.pathname);
  } catch {
    isShorts = false;
  }

  return {
    videoId,
    originalUrl: rawUrl.trim(),
    embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1`,
    thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    fallbackThumbnailUrl: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`,
    isShorts,
  };
}

export function extractFirstYouTubeFromText(text?: string | null): YouTubeVideoInfo | null {
  if (!text || typeof text !== 'string') return null;
  const matches = text.match(/https?:\/\/[^\s<>"')\]]+/gi);
  if (!matches) return null;

  for (const raw of matches) {
    const cleaned = raw.replace(/[.,!?;:]+$/, '');
    const parsed = parseYouTubeUrl(cleaned);
    if (parsed) return parsed;
  }
  return null;
}
