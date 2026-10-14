import 'dotenv/config';
import crypto from 'crypto';
import Stripe from 'stripe';
import { db } from '../db.js';
import { getUserEntitlement } from './billingService.js';

let stripeClientInstance: Stripe | null = null;

export function getStripeClient(): Stripe {
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!secretKey) {
    throw new Error('STRIPE_SECRET_KEY is not configured on the server.');
  }

  if (!stripeClientInstance) {
    stripeClientInstance = new Stripe(secretKey, {
      apiVersion: '2025-02-24.acacia' as any,
      typescript: true,
    });
  }
  return stripeClientInstance;
}

export type StripeSupportedCountry = 'BR' | 'US' | 'DE' | 'FR' | 'ES' | 'PT' | 'GB';

export const STRIPE_COUNTRY_PRICING: Record<
  StripeSupportedCountry,
  {
    countryName: string;
    currency: 'BRL' | 'USD' | 'EUR' | 'GBP';
    monthlyPriceId: string;
    annualPriceId: string;
  }
> = {
  BR: {
    countryName: 'Brazil',
    currency: 'BRL',
    monthlyPriceId: 'price_1UNcxLRsZsTU4VfK7mlugtIV',
    annualPriceId: 'price_1UNdAqRsZsTU4VfKHjwuegrf',
  },
  US: {
    countryName: 'United States',
    currency: 'USD',
    monthlyPriceId: process.env.STRIPE_MONTHLY_PRICE_ID?.trim() || 'price_1UNcxLRsZsTU4VfKOfWvFdcT',
    annualPriceId: process.env.STRIPE_ANNUAL_PRICE_ID?.trim() || 'price_1UNdCNRsZsTU4VfKDgbiLpnb',
  },
  DE: {
    countryName: 'Germany',
    currency: 'EUR',
    monthlyPriceId: 'price_1UNcxLRsZsTU4VfKl0MvHIZs',
    annualPriceId: 'price_1UNdDwRsZsTU4VfKRlurRUue',
  },
  FR: {
    countryName: 'France',
    currency: 'EUR',
    monthlyPriceId: 'price_1UNcxLRsZsTU4VfKl0MvHIZs',
    annualPriceId: 'price_1UNdDwRsZsTU4VfKRlurRUue',
  },
  ES: {
    countryName: 'Spain',
    currency: 'EUR',
    monthlyPriceId: 'price_1UNcxLRsZsTU4VfKl0MvHIZs',
    annualPriceId: 'price_1UNdDwRsZsTU4VfKRlurRUue',
  },
  PT: {
    countryName: 'Portugal',
    currency: 'EUR',
    monthlyPriceId: 'price_1UNcxLRsZsTU4VfKl0MvHIZs',
    annualPriceId: 'price_1UNdDwRsZsTU4VfKRlurRUue',
  },
  GB: {
    countryName: 'United Kingdom',
    currency: 'GBP',
    monthlyPriceId: 'price_1UNcxLRsZsTU4VfKmfPCU6bw',
    annualPriceId: 'price_1UNdHARsZsTU4VfKrMBsBaRA',
  },
};

export function parseAndValidateCountry(countryInput?: string | null): StripeSupportedCountry {
  if (!countryInput || typeof countryInput !== 'string') {
    throw new Error('País é obrigatório para determinar o plano de assinatura.');
  }

  const raw = countryInput.trim().toUpperCase();

  const codeMap: Record<string, StripeSupportedCountry> = {
    BR: 'BR',
    BRA: 'BR',
    BRAZIL: 'BR',
    BRASIL: 'BR',

    US: 'US',
    USA: 'US',
    'UNITED STATES': 'US',
    'ESTADOS UNIDOS': 'US',

    DE: 'DE',
    DEU: 'DE',
    GERMANY: 'DE',
    ALEMANHA: 'DE',
    DEUTSCHLAND: 'DE',

    FR: 'FR',
    FRA: 'FR',
    FRANCE: 'FR',
    FRANÇA: 'FR',
    FRANCA: 'FR',

    ES: 'ES',
    ESP: 'ES',
    SPAIN: 'ES',
    ESPANHA: 'ES',
    ESPAÑA: 'ES',

    PT: 'PT',
    PRT: 'PT',
    PORTUGAL: 'PT',

    GB: 'GB',
    GBR: 'GB',
    UK: 'GB',
    'UNITED KINGDOM': 'GB',
    'REINO UNIDO': 'GB',
  };

  const matched = codeMap[raw];
  if (!matched) {
    throw new Error(
      `País "${countryInput}" não suportado. Países suportados: Brazil, United States, Germany, France, Spain, Portugal, United Kingdom.`
    );
  }

  return matched;
}

