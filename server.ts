import express from "express";
import http from "http";
import path from "path";
import fs from "fs";
import { Readable } from "stream";
import { db } from "./server/db.js";
import { fetchUrlMetadata, isSafeExternalHttpUrl } from "./server/metadata.js";
import { requireUser, requireAdmin } from "./server/middleware/auth.js";
import { adminRouter } from "./server/routes/admin.js";
import { announcementsRouter } from "./server/routes/announcements.js";
import { billingRouter } from "./server/routes/billing.js";
import { blogRouter, adminBlogRouter } from "./server/routes/blog.js";
import { feedbacksRouter } from "./server/routes/feedbacks.js";
import {
  FEED_MEDIA_DIR,
  FEED_MEDIA_FILENAME_RE,
  feedRouter,
  getFeedVideoMimeType,
} from "./server/routes/feed.js";
import { attachRealtimeServer } from "./server/realtime.js";
import { musicRouter } from "./server/routes/music.js";
import { notesRouter } from "./server/routes/notes.js";
import { reviewsRouter } from "./server/routes/reviews.js";
import { webhooksRouter } from "./server/routes/webhooks.js";

const __dirname = path.resolve();
const app = express();
app.set('trust proxy', 1);
const port = parseInt(process.env.PORT || "3000", 10);
const distDir = path.join(__dirname, "dist");
const publicDir = path.join(__dirname, "public");

// Robust CORS Middleware for custom domains (tucky.online, www.tucky.online) and preview environments
app.use((req, res, next) => {
  const origin = req.headers.origin;
  const allowedOrigins = [
    'https://tucky.online',
    'https://www.tucky.online',
    'http://localhost:3000',
    'http://localhost:5173',
  ];

  const isAllowed =
    !origin ||
    allowedOrigins.includes(origin) ||
    origin.endsWith('.vercel.app') ||
    origin.endsWith('.run.app');

  if (isAllowed && origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS');
    const reqHeaders = req.headers['access-control-request-headers'];
    res.setHeader(
      'Access-Control-Allow-Headers',
      reqHeaders || 'Content-Type, Authorization, X-Requested-With, Accept, Origin, x-user-id'
    );
  }

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  next();
});

app.use(express.json({
  limit: "10mb",
  verify: (req: any, _res, buf) => {
    req.rawBody = buf;
  }
}));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Custom static middleware for SEO files
app.get("/sitemap.xml", (req, res) => {
  res.type("application/xml");
  res.sendFile(path.join(publicDir, "sitemap.xml"));
});
app.get("/robots.txt", (req, res) => {
  res.type("text/plain");
  res.sendFile(path.join(publicDir, "robots.txt"));
});

// Fallback Web Share Target handler when Service Worker is not yet active
app.get('/share-target', (req, res) => {
  const params = new URLSearchParams();
  params.set('shared', '1');
  if (typeof req.query.title === 'string' && req.query.title) params.set('title', req.query.title);
  if (typeof req.query.text === 'string' && req.query.text) params.set('text', req.query.text);
  if (typeof req.query.url === 'string' && req.query.url) params.set('url', req.query.url);
  res.redirect(303, `/?${params.toString()}`);
});

app.post('/share-target', (req, res) => {
  const params = new URLSearchParams();
  params.set('shared', '1');
  if (typeof req.body?.title === 'string' && req.body.title) params.set('title', req.body.title);
  if (typeof req.body?.text === 'string' && req.body.text) params.set('text', req.body.text);
  if (typeof req.body?.url === 'string' && req.body.url) params.set('url', req.body.url);
  res.redirect(303, `/?${params.toString()}`);
});

// Auth endpoints
app.post(['/api/auth/login', '/api/login'], async (req, res) => {
  try {
    const { email, password, rememberMe } = req.body;
    const result = await db.login(email, password, { userAgent: req.headers['user-agent'], ipAddress: req.ip, rememberMe });
    res.json(result);
  } catch (err: any) {
    res.status(401).json({ error: err.message || 'Falha no login' });
  }
});

