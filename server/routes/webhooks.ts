import { Router } from 'express';
import { verifyAndProcessPolarWebhook } from '../services/billingService.js';
import { verifyAndProcessPaddleWebhook } from '../services/paddleBillingService.js';

const webhooksRouter = Router();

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

// POST /api/webhooks/paddle
webhooksRouter.post('/paddle', async (req: any, res) => {
  try {
    const rawBody = req.rawBody ? req.rawBody.toString('utf8') : JSON.stringify(req.body);
    const result = await verifyAndProcessPaddleWebhook(rawBody, req.headers);
    res.status(200).json(result);
  } catch (err: any) {
    const msg = err.message || '';
    if (msg.includes('signature') || msg.includes('headers') || msg.includes('payload') || msg.includes('Invalid webhook')) {
      return res.status(401).json({ error: msg });
    }
    if (msg.includes('not configured')) {
      return res.status(503).json({ error: 'Paddle webhook secret is not configured' });
    }
    console.error('[Paddle Webhook Error]:', msg);
    res.status(500).json({ error: 'Internal webhook error' });
  }
});

export { webhooksRouter };
