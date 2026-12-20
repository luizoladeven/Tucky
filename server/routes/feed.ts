import express, { Router, Request, Response } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { z } from 'zod';
import { requireUser } from '../middleware/auth.js';
import { db, normalizeProfileMusicRow, sanitizeProfileMusicPayload } from '../db.js';
import { fetchUrlMetadata } from '../metadata.js';
import { sendRealtimeEvent } from '../realtime.js';

export const FEED_MEDIA_DIR = path.resolve(process.cwd(), 'data', 'feed-media');
export const MAX_FEED_VIDEO_BYTES = 25 * 1024 * 1024;
export const MAX_FEED_AUDIO_BYTES = 15 * 1024 * 1024;
export const FEED_MEDIA_FILENAME_RE = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.(mp4|webm|mov|m4v|mp3|m4a|wav|ogg)$/i;

export function getFeedVideoMimeType(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  if (ext === '.webm') return 'video/webm';
  if (ext === '.mov') return 'video/quicktime';
  if (ext === '.m4v') return 'video/mp4';
  if (ext === '.mp3') return 'audio/mpeg';
  if (ext === '.m4a') return 'audio/mp4';
  if (ext === '.wav') return 'audio/wav';
  if (ext === '.ogg') return 'audio/ogg';
  return 'video/mp4';
}

function detectVideoFormat(buf: Buffer): { ext: 'mp4' | 'webm' | 'mov' | 'm4v'; mime: string } | null {
  if (!buf || buf.length < 12) return null;
  // WebM / Matroska EBML header: 1A 45 DF A3
  if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) {
    return { ext: 'webm', mime: 'video/webm' };
  }
  // ISO BMFF (MP4 / MOV / M4V / 3GP) signature: 'ftyp' at bytes 4..7
  if (buf.subarray(4, 8).toString('ascii') === 'ftyp') {
    const brand = buf.subarray(8, 12).toString('ascii').toLowerCase();
    if (brand === 'qt  ') {
      return { ext: 'mov', mime: 'video/quicktime' };
    }
    if (brand.startsWith('m4v')) {
      return { ext: 'm4v', mime: 'video/mp4' };
    }
    return { ext: 'mp4', mime: 'video/mp4' };
  }
  return null;
}

export function detectAudioFormat(buf: Buffer): { ext: 'mp3' | 'm4a' | 'wav' | 'ogg'; mime: string } | null {
  if (!buf || buf.length < 12) return null;
  // ID3v2 header or MPEG frame sync (MP3)
  if (
    buf.subarray(0, 3).toString('ascii') === 'ID3' ||
    (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)
  ) {
    return { ext: 'mp3', mime: 'audio/mpeg' };
  }
  // WAV: RIFF....WAVE
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WAVE'
  ) {
    return { ext: 'wav', mime: 'audio/wav' };
  }
  // OGG
  if (buf.subarray(0, 4).toString('ascii') === 'OggS') {
    return { ext: 'ogg', mime: 'audio/ogg' };
  }
  // ISO BMFF (M4A / MP4 audio)
  if (buf.subarray(4, 8).toString('ascii') === 'ftyp') {
    return { ext: 'm4a', mime: 'audio/mp4' };
  }
  return null;
}

export const feedRouter = Router();
feedRouter.use(requireUser);

const ALLOWED_LINK_COLORS = new Set([
  'rose',
  'butter',
  'sage',
  'lavender',
  'sky',
  'peach',
  'espresso',
]);

const ALLOWED_RARE_EFFECTS = new Set([
  'none',
  'holo',
  'petals',
  'foil',
  'velvet',
  'prism',
  'petal-float',
]);

function stripUnsafeText(input: unknown, maxLen = 2000): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .trim()
    .slice(0, maxLen);
}

function isSafeHttpUrl(rawUrl: unknown): boolean {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isSafeDataImageUrl(rawUrl: unknown, maxBytes = 900 * 1024): boolean {
  if (typeof rawUrl !== 'string') return false;
  const match = rawUrl.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=]+)$/i);
  if (!match) return false;
  const approxBytes = Math.ceil((match[2].length * 3) / 4);
  return approxBytes > 0 && approxBytes <= maxBytes;
}

function isSafeMediaSource(rawUrl: unknown): boolean {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  return isSafeHttpUrl(trimmed) || isSafeDataImageUrl(trimmed);
}

function sanitizeStyledLink(raw: any) {
  if (!raw || typeof raw !== 'object') return null;
  const url = typeof raw.url === 'string' ? raw.url.trim() : '';
  if (!isSafeHttpUrl(url)) return null;

  let domain = stripUnsafeText(raw.domain || '', 120);
  if (!domain) {
    try {
      domain = new URL(url).hostname.replace(/^www\./, '');
    } catch {
      domain = 'link';
    }
  }

  return {
    url: url.slice(0, 1200),
    title: stripUnsafeText(raw.title || '', 180) || domain,
    caption: stripUnsafeText(raw.caption || '', 280),
    domain,
    imageUrl: isSafeHttpUrl(raw.imageUrl) ? String(raw.imageUrl).slice(0, 1200) : undefined,
    favicon: isSafeHttpUrl(raw.favicon) ? String(raw.favicon).slice(0, 1200) : undefined,
    colorId: ALLOWED_LINK_COLORS.has(String(raw.colorId)) ? String(raw.colorId) : 'rose',
    rareEffectId: ALLOWED_RARE_EFFECTS.has(String(raw.rareEffectId ?? raw.rareEffect))
      ? String(raw.rareEffectId ?? raw.rareEffect)
      : 'none',
    isVideo: Boolean(raw.isVideo || raw.videoUrl),
    videoUrl: isSafeHttpUrl(raw.videoUrl) ? String(raw.videoUrl).slice(0, 1200) : undefined,
  };
}

function sanitizeLinkedCollection(raw: any) {
  if (!raw || typeof raw !== 'object') return null;
  const id = stripUnsafeText(raw.id || '', 80);
  const name = stripUnsafeText(raw.name || '', 100);
  if (!id || !name) return null;
  const color = typeof raw.color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(raw.color) ? raw.color : '#FFE1EE';
  const icon = stripUnsafeText(raw.icon || 'Folder', 60) || 'Folder';
  const paperSticker = raw.paperSticker ? stripUnsafeText(raw.paperSticker, 60) : null;
  const linkCount = Math.max(0, Math.min(9999, Number(raw.linkCount || 0) || 0));
  const previewLinks = Array.isArray(raw.previewLinks)
    ? raw.previewLinks
        .slice(0, 4)
        .map((pl: any) => {
          const pUrl = typeof pl?.url === 'string' ? pl.url.trim() : '';
          if (!isSafeHttpUrl(pUrl)) return null;
          return {
            title: stripUnsafeText(pl.title || '', 120) || 'Link',
            url: pUrl.slice(0, 800),
            domain: stripUnsafeText(pl.domain || '', 80) || 'link',
          };
        })
        .filter(Boolean)
    : [];

  return {
    id,
    name,
    color,
    icon,
    paperSticker,
    linkCount,
    previewLinks,
  };
}

const ALLOWED_MEDIA_ASPECT_RATIOS = new Set(['16:9', '9:16', '1:1']);

function sanitizeMediaUrls(raw: any): Array<{
  url: string;
  type: 'image' | 'video';
  durationSec?: number;
  sticker?: string | null;
  aspectRatio?: '16:9' | '9:16' | '1:1';
}> {
  if (!Array.isArray(raw)) return [];
  const items: Array<{
    url: string;
    type: 'image' | 'video';
    durationSec?: number;
    sticker?: string | null;
    aspectRatio?: '16:9' | '9:16' | '1:1';
  }> = [];

  for (const item of raw.slice(0, 4)) {
    if (!item || typeof item !== 'object') continue;
    if (!isSafeMediaSource(item.url)) continue;
    const url = String(item.url).trim();
    const isUploadedVideo = /^\/api\/feed\/media\/[a-f0-9-]{36}\.(mp4|webm|mov|m4v)$/i.test(url);
    const isVideo = item.type === 'video' || isUploadedVideo;
    if (isVideo && !isUploadedVideo) {
      // Only accept server-validated uploaded videos or direct https mp4/webm/mov/m4v URLs
      const isDirectVideoHttp =
        isSafeHttpUrl(url) && /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(url);
      if (!isDirectVideoHttp) continue;
    }
    const rawDuration = Number(item.durationSec);
    const durationSec =
      Number.isFinite(rawDuration) && rawDuration > 0
        ? Math.min(30, Math.round(rawDuration * 10) / 10)
        : undefined;
    const sticker = item.sticker ? stripUnsafeText(item.sticker, 60) : null;
    const rawAspect = typeof item.aspectRatio === 'string' ? item.aspectRatio.trim() : '';
    const aspectRatio = ALLOWED_MEDIA_ASPECT_RATIOS.has(rawAspect)
      ? (rawAspect as '16:9' | '9:16' | '1:1')
      : undefined;
    items.push({
      url,
      type: isVideo ? 'video' : 'image',
      ...(durationSec !== undefined ? { durationSec } : {}),
      ...(aspectRatio ? { aspectRatio } : {}),
      sticker: isVideo ? null : sticker,
    });
  }

  // Enforce mutually exclusive: 1 video OR up to 4 images
  const firstVideo = items.find((i) => i.type === 'video');
  if (firstVideo) return [firstVideo];
  return items.filter((i) => i.type === 'image').slice(0, 4);
}

function sanitizePoll(raw: any) {
  if (!raw || typeof raw !== 'object') return null;
  const question = stripUnsafeText(raw.question || '', 160);
  if (!question) return null;
  if (!Array.isArray(raw.options)) return null;
  const seenIds = new Set<string>();
  const options = raw.options
    .slice(0, 4)
    .map((opt: any, idx: number) => {
      const rawLabel = typeof opt === 'string' ? opt : opt?.label;
      const label = stripUnsafeText(rawLabel || '', 80);
      if (!label) return null;
      const baseId =
        typeof opt === 'object' && opt?.id
          ? stripUnsafeText(opt.id, 40) || `opt-${idx + 1}`
          : `opt-${idx + 1}`;
      const id = seenIds.has(baseId) ? `${baseId}-${idx}` : baseId;
      seenIds.add(id);
      return { id, label, votes: 0 };
    })
    .filter(Boolean);

  if (options.length < 2) return null;
  return { question, options };
}

const ALLOWED_CHAT_WALLPAPERS = new Set([
  'hearts-cream',
  'gingham-rose',
  'petals-blush',
  'plaid-berry',
  'stars-milk',
  'solid-rose',
]);