export function getStripePriceIdForPlanAndCountry(
  plan: 'monthly' | 'annual',
  countryInput: string = 'US'
): { priceId: string; currency: string; country: StripeSupportedCountry } {
  if (plan !== 'monthly' && plan !== 'annual') {
    throw new Error('Plano inválido. Escolha "monthly" ou "annual".');
  }

  const country = parseAndValidateCountry(countryInput);

  if (country === 'US') {
    const usdMonthly = process.env.STRIPE_MONTHLY_PRICE_ID?.trim() || 'price_1UNcxLRsZsTU4VfKOfWvFdcT';
    const usdAnnual = process.env.STRIPE_ANNUAL_PRICE_ID?.trim() || 'price_1UNdCNRsZsTU4VfKDgbiLpnb';

    if (plan === 'annual') {
      return { priceId: usdAnnual, currency: 'USD', country: 'US' };
    }

    return { priceId: usdMonthly, currency: 'USD', country: 'US' };
  }

  const cfg = STRIPE_COUNTRY_PRICING[country];
  const priceId = plan === 'annual' ? cfg.annualPriceId : cfg.monthlyPriceId;
  return { priceId, currency: cfg.currency, country };
}

export function getStripePriceIdForPlan(plan: 'monthly' | 'annual', country: string = 'US'): string {
  return getStripePriceIdForPlanAndCountry(plan, country).priceId;
}

export function resolveStripePlanFromPriceId(priceId?: string | null): 'monthly' | 'annual' {
  if (!priceId) return 'monthly';

  const annualIds = [
    process.env.STRIPE_ANNUAL_PRICE_ID?.trim(),
    'price_1UNdCNRsZsTU4VfKDgbiLpnb',
    STRIPE_COUNTRY_PRICING.BR.annualPriceId,
    STRIPE_COUNTRY_PRICING.DE.annualPriceId,
    STRIPE_COUNTRY_PRICING.GB.annualPriceId,
  ].filter(Boolean);

  if (annualIds.includes(priceId)) {
    return 'annual';
  }

  return 'monthly';
}

/**
 * Creates a Stripe Checkout Session in subscription mode with ui_mode: embedded.
 */
