import { Router, Request, Response } from 'express';
import { requireUser } from '../middleware/auth.js';
import { db } from '../db.js';

export const feedbacksRouter = Router();

// Simple in-memory rate limiter for feedback submission (max 5 feedbacks per 5 minutes per user)
const feedbackLimits = new Map<string, { count: number; resetAt: number }>();
// Rate limiter for public landing page submissions (max 5 submissions per 10 minutes per IP)
const publicFeedbackLimits = new Map<string, { count: number; resetAt: number }>();

function sanitizeText(str: string): string {
  return str
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<[^>]+>/g, '')
    .trim();
}

/**
 * POST /api/feedbacks/public
 * Public support/contact endpoint for the Landing Page.
 * Secure, rate-limited, sanitizes inputs, enforces origin = 'LANDING_PAGE'.
 */
feedbacksRouter.post('/public', async (req: Request, res: Response) => {
  const clientIp = ((req.headers['x-forwarded-for'] as string)?.split(',')[0] || req.socket.remoteAddress || req.ip || 'ip_unknown').trim();
  const userAgent = req.headers['user-agent'] as string | undefined;

  // Rate limit by IP
  const now = Date.now();
  let record = publicFeedbackLimits.get(clientIp);
  if (!record || now > record.resetAt) {
    record = { count: 1, resetAt: now + 10 * 60 * 1000 };
    publicFeedbackLimits.set(clientIp, record);
  } else {
    record.count += 1;
    if (record.count > 5) {
      return res.status(429).json({
        error: 'Muitas mensagens enviadas recentemente. Por favor, aguarde alguns minutos antes de tentar novamente.',
        code: 'RATE_LIMIT_EXCEEDED',
      });
    }
  }

  const { name, email, message } = req.body;

  if (!message || typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ error: 'A mensagem é obrigatória.' });
  }

  const sanitizedMessage = sanitizeText(message);
  if (sanitizedMessage.length < 3) {
    return res.status(400).json({ error: 'A mensagem deve ter pelo menos 3 caracteres.' });
  }
  if (sanitizedMessage.length > 2000) {
    return res.status(400).json({ error: 'A mensagem não pode exceder 2000 caracteres.' });
  }

  let cleanEmail: string | undefined = undefined;
  if (email && typeof email === 'string' && email.trim()) {
    const trimmedEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail) || trimmedEmail.length > 255) {
      return res.status(400).json({ error: 'Por favor, informe um endereço de email válido.' });
    }
    cleanEmail = trimmedEmail;
  }

  let cleanName: string | undefined = undefined;
  if (name && typeof name === 'string' && name.trim()) {
    cleanName = sanitizeText(name).slice(0, 100);
  }

  try {
    const result = await db.createPublicFeedback({
      name: cleanName,
      email: cleanEmail,
      message: sanitizedMessage,
      ipAddress: clientIp,
      userAgent,
    });

    res.status(201).json(result);
  } catch (err: any) {
    console.error('[Public Feedback Error]:', err);
    res.status(500).json({ error: 'Erro ao processar mensagem.', details: err.message });
  }
});

feedbacksRouter.post('/', requireUser, async (req: Request, res: Response) => {
  const userId = req.userId!;
  const { message } = req.body;

  if (!message || typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ error: 'A mensagem do feedback é obrigatória.' });
  }

  const trimmed = message.trim();
  if (trimmed.length > 2000) {
    return res.status(400).json({ error: 'A mensagem não pode exceder 2000 caracteres.' });
  }

  // Rate limit check
  const now = Date.now();
  let record = feedbackLimits.get(userId);
  if (!record || now > record.resetAt) {
    record = { count: 1, resetAt: now + 5 * 60 * 1000 };
    feedbackLimits.set(userId, record);
  } else {
    record.count += 1;
    if (record.count > 5) {
      return res.status(429).json({ error: 'Muitos feedbacks enviados. Aguarde alguns minutos antes de tentar novamente.' });
    }
  }

  try {
    const feedback = await db.createFeedback(userId, trimmed);
    res.status(201).json(feedback);
  } catch (err: any) {
    console.error('[Create Feedback Error]:', err);
    res.status(500).json({ error: 'Erro ao enviar feedback', details: err.message });
  }
});

feedbacksRouter.get('/', requireUser, async (req: Request, res: Response) => {
  const userId = req.userId!;
  try {
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
    const offset = req.query.offset ? parseInt(req.query.offset as string, 10) : 0;
    const feedbacks = await db.getUserFeedbacks(userId, limit, offset);
    res.json(feedbacks);
  } catch (err: any) {
    console.error('[Get User Feedbacks Error]:', err);
    res.status(500).json({ error: 'Erro ao listar feedbacks', details: err.message });
  }
});

feedbacksRouter.get('/:id', requireUser, async (req: Request, res: Response) => {
  const userId = req.userId!;
  const feedbackId = req.params.id;
  try {
    const feedback = await db.getUserFeedbackDetails(userId, feedbackId);
    if (!feedback) {
      return res.status(404).json({ error: 'Feedback não encontrado ou acesso negado.' });
    }
    res.json(feedback);
  } catch (err: any) {
    console.error('[Get Feedback Details Error]:', err);
    res.status(500).json({ error: 'Erro ao carregar detalhes do feedback', details: err.message });
  }
});

feedbacksRouter.post('/:id/messages', requireUser, async (req: Request, res: Response) => {
  const userId = req.userId!;
  const feedbackId = req.params.id;
  const { message } = req.body;

  if (!message || typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ error: 'A mensagem é obrigatória.' });
  }
  const trimmed = message.trim();
  if (trimmed.length > 2000) {
    return res.status(400).json({ error: 'A mensagem não pode exceder 2000 caracteres.' });
  }

  try {
    const updated = await db.addUserMessage(userId, feedbackId, trimmed);
    res.json(updated);
  } catch (err: any) {
    console.error('[Add User Message Error]:', err);
    const status = err.message?.includes('não encontrado') ? 404 : 500;
    res.status(status).json({ error: err.message });
  }
});

// Notifications
feedbacksRouter.get('/notifications', requireUser, async (req: Request, res: Response) => {
  const userId = req.userId!;
  try {
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
    const notifications = await db.getUserNotifications(userId, limit);
    res.json(notifications);
  } catch (err: any) {
    console.error('[Get Notifications Error]:', err);
    res.status(500).json({ error: 'Erro ao listar notificações', details: err.message });
  }
});

feedbacksRouter.patch('/notifications/:id/read', requireUser, async (req: Request, res: Response) => {
  const userId = req.userId!;
  const notificationId = req.params.id;
  try {
    const success = await db.markNotificationRead(userId, notificationId);
    if (!success) {
      return res.status(404).json({ error: 'Notificação não encontrada.' });
    }
    res.json({ success: true });
  } catch (err: any) {
    console.error('[Mark Notification Read Error]:', err);
    res.status(500).json({ error: 'Erro ao marcar notificação como lida', details: err.message });
  }
});
