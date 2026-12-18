export interface UrlMetadata {
  url: string;
  title: string;
  description: string;
  imageUrl?: string;
  favicon?: string;
  domain: string;
  isVideo?: boolean;
  videoUrl?: string;
}

const PRIVATE_HOST_RE =
  /^(localhost|127\.|10\.|169\.254\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|0\.0\.0\.0|\[::1\]|::1)/i;

export function isSafeExternalHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    if (parsed.username || parsed.password) return false;
    const host = parsed.hostname.toLowerCase();
    if (!host || PRIVATE_HOST_RE.test(host) || host.endsWith('.local') || host.endsWith('.internal')) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function decodeEscapedMediaUrl(raw: string): string {
  return raw
    .replace(/\\u0026/gi, '&')
    .replace(/\\u002F/gi, '/')
    .replace(/\\\//g, '/')
    .replace(/&amp;/g, '&')
    .trim();
}

function extractInstagramShortcode(targetUrl: string): { kind: 'reel' | 'p' | 'tv'; code: string } | null {
  try {
    const u = new URL(targetUrl);
    const match = u.pathname.match(/\/(reel|reels|p|tv)\/([A-Za-z0-9_-]+)/i);
    if (!match) return null;
    const rawKind = match[1].toLowerCase();
    const kind: 'reel' | 'p' | 'tv' = rawKind === 'p' ? 'p' : rawKind === 'tv' ? 'tv' : 'reel';
    return { kind, code: match[2] };
  } catch {
    return null;
  }
}

async function extractInstagramMedia(
  targetUrl: string
): Promise<{ videoUrl?: string; imageUrl?: string; title?: string; description?: string; isVideo?: boolean } | null> {
  const info = extractInstagramShortcode(targetUrl);
  if (!info) return null;

  const candidatePages =
    info.kind === 'p'
      ? [
          `https://www.instagram.com/p/${encodeURIComponent(info.code)}/embed/captioned/`,
          `https://www.instagram.com/reel/${encodeURIComponent(info.code)}/embed/captioned/`,
        ]
      : [
          `https://www.instagram.com/reel/${encodeURIComponent(info.code)}/embed/captioned/`,
          `https://www.instagram.com/p/${encodeURIComponent(info.code)}/embed/captioned/`,
        ];

  const headers = {
    'User-Agent':
      'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36',
    Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.9,pt-BR;q=0.8',
    Referer: 'https://www.instagram.com/',
  };

  let bestImage: string | undefined;
  let bestTitle: string | undefined;
  let bestDesc: string | undefined;

  for (const pageUrl of candidatePages) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(pageUrl, { signal: controller.signal, headers });
      clearTimeout(timeoutId);
      if (!res.ok) continue;

      const html = await res.text();

      const videoPatterns = [
        /"video_url"\s*:\s*"(https?:[^"]+)"/i,
        /"playback_url"\s*:\s*"(https?:[^"]+)"/i,
        /"contentUrl"\s*:\s*"(https?:[^"]+\.mp4[^"]*)"/i,
        /<video[^>]+src=["'](https?:[^"']+)["']/i,
        /<meta[^>]+property=["']og:video(?::secure_url)?["'][^>]+content=["'](https?:[^"']+)["']/i,
      ];

      let foundVideo: string | undefined;
      for (const re of videoPatterns) {
        const m = html.match(re);
        if (m?.[1]) {
          const decoded = decodeEscapedMediaUrl(m[1]);
          if (/^https?:\/\//i.test(decoded) && isSafeExternalHttpUrl(decoded)) {
            foundVideo = decoded;
            break;
          }
        }
      }

      if (!bestImage) {
        const imgMatch =
          html.match(/"display_url"\s*:\s*"(https?:[^"]+)"/i) ||
          html.match(/"thumbnail_src"\s*:\s*"(https?:[^"]+)"/i) ||
          html.match(/<img[^>]+class=["'][^"']*EmbeddedMediaImage[^"']*["'][^>]+src=["'](https?:[^"']+)["']/i) ||
          html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["'](https?:[^"']+)["']/i);
        if (imgMatch?.[1]) {
          const decodedImg = decodeEscapedMediaUrl(imgMatch[1]);
          if (/^https?:\/\//i.test(decodedImg)) {
            bestImage = decodedImg;
          }
        }
      }

      if (!bestTitle) {
        const authorMatch =
          html.match(/"username"\s*:\s*"([^"]+)"/i) ||
          html.match(/class=["'][^"']*UsernameText[^"']*["'][^>]*>([^<]+)</i);
        if (authorMatch?.[1]) {
          bestTitle = `${decodeHtmlEntities(authorMatch[1].trim())} on Instagram`;
        }
      }

      if (!bestDesc) {
        const captionMatch =
          html.match(/class=["'][^"']*Caption["'][^>]*>[\s\S]*?<a[^>]*>[^<]*<\/a>([\s\S]*?)<div/i) ||
          html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i);
        if (captionMatch?.[1]) {
          const cleanText = decodeHtmlEntities(captionMatch[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
          if (cleanText.length > 2) bestDesc = cleanText;
        }
      }

      if (foundVideo) {
        return {
          videoUrl: foundVideo,
          imageUrl: bestImage,
          title: bestTitle,
          description: bestDesc,
          isVideo: true,
        };
      }
    } catch {
      // Try next candidate
    }
  }

  if (bestImage || bestTitle || bestDesc) {
    return {
      imageUrl: bestImage,
      title: bestTitle,
      description: bestDesc,
      isVideo: info.kind === 'reel' || info.kind === 'tv',
    };
  }
  return null;
}