export async function createStripeCheckoutSession(options: {
  userId: string;
  userEmail: string;
  userName?: string;
  plan: 'monthly' | 'annual';
  country?: string;
  returnUrl?: string;
  successUrl?: string;
  cancelUrl?: string;
}): Promise<{
  clientSecret: string;
  client_secret: string;
  sessionId: string;
  id: string;
  plan: string;
  country: StripeSupportedCountry;
  provider: 'stripe';
  url: string;
}> {
  if (!options.userId) {
    throw new Error('User ID is required to create a Stripe checkout session.');
  }
  if (options.plan !== 'monthly' && options.plan !== 'annual') {
    throw new Error('Invalid plan. Choose "monthly" or "annual".');
  }

  const targetCountry = options.country || 'US';
  const priceInfo = getStripePriceIdForPlanAndCountry(options.plan, targetCountry);
  const stripe = getStripeClient();
  const publicAppUrl = process.env.PUBLIC_APP_URL || 'https://tucky.online';

  // 1. Check if user already has a known Stripe customer ID in subscriptions
  const existingSub = await db.query(
    'SELECT stripe_customer_id FROM subscriptions WHERE user_id = $1 AND stripe_customer_id IS NOT NULL ORDER BY created_at DESC LIMIT 1',
    [options.userId]
  );

  let customerId: string | undefined = existingSub.rows[0]?.stripe_customer_id;

  // 2. If no customer ID exists, try finding or creating customer in Stripe
  if (!customerId && options.userEmail) {
    try {
      const customers = await stripe.customers.list({
        email: options.userEmail,
        limit: 1,
      });
      if (customers.data.length > 0) {
        customerId = customers.data[0].id;
      } else {
        const newCustomer = await stripe.customers.create({
          email: options.userEmail,
          name: options.userName || undefined,
          metadata: {
            userId: options.userId,
          },
        });
        customerId = newCustomer.id;
      }
    } catch (err: any) {
      console.warn('[Stripe] Could not pre-create customer, falling back to checkout session customer_email:', err.message);
    }
  }

  const defaultReturnUrl = `${publicAppUrl}?billing_status=success&session_id={CHECKOUT_SESSION_ID}`;
  const effectiveReturnUrl = options.returnUrl || options.successUrl || defaultReturnUrl;

  let activePriceId = priceInfo.priceId;
  try {
    await stripe.prices.retrieve(activePriceId);
  } catch (priceErr) {
    try {
      const unitAmount = options.plan === 'annual' ? 16990 : 1699;
      const productName = options.plan === 'annual' ? 'Tucky Pro Anual' : 'Tucky Pro Mensal';
      const currency = priceInfo.currency.toLowerCase();

      const product = await stripe.products.create({
        name: productName,
        description: 'Tucky Pro Subscription',
      });

      const newPrice = await stripe.prices.create({
        product: product.id,
        unit_amount: unitAmount,
        currency: currency,
        recurring: {
          interval: options.plan === 'annual' ? 'year' : 'month',
        },
      });
      activePriceId = newPrice.id;
    } catch (createErr: any) {
      console.error('Failed to create Stripe product/price on the fly:', createErr.message);
    }
  }

  const sessionParams: Stripe.Checkout.SessionCreateParams = {
    ui_mode: 'embedded',
    mode: 'subscription',
    line_items: [
      {
        price: activePriceId,
        quantity: 1,
      },
    ],
    return_url: effectiveReturnUrl,
    client_reference_id: options.userId,
    metadata: {
      userId: options.userId,
      plan: options.plan,
      country: priceInfo.country,
    },
    subscription_data: {
      metadata: {
        userId: options.userId,
        plan: options.plan,
        country: priceInfo.country,
      },
    },
    allow_promotion_codes: true,
  };

  if (customerId) {
    sessionParams.customer = customerId;
  } else if (options.userEmail) {
    sessionParams.customer_email = options.userEmail;
  }

  const session = await stripe.checkout.sessions.create(sessionParams);

  if (!session.client_secret) {
    throw new Error('Stripe failed to return client_secret for embedded checkout.');
  }

  // Audit log
  const auditId = 'log_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);
  await db.query(
    `INSERT INTO admin_audit_logs (id, admin_id, action, target_type, target_id, details, created_at)
     VALUES ($1, NULL, 'STRIPE_CHECKOUT_CREATED', 'transaction', $2, $3, NOW())`,
    [
      auditId,
      session.id,
      JSON.stringify({
        userId: options.userId,
        plan: options.plan,
        country: priceInfo.country,
        priceId: priceInfo.priceId,
        ui_mode: 'embedded',
      }),
    ]
  );

  return {
    clientSecret: session.client_secret,
    client_secret: session.client_secret,
    sessionId: session.id,
    id: session.id,
    plan: options.plan,
    country: priceInfo.country,
    provider: 'stripe',
    url: session.url || '',
  };
}

/**
 * Creates an authenticated Stripe Customer Portal session.
 */