function extractYouTubeVideoId(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');
    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      return id && /^[A-Za-z0-9_-]{6,20}$/.test(id) ? id : null;
    }
    if (host === 'youtube.com' || host === 'music.youtube.com' || host === 'youtube-nocookie.com') {
      const v = parsed.searchParams.get('v');
      if (v && /^[A-Za-z0-9_-]{6,20}$/.test(v)) return v;
      const parts = parsed.pathname.split('/').filter(Boolean);
      if (parts.length >= 2 && ['shorts', 'embed', 'live', 'v'].includes(parts[0])) {
        const id = parts[1];
        return id && /^[A-Za-z0-9_-]{6,20}$/.test(id) ? id : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

function findFirstHttpUrlInText(text: string): string | null {
  if (!text) return null;
  const match = text.match(/https?:\/\/[^\s<>"')\]]+/i);
  return match ? match[0].replace(/[.,!?;:]+$/, '') : null;
}

async function enrichYouTubeStyledLink(styledLink: any, content: string): Promise<any> {
  if (styledLink && typeof styledLink.url === 'string') {
    const ytId = extractYouTubeVideoId(styledLink.url);
    if (ytId) {
      return {
        ...styledLink,
        domain: styledLink.domain || 'youtube.com',
        imageUrl: styledLink.imageUrl || `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
        isVideo: true,
        videoUrl: `https://www.youtube-nocookie.com/embed/${ytId}`,
      };
    }
    return styledLink;
  }

  const candidateUrl = findFirstHttpUrlInText(content);
  if (!candidateUrl || !isSafeHttpUrl(candidateUrl)) return styledLink;

  const ytId = extractYouTubeVideoId(candidateUrl);
  if (!ytId) return styledLink;

  let fetchedTitle = 'Vídeo no YouTube';
  try {
    const meta = await fetchUrlMetadata(candidateUrl);
    if (meta?.title && !/^https?:\/\//i.test(meta.title)) {
      fetchedTitle = stripUnsafeText(meta.title, 180) || fetchedTitle;
    }
  } catch {
    // Fallback title is clean
  }

  return {
    url: candidateUrl.slice(0, 1200),
    title: fetchedTitle,
    caption: '',
    domain: 'youtube.com',
    imageUrl: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
    favicon: 'https://www.youtube.com/favicon.ico',
    colorId: 'rose',
    rareEffectId: 'none',
    isVideo: true,
    videoUrl: `https://www.youtube-nocookie.com/embed/${ytId}`,
  };
}

async function recalculatePostScores(postId: string): Promise<{ engagementScore: number; recommendationScore: number }> {
  try {
    const postRes = await db.query(
      `SELECT likes_count, comments_count, created_at FROM feed_posts WHERE id = $1 LIMIT 1`,
      [postId]
    );
    if (postRes.rows.length === 0) return { engagementScore: 0, recommendationScore: 0 };

    const likes = Number(postRes.rows[0].likes_count || 0);
    const comments = Number(postRes.rows[0].comments_count || 0);
    const createdAt = new Date(postRes.rows[0].created_at).getTime();
    const ageHours = Math.max(0, (Date.now() - createdAt) / 3600000);

    const rawEngagement = Math.round((likes * 2 + comments * 3.5) * 10) / 10;

    const maxRes = await db.query(
      `SELECT COALESCE(MAX(likes_count * 2 + comments_count * 3.5), 0) AS top_raw
       FROM feed_posts
       WHERE deleted_at IS NULL`
    );
    const topRaw = Math.max(12, Number(maxRes.rows[0]?.top_raw || 0));

    let recommendationScore = 0;
    if (rawEngagement > 0) {
      const relativeScore = Math.min(100, (rawEngagement / topRaw) * 100);
      const volumeScore = Math.min(100, (Math.log10(rawEngagement + 1) / Math.log10(25)) * 100);
      const baseScore = 0.55 * relativeScore + 0.45 * volumeScore;
      // High community engagement or strong like+comment synergy reaches >= 98% and stays recommended
      const highSynergyBoost = likes >= 3 && comments >= 2 ? 8 : 0;
      const smallRecencyBonus = Math.max(0, 6 - ageHours * 0.25);
      recommendationScore = Math.min(100, Math.round((baseScore + highSynergyBoost + smallRecencyBonus) * 10) / 10);
      if (rawEngagement >= topRaw * 0.92 && rawEngagement >= 8) {
        recommendationScore = Math.max(recommendationScore, 98.5);
      }
    } else {
      recommendationScore = Math.max(0, Math.round((55 - ageHours * 1.5) * 10) / 10);
    }

    await db.query(
      `UPDATE feed_posts
       SET engagement_score = $2, recommendation_score = $3
       WHERE id = $1`,
      [postId, rawEngagement, recommendationScore]
    );

    return { engagementScore: rawEngagement, recommendationScore };
  } catch (err: any) {
    console.warn('[Feed] recalculatePostScores warning:', err?.message);
    return { engagementScore: 0, recommendationScore: 0 };
  }
}

async function createFeedNotification(input: {
  recipientId: string;
  actorId: string;
  type: 'friend_request' | 'friend_accepted' | 'post_like' | 'post_comment' | 'comment_like';
  category: 'friendship' | 'comment' | 'like';
  title: string;
  message: string;
  postId?: string | null;
  commentId?: string | null;
  friendshipId?: string | null;
  metadata?: Record<string, any>;
}) {
  try {
    if (!input.recipientId || !input.actorId || input.recipientId === input.actorId) return;
    if (await isBlockedBetween(input.recipientId, input.actorId)) return;

    // Avoid duplicate unread notifications for repeated like toggles on the same post/comment
    if (input.type === 'post_like' && input.postId) {
      const dup = await db.query(
        `SELECT id FROM notifications
         WHERE user_id = $1 AND actor_id = $2 AND type = 'post_like' AND post_id = $3
           AND created_at > NOW() - INTERVAL '6 hours'
         LIMIT 1`,
        [input.recipientId, input.actorId, input.postId]
      );
      if (dup.rows.length > 0) return;
    }
    if (input.type === 'comment_like' && input.commentId) {
      const dup = await db.query(
        `SELECT id FROM notifications
         WHERE user_id = $1 AND actor_id = $2 AND type = 'comment_like' AND comment_id = $3
           AND created_at > NOW() - INTERVAL '6 hours'
         LIMIT 1`,
        [input.recipientId, input.actorId, input.commentId]
      );
      if (dup.rows.length > 0) return;
    }

    const id = `notif-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
    await db.query(
      `INSERT INTO notifications (
         id, user_id, actor_id, type, category, post_id, comment_id, friendship_id, title, message, metadata
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb)`,
      [
        id,
        input.recipientId,
        input.actorId,
        input.type,
        input.category,
        input.postId || null,
        input.commentId || null,
        input.friendshipId || null,
        input.title,
        input.message,
        JSON.stringify(input.metadata || {}),
      ]
    );

    const actorRes = await db.query(
      `SELECT id, name, username, avatar_url FROM users WHERE id = $1 LIMIT 1`,
      [input.actorId]
    );
    const actor = actorRes.rows[0];

    sendRealtimeEvent(input.recipientId, {
      type: 'notification:new',
      payload: {
        id,
        userId: input.recipientId,
        actorId: input.actorId,
        actor: actor
          ? {
              id: actor.id,
              name: actor.name || 'Usuário',
              username: actor.username || null,
              avatarUrl: actor.avatar_url || null,
            }
          : null,
        type: input.type,
        category: input.category,
        postId: input.postId || null,
        commentId: input.commentId || null,
        friendshipId: input.friendshipId || null,
        title: input.title,
        message: input.message,
        metadata: input.metadata || {},
        readAt: null,
        createdAt: new Date().toISOString(),
      },
    });
  } catch (err: any) {
    console.warn('[Feed] createFeedNotification warning:', err?.message);
  }
}

function mapFeedPostRow(
  r: any,
  pollCountsByPost?: Map<string, Map<string, number>>,
  userVotesByPost?: Map<string, string>
) {
  let poll = r.poll && typeof r.poll === 'object' ? r.poll : null;
  if (poll && Array.isArray(poll.options)) {
    const counts = pollCountsByPost?.get(r.id);
    const userVotedOptionId = userVotesByPost?.get(r.id) || null;
    poll = {
      question: poll.question,
      options: poll.options.map((opt: any) => ({
        id: String(opt.id),
        label: String(opt.label),
        votes: counts ? counts.get(String(opt.id)) || 0 : Number(opt.votes || 0),
      })),
      userVotedOptionId,
    };
  }

  return {
    id: r.id,
    userId: r.user_id,
    author: {
      id: r.user_id,
      name: r.author_name || 'Usuário',
      username: r.author_username || null,
      avatarUrl: r.author_avatar_url || null,
      isPro: Boolean(r.author_is_pro),
      isPrivate: Boolean(r.author_is_private),
    },
    content: r.content || '',
    audience: r.audience === 'friends' ? 'friends' : 'everyone',
    styledLink: r.styled_link || null,
    linkedCollection: r.linked_collection || null,
    mediaUrls: Array.isArray(r.media_urls) ? r.media_urls : [],
    musicAttachment: normalizeProfileMusicRow(r.music_attachment),
    poll,
    likesCount: Number(r.likes_count || 0),
    commentsCount: Number(r.comments_count || 0),
    engagementScore: Number(r.engagement_score || 0),
    recommendationScore: Number(r.recommendation_score || 0),
    isLiked: Boolean(r.is_liked),
    isSaved: Boolean(r.is_saved),
    isPinned: Boolean(r.pinned_at),
    pinnedAt: r.pinned_at ? new Date(r.pinned_at).toISOString() : null,
    createdAt: new Date(r.created_at).toISOString(),
  };
}

async function hydratePosts(viewerId: string, rows: any[]) {
  if (rows.length === 0) return [];
  const pollPostIds = rows.filter((r) => Boolean(r.poll)).map((r) => r.id);
  const pollCountsByPost = new Map<string, Map<string, number>>();
  const userVotesByPost = new Map<string, string>();

  if (pollPostIds.length > 0) {
    const [countsRes, myVotesRes] = await Promise.all([
      db.query(
        `SELECT post_id, option_id, COUNT(*)::int AS cnt
         FROM feed_poll_votes
         WHERE post_id = ANY($1::text[])
         GROUP BY post_id, option_id`,
        [pollPostIds]
      ),
      db.query(
        `SELECT post_id, option_id
         FROM feed_poll_votes
         WHERE post_id = ANY($1::text[]) AND user_id = $2`,
        [pollPostIds, viewerId]
      ),
    ]);

    for (const row of countsRes.rows) {
      let map = pollCountsByPost.get(row.post_id);
      if (!map) {
        map = new Map<string, number>();
        pollCountsByPost.set(row.post_id, map);
      }
      map.set(String(row.option_id), Number(row.cnt || 0));
    }

    for (const row of myVotesRes.rows) {
      userVotesByPost.set(row.post_id, String(row.option_id));
    }
  }

  return rows.map((r) => mapFeedPostRow(r, pollCountsByPost, userVotesByPost));
}

async function isBlockedBetween(userA: string, userB: string): Promise<boolean> {
  if (userA === userB) return false;
  const res = await db.query(
    `SELECT 1 FROM user_blocks
     WHERE (blocker_id = $1 AND blocked_id = $2)
        OR (blocker_id = $2 AND blocked_id = $1)
     LIMIT 1`,
    [userA, userB]
  );
  return res.rows.length > 0;
}

async function getMutualFriendshipStatus(
  viewerId: string,
  targetId: string
): Promise<'none' | 'pending_sent' | 'pending_received' | 'accepted'> {
  if (viewerId === targetId) return 'none';
  const res = await db.query(
    `SELECT requester_id, addressee_id, status
     FROM friendships
     WHERE (requester_id = $1 AND addressee_id = $2)
        OR (requester_id = $2 AND addressee_id = $1)
     LIMIT 1`,
    [viewerId, targetId]
  );
  if (res.rows.length === 0) return 'none';
  const row = res.rows[0];
  if (row.status === 'accepted') return 'accepted';
  return row.requester_id === viewerId ? 'pending_sent' : 'pending_received';
}

async function canViewPost(viewerId: string, postRow: any): Promise<boolean> {
  if (!postRow || postRow.deleted_at) return false;
  if (postRow.user_id === viewerId) return true;
  if (await isBlockedBetween(viewerId, postRow.user_id)) return false;

  const isFriend = (await getMutualFriendshipStatus(viewerId, postRow.user_id)) === 'accepted';
  if (postRow.author_is_private && !isFriend) return false;
  if (postRow.audience === 'friends' && !isFriend) return false;
  return true;
}

// ============================================================================
// POST /api/feed/media/video (Authenticated, binary upload <= 25 MB, <= 30s)
// ============================================================================
feedRouter.post(
  '/media/video',
  express.raw({
    type: () => true,
    limit: '26mb',
  }),
  async (req: Request, res: Response) => {
    try {
      const body = req.body;
      if (!Buffer.isBuffer(body) || body.length === 0) {
        return res.status(400).json({ error: 'Arquivo de vídeo vazio ou inválido.' });
      }
      if (body.length > MAX_FEED_VIDEO_BYTES) {
        return res.status(413).json({ error: 'O vídeo deve ter no máximo 25 MB.' });
      }

      const rawDuration = Number(req.headers['x-video-duration']);
      if (Number.isFinite(rawDuration) && rawDuration > 30.8) {
        return res.status(400).json({ error: 'O vídeo deve ter no máximo 30 segundos.' });
      }

      const detected = detectVideoFormat(body);
      if (!detected) {
        return res.status(415).json({ error: 'Formato não suportado. Use MP4, WebM, MOV ou M4V.' });
      }

      const filename = `${crypto.randomUUID()}.${detected.ext}`;
      const safeDuration =
        Number.isFinite(rawDuration) && rawDuration > 0
          ? Math.min(30, Math.round(rawDuration * 10) / 10)
          : 0;

      // Persist video bytes FIRST in PostgreSQL so videos never vanish across restarts
      await db.query(
        `INSERT INTO feed_media (id, user_id, mime_type, size_bytes, duration_sec, data)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (id) DO NOTHING`,
        [filename, req.userId!, detected.mime, body.length, safeDuration, body]
      );

      // Optional disk cache write (non-fatal if read-only/ephemeral FS)
      try {
        await fs.promises.mkdir(FEED_MEDIA_DIR, { recursive: true });
        const targetPath = path.resolve(FEED_MEDIA_DIR, filename);
        if (targetPath.startsWith(FEED_MEDIA_DIR + path.sep)) {
          await fs.promises.writeFile(targetPath, body);
        }
      } catch {}

      res.status(201).json({
        url: `/api/feed/media/${filename}`,
        type: 'video',
        durationSec: safeDuration,
        mimeType: detected.mime,
      });
    } catch (err: any) {
      console.error('[Feed] POST /media/video error:', err?.message);
      res.status(500).json({ error: 'Falha ao salvar o vídeo.' });
    }
  }
);

// ============================================================================
// POST /api/feed/media/audio (Authenticated, binary upload <= 8 MB for MiniDisc)
// ============================================================================
feedRouter.post(
  '/media/audio',
  express.raw({
    type: () => true,
    limit: '9mb',
  }),
  async (req: Request, res: Response) => {
    try {
      const body = req.body;
      if (!Buffer.isBuffer(body) || body.length === 0) {
        return res.status(400).json({ error: 'Arquivo de áudio vazio ou inválido.' });
      }
      if (body.length > MAX_FEED_AUDIO_BYTES) {
        return res.status(413).json({ error: 'O áudio deve ter no máximo 15 MB.' });
      }

      const detected = detectAudioFormat(body);
      if (!detected) {
        return res.status(415).json({ error: 'Formato não suportado. Use MP3, M4A, WAV ou OGG.' });
      }

      const rawDuration = Number(req.headers['x-audio-duration']);
      const safeDuration =
        Number.isFinite(rawDuration) && rawDuration > 0
          ? Math.min(3600, Math.round(rawDuration * 10) / 10)
          : 0;

      const filename = `${crypto.randomUUID()}.${detected.ext}`;
      await db.query(
        `INSERT INTO feed_media (id, user_id, mime_type, size_bytes, duration_sec, data)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (id) DO NOTHING`,
        [filename, req.userId!, detected.mime, body.length, safeDuration, body]
      );

      try {
        await fs.promises.mkdir(FEED_MEDIA_DIR, { recursive: true });
        const targetPath = path.resolve(FEED_MEDIA_DIR, filename);
        if (targetPath.startsWith(FEED_MEDIA_DIR + path.sep)) {
          await fs.promises.writeFile(targetPath, body);
        }
      } catch {}

      res.status(201).json({
        url: `/api/feed/media/${filename}`,
        type: 'audio',
        durationSec: safeDuration,
        mimeType: detected.mime,
      });
    } catch (err: any) {
      console.error('[Feed] POST /media/audio error:', err?.message);
      res.status(500).json({ error: 'Falha ao salvar o áudio.' });
    }
  }
);

// ============================================================================
// GET /api/feed/posts
// ============================================================================
feedRouter.get('/posts', async (req: Request, res: Response) => {
  try {
    const viewerId = req.userId!;
    const tab = String(req.query.tab || 'for_you');
    const audienceFilter = req.query.audience === 'friends' ? 'friends' : 'everyone';

    const params: any[] = [viewerId];
    const whereClauses: string[] = [
      `fp.deleted_at IS NULL`,
      `u.status = 'active'`,
      `NOT EXISTS (
        SELECT 1 FROM user_blocks b
        WHERE (b.blocker_id = $1 AND b.blocked_id = fp.user_id)
           OR (b.blocker_id = fp.user_id AND b.blocked_id = $1)
      )`,
      `(
        fp.user_id = $1
        OR (
          COALESCE(u.is_private, FALSE) = FALSE
          AND fp.audience = 'everyone'
        )
        OR EXISTS (
          SELECT 1 FROM friendships f
          WHERE f.status = 'accepted'
            AND (
              (f.requester_id = $1 AND f.addressee_id = fp.user_id)
              OR (f.addressee_id = $1 AND f.requester_id = fp.user_id)
            )
        )
      )`,
    ];

    if (audienceFilter === 'friends') {
      whereClauses.push(`(
        fp.user_id = $1
        OR EXISTS (
          SELECT 1 FROM friendships f
          WHERE f.status = 'accepted'
            AND (
              (f.requester_id = $1 AND f.addressee_id = fp.user_id)
              OR (f.addressee_id = $1 AND f.requester_id = fp.user_id)
            )
        )
      )`);
    }

    if (tab === 'collections') {
      whereClauses.push(`fp.linked_collection IS NOT NULL`);
    }

    let orderBy = `fp.created_at DESC`;
    if (tab === 'oldest') {
      orderBy = `fp.created_at ASC`;
    } else if (tab === 'trending') {
      orderBy = `(CASE WHEN COALESCE(fp.recommendation_score, 0) >= 98 THEN 1 ELSE 0 END) DESC, COALESCE(fp.recommendation_score, 0) DESC, (fp.likes_count * 2 + fp.comments_count * 3.5) DESC, fp.created_at DESC`;
    } else if (tab === 'for_you') {
      orderBy = `(
        (CASE WHEN fp.user_id = $1 THEN 4 WHEN EXISTS (
          SELECT 1 FROM friendships f
          WHERE f.status = 'accepted'
            AND ((f.requester_id = $1 AND f.addressee_id = fp.user_id) OR (f.addressee_id = $1 AND f.requester_id = fp.user_id))
        ) THEN 6 ELSE 0 END)
        + (CASE WHEN COALESCE(fp.recommendation_score, 0) >= 98 THEN 25 ELSE COALESCE(fp.recommendation_score, 0) * 0.12 END)
        + fp.likes_count * 1.5
        + fp.comments_count * 2.5
        - EXTRACT(EPOCH FROM (NOW() - fp.created_at)) / 21600.0
      ) DESC, fp.created_at DESC`;
    }

    const result = await db.query(
      `SELECT
         fp.*,
         u.name AS author_name,
         u.username AS author_username,
         u.avatar_url AS author_avatar_url,
         COALESCE(u.is_private, FALSE) AS author_is_private,
         COALESCE(s.is_pro, FALSE) AS author_is_pro,
         EXISTS(SELECT 1 FROM feed_post_likes l WHERE l.post_id = fp.id AND l.user_id = $1) AS is_liked,
         EXISTS(SELECT 1 FROM feed_saved_posts sp WHERE sp.post_id = fp.id AND sp.user_id = $1) AS is_saved
       FROM feed_posts fp
       JOIN users u ON u.id = fp.user_id
       LEFT JOIN settings s ON s.user_id = u.id
       WHERE ${whereClauses.join(' AND ')}
       ORDER BY ${orderBy}
       LIMIT 60`,
      params
    );

    const posts = await hydratePosts(viewerId, result.rows);
    res.json({ posts });
  } catch (err: any) {
    console.error('[Feed] GET /posts error:', err?.message);
    res.status(500).json({ error: 'Falha ao carregar o Feed Global.' });
  }
});

// ============================================================================
// GET /api/feed/posts/:id
// ============================================================================
feedRouter.get('/posts/:id', async (req: Request, res: Response) => {
  try {
    const viewerId = req.userId!;
    const postId = String(req.params.id || '').trim();
    if (!postId) return res.status(400).json({ error: 'ID inválido.' });

    const result = await db.query(
      `SELECT
         fp.*,
         u.name AS author_name,
         u.username AS author_username,
         u.avatar_url AS author_avatar_url,
         COALESCE(u.is_private, FALSE) AS author_is_private,
         COALESCE(s.is_pro, FALSE) AS author_is_pro,
         EXISTS(SELECT 1 FROM feed_post_likes l WHERE l.post_id = fp.id AND l.user_id = $1) AS is_liked,
         EXISTS(SELECT 1 FROM feed_saved_posts sp WHERE sp.post_id = fp.id AND sp.user_id = $1) AS is_saved
       FROM feed_posts fp
       JOIN users u ON u.id = fp.user_id
       LEFT JOIN settings s ON s.user_id = u.id
       WHERE fp.id = $2 AND fp.deleted_at IS NULL
       LIMIT 1`,
      [viewerId, postId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Publicação não encontrada.' });
    }

    const row = result.rows[0];
    if (!(await canViewPost(viewerId, row))) {
      return res.status(403).json({ error: 'Você não tem permissão para visualizar este post.' });
    }

    const [post] = await hydratePosts(viewerId, [row]);
    res.json(post);
  } catch (err: any) {
    console.error('[Feed] GET /posts/:id error:', err?.message);
    res.status(500).json({ error: 'Falha ao carregar publicação.' });
  }
});

// ============================================================================
// POST /api/feed/posts
// ============================================================================
const createPostSchema = z.object({
  content: z.string().max(1500).optional().default(''),
  audience: z.enum(['everyone', 'friends']).optional().default('everyone'),
  styledLink: z.any().optional().nullable(),
  linkedCollection: z.any().optional().nullable(),
  mediaUrls: z.any().optional(),
  musicAttachment: z.any().optional().nullable(),
  poll: z.any().optional().nullable(),
});

feedRouter.post('/posts', async (req: Request, res: Response) => {
  try {
    const userId = req.userId!;
    await db.ensureUser(userId, req.user?.name || 'Usuário');

    const parsed = createPostSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Dados da publicação inválidos.' });
    }

    const cleanContent = stripUnsafeText(parsed.data.content || '', 1200);
    const sanitizedStyledLink = sanitizeStyledLink(parsed.data.styledLink);
    const cleanStyledLink = await enrichYouTubeStyledLink(sanitizedStyledLink, cleanContent);
    const cleanCollection = sanitizeLinkedCollection(parsed.data.linkedCollection);
    const cleanMedia = sanitizeMediaUrls(parsed.data.mediaUrls);
    const cleanMusic = sanitizeProfileMusicPayload(parsed.data.musicAttachment);
    const cleanPoll = sanitizePoll(parsed.data.poll);

    if (!cleanContent && !cleanStyledLink && !cleanCollection && cleanMedia.length === 0 && !cleanMusic && !cleanPoll) {
      return res.status(400).json({ error: 'Adicione texto, música, foto, coleção, link ou enquete para publicar.' });
    }

    const postId = `post-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;

    await db.query(
      `INSERT INTO feed_posts (
         id, user_id, content, audience, styled_link, linked_collection, media_urls, music_attachment, poll
       ) VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb, $7::jsonb, $8::jsonb, $9::jsonb)`,
      [
        postId,
        userId,
        cleanContent,
        parsed.data.audience,
        cleanStyledLink ? JSON.stringify(cleanStyledLink) : null,
        cleanCollection ? JSON.stringify(cleanCollection) : null,
        JSON.stringify(cleanMedia),
        cleanMusic ? JSON.stringify(cleanMusic) : null,
        cleanPoll ? JSON.stringify(cleanPoll) : null,
      ]
    );

    await recalculatePostScores(postId);

    const createdRes = await db.query(
      `SELECT
         fp.*,
         u.name AS author_name,
         u.username AS author_username,
         u.avatar_url AS author_avatar_url,
         COALESCE(u.is_private, FALSE) AS author_is_private,
         COALESCE(s.is_pro, FALSE) AS author_is_pro,
         FALSE AS is_liked,
         FALSE AS is_saved
       FROM feed_posts fp
       JOIN users u ON u.id = fp.user_id
       LEFT JOIN settings s ON s.user_id = u.id
       WHERE fp.id = $1`,
      [postId]
    );

    const [post] = await hydratePosts(userId, createdRes.rows);
    res.status(201).json(post);
  } catch (err: any) {
    console.error('[Feed] POST /posts error:', err?.message);
    res.status(500).json({ error: 'Falha ao publicar no Feed Global.' });
  }
});

// ============================================================================
// DELETE /api/feed/posts/:id
// ============================================================================
feedRouter.delete('/posts/:id', async (req: Request, res: Response) => {
  try {
    const userId = req.userId!;
    const postId = String(req.params.id || '').trim();
    const result = await db.query(
      `DELETE FROM feed_posts WHERE id = $1 AND user_id = $2 RETURNING id, media_urls`,
      [postId, userId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Publicação não encontrada ou sem permissão.' });
    }

    const mediaUrls = Array.isArray(result.rows[0].media_urls) ? result.rows[0].media_urls : [];
    for (const item of mediaUrls) {
      const url = typeof item?.url === 'string' ? item.url : '';
      const m = /^\/api\/feed\/media\/([a-f0-9-]{36}\.(mp4|webm|mov|m4v))$/i.exec(url);
      if (m) {
        const filename = m[1];
        await db.query(`DELETE FROM feed_media WHERE id = $1 AND user_id = $2`, [filename, userId]).catch(() => {});
        const diskPath = path.resolve(FEED_MEDIA_DIR, filename);
        if (diskPath.startsWith(FEED_MEDIA_DIR + path.sep)) {
          fs.promises.unlink(diskPath).catch(() => {});
        }
      }
    }

    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ error: 'Erro ao excluir publicação.' });
  }
});

// ============================================================================
// POST /api/feed/posts/:id/pin (Max 1 pinned post per user profile)
// ============================================================================
feedRouter.post('/posts/:id/pin', async (req: Request, res: Response) => {
  const client = await db.connect();
  try {
    const userId = req.userId!;
    const postId = String(req.params.id || '').trim();
    if (!postId) {
      return res.status(400).json({ error: 'Publicação inválida.' });
    }

    await client.query('BEGIN');
    const existing = await client.query(
      `SELECT id, pinned_at
       FROM feed_posts
       WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL
       FOR UPDATE`,
      [postId, userId]
    );

    if (existing.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Publicação não encontrada ou sem permissão.' });
    }

    const currentlyPinned = Boolean(existing.rows[0].pinned_at);
    let isPinned = false;

    if (currentlyPinned) {
      await client.query(
        `UPDATE feed_posts SET pinned_at = NULL, updated_at = NOW() WHERE id = $1 AND user_id = $2`,
        [postId, userId]
      );
      isPinned = false;
    } else {
      await client.query(
        `UPDATE feed_posts SET pinned_at = NULL WHERE user_id = $1 AND pinned_at IS NOT NULL`,
        [userId]
      );
      await client.query(
        `UPDATE feed_posts SET pinned_at = NOW(), updated_at = NOW() WHERE id = $1 AND user_id = $2`,
        [postId, userId]
      );
      isPinned = true;
    }

    await client.query('COMMIT');
    res.json({ postId, isPinned });
  } catch (err: any) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('[Feed] POST /posts/:id/pin error:', err?.message);
    res.status(500).json({ error: 'Erro ao fixar publicação.' });
  } finally {
    client.release();
  }
});

// ============================================================================
// POST /api/feed/posts/:id/like & /save & /poll-vote
// ============================================================================
feedRouter.post('/posts/:id/like', async (req: Request, res: Response) => {
  const client = await db.connect();
  try {
    const userId = req.userId!;
    const postId = String(req.params.id || '').trim();

    await client.query('BEGIN');
    const existing = await client.query(
      `SELECT 1 FROM feed_post_likes WHERE post_id = $1 AND user_id = $2`,
      [postId, userId]
    );

    let liked = false;
    if (existing.rows.length > 0) {
      await client.query(
        `DELETE FROM feed_post_likes WHERE post_id = $1 AND user_id = $2`,
        [postId, userId]
      );
      liked = false;
    } else {
      await client.query(
        `INSERT INTO feed_post_likes (post_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [postId, userId]
      );
      liked = true;
    }

    const updated = await client.query(
      `UPDATE feed_posts
       SET likes_count = (SELECT COUNT(*)::int FROM feed_post_likes WHERE post_id = $1)
       WHERE id = $1
       RETURNING likes_count, user_id, content`,
      [postId]
    );
    await client.query('COMMIT');

    const scores = await recalculatePostScores(postId);

    if (liked && updated.rows[0]?.user_id && updated.rows[0].user_id !== userId) {
      const actorName = req.user?.name || 'Alguém';
      const preview = String(updated.rows[0].content || '').trim().slice(0, 60);
      await createFeedNotification({
        recipientId: updated.rows[0].user_id,
        actorId: userId,
        type: 'post_like',
        category: 'like',
        title: 'Nova curtida',
        message: preview ? `${actorName} curtiu: "${preview}"` : `${actorName} curtiu sua publicação`,
        postId,
      });
    }

    res.json({
      liked,
      likesCount: Number(updated.rows[0]?.likes_count || 0),
      recommendationScore: scores.recommendationScore,
    });
  } catch (err: any) {
    await client.query('ROLLBACK').catch(() => {});
    res.status(500).json({ error: 'Erro ao curtir publicação.' });
  } finally {
    client.release();
  }
});

feedRouter.post('/posts/:id/save', async (req: Request, res: Response) => {
  try {
    const userId = req.userId!;
    const postId = String(req.params.id || '').trim();

    const existing = await db.query(
      `SELECT 1 FROM feed_saved_posts WHERE post_id = $1 AND user_id = $2`,
      [postId, userId]
    );

    let saved = false;
    if (existing.rows.length > 0) {
      await db.query(`DELETE FROM feed_saved_posts WHERE post_id = $1 AND user_id = $2`, [postId, userId]);
      saved = false;
    } else {
      await db.query(
        `INSERT INTO feed_saved_posts (post_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [postId, userId]
      );
      saved = true;
    }

    res.json({ saved });
  } catch {
    res.status(500).json({ error: 'Erro ao salvar publicação.' });
  }
});

feedRouter.post('/posts/:id/poll-vote', async (req: Request, res: Response) => {
  try {
    const userId = req.userId!;
    const postId = String(req.params.id || '').trim();
    const optionId = stripUnsafeText(req.body?.optionId || '', 60);
    if (!optionId) return res.status(400).json({ error: 'Opção inválida.' });

    const postRes = await db.query(
      `SELECT id, user_id, audience, poll, deleted_at FROM feed_posts WHERE id = $1 LIMIT 1`,
      [postId]
    );
    const postRow = postRes.rows[0];
    if (!postRow || postRow.deleted_at || !postRow.poll) {
      return res.status(404).json({ error: 'Enquete não encontrada.' });
    }

    const validOptions = Array.isArray(postRow.poll.options)
      ? postRow.poll.options.map((o: any) => String(o.id))
      : [];
    if (!validOptions.includes(optionId)) {
      return res.status(400).json({ error: 'Opção não pertence à enquete.' });
    }

    await db.query(
      `INSERT INTO feed_poll_votes (post_id, user_id, option_id)
       VALUES ($1, $2, $3)
       ON CONFLICT (post_id, user_id) DO UPDATE SET option_id = EXCLUDED.option_id, created_at = NOW()`,
      [postId, userId, optionId]
    );

    const countsRes = await db.query(
      `SELECT option_id, COUNT(*)::int AS cnt FROM feed_poll_votes WHERE post_id = $1 GROUP BY option_id`,
      [postId]
    );
    const countsMap = new Map<string, number>();
    for (const row of countsRes.rows) {
      countsMap.set(String(row.option_id), Number(row.cnt || 0));
    }

    res.json({
      question: postRow.poll.question,
      options: postRow.poll.options.map((opt: any) => ({
        id: String(opt.id),
        label: String(opt.label),
        votes: countsMap.get(String(opt.id)) || 0,
      })),
      userVotedOptionId: optionId,
    });
  } catch {
    res.status(500).json({ error: 'Erro ao registrar voto na enquete.' });
  }
});

// ============================================================================
// COMMENTS: GET, POST, DELETE, LIKE, SAVE
// ============================================================================
feedRouter.get('/posts/:id/comments', async (req: Request, res: Response) => {
  try {
    const viewerId = req.userId!;
    const postId = String(req.params.id || '').trim();
    const sort = String(req.query.sort || 'oldest');

    const postRes = await db.query(
      `SELECT fp.*, COALESCE(u.is_private, FALSE) AS author_is_private
       FROM feed_posts fp
       JOIN users u ON u.id = fp.user_id
       WHERE fp.id = $1 AND fp.deleted_at IS NULL
       LIMIT 1`,
      [postId]
    );
    if (postRes.rows.length === 0) {
      return res.status(404).json({ error: 'Publicação não encontrada.' });
    }
    const postRow = postRes.rows[0];
    if (!(await canViewPost(viewerId, postRow))) {
      return res.status(403).json({ error: 'Sem permissão para ver comentários.' });
    }

    let orderClause = `fc.created_at ASC`;
    if (sort === 'newest') orderClause = `fc.created_at DESC`;
    else if (sort === 'top') orderClause = `fc.likes_count DESC, fc.created_at ASC`;

    const result = await db.query(
      `SELECT
         fc.*,
         u.name AS author_name,
         u.username AS author_username,
         u.avatar_url AS author_avatar_url,
         COALESCE(u.is_private, FALSE) AS author_is_private,
         COALESCE(s.is_pro, FALSE) AS author_is_pro,
         EXISTS(SELECT 1 FROM feed_comment_likes cl WHERE cl.comment_id = fc.id AND cl.user_id = $1) AS is_liked,
         EXISTS(SELECT 1 FROM feed_saved_comments sc WHERE sc.comment_id = fc.id AND sc.user_id = $1) AS is_saved
       FROM feed_comments fc
       JOIN users u ON u.id = fc.user_id
       LEFT JOIN settings s ON s.user_id = u.id
       WHERE fc.post_id = $2
         AND fc.deleted_at IS NULL
         AND u.status = 'active'
         AND NOT EXISTS (
           SELECT 1 FROM user_blocks b
           WHERE (b.blocker_id = $1 AND b.blocked_id = fc.user_id)
              OR (b.blocker_id = fc.user_id AND b.blocked_id = $1)
         )
       ORDER BY ${orderClause}
       LIMIT 200`,
      [viewerId, postId]
    );

    const comments = result.rows.map((r) => ({
      id: r.id,
      postId: r.post_id,
      userId: r.user_id,
      author: {
        id: r.user_id,
        name: r.author_name || 'Usuário',
        username: r.author_username || null,
        avatarUrl: r.author_avatar_url || null,
        isPro: Boolean(r.author_is_pro),
        isPrivate: Boolean(r.author_is_private),
      },
      parentCommentId: r.parent_comment_id || null,
      replyToUsername: r.reply_to_username || null,
      content: r.content,
      likesCount: Number(r.likes_count || 0),
      isLiked: Boolean(r.is_liked),
      isSaved: Boolean(r.is_saved),
      isOp: r.user_id === postRow.user_id,
      createdAt: new Date(r.created_at).toISOString(),
    }));

    res.json({ comments });
  } catch (err: any) {
    console.error('[Feed] GET comments error:', err?.message);
    res.status(500).json({ error: 'Falha ao carregar comentários.' });
  }
});

const createCommentSchema = z.object({
  content: z.string().min(1).max(700),
  parentCommentId: z.string().max(80).nullable().optional(),
  replyToUsername: z.string().max(60).nullable().optional(),
});

feedRouter.post('/posts/:id/comments', async (req: Request, res: Response) => {
  const client = await db.connect();
  try {
    const userId = req.userId!;
    const postId = String(req.params.id || '').trim();
    const parsed = createCommentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Comentário inválido.' });
    }

    const cleanContent = stripUnsafeText(parsed.data.content, 600);
    if (!cleanContent) {
      return res.status(400).json({ error: 'Escreva algo antes de enviar.' });
    }

    const postRes = await client.query(
      `SELECT fp.*, COALESCE(u.is_private, FALSE) AS author_is_private
       FROM feed_posts fp
       JOIN users u ON u.id = fp.user_id
       WHERE fp.id = $1 AND fp.deleted_at IS NULL
       LIMIT 1`,
      [postId]
    );
    const postRow = postRes.rows[0];
    if (!postRow || !(await canViewPost(userId, postRow))) {
      return res.status(404).json({ error: 'Publicação não encontrada ou indisponível.' });
    }

    let parentCommentId: string | null = parsed.data.parentCommentId
      ? stripUnsafeText(parsed.data.parentCommentId, 80)
      : null;

    if (parentCommentId) {
      const parentCheck = await client.query(
        `SELECT id FROM feed_comments WHERE id = $1 AND post_id = $2 AND deleted_at IS NULL LIMIT 1`,
        [parentCommentId, postId]
      );
      if (parentCheck.rows.length === 0) parentCommentId = null;
    }

    const replyToUsername = parsed.data.replyToUsername
      ? stripUnsafeText(parsed.data.replyToUsername.replace(/^@+/, ''), 50)
      : null;

    const commentId = `cmt-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;

    await client.query('BEGIN');
    await client.query(
      `INSERT INTO feed_comments (id, post_id, user_id, parent_comment_id, reply_to_username, content)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [commentId, postId, userId, parentCommentId, replyToUsername, cleanContent]
    );

    await client.query(
      `UPDATE feed_posts
       SET comments_count = (SELECT COUNT(*)::int FROM feed_comments WHERE post_id = $1 AND deleted_at IS NULL)
       WHERE id = $1`,
      [postId]
    );
    await client.query('COMMIT');

    await recalculatePostScores(postId);

    const createdRes = await client.query(
      `SELECT
         fc.*,
         u.name AS author_name,
         u.username AS author_username,
         u.avatar_url AS author_avatar_url,
         COALESCE(u.is_private, FALSE) AS author_is_private,
         COALESCE(s.is_pro, FALSE) AS author_is_pro
       FROM feed_comments fc
       JOIN users u ON u.id = fc.user_id
       LEFT JOIN settings s ON s.user_id = u.id
       WHERE fc.id = $1`,
      [commentId]
    );

    const r = createdRes.rows[0];
    const actorName = r.author_name || req.user?.name || 'Alguém';

    if (postRow.user_id !== userId) {
      await createFeedNotification({
        recipientId: postRow.user_id,
        actorId: userId,
        type: 'post_comment',
        category: 'comment',
        title: 'Novo comentário',
        message: `${actorName} comentou: "${cleanContent.slice(0, 70)}"`,
        postId,
        commentId,
      });
    }

    if (parentCommentId) {
      const parentRes = await db.query(
        `SELECT user_id FROM feed_comments WHERE id = $1 LIMIT 1`,
        [parentCommentId]
      );
      const parentOwnerId = parentRes.rows[0]?.user_id;
      if (parentOwnerId && parentOwnerId !== userId && parentOwnerId !== postRow.user_id) {
        await createFeedNotification({
          recipientId: parentOwnerId,
          actorId: userId,
          type: 'post_comment',
          category: 'comment',
          title: 'Nova resposta',
          message: `${actorName} respondeu: "${cleanContent.slice(0, 70)}"`,
          postId,
          commentId,
        });
      }
    }

    res.status(201).json({
      id: r.id,
      postId: r.post_id,
      userId: r.user_id,
      author: {
        id: r.user_id,
        name: r.author_name || 'Usuário',
        username: r.author_username || null,
        avatarUrl: r.author_avatar_url || null,
        isPro: Boolean(r.author_is_pro),
        isPrivate: Boolean(r.author_is_private),
      },
      parentCommentId: r.parent_comment_id || null,
      replyToUsername: r.reply_to_username || null,
      content: r.content,
      likesCount: 0,
      isLiked: false,
      isSaved: false,
      isOp: r.user_id === postRow.user_id,
      createdAt: new Date(r.created_at).toISOString(),
    });
  } catch (err: any) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('[Feed] POST comment error:', err?.message);
    res.status(500).json({ error: 'Falha ao enviar comentário.' });
  } finally {
    client.release();
  }
});

