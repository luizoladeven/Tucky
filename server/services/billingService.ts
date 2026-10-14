import 'dotenv/config';
import crypto from 'crypto';
import { Webhook } from 'standardwebhooks';
import { db } from '../db.js';
import { syncStripeSubscriptionForUser } from './stripeBillingService.js';

// Polar Product IDs from Environment or Fallbacks
export const POLAR_PRODUCTS = {
  MONTHLY_ID: process.env.POLAR_MONTHLY_PRODUCT_ID || '86606871-eb46-4f61-8ad0-62e03ca3523d',
  ANNUAL_ID: process.env.POLAR_ANNUAL_PRODUCT_ID || '2cb92796-1fbc-4217-8e4c-b0f5c8a343f4',
} as const;

export function resolvePlanFromProductId(productId?: string | null): 'monthly' | 'annual' {
  const monthlyId = process.env.POLAR_MONTHLY_PRODUCT_ID || POLAR_PRODUCTS.MONTHLY_ID;
  const annualId = process.env.POLAR_ANNUAL_PRODUCT_ID || POLAR_PRODUCTS.ANNUAL_ID;

  if (productId === annualId) {
    return 'annual';
  }
  if (productId === monthlyId) {
    return 'monthly';
  }
  return 'monthly';
}

export interface UserEntitlement {
  isPro: boolean;
  plan: 'monthly' | 'annual' | null;
  status: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  subscriptionId: string | null;
  isManualPro?: boolean;
  provider?: string;
}

/**
 * Computes the authoritative user entitlement based on active Polar or Paddle subscriptions in PostgreSQL.
 * Synchronizes settings.is_pro to ensure backward compatibility and real-time consistency.
 */
