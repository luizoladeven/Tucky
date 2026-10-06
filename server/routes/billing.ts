import { Router } from 'express';
import { requireUser } from '../middleware/auth.js';
import { getUserEntitlement } from '../services/billingService.js';
import {
  createPaddleCheckoutSession,
  createPaddleCustomerPortalSession,
} from '../services/paddleBillingService.js';

const billingRouter = Router();

// GET /api/billing/config (Public Paddle client configuration)
billingRouter.get('/config', (_req, res) => {
  res.json({
    clientToken: process.env.PADDLE_CLIENT_TOKEN || process.env.VITE_PADDLE_CLIENT_TOKEN || '',
    environment: process.env.PADDLE_ENVIRONMENT || 'production',
    monthlyPriceId: process.env.PADDLE_MONTHLY_PRICE_ID || '',
    annualPriceId: process.env.PADDLE_ANNUAL_PRICE_ID || '',
  });
});

// GET /api/billing/audit (Diagnostic check for Paddle credentials & connection)
billingRouter.get('/audit', async (_req, res) => {
  const apiKey = (process.env.PADDLE_API_KEY || '').trim();
  const clientToken = (process.env.PADDLE_CLIENT_TOKEN || process.env.VITE_PADDLE_CLIENT_TOKEN || '').trim();
  const webhookSecret = (process.env.PADDLE_WEBHOOK_SECRET || '').trim();
  const monthlyPriceId = (process.env.PADDLE_MONTHLY_PRICE_ID || '').trim();
  const annualPriceId = (process.env.PADDLE_ANNUAL_PRICE_ID || '').trim();
  const environment = (process.env.PADDLE_ENVIRONMENT || 'production').trim();

  const baseUrl = environment === 'production' ? 'https://api.paddle.com' : 'https://sandbox-api.paddle.com';

  const auditResult: any = {
    timestamp: new Date().toISOString(),
    environment,
    credentials: {
      apiKey: {
        configured: Boolean(apiKey),
        isLiveKey: apiKey.startsWith('pdl_live_'),
        length: apiKey.length,
      },
      clientToken: {
        configured: Boolean(clientToken),
        isLiveToken: clientToken.startsWith('live_'),
        length: clientToken.length,
      },
      webhookSecret: {
        configured: Boolean(webhookSecret),
        isNotificationSecret: webhookSecret.startsWith('pdl_ntfsec_'),
        length: webhookSecret.length,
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
    liveApiChecks: {},
  };

  if (apiKey) {
    try {
      // Check monthly price
      if (monthlyPriceId) {
        const mRes = await fetch(`${baseUrl}/prices/${monthlyPriceId}`, {
          headers: { Authorization: `Bearer ${apiKey}` },
        });
        auditResult.liveApiChecks.monthlyPrice = {
          status: mRes.status,
          ok: mRes.ok,
        };
      }

      // Check annual price
      if (annualPriceId) {
        const aRes = await fetch(`${baseUrl}/prices/${annualPriceId}`, {
          headers: { Authorization: `Bearer ${apiKey}` },
        });
        auditResult.liveApiChecks.annualPrice = {
          status: aRes.status,
          ok: aRes.ok,
        };
      }

      // Check notification settings
      const nRes = await fetch(`${baseUrl}/notification-settings`, {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      if (nRes.ok) {
        const nData: any = await nRes.json();
        auditResult.liveApiChecks.webhookDestination = {
          found: (nData.data || []).some((d: any) => d.endpoint_secret_key === webhookSecret || d.destination?.includes('paddle')),
          count: nData.data?.length || 0,
        };
      }
    } catch (e: any) {
      auditResult.liveApiChecks.error = e.message;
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