export async function createStripeCustomerPortalSession(options: {
  userId: string;
  returnUrl?: string;
}): Promise<{ url: string }> {
  if (!options.userId) {
    throw new Error('User ID is required to open the customer portal.');
  }

  const stripe = getStripeClient();
  const publicAppUrl = process.env.PUBLIC_APP_URL || 'https://tucky.online';

  // 1. Locate Stripe customer ID from subscriptions
  const subRes = await db.query(
    `SELECT stripe_customer_id FROM subscriptions 
     WHERE user_id = $1 AND stripe_customer_id IS NOT NULL 
     ORDER BY created_at DESC LIMIT 1`,
    [options.userId]
  );

  let customerId = subRes.rows[0]?.stripe_customer_id;

  // 2. If not found in subscriptions, check user email in users table or create customer on the fly
  if (!customerId) {
    const userRes = await db.query('SELECT email, name FROM users WHERE id = $1', [options.userId]);
    const user = userRes.rows[0];
    if (user?.email) {
      const customers = await stripe.customers.list({ email: user.email, limit: 1 });
      if (customers.data.length > 0) {
        customerId = customers.data[0].id;
      } else {
        try {
          const newCustomer = await stripe.customers.create({
            email: user.email,
            name: user.name || 'Tucky User',
            metadata: { userId: options.userId },
          });
          customerId = newCustomer.id;
        } catch (createErr: any) {
          console.warn('Could not create Stripe customer on the fly:', createErr.message);
        }
      }
    }
  }

  if (!customerId) {
    throw new Error('Você ainda não possui histórico de cobrança no Stripe. Faça upgrade para o plano Pro para iniciar sua assinatura.');
  }

  try {
    const portalSession = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: options.returnUrl || `${publicAppUrl}/`,
    });

    return { url: portalSession.url };
  } catch (portalErr: any) {
    console.warn('[Stripe Portal Warning]:', portalErr.message);
    throw new Error('Você ainda não possui histórico de cobrança ativa no Stripe. Faça upgrade para o plano Pro primeiro.');
  }
}

/**
 * Verifies the Stripe Webhook signature using the raw request body.
 */
export function verifyStripeWebhookSignature(
  rawBody: string | Buffer,
  signatureHeader?: string,
  secret?: string
): Stripe.Event {
  const webhookSecret = secret || process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!webhookSecret) {
    throw new Error('STRIPE_WEBHOOK_SECRET is not configured on the server.');
  }
  if (!signatureHeader) {
    throw new Error('Missing Stripe-Signature header.');
  }

  const stripe = getStripeClient();
  return stripe.webhooks.constructEvent(rawBody, signatureHeader, webhookSecret);
}

/**
 * Resolves user ID from a Stripe object or customer metadata/subscriptions table.
 */
