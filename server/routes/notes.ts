import { Router, Request, Response } from 'express';
import dns from 'dns/promises';
import net from 'net';
import { z } from 'zod';
import { requireUser } from '../middleware/auth.js';
import { db } from '../db.js';
import { fetchUrlMetadata } from '../metadata.js';
import { notesCatalogService } from '../services/notesCatalogService.js';

export const notesRouter = Router();

const ALLOWED_BLOCK_TYPES = [
  'paragraph',
  'heading',
  'checklist',
  'bullet_list',
  'numbered_list',
  'quote',
  'callout',
  'divider',
  'image',
  'link',
  'sticker',
  'caption',
] as const;

function stripUnsafeText(input: unknown, maxLen = 5000): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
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

function isSafeDataImageUrl(rawUrl: unknown, maxBytes = 550 * 1024): boolean {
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

function isPrivateIpAddress(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4 || parts.some(isNaN)) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower === '::' || lower.startsWith('fe80:') || lower.startsWith('fc') || lower.startsWith('fd')) {
      return true;
    }
    if (lower.startsWith('::ffff:')) {
      return isPrivateIpAddress(lower.slice(7));
    }
  }
  return true;
}

async function assertPublicTargetUrl(rawUrl: string): Promise<string> {
  const normalized = /^https?:\/\//i.test(rawUrl.trim()) ? rawUrl.trim() : `https://${rawUrl.trim()}`;
  const parsed = new URL(normalized);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Apenas links HTTP e HTTPS são permitidos.');
  }

  const hostname = parsed.hostname.toLowerCase();
  if (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname === 'metadata.google.internal'
  ) {
    throw new Error('Endereço interno não permitido.');
  }

  if (net.isIP(hostname) !== 0) {
    if (isPrivateIpAddress(hostname)) {
      throw new Error('Endereço de rede privada não permitido.');
    }
    return parsed.toString();
  }

  try {
    const resolved = await dns.lookup(hostname, { all: true });
    if (!resolved || resolved.length === 0) {
      return parsed.toString();
    }
    for (const entry of resolved) {
      if (isPrivateIpAddress(entry.address)) {
        throw new Error('Endereço de rede privada não permitido.');
      }
    }
  } catch (err: any) {
    if (err.message?.includes('não permitido')) throw err;
  }

  return parsed.toString();
}

const InlineRunSchema = z.object({
  text: z.string().max(5000),
  bold: z.boolean().optional(),
  italic: z.boolean().optional(),
  underline: z.boolean().optional(),
  strike: z.boolean().optional(),
  color: z.string().max(32).optional(),
});

const ContentBlockSchema = z.object({
  id: z.string().min(1).max(64),
  type: z.enum(ALLOWED_BLOCK_TYPES),
  text: z.string().max(12000).optional(),
  runs: z.array(InlineRunSchema).max(200).optional(),
  checked: z.boolean().optional(),
  level: z.number().int().min(1).max(3).optional(),
  align: z.enum(['left', 'center', 'right']).optional(),
  textColor: z.string().max(32).optional(),
  fontSize: z.enum(['sm', 'base', 'lg', 'xl']).optional(),
  calloutTone: z.enum(['warm', 'accent', 'soft', 'quote']).optional(),
  dividerStyle: z.enum(['line', 'dots', 'stars', 'dashed']).optional(),
  imageUrl: z.string().max(800000).optional(),
  imageCaption: z.string().max(500).optional(),
  imageRatio: z.enum(['wide', 'square', 'tall']).optional(),
  linkUrl: z.string().max(2048).optional(),
  linkTitle: z.string().max(300).optional(),
  linkDescription: z.string().max(600).optional(),
  linkImageUrl: z.string().max(2048).optional(),
  linkDomain: z.string().max(200).optional(),
  linkFavicon: z.string().max(2048).optional(),
  sourceLinkId: z.string().max(100).optional(),
  stickerId: z.string().max(120).optional(),
  stickerKind: z.enum(['svg', 'animated', 'gif']).optional(),
  stickerUrl: z.string().max(2048).optional(),
  stickerSize: z.number().min(28).max(220).optional(),
  stickerCaption: z.string().max(200).optional(),
});

const FloatingStickerSchema = z.object({
  id: z.string().min(1).max(64),
  stickerId: z.string().min(1).max(120),
  kind: z.enum(['svg', 'animated', 'gif']),
  url: z.string().max(2048).optional(),
  placement: z.enum(['banner-corner', 'title-right', 'body-float', 'footer-left']),
  size: z.number().min(28).max(160).optional(),
  rotation: z.number().min(-45).max(45).optional(),
});