export async function getUserEntitlement(userId: string): Promise<UserEntitlement> {
  if (!userId) {
    return {
      isPro: false,
      plan: null,
      status: 'free',
      currentPeriodEnd: null,
      cancelAtPeriodEnd: false,
      subscriptionId: null,
      provider: 'free',
    };
  }

  // 1. Check if user has manual Pro granted in settings
  const settingsRes = await db.query(
    `SELECT is_pro, is_manual_pro FROM settings WHERE user_id = $1`,
    [userId]
  );
  const isManualPro = settingsRes.rows.length > 0 && Boolean(settingsRes.rows[0].is_manual_pro);

  // 2. Query real subscriptions for this user across Stripe and Polar, filtering out any fake / manual subscriptions
  let res = await db.query(
    `SELECT * FROM subscriptions 
     WHERE user_id = $1 
       AND NOT (COALESCE(polar_subscription_id, '') LIKE 'manual_%' OR COALESCE(stripe_subscription_id, '') LIKE 'manual_%')
     ORDER BY 
       CASE 
         WHEN status IN ('active', 'trialing') THEN 1
         WHEN status = 'canceled' THEN 2
         WHEN status = 'past_due' THEN 3
         ELSE 4
       END ASC,
       current_period_end DESC NULLS LAST,
       created_at DESC 
     LIMIT 1`,
    [userId]
  );

  // If no active/trialing subscription is found locally, attempt on-demand reconciliation with Stripe
  const hasLocalActive = res.rows.length > 0 && ['active', 'trialing'].includes((res.rows[0].status || '').toLowerCase());
  if (!hasLocalActive && process.env.STRIPE_SECRET_KEY) {
    const synced = await syncStripeSubscriptionForUser(userId);
    if (synced) {
      res = await db.query(
        `SELECT * FROM subscriptions 
         WHERE user_id = $1 
           AND NOT (COALESCE(polar_subscription_id, '') LIKE 'manual_%' OR COALESCE(stripe_subscription_id, '') LIKE 'manual_%')
         ORDER BY 
           CASE 
             WHEN status IN ('active', 'trialing') THEN 1
             WHEN status = 'canceled' THEN 2
             WHEN status = 'past_due' THEN 3
             ELSE 4
           END ASC,
           current_period_end DESC NULLS LAST,
           created_at DESC 
         LIMIT 1`,
        [userId]
      );
    }
  }

  let hasValidSubscription = false;
  let sub: any = null;

  if (res.rows.length > 0) {
    sub = res.rows[0];
    const now = Date.now();
    const periodEnd = sub.current_period_end ? new Date(sub.current_period_end).getTime() : null;
    const isPeriodEndInFuture = periodEnd ? periodEnd > now : false;
    const status = (sub.status || '').toLowerCase();

    if (status === 'active' || status === 'trialing') {
      hasValidSubscription = true;
    } else if (status === 'canceled' || status === 'past_due') {
      hasValidSubscription = isPeriodEndInFuture;
    }
  }

  // Entitlement Rule:
  // subscription ativa -> PRO
  // manual pro ativo -> PRO
  // ambos -> PRO
  // nenhum -> FREE
  const isPro = hasValidSubscription || isManualPro;

  // Synchronize settings.is_pro with calculated entitlement
  await db.query(
    `INSERT INTO settings (user_id, is_pro, is_manual_pro)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id) DO UPDATE SET is_pro = $2`,
    [userId, isPro, isManualPro]
  );

  // Case 1: User has an active real subscription (Stripe or Polar)
  if (hasValidSubscription && sub) {
    let subId = sub.stripe_subscription_id || sub.polar_subscription_id;
    if (sub.provider === 'stripe') subId = sub.stripe_subscription_id;
    else if (sub.provider === 'polar') subId = sub.polar_subscription_id;

    return {
      isPro: true,
      isManualPro,
      plan: sub.plan === 'annual' ? 'annual' : 'monthly',
      status: sub.status,
      currentPeriodEnd: sub.current_period_end ? new Date(sub.current_period_end).toISOString() : null,
      cancelAtPeriodEnd: Boolean(sub.cancel_at_period_end),
      subscriptionId: subId,
      provider: sub.provider || 'stripe',
    };
  }

  // Case 2: No active subscription, but manual Pro is active
  if (isManualPro) {
    return {
      isPro: true,
      isManualPro: true,
      plan: null,
      status: 'active',
      currentPeriodEnd: null,
      cancelAtPeriodEnd: false,
      subscriptionId: null,
      provider: 'manual',
    };
  }

  // Case 3: Neither active subscription nor manual Pro (FREE)
  const fallbackSubId = sub
    ? (sub.provider === 'stripe' ? sub.stripe_subscription_id : sub.polar_subscription_id)
    : null;

  return {
    isPro: false,
    isManualPro: false,
    plan: null,
    status: sub ? sub.status : 'free',
    currentPeriodEnd: sub?.current_period_end ? new Date(sub.current_period_end).toISOString() : null,
    cancelAtPeriodEnd: Boolean(sub?.cancel_at_period_end),
    subscriptionId: fallbackSubId,
    provider: sub?.provider || 'free',
  };
}

/**
 * Validates and processes a Polar Webhook event with cryptographic verification,
 * idempotency, user resolution, and audit logging.
 */
