import 'dotenv/config';
import express from 'express';
import path from 'path';
import { db } from './server/db.js';
import { fetchUrlMetadata } from './server/metadata.js';
import { requireUser, requireAdmin, requireSuperAdmin } from './server/middleware/auth.js';
import { metricsMiddleware } from './server/middleware/metrics.js';
import { adminRouter } from './server/routes/admin.js';
import { feedbacksRouter } from './server/routes/feedbacks.js';
import { billingRouter } from './server/routes/billing.js';
import { webhooksRouter } from './server/routes/webhooks.js';
import { announcementsRouter } from './server/routes/announcements.js';
import { reviewsRouter } from './server/routes/reviews.js';
import { blogRouter, adminBlogRouter } from './server/routes/blog.js';

const app = express();
const PORT = 3000;

app.use(metricsMiddleware);
app.use(express.json({
  limit: '10mb',
  verify: (req: any, _res, buf) => {
    req.rawBody = buf;
  }
}));

// CORS & Preflight handling for Vercel and cross-origin clients
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, x-user-id, Authorization, x-session-token');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// PWA & Service Worker Headers
app.use((req, res, next) => {
  if (req.path === '/sw.js') {
    res.setHeader('Service-Worker-Allowed', '/');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  } else if (req.path === '/manifest.json') {
    res.setHeader('Content-Type', 'application/manifest+json');
    res.setHeader('Cache-Control', 'public, max-age=3600');
  }
  next();
});

// Health check
app.get('/api', (req, res) => {
  res.json({ status: 'ok', name: 'Tucky API', version: '2.0.0' });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', name: 'Tucky API', version: '2.0.0' });
});

// Auth
app.post('/api/auth/login', async (req, res) => {
  const { email, password, rememberMe } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
  try {
    const userAgent = req.headers['user-agent'] as string | undefined;
    const ipAddress = (req.headers['x-forwarded-for'] || req.socket.remoteAddress) as string | undefined;
    const user = await db.login(email, password, { userAgent, ipAddress, rememberMe });
    res.json(user);
  } catch (err: any) {
    const isBlocked = err.message?.includes('suspensa') || err.message?.includes('banida');
    const status = isBlocked ? 403 : 401;
    res.status(status).json({ error: err.message });
  }
});

