import express, { Router, Request, Response } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { requireAdmin, requireSuperAdmin } from '../middleware/auth.js';
import { adminRateLimiter } from '../middleware/rateLimit.js';
import { adminService } from '../services/adminService.js';
import { announcementService } from '../services/announcementService.js';
import { reviewService } from '../services/reviewService.js';
import { notesCatalogService } from '../services/notesCatalogService.js';
import { db } from '../db.js';
import { FEED_MEDIA_DIR, detectAudioFormat } from './feed.js';
import { mapTuckyMusicRow, sanitizeMusicMediaUrl } from './music.js';

export const adminRouter = Router();

// Apply rate limiter to all administrative routes
adminRouter.use(adminRateLimiter());

/**
 * GET /api/admin/verify
 * Verifies admin authorization
 */
adminRouter.get('/verify', requireAdmin, async (req: Request, res: Response) => {
  res.json({
    authorized: true,
    message: 'Acesso administrativo verificado com sucesso.',
    user: req.user,
  });
});

/**
 * GET /api/admin/overview
 * Global analytics from real database aggregations only
 */
adminRouter.get('/overview', requireAdmin, async (req: Request, res: Response) => {
  try {
    const overview = await adminService.getOverview();
    res.json(overview);
  } catch (err: any) {
    console.error('[Admin Overview Error]:', err);
    res.status(500).json({ error: 'Erro ao calcular métricas administrativas', details: err.message });
  }
});

/**
 * GET /api/admin/billing
 * Real Polar subscriptions and billing analytics from subscriptions table
 */
adminRouter.get('/billing', requireAdmin, async (req: Request, res: Response) => {
  try {
    const { q, status, plan, limit, offset } = req.query;

    const parsedLimit = limit ? parseInt(limit as string, 10) : undefined;
    const parsedOffset = offset ? parseInt(offset as string, 10) : undefined;

    const result = await adminService.getSubscriptionsBilling({
      q: typeof q === 'string' ? q : undefined,
      status: typeof status === 'string' ? status : undefined,
      plan: typeof plan === 'string' ? plan : undefined,
      limit: parsedLimit,
      offset: parsedOffset,
    });

    res.json(result);
  } catch (err: any) {
    console.error('[Admin Billing Error]:', err);
    res.status(500).json({ error: 'Erro ao consultar faturamento e assinaturas', details: err.message });
  }
});

/**
 * GET /api/admin/users
 * Paginated users list with search and filters
 */
adminRouter.get('/users', requireAdmin, async (req: Request, res: Response) => {
  try {
    const { q, role, status, isPro, limit, offset, cursor } = req.query;

    const parsedIsPro = isPro === 'true' ? true : isPro === 'false' ? false : undefined;
    const parsedLimit = limit ? parseInt(limit as string, 10) : undefined;
    const parsedOffset = offset ? parseInt(offset as string, 10) : undefined;

    const validRoles = ['user', 'admin', 'superadmin'];
    const validStatuses = ['active', 'suspended', 'banned'];

    const filterRole = typeof role === 'string' && validRoles.includes(role) ? (role as any) : undefined;
    const filterStatus = typeof status === 'string' && validStatuses.includes(status) ? (status as any) : undefined;

    const result = await adminService.getUsers({
      q: typeof q === 'string' ? q : undefined,
      role: filterRole,
      status: filterStatus,
      isPro: parsedIsPro,
      limit: parsedLimit,
      offset: parsedOffset,
      cursor: typeof cursor === 'string' ? cursor : undefined,
    });

    res.json(result);
  } catch (err: any) {
    console.error('[Admin Users Error]:', err);
    res.status(500).json({ error: 'Erro ao listar usuários', details: err.message });
  }
});

/**
 * GET /api/admin/users/:id
 * Aggregate user details, plan, collections, and stats
 */
adminRouter.get('/users/:id', requireAdmin, async (req: Request, res: Response) => {
  try {
    const userId = req.params.id;
    if (!userId) {
      return res.status(400).json({ error: 'ID do usuário é obrigatório.' });
    }

    const details = await adminService.getUserDetails(userId);
    if (!details) {
      return res.status(404).json({ error: 'Usuário não encontrado.' });
    }

    res.json(details);
  } catch (err: any) {
    console.error('[Admin User Details Error]:', err);
    res.status(500).json({ error: 'Erro ao carregar detalhes do usuário', details: err.message });
  }
});

/**
 * PATCH /api/admin/users/:id/plan
 * Alter user plan (Free <-> Pro)
 */
adminRouter.patch('/users/:id/plan', requireAdmin, async (req: Request, res: Response) => {
  try {
    const userId = req.params.id;
    const { isPro, reason } = req.body;

    if (typeof isPro !== 'boolean') {
      return res.status(400).json({
        error: 'Parâmetro inválido: "isPro" deve ser um booleano (true ou false).',
      });
    }

    const clientIp = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || req.ip) as string | undefined;
    const userAgent = req.headers['user-agent'] as string | undefined;

    const result = await adminService.updateUserPlan({
      userId,
      isPro,
      reason,
      adminId: req.user!.id,
      ipAddress: clientIp,
      userAgent,
    });

    res.json({
      success: true,
      message: `Plano do usuário alterado com sucesso para ${result.newPlan.toUpperCase()}.`,
      ...result,
    });
  } catch (err: any) {
    console.error('[Admin Update Plan Error]:', err);
    const status = err.message?.includes('não encontrado') ? 404 : 400;
    res.status(status).json({ error: err.message });
  }
});