async function resolveUserIdForStripeEvent(
  obj: any,
  stripe: Stripe
): Promise<string | null> {
  let resolvedUserId: string | null = null;

  // 1. Direct metadata or client_reference_id
  if (obj.metadata?.userId) resolvedUserId = String(obj.metadata.userId);
  else if (obj.metadata?.user_id) resolvedUserId = String(obj.metadata.user_id);
  else if (obj.client_reference_id) resolvedUserId = String(obj.client_reference_id);

  // 2. Subscription ID lookup in subscriptions table
  if (!resolvedUserId && obj.id && typeof obj.id === 'string' && obj.id.startsWith('sub_')) {
    const subMatch = await db.query(
      'SELECT user_id FROM subscriptions WHERE stripe_subscription_id = $1 LIMIT 1',
      [obj.id]
    );
    if (subMatch.rows.length > 0) {
      resolvedUserId = subMatch.rows[0].user_id;
    }
  }

  // 3. Customer ID lookup in subscriptions
  const customerId = typeof obj.customer === 'string' ? obj.customer : obj.customer?.id;
  if (!resolvedUserId && customerId) {
    const subMatch = await db.query(
      'SELECT user_id FROM subscriptions WHERE stripe_customer_id = $1 ORDER BY created_at DESC LIMIT 1',
      [customerId]
    );
    if (subMatch.rows.length > 0) {
      resolvedUserId = subMatch.rows[0].user_id;
    }

    // 4. Customer metadata on Stripe
    if (!resolvedUserId) {
      try {
        const cust = await stripe.customers.retrieve(customerId);
        if (!('deleted' in cust && cust.deleted)) {
          const activeCustomer = cust as Stripe.Customer;
          if (activeCustomer.metadata?.userId) {
            resolvedUserId = String(activeCustomer.metadata.userId);
          } else if (activeCustomer.metadata?.user_id) {
            resolvedUserId = String(activeCustomer.metadata.user_id);
          } else if (activeCustomer.email) {
            const uRes = await db.query('SELECT id FROM users WHERE email = $1', [activeCustomer.email]);
            if (uRes.rows.length > 0) resolvedUserId = uRes.rows[0].id;
          }
        }
      } catch {}
    }
  }

  // 5. Customer email
  if (!resolvedUserId) {
    const email = obj.customer_email || obj.customer_details?.email;
    if (email) {
      const uRes = await db.query('SELECT id FROM users WHERE email = $1', [email]);
      if (uRes.rows.length > 0) resolvedUserId = uRes.rows[0].id;
    }
  }

  // Security: Ensure resolved user actually exists in the database
  if (resolvedUserId) {
    const uCheck = await db.query('SELECT id FROM users WHERE id = $1', [resolvedUserId]);
    if (uCheck.rows.length > 0) {
      return resolvedUserId;
    }
  }

  return null;
}

/**
 * Verifies and processes a Stripe webhook event with strict cryptographic validation,
 * idempotency, user synchronization and audit logging.
 */
