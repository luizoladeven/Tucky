import { Router } from 'express';
import { requireUser } from '../middleware/auth.js';
import { getUserEntitlement } from '../services/billingService.js';
import {
  createStripeCheckoutSession,
  createStripeCustomerPortalSession,
  getStripeClient,
  STRIPE_COUNTRY_PRICING,
} from '../services/stripeBillingService.js';

const billingRouter = Router();

// GET /api/billing/config (Public Stripe client configuration)
billingRouter.get('/config', (_req, res) => {
  res.json({
    stripePublishableKey: process.env.VITE_STRIPE_PUBLISHABLE_KEY || process.env.STRIPE_PUBLISHABLE_KEY || '',
    stripeMonthlyPriceId: process.env.STRIPE_MONTHLY_PRICE_ID || '',
    stripeAnnualPriceId: process.env.STRIPE_ANNUAL_PRICE_ID || '',
  });
});

// GET /api/billing/audit (Diagnostic check for Stripe credentials & connection)
billingRouter.get('/audit', async (_req, res) => {
  const secretKey = (process.env.STRIPE_SECRET_KEY || '').trim();
  const pubKey = (process.env.VITE_STRIPE_PUBLISHABLE_KEY || process.env.STRIPE_PUBLISHABLE_KEY || '').trim();
  const webhookSecret = (process.env.STRIPE_WEBHOOK_SECRET || '').trim();
  const monthlyPriceId = (process.env.STRIPE_MONTHLY_PRICE_ID || '').trim();
  const annualPriceId = (process.env.STRIPE_ANNUAL_PRICE_ID || '').trim();

  const auditResult: any = {
    timestamp: new Date().toISOString(),
    provider: 'stripe',
    credentials: {
      secretKey: {
        configured: Boolean(secretKey),
        isLiveKey: secretKey.startsWith('sk_live_'),
        prefix: secretKey ? secretKey.slice(0, 7) + '...' : 'none',
      },
      publishableKey: {
        configured: Boolean(pubKey),
        isLiveKey: pubKey.startsWith('pk_live_'),
        prefix: pubKey ? pubKey.slice(0, 7) + '...' : 'none',
      },
      webhookSecret: {
        configured: Boolean(webhookSecret),
        prefix: webhookSecret ? webhookSecret.slice(0, 6) + '...' : 'none',
      },
      monthlyPriceId: {
        configured: Boolean(monthlyPriceId),
        id: monthlyPriceId,
      },
      annualPriceId: {
        configured: Boolean(annualPriceId),
        id: annualPriceId,
      },
    },
    regionalPricing: STRIPE_COUNTRY_PRICING,
    liveApiChecks: {},
  };

  if (secretKey) {
    try {
      const stripe = getStripeClient();
      // Test basic connectivity to Stripe API
      const balance = await stripe.balance.retrieve();
      auditResult.liveApiChecks.stripeApi = {
        ok: true,
        livemode: balance.livemode,
      };
    } catch (e: any) {
      auditResult.liveApiChecks.stripeApi = {
        ok: false,
        error: e.message,
      };
    }
  }

  res.json(auditResult);
});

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

// POST /api/billing/checkout (Stripe embedded primary with country pricing)
billingRouter.post('/checkout', requireUser, async (req: any, res) => {
  try {
    const { plan, country, returnUrl, successUrl } = req.body;
    if (plan !== 'monthly' && plan !== 'annual') {
      return res.status(400).json({ error: 'Plano inválido. Escolha "monthly" ou "annual".' });
    }

    if (!process.env.STRIPE_SECRET_KEY) {
      return res.status(503).json({ error: 'Serviço de pagamento Stripe não configurado no servidor.' });
    }

    const session = await createStripeCheckoutSession({
      userId: req.userId,
      userEmail: req.user.email,
      userName: req.user.name,
      plan,
      country,
      returnUrl,
      successUrl,
    });

    res.json({
      clientSecret: session.clientSecret,
      client_secret: session.client_secret,
      sessionId: session.sessionId,
      id: session.id,
      plan: session.plan,
      country: session.country,
      provider: 'stripe',
    });
  } catch (err: any) {
    console.error('[Billing Checkout Error]:', err.message);
    res.status(400).json({ error: err.message || 'Erro ao criar checkout.' });
  }
});

// POST /api/billing/portal (Stripe customer portal)
billingRouter.post('/portal', requireUser, async (req: any, res) => {
  try {
    const { returnUrl } = req.body;

    if (!process.env.STRIPE_SECRET_KEY) {
      return res.status(503).json({ error: 'Serviço de pagamento Stripe não configurado no servidor.' });
    }

    const session = await createStripeCustomerPortalSession({
      userId: req.userId,
      returnUrl: returnUrl || `${req.protocol}://${req.get('host')}/`,
    });

    res.json(session);
  } catch (err: any) {
    console.error('[Billing Portal Error]:', err.message);
    res.status(400).json({ error: err.message || 'Erro ao acessar portal de gerenciamento de assinaturas.' });
  }
});

export { billingRouter };