/**
 * PATCH /api/admin/users/:id/status
 * Alter user status (active, suspended, banned)
 */
adminRouter.patch('/users/:id/status', requireAdmin, async (req: Request, res: Response) => {
  try {
    const userId = req.params.id;
    const { status, reason } = req.body;

    const validStatuses = ['active', 'suspended', 'banned'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({
        error: `Status inválido. Valores permitidos: ${validStatuses.join(', ')}.`,
      });
    }

    if (status === 'suspended' || status === 'banned') {
      if (!reason || typeof reason !== 'string' || reason.trim().length === 0) {
        return res.status(400).json({
          error: 'Justificativa obrigatória para suspensão ou banimento.',
          code: 'REASON_REQUIRED',
        });
      }
    }

    const clientIp = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || req.ip) as string | undefined;
    const userAgent = req.headers['user-agent'] as string | undefined;

    const result = await adminService.updateUserStatus({
      userId,
      status,
      adminId: req.user!.id,
      adminRole: req.user!.role as 'admin' | 'superadmin',
      reason: typeof reason === 'string' ? reason.trim() : undefined,
      ipAddress: clientIp,
      userAgent,
    });

    res.json({
      success: true,
      message: `Status do usuário alterado para "${result.newStatus}".`,
      ...result,
    });
  } catch (err: any) {
    console.error('[Admin Update Status Error]:', err);
    const isForbidden = err.message?.includes('negada') || err.message?.includes('Superadministrador');
    const isNotFound = err.message?.includes('não encontrado');
    const statusCode = isForbidden ? 403 : isNotFound ? 404 : 400;
    res.status(statusCode).json({ error: err.message });
  }
});

/**
 * PATCH /api/admin/users/:id/role
 * Alter user role (user, admin, superadmin)
 * STRICTLY PROTECTED BY requireSuperAdmin!
 */
adminRouter.patch('/users/:id/role', requireSuperAdmin, async (req: Request, res: Response) => {
  try {
    const userId = req.params.id;
    const { role, reason } = req.body;

    const validRoles = ['user', 'admin', 'superadmin'];
    if (!role || !validRoles.includes(role)) {
      return res.status(400).json({
        error: `Role inválida. Valores permitidos: ${validRoles.join(', ')}.`,
      });
    }

    const clientIp = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || req.ip) as string | undefined;
    const userAgent = req.headers['user-agent'] as string | undefined;

    const result = await adminService.updateUserRole({
      userId,
      role,
      adminId: req.user!.id,
      reason,
      ipAddress: clientIp,
      userAgent,
    });

    res.json({
      success: true,
      message: `Role do usuário alterada para "${result.newRole}".`,
      ...result,
    });
  } catch (err: any) {
    console.error('[Admin Update Role Error]:', err);
    const isForbidden = err.message?.includes('negada') || err.message?.includes('Superadministrador');
    const isNotFound = err.message?.includes('não encontrado');
    const statusCode = isForbidden ? 403 : isNotFound ? 404 : 400;
    res.status(statusCode).json({ error: err.message });
  }
});

/**
 * GET /api/admin/audit-logs
 * Paginated administrative audit logs with filtering
 */
adminRouter.get('/audit-logs', requireAdmin, async (req: Request, res: Response) => {
  try {
    const { adminId, action, targetType, targetId, startDate, endDate, limit, offset } = req.query;

    const parsedLimit = limit ? parseInt(limit as string, 10) : undefined;
    const parsedOffset = offset ? parseInt(offset as string, 10) : undefined;

    const result = await adminService.getAuditLogs({
      adminId: typeof adminId === 'string' ? adminId : undefined,
      action: typeof action === 'string' ? action : undefined,
      targetType: typeof targetType === 'string' ? targetType : undefined,
      targetId: typeof targetId === 'string' ? targetId : undefined,
      startDate: typeof startDate === 'string' ? startDate : undefined,
      endDate: typeof endDate === 'string' ? endDate : undefined,
      limit: parsedLimit,
      offset: parsedOffset,
    });

    res.json(result);
  } catch (err: any) {
    console.error('[Admin Audit Logs Error]:', err);
    res.status(500).json({ error: 'Erro ao buscar registros de auditoria', details: err.message });
  }
});

/**
 * GET /api/admin/system/health
 * System diagnostics, uptime, pool stats, and row counts
 */
adminRouter.get('/system/health', requireAdmin, async (req: Request, res: Response) => {
  try {
    const health = await adminService.getSystemHealth();
    res.json(health);
  } catch (err: any) {
    console.error('[Admin System Health Error]:', err);
    res.status(500).json({ error: 'Erro ao verificar integridade do sistema', details: err.message });
  }
});

/**
 * GET /api/admin/content/links
 * Search and list all links with moderation flags and soft delete status
 */
adminRouter.get('/content/links', requireAdmin, async (req: Request, res: Response) => {
  try {
    const { q, isFlagged, isDeleted, domain, userId, limit, offset } = req.query;

    const parsedLimit = limit ? parseInt(limit as string, 10) : undefined;
    const parsedOffset = offset ? parseInt(offset as string, 10) : undefined;
    const parsedFlagged = isFlagged === 'true' ? true : isFlagged === 'false' ? false : undefined;
    const parsedDeleted = isDeleted === 'true' ? true : isDeleted === 'false' ? false : undefined;

    const result = await adminService.getContentLinks({
      q: typeof q === 'string' ? q : undefined,
      isFlagged: parsedFlagged,
      isDeleted: parsedDeleted,
      domain: typeof domain === 'string' ? domain : undefined,
      userId: typeof userId === 'string' ? userId : undefined,
      limit: parsedLimit,
      offset: parsedOffset,
    });

    res.json(result);
  } catch (err: any) {
    console.error('[Admin Content Links Error]:', err);
    res.status(500).json({ error: 'Erro ao buscar links para moderação', details: err.message });
  }
});