export async function verifyAndProcessPolarWebhook(
  rawBody: string | Buffer,
  headers: Record<string, string | string[] | undefined>
): Promise<{ success: boolean; eventId: string; eventType: string; message: string; duplicate?: boolean }> {
  const secret = process.env.POLAR_WEBHOOK_SECRET;
  if (!secret || !secret.trim()) {
    throw new Error('POLAR_WEBHOOK_SECRET is not configured on the server.');
  }

  // Normalize header keys
  const normalizedHeaders: Record<string, string> = {};
  for (const [k, v] of Object.entries(headers)) {
    if (v !== undefined) {
      normalizedHeaders[k.toLowerCase()] = Array.isArray(v) ? v[0] : v;
    }
  }

  const webhookId = normalizedHeaders['webhook-id'];
  const webhookTimestamp = normalizedHeaders['webhook-timestamp'];
  const webhookSignature = normalizedHeaders['webhook-signature'];

  if (!webhookId || !webhookTimestamp || !webhookSignature) {
    throw new Error('Missing standard webhook headers (webhook-id, webhook-timestamp, webhook-signature)');
  }

  // Convert rawBody to string
  const bodyString = typeof rawBody === 'string' ? rawBody : rawBody.toString('utf8');

  // Verify signature using standardwebhooks
  let verifiedPayload: any;
  try {
    let wh: Webhook;
    if (secret.startsWith('whsec_')) {
      wh = new Webhook(secret);
    } else {
      const base64Secret = Buffer.from(secret, 'utf-8').toString('base64');
      wh = new Webhook(base64Secret);
    }

    verifiedPayload = wh.verify(bodyString, normalizedHeaders);
  } catch (err: any) {
    console.warn('[Polar Webhook] Signature verification failed');
    throw new Error('Invalid webhook signature');
  }

  if (!verifiedPayload || typeof verifiedPayload !== 'object') {
    throw new Error('Invalid webhook payload structure');
  }

  const payloadHash = crypto.createHash('sha256').update(bodyString).digest('hex');
  const eventId = webhookId || verifiedPayload.id || `evt_${payloadHash}`;
  const eventType = String(verifiedPayload.type || 'unknown');

  // Check idempotency in polar_webhook_events
  const existingEvent = await db.query(
    'SELECT id, processed FROM polar_webhook_events WHERE event_id = $1',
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

  // Record event in polar_webhook_events if not present
  const recordId = `pwh_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
  if (existingEvent.rows.length === 0) {
    await db.query(
      `INSERT INTO polar_webhook_events (id, event_id, event_type, processed, payload_hash, created_at)
       VALUES ($1, $2, $3, FALSE, $4, NOW())
       ON CONFLICT (event_id) DO NOTHING`,
      [recordId, eventId, eventType, payloadHash]
    );
  }

  // Process subscription event types
  if (eventType.startsWith('subscription.')) {
    const data = verifiedPayload.data || {};
    const polarSubId = data.id;

    if (!polarSubId) {
      throw new Error('Subscription payload missing id');
    }

    const polarCustomerId = data.customer_id || data.customer?.id || null;
    const polarProductId = data.product_id || data.product?.id || null;

    // Secure user resolution:
    // 1. Check data.metadata.user_id / data.metadata.userId
    // 2. Check data.customer.external_id
    // 3. Check data.customer.metadata.user_id
    // 4. Check existing subscriptions by polar_subscription_id or polar_customer_id
    let userId: string | null = null;

    if (data.metadata && (data.metadata.user_id || data.metadata.userId)) {
      userId = String(data.metadata.user_id || data.metadata.userId);
    } else if (data.customer?.external_id) {
      userId = String(data.customer.external_id);
    } else if (data.customer?.metadata?.user_id) {
      userId = String(data.customer.metadata.user_id);
    }

    if (!userId) {
      // Look up previous subscription record
      const prevSub = await db.query(
        'SELECT user_id FROM subscriptions WHERE polar_subscription_id = $1 OR (polar_customer_id = $2 AND $2 IS NOT NULL) LIMIT 1',
        [polarSubId, polarCustomerId]
      );
      if (prevSub.rows.length > 0) {
        userId = prevSub.rows[0].user_id;
      }
    }

    // Verify that resolved userId actually exists in users table
    let validUser = false;
    if (userId) {
      const userCheck = await db.query('SELECT id FROM users WHERE id = $1', [userId]);
      if (userCheck.rows.length > 0) {
        validUser = true;
      }
    }

    if (!validUser || !userId) {
      console.warn(`[Polar Webhook] Unable to associate subscription ${polarSubId} to a valid Tucky user.`);
      // Record audit warning
      const auditLogId = `log_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
      await db.query(
        `INSERT INTO admin_audit_logs (id, admin_id, action, target_type, target_id, details, created_at)
         VALUES ($1, NULL, 'SUBSCRIPTION_USER_NOT_FOUND', 'subscription', $2, $3, NOW())`,
        [
          auditLogId,
          polarSubId,
          JSON.stringify({
            polarSubscriptionId: polarSubId,
            polarCustomerId,
            polarProductId,
            eventType,
            attemptedUserId: userId,
          }),
        ]
      );

      // Mark webhook as processed to prevent endless retries
      await db.query(
        'UPDATE polar_webhook_events SET processed = TRUE, processed_at = NOW() WHERE event_id = $1',
        [eventId]
      );

      return {
        success: true,
        eventId,
        eventType,
        message: 'Subscription event recorded, but no matching Tucky user was found',
      };
    }

    // Map plan and status
    const plan = resolvePlanFromProductId(polarProductId);
    let status = String(data.status || 'active').toLowerCase();

    // Map event-specific statuses if required
    if (eventType === 'subscription.revoked') {
      status = 'revoked';
    } else if (eventType === 'subscription.canceled') {
      status = 'canceled';
    } else if (eventType === 'subscription.uncanceled' || eventType === 'subscription.active') {
      status = 'active';
    } else if (eventType === 'subscription.past_due') {
      status = 'past_due';
    }

    const amount = typeof data.amount === 'number' ? data.amount : 0;
    const currency = (data.currency || 'usd').toLowerCase();
    const recurringInterval = data.recurring_interval || (plan === 'annual' ? 'year' : 'month');
    const currentPeriodStart = data.current_period_start ? new Date(data.current_period_start) : null;
    const currentPeriodEnd = data.current_period_end ? new Date(data.current_period_end) : null;
    const cancelAtPeriodEnd = eventType === 'subscription.uncanceled'
      ? false
      : Boolean(data.cancel_at_period_end || eventType === 'subscription.canceled');
    const canceledAt = eventType === 'subscription.uncanceled'
      ? null
      : data.canceled_at ? new Date(data.canceled_at) : (status === 'canceled' ? new Date() : null);
    const startedAt = data.started_at ? new Date(data.started_at) : null;
    const endedAt = (eventType === 'subscription.revoked')
      ? new Date()
      : (data.ended_at || data.ends_at) ? new Date(data.ended_at || data.ends_at) : null;

    const subId = `sub_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;

    await db.query(
      `INSERT INTO subscriptions (
        id, user_id, polar_subscription_id, polar_customer_id, polar_product_id,
        plan, status, amount, currency, recurring_interval,
        current_period_start, current_period_end, cancel_at_period_end,
        canceled_at, started_at, ended_at, metadata, created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, NOW(), NOW()
      )
      ON CONFLICT (polar_subscription_id) DO UPDATE SET
        user_id = EXCLUDED.user_id,
        polar_customer_id = COALESCE(EXCLUDED.polar_customer_id, subscriptions.polar_customer_id),
        polar_product_id = COALESCE(EXCLUDED.polar_product_id, subscriptions.polar_product_id),
        plan = EXCLUDED.plan,
        status = EXCLUDED.status,
        amount = EXCLUDED.amount,
        currency = EXCLUDED.currency,
        recurring_interval = EXCLUDED.recurring_interval,
        current_period_start = COALESCE(EXCLUDED.current_period_start, subscriptions.current_period_start),
        current_period_end = COALESCE(EXCLUDED.current_period_end, subscriptions.current_period_end),
        cancel_at_period_end = EXCLUDED.cancel_at_period_end,
        canceled_at = CASE WHEN EXCLUDED.status = 'active' AND EXCLUDED.cancel_at_period_end = FALSE THEN NULL ELSE COALESCE(EXCLUDED.canceled_at, subscriptions.canceled_at) END,
        started_at = COALESCE(EXCLUDED.started_at, subscriptions.started_at),
        ended_at = COALESCE(EXCLUDED.ended_at, subscriptions.ended_at),
        metadata = EXCLUDED.metadata,
        updated_at = NOW()`,
      [
        subId,
        userId,
        polarSubId,
        polarCustomerId,
        polarProductId,
        plan,
        status,
        amount,
        currency,
        recurringInterval,
        currentPeriodStart,
        currentPeriodEnd,
        cancelAtPeriodEnd,
        canceledAt,
        startedAt,
        endedAt,
        JSON.stringify(data.metadata || {}),
      ]
    );

    // Synchronize entitlement and settings.is_pro
    await getUserEntitlement(userId);

    // Audit Logging
    let auditAction = 'SUBSCRIPTION_UPDATED';
    if (eventType === 'subscription.created') auditAction = 'SUBSCRIPTION_CREATED';
    else if (eventType === 'subscription.active') auditAction = 'SUBSCRIPTION_ACTIVATED';
    else if (eventType === 'subscription.canceled') auditAction = 'SUBSCRIPTION_CANCELED';
    else if (eventType === 'subscription.revoked') auditAction = 'SUBSCRIPTION_REVOKED';
    else if (eventType === 'subscription.uncanceled') auditAction = 'SUBSCRIPTION_RECOVERED';

    const auditLogId = `log_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    await db.query(
      `INSERT INTO admin_audit_logs (id, admin_id, action, target_type, target_id, details, created_at)
       VALUES ($1, NULL, $2, 'subscription', $3, $4, NOW())`,
      [
        auditLogId,
        auditAction,
        polarSubId,
        JSON.stringify({
          userId,
          plan,
          status,
          polarSubscriptionId: polarSubId,
          polarCustomerId,
          polarProductId,
          eventType,
        }),
      ]
    );
  }

  // Mark event as processed in database
  await db.query(
    'UPDATE polar_webhook_events SET processed = TRUE, processed_at = NOW() WHERE event_id = $1',
    [eventId]
  );

  return {
    success: true,
    eventId,
    eventType,
    message: 'Webhook processed successfully',
  };
}

