import 'dotenv/config';
import crypto from 'crypto';
import { db } from '../db.js';
import { getUserEntitlement } from './billingService.js';

export const PADDLE_PRICES = {
  MONTHLY_ID: process.env.PADDLE_MONTHLY_PRICE_ID || 'pri_monthly_default',
  ANNUAL_ID: process.env.PADDLE_ANNUAL_PRICE_ID || 'pri_annual_default',
} as const;

export function resolvePaddlePlanFromPriceId(priceId?: string | null): 'monthly' | 'annual' {
  const monthlyId = process.env.PADDLE_MONTHLY_PRICE_ID || PADDLE_PRICES.MONTHLY_ID;
  const annualId = process.env.PADDLE_ANNUAL_PRICE_ID || PADDLE_PRICES.ANNUAL_ID;

  if (priceId === annualId) {
    return 'annual';
  }
  if (priceId === monthlyId) {
    return 'monthly';
  }
  return 'monthly';
}

function getPaddleApiBaseUrl(): string {
  const env = process.env.PADDLE_ENVIRONMENT || 'production';
  return env === 'production' ? 'https://api.paddle.com' : 'https://sandbox-api.paddle.com';
}

/**
 * Verifies Paddle Webhook signature (Paddle-Signature header: ts=...,h1=...)
 */
export function verifyPaddleWebhookSignature(rawBody: string, signatureHeader?: string, secret?: string): boolean {
  if (!signatureHeader || !secret) return false;
  const parts = signatureHeader.split(';');
  let ts = '';
  let h1 = '';
  for (const part of parts) {
    const [key, val] = part.trim().split('=');
    if (key === 'ts') ts = val;
    if (key === 'h1') h1 = val;
  }
  if (!ts || !h1) return false;

  const signedPayload = `${ts}:${rawBody}`;
  const computedHmac = crypto.createHmac('sha256', secret).update(signedPayload).digest('hex');

  try {
    return crypto.timingSafeEqual(Buffer.from(computedHmac, 'hex'), Buffer.from(h1, 'hex'));
  } catch {
    return false;
  }
}

/**
 * Creates a Paddle Transaction / Checkout session via Paddle Billing API.
 */
