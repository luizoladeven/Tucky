import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { requireUser } from '../middleware/auth.js';
import { db } from '../db.js';

export const musicRouter = Router();
musicRouter.use(requireUser);

function stripUnsafeText(input: unknown, maxLen = 120): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .trim()
    .slice(0, maxLen);
}

export function sanitizeMusicMediaUrl(raw: unknown, allowDataImage = false): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed.slice(0, 500);
  }
  if (allowDataImage && /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmed) && trimmed.length <= 1_200_000) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed.slice(0, 1200);
    }
  } catch {}
  return null;
}

export function mapTuckyMusicRow(r: any) {
  return {
    id: r.id,
    title: r.title,
    artist: r.artist,
    coverUrl: r.cover_url || null,
    audioUrl: r.audio_url,
    durationSec: Number(r.duration_sec || 120),
    defaultStartSec: Math.max(0, Number(r.default_start_sec || 0)),
    accentColor: r.accent_color || '#F26398',
    status: (r.status || 'pending') as 'pending' | 'approved' | 'rejected',
    submittedByUserId: r.submitted_by_user_id || null,
    submittedBy: r.submitter_name
      ? {
          id: r.submitted_by_user_id,
          name: r.submitter_name,
          email: r.submitter_email || null,
          username: r.submitter_username || null,
        }
      : null,
    reviewedByAdminId: r.reviewed_by_admin_id || null,
    reviewedAt: r.reviewed_at ? new Date(r.reviewed_at).toISOString() : null,
    createdAt: new Date(r.created_at).toISOString(),
    updatedAt: new Date(r.updated_at).toISOString(),
  };
}

// ============================================================================
// GET /api/music/tracks — Public Tucky Music catalog (approved tracks)
// ============================================================================
musicRouter.get('/tracks', async (req: Request, res: Response) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const params: any[] = [];
    let sql = `
      SELECT t.*, u.name AS submitter_name, u.username AS submitter_username
      FROM tucky_music_tracks t
      LEFT JOIN users u ON u.id = t.submitted_by_user_id
      WHERE t.status = 'approved'
    `;
    if (q) {
      params.push(`%${q}%`);
      sql += ` AND (LOWER(t.title) LIKE $1 OR LOWER(t.artist) LIKE $1)`;
    }
    sql += ` ORDER BY t.created_at DESC LIMIT 200`;

    const result = await db.query(sql, params);
    res.json({
      tracks: result.rows.map(mapTuckyMusicRow),
    });
  } catch (err: any) {
    console.error('[TuckyMusic] GET /tracks error:', err?.message);
    res.status(500).json({ error: 'Falha ao carregar músicas do Tucky Music.' });
  }
});

// ============================================================================
// GET /api/music/my-submissions — Current user's submissions & review status
// ============================================================================
musicRouter.get('/my-submissions', async (req: Request, res: Response) => {
  try {
    const result = await db.query(
      `SELECT * FROM tucky_music_tracks
       WHERE submitted_by_user_id = $1
       ORDER BY created_at DESC
       LIMIT 50`,
      [req.userId!]
    );
    res.json({
      submissions: result.rows.map(mapTuckyMusicRow),
    });
  } catch (err: any) {
    console.error('[TuckyMusic] GET /my-submissions error:', err?.message);
    res.status(500).json({ error: 'Falha ao carregar seus envios.' });
  }
});

const submitTrackSchema = z.object({
  title: z.string().min(1).max(100),
  artist: z.string().min(1).max(80),
  audioUrl: z.string().min(1).max(1200),
  coverUrl: z.string().max(1_200_000).nullable().optional(),
  durationSec: z.number().min(1).max(3600).optional(),
  defaultStartSec: z.number().min(0).max(3600).optional(),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
});

// ============================================================================
// POST /api/music/submissions — User submits a MiniDisc track to Tucky Music
// ============================================================================
musicRouter.post('/submissions', async (req: Request, res: Response) => {
  try {
    const userId = req.userId!;
    await db.ensureUser(userId, req.user?.name || 'Usuário');

    const parsed = submitTrackSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Preencha título, artista e áudio válidos.' });
    }

    const title = stripUnsafeText(parsed.data.title, 80);
    const artist = stripUnsafeText(parsed.data.artist, 60);
    const audioUrl = sanitizeMusicMediaUrl(parsed.data.audioUrl, false);
    const coverUrl = parsed.data.coverUrl ? sanitizeMusicMediaUrl(parsed.data.coverUrl, true) : null;

    if (!title || !artist || !audioUrl) {
      return res.status(400).json({ error: 'Música, artista e link/arquivo de áudio são obrigatórios.' });
    }

    // Avoid duplicate pending submission with the exact same audio & user within last hour
    const existing = await db.query(
      `SELECT id FROM tucky_music_tracks
       WHERE submitted_by_user_id = $1
         AND audio_url = $2
         AND status = 'pending'
       LIMIT 1`,
      [userId, audioUrl]
    );
    if (existing.rows.length > 0) {
      return res.status(409).json({
        error: 'Essa música já foi enviada e aguarda aprovação no Tucky Music.',
      });
    }

    const trackId = `tmus-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
    const durationSec = Math.max(5, Math.min(3600, Math.round(Number(parsed.data.durationSec || 120))));
    const defaultStartSec = Math.max(
      0,
      Math.min(Math.max(0, durationSec - 5), Math.round(Number(parsed.data.defaultStartSec || 0)))
    );
    const accentColor = parsed.data.accentColor || '#F26398';

    const inserted = await db.query(
      `INSERT INTO tucky_music_tracks (
         id, title, artist, cover_url, audio_url, duration_sec, default_start_sec, accent_color,
         status, submitted_by_user_id, created_at, updated_at
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pending', $9, NOW(), NOW())
       RETURNING *`,
      [trackId, title, artist, coverUrl, audioUrl, durationSec, defaultStartSec, accentColor, userId]
    );

    res.status(201).json({
      track: mapTuckyMusicRow(inserted.rows[0]),
      message: 'Enviada para análise! Se aprovada, ficará disponível no Tucky Music.',
    });
  } catch (err: any) {
    console.error('[TuckyMusic] POST /submissions error:', err?.message);
    res.status(500).json({ error: 'Falha ao enviar música para o Tucky Music.' });
  }
});