/**
 * PATCH /api/admin/links/:id/flag
 * Flag or unflag a link with mandatory audit logging
 */
adminRouter.patch('/links/:id/flag', requireAdmin, async (req: Request, res: Response) => {
  try {
    const { id: linkId } = req.params;
    const { flagged, reason } = req.body;

    if (typeof flagged !== 'boolean') {
      return res.status(400).json({ error: 'O campo "flagged" deve ser booleano (true ou false).' });
    }

    const clientIp = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || req.ip) as string | undefined;
    const userAgent = req.headers['user-agent'] as string | undefined;

    const result = await adminService.flagLink({
      linkId,
      flagged,
      reason: typeof reason === 'string' ? reason : undefined,
      adminId: req.user!.id,
      ipAddress: clientIp,
      userAgent,
    });

    res.json({
      success: true,
      message: flagged ? 'Link sinalizado com sucesso.' : 'Sinalização removida com sucesso.',
      ...result,
    });
  } catch (err: any) {
    console.error('[Admin Flag Link Error]:', err);
    const statusCode = err.message?.includes('não encontrado') ? 404 : 400;
    res.status(statusCode).json({ error: err.message });
  }
});

/**
 * DELETE /api/admin/links/:id
 * Soft delete a link (preserves row, marks deleted_at)
 */
adminRouter.delete('/links/:id', requireAdmin, async (req: Request, res: Response) => {
  try {
    const { id: linkId } = req.params;
    const reason = (req.body?.reason || req.query?.reason) as string | undefined;

    const clientIp = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || req.ip) as string | undefined;
    const userAgent = req.headers['user-agent'] as string | undefined;

    const result = await adminService.softDeleteLink({
      linkId,
      reason,
      adminId: req.user!.id,
      ipAddress: clientIp,
      userAgent,
    });

    res.json({
      success: true,
      message: 'Link excluído logicamente (soft delete) com sucesso.',
      ...result,
    });
  } catch (err: any) {
    console.error('[Admin Soft Delete Link Error]:', err);
    const statusCode = err.message?.includes('não encontrado') ? 404 : 400;
    res.status(statusCode).json({ error: err.message });
  }
});

/**
 * POST /api/admin/links/:id/restore
 * Restores a soft-deleted link back to active state
 */
adminRouter.post('/links/:id/restore', requireAdmin, async (req: Request, res: Response) => {
  try {
    const { id: linkId } = req.params;
    const { reason } = req.body;

    const clientIp = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || req.ip) as string | undefined;
    const userAgent = req.headers['user-agent'] as string | undefined;

    const result = await adminService.restoreLink({
      linkId,
      reason: typeof reason === 'string' ? reason : undefined,
      adminId: req.user!.id,
      ipAddress: clientIp,
      userAgent,
    });

    res.json({
      success: true,
      message: 'Link restaurado com sucesso.',
      ...result,
    });
  } catch (err: any) {
    console.error('[Admin Restore Link Error]:', err);
    const statusCode = err.message?.includes('não encontrado') ? 404 : 400;
    res.status(statusCode).json({ error: err.message });
  }
});

/**
 * GET /api/admin/blacklist
 * List all blacklisted domains
 */
adminRouter.get('/blacklist', requireAdmin, async (req: Request, res: Response) => {
  try {
    const blacklist = await adminService.getDomainBlacklist();
    res.json({ blacklist, total: blacklist.length });
  } catch (err: any) {
    console.error('[Admin Get Blacklist Error]:', err);
    res.status(500).json({ error: 'Erro ao buscar blacklist de domínios', details: err.message });
  }
});

/**
 * POST /api/admin/blacklist
 * Add domain to blacklist
 */
adminRouter.post('/blacklist', requireAdmin, async (req: Request, res: Response) => {
  try {
    const { domain, reason } = req.body;

    if (!domain || typeof domain !== 'string' || !domain.trim()) {
      return res.status(400).json({ error: 'O campo "domain" é obrigatório.' });
    }

    const clientIp = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || req.ip) as string | undefined;
    const userAgent = req.headers['user-agent'] as string | undefined;

    const result = await adminService.addDomainToBlacklist({
      domain,
      reason: typeof reason === 'string' ? reason : undefined,
      adminId: req.user!.id,
      ipAddress: clientIp,
      userAgent,
    });

    res.status(201).json({
      success: true,
      message: `Domínio "${result.domain}" adicionado à blacklist com sucesso.`,
      ...result,
    });
  } catch (err: any) {
    console.error('[Admin Add Blacklist Error]:', err);
    const isConflict = err.message?.includes('já está cadastrado');
    const statusCode = isConflict ? 409 : 400;
    res.status(statusCode).json({ error: err.message });
  }
});

/**
 * DELETE /api/admin/blacklist/:id
 * Remove domain from blacklist
 */