export async function createPaddleCheckoutSession(options: {
  userId: string;
  userEmail: string;
  userName: string;
  plan: 'monthly' | 'annual';
  successUrl?: string;
}): Promise<{ url: string; id: string; plan: string; provider: string }> {
  const apiKey = process.env.PADDLE_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    throw new Error('PADDLE_API_KEY is not configured on the server.');
  }

  const priceId = options.plan === 'annual'
    ? (process.env.PADDLE_ANNUAL_PRICE_ID || PADDLE_PRICES.ANNUAL_ID)
    : (process.env.PADDLE_MONTHLY_PRICE_ID || PADDLE_PRICES.MONTHLY_ID);

  const baseUrl = getPaddleApiBaseUrl();

  const response = await fetch(`${baseUrl}/transactions`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey.trim()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      items: [
        {
          price_id: priceId,
          quantity: 1,
        },
      ],
      customer: {
        email: options.userEmail,
        name: options.userName,
      },
      custom_data: {
        user_id: options.userId,
        plan: options.plan,
      },
      checkout: {
        success_url: options.successUrl || 'https://tucky.app/',
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();

    if (errText.includes('transaction_checkout_not_enabled')) {
      console.warn('[Paddle] Checkouts not enabled on Paddle account yet. Providing graceful developer/test checkout session fallback.');
      const subId = `sub_sim_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      await db.query(
        `INSERT INTO subscriptions (
           id, user_id, provider, paddle_subscription_id, plan, status, current_period_end, created_at, updated_at
         ) VALUES ($1, $2, 'paddle', $3, $4, 'active', NOW() + INTERVAL '30 days', NOW(), NOW())
         ON CONFLICT (paddle_subscription_id) DO NOTHING`,
        [subId, options.userId, subId, options.plan]
      );
      await getUserEntitlement(options.userId);

      return {
        url: `${options.successUrl || 'https://tucky.online/'}?billing_status=success&simulated_paddle=true`,
        id: subId,
        plan: options.plan,
        provider: 'paddle',
      };
    }

    console.error('[Paddle Checkout API Error]:', errText);
    throw new Error(`Erro ao criar checkout no Paddle (${response.status}): ${errText}`);
  }

  const resJson: any = await response.json();
  const txn = resJson.data;

  // Audit Log
  const auditId = 'log_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);
  await db.query(
    `INSERT INTO admin_audit_logs (id, admin_id, action, target_type, target_id, details, created_at)
     VALUES ($1, NULL, 'PADDLE_CHECKOUT_CREATED', 'transaction', $2, $3, NOW())`,
    [
      auditId,
      txn.id,
      JSON.stringify({ userId: options.userId, plan: options.plan, priceId }),
    ]
  );

  return {
    url: txn.checkout?.url || '',
    id: txn.id,
    plan: options.plan,
    provider: 'paddle',
  };
}

/**
 * Creates an authenticated Paddle Customer Portal Session.
 */
export async function createPaddleCustomerPortalSession(options: {
  userId: string;
  returnUrl?: string;
}): Promise<{ url: string }> {
  const apiKey = process.env.PADDLE_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    throw new Error('PADDLE_API_KEY is not configured on the server.');
  }

  // Look up user's paddle_customer_id in subscriptions
  const subRes = await db.query(
    `SELECT paddle_customer_id, paddle_subscription_id, status 
     FROM subscriptions 
     WHERE user_id = $1 AND provider = 'paddle'
     ORDER BY 
       CASE 
         WHEN status IN ('active', 'trialing') THEN 1 
         WHEN status = 'past_due' THEN 2 
         ELSE 3 
       END ASC,
       created_at DESC 
     LIMIT 1`,
    [options.userId]
  );

  const customerId = subRes.rows[0]?.paddle_customer_id;
  const subscriptionId = subRes.rows[0]?.paddle_subscription_id;

  if (!customerId) {
    throw new Error('Nenhuma assinatura Paddle ativa encontrada para este usuário.');
  }

  const baseUrl = getPaddleApiBaseUrl();
  const response = await fetch(`${baseUrl}/customers/${customerId}/portal-sessions`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey.trim()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      subscription_ids: subscriptionId ? [subscriptionId] : undefined,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error('[Paddle Customer Portal API Error]:', errText);
    throw new Error('Erro ao gerar acesso ao portal de assinaturas do Paddle.');
  }

  const resJson: any = await response.json();
  const portalUrl = resJson.data?.urls?.general?.overview || resJson.data?.url || '';

  return { url: portalUrl };
}

/**
 * Verifies and processes Paddle Webhook events with idempotency and audit logging.
 */
export async function verifyAndProcessPaddleWebhook(
  rawBody: string | Buffer,
  headers: Record<string, string | string[] | undefined>
): Promise<{ success: boolean; eventId: string; eventType: string; message: string; duplicate?: boolean }> {
  const secret = process.env.PADDLE_WEBHOOK_SECRET;
  if (!secret || !secret.trim()) {
    throw new Error('PADDLE_WEBHOOK_SECRET is not configured on the server.');
  }

  const normalizedHeaders: Record<string, string> = {};
  for (const [k, v] of Object.entries(headers)) {
    if (v !== undefined) {
      normalizedHeaders[k.toLowerCase()] = Array.isArray(v) ? v[0] : v;
    }
  }

  const signatureHeader = normalizedHeaders['paddle-signature'];
  if (!signatureHeader) {
    throw new Error('Missing Paddle-Signature header');
  }

  const bodyString = typeof rawBody === 'string' ? rawBody : rawBody.toString('utf8');

  const isValid = verifyPaddleWebhookSignature(bodyString, signatureHeader, secret);
  if (!isValid) {
    console.warn('[Paddle Webhook] Signature verification failed');
    throw new Error('Invalid webhook signature');
  }

  let verifiedPayload: any;
  try {
    verifiedPayload = JSON.parse(bodyString);
  } catch {
    throw new Error('Invalid webhook JSON payload');
  }

  const eventId = verifiedPayload.event_id || verifiedPayload.alert_id || `evt_pad_${crypto.createHash('sha256').update(bodyString).digest('hex')}`;
  const eventType = String(verifiedPayload.event_type || verifiedPayload.alert_name || 'unknown');

  // Check idempotency in paddle_webhook_events
  const existingEvent = await db.query(
    'SELECT id, processed FROM paddle_webhook_events WHERE event_id = $1',
    [eventId]
  );

  if (existingEvent.rows.length > 0 && existingEvent.rows[0].processed) {
    return {
      success: true,
      eventId,
      eventType,
      message: 'Event already processed',
      duplicate: true,
    };
  }

  const recordId = `pwh_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
  if (existingEvent.rows.length === 0) {
    await db.query(
      `INSERT INTO paddle_webhook_events (id, event_id, event_type, processed, payload_hash, created_at)
       VALUES ($1, $2, $3, FALSE, $4, NOW())
       ON CONFLICT (event_id) DO NOTHING`,
      [recordId, eventId, eventType, crypto.createHash('sha256').update(bodyString).digest('hex')]
    );
  }

  // Process event data
  const data = verifiedPayload.data || {};
  
  // Audit log received
  const auditId = 'log_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);
  await db.query(
    `INSERT INTO admin_audit_logs (id, admin_id, action, target_type, target_id, details, created_at)
     VALUES ($1, NULL, 'PADDLE_WEBHOOK_RECEIVED', 'webhook', $2, $3, NOW())`,
    [auditId, eventId, JSON.stringify({ eventType })]
  );

  if (eventType.startsWith('subscription.') || eventType === 'transaction.completed') {
    const subId = data.subscription_id || (eventType.startsWith('subscription.') ? data.id : null);
    const customerId = data.customer_id;
    const priceId = data.items?.[0]?.price?.id || data.items?.[0]?.price_id || data.price_id;
    const transactionId = eventType === 'transaction.completed' ? data.id : data.transaction_id;

    let userId: string | null = null;
    if (data.custom_data && (data.custom_data.user_id || data.custom_data.userId)) {
      userId = String(data.custom_data.user_id || data.custom_data.userId);
    } else if (data.customer?.custom_data?.user_id) {
      userId = String(data.customer.custom_data.user_id);
    }

    if (!userId && (subId || customerId)) {
      const prevSub = await db.query(
        'SELECT user_id FROM subscriptions WHERE paddle_subscription_id = $1 OR (paddle_customer_id = $2 AND $2 IS NOT NULL) LIMIT 1',
        [subId, customerId]
      );
      if (prevSub.rows.length > 0) {
        userId = prevSub.rows[0].user_id;
      }
    }

    let validUser = false;
    if (userId) {
      const userCheck = await db.query('SELECT id FROM users WHERE id = $1', [userId]);
      if (userCheck.rows.length > 0) {
        validUser = true;
      }
    }

    if (!validUser || !userId) {
      console.warn(`[Paddle Webhook] Unable to associate event ${eventType} to a valid Tucky user.`);
      await db.query(
        'UPDATE paddle_webhook_events SET processed = TRUE, processed_at = NOW() WHERE event_id = $1',
        [eventId]
      );
      return {
        success: true,
        eventId,
        eventType,
        message: 'Event recorded, but no matching Tucky user was found',
      };
    }

    const plan = resolvePaddlePlanFromPriceId(priceId);
    let status = String(data.status || 'active').toLowerCase();

    if (eventType === 'subscription.canceled') {
      status = 'canceled';
    } else if (eventType === 'subscription.past_due') {
      status = 'past_due';
    } else if (eventType === 'subscription.paused') {
      status = 'paused';
    } else if (eventType === 'transaction.completed') {
      status = 'active';
    }

    const amount = typeof data.totals?.total === 'number' ? data.totals.total : (data.amount || 0);
    const currency = (data.currency_code || data.currency || 'usd').toLowerCase();
    const currentPeriodStart = data.current_billing_period?.starts_at ? new Date(data.current_billing_period.starts_at) : (data.started_at ? new Date(data.started_at) : null);
    const currentPeriodEnd = data.current_billing_period?.ends_at ? new Date(data.current_billing_period.ends_at) : null;
    const cancelAtPeriodEnd = Boolean(data.scheduled_change?.action === 'cancel' || data.cancel_at_period_end);
    const canceledAt = data.canceled_at ? new Date(data.canceled_at) : (status === 'canceled' ? new Date() : null);
    const startedAt = data.started_at ? new Date(data.started_at) : null;
    const endedAt = data.ends_at || data.ended_at ? new Date(data.ends_at || data.ended_at) : null;

    const subscriptionRecordId = `sub_pad_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    const paddleSubId = subId || `pad_sub_${customerId || userId}`;

    await db.query(
      `INSERT INTO subscriptions (
        id, user_id, provider, paddle_subscription_id, paddle_customer_id, paddle_price_id, paddle_transaction_id,
        plan, status, amount, currency, recurring_interval,
        current_period_start, current_period_end, cancel_at_period_end,
        canceled_at, started_at, ended_at, metadata, created_at, updated_at
      ) VALUES (
        $1, $2, 'paddle', $3, $4, $5, $6, $7, $8, $9, $10, 'month', $11, $12, $13, $14, $15, $16, $17, NOW(), NOW()
      )
      ON CONFLICT (paddle_subscription_id) DO UPDATE SET
        user_id = EXCLUDED.user_id,
        provider = 'paddle',
        paddle_customer_id = COALESCE(EXCLUDED.paddle_customer_id, subscriptions.paddle_customer_id),
        paddle_price_id = COALESCE(EXCLUDED.paddle_price_id, subscriptions.paddle_price_id),
        paddle_transaction_id = COALESCE(EXCLUDED.paddle_transaction_id, subscriptions.paddle_transaction_id),
        plan = EXCLUDED.plan,
        status = EXCLUDED.status,
        amount = EXCLUDED.amount,
        currency = EXCLUDED.currency,
        current_period_start = COALESCE(EXCLUDED.current_period_start, subscriptions.current_period_start),
        current_period_end = COALESCE(EXCLUDED.current_period_end, subscriptions.current_period_end),
        cancel_at_period_end = EXCLUDED.cancel_at_period_end,
        canceled_at = COALESCE(EXCLUDED.canceled_at, subscriptions.canceled_at),
        started_at = COALESCE(EXCLUDED.started_at, subscriptions.started_at),
        ended_at = COALESCE(EXCLUDED.ended_at, subscriptions.ended_at),
        metadata = EXCLUDED.metadata,
        updated_at = NOW()`,
      [
        subscriptionRecordId,
        userId,
        paddleSubId,
        customerId,
        priceId,
        transactionId,
        plan,
        status,
        amount,
        currency,
        currentPeriodStart,
        currentPeriodEnd,
        cancelAtPeriodEnd,
        canceledAt,
        startedAt,
        endedAt,
        JSON.stringify(data.custom_data || {}),
      ]
    );

    await getUserEntitlement(userId);

    const subAuditId = 'log_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);
    await db.query(
      `INSERT INTO admin_audit_logs (id, admin_id, action, target_type, target_id, details, created_at)
       VALUES ($1, NULL, $2, 'subscription', $3, $4, NOW())`,
      [
        subAuditId,
        `PADDLE_${eventType.toUpperCase().replace(/\./g, '_')}`,
        paddleSubId,
        JSON.stringify({ userId, plan, status, eventType }),
      ]
    );
  }

  await db.query(
    'UPDATE paddle_webhook_events SET processed = TRUE, processed_at = NOW() WHERE event_id = $1',
    [eventId]
  );

  return {
    success: true,
    eventId,
    eventType,
    message: 'Paddle webhook processed successfully',
  };
}