feedRouter.delete('/comments/:id', async (req: Request, res: Response) => {
  const client = await db.connect();
  try {
    const userId = req.userId!;
    const commentId = String(req.params.id || '').trim();

    await client.query('BEGIN');
    const deleted = await client.query(
      `DELETE FROM feed_comments WHERE id = $1 AND user_id = $2 RETURNING post_id`,
      [commentId, userId]
    );
    if (deleted.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Comentário não encontrado.' });
    }
    const postId = deleted.rows[0].post_id;
    await client.query(
      `UPDATE feed_posts
       SET comments_count = (SELECT COUNT(*)::int FROM feed_comments WHERE post_id = $1 AND deleted_at IS NULL)
       WHERE id = $1`,
      [postId]
    );
    await client.query('COMMIT');
    await recalculatePostScores(postId);
    res.json({ ok: true });
  } catch {
    await client.query('ROLLBACK').catch(() => {});
    res.status(500).json({ error: 'Erro ao remover comentário.' });
  } finally {
    client.release();
  }
});

feedRouter.post('/comments/:id/like', async (req: Request, res: Response) => {
  const client = await db.connect();
  try {
    const userId = req.userId!;
    const commentId = String(req.params.id || '').trim();

    await client.query('BEGIN');
    const existing = await client.query(
      `SELECT 1 FROM feed_comment_likes WHERE comment_id = $1 AND user_id = $2`,
      [commentId, userId]
    );

    let liked = false;
    if (existing.rows.length > 0) {
      await client.query(
        `DELETE FROM feed_comment_likes WHERE comment_id = $1 AND user_id = $2`,
        [commentId, userId]
      );
      liked = false;
    } else {
      await client.query(
        `INSERT INTO feed_comment_likes (comment_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [commentId, userId]
      );
      liked = true;
    }

    const updated = await client.query(
      `UPDATE feed_comments
       SET likes_count = (SELECT COUNT(*)::int FROM feed_comment_likes WHERE comment_id = $1)
       WHERE id = $1
       RETURNING likes_count, user_id, post_id, content`,
      [commentId]
    );
    await client.query('COMMIT');

    if (liked && updated.rows[0]?.user_id && updated.rows[0].user_id !== userId) {
      const actorName = req.user?.name || 'Alguém';
      await createFeedNotification({
        recipientId: updated.rows[0].user_id,
        actorId: userId,
        type: 'comment_like',
        category: 'like',
        title: 'Curtida no comentário',
        message: `${actorName} curtiu seu comentário: "${String(updated.rows[0].content || '').slice(0, 60)}"`,
        postId: updated.rows[0].post_id,
        commentId,
      });
    }

    res.json({
      liked,
      likesCount: Number(updated.rows[0]?.likes_count || 0),
    });
  } catch {
    await client.query('ROLLBACK').catch(() => {});
    res.status(500).json({ error: 'Erro ao curtir comentário.' });
  } finally {
    client.release();
  }
});

feedRouter.post('/comments/:id/save', async (req: Request, res: Response) => {
  try {
    const userId = req.userId!;
    const commentId = String(req.params.id || '').trim();

    const existing = await db.query(
      `SELECT 1 FROM feed_saved_comments WHERE comment_id = $1 AND user_id = $2`,
      [commentId, userId]
    );

    let saved = false;
    if (existing.rows.length > 0) {
      await db.query(
        `DELETE FROM feed_saved_comments WHERE comment_id = $1 AND user_id = $2`,
        [commentId, userId]
      );
      saved = false;
    } else {
      await db.query(
        `INSERT INTO feed_saved_comments (comment_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [commentId, userId]
      );
      saved = true;
    }

    res.json({ saved });
  } catch {
    res.status(500).json({ error: 'Erro ao salvar comentário.' });
  }
});

// ============================================================================
// MODERATION: REPORT & BLOCK
// ============================================================================
const reportSchema = z.object({
  targetType: z.enum(['post', 'comment', 'user']),
  targetId: z.string().min(1).max(100),
  reason: z.string().min(2).max(240),
});

feedRouter.post('/report', async (req: Request, res: Response) => {
  try {
    const reporterId = req.userId!;
    const parsed = reportSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Dados da denúncia inválidos.' });
    }

    const reportId = `rpt-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
    await db.query(
      `INSERT INTO content_reports (id, reporter_id, target_type, target_id, reason)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        reportId,
        reporterId,
        parsed.data.targetType,
        parsed.data.targetId,
        stripUnsafeText(parsed.data.reason, 240),
      ]
    );

    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Falha ao enviar denúncia.' });
  }
});