adminRouter.delete('/blacklist/:id', requireAdmin, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const clientIp = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || req.ip) as string | undefined;
    const userAgent = req.headers['user-agent'] as string | undefined;

    const result = await adminService.removeDomainFromBlacklist({
      id,
      adminId: req.user!.id,
      ipAddress: clientIp,
      userAgent,
    });

    res.json({
      success: true,
      message: `Domínio "${result.removedDomain}" removido da blacklist.`,
      ...result,
    });
  } catch (err: any) {
    console.error('[Admin Remove Blacklist Error]:', err);
    const statusCode = err.message?.includes('não encontrado') ? 404 : 400;
    res.status(statusCode).json({ error: err.message });
  }
});

/**
 * GET /api/admin/feedbacks
 * List feedbacks for admin
 */
adminRouter.get('/feedbacks', requireAdmin, async (req: Request, res: Response) => {
  try {
    const q = req.query.q as string | undefined;
    const status = req.query.status as string | undefined;
    const origin = req.query.origin as string | undefined;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
    const offset = req.query.offset ? parseInt(req.query.offset as string, 10) : 0;

    const result = await adminService.getFeedbacks({ q, status, origin, limit, offset });
    res.json(result);
  } catch (err: any) {
    console.error('[Admin Get Feedbacks Error]:', err);
    res.status(500).json({ error: 'Erro ao listar feedbacks', details: err.message });
  }
});

/**
 * GET /api/admin/feedbacks/:id
 * Get feedback details for admin
 */
adminRouter.get('/feedbacks/:id', requireAdmin, async (req: Request, res: Response) => {
  try {
    const feedbackId = req.params.id;
    const clientIp = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || req.ip) as string | undefined;
    const userAgent = req.headers['user-agent'] as string | undefined;

    const result = await adminService.getFeedbackDetails({
      feedbackId,
      adminId: req.user!.id,
      ipAddress: clientIp,
      userAgent,
    });

    if (!result) {
      return res.status(404).json({ error: 'Feedback não encontrado.' });
    }

    res.json(result);
  } catch (err: any) {
    console.error('[Admin Get Feedback Details Error]:', err);
    res.status(500).json({ error: 'Erro ao carregar feedback', details: err.message });
  }
});

/**
 * POST /api/admin/feedbacks/:id/reply
 * Admin replies to feedback
 */
adminRouter.post('/feedbacks/:id/reply', requireAdmin, async (req: Request, res: Response) => {
  try {
    const feedbackId = req.params.id;
    const { message } = req.body;

    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'A mensagem de resposta é obrigatória.' });
    }
    const trimmed = message.trim();
    if (trimmed.length > 2000) {
      return res.status(400).json({ error: 'A mensagem não pode exceder 2000 caracteres.' });
    }

    const clientIp = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || req.ip) as string | undefined;
    const userAgent = req.headers['user-agent'] as string | undefined;

    const result = await adminService.replyFeedback({
      feedbackId,
      adminId: req.user!.id,
      message: trimmed,
      ipAddress: clientIp,
      userAgent,
    });

    res.json(result);
  } catch (err: any) {
    console.error('[Admin Reply Feedback Error]:', err);
    const status = err.message?.includes('não encontrado') ? 404 : 500;
    res.status(status).json({ error: err.message });
  }
});

/**
 * ============================================================================
 * CENTRAL DE COMUNICADOS (ANNOUNCEMENTS ADMIN APIS)
 * ============================================================================
 */

/**
 * POST /api/admin/announcements
 * Creates a new announcement draft
 */
adminRouter.post('/announcements', requireAdmin, async (req: Request, res: Response) => {
  try {
    const clientIp = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || req.ip) as string | undefined;
    const userAgent = req.headers['user-agent'] as string | undefined;

    const announcement = await announcementService.createAnnouncement(
      req.user!.id,
      req.body,
      { ipAddress: clientIp, userAgent }
    );

    res.status(201).json(announcement);
  } catch (err: any) {
    console.error('[Admin Create Announcement Error]:', err);
    res.status(400).json({ error: err.message });
  }
});

/**
 * GET /api/admin/announcements
 * Lists announcements with pagination, search, and filtering
 */
adminRouter.get('/announcements', requireAdmin, async (req: Request, res: Response) => {
  try {
    const { q, status, type, audience_type, limit, offset, page } = req.query;

    const result = await announcementService.getAdminAnnouncements({
      q: typeof q === 'string' ? q : undefined,
      status: typeof status === 'string' ? status : undefined,
      type: typeof type === 'string' ? type : undefined,
      audience_type: typeof audience_type === 'string' ? audience_type : undefined,
      limit: limit ? parseInt(limit as string, 10) : undefined,
      offset: offset ? parseInt(offset as string, 10) : undefined,
      page: page ? parseInt(page as string, 10) : undefined,
    });

    res.json(result);
  } catch (err: any) {
    console.error('[Admin List Announcements Error]:', err);
    res.status(500).json({ error: 'Erro ao listar comunicados', details: err.message });
  }
});

/**
 * GET /api/admin/announcements/:id
 * Retrieves announcement details and metrics
 */
adminRouter.get('/announcements/:id', requireAdmin, async (req: Request, res: Response) => {
  try {
    const announcement = await announcementService.getAdminAnnouncementById(req.params.id);
    res.json(announcement);
  } catch (err: any) {
    console.error('[Admin Get Announcement Error]:', err);
    const status = err.message?.includes('não encontrado') ? 404 : 500;
    res.status(status).json({ error: err.message });
  }
});