const BannerSchema = z.object({
  type: z.enum(['preset', 'upload', 'none']),
  presetId: z.string().max(100).optional(),
  url: z.string().max(800000).optional(),
  alt: z.string().max(200).optional(),
  overlayTag: z.string().max(60).optional(),
}).nullable();

const NotePayloadSchema = z.object({
  id: z.string().max(64).optional(),
  title: z.string().max(200).optional(),
  subtitle: z.string().max(500).optional(),
  contentBlocks: z.array(ContentBlockSchema).max(250).optional(),
  themeId: z.string().min(1).max(64).regex(/^[a-z0-9-]+$/i).optional(),
  banner: BannerSchema.optional(),
  fontConfig: z.object({
    titleFont: z.string().max(60).optional(),
    bodyFont: z.string().max(60).optional(),
    sizeScale: z.enum(['sm', 'md', 'lg']).optional(),
    weight: z.enum(['normal', 'medium', 'semibold', 'bold']).optional(),
    align: z.enum(['left', 'center', 'right']).optional(),
    lineHeight: z.enum(['snug', 'normal', 'relaxed']).optional(),
  }).optional(),
  colorConfig: z.object({
    accentColor: z.string().max(32).optional(),
    textColor: z.string().max(32).optional(),
    surfaceTint: z.string().max(32).optional(),
  }).optional(),
  stickers: z.array(FloatingStickerSchema).max(60).optional(),
  mood: z.string().max(60).optional(),
  noteDate: z.string().max(60).optional(),
  coverIcon: z.string().max(80).optional(),
  isPinned: z.boolean().optional(),
});

function sanitizeNotePayload(parsed: z.infer<typeof NotePayloadSchema>) {
  const clean: Record<string, any> = {};

  if (parsed.id !== undefined) clean.id = parsed.id;
  if (parsed.title !== undefined) clean.title = stripUnsafeText(parsed.title, 200);
  if (parsed.subtitle !== undefined) clean.subtitle = stripUnsafeText(parsed.subtitle, 500);
  if (parsed.themeId !== undefined) clean.themeId = parsed.themeId;
  if (parsed.mood !== undefined) clean.mood = stripUnsafeText(parsed.mood, 60);
  if (parsed.noteDate !== undefined) clean.noteDate = stripUnsafeText(parsed.noteDate, 60);
  if (parsed.coverIcon !== undefined) clean.coverIcon = stripUnsafeText(parsed.coverIcon, 80);
  if (parsed.isPinned !== undefined) clean.isPinned = Boolean(parsed.isPinned);
  if (parsed.fontConfig !== undefined) clean.fontConfig = parsed.fontConfig;
  if (parsed.colorConfig !== undefined) clean.colorConfig = parsed.colorConfig;

  if (parsed.banner !== undefined) {
    if (parsed.banner === null || parsed.banner.type === 'none') {
      clean.banner = null;
    } else if (parsed.banner.type === 'upload') {
      if (!isSafeMediaSource(parsed.banner.url)) {
        throw new Error('Formato de imagem do banner inválido ou muito grande (máx 500KB).');
      }
      clean.banner = {
        type: 'upload',
        url: parsed.banner.url,
        alt: stripUnsafeText(parsed.banner.alt || 'Banner personalizado', 200),
        overlayTag: stripUnsafeText(parsed.banner.overlayTag || '', 60),
      };
    } else {
      clean.banner = {
        type: 'preset',
        presetId: stripUnsafeText(parsed.banner.presetId || '', 100),
        overlayTag: stripUnsafeText(parsed.banner.overlayTag || '', 60),
      };
    }
  }

  if (parsed.contentBlocks !== undefined) {
    clean.contentBlocks = parsed.contentBlocks.map((b) => {
      const next: Record<string, any> = {
        id: b.id,
        type: b.type,
      };
      if (b.text !== undefined) next.text = stripUnsafeText(b.text, 12000);
      if (b.runs !== undefined) {
        next.runs = b.runs.map((r) => ({
          text: stripUnsafeText(r.text, 5000),
          bold: Boolean(r.bold),
          italic: Boolean(r.italic),
          underline: Boolean(r.underline),
          strike: Boolean(r.strike),
          color: r.color,
        }));
      }
      if (b.checked !== undefined) next.checked = Boolean(b.checked);
      if (b.level !== undefined) next.level = b.level;
      if (b.align !== undefined) next.align = b.align;
      if (b.textColor !== undefined) next.textColor = b.textColor;
      if (b.fontSize !== undefined) next.fontSize = b.fontSize;
      if (b.calloutTone !== undefined) next.calloutTone = b.calloutTone;
      if (b.dividerStyle !== undefined) next.dividerStyle = b.dividerStyle;
      if (b.imageUrl !== undefined) {
        if (!isSafeMediaSource(b.imageUrl)) {
          throw new Error('Imagem inválida ou excede o limite de 500KB.');
        }
        next.imageUrl = b.imageUrl;
      }
      if (b.imageCaption !== undefined) next.imageCaption = stripUnsafeText(b.imageCaption, 500);
      if (b.imageRatio !== undefined) next.imageRatio = b.imageRatio;
      if (b.linkUrl !== undefined) {
        if (b.linkUrl && !isSafeHttpUrl(b.linkUrl)) {
          throw new Error('Link incorporado deve começar com http:// ou https://.');
        }
        next.linkUrl = b.linkUrl;
      }
      if (b.linkTitle !== undefined) next.linkTitle = stripUnsafeText(b.linkTitle, 300);
      if (b.linkDescription !== undefined) next.linkDescription = stripUnsafeText(b.linkDescription, 600);
      if (b.linkImageUrl !== undefined && isSafeMediaSource(b.linkImageUrl)) {
        next.linkImageUrl = b.linkImageUrl;
      }
      if (b.linkDomain !== undefined) next.linkDomain = stripUnsafeText(b.linkDomain, 200);
      if (b.linkFavicon !== undefined && isSafeMediaSource(b.linkFavicon)) {
        next.linkFavicon = b.linkFavicon;
      }
      if (b.sourceLinkId !== undefined) next.sourceLinkId = stripUnsafeText(b.sourceLinkId, 100);
      if (b.stickerId !== undefined) next.stickerId = stripUnsafeText(b.stickerId, 120);
      if (b.stickerKind !== undefined) next.stickerKind = b.stickerKind;
      if (b.stickerUrl !== undefined && isSafeMediaSource(b.stickerUrl)) {
        next.stickerUrl = b.stickerUrl;
      }
      if (b.stickerSize !== undefined) next.stickerSize = b.stickerSize;
      if (b.stickerCaption !== undefined) next.stickerCaption = stripUnsafeText(b.stickerCaption, 200);
      return next;
    });
  }

  if (parsed.stickers !== undefined) {
    clean.stickers = parsed.stickers.map((s) => ({
      id: s.id,
      stickerId: stripUnsafeText(s.stickerId, 120),
      kind: s.kind,
      url: s.url && isSafeMediaSource(s.url) ? s.url : undefined,
      placement: s.placement,
      size: s.size || 64,
      rotation: s.rotation || 0,
    }));
  }

  return clean;
}