feedRouter.post('/block/:targetUserId', async (req: Request, res: Response) => {
  const client = await db.connect();
  try {
    const blockerId = req.userId!;
    const targetUserId = String(req.params.targetUserId || '').trim();
    if (!targetUserId || targetUserId === blockerId) {
      return res.status(400).json({ error: 'Usuário inválido.' });
    }

    await client.query('BEGIN');
    await client.query(
      `INSERT INTO user_blocks (blocker_id, blocked_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [blockerId, targetUserId]
    );
    await client.query(
      `DELETE FROM friendships
       WHERE (requester_id = $1 AND addressee_id = $2)
          OR (requester_id = $2 AND addressee_id = $1)`,
      [blockerId, targetUserId]
    );
    await client.query('COMMIT');
    res.json({ ok: true });
  } catch {
    await client.query('ROLLBACK').catch(() => {});
    res.status(500).json({ error: 'Falha ao bloquear usuário.' });
  } finally {
    client.release();
  }
});

feedRouter.delete('/block/:targetUserId', async (req: Request, res: Response) => {
  try {
    const blockerId = req.userId!;
    const targetUserId = String(req.params.targetUserId || '').trim();
    await db.query(`DELETE FROM user_blocks WHERE blocker_id = $1 AND blocked_id = $2`, [
      blockerId,
      targetUserId,
    ]);
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Falha ao desbloquear usuário.' });
  }
});

// GET /api/feed/moderation/history (Blocked users + submitted reports for authenticated user)
feedRouter.get('/moderation/history', async (req: Request, res: Response) => {
  try {
    const userId = req.userId!;
    const [blockedRes, reportsRes] = await Promise.all([
      db.query(
        `SELECT ub.blocked_id AS user_id, ub.created_at AS blocked_at,
                u.name, u.username, u.avatar_url
         FROM user_blocks ub
         JOIN users u ON u.id = ub.blocked_id
         WHERE ub.blocker_id = $1
         ORDER BY ub.created_at DESC`,
        [userId]
      ),
      db.query(
        `SELECT id, target_type, target_id, reason, status, created_at
         FROM content_reports
         WHERE reporter_id = $1
         ORDER BY created_at DESC
         LIMIT 50`,
        [userId]
      ),
    ]);

    res.json({
      blockedUsers: blockedRes.rows.map((r) => ({
        userId: r.user_id,
        name: r.name || 'Usuário',
        username: r.username || null,
        avatarUrl: r.avatar_url || null,
        blockedAt: new Date(r.blocked_at).toISOString(),
      })),
      reports: reportsRes.rows.map((r) => ({
        id: r.id,
        targetType: r.target_type,
        targetId: r.target_id,
        reason: r.reason,
        status: r.status || 'open',
        createdAt: new Date(r.created_at).toISOString(),
      })),
    });
  } catch (err: any) {
    console.error('[Feed] GET /moderation/history error:', err?.message);
    res.status(500).json({ error: 'Falha ao carregar histórico de moderação.' });
  }
});

// GET /api/feed/moderation/history (Blocked users + submitted reports for authenticated user)
feedRouter.get('/moderation/history', async (req: Request, res: Response) => {
  try {
    const userId = req.userId!;
    const [blockedRes, reportsRes] = await Promise.all([
      db.query(
        `SELECT ub.blocked_id AS user_id, ub.created_at AS blocked_at,
                u.name, u.username, u.avatar_url
         FROM user_blocks ub
         JOIN users u ON u.id = ub.blocked_id
         WHERE ub.blocker_id = $1
         ORDER BY ub.created_at DESC`,
        [userId]
      ),
      db.query(
        `SELECT id, target_type, target_id, reason, status, created_at
         FROM content_reports
         WHERE reporter_id = $1
         ORDER BY created_at DESC
         LIMIT 50`,
        [userId]
      ),
    ]);

    res.json({
      blockedUsers: blockedRes.rows.map((r) => ({
        userId: r.user_id,
        name: r.name || 'Usuário',
        username: r.username || null,
        avatarUrl: r.avatar_url || null,
        blockedAt: new Date(r.blocked_at).toISOString(),
      })),
      reports: reportsRes.rows.map((r) => ({
        id: r.id,
        targetType: r.target_type,
        targetId: r.target_id,
        reason: r.reason,
        status: r.status || 'open',
        createdAt: new Date(r.created_at).toISOString(),
      })),
    });
  } catch (err: any) {
    console.error('[Feed] GET /moderation/history error:', err?.message);
    res.status(500).json({ error: 'Falha ao carregar histórico de moderação.' });
  }
});

// ============================================================================
// OWN FEED ACTIVITY & MUTUAL FRIENDS (For ProfileView)
// ============================================================================
feedRouter.get('/my-activity', async (req: Request, res: Response) => {
  try {
    const userId = req.userId!;

    const [postsRes, savedRes, commentsRes, friendsRes, incomingRes] = await Promise.all([
      db.query(
        `SELECT
           fp.*,
           u.name AS author_name,
           u.username AS author_username,
           u.avatar_url AS author_avatar_url,
           COALESCE(u.is_private, FALSE) AS author_is_private,
           COALESCE(s.is_pro, FALSE) AS author_is_pro,
           EXISTS(SELECT 1 FROM feed_post_likes l WHERE l.post_id = fp.id AND l.user_id = $1) AS is_liked,
           EXISTS(SELECT 1 FROM feed_saved_posts sp WHERE sp.post_id = fp.id AND sp.user_id = $1) AS is_saved
         FROM feed_posts fp
         JOIN users u ON u.id = fp.user_id
         LEFT JOIN settings s ON s.user_id = u.id
         WHERE fp.user_id = $1 AND fp.deleted_at IS NULL
         ORDER BY fp.pinned_at DESC NULLS LAST, fp.created_at DESC
         LIMIT 40`,
        [userId]
      ),
      db.query(
        `SELECT
           fp.*,
           u.name AS author_name,
           u.username AS author_username,
           u.avatar_url AS author_avatar_url,
           COALESCE(u.is_private, FALSE) AS author_is_private,
           COALESCE(s.is_pro, FALSE) AS author_is_pro,
           EXISTS(SELECT 1 FROM feed_post_likes l WHERE l.post_id = fp.id AND l.user_id = $1) AS is_liked,
           TRUE AS is_saved
         FROM feed_saved_posts sp
         JOIN feed_posts fp ON fp.id = sp.post_id
         JOIN users u ON u.id = fp.user_id
         LEFT JOIN settings s ON s.user_id = u.id
         WHERE sp.user_id = $1
           AND fp.deleted_at IS NULL
           AND NOT EXISTS (
             SELECT 1 FROM user_blocks b
             WHERE (b.blocker_id = $1 AND b.blocked_id = fp.user_id)
                OR (b.blocker_id = fp.user_id AND b.blocked_id = $1)
           )
         ORDER BY sp.created_at DESC
         LIMIT 40`,
        [userId]
      ),
      db.query(
        `SELECT
           fc.*,
           u.name AS author_name,
           u.username AS author_username,
           u.avatar_url AS author_avatar_url,
           COALESCE(u.is_private, FALSE) AS author_is_private,
           COALESCE(s.is_pro, FALSE) AS author_is_pro,
           fp.content AS post_preview,
           fp.user_id AS post_owner_id,
           pu.name AS post_author_name,
           pu.username AS post_author_username,
           EXISTS(SELECT 1 FROM feed_comment_likes cl WHERE cl.comment_id = fc.id AND cl.user_id = $1) AS is_liked,
           EXISTS(SELECT 1 FROM feed_saved_comments sc WHERE sc.comment_id = fc.id AND sc.user_id = $1) AS is_saved
         FROM feed_comments fc
         JOIN users u ON u.id = fc.user_id
         LEFT JOIN settings s ON s.user_id = u.id
         JOIN feed_posts fp ON fp.id = fc.post_id
         JOIN users pu ON pu.id = fp.user_id
         WHERE fc.user_id = $1 AND fc.deleted_at IS NULL AND fp.deleted_at IS NULL
         ORDER BY fc.created_at DESC
         LIMIT 40`,
        [userId]
      ),
      db.query(
        `SELECT
           f.id AS friendship_id,
           f.created_at,
           u.id AS user_id,
           u.name,
           u.username,
           u.avatar_url
         FROM friendships f
         JOIN users u ON u.id = CASE WHEN f.requester_id = $1 THEN f.addressee_id ELSE f.requester_id END
         WHERE f.status = 'accepted'
           AND (f.requester_id = $1 OR f.addressee_id = $1)
           AND NOT EXISTS (
             SELECT 1 FROM user_blocks b
             WHERE (b.blocker_id = $1 AND b.blocked_id = u.id)
                OR (b.blocker_id = u.id AND b.blocked_id = $1)
           )
         ORDER BY f.updated_at DESC`,
        [userId]
      ),
      db.query(
        `SELECT
           f.id AS friendship_id,
           f.created_at,
           u.id AS user_id,
           u.name,
           u.username,
           u.avatar_url
         FROM friendships f
         JOIN users u ON u.id = f.requester_id
         WHERE f.status = 'pending'
           AND f.addressee_id = $1
           AND NOT EXISTS (
             SELECT 1 FROM user_blocks b
             WHERE (b.blocker_id = $1 AND b.blocked_id = u.id)
                OR (b.blocker_id = u.id AND b.blocked_id = $1)
           )
         ORDER BY f.created_at DESC`,
        [userId]
      ),
    ]);

    const [posts, savedPosts] = await Promise.all([
      hydratePosts(userId, postsRes.rows),
      hydratePosts(userId, savedRes.rows),
    ]);

    const comments = commentsRes.rows.map((r) => ({
      id: r.id,
      postId: r.post_id,
      userId: r.user_id,
      author: {
        id: r.user_id,
        name: r.author_name || 'Usuário',
        username: r.author_username || null,
        avatarUrl: r.author_avatar_url || null,
        isPro: Boolean(r.author_is_pro),
        isPrivate: Boolean(r.author_is_private),
      },
      parentCommentId: r.parent_comment_id || null,
      replyToUsername: r.reply_to_username || null,
      content: r.content,
      likesCount: Number(r.likes_count || 0),
      isLiked: Boolean(r.is_liked),
      isSaved: Boolean(r.is_saved),
      isOp: r.user_id === r.post_owner_id,
      createdAt: new Date(r.created_at).toISOString(),
      postPreview: r.post_preview || '',
      postAuthorName: r.post_author_name || 'Usuário',
      postAuthorUsername: r.post_author_username || null,
    }));

    const seenFriendIds = new Set<string>();
    const friends = friendsRes.rows
      .filter((r) => {
        if (!r.user_id || seenFriendIds.has(r.user_id)) return false;
        seenFriendIds.add(r.user_id);
        return true;
      })
      .map((r) => ({
        friendshipId: r.friendship_id,
        userId: r.user_id,
        name: r.name || 'Usuário',
        username: r.username || null,
        avatarUrl: r.avatar_url || null,
        status: 'accepted' as const,
        createdAt: new Date(r.created_at).toISOString(),
      }));

    const seenRequestIds = new Set<string>();
    const incomingRequests = incomingRes.rows
      .filter((r) => {
        if (!r.user_id || seenRequestIds.has(r.user_id)) return false;
        seenRequestIds.add(r.user_id);
        return true;
      })
      .map((r) => ({
        friendshipId: r.friendship_id,
        userId: r.user_id,
        name: r.name || 'Usuário',
        username: r.username || null,
        avatarUrl: r.avatar_url || null,
        status: 'pending_received' as const,
        createdAt: new Date(r.created_at).toISOString(),
      }));

    res.json({ posts, comments, savedPosts, friends, incomingRequests });
  } catch (err: any) {
    console.error('[Feed] GET /my-activity error:', err?.message);
    res.status(500).json({ error: 'Falha ao carregar atividade no Feed.' });
  }
});

// ============================================================================
// PUBLIC PROFILE & MUTUAL FRIENDSHIP REQUESTS
// ============================================================================
feedRouter.get('/users/:id/profile', async (req: Request, res: Response) => {
  try {
    const viewerId = req.userId!;
    const targetId = String(req.params.id || '').trim();
    if (!targetId) return res.status(400).json({ error: 'Usuário inválido.' });

    if (await isBlockedBetween(viewerId, targetId)) {
      return res.status(403).json({ error: 'Perfil indisponível.' });
    }

    const userRes = await db.query(
      `SELECT u.id, u.name, u.username, u.bio, u.avatar_url, u.banner_url,
              COALESCE(u.is_private, FALSE) AS is_private,
              u.social_links, u.daily_mood, u.profile_music,
              COALESCE(s.is_pro, FALSE) AS is_pro
       FROM users u
       LEFT JOIN settings s ON s.user_id = u.id
       WHERE u.id = $1 AND u.status = 'active'
       LIMIT 1`,
      [targetId]
    );

    if (userRes.rows.length === 0) {
      return res.status(404).json({ error: 'Usuário não encontrado.' });
    }

    const u = userRes.rows[0];
    const isSelf = viewerId === targetId;
    const friendshipStatus = await getMutualFriendshipStatus(viewerId, targetId);
    const canViewPrivateContent = !Boolean(u.is_private) || isSelf || friendshipStatus === 'accepted';

    let socialLinks: any[] = [];
    if (Array.isArray(u.social_links)) socialLinks = u.social_links;
    else if (typeof u.social_links === 'string') {
      try {
        const parsed = JSON.parse(u.social_links);
        if (Array.isArray(parsed)) socialLinks = parsed;
      } catch {}
    }

    const audienceCheck =
      isSelf || friendshipStatus === 'accepted'
        ? `TRUE`
        : `fp.audience = 'everyone'`;

    // Strictly return ONLY collections explicitly marked public OR published in visible Global Feed posts
    const publicCollectionCondition = `
      c.user_id = $1
      AND c.parent_id IS NULL
      AND (
        COALESCE(c.is_public, FALSE) = TRUE
        OR EXISTS (
          SELECT 1 FROM feed_posts fp
          WHERE fp.user_id = $1
            AND fp.deleted_at IS NULL
            AND fp.linked_collection->>'id' = c.id
            AND ${audienceCheck}
        )
      )
    `;

    const countsRes = await db.query(
      `SELECT
         (SELECT COUNT(*)::int FROM collections c WHERE ${publicCollectionCondition}) AS collections_count,
         (SELECT COUNT(*)::int FROM feed_posts WHERE user_id = $1 AND deleted_at IS NULL) AS posts_count,
         (SELECT COUNT(*)::int FROM feed_comments WHERE user_id = $1 AND deleted_at IS NULL) AS comments_count,
         (SELECT COUNT(*)::int FROM friendships f
           WHERE f.status = 'accepted'
             AND (f.requester_id = $1 OR f.addressee_id = $1)
             AND NOT EXISTS (
               SELECT 1 FROM user_blocks b
               WHERE (b.blocker_id = $1 AND b.blocked_id = CASE WHEN f.requester_id = $1 THEN f.addressee_id ELSE f.requester_id END)
                  OR (b.blocker_id = CASE WHEN f.requester_id = $1 THEN f.addressee_id ELSE f.requester_id END AND b.blocked_id = $1)
             )) AS friends_count`,
      [targetId]
    );
    const counts = countsRes.rows[0] || {};

    let collections: any[] = [];
    let posts: any[] = [];
    let comments: any[] = [];

    if (canViewPrivateContent) {
      const [colsRes, postsRes, commentsRes] = await Promise.all([
        db.query(
          `SELECT c.id, c.name, c.color, c.icon, c.paper_sticker, c.parent_id, c.is_public, c.created_at, c.updated_at
           FROM collections c
           WHERE ${publicCollectionCondition}
           ORDER BY c.created_at DESC
           LIMIT 24`,
          [targetId]
        ),
        db.query(
          `SELECT
             fp.*,
             u.name AS author_name,
             u.username AS author_username,
             u.avatar_url AS author_avatar_url,
             COALESCE(u.is_private, FALSE) AS author_is_private,
             COALESCE(s.is_pro, FALSE) AS author_is_pro,
             EXISTS(SELECT 1 FROM feed_post_likes l WHERE l.post_id = fp.id AND l.user_id = $1) AS is_liked,
             EXISTS(SELECT 1 FROM feed_saved_posts sp WHERE sp.post_id = fp.id AND sp.user_id = $1) AS is_saved
           FROM feed_posts fp
           JOIN users u ON u.id = fp.user_id
           LEFT JOIN settings s ON s.user_id = u.id
           WHERE fp.user_id = $2
             AND fp.deleted_at IS NULL
             AND ${audienceCheck}
           ORDER BY fp.pinned_at DESC NULLS LAST, fp.created_at DESC
           LIMIT 30`,
          [viewerId, targetId]
        ),
        db.query(
          `SELECT
             fc.*,
             u.name AS author_name,
             u.username AS author_username,
             u.avatar_url AS author_avatar_url,
             COALESCE(u.is_private, FALSE) AS author_is_private,
             COALESCE(s.is_pro, FALSE) AS author_is_pro,
             fp.content AS post_preview,
             fp.user_id AS post_owner_id,
             EXISTS(SELECT 1 FROM feed_comment_likes cl WHERE cl.comment_id = fc.id AND cl.user_id = $1) AS is_liked,
             EXISTS(SELECT 1 FROM feed_saved_comments sc WHERE sc.comment_id = fc.id AND sc.user_id = $1) AS is_saved
           FROM feed_comments fc
           JOIN users u ON u.id = fc.user_id
           LEFT JOIN settings s ON s.user_id = u.id
           JOIN feed_posts fp ON fp.id = fc.post_id
           JOIN users pu ON pu.id = fp.user_id
           WHERE fc.user_id = $2
             AND fc.deleted_at IS NULL
             AND fp.deleted_at IS NULL
             AND (
               fp.user_id = $1
               OR (COALESCE(pu.is_private, FALSE) = FALSE AND fp.audience = 'everyone')
               OR EXISTS (
                 SELECT 1 FROM friendships f
                 WHERE f.status = 'accepted'
                   AND ((f.requester_id = $1 AND f.addressee_id = fp.user_id) OR (f.addressee_id = $1 AND f.requester_id = fp.user_id))
               )
             )
           ORDER BY fc.created_at DESC
           LIMIT 30`,
          [viewerId, targetId]
        ),
      ]);

      collections = colsRes.rows.map((c) => ({
        id: c.id,
        name: c.name,
        color: c.color,
        icon: c.icon,
        paperSticker: c.paper_sticker || undefined,
        parentId: c.parent_id || undefined,
        isPublic: Boolean(c.is_public),
        createdAt: new Date(c.created_at).toISOString(),
        updatedAt: new Date(c.updated_at).toISOString(),
      }));

      posts = await hydratePosts(viewerId, postsRes.rows);
      comments = commentsRes.rows.map((r) => ({
        id: r.id,
        postId: r.post_id,
        userId: r.user_id,
        author: {
          id: r.user_id,
          name: r.author_name || 'Usuário',
          username: r.author_username || null,
          avatarUrl: r.author_avatar_url || null,
          isPro: Boolean(r.author_is_pro),
          isPrivate: Boolean(r.author_is_private),
        },
        parentCommentId: r.parent_comment_id || null,
        replyToUsername: r.reply_to_username || null,
        content: r.content,
        likesCount: Number(r.likes_count || 0),
        isLiked: Boolean(r.is_liked),
        isSaved: Boolean(r.is_saved),
        isOp: r.user_id === r.post_owner_id,
        createdAt: new Date(r.created_at).toISOString(),
        postPreview: r.post_preview || '',
      }));
    }

    const dailyMood =
      u.daily_mood && typeof u.daily_mood === 'object' && typeof u.daily_mood.mood === 'string'
        ? {
            mood: u.daily_mood.mood,
            thought: typeof u.daily_mood.thought === 'string' ? u.daily_mood.thought : '',
            updatedAt: u.daily_mood.updatedAt || new Date().toISOString(),
          }
        : null;

    const profileMusic = normalizeProfileMusicRow(u.profile_music);

    res.json({
      id: u.id,
      name: u.name,
      username: u.username || null,
      bio: u.bio || null,
      avatarUrl: u.avatar_url || null,
      bannerUrl: u.banner_url || null,
      isPrivate: Boolean(u.is_private),
      isPro: Boolean(u.is_pro),
      socialLinks,
      dailyMood,
      profileMusic,
      friendsCount: Number(counts.friends_count || 0),
      friendshipStatus,
      isBlocked: false,
      collectionsCount: canViewPrivateContent ? collections.length : Number(counts.collections_count || 0),
      postsCount: Number(counts.posts_count || 0),
      commentsCount: Number(counts.comments_count || 0),
      collections,
      posts,
      comments,
    });
  } catch (err: any) {
    console.error('[Feed] GET public profile error:', err?.message);
    res.status(500).json({ error: 'Falha ao carregar perfil.' });
  }
});

feedRouter.post('/friends/request/:targetUserId', async (req: Request, res: Response) => {
  try {
    const requesterId = req.userId!;
    const targetUserId = String(req.params.targetUserId || '').trim();
    if (!targetUserId || targetUserId === requesterId) {
      return res.status(400).json({ error: 'Usuário inválido.' });
    }
    if (await isBlockedBetween(requesterId, targetUserId)) {
      return res.status(403).json({ error: 'Não é possível adicionar este usuário.' });
    }

    const actorName = req.user?.name || 'Alguém';

    const existing = await db.query(
      `SELECT id, requester_id, addressee_id, status
       FROM friendships
       WHERE (requester_id = $1 AND addressee_id = $2)
          OR (requester_id = $2 AND addressee_id = $1)
       LIMIT 1`,
      [requesterId, targetUserId]
    );

    if (existing.rows.length > 0) {
      const row = existing.rows[0];
      if (row.status === 'accepted') {
        return res.json({ status: 'accepted' });
      }
      if (row.requester_id === targetUserId) {
        // Mutual request! Auto-accept
        await db.query(
          `UPDATE friendships SET status = 'accepted', updated_at = NOW() WHERE id = $1`,
          [row.id]
        );
        await createFeedNotification({
          recipientId: targetUserId,
          actorId: requesterId,
          type: 'friend_accepted',
          category: 'friendship',
          title: 'Amizade confirmada',
          message: `${actorName} aceitou seu pedido de amizade`,
          friendshipId: row.id,
        });
        sendRealtimeEvent(targetUserId, {
          type: 'friendship:updated',
          payload: { userId: requesterId, status: 'accepted' },
        });
        sendRealtimeEvent(requesterId, {
          type: 'friendship:updated',
          payload: { userId: targetUserId, status: 'accepted' },
        });
        return res.json({ status: 'accepted' });
      }
      return res.json({ status: 'pending_sent' });
    }

    const friendshipId = `fr-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
    await db.query(
      `INSERT INTO friendships (id, requester_id, addressee_id, status)
       VALUES ($1, $2, $3, 'pending')`,
      [friendshipId, requesterId, targetUserId]
    );

    await createFeedNotification({
      recipientId: targetUserId,
      actorId: requesterId,
      type: 'friend_request',
      category: 'friendship',
      title: 'Nova solicitação de amizade',
      message: `${actorName} enviou um pedido de amizade`,
      friendshipId,
    });
    sendRealtimeEvent(targetUserId, {
      type: 'friendship:updated',
      payload: { userId: requesterId, status: 'pending_received' },
    });

    res.json({ status: 'pending_sent' });
  } catch {
    res.status(500).json({ error: 'Falha ao enviar solicitação de amizade.' });
  }
});

feedRouter.post('/friends/accept/:targetUserId', async (req: Request, res: Response) => {
  try {
    const addresseeId = req.userId!;
    const requesterId = String(req.params.targetUserId || '').trim();
    if (!requesterId || requesterId === addresseeId) {
      return res.status(400).json({ error: 'Usuário inválido.' });
    }

    const updated = await db.query(
      `UPDATE friendships
       SET status = 'accepted', updated_at = NOW()
       WHERE requester_id = $1 AND addressee_id = $2
       RETURNING id`,
      [requesterId, addresseeId]
    );

    if (updated.rows.length === 0) {
      return res.status(404).json({ error: 'Solicitação não encontrada.' });
    }

    const friendshipId = updated.rows[0].id;
    const actorName = req.user?.name || 'Alguém';

    await createFeedNotification({
      recipientId: requesterId,
      actorId: addresseeId,
      type: 'friend_accepted',
      category: 'friendship',
      title: 'Amizade confirmada',
      message: `${actorName} aceitou seu pedido de amizade`,
      friendshipId,
    });

    sendRealtimeEvent(requesterId, {
      type: 'friendship:updated',
      payload: { userId: addresseeId, status: 'accepted' },
    });
    sendRealtimeEvent(addresseeId, {
      type: 'friendship:updated',
      payload: { userId: requesterId, status: 'accepted' },
    });

    res.json({ status: 'accepted' });
  } catch {
    res.status(500).json({ error: 'Falha ao aceitar solicitação de amizade.' });
  }
});

feedRouter.delete('/friends/:targetUserId', async (req: Request, res: Response) => {
  try {
    const userId = req.userId!;
    const targetUserId = String(req.params.targetUserId || '').trim();
    await db.query(
      `DELETE FROM friendships
       WHERE (requester_id = $1 AND addressee_id = $2)
          OR (requester_id = $2 AND addressee_id = $1)`,
      [userId, targetUserId]
    );
    sendRealtimeEvent(targetUserId, {
      type: 'friendship:updated',
      payload: { userId, status: 'none' },
    });
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Falha ao atualizar amizade.' });
  }
});

// ============================================================================
// FEED NOTIFICATIONS
// ============================================================================
feedRouter.get('/notifications', async (req: Request, res: Response) => {
  try {
    const userId = req.userId!;
    const filter = String(req.query.filter || 'all');

    let catCondition = `n.category IN ('friendship', 'comment', 'like')`;
    if (filter === 'comments') {
      catCondition = `n.category = 'comment'`;
    } else if (filter === 'likes') {
      catCondition = `n.category = 'like'`;
    }

    const [rowsRes, unreadRes] = await Promise.all([
      db.query(
        `SELECT n.*,
                au.name AS actor_name,
                au.username AS actor_username,
                au.avatar_url AS actor_avatar_url,
                fp.content AS post_preview,
                (
                  SELECT CASE
                    WHEN f.status = 'accepted' THEN 'accepted'
                    WHEN f.requester_id = $1 THEN 'pending_sent'
                    ELSE 'pending_received'
                  END
                  FROM friendships f
                  WHERE (f.requester_id = $1 AND f.addressee_id = n.actor_id)
                     OR (f.addressee_id = $1 AND f.requester_id = n.actor_id)
                  LIMIT 1
                ) AS friendship_status
         FROM notifications n
         LEFT JOIN users au ON au.id = n.actor_id
         LEFT JOIN feed_posts fp ON fp.id = n.post_id
         WHERE n.user_id = $1
           AND ${catCondition}
           AND (
             n.actor_id IS NULL
             OR NOT EXISTS (
               SELECT 1 FROM user_blocks b
               WHERE (b.blocker_id = $1 AND b.blocked_id = n.actor_id)
                  OR (b.blocker_id = n.actor_id AND b.blocked_id = $1)
             )
           )
         ORDER BY n.created_at DESC
         LIMIT 80`,
        [userId]
      ),
      db.query(
        `SELECT COUNT(*)::int AS cnt
         FROM notifications
         WHERE user_id = $1
           AND read_at IS NULL
           AND category IN ('friendship', 'comment', 'like')`,
        [userId]
      ),
    ]);

    const notifications = rowsRes.rows.map((r) => ({
      id: r.id,
      type: r.type,
      category: r.category,
      title: r.title,
      message: r.message,
      postId: r.post_id || null,
      commentId: r.comment_id || null,
      friendshipId: r.friendship_id || null,
      friendshipStatus: r.friendship_status || 'none',
      postPreview: r.post_preview || null,
      actor: r.actor_id
        ? {
            id: r.actor_id,
            name: r.actor_name || 'Usuário',
            username: r.actor_username || null,
            avatarUrl: r.actor_avatar_url || null,
          }
        : null,
      readAt: r.read_at ? new Date(r.read_at).toISOString() : null,
      createdAt: new Date(r.created_at).toISOString(),
    }));

    res.json({
      notifications,
      unreadCount: Number(unreadRes.rows[0]?.cnt || 0),
    });
  } catch (err: any) {
    console.error('[Feed] GET /notifications error:', err?.message);
    res.status(500).json({ error: 'Falha ao carregar notificações.' });
  }
});

feedRouter.post('/notifications/:id/read', async (req: Request, res: Response) => {
  try {
    const ok = await db.markNotificationRead(req.userId!, String(req.params.id || '').trim());
    res.json({ ok });
  } catch {
    res.status(500).json({ error: 'Falha ao marcar notificação como lida.' });
  }
});

feedRouter.post('/notifications/read-all', async (req: Request, res: Response) => {
  try {
    const updatedCount = await db.markAllNotificationsRead(req.userId!);
    res.json({ ok: true, updatedCount });
  } catch {
    res.status(500).json({ error: 'Falha ao marcar notificações como lidas.' });
  }
});

// ============================================================================
// PRIVATE CHAT (MUTUAL FRIENDS ONLY + DB TRIGGER ENFORCED)
// ============================================================================
function orderedPair(user1: string, user2: string): [string, string] {
  return user1 < user2 ? [user1, user2] : [user2, user1];
}

async function getOrCreatePrivateConversation(user1: string, user2: string) {
  const [userA, userB] = orderedPair(user1, user2);
  const existing = await db.query(
    `SELECT * FROM private_conversations WHERE user_a = $1 AND user_b = $2 LIMIT 1`,
    [userA, userB]
  );
  if (existing.rows.length > 0) return existing.rows[0];

  const convId = `conv-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
  const inserted = await db.query(
    `INSERT INTO private_conversations (id, user_a, user_b, wallpaper_id, streak_days)
     VALUES ($1, $2, $3, 'hearts-cream', 0)
     ON CONFLICT (user_a, user_b) DO UPDATE SET updated_at = private_conversations.updated_at
     RETURNING *`,
    [convId, userA, userB]
  );
  return inserted.rows[0];
}

feedRouter.get('/chat/conversations', async (req: Request, res: Response) => {
  try {
    const userId = req.userId!;

    const resRows = await db.query(
      `SELECT
         u.id AS friend_id,
         u.name AS friend_name,
         u.username AS friend_username,
         u.avatar_url AS friend_avatar_url,
         COALESCE(s.is_pro, FALSE) AS friend_is_pro,
         f.updated_at AS friendship_updated_at,
         c.id AS conversation_id,
         COALESCE(c.wallpaper_id, 'hearts-cream') AS wallpaper_id,
         COALESCE(c.streak_days, 0) AS streak_days,
         c.last_message_at,
         c.last_message_preview,
         (
           SELECT COUNT(*)::int FROM private_messages pm
           WHERE pm.recipient_id = $1 AND pm.sender_id = u.id AND pm.read_at IS NULL
         ) AS unread_count
       FROM friendships f
       JOIN users u ON u.id = CASE WHEN f.requester_id = $1 THEN f.addressee_id ELSE f.requester_id END
       LEFT JOIN settings s ON s.user_id = u.id
       LEFT JOIN private_conversations c
         ON c.user_a = LEAST($1, u.id)
        AND c.user_b = GREATEST($1, u.id)
       WHERE f.status = 'accepted'
         AND (f.requester_id = $1 OR f.addressee_id = $1)
         AND u.status = 'active'
         AND NOT EXISTS (
           SELECT 1 FROM user_blocks b
           WHERE (b.blocker_id = $1 AND b.blocked_id = u.id)
              OR (b.blocker_id = u.id AND b.blocked_id = $1)
         )
       ORDER BY COALESCE(c.last_message_at, f.updated_at) DESC`,
      [userId]
    );

    const seenConvFriendIds = new Set<string>();
    const conversations = resRows.rows
      .filter((r) => {
        if (!r.friend_id || seenConvFriendIds.has(r.friend_id)) return false;
        seenConvFriendIds.add(r.friend_id);
        return true;
      })
      .map((r) => ({
        conversationId: r.conversation_id || null,
        friend: {
          id: r.friend_id,
          name: r.friend_name || 'Amigo',
          username: r.friend_username || null,
          avatarUrl: r.friend_avatar_url || null,
          isPro: Boolean(r.friend_is_pro),
        },
        wallpaperId: r.wallpaper_id || 'hearts-cream',
        streakDays: Number(r.streak_days || 0),
        lastMessageAt: r.last_message_at ? new Date(r.last_message_at).toISOString() : null,
        lastMessagePreview: r.last_message_preview || null,
        unreadCount: Number(r.unread_count || 0),
        friendshipSince: r.friendship_updated_at ? new Date(r.friendship_updated_at).toISOString() : null,
      }));

    const totalUnread = conversations.reduce((acc, c) => acc + c.unreadCount, 0);
    res.json({ conversations, totalUnread });
  } catch (err: any) {
    console.error('[Feed] GET /chat/conversations error:', err?.message);
    res.status(500).json({ error: 'Falha ao carregar mensagens.' });
  }
});

feedRouter.get('/chat/conversations/:friendId/messages', async (req: Request, res: Response) => {
  try {
    const userId = req.userId!;
    const friendId = String(req.params.friendId || '').trim();
    if (!friendId || friendId === userId) {
      return res.status(400).json({ error: 'Amigo inválido.' });
    }

    if (await isBlockedBetween(userId, friendId)) {
      return res.status(403).json({ error: 'Conversa indisponível.' });
    }

    const friendshipStatus = await getMutualFriendshipStatus(userId, friendId);
    if (friendshipStatus !== 'accepted') {
      return res.status(403).json({ error: 'Só amigos mútuos podem trocar mensagens privadas.' });
    }

    const friendRes = await db.query(
      `SELECT u.id, u.name, u.username, u.avatar_url, COALESCE(s.is_pro, FALSE) AS is_pro
       FROM users u
       LEFT JOIN settings s ON s.user_id = u.id
       WHERE u.id = $1 AND u.status = 'active'
       LIMIT 1`,
      [friendId]
    );
    if (friendRes.rows.length === 0) {
      return res.status(404).json({ error: 'Usuário não encontrado.' });
    }
    const f = friendRes.rows[0];

    const conv = await getOrCreatePrivateConversation(userId, friendId);

    const marked = await db.query(
      `UPDATE private_messages
       SET read_at = NOW()
       WHERE conversation_id = $1 AND recipient_id = $2 AND read_at IS NULL
       RETURNING id`,
      [conv.id, userId]
    );

    if (marked.rows.length > 0) {
      sendRealtimeEvent(friendId, {
        type: 'chat:read',
        payload: { conversationId: conv.id, readerId: userId },
      });
    }

    const messagesRes = await db.query(
      `SELECT * FROM private_messages
       WHERE conversation_id = $1
       ORDER BY created_at ASC
       LIMIT 120`,
      [conv.id]
    );

    const messages = messagesRes.rows.map((m) => ({
      id: m.id,
      conversationId: m.conversation_id,
      senderId: m.sender_id,
      recipientId: m.recipient_id,
      content: m.content || '',
      attachment: m.attachment_json || null,
      readAt: m.read_at ? new Date(m.read_at).toISOString() : null,
      createdAt: new Date(m.created_at).toISOString(),
    }));

    res.json({
      conversation: {
        id: conv.id,
        wallpaperId: conv.wallpaper_id || 'hearts-cream',
        streakDays: Number(conv.streak_days || 0),
        lastMessageAt: conv.last_message_at ? new Date(conv.last_message_at).toISOString() : null,
      },
      friend: {
        id: f.id,
        name: f.name || 'Amigo',
        username: f.username || null,
        avatarUrl: f.avatar_url || null,
        isPro: Boolean(f.is_pro),
      },
      messages,
    });
  } catch (err: any) {
    console.error('[Feed] GET /chat/messages error:', err?.message);
    res.status(500).json({ error: 'Falha ao abrir conversa.' });
  }
});

const sendPrivateMessageSchema = z.object({
  content: z.string().max(1200).optional().default(''),
  attachment: z.any().optional().nullable(),
});

function sanitizeChatAttachment(raw: any) {
  if (!raw || typeof raw !== 'object') return null;
  if (raw.type === 'image' && isSafeMediaSource(raw.url)) {
    return {
      type: 'image',
      url: String(raw.url).trim(),
      title: stripUnsafeText(raw.title || 'Imagem', 120),
    };
  }
  if (raw.type === 'link' && isSafeHttpUrl(raw.url)) {
    const url = String(raw.url).trim().slice(0, 1000);
    const ytId = extractYouTubeVideoId(url);
    return {
      type: 'link',
      url,
      title: stripUnsafeText(raw.title || (ytId ? 'Vídeo no YouTube' : 'Link'), 160),
      imageUrl: ytId
        ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`
        : isSafeHttpUrl(raw.imageUrl)
        ? String(raw.imageUrl).slice(0, 1000)
        : undefined,
      isVideo: Boolean(ytId),
    };
  }
  if (raw.type === 'music') {
    const cleanMusic = sanitizeProfileMusicPayload(raw.music ?? raw);
    if (!cleanMusic) return null;
    return {
      type: 'music',
      title: cleanMusic.title,
      url: cleanMusic.audioUrl || undefined,
      music: cleanMusic,
    };
  }
  return null;
}