// Fallback curated illustrations or photos for common domains
const DOMAIN_DEFAULTS: Record<string, { title: string; image: string; tag: string }> = {
  'youtube.com': {
    title: 'YouTube Video',
    image: 'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=800&auto=format&fit=crop&q=80',
    tag: 'watch',
  },
  'youtu.be': {
    title: 'YouTube Video',
    image: 'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=800&auto=format&fit=crop&q=80',
    tag: 'watch',
  },
  'github.com': {
    title: 'GitHub Repository',
    image: 'https://images.unsplash.com/photo-1618401471353-b98aedd04e11?w=800&auto=format&fit=crop&q=80',
    tag: 'code',
  },
  'instagram.com': {
    title: 'Instagram Post',
    image: 'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?w=800&auto=format&fit=crop&q=80',
    tag: 'social',
  },
  'tiktok.com': {
    title: 'TikTok Video',
    image: 'https://images.unsplash.com/photo-1596558450255-7c0b7be9d56a?w=800&auto=format&fit=crop&q=80',
    tag: 'watch',
  },
  'twitter.com': {
    title: 'Post on X',
    image: 'https://images.unsplash.com/photo-1611605698335-8b1569810432?w=800&auto=format&fit=crop&q=80',
    tag: 'read',
  },
  'x.com': {
    title: 'Post on X',
    image: 'https://images.unsplash.com/photo-1611605698335-8b1569810432?w=800&auto=format&fit=crop&q=80',
    tag: 'read',
  },
  'spotify.com': {
    title: 'Música & Podcasts no Spotify',
    image: 'https://images.unsplash.com/photo-1614680376593-902f749f7ffc?w=800&auto=format&fit=crop&q=80',
    tag: 'listen',
  },
  'notion.so': {
    title: 'Notion Workspace',
    image: 'https://images.unsplash.com/photo-1517842645767-c639042777db?w=800&auto=format&fit=crop&q=80',
    tag: 'notes',
  },
  'notion.site': {
    title: 'Notion Page',
    image: 'https://images.unsplash.com/photo-1517842645767-c639042777db?w=800&auto=format&fit=crop&q=80',
    tag: 'notes',
  },
  'figma.com': {
    title: 'Figma Community & Design',
    image: 'https://images.unsplash.com/photo-1581291518857-4e27b48ff24e?w=800&auto=format&fit=crop&q=80',
    tag: 'design',
  },
  'linkedin.com': {
    title: 'Publicação no LinkedIn',
    image: 'https://images.unsplash.com/photo-1611944212129-29977ae1398c?w=800&auto=format&fit=crop&q=80',
    tag: 'career',
  },
  'reddit.com': {
    title: 'Discussão no Reddit',
    image: 'https://images.unsplash.com/photo-1543269865-cbf427effbad?w=800&auto=format&fit=crop&q=80',
    tag: 'read',
  },
  'pinterest.com': {
    title: 'Inspiração no Pinterest',
    image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80',
    tag: 'ideas',
  },
  'twitch.tv': {
    title: 'Transmissão na Twitch',
    image: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800&auto=format&fit=crop&q=80',
    tag: 'watch',
  },
  'substack.com': {
    title: 'Artigo no Substack',
    image: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?w=800&auto=format&fit=crop&q=80',
    tag: 'read',
  },
  'dribbble.com': {
    title: 'Design Inspiration on Dribbble',
    image: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=800&auto=format&fit=crop&q=80',
    tag: 'design',
  },
  'medium.com': {
    title: 'Story on Medium',
    image: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=800&auto=format&fit=crop&q=80',
    tag: 'article',
  },
  'nytimes.com': {
    title: 'The New York Times',
    image: 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=800&auto=format&fit=crop&q=80',
    tag: 'news',
  },
};