export async function verifyAndProcessStripeWebhook(
  rawBody: string | Buffer,
  headers: Record<string, string | string[] | undefined>
): Promise<{ success: boolean; eventId: string; eventType: string; message: string; duplicate?: boolean }> {
  const sigHeader = (headers['stripe-signature'] || headers['Stripe-Signature']) as string | undefined;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();

  if (!webhookSecret) {
    throw new Error('Stripe webhook secret is not configured.');
  }
  if (!sigHeader) {
    throw new Error('Missing stripe-signature header in request.');
  }

  // 1. Cryptographic validation of raw body
  const event = verifyStripeWebhookSignature(rawBody, sigHeader, webhookSecret);
  const eventId = event.id;
  const eventType = event.type;

  // 2. Idempotency Check in stripe_webhook_events
  const existingEvent = await db.query(
    'SELECT id, processed FROM stripe_webhook_events WHERE event_id = $1',
    [eventId]
  );

  if (existingEvent.rows.length > 0 && existingEvent.rows[0].processed) {
    return {
      success: true,
      duplicate: true,
      eventId,
      eventType,
      message: `Event ${eventId} (${eventType}) already processed.`,
    };
  }

  const payloadHash = crypto.createHash('sha256').update(typeof rawBody === 'string' ? rawBody : rawBody.toString('utf8')).digest('hex');
  const internalEventId = 'ev_str_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);

  await db.query(
    `INSERT INTO stripe_webhook_events (id, event_id, event_type, processed, payload_hash, created_at)
     VALUES ($1, $2, $3, FALSE, $4, NOW())
     ON CONFLICT (event_id) DO NOTHING`,
    [internalEventId, eventId, eventType, payloadHash]
  );

  const stripe = getStripeClient();
  const obj = event.data.object as any;

  try {
    switch (eventType) {
      case 'checkout.session.completed': {
        const session = obj as Stripe.Checkout.Session;
        const userId = await resolveUserIdForStripeEvent(session, stripe);

        if (!userId) {
          console.warn(`[Stripe Webhook] No matching user found for checkout.session.completed ${session.id}`);
          break;
        }

        const customerId = typeof session.customer === 'string' ? session.customer : session.customer?.id || null;
        const subscriptionId = typeof session.subscription === 'string' ? session.subscription : session.subscription?.id || null;
        const plan = (session.metadata?.plan as 'monthly' | 'annual') || 'monthly';

        if (subscriptionId) {
          let stripeSub: Stripe.Subscription | null = null;
          try {
            stripeSub = await stripe.subscriptions.retrieve(subscriptionId);
          } catch (err: any) {
            console.warn('[Stripe Webhook] Could not retrieve subscription directly:', err.message);
          }

          const priceId = stripeSub?.items?.data?.[0]?.price?.id || null;
          const status = stripeSub?.status || 'active';
          const rawPeriodStart = (stripeSub as any)?.current_period_start;
          const rawPeriodEnd = (stripeSub as any)?.current_period_end;
          const currentPeriodStart = rawPeriodStart ? new Date(rawPeriodStart * 1000) : new Date();
          const currentPeriodEnd = rawPeriodEnd ? new Date(rawPeriodEnd * 1000) : new Date(Date.now() + 30 * 86400000);
          const amount = stripeSub?.items?.data?.[0]?.price?.unit_amount || session.amount_total || 0;
          const currency = stripeSub?.currency || session.currency || 'usd';
          const recurringInterval = stripeSub?.items?.data?.[0]?.price?.recurring?.interval || (plan === 'annual' ? 'year' : 'month');

          const subInternalId = 'sub_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);

          await db.query(
            `INSERT INTO subscriptions (
               id, user_id, provider, stripe_subscription_id, stripe_customer_id, stripe_price_id, stripe_session_id,
               plan, status, amount, currency, recurring_interval,
               current_period_start, current_period_end, cancel_at_period_end,
               created_at, updated_at, metadata
             ) VALUES ($1, $2, 'stripe', $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, FALSE, NOW(), NOW(), $14)
             ON CONFLICT (stripe_subscription_id) DO UPDATE SET
               user_id = $2,
               provider = 'stripe',
               stripe_customer_id = $4,
               stripe_price_id = $5,
               stripe_session_id = $6,
               plan = $7,
               status = $8,
               amount = $9,
               currency = $10,
               recurring_interval = $11,
               current_period_start = $12,
               current_period_end = $13,
               updated_at = NOW(),
               metadata = $14`,
            [
              subInternalId,
              userId,
              subscriptionId,
              customerId,
              priceId,
              session.id,
              plan,
              status,
              amount,
              currency,
              recurringInterval,
              currentPeriodStart,
              currentPeriodEnd,
              JSON.stringify({ sessionId: session.id, metadata: session.metadata }),
            ]
          );

          await getUserEntitlement(userId);
        }
        break;
      }

      case 'customer.subscription.created':
      case 'customer.subscription.updated': {
        const sub = obj as Stripe.Subscription;
        const userId = await resolveUserIdForStripeEvent(sub, stripe);

        if (!userId) {
          console.warn(`[Stripe Webhook] No matching user for subscription ${sub.id}`);
          break;
        }

        const customerId = typeof sub.customer === 'string' ? sub.customer : sub.customer?.id || null;
        const priceId = sub.items?.data?.[0]?.price?.id || null;
        const resolvedPlan = (sub.metadata?.plan as 'monthly' | 'annual') || resolveStripePlanFromPriceId(priceId);
        const amount = sub.items?.data?.[0]?.price?.unit_amount || 0;
        const currency = sub.currency || 'usd';
        const recurringInterval = sub.items?.data?.[0]?.price?.recurring?.interval || (resolvedPlan === 'annual' ? 'year' : 'month');
        const rawPeriodStart = (sub as any).current_period_start;
        const rawPeriodEnd = (sub as any).current_period_end;
        const currentPeriodStart = rawPeriodStart ? new Date(rawPeriodStart * 1000) : new Date();
        const currentPeriodEnd = rawPeriodEnd ? new Date(rawPeriodEnd * 1000) : new Date(Date.now() + 30 * 86400000);
        const cancelAtPeriodEnd = Boolean(sub.cancel_at_period_end);
        const canceledAt = sub.canceled_at ? new Date(sub.canceled_at * 1000) : null;
        const status = sub.status || 'active';

        const subInternalId = 'sub_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);

        await db.query(
          `INSERT INTO subscriptions (
             id, user_id, provider, stripe_subscription_id, stripe_customer_id, stripe_price_id,
             plan, status, amount, currency, recurring_interval,
             current_period_start, current_period_end, cancel_at_period_end, canceled_at,
             created_at, updated_at, metadata
           ) VALUES ($1, $2, 'stripe', $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, NOW(), NOW(), $15)
           ON CONFLICT (stripe_subscription_id) DO UPDATE SET
             user_id = $2,
             provider = 'stripe',
             stripe_customer_id = $4,
             stripe_price_id = $5,
             plan = $6,
             status = $7,
             amount = $8,
             currency = $9,
             recurring_interval = $10,
             current_period_start = $11,
             current_period_end = $12,
             cancel_at_period_end = $13,
             canceled_at = $14,
             updated_at = NOW(),
             metadata = $15`,
          [
            subInternalId,
            userId,
            sub.id,
            customerId,
            priceId,
            resolvedPlan,
            status,
            amount,
            currency,
            recurringInterval,
            currentPeriodStart,
            currentPeriodEnd,
            cancelAtPeriodEnd,
            canceledAt,
            JSON.stringify({ metadata: sub.metadata }),
          ]
        );

        await getUserEntitlement(userId);
        break;
      }

      case 'customer.subscription.deleted': {
        const sub = obj as Stripe.Subscription;
        const userId = await resolveUserIdForStripeEvent(sub, stripe);

        await db.query(
          `UPDATE subscriptions SET
             status = 'canceled',
             cancel_at_period_end = FALSE,
             canceled_at = NOW(),
             ended_at = NOW(),
             updated_at = NOW()
           WHERE stripe_subscription_id = $1`,
          [sub.id]
        );

        if (userId) {
          await getUserEntitlement(userId);
        }
        break;
      }

      case 'invoice.paid': {
        const invoice = obj as Stripe.Invoice;
        const rawSub = (invoice as any).subscription;
        const subscriptionId = typeof rawSub === 'string' ? rawSub : rawSub?.id;

        if (subscriptionId) {
          await db.query(
            `UPDATE subscriptions SET
               status = 'active',
               updated_at = NOW()
             WHERE stripe_subscription_id = $1`,
            [subscriptionId]
          );

          const subRow = await db.query(
            'SELECT user_id FROM subscriptions WHERE stripe_subscription_id = $1',
            [subscriptionId]
          );
          if (subRow.rows.length > 0) {
            await getUserEntitlement(subRow.rows[0].user_id);
          }
        }
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = obj as Stripe.Invoice;
        const rawSub = (invoice as any).subscription;
        const subscriptionId = typeof rawSub === 'string' ? rawSub : rawSub?.id;

        if (subscriptionId) {
          await db.query(
            `UPDATE subscriptions SET
               status = 'past_due',
               updated_at = NOW()
             WHERE stripe_subscription_id = $1`,
            [subscriptionId]
          );

          const subRow = await db.query(
            'SELECT user_id FROM subscriptions WHERE stripe_subscription_id = $1',
            [subscriptionId]
          );
          if (subRow.rows.length > 0) {
            await getUserEntitlement(subRow.rows[0].user_id);
          }
        }
        break;
      }

      default:
        // Other events can be safely acknowledged
        break;
    }

    // Mark event as processed
    await db.query(
      'UPDATE stripe_webhook_events SET processed = TRUE, processed_at = NOW() WHERE event_id = $1',
      [eventId]
    );

    // Audit log
    const auditId = 'log_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);
    await db.query(
      `INSERT INTO admin_audit_logs (id, admin_id, action, target_type, target_id, details, created_at)
       VALUES ($1, NULL, 'STRIPE_WEBHOOK_PROCESSED', 'event', $2, $3, NOW())`,
      [
        auditId,
        eventId,
        JSON.stringify({ eventType, objectId: obj?.id }),
      ]
    );

    return {
      success: true,
      eventId,
      eventType,
      message: `Event ${eventId} (${eventType}) processed successfully.`,
    };
  } catch (err: any) {
    console.error(`[Stripe Webhook Processing Error - ${eventType}]:`, err);
    throw err;
  }
}