// List notes for authenticated user
notesRouter.get('/', requireUser, async (req: Request, res: Response) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const rawSort = typeof req.query.sort === 'string' ? req.query.sort : 'updated';
    const sort = rawSort === 'created' || rawSort === 'alpha' ? rawSort : 'updated';
    const notes = await db.getNotes(req.userId!, { q, sort });
    res.json({ notes });
  } catch (err: any) {
    console.error('[Notes GET / Error]:', err);
    res.status(500).json({ error: err.message || 'Erro ao carregar notas' });
  }
});

// Live published themes & banners catalog for Tucky Notes users
notesRouter.get('/catalog', async (_req: Request, res: Response) => {
  try {
    const catalog = await notesCatalogService.getPublicCatalog();
    res.json(catalog);
  } catch (err: any) {
    console.warn('[Notes GET /catalog Warning]:', err.message);
    res.status(200).json({ banners: null, themes: null, fallback: true });
  }
});

// Optional GIPHY proxy (falls back cleanly when GIPHY_API_KEY is absent)
notesRouter.get('/gifs/trending', requireUser, async (req: Request, res: Response) => {
  const apiKey = process.env.GIPHY_API_KEY?.trim();
  if (!apiKey) {
    return res.json({ configured: false, items: [] });
  }
  try {
    const limit = Math.min(24, Math.max(4, parseInt(String(req.query.limit || '18'), 10) || 18));
    const response = await fetch(
      `https://api.giphy.com/v1/gifs/trending?api_key=${encodeURIComponent(apiKey)}&limit=${limit}&rating=g`
    );
    if (!response.ok) {
      return res.json({ configured: true, items: [] });
    }
    const data = await response.json();
    const items = Array.isArray(data?.data)
      ? data.data.map((g: any) => ({
          id: `giphy-${g.id}`,
          title: g.title || 'GIF',
          previewUrl: g.images?.fixed_width_small?.url || g.images?.preview_gif?.url || g.images?.fixed_width?.url,
          url: g.images?.fixed_width?.url || g.images?.original?.url,
          category: 'trending',
        })).filter((g: any) => isSafeHttpUrl(g.url))
      : [];
    res.json({ configured: true, items });
  } catch (err: any) {
    console.warn('[Notes GIFs Trending Error]:', err.message);
    res.json({ configured: true, items: [] });
  }
});