feedRouter.post('/chat/conversations/:friendId/messages', async (req: Request, res: Response) => {
  try {
    const senderId = req.userId!;
    const recipientId = String(req.params.friendId || '').trim();
    if (!recipientId || recipientId === senderId) {
      return res.status(400).json({ error: 'Destinatário inválido.' });
    }

    if (await isBlockedBetween(senderId, recipientId)) {
      return res.status(403).json({ error: 'Conversa indisponível.' });
    }
    if ((await getMutualFriendshipStatus(senderId, recipientId)) !== 'accepted') {
      return res.status(403).json({ error: 'Apenas amigos aceitos podem enviar mensagens.' });
    }

    const parsed = sendPrivateMessageSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Mensagem inválida.' });
    }

    const cleanContent = stripUnsafeText(parsed.data.content || '', 1000);
    const cleanAttachment = sanitizeChatAttachment(parsed.data.attachment);

    if (!cleanContent && !cleanAttachment) {
      return res.status(400).json({ error: 'Digite uma mensagem para enviar.' });
    }

    const conv = await getOrCreatePrivateConversation(senderId, recipientId);
    const msgId = `msg-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;

    const inserted = await db.query(
      `INSERT INTO private_messages (id, conversation_id, sender_id, recipient_id, content, attachment_json)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb)
       RETURNING *`,
      [
        msgId,
        conv.id,
        senderId,
        recipientId,
        cleanContent,
        cleanAttachment ? JSON.stringify(cleanAttachment) : null,
      ]
    );

    const preview =
      cleanContent.slice(0, 90) ||
      (cleanAttachment?.type === 'image'
        ? 'Enviou uma foto'
        : cleanAttachment?.type === 'music'
        ? 'Enviou uma música 💽'
        : 'Compartilhou um link');

    const convUpdate = await db.query(
      `UPDATE private_conversations
       SET last_message_at = NOW(),
           last_message_preview = $2,
           updated_at = NOW(),
           streak_days = CASE
             WHEN last_streak_date IS NULL THEN 1
             WHEN last_streak_date = CURRENT_DATE THEN GREATEST(streak_days, 1)
             WHEN last_streak_date = (CURRENT_DATE - INTERVAL '1 day')::date THEN streak_days + 1
             ELSE 1
           END,
           last_streak_date = CURRENT_DATE
       WHERE id = $1
       RETURNING streak_days`,
      [conv.id, preview]
    );

    const row = inserted.rows[0];
    const messageDto = {
      id: row.id,
      conversationId: row.conversation_id,
      senderId: row.sender_id,
      recipientId: row.recipient_id,
      content: row.content || '',
      attachment: row.attachment_json || null,
      readAt: null,
      createdAt: new Date(row.created_at).toISOString(),
    };

    const streakDays = Number(convUpdate.rows[0]?.streak_days || conv.streak_days || 1);
    const senderInfo = {
      id: senderId,
      name: req.user?.name || 'Amigo',
      avatarUrl: req.user?.avatarUrl || null,
    };

    sendRealtimeEvent(recipientId, {
      type: 'chat:message',
      payload: {
        message: messageDto,
        sender: senderInfo,
        streakDays,
      },
    });
    sendRealtimeEvent(senderId, {
      type: 'chat:message',
      payload: {
        message: messageDto,
        sender: senderInfo,
        streakDays,
      },
    });

    res.status(201).json({ message: messageDto, streakDays });
  } catch (err: any) {
    if (err?.code === '42501') {
      return res.status(403).json({ error: 'Apenas amigos aceitos podem trocar mensagens privadas.' });
    }
    console.error('[Feed] POST /chat/messages error:', err?.message);
    res.status(500).json({ error: 'Falha ao enviar mensagem.' });
  }
});

feedRouter.patch('/chat/conversations/:friendId/wallpaper', async (req: Request, res: Response) => {
  try {
    const userId = req.userId!;
    const friendId = String(req.params.friendId || '').trim();
    const wallpaperId = String(req.body?.wallpaperId || '').trim();

    if (!ALLOWED_CHAT_WALLPAPERS.has(wallpaperId)) {
      return res.status(400).json({ error: 'Papel de parede inválido.' });
    }
    if (await isBlockedBetween(userId, friendId)) {
      return res.status(403).json({ error: 'Conversa indisponível.' });
    }
    if ((await getMutualFriendshipStatus(userId, friendId)) !== 'accepted') {
      return res.status(403).json({ error: 'Ação permitida apenas entre amigos.' });
    }

    const conv = await getOrCreatePrivateConversation(userId, friendId);
    await db.query(
      `UPDATE private_conversations SET wallpaper_id = $2, updated_at = NOW() WHERE id = $1`,
      [conv.id, wallpaperId]
    );

    sendRealtimeEvent(friendId, {
      type: 'chat:wallpaper',
      payload: { conversationId: conv.id, wallpaperId, updatedBy: userId },
    });
    sendRealtimeEvent(userId, {
      type: 'chat:wallpaper',
      payload: { conversationId: conv.id, wallpaperId, updatedBy: userId },
    });

    res.json({ ok: true, wallpaperId });
  } catch {
    res.status(500).json({ error: 'Falha ao atualizar papel de parede.' });
  }
});