/**
 * Synchronizes an application user's subscription directly with Stripe.
 * Looks up Stripe customers by email/userId and active subscriptions,
 * records valid subscriptions in the subscriptions table, and returns the synced subscription or null.
 */
export async function syncStripeSubscriptionForUser(userId: string): Promise<any | null> {
  if (!userId || !process.env.STRIPE_SECRET_KEY) return null;

  try {
    const userRes = await db.query('SELECT id, email, name FROM users WHERE id = $1', [userId]);
    if (userRes.rows.length === 0) return null;
    const user = userRes.rows[0];

    const stripe = getStripeClient();

    // 1. Search customers on Stripe by email
    const customers = await stripe.customers.list({ email: user.email, limit: 5 });
    if (customers.data.length === 0) return null;

    for (const cust of customers.data) {
      const subs = await stripe.subscriptions.list({
        customer: cust.id,
        status: 'all',
        limit: 5,
      });

      // Find active or trialing subscription
      const activeSub = subs.data.find(s => s.status === 'active' || s.status === 'trialing');
      if (activeSub) {
        const priceId = activeSub.items?.data?.[0]?.price?.id || null;
        const resolvedPlan = (activeSub.metadata?.plan as 'monthly' | 'annual') || resolveStripePlanFromPriceId(priceId);
        const amount = activeSub.items?.data?.[0]?.price?.unit_amount || 0;
        const currency = activeSub.currency || 'usd';
        const recurringInterval = activeSub.items?.data?.[0]?.price?.recurring?.interval || (resolvedPlan === 'annual' ? 'year' : 'month');
        const rawPeriodStart = (activeSub as any).current_period_start;
        const rawPeriodEnd = (activeSub as any).current_period_end;
        const currentPeriodStart = rawPeriodStart ? new Date(rawPeriodStart * 1000) : new Date();
        const currentPeriodEnd = rawPeriodEnd ? new Date(rawPeriodEnd * 1000) : new Date(Date.now() + 30 * 86400000);
        const cancelAtPeriodEnd = Boolean(activeSub.cancel_at_period_end);
        const canceledAt = activeSub.canceled_at ? new Date(activeSub.canceled_at * 1000) : null;
        const status = activeSub.status || 'active';

        const subInternalId = 'sub_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);

        await db.query(
          `INSERT INTO subscriptions (
             id, user_id, provider, stripe_subscription_id, stripe_customer_id, stripe_price_id,
             plan, status, amount, currency, recurring_interval,
             current_period_start, current_period_end, cancel_at_period_end, canceled_at,
             created_at, updated_at, metadata
           ) VALUES ($1, $2, 'stripe', $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, NOW(), NOW(), $15)
           ON CONFLICT (stripe_subscription_id) DO UPDATE SET
             user_id = $2,
             provider = 'stripe',
             stripe_customer_id = $4,
             stripe_price_id = $5,
             plan = $6,
             status = $7,
             amount = $8,
             currency = $9,
             recurring_interval = $10,
             current_period_start = $11,
             current_period_end = $12,
             cancel_at_period_end = $13,
             canceled_at = $14,
             updated_at = NOW(),
             metadata = $15`,
          [
            subInternalId,
            userId,
            activeSub.id,
            cust.id,
            priceId,
            resolvedPlan,
            status,
            amount,
            currency,
            recurringInterval,
            currentPeriodStart,
            currentPeriodEnd,
            cancelAtPeriodEnd,
            canceledAt,
            JSON.stringify({ metadata: activeSub.metadata }),
          ]
        );

        return activeSub;
      }
    }
  } catch (err: any) {
    console.warn('[Stripe Sync Warning]: Failed to sync subscription on demand:', err.message);
  }

  return null;
}
