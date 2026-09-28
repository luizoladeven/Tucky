import { Router, Request, Response } from 'express';
import { requireUser } from '../middleware/auth.js';
import { reviewService } from '../services/reviewService.js';

export const reviewsRouter = Router();

// In-memory rate limiter for review submissions (max 5 submissions per 10 minutes per user)
const reviewLimits = new Map<string, { count: number; resetAt: number }>();

/**
 * POST /api/reviews
 * Submit or update authenticated user review (1 evaluation per user).
 */
reviewsRouter.post('/', requireUser, async (req: Request, res: Response) => {
  const userId = req.userId!;
  const now = Date.now();

  let record = reviewLimits.get(userId);
  if (!record || now > record.resetAt) {
    record = { count: 1, resetAt: now + 10 * 60 * 1000 };
    reviewLimits.set(userId, record);
  } else {
    record.count += 1;
    if (record.count > 5) {
      return res.status(429).json({
        error: 'Muitas tentativas de envio. Por favor, aguarde alguns minutos antes de tentar novamente.',
        code: 'RATE_LIMIT_EXCEEDED',
      });
    }
  }

  try {
    const { rating, review } = req.body;
    const result = await reviewService.upsertReview(userId, { rating, review });
    res.status(result.isUpdate ? 200 : 201).json(result);
  } catch (err: any) {
    console.error('[User Review Submit Error]:', err);
    res.status(400).json({ error: err.message });
  }
});

/**
 * GET /api/reviews/me
 * Get authenticated user's current review
 */
reviewsRouter.get('/me', requireUser, async (req: Request, res: Response) => {
  const userId = req.userId!;
  try {
    const review = await reviewService.getUserReview(userId);
    res.json({ review });
  } catch (err: any) {
    console.error('[Get User Review Error]:', err);
    res.status(500).json({ error: 'Erro ao carregar avaliação', details: err.message });
  }
});

/**
 * GET /api/reviews/public
 * Get approved public reviews optionally filtered by placement ('landing' or 'plans')
 */
reviewsRouter.get('/public', async (req: Request, res: Response) => {
  try {
    const placement = req.query.placement as string | undefined;
    if (placement && placement !== 'landing' && placement !== 'plans') {
      return res.status(400).json({ error: 'Placement inválido. Use "landing" ou "plans".' });
    }

    const reviews = await reviewService.getPublicReviews(placement as 'landing' | 'plans' | undefined);
    res.json({ reviews });
  } catch (err: any) {
    console.error('[Get Public Reviews Error]:', err);
    res.status(500).json({ error: 'Erro ao listar avaliações públicas', details: err.message });
  }
});
