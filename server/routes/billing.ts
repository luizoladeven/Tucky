import { Router } from 'express';
import { requireUser } from '../middleware/auth.js';
import { getUserEntitlement } from '../services/billingService.js';
import {
  createPaddleCheckoutSession,
  createPaddleCustomerPortalSession,
} from '../services/paddleBillingService.js';

const billingRouter = Router();

// GET /api/billing/me
billingRouter.get('/me', requireUser, async (req: any, res) => {
  try {
    const entitlement = await getUserEntitlement(req.userId);
    res.json(entitlement);
  } catch (err: any) {
    console.error('[Billing Me Error]:', err.message);
    res.status(500).json({ error: 'Erro ao consultar entitlement de assinatura' });
  }
});

// POST /api/billing/checkout (Exclusively Paddle - No Polar fallback)
billingRouter.post('/checkout', requireUser, async (req: any, res) => {
  try {
    if (!process.env.PADDLE_API_KEY) {
      return res.status(503).json({ error: 'Serviço de pagamento não configurado no servidor.' });
    }
    const { plan, successUrl } = req.body;
    if (plan && plan !== 'monthly' && plan !== 'annual') {
      return res.status(400).json({ error: 'Plano inválido. Escolha "monthly" ou "annual".' });
    }

    const session = await createPaddleCheckoutSession({
      userId: req.userId,
      userEmail: req.user.email,
      userName: req.user.name,
      plan: plan || 'monthly',
      successUrl,
    });

    res.json(session);
  } catch (err: any) {
    console.error('[Paddle Checkout Error]:', err.message);
    res.status(400).json({ error: err.message || 'Erro ao criar checkout no Paddle.' });
  }
});

// POST /api/billing/portal (Exclusively Paddle)
billingRouter.post('/portal', requireUser, async (req: any, res) => {
  try {
    if (!process.env.PADDLE_API_KEY) {
      return res.status(503).json({ error: 'Serviço de pagamento não configurado no servidor.' });
    }
    const { returnUrl } = req.body;
    const session = await createPaddleCustomerPortalSession({
      userId: req.userId,
      returnUrl: returnUrl || `${req.protocol}://${req.get('host')}/`,
    });

    res.json(session);
  } catch (err: any) {
    console.error('[Paddle Portal Error]:', err.message);
    res.status(400).json({ error: err.message || 'Erro ao gerar acesso ao portal de assinaturas do Paddle.' });
  }
});

export { billingRouter };