/**
 * PATCH /api/admin/announcements/:id
 * Updates announcement content / settings
 */
adminRouter.patch('/announcements/:id', requireAdmin, async (req: Request, res: Response) => {
  try {
    const clientIp = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || req.ip) as string | undefined;
    const userAgent = req.headers['user-agent'] as string | undefined;

    const announcement = await announcementService.updateAnnouncement(
      req.user!.id,
      req.params.id,
      req.body,
      { ipAddress: clientIp, userAgent }
    );

    res.json(announcement);
  } catch (err: any) {
    console.error('[Admin Update Announcement Error]:', err);
    const status = err.message?.includes('não encontrado') ? 404 : 400;
    res.status(status).json({ error: err.message });
  }
});

/**
 * POST /api/admin/announcements/:id/publish
 * Publishes announcement and generates notifications using existing notifications system
 */
adminRouter.post('/announcements/:id/publish', requireAdmin, async (req: Request, res: Response) => {
  try {
    const clientIp = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || req.ip) as string | undefined;
    const userAgent = req.headers['user-agent'] as string | undefined;

    const result = await announcementService.publishAnnouncement(
      req.user!.id,
      req.params.id,
      { ipAddress: clientIp, userAgent }
    );

    res.json(result);
  } catch (err: any) {
    console.error('[Admin Publish Announcement Error]:', err);
    const status = err.message?.includes('não encontrado') ? 404 : 400;
    res.status(status).json({ error: err.message });
  }
});

/**
 * POST /api/admin/announcements/:id/archive
 * Archives an announcement
 */
adminRouter.post('/announcements/:id/archive', requireAdmin, async (req: Request, res: Response) => {
  try {
    const clientIp = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || req.ip) as string | undefined;
    const userAgent = req.headers['user-agent'] as string | undefined;

    const result = await announcementService.archiveAnnouncement(
      req.user!.id,
      req.params.id,
      { ipAddress: clientIp, userAgent }
    );

    res.json(result);
  } catch (err: any) {
    console.error('[Admin Archive Announcement Error]:', err);
    const status = err.message?.includes('não encontrado') ? 404 : 400;
    res.status(status).json({ error: err.message });
  }
});

/**
 * GET /api/admin/announcements/:id/metrics
 * Returns real reach, delivery, and viewing metrics
 */
adminRouter.get('/announcements/:id/metrics', requireAdmin, async (req: Request, res: Response) => {
  try {
    const metrics = await announcementService.getAnnouncementMetrics(req.params.id);
    res.json(metrics);
  } catch (err: any) {
    console.error('[Admin Get Announcement Metrics Error]:', err);
    const status = err.message?.includes('não encontrado') ? 404 : 500;
    res.status(status).json({ error: err.message });
  }
});

/**
 * GET /api/admin/announcements/:id/recipients
 * Returns paginated recipients with view status and timestamps
 */
adminRouter.get('/announcements/:id/recipients', requireAdmin, async (req: Request, res: Response) => {
  try {
    const { viewed, q, limit, offset, page } = req.query;

    const result = await announcementService.getAnnouncementRecipients(req.params.id, {
      viewed: typeof viewed === 'string' ? viewed : undefined,
      q: typeof q === 'string' ? q : undefined,
      limit: limit ? parseInt(limit as string, 10) : undefined,
      offset: offset ? parseInt(offset as string, 10) : undefined,
      page: page ? parseInt(page as string, 10) : undefined,
    });

    res.json(result);
  } catch (err: any) {
    console.error('[Admin Get Announcement Recipients Error]:', err);
    const status = err.message?.includes('não encontrado') ? 404 : 500;
    res.status(status).json({ error: err.message });
  }
});

/**
 * GET /api/admin/reviews
 * List reviews with pagination, search, status and placement filters
 */
adminRouter.get('/reviews', requireAdmin, async (req: Request, res: Response) => {
  try {
    const { status, placement, q, limit, offset } = req.query;
    const result = await reviewService.getAdminReviews({
      status: typeof status === 'string' ? status : undefined,
      placement: typeof placement === 'string' ? placement : undefined,
      q: typeof q === 'string' ? q : undefined,
      limit: limit ? parseInt(limit as string, 10) : undefined,
      offset: offset ? parseInt(offset as string, 10) : undefined,
    });
    res.json(result);
  } catch (err: any) {
    console.error('[Admin List Reviews Error]:', err);
    res.status(500).json({ error: 'Erro ao listar avaliações', details: err.message });
  }
});

/**
 * GET /api/admin/reviews/:id
 * Get review details
 */
adminRouter.get('/reviews/:id', requireAdmin, async (req: Request, res: Response) => {
  try {
    const review = await reviewService.getAdminReviewById(req.params.id);
    if (!review) {
      return res.status(404).json({ error: 'Avaliação não encontrada.' });
    }
    res.json(review);
  } catch (err: any) {
    console.error('[Admin Get Review Details Error]:', err);
    res.status(500).json({ error: 'Erro ao carregar avaliação', details: err.message });
  }
});

/**
 * PATCH /api/admin/reviews/:id
 * Moderate review (status, placements, moderation note)
 */
