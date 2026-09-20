import { Router } from 'express';
import { requireUser } from '../middleware/auth.js';
import {
  getUserEntitlement,
  createPolarCheckoutSession,
  createPolarCustomerPortalSession,
} from '../services/billingService.js';

const billingRouter = Router();

// GET /api/billing/me
// Authoritative endpoint returning safe billing and Pro entitlement status for the authenticated user
billingRouter.get('/me', requireUser, async (req: any, res) => {
  try {
    const entitlement = await getUserEntitlement(req.userId);
    res.json(entitlement);
  } catch (err: any) {
    console.error('[Billing Me Error]:', err.message);
    res.status(500).json({ error: 'Erro ao consultar entitlement de assinatura' });
  }
});

// POST /api/billing/checkout
// Prepares Polar Checkout Session for authenticated user
billingRouter.post('/checkout', requireUser, async (req: any, res) => {
  try {
    const { plan, successUrl } = req.body;
    if (plan && plan !== 'monthly' && plan !== 'annual') {
      return res.status(400).json({ error: 'Plano inválido. Escolha "monthly" ou "annual".' });
    }

    const session = await createPolarCheckoutSession({
      userId: req.userId,
      userEmail: req.user.email,
      userName: req.user.name,
      plan: plan || 'monthly',
      successUrl,
    });

    res.json(session);
  } catch (err: any) {
    console.error('[Billing Checkout Error]:', err.message);
    const isConfigMissing = err.message?.includes('POLAR_ACCESS_TOKEN');
    res.status(isConfigMissing ? 503 : 400).json({ error: err.message });
  }
});

// POST /api/billing/portal
// Generates authenticated Polar Customer Portal session
billingRouter.post('/portal', requireUser, async (req: any, res) => {
  try {
    const { returnUrl } = req.body;
    const session = await createPolarCustomerPortalSession({
      userId: req.userId,
      returnUrl: returnUrl || `${req.protocol}://${req.get('host')}/`,
    });

    res.json(session);
  } catch (err: any) {
    console.error('[Billing Portal Error]:', err.message);
    res.status(400).json({ error: err.message || 'Erro ao gerar acesso ao portal de assinaturas.' });
  }
});

export { billingRouter };