notesRouter.get('/gifs/search', requireUser, async (req: Request, res: Response) => {
  const apiKey = process.env.GIPHY_API_KEY?.trim();
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';
  if (!apiKey) {
    return res.json({ configured: false, items: [] });
  }
  if (!q) {
    return res.json({ configured: true, items: [] });
  }
  try {
    const limit = Math.min(24, Math.max(4, parseInt(String(req.query.limit || '18'), 10) || 18));
    const response = await fetch(
      `https://api.giphy.com/v1/gifs/search?api_key=${encodeURIComponent(apiKey)}&q=${encodeURIComponent(q)}&limit=${limit}&rating=g`
    );
    if (!response.ok) {
      return res.json({ configured: true, items: [] });
    }
    const data = await response.json();
    const items = Array.isArray(data?.data)
      ? data.data.map((g: any) => ({
          id: `giphy-${g.id}`,
          title: g.title || q,
          previewUrl: g.images?.fixed_width_small?.url || g.images?.preview_gif?.url || g.images?.fixed_width?.url,
          url: g.images?.fixed_width?.url || g.images?.original?.url,
          category: 'search',
        })).filter((g: any) => isSafeHttpUrl(g.url))
      : [];
    res.json({ configured: true, items });
  } catch (err: any) {
    console.warn('[Notes GIFs Search Error]:', err.message);
    res.json({ configured: true, items: [] });
  }
});

// Safe URL metadata preview for links embedded inside notes
notesRouter.post('/link-preview', requireUser, async (req: Request, res: Response) => {
  const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
  if (!rawUrl || rawUrl.length > 2048) {
    return res.status(400).json({ error: 'Informe uma URL válida.' });
  }

  try {
    const safeUrl = await assertPublicTargetUrl(rawUrl);
    const meta = await fetchUrlMetadata(safeUrl);
    res.json({
      url: meta.url,
      title: meta.title,
      description: meta.description,
      imageUrl: meta.imageUrl,
      favicon: meta.favicon,
      domain: meta.domain,
    });
  } catch (err: any) {
    return res.status(400).json({ error: err.message || 'URL inválida ou bloqueada.' });
  }
});

// Get single note owned by authenticated user
notesRouter.get('/:id', requireUser, async (req: Request, res: Response) => {
  try {
    const note = await db.getNoteById(req.userId!, req.params.id);
    if (!note) {
      return res.status(404).json({ error: 'Nota não encontrada.' });
    }
    res.json({ note });
  } catch (err: any) {
    console.error('[Notes GET /:id Error]:', err);
    res.status(500).json({ error: err.message || 'Erro ao carregar nota' });
  }
});

// Create note
notesRouter.post('/', requireUser, async (req: Request, res: Response) => {
  try {
    const parsed = NotePayloadSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({ error: 'Dados da nota inválidos.', details: parsed.error.flatten() });
    }
    const clean = sanitizeNotePayload(parsed.data);
    const note = await db.createNote(req.userId!, clean);
    res.status(201).json({ note });
  } catch (err: any) {
    console.error('[Notes POST / Error]:', err);
    res.status(400).json({ error: err.message || 'Erro ao criar nota' });
  }
});

// Update note (PUT & PATCH)
async function handleUpdateNote(req: Request, res: Response) {
  try {
    const parsed = NotePayloadSchema.partial().safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({ error: 'Dados da nota inválidos.', details: parsed.error.flatten() });
    }
    const clean = sanitizeNotePayload(parsed.data);
    const note = await db.updateNote(req.userId!, req.params.id, clean);
    if (!note) {
      return res.status(404).json({ error: 'Nota não encontrada.' });
    }
    res.json({ note });
  } catch (err: any) {
    console.error('[Notes UPDATE Error]:', err);
    res.status(400).json({ error: err.message || 'Erro ao salvar nota' });
  }
}

notesRouter.put('/:id', requireUser, handleUpdateNote);
notesRouter.patch('/:id', requireUser, handleUpdateNote);

// Duplicate note
notesRouter.post('/:id/duplicate', requireUser, async (req: Request, res: Response) => {
  try {
    const copy = await db.duplicateNote(req.userId!, req.params.id);
    if (!copy) {
      return res.status(404).json({ error: 'Nota não encontrada.' });
    }
    res.status(201).json({ note: copy });
  } catch (err: any) {
    console.error('[Notes Duplicate Error]:', err);
    res.status(500).json({ error: err.message || 'Erro ao duplicar nota' });
  }
});

// Delete note
notesRouter.delete('/:id', requireUser, async (req: Request, res: Response) => {
  try {
    const deleted = await db.deleteNote(req.userId!, req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Nota não encontrada.' });
    }
    res.json({ success: true });
  } catch (err: any) {
    console.error('[Notes Delete Error]:', err);
    res.status(500).json({ error: err.message || 'Erro ao excluir nota' });
  }
});