adminRouter.patch('/reviews/:id', requireAdmin, async (req: Request, res: Response) => {
  try {
    const clientIp = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || req.ip) as string | undefined;
    const userAgent = req.headers['user-agent'] as string | undefined;

    const result = await reviewService.moderateReview(
      req.user!.id,
      req.params.id,
      req.body,
      { ipAddress: clientIp, userAgent }
    );
    res.json(result);
  } catch (err: any) {
    console.error('[Admin Moderate Review Error]:', err);
    const status = err.message?.includes('não encontrada') ? 404 : 400;
    res.status(status).json({ error: err.message });
  }
});

/**
 * TUCKY NOTES ADMIN STUDIO (/api/admin/notes/*)
 */
adminRouter.get('/notes/catalog', requireAdmin, async (_req: Request, res: Response) => {
  try {
    const data = await notesCatalogService.getAdminDashboardData();
    res.json(data);
  } catch (err: any) {
    console.error('[Admin Notes Catalog Error]:', err);
    res.status(500).json({ error: 'Erro ao carregar catálogo do Tucky Notes', details: err.message });
  }
});

adminRouter.post('/notes/banners', requireAdmin, async (req: Request, res: Response) => {
  try {
    const clientIp = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || req.ip) as string | undefined;
    const userAgent = req.headers['user-agent'] as string | undefined;
    const banner = await notesCatalogService.createBanner(req.user!.id, req.body || {}, {
      ipAddress: clientIp,
      userAgent,
    });
    res.status(201).json({ success: true, banner });
  } catch (err: any) {
    console.error('[Admin Create Note Banner Error]:', err);
    res.status(400).json({ error: err.message || 'Erro ao criar banner' });
  }
});

adminRouter.patch('/notes/banners/:id', requireAdmin, async (req: Request, res: Response) => {
  try {
    const clientIp = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || req.ip) as string | undefined;
    const userAgent = req.headers['user-agent'] as string | undefined;
    const banner = await notesCatalogService.updateBanner(req.user!.id, req.params.id, req.body || {}, {
      ipAddress: clientIp,
      userAgent,
    });
    res.json({ success: true, banner });
  } catch (err: any) {
    console.error('[Admin Update Note Banner Error]:', err);
    const status = err.message?.includes('não encontrado') ? 404 : 400;
    res.status(status).json({ error: err.message || 'Erro ao atualizar banner' });
  }
});

adminRouter.delete('/notes/banners/:id', requireAdmin, async (req: Request, res: Response) => {
  try {
    const clientIp = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || req.ip) as string | undefined;
    const userAgent = req.headers['user-agent'] as string | undefined;
    await notesCatalogService.deleteBanner(req.user!.id, req.params.id, {
      ipAddress: clientIp,
      userAgent,
    });
    res.json({ success: true });
  } catch (err: any) {
    console.error('[Admin Delete Note Banner Error]:', err);
    const status = err.message?.includes('não encontrado') ? 404 : 400;
    res.status(status).json({ error: err.message || 'Erro ao remover banner' });
  }
});

adminRouter.post('/notes/themes', requireAdmin, async (req: Request, res: Response) => {
  try {
    const clientIp = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || req.ip) as string | undefined;
    const userAgent = req.headers['user-agent'] as string | undefined;
    const theme = await notesCatalogService.createTheme(req.user!.id, req.body || {}, {
      ipAddress: clientIp,
      userAgent,
    });
    res.status(201).json({ success: true, theme });
  } catch (err: any) {
    console.error('[Admin Create Note Theme Error]:', err);
    res.status(400).json({ error: err.message || 'Erro ao criar tema' });
  }
});

adminRouter.patch('/notes/themes/:id', requireAdmin, async (req: Request, res: Response) => {
  try {
    const clientIp = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || req.ip) as string | undefined;
    const userAgent = req.headers['user-agent'] as string | undefined;
    const theme = await notesCatalogService.updateTheme(req.user!.id, req.params.id, req.body || {}, {
      ipAddress: clientIp,
      userAgent,
    });
    res.json({ success: true, theme });
  } catch (err: any) {
    console.error('[Admin Update Note Theme Error]:', err);
    const status = err.message?.includes('não encontrado') ? 404 : 400;
    res.status(status).json({ error: err.message || 'Erro ao atualizar tema' });
  }
});

adminRouter.delete('/notes/themes/:id', requireAdmin, async (req: Request, res: Response) => {
  try {
    const clientIp = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || req.ip) as string | undefined;
    const userAgent = req.headers['user-agent'] as string | undefined;
    await notesCatalogService.deleteTheme(req.user!.id, req.params.id, {
      ipAddress: clientIp,
      userAgent,
    });
    res.json({ success: true });
  } catch (err: any) {
    console.error('[Admin Delete Note Theme Error]:', err);
    const status = err.message?.includes('não encontrado') ? 404 : 400;
    res.status(status).json({ error: err.message || 'Erro ao remover tema' });
  }
});

/**
 * TUCKY MUSIC STUDIO & CURATION (/api/admin/music/*)
 */