app.post(['/api/auth/register', '/api/register'], async (req, res) => {
  try {
    const { email, password, name } = req.body;
    const result = await db.register(email, password, name || 'User', { userAgent: req.headers['user-agent'], ipAddress: req.ip });
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Falha no cadastro' });
  }
});

app.post(['/api/auth/google', '/api/google'], async (req, res) => {
  try {
    const { email, name } = req.body;
    const result = await db.loginOrRegisterGoogle(email, name || 'Google User', { userAgent: req.headers['user-agent'], ipAddress: req.ip });
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Falha com Google auth' });
  }
});

app.post(['/api/auth/logout', '/api/logout'], requireUser, async (req: any, res) => {
  try {
    if (req.sessionToken) {
      await db.revokeSession(req.sessionToken);
    }
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get(['/api/auth/me', '/api/me'], requireUser, async (req: any, res) => {
  res.json({ user: req.user });
});

app.get('/api/admin/verify', requireAdmin, async (req: any, res) => {
  res.json({ authorized: true, message: 'Admin verified', user: req.user });
});

// State & Backup & Reset
app.get('/api/state', requireUser, async (req: any, res) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit, 10) : 50;
    const state = await db.getState(req.userId, limit);
    res.json(state);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/backup', requireUser, async (req: any, res) => {
  try {
    const [state, notes] = await Promise.all([
      db.getState(req.userId, 10000),
      db.getNotes(req.userId).catch(() => []),
    ]);
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename=tucky-backup-${new Date().toISOString().slice(0, 10)}.json`);
    res.json({ ...state, notes });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/backup/import', requireUser, async (req: any, res) => {
  try {
    let importedNotesCount = 0;
    if (Array.isArray(req.body?.notes)) {
      importedNotesCount = await db.importNotesBackup(req.userId, req.body.notes);
    }
    const [state, notes] = await Promise.all([
      db.getState(req.userId),
      db.getNotes(req.userId).catch(() => []),
    ]);
    res.json({ success: true, state, notes, importedNotesCount });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/reset', requireUser, async (req: any, res) => {
  try {
    await db.resetAll(req.userId);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Links
app.get('/api/links', requireUser, async (req: any, res) => {
  try {
    const { collectionId, limit, cursor, page, offset } = req.query;
    const result = await db.getPaginatedLinks(req.userId, {
      collectionId: collectionId as string,
      limit: limit ? parseInt(limit as string, 10) : 50,
      cursor: cursor as string,
      page: page ? parseInt(page as string, 10) : undefined,
      offset: offset ? parseInt(offset as string, 10) : undefined,
    });
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/links', requireUser, async (req: any, res) => {
  try {
    const link = await db.addLink(req.userId, req.body);
    res.json(link);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/links/:id', requireUser, async (req: any, res) => {
  try {
    const link = await db.updateLink(req.userId, req.params.id, req.body);
    if (!link) return res.status(404).json({ error: 'Link not found' });
    res.json(link);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.patch('/api/links/:id', requireUser, async (req: any, res) => {
  try {
    const link = await db.updateLink(req.userId, req.params.id, req.body);
    if (!link) return res.status(404).json({ error: 'Link not found' });
    res.json(link);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/links/:id', requireUser, async (req: any, res) => {
  try {
    await db.deleteLink(req.userId, req.params.id);
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/links/bulk-delete', requireUser, async (req: any, res) => {
  try {
    const { ids } = req.body;
    const count = await db.bulkDeleteLinks(req.userId, ids || []);
    res.json({ success: true, count });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/links/bulk-move', requireUser, async (req: any, res) => {
  try {
    const { ids, targetCollectionId } = req.body;
    const count = await db.bulkMoveLinks(req.userId, ids || [], targetCollectionId);
    res.json({ success: true, count });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/links/:id/refresh-metadata', requireUser, async (req: any, res) => {
  try {
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Collections
app.get('/api/collections', requireUser, async (req: any, res) => {
  try {
    const collections = await db.getCollections(req.userId);
    res.json(collections);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/collections', requireUser, async (req: any, res) => {
  try {
    const collection = await db.addCollection(req.userId, req.body);
    res.json(collection);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/collections/:id', requireUser, async (req: any, res) => {
  try {
    const collection = await db.updateCollection(req.userId, req.params.id, req.body);
    res.json(collection);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.patch('/api/collections/:id', requireUser, async (req: any, res) => {
  try {
    const collection = await db.updateCollection(req.userId, req.params.id, req.body);
    res.json(collection);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/collections/:id', requireUser, async (req: any, res) => {
  try {
    await db.deleteCollection(req.userId, req.params.id);
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Tags & Search
app.get('/api/tags', requireUser, async (req: any, res) => {
  try {
    const tags = await db.getTags(req.userId);
    res.json(tags);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/tags', requireUser, async (req: any, res) => {
  try {
    const { tag } = req.body;
    const added = await db.addTag(req.userId, tag);
    res.json({ success: true, tag: added });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/search', requireUser, async (req: any, res) => {
  try {
    const query = (req.query.q as string) || '';
    const tag = (req.query.tag as string) || '';
    const filter = (req.query.filter as string) || '';
    const results = await db.searchLibrary(req.userId, query, tag, filter);
    res.json(results);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// User Profile & Settings
app.get('/api/user/profile', requireUser, async (req: any, res) => {
  try {
    const profile = await db.getUserProfile(req.userId);
    res.json(profile);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/user/profile', requireUser, async (req: any, res) => {
  try {
    const profile = await db.updateUserProfile(req.userId, req.body);
    res.json(profile);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/user/avatar', requireUser, async (req: any, res) => {
  try {
    const resolvedAvatar = req.body?.avatarUrl || req.body?.imageBase64 || null;
    await db.updateUserProfile(req.userId, { avatarUrl: resolvedAvatar });
    res.json({ success: true, avatarUrl: resolvedAvatar });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.post(['/api/settings', '/api/user/settings'], requireUser, async (req: any, res) => {
  try {
    const updated = await db.updateSettings(req.userId, req.body);
    res.json(updated);
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Failed to update settings' });
  }
});

app.patch(['/api/settings', '/api/user/settings'], requireUser, async (req: any, res) => {
  try {
    const updated = await db.updateSettings(req.userId, req.body);
    res.json(updated);
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Failed to update settings' });
  }
});

// User Notifications
app.get('/api/notifications', requireUser, async (req: any, res) => {
  try {
    const notifications = await db.getUserNotifications(req.userId);
    res.json(notifications);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/notifications/:id/read', requireUser, async (req: any, res) => {
  try {
    const success = await db.markNotificationRead(req.userId, req.params.id);
    res.json({ success });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/notifications/read-all', requireUser, async (req: any, res) => {
  try {
    const updatedCount = await db.markAllNotificationsRead(req.userId);
    res.json({ success: true, updatedCount });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/metadata', async (req, res) => {
  const url = req.query.url as string;
  if (!url) return res.status(400).json({ error: 'URL required' });
  try {
    const meta = await fetchUrlMetadata(url);
    res.json({
      ...meta,
      image: meta.imageUrl || '',
    });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

const ALLOWED_MEDIA_CDN_SUFFIXES = [
  'cdninstagram.com',
  'fbcdn.net',
  'instagram.com',
  'tiktokcdn.com',
  'tiktokcdn-us.com',
  'tiktokv.com',
  'byteoversea.com',
  'muscdn.com',
  'akamaized.net',
];

function isSafeMediaProxyUrl(rawUrl: string): boolean {
  if (!isSafeExternalHttpUrl(rawUrl)) return false;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_MEDIA_CDN_SUFFIXES.some(
      (suffix) => host === suffix || host.endsWith(`.${suffix}`)
    );
  } catch {
    return false;
  }
}

app.get('/api/media/resolve', async (req, res) => {
  const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
  if (!rawUrl) {
    return res.status(400).json({ error: 'URL required' });
  }
  const normalized = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
  if (!isSafeExternalHttpUrl(normalized)) {
    return res.status(400).json({ error: 'Invalid external URL' });
  }
  try {
    const meta = await fetchUrlMetadata(normalized);
    return res.json({
      url: meta.url,
      videoUrl: meta.videoUrl || null,
      imageUrl: meta.imageUrl || null,
      isVideo: Boolean(meta.isVideo || meta.videoUrl),
      title: meta.title,
    });
  } catch (err: any) {
    return res.status(502).json({ error: err?.message || 'Failed to resolve media' });
  }
});

app.get('/api/media/proxy', async (req, res) => {
  const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
  if (!rawUrl || !isSafeMediaProxyUrl(rawUrl)) {
    return res.status(400).json({ error: 'Unsupported or unsafe media URL' });
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);
  req.on('close', () => {
    clearTimeout(timeoutId);
    controller.abort();
  });

  try {
    let currentUrl = rawUrl;
    let upstream: Response | null = null;

    for (let hop = 0; hop < 4; hop++) {
      const headers: Record<string, string> = {
        'User-Agent':
          'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36',
        Accept: '*/*',
      };
      if (typeof req.headers.range === 'string' && req.headers.range) {
        headers.Range = req.headers.range;
      }

      const candidateRes = await fetch(currentUrl, {
        method: 'GET',
        headers,
        redirect: 'manual',
        signal: controller.signal,
      });

      if (candidateRes.status >= 300 && candidateRes.status < 400) {
        const loc = candidateRes.headers.get('location');
        if (!loc) break;
        const resolvedNext = new URL(loc, currentUrl).toString();
        if (!isSafeMediaProxyUrl(resolvedNext)) {
          clearTimeout(timeoutId);
          return res.status(403).json({ error: 'Blocked redirect host' });
        }
        currentUrl = resolvedNext;
        continue;
      }

      upstream = candidateRes;
      break;
    }

    clearTimeout(timeoutId);
    if (!upstream || (!upstream.ok && upstream.status !== 206)) {
      return res.status(upstream?.status || 502).json({ error: 'Upstream video unavailable' });
    }

    const contentType = upstream.headers.get('content-type') || 'video/mp4';
    res.status(upstream.status);
    res.setHeader('Content-Type', contentType);
    const contentLength = upstream.headers.get('content-length');
    if (contentLength) res.setHeader('Content-Length', contentLength);
    const contentRange = upstream.headers.get('content-range');
    if (contentRange) res.setHeader('Content-Range', contentRange);
    const acceptRanges = upstream.headers.get('accept-ranges') || 'bytes';
    res.setHeader('Accept-Ranges', acceptRanges);
    res.setHeader('Cache-Control', 'public, max-age=1800');

    if (!upstream.body) {
      return res.end();
    }

    const nodeStream = Readable.fromWeb(upstream.body as any);
    nodeStream.on('error', () => {
      if (!res.headersSent) res.status(502);
      res.end();
    });
    nodeStream.pipe(res);
  } catch (err: any) {
    clearTimeout(timeoutId);
    if (!res.headersSent) {
      res.status(502).json({ error: err?.message || 'Media proxy failed' });
    }
  }
});

// Mount modular routers
app.use('/api/admin', adminRouter);
app.use('/api/admin/blog', adminBlogRouter);
app.use('/api/announcements', announcementsRouter);
app.use('/api/billing', billingRouter);
app.use('/api/blog', blogRouter);
app.use('/api/feedbacks', feedbacksRouter);
const mediaMimeCache = new Map<string, string>();
const mediaRehydrateInFlight = new Map<
  string,
  Promise<{ mimeType: string; diskReady: boolean; fallbackBuf?: Buffer } | null>
>();

async function rehydrateFeedMediaFromDb(
  filename: string,
  resolvedPath: string
): Promise<{ mimeType: string; diskReady: boolean; fallbackBuf?: Buffer } | null> {
  const existing = mediaRehydrateInFlight.get(filename);
  if (existing) return existing;

  const task = (async () => {
    try {
      const mediaRes = await db.query(
        `SELECT mime_type, data FROM feed_media WHERE id = $1 LIMIT 1`,
        [filename]
      );
      if (mediaRes.rows.length === 0 || !Buffer.isBuffer(mediaRes.rows[0].data)) {
        return null;
      }

      const buf: Buffer = mediaRes.rows[0].data;
      const mimeType: string = mediaRes.rows[0].mime_type || getFeedVideoMimeType(filename);
      if (mediaMimeCache.size > 500) mediaMimeCache.clear();
      mediaMimeCache.set(filename, mimeType);

      let diskReady = false;
      try {
        await fs.promises.mkdir(FEED_MEDIA_DIR, { recursive: true });
        const tmpPath = `${resolvedPath}.${process.pid}.${Date.now()}.tmp`;
        await fs.promises.writeFile(tmpPath, buf);
        await fs.promises.rename(tmpPath, resolvedPath);
        diskReady = true;
      } catch {
        diskReady = false;
      }

      return diskReady ? { mimeType, diskReady: true } : { mimeType, diskReady: false, fallbackBuf: buf };
    } finally {
      mediaRehydrateInFlight.delete(filename);
    }
  })();

  mediaRehydrateInFlight.set(filename, task);
  return task;
}

function sendDiskFileWithRanges(
  req: express.Request,
  res: express.Response,
  resolvedPath: string,
  fileSize: number,
  contentType: string,
  isHead: boolean
) {
  res.setHeader('Content-Type', contentType);
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Access-Control-Expose-Headers', 'Content-Range, Accept-Ranges, Content-Length');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');

  const pipeStream = (options?: { start: number; end: number }) => {
    const stream = fs.createReadStream(resolvedPath, options);
    const cleanup = () => {
      if (!stream.destroyed) stream.destroy();
    };
    req.on('close', cleanup);
    res.on('close', cleanup);
    stream.on('error', () => {
      cleanup();
      if (!res.headersSent) res.status(500).end();
      else res.end();
    });
    stream.pipe(res);
  };

  const range = req.headers.range;
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (!match) {
      res.setHeader('Content-Range', `bytes */${fileSize}`);
      return res.status(416).end();
    }
    const start = match[1] ? parseInt(match[1], 10) : 0;
    const end = match[2] ? Math.min(parseInt(match[2], 10), fileSize - 1) : fileSize - 1;
    if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= fileSize) {
      res.setHeader('Content-Range', `bytes */${fileSize}`);
      return res.status(416).end();
    }
    const chunkSize = end - start + 1;
    res.status(206);
    res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
    res.setHeader('Content-Length', chunkSize);
    if (isHead) return res.end();
    pipeStream({ start, end });
    return;
  }

  res.setHeader('Content-Length', fileSize);
  if (isHead) return res.end();
  pipeStream();
}

const serveFeedMedia = async (req: express.Request, res: express.Response) => {
  try {
    const filename = String(req.params.filename || '').trim();
    if (!FEED_MEDIA_FILENAME_RE.test(filename)) {
      return res.status(400).json({ error: 'Invalid media identifier' });
    }

    const resolvedPath = path.resolve(FEED_MEDIA_DIR, filename);
    if (!resolvedPath.startsWith(FEED_MEDIA_DIR + path.sep)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const isHead = req.method === 'HEAD';
    const stat = await fs.promises.stat(resolvedPath).catch(() => null);
    if (stat && stat.isFile() && stat.size > 0) {
      const contentType = mediaMimeCache.get(filename) || getFeedVideoMimeType(filename);
      return sendDiskFileWithRanges(req, res, resolvedPath, stat.size, contentType, isHead);
    }

    // Single-flight rehydration from PostgreSQL so concurrent browser Range seeks never hammer the DB pool
    const rehydrated = await rehydrateFeedMediaFromDb(filename, resolvedPath);
    if (!rehydrated) {
      return res.status(404).json({ error: 'Media not found' });
    }

    if (rehydrated.diskReady) {
      const freshStat = await fs.promises.stat(resolvedPath).catch(() => null);
      if (freshStat && freshStat.isFile() && freshStat.size > 0) {
        return sendDiskFileWithRanges(
          req,
          res,
          resolvedPath,
          freshStat.size,
          rehydrated.mimeType,
          isHead
        );
      }
    }

    const buf = rehydrated.fallbackBuf;
    if (!buf) {
      return res.status(404).json({ error: 'Media not found' });
    }

    const fileSize = buf.length;
    res.setHeader('Content-Type', rehydrated.mimeType);
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Access-Control-Expose-Headers', 'Content-Range, Accept-Ranges, Content-Length');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');

    const range = req.headers.range;
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!match) {
        res.setHeader('Content-Range', `bytes */${fileSize}`);
        return res.status(416).end();
      }
      const start = match[1] ? parseInt(match[1], 10) : 0;
      const end = match[2] ? Math.min(parseInt(match[2], 10), fileSize - 1) : fileSize - 1;
      if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= fileSize) {
        res.setHeader('Content-Range', `bytes */${fileSize}`);
        return res.status(416).end();
      }
      const slice = buf.subarray(start, end + 1);
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
      res.setHeader('Content-Length', slice.length);
      if (isHead) return res.end();
      return res.end(slice);
    }

    res.setHeader('Content-Length', fileSize);
    if (isHead) return res.end();
    return res.end(buf);
  } catch {
    if (!res.headersSent) res.status(500).json({ error: 'Failed to stream media' });
  }
};
app.get('/api/feed/media/:filename', serveFeedMedia);
app.head('/api/feed/media/:filename', serveFeedMedia);

app.use('/api/feed', feedRouter);
app.use('/api/music', musicRouter);
app.use('/api/notes', notesRouter);
app.use('/api/reviews', reviewsRouter);
app.use('/api/webhooks', webhooksRouter);

const isDirectRun =
  !process.env.VERCEL &&
  (
    (typeof require !== "undefined" && require.main === module) ||
    (typeof process !== "undefined" && Boolean(process.argv[1]) && /(?:^|[\\/])server\.(?:ts|cjs|js)$/.test(process.argv[1]))
  );

// Serve public static assets (icons, manifest, sw.js)
app.use(express.static(publicDir));

// Return JSON 404 for unmatched API routes instead of HTML fallback
app.all('/api/*', (req, res) => {
  res.status(404).json({ error: 'API route not found', path: req.originalUrl });
});

async function setupFrontendAndStart() {
  const isProd = process.env.NODE_ENV === 'production';

  if (isDirectRun && !isProd) {
    try {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } catch (err) {
      console.warn('[Vite] Dev middleware unavailable, falling back to dist:', err);
      app.use(express.static(distDir));
      app.get('*', (req, res) => {
        const indexHtml = path.join(distDir, 'index.html');
        if (fs.existsSync(indexHtml)) {
          res.sendFile(indexHtml);
        } else {
          res.status(500).send('Build output (dist/index.html) not found.');
        }
      });
    }
  } else {
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.send("<!DOCTYPE html><html><head><title>Tucky</title></head><body><h1>Tucky</h1></body></html>");
      }
    });
  }

  if (isDirectRun) {
    const httpServer = http.createServer(app);
    attachRealtimeServer(httpServer);
    httpServer.listen(port, "0.0.0.0", () => {
      console.log("Tucky server running on port " + port);
    });
  }
}

if (isDirectRun) {
  setupFrontendAndStart();
} else {
  // Serverless / imported mode (e.g., Vercel)
  app.use(express.static(distDir));
  app.get('*', (req, res) => {
    const indexHtml = path.join(distDir, 'index.html');
    if (fs.existsSync(indexHtml)) {
      res.sendFile(indexHtml);
    } else {
      res.send("<!DOCTYPE html><html><head><title>Tucky</title></head><body><h1>Tucky</h1></body></html>");
    }
  });
}

export default app;
export { app };