/**
 * Creates a Polar Checkout Session (for future checkout integration).
 * Ensures externalCustomerId is bound to the authenticated Tucky userId.
 */
export async function createPolarCheckoutSession(options: {
  userId: string;
  userEmail: string;
  userName: string;
  plan: 'monthly' | 'annual';
  successUrl?: string;
}): Promise<{ url: string; id: string; plan: string }> {
  const token = process.env.POLAR_ACCESS_TOKEN;
  if (!token || !token.trim()) {
    throw new Error('POLAR_ACCESS_TOKEN is not configured on the server.');
  }

  const productId = options.plan === 'annual'
    ? (process.env.POLAR_ANNUAL_PRODUCT_ID || POLAR_PRODUCTS.ANNUAL_ID)
    : (process.env.POLAR_MONTHLY_PRODUCT_ID || POLAR_PRODUCTS.MONTHLY_ID);

  const { Polar } = await import('@polar-sh/sdk');
  const polar = new Polar({ accessToken: token });

  const checkout = await polar.checkouts.create({
    products: [productId],
    externalCustomerId: options.userId,
    customerEmail: options.userEmail,
    customerName: options.userName,
    metadata: {
      userId: options.userId,
      plan: options.plan,
    },
    successUrl: options.successUrl,
  });

  return {
    url: checkout.url,
    id: checkout.id,
    plan: options.plan,
  };
}