adminRouter.post(
  '/music/upload-audio',
  requireAdmin,
  express.raw({
    type: () => true,
    limit: '16mb',
  }),
  async (req: Request, res: Response) => {
    try {
      const body = req.body;
      if (!Buffer.isBuffer(body) || body.length === 0) {
        return res.status(400).json({ error: 'Arquivo de áudio vazio ou inválido.' });
      }
      if (body.length > 16 * 1024 * 1024) {
        return res.status(413).json({ error: 'O áudio deve ter no máximo 16 MB.' });
      }

      const detected = detectAudioFormat(body);
      if (!detected) {
        return res.status(415).json({ error: 'Formato não suportado. Use MP3, M4A, WAV ou OGG.' });
      }

      const rawDuration = Number(req.headers['x-audio-duration']);
      const safeDuration =
        Number.isFinite(rawDuration) && rawDuration > 0
          ? Math.min(3600, Math.round(rawDuration * 10) / 10)
          : 120;

      const filename = `${crypto.randomUUID()}.${detected.ext}`;
      await db.query(
        `INSERT INTO feed_media (id, user_id, mime_type, size_bytes, duration_sec, data)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (id) DO NOTHING`,
        [filename, req.user!.id, detected.mime, body.length, safeDuration, body]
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
      console.error('[Admin Music Upload Error]:', err);
      res.status(500).json({ error: 'Falha ao salvar o arquivo de áudio.' });
    }
  }
);

adminRouter.get('/music/tracks', requireAdmin, async (req: Request, res: Response) => {
  try {
    const statusFilter = typeof req.query.status === 'string' ? req.query.status.trim() : 'all';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    const params: any[] = [];
    const where: string[] = [];

    if (['pending', 'approved', 'rejected'].includes(statusFilter)) {
      params.push(statusFilter);
      where.push(`t.status = $${params.length}`);
    }
    if (q) {
      params.push(`%${q}%`);
      where.push(`(LOWER(t.title) LIKE $${params.length} OR LOWER(t.artist) LIKE $${params.length})`);
    }

    const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';

    const [tracksRes, countsRes] = await Promise.all([
      db.query(
        `SELECT t.*,
                u.name AS submitter_name,
                u.email AS submitter_email,
                u.username AS submitter_username
         FROM tucky_music_tracks t
         LEFT JOIN users u ON u.id = t.submitted_by_user_id
         ${whereSql}
         ORDER BY
           CASE WHEN t.status = 'pending' THEN 0 WHEN t.status = 'approved' THEN 1 ELSE 2 END ASC,
           t.created_at DESC
         LIMIT 250`,
        params
      ),
      db.query(
        `SELECT
           COUNT(*)::int AS total,
           COUNT(*) FILTER (WHERE status = 'pending')::int AS pending,
           COUNT(*) FILTER (WHERE status = 'approved')::int AS approved,
           COUNT(*) FILTER (WHERE status = 'rejected')::int AS rejected
         FROM tucky_music_tracks`
      ),
    ]);

    const c = countsRes.rows[0] || {};
    res.json({
      tracks: tracksRes.rows.map(mapTuckyMusicRow),
      counts: {
        all: Number(c.total || 0),
        pending: Number(c.pending || 0),
        approved: Number(c.approved || 0),
        rejected: Number(c.rejected || 0),
      },
    });
  } catch (err: any) {
    console.error('[Admin List Music Tracks Error]:', err);
    res.status(500).json({ error: 'Erro ao carregar catálogo do Tucky Music.' });
  }
});

adminRouter.post('/music/tracks', requireAdmin, async (req: Request, res: Response) => {
  try {
    const title = String(req.body?.title || '').trim().slice(0, 80);
    const artist = String(req.body?.artist || '').trim().slice(0, 60);
    const audioUrl = sanitizeMusicMediaUrl(req.body?.audioUrl, false);
    const coverUrl = req.body?.coverUrl ? sanitizeMusicMediaUrl(req.body.coverUrl, true) : null;
    const durationSec = Math.max(5, Math.min(3600, Math.round(Number(req.body?.durationSec || 120))));
    const defaultStartSec = Math.max(
      0,
      Math.min(Math.max(0, durationSec - 5), Math.round(Number(req.body?.defaultStartSec || 0)))
    );
    const accentColor =
      typeof req.body?.accentColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(req.body.accentColor)
        ? req.body.accentColor
        : '#F26398';

    if (!title || !artist || !audioUrl) {
      return res.status(400).json({ error: 'Título, artista e áudio são obrigatórios.' });
    }

    const trackId = `tmus-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
    const inserted = await db.query(
      `INSERT INTO tucky_music_tracks (
         id, title, artist, cover_url, audio_url, duration_sec, default_start_sec, accent_color,
         status, submitted_by_user_id, reviewed_by_admin_id, reviewed_at, created_at, updated_at
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'approved', $9, $9, NOW(), NOW(), NOW())
       RETURNING *`,
      [trackId, title, artist, coverUrl, audioUrl, durationSec, defaultStartSec, accentColor, req.user!.id]
    );

    await db.query(
      `INSERT INTO admin_audit_logs (id, admin_id, action, target_type, target_id, details, created_at)
       VALUES ($1, $2, 'TUCKY_MUSIC_PUBLISH', 'tucky_music', $3, $4::jsonb, NOW())`,
      [
        `log_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
        req.user!.id,
        trackId,
        JSON.stringify({ title, artist }),
      ]
    ).catch(() => {});

    res.status(201).json({ success: true, track: mapTuckyMusicRow(inserted.rows[0]) });
  } catch (err: any) {
    console.error('[Admin Publish Music Track Error]:', err);
    res.status(500).json({ error: 'Erro ao publicar música no Tucky Music.' });
  }
});

