import { Router, Request, Response } from 'express';
import { requireUser } from '../middleware/auth.js';
import { announcementService } from '../services/announcementService.js';

export const announcementsRouter = Router();

/**
 * GET /api/announcements
 * Lists published announcements available for the authenticated user.
 * Strict data isolation: never relies on client-provided user_id.
 */
announcementsRouter.get('/', requireUser, async (req: Request, res: Response) => {
  const userId = req.userId!;
  try {
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
    const offset = req.query.offset ? parseInt(req.query.offset as string, 10) : 0;

    const result = await announcementService.getUserAnnouncements(userId, { limit, offset });
    res.json(result);
  } catch (err: any) {
    console.error('[User Announcements List Error]:', err);
    res.status(500).json({ error: 'Erro ao listar comunicados', details: err.message });
  }
});

/**
 * GET /api/announcements/:id
 * Retrieves a specific published announcement for the authenticated user.
 */
announcementsRouter.get('/:id', requireUser, async (req: Request, res: Response) => {
  const userId = req.userId!;
  const announcementId = req.params.id;

  try {
    const announcement = await announcementService.getUserAnnouncementById(userId, announcementId);
    res.json(announcement);
  } catch (err: any) {
    console.error('[User Announcement Details Error]:', err);
    const statusCode = err.message?.includes('não encontrado') ? 404 : 403;
    res.status(statusCode).json({ error: err.message });
  }
});

/**
 * POST /api/announcements/:id/view
 * Marks announcement as viewed by the authenticated user.
 * Idempotent:
 * - Updates viewed_at in announcement_recipients
 * - Marks corresponding notification as read in existing notifications table
 * - Preserves announcement and metrics
 * - Notification leaves pending/unread state
 */
announcementsRouter.post('/:id/view', requireUser, async (req: Request, res: Response) => {
  const userId = req.userId!;
  const announcementId = req.params.id;

  try {
    const result = await announcementService.recordAnnouncementView(userId, announcementId);
    res.json(result);
  } catch (err: any) {
    console.error('[Record Announcement View Error]:', err);
    const statusCode = err.message?.includes('não encontrado') ? 404 : 400;
    res.status(statusCode).json({ error: err.message });
  }
});
