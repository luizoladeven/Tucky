import { Router } from 'express';
import { verifyAndProcessPolarWebhook } from '../services/billingService.js';
import { verifyAndProcessStripeWebhook } from '../services/stripeBillingService.js';

const webhooksRouter = Router();

// POST /api/webhooks/stripe
webhooksRouter.post('/stripe', async (req: any, res) => {
  try {
    const rawBody = req.rawBody || (typeof req.body === 'string' ? req.body : JSON.stringify(req.body));
    const result = await verifyAndProcessStripeWebhook(rawBody, req.headers);
    res.status(200).json(result);
  } catch (err: any) {
    const msg = err.message || '';
    if (msg.includes('signature') || msg.includes('Stripe-Signature') || msg.includes('No signatures') || msg.includes('timestamp')) {
      return res.status(400).json({ error: msg });
    }
    if (msg.includes('not configured')) {
      return res.status(503).json({ error: 'Stripe webhook secret is not configured' });
    }
    console.error('[Stripe Webhook Error]:', msg);
    res.status(500).json({ error: msg || 'Internal webhook error' });
  }
});

// POST /api/webhooks/polar
webhooksRouter.post('/polar', async (req: any, res) => {
  try {
    const rawBody = req.rawBody ? req.rawBody.toString('utf8') : JSON.stringify(req.body);
    const result = await verifyAndProcessPolarWebhook(rawBody, req.headers);
    res.status(200).json(result);
  } catch (err: any) {
    const msg = err.message || '';
    if (msg.includes('signature') || msg.includes('headers') || msg.includes('payload')) {
      return res.status(401).json({ error: msg });
    }
    if (msg.includes('not configured')) {
      return res.status(503).json({ error: 'Polar webhook secret is not configured' });
    }
    console.error('[Polar Webhook Error]:', msg);
    res.status(500).json({ error: 'Internal webhook error' });
  }
});

export { webhooksRouter };