adminRouter.patch('/music/tracks/:id', requireAdmin, async (req: Request, res: Response) => {
  try {
    const trackId = String(req.params.id || '').trim();
    const existingRes = await db.query(`SELECT * FROM tucky_music_tracks WHERE id = $1 LIMIT 1`, [trackId]);
    if (existingRes.rows.length === 0) {
      return res.status(404).json({ error: 'Música não encontrada.' });
    }

    const setClauses: string[] = [];
    const values: any[] = [trackId];
    let idx = 2;

    if (typeof req.body?.title === 'string') {
      const title = req.body.title.trim().slice(0, 80);
      if (!title) return res.status(400).json({ error: 'Título não pode ficar vazio.' });
      setClauses.push(`title = $${idx++}`);
      values.push(title);
    }
    if (typeof req.body?.artist === 'string') {
      const artist = req.body.artist.trim().slice(0, 60);
      if (!artist) return res.status(400).json({ error: 'Artista não pode ficar vazio.' });
      setClauses.push(`artist = $${idx++}`);
      values.push(artist);
    }
    if (req.body?.coverUrl !== undefined) {
      const coverUrl = req.body.coverUrl ? sanitizeMusicMediaUrl(req.body.coverUrl, true) : null;
      setClauses.push(`cover_url = $${idx++}`);
      values.push(coverUrl);
    }
    if (typeof req.body?.audioUrl === 'string' && req.body.audioUrl.trim()) {
      const audioUrl = sanitizeMusicMediaUrl(req.body.audioUrl, false);
      if (!audioUrl) return res.status(400).json({ error: 'URL de áudio inválida.' });
      setClauses.push(`audio_url = $${idx++}`);
      values.push(audioUrl);
    }
    if (req.body?.durationSec !== undefined) {
      const durationSec = Math.max(5, Math.min(3600, Math.round(Number(req.body.durationSec) || 120)));
      setClauses.push(`duration_sec = $${idx++}`);
      values.push(durationSec);
    }
    if (req.body?.defaultStartSec !== undefined) {
      const defaultStartSec = Math.max(0, Math.min(3600, Math.round(Number(req.body.defaultStartSec) || 0)));
      setClauses.push(`default_start_sec = $${idx++}`);
      values.push(defaultStartSec);
    }
    if (typeof req.body?.accentColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(req.body.accentColor)) {
      setClauses.push(`accent_color = $${idx++}`);
      values.push(req.body.accentColor);
    }
    let nextStatus: string | null = null;
    if (typeof req.body?.status === 'string' && ['pending', 'approved', 'rejected'].includes(req.body.status)) {
      nextStatus = req.body.status;
      setClauses.push(`status = $${idx++}`);
      values.push(nextStatus);
      setClauses.push(`reviewed_by_admin_id = $${idx++}`);
      values.push(req.user!.id);
      setClauses.push(`reviewed_at = NOW()`);
    }

    if (setClauses.length === 0) {
      return res.json({ success: true, track: mapTuckyMusicRow(existingRes.rows[0]) });
    }

    setClauses.push(`updated_at = NOW()`);

    const updated = await db.query(
      `UPDATE tucky_music_tracks
       SET ${setClauses.join(', ')}
       WHERE id = $1
       RETURNING *`,
      values
    );

    const hydrated = await db.query(
      `SELECT t.*,
              u.name AS submitter_name,
              u.email AS submitter_email,
              u.username AS submitter_username
       FROM tucky_music_tracks t
       LEFT JOIN users u ON u.id = t.submitted_by_user_id
       WHERE t.id = $1`,
      [trackId]
    );

    const action =
      nextStatus === 'approved'
        ? 'TUCKY_MUSIC_APPROVE'
        : nextStatus === 'rejected'
        ? 'TUCKY_MUSIC_REJECT'
        : 'TUCKY_MUSIC_UPDATE';

    await db.query(
      `INSERT INTO admin_audit_logs (id, admin_id, action, target_type, target_id, details, created_at)
       VALUES ($1, $2, $3, 'tucky_music', $4, $5::jsonb, NOW())`,
      [
        `log_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
        req.user!.id,
        action,
        trackId,
        JSON.stringify({
          title: updated.rows[0].title,
          artist: updated.rows[0].artist,
          status: updated.rows[0].status,
        }),
      ]
    ).catch(() => {});

    res.json({
      success: true,
      track: mapTuckyMusicRow(hydrated.rows[0] || updated.rows[0]),
    });
  } catch (err: any) {
    console.error('[Admin Update Music Track Error]:', err);
    res.status(500).json({ error: 'Erro ao atualizar música.' });
  }
});

adminRouter.delete('/music/tracks/:id', requireAdmin, async (req: Request, res: Response) => {
  try {
    const trackId = String(req.params.id || '').trim();
    const deleted = await db.query(
      `DELETE FROM tucky_music_tracks WHERE id = $1 RETURNING id, title, artist`,
      [trackId]
    );
    if (deleted.rows.length === 0) {
      return res.status(404).json({ error: 'Música não encontrada.' });
    }

    await db.query(
      `INSERT INTO admin_audit_logs (id, admin_id, action, target_type, target_id, details, created_at)
       VALUES ($1, $2, 'TUCKY_MUSIC_DELETE', 'tucky_music', $3, $4::jsonb, NOW())`,
      [
        `log_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
        req.user!.id,
        trackId,
        JSON.stringify({ title: deleted.rows[0].title, artist: deleted.rows[0].artist }),
      ]
    ).catch(() => {});

    res.json({ success: true });
  } catch (err: any) {
    console.error('[Admin Delete Music Track Error]:', err);
    res.status(500).json({ error: 'Erro ao remover música.' });
  }
});