export async function fetchUrlMetadata(rawUrl: string): Promise<UrlMetadata> {
  let normalizedUrl = rawUrl.trim();
  if (!/^https?:\/\//i.test(normalizedUrl)) {
    normalizedUrl = 'https://' + normalizedUrl;
  }

  let domain = '';
  try {
    const parsed = new URL(normalizedUrl);
    domain = parsed.hostname.replace(/^www\./, '');
  } catch (err) {
    domain = 'link';
  }

  const defaultFavicon = `https://t1.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://${domain}&size=128`;
  let title = domain ? `${domain.charAt(0).toUpperCase() + domain.slice(1)} Link` : 'Saved Link';
  let description = `Bookmark saved from ${domain}`;
  let imageUrl: string | undefined = undefined;
  let favicon: string = defaultFavicon;
  let isVideo = false;
  let videoUrl: string | undefined = undefined;

  if (!isSafeExternalHttpUrl(normalizedUrl)) {
    return {
      url: normalizedUrl,
      title: title.slice(0, 160),
      description: description.slice(0, 320),
      favicon,
      domain,
      isVideo: false,
    };
  }

  if (/\.(mp4|webm|mov|m4v)(?:\?|$)/i.test(normalizedUrl)) {
    isVideo = true;
    videoUrl = normalizedUrl;
  }

  // Determine if domain is typically video
  if (
    normalizedUrl.includes('/reel/') ||
    normalizedUrl.includes('/reels/') ||
    normalizedUrl.includes('/tv/') ||
    domain === 'instagr.am' ||
    normalizedUrl.includes('tiktok.com') ||
    normalizedUrl.includes('youtube.com') ||
    normalizedUrl.includes('youtu.be') ||
    normalizedUrl.includes('vimeo.com')
  ) {
    isVideo = true;
  }

  // Check known domain defaults first as base
  for (const [knownDomain, defaults] of Object.entries(DOMAIN_DEFAULTS)) {
    if (domain.includes(knownDomain)) {
      title = defaults.title;
      imageUrl = defaults.image;
      break;
    }
  }

  // Clean URL for scraper (strip extraneous tracking tokens like stkn, igshid)
  let cleanUrlForScrape = normalizedUrl;
  try {
    const u = new URL(normalizedUrl);
    u.searchParams.delete('stkn');
    u.searchParams.delete('igshid');
    u.searchParams.delete('utm_source');
    u.searchParams.delete('utm_medium');
    u.searchParams.delete('utm_campaign');
    cleanUrlForScrape = u.toString();
  } catch {}

  // Tier 1: Try Microlink (handles Instagram, TikTok, Twitter, Reddit, Medium, etc.)
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4500);

    const microRes = await fetch(
      `https://api.microlink.io/?url=${encodeURIComponent(cleanUrlForScrape)}`,
      { signal: controller.signal }
    );
    clearTimeout(timeoutId);

    if (microRes.ok) {
      const json = await microRes.json();
      if (json.status === 'success' && json.data) {
        const d = json.data;

        if (d.title) {
          let extractedTitle = decodeHtmlEntities(d.title.trim());
          // Clean Instagram titles like "K L A R E T A (@klara_mka) • Instagram reel" -> "K L A R E T A on Instagram"
          if (domain.includes('instagram.com')) {
            const igMatch = extractedTitle.match(/^([^(•\n]+)(?:\(@[^)]+\))?\s*•\s*Instagram/i);
            if (igMatch && igMatch[1]) {
              extractedTitle = `${igMatch[1].trim()} on Instagram`;
            } else if (!extractedTitle.toLowerCase().includes('instagram')) {
              extractedTitle = `${extractedTitle} on Instagram`;
            }
          }
          title = extractedTitle;
        }

        if (d.description) {
          description = decodeHtmlEntities(d.description.trim());
        }

        if (d.image?.url) {
          imageUrl = d.image.url;
        }

        if (d.logo?.url) {
          favicon = d.logo.url;
        }

        if (d.video?.url || isVideo) {
          isVideo = true;
          if (typeof d.video?.url === 'string' && d.video.url.startsWith('http')) {
            videoUrl = d.video.url;
          }
        }

        // For Instagram links, always try direct embed stream extraction if Microlink didn't return a video URL
        if ((domain.includes('instagram.com') || domain === 'instagr.am') && !videoUrl) {
          const igMedia = await extractInstagramMedia(cleanUrlForScrape);
          if (igMedia?.videoUrl) {
            videoUrl = igMedia.videoUrl;
            isVideo = true;
          }
          if ((!imageUrl || imageUrl.includes('unsplash.com')) && igMedia?.imageUrl) {
            imageUrl = igMedia.imageUrl;
          }
        }

        // Return immediately if we got real metadata
        if (imageUrl && !imageUrl.includes('unsplash.com')) {
          return {
            url: normalizedUrl,
            title: title.slice(0, 160),
            description: description.slice(0, 320),
            imageUrl,
            favicon,
            domain,
            isVideo,
            videoUrl,
          };
        }
      }
    }
  } catch (err) {
    // Continue to next tiers
  }

  // Tier 1.5: Dedicated Instagram embed video/image extraction
  if ((domain.includes('instagram.com') || domain === 'instagr.am') && !videoUrl) {
    const igMedia = await extractInstagramMedia(cleanUrlForScrape);
    if (igMedia) {
      if (igMedia.videoUrl) {
        videoUrl = igMedia.videoUrl;
        isVideo = true;
      }
      if (igMedia.isVideo) isVideo = true;
      if (igMedia.imageUrl && (!imageUrl || imageUrl.includes('unsplash.com'))) {
        imageUrl = igMedia.imageUrl;
      }
      if (igMedia.title && title.includes('Instagram Post')) {
        title = igMedia.title;
      }
      if (igMedia.description && description.startsWith('Bookmark saved')) {
        description = igMedia.description;
      }
    }
  }

  // Tier 2: YouTube / TikTok specialized oEmbed
  try {
    if (domain.includes('youtube.com') || domain.includes('youtu.be')) {
      const ytOembed = await fetch(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(normalizedUrl)}&format=json`
      );
      if (ytOembed.ok) {
        const data = await ytOembed.json();
        if (data.title) title = data.title;
        if (data.thumbnail_url) imageUrl = data.thumbnail_url;
        isVideo = true;
      }
    } else if (domain.includes('tiktok.com')) {
      const ttOembed = await fetch(
        `https://www.tiktok.com/oembed?url=${encodeURIComponent(normalizedUrl)}`
      );
      if (ttOembed.ok) {
        const data = await ttOembed.json();
        if (data.title) title = data.title;
        if (data.thumbnail_url) imageUrl = data.thumbnail_url;
        isVideo = true;
      }
    }
  } catch (err) {
    // Continue to Tier 3
  }

  // Tier 3: Direct HTML Scraping
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);

    const res = await fetch(normalizedUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const html = await res.text();

      // Extract title: og:title -> twitter:title -> <title>
      const ogTitleMatch =
        html.match(/<meta\s+property=["']og:title["']\s+content=["']([^"']+)["']/i) ||
        html.match(/<meta\s+content=["']([^"']+)["']\s+property=["']og:title["']/i);
      const twitterTitleMatch =
        html.match(/<meta\s+name=["']twitter:title["']\s+content=["']([^"']+)["']/i) ||
        html.match(/<meta\s+content=["']([^"']+)["']\s+name=["']twitter:title["']/i);
      const htmlTitleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);

      if (ogTitleMatch && ogTitleMatch[1]) {
        title = decodeHtmlEntities(ogTitleMatch[1]);
      } else if (twitterTitleMatch && twitterTitleMatch[1]) {
        title = decodeHtmlEntities(twitterTitleMatch[1]);
      } else if (htmlTitleMatch && htmlTitleMatch[1]) {
        title = decodeHtmlEntities(htmlTitleMatch[1].trim());
      }

      // Extract description
      const ogDescMatch =
        html.match(/<meta\s+property=["']og:description["']\s+content=["']([^"']+)["']/i) ||
        html.match(/<meta\s+content=["']([^"']+)["']\s+property=["']og:description["']/i);
      const twitterDescMatch = html.match(/<meta\s+name=["']twitter:description["']\s+content=["']([^"']+)["']/i);
      const metaDescMatch =
        html.match(/<meta\s+name=["']description["']\s+content=["']([^"']+)["']/i) ||
        html.match(/<meta\s+content=["']([^"']+)["']\s+name=["']description["']/i);

      if (ogDescMatch && ogDescMatch[1]) {
        description = decodeHtmlEntities(ogDescMatch[1]);
      } else if (twitterDescMatch && twitterDescMatch[1]) {
        description = decodeHtmlEntities(twitterDescMatch[1]);
      } else if (metaDescMatch && metaDescMatch[1]) {
        description = decodeHtmlEntities(metaDescMatch[1]);
      }

      // Extract og:image
      const ogImageMatch =
        html.match(/<meta\s+property=["']og:image["']\s+content=["']([^"']+)["']/i) ||
        html.match(/<meta\s+content=["']([^"']+)["']\s+property=["']og:image["']/i) ||
        html.match(/<meta\s+name=["']twitter:image["']\s+content=["']([^"']+)["']/i);

      if (ogImageMatch && ogImageMatch[1]) {
        let extractedImg = ogImageMatch[1].trim();
        if (extractedImg.startsWith('//')) {
          extractedImg = 'https:' + extractedImg;
        } else if (extractedImg.startsWith('/')) {
          try {
            const parsed = new URL(normalizedUrl);
            extractedImg = `${parsed.protocol}//${parsed.host}${extractedImg}`;
          } catch {}
        }
        if (extractedImg.startsWith('http')) {
          imageUrl = extractedImg;
        }
      }

      // Extract favicon (prioritize apple-touch-icon and high-res svg/png icons)
      const iconMatch =
        html.match(/<link[^>]+rel=["'](?:apple-touch-icon(?:-precomposed)?|shortcut icon|icon)["'][^>]+href=["']([^"']+)["']/i) ||
        html.match(/<link[^>]+href=["']([^"']+)["'][^>]+rel=["'](?:apple-touch-icon(?:-precomposed)?|shortcut icon|icon)["']/i);
      if (iconMatch && iconMatch[1]) {
        let rawFavicon = iconMatch[1].trim();
        if (rawFavicon.startsWith('//')) {
          rawFavicon = 'https:' + rawFavicon;
        } else if (rawFavicon.startsWith('/')) {
          try {
            const parsed = new URL(normalizedUrl);
            rawFavicon = `${parsed.protocol}//${parsed.host}${rawFavicon}`;
          } catch {}
        }
        if (rawFavicon.startsWith('http')) {
          favicon = rawFavicon;
        }
      }
      // Extract og:video
      const ogVideoMatch =
        html.match(/<meta\s+property=["']og:video(?::secure_url|:url)?["']\s+content=["']([^"']+)["']/i) ||
        html.match(/<meta\s+content=["']([^"']+)["']\s+property=["']og:video(?::secure_url|:url)?["']/i);
      if (ogVideoMatch && ogVideoMatch[1]) {
        const rawVideo = ogVideoMatch[1].trim();
        if (rawVideo.startsWith('http')) {
          videoUrl = rawVideo;
          isVideo = true;
        }
      }
    }
  } catch (err) {
    // Graceful fallback
  }

  // Fallback placeholder image if none found - keep undefined so frontend renders letter/favicon fallback instead of generic stock photo
  if (!imageUrl) {
    imageUrl = undefined;
  }

  return {
    url: normalizedUrl,
    title: title.slice(0, 160),
    description: description.slice(0, 320),
    imageUrl,
    favicon,
    domain,
    isVideo,
    videoUrl,
  };
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&ndash;/g, '–')
    .replace(/&mdash;/g, '—')
    .replace(/&#x27;/g, "'")
    .replace(/&#x2F;/g, '/');
}

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return hash;
}