/**
 * Creates an authenticated Polar Customer Portal Session for the user.
 * Allows user to manage subscription, payment methods, and invoices securely via Polar.
 */
export async function createPolarCustomerPortalSession(options: {
  userId: string;
  returnUrl?: string;
}): Promise<{ url: string }> {
  const token = process.env.POLAR_ACCESS_TOKEN;
  if (!token || !token.trim()) {
    throw new Error('POLAR_ACCESS_TOKEN is not configured on the server.');
  }

  // Check if user has an active subscription or entitlement
  const entitlement = await getUserEntitlement(options.userId);
  if (!entitlement.isPro && !entitlement.subscriptionId) {
    throw new Error('Você ainda não possui uma assinatura ativa. Faça upgrade para o plano Pro para gerenciar sua assinatura no portal.');
  }

  // Look up user's polar_customer_id in subscriptions
  const subRes = await db.query(
    `SELECT polar_customer_id, polar_subscription_id, status 
     FROM subscriptions 
     WHERE user_id = $1 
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

  const customerId = subRes.rows[0]?.polar_customer_id;

  const { Polar } = await import('@polar-sh/sdk');
  const polar = new Polar({ accessToken: token });

  let session: any;
  if (customerId) {
    try {
      session = await polar.customerSessions.create({
        customerId,
        returnUrl: options.returnUrl,
      });
    } catch (err: any) {
      console.warn('[Polar Customer Session by customerId failed, trying externalCustomerId]:', err.message);
    }
  }

  if (!session) {
    try {
      session = await polar.customerSessions.create({
        externalCustomerId: options.userId,
        returnUrl: options.returnUrl,
      });
    } catch (err: any) {
      console.error('[Polar Customer Session error]:', err.message);
      throw new Error('Nenhuma assinatura ativa encontrada no portal Polar para este usuário.');
    }
  }

  return {
    url: session.customerPortalUrl,
  };
}