app.post('/api/auth/register', async (req, res) => {
  const { email, password, name } = req.body;
  if (!email || !password || !name) return res.status(400).json({ error: 'Missing required fields' });
  try {
    const userAgent = req.headers['user-agent'] as string | undefined;
    const ipAddress = (req.headers['x-forwarded-for'] || req.socket.remoteAddress) as string | undefined;
    const user = await db.register(email, password, name, { userAgent, ipAddress });
    res.status(201).json(user);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/auth/logout', requireUser, async (req: any, res) => {
  try {
    if (req.sessionToken) {
      await db.revokeSession(req.sessionToken);
    }
    res.json({ success: true, message: 'Sessão encerrada com sucesso.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/auth/me', requireUser, async (req: any, res) => {
  res.json({ user: req.user });
});

// User Profile & Settings Endpoints
app.get('/api/user/profile', requireUser, async (req: any, res) => {
  try {
    const profile = await db.getUserProfile(req.userId);
    if (!profile) return res.status(404).json({ error: 'Usuário não encontrado' });
    res.json(profile);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/user/profile', requireUser, async (req: any, res) => {
  try {
    const { name, avatarUrl, bio } = req.body;
    const updated = await db.updateUserProfile(req.userId, { name, avatarUrl, bio });
    res.json(updated);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/user/avatar', requireUser, async (req: any, res) => {
  try {
    const { avatarUrl, imageBase64 } = req.body;
    const finalAvatar = avatarUrl || imageBase64;
    if (!finalAvatar || typeof finalAvatar !== 'string') {
      return res.status(400).json({ error: 'Imagem ou URL do avatar é obrigatória' });
    }
    // Limit data URI / avatar string size to 5MB
    if (finalAvatar.length > 5 * 1024 * 1024) {
      return res.status(400).json({ error: 'A imagem não pode exceder 5MB' });
    }
    const updated = await db.updateUserProfile(req.userId, { avatarUrl: finalAvatar });
    res.json({ success: true, avatarUrl: updated?.avatarUrl });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Mount Blog and Admin Blog Routers
app.use('/api/blog', blogRouter);
app.use('/api/admin/blog', adminBlogRouter);

// Mount Administrative Router (/api/admin/*)
app.use('/api/admin', adminRouter);
app.use('/api/feedbacks', feedbacksRouter);
app.use('/api/billing', billingRouter);
app.use('/api/webhooks', webhooksRouter);
app.use('/api/announcements', announcementsRouter);
app.use('/api/reviews', reviewsRouter);

// Top-level User Notifications Endpoints
app.get('/api/notifications', requireUser, async (req: any, res) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
    const notifications = await db.getUserNotifications(req.userId, limit);
    res.json(notifications);
  } catch (err: any) {
    console.error('[Get Top-level Notifications Error]:', err);
    res.status(500).json({ error: 'Erro ao listar notificações', details: err.message });
  }
});

app.patch('/api/notifications/:id/read', requireUser, async (req: any, res) => {
  try {
    const success = await db.markNotificationRead(req.userId, req.params.id);
    if (!success) {
      return res.status(404).json({ error: 'Notificação não encontrada.' });
    }
    res.json({ success: true });
  } catch (err: any) {
    console.error('[Mark Top-level Notification Read Error]:', err);
    res.status(500).json({ error: 'Erro ao marcar notificação como lida', details: err.message });
  }
});

// Full state sync with optimized initial payload
app.get('/api/state', requireUser, async (req: any, res) => {
  try {
    const rawLimit = req.query.limit !== undefined ? parseInt(req.query.limit as string, 10) : 50;
    const state = await db.getState(req.userId, rawLimit);
    res.json(state);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// URL Metadata scraper
app.get('/api/metadata', async (req, res) => {
  const url = req.query.url as string;
  if (!url) return res.status(400).json({ error: 'URL parameter is required' });
  try {
    const meta = await fetchUrlMetadata(url);
    res.json(meta);
  } catch (err: any) {
    console.error('Metadata fetch error:', err);
    res.status(500).json({ error: 'Failed to fetch metadata', details: err.message });
  }
});

// Collections
app.get('/api/collections', requireUser, async (req: any, res) => {
  try {
    const cols = await db.getCollections(req.userId);
    res.json(cols);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/collections', requireUser, async (req: any, res) => {
  const { name, color, icon, parentId } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ error: 'Collection name is required' });
  try {
    const newCol = await db.addCollection(req.userId, { name, color, icon, parentId });
    res.status(201).json(newCol);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.patch('/api/collections/:id', requireUser, async (req: any, res) => {
  try {
    const updated = await db.updateCollection(req.userId, req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: 'Collection not found' });
    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/collections/:id', requireUser, async (req: any, res) => {
  try {
    const deleted = await db.deleteCollection(req.userId, req.params.id);
    res.json({ success: deleted });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Links
app.get('/api/links', requireUser, async (req: any, res) => {
  try {
    const { collectionId, limit, cursor, page, offset, format } = req.query;

    const parsedLimit = limit !== undefined ? parseInt(limit as string, 10) : 50;
    const parsedPage = page !== undefined ? parseInt(page as string, 10) : undefined;
    const parsedOffset = offset !== undefined ? parseInt(offset as string, 10) : undefined;

    const result = await db.getPaginatedLinks(req.userId, {
      collectionId: collectionId as string | undefined,
      limit: parsedLimit,
      cursor: cursor as string | undefined,
      page: parsedPage,
      offset: parsedOffset,
    });

    // HTTP pagination response headers
    res.setHeader('X-Next-Cursor', result.nextCursor || '');
    res.setHeader('X-Has-More', String(result.hasMore));
    res.setHeader('X-Total-Count', String(result.total));
    res.setHeader('X-Limit', String(result.limit));

    // Compatibility: if format === 'array', return raw array directly
    if (format === 'array') {
      return res.json(result.links);
    }

    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/links', requireUser, async (req: any, res) => {
  const { url, title } = req.body;
  if (!url || !url.trim()) return res.status(400).json({ error: 'Link URL is required' });
  try {
    let linkData = { ...req.body, title: title || url };

    // Auto-enrich metadata if missing or default
    if (!linkData.imageUrl || !linkData.favicon || !linkData.description || linkData.title === url) {
      try {
        const meta = await fetchUrlMetadata(url);
        if (meta) {
          linkData.title = (linkData.title && linkData.title !== url) ? linkData.title : meta.title;
          linkData.description = linkData.description || meta.description;
          linkData.imageUrl = linkData.imageUrl || meta.imageUrl;
          linkData.favicon = linkData.favicon || meta.favicon;
          linkData.domain = linkData.domain || meta.domain;
          if (linkData.isVideo === undefined) linkData.isVideo = meta.isVideo;
        }
      } catch (scrapeErr) {
        // Fallback gracefully to provided data
      }
    }

    const newLink = await db.addLink(req.userId, linkData);
    res.status(201).json(newLink);
  } catch (err: any) {
    if (err.message === 'SUBCOLLECTION_LIMIT_REACHED') {
      return res.status(400).json({
        error: 'SUBCOLLECTION_LIMIT_REACHED',
        message: 'Subcoleção cheia. Cada subcoleção pode ter no máximo 10 links.'
      });
    }
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/links/:id/refresh-metadata', requireUser, async (req: any, res) => {
  try {
    const linkRes = await db.query('SELECT * FROM links WHERE id = $1 AND user_id = $2', [req.params.id, req.userId]);
    if (linkRes.rows.length === 0) return res.status(404).json({ error: 'Link not found' });
    const currentLink = linkRes.rows[0];

    const meta = await fetchUrlMetadata(currentLink.url);
    const updated = await db.updateLink(req.userId, req.params.id, {
      title: meta.title || currentLink.title,
      description: meta.description || currentLink.description,
      imageUrl: meta.imageUrl || currentLink.image_url,
      favicon: meta.favicon || currentLink.favicon,
      domain: meta.domain || currentLink.domain,
      isVideo: meta.isVideo !== undefined ? meta.isVideo : currentLink.is_video,
    });
    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to refresh link metadata', details: err.message });
  }
});

app.patch('/api/links/:id', requireUser, async (req: any, res) => {
  try {
    const updated = await db.updateLink(req.userId, req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: 'Link not found' });
    res.json(updated);
  } catch (err: any) {
    if (err.message === 'SUBCOLLECTION_LIMIT_REACHED') {
      return res.status(400).json({
        error: 'SUBCOLLECTION_LIMIT_REACHED',
        message: 'Subcoleção cheia. Cada subcoleção pode ter no máximo 10 links.'
      });
    }
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/links/:id', requireUser, async (req: any, res) => {
  try {
    const deleted = await db.deleteLink(req.userId, req.params.id);
    res.json({ success: deleted });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/links/bulk-delete', requireUser, async (req: any, res) => {
  if (!Array.isArray(req.body.ids)) return res.status(400).json({ error: 'Array of ids required' });
  try {
    const count = await db.bulkDeleteLinks(req.userId, req.body.ids);
    res.json({ deletedCount: count });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/links/bulk-move', requireUser, async (req: any, res) => {
  if (!Array.isArray(req.body.ids) || !req.body.targetCollectionId) {
    return res.status(400).json({ error: 'ids array and targetCollectionId required' });
  }
  try {
    const count = await db.bulkMoveLinks(req.userId, req.body.ids, req.body.targetCollectionId);
    res.json({ movedCount: count });
  } catch (err: any) {
    if (err.message === 'SUBCOLLECTION_LIMIT_REACHED') {
      return res.status(400).json({
        error: 'SUBCOLLECTION_LIMIT_REACHED',
        message: 'Subcoleção cheia. Cada subcoleção pode ter no máximo 10 links.'
      });
    }
    res.status(500).json({ error: err.message });
  }
});

// Tags

app.get('/api/search', requireUser, async (req: any, res) => {
  try {
    const query = req.query.q as string || '';
    const tag = req.query.tag as string || '';
    const filter = req.query.filter as string || '';
    
    const results = await db.searchLibrary(req.userId, query, tag, filter);
    res.json(results);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/tags', requireUser, async (req: any, res) => {
  try {
    const tags = await db.getTags(req.userId);
    res.json(tags);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/tags', requireUser, async (req: any, res) => {
  if (!req.body.tag) return res.status(400).json({ error: 'Tag is required' });
  try {
    const tags = await db.addTag(req.userId, req.body.tag);
    res.json(tags);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Settings
app.post('/api/settings', requireUser, async (req: any, res) => {
  try {
    const settings = await db.updateSettings(req.userId, req.body);
    res.json(settings);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});


// Backup Export & Import & Reset
app.get('/api/backup', requireUser, async (req: any, res) => {
  try {
    const state = await db.getState(req.userId);
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename=tucky-backup-${new Date().toISOString().slice(0, 10)}.json`);
    res.json(state);
  } catch(e: any) { res.status(500).json({ error: e.message }); }
});

app.post('/api/backup/import', requireUser, async (req: any, res) => {
  try {
    const data = req.body;
    // Import collections
    if (data.collections && Array.isArray(data.collections)) {
      for (const col of data.collections) {
        try {
          await db.addCollection(req.userId, col);
        } catch (e) {
        }
      }
    }
    // Import links
    if (data.links && Array.isArray(data.links)) {
      for (const link of data.links) {
        try {
          await db.addLink(req.userId, link);
        } catch (e) {
        }
      }
    }
    // Import tags
    if (data.tags && Array.isArray(data.tags)) {
      for (const tag of data.tags) {
        await db.addTag(req.userId, tag);
      }
    }
    res.json({ success: true, state: await db.getState(req.userId) });
  } catch(e: any) { res.status(500).json({ error: e.message }); }
});

app.post('/api/reset', requireUser, async (req: any, res) => {
  try {
    await db.resetAll(req.userId);
    res.json({ success: true });
  } catch(e: any) { res.status(500).json({ error: e.message }); }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Tucky Server running on http://0.0.0.0:${PORT}`);
  });
}

// Only start the HTTP listener when NOT running in Vercel Serverless environment
if (!process.env.VERCEL) {
  startServer();
}

export default app;
export { app };

