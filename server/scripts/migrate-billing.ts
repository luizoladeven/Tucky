import 'dotenv/config';
import { db } from '../db.js';

export async function runBillingMigrations(): Promise<void> {
  const client = await db.connect();
  try {
    console.log('[Migration] Creating subscriptions and polar_webhook_events tables...');

    await client.query(`
      CREATE TABLE IF NOT EXISTS subscriptions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        polar_subscription_id TEXT NOT NULL UNIQUE,
        polar_customer_id TEXT,
        polar_product_id TEXT,
        plan TEXT NOT NULL DEFAULT 'monthly',
        status TEXT NOT NULL DEFAULT 'active',
        amount INTEGER DEFAULT 0,
        currency TEXT DEFAULT 'usd',
        recurring_interval TEXT DEFAULT 'month',
        current_period_start TIMESTAMPTZ,
        current_period_end TIMESTAMPTZ,
        cancel_at_period_end BOOLEAN NOT NULL DEFAULT FALSE,
        canceled_at TIMESTAMPTZ,
        started_at TIMESTAMPTZ,
        ended_at TIMESTAMPTZ,
        metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON subscriptions(user_id);
      CREATE INDEX IF NOT EXISTS idx_subscriptions_polar_subscription_id ON subscriptions(polar_subscription_id);
      CREATE INDEX IF NOT EXISTS idx_subscriptions_polar_customer_id ON subscriptions(polar_customer_id);
      CREATE INDEX IF NOT EXISTS idx_subscriptions_polar_product_id ON subscriptions(polar_product_id);
      CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions(status);
      CREATE INDEX IF NOT EXISTS idx_subscriptions_current_period_end ON subscriptions(current_period_end);

      CREATE TABLE IF NOT EXISTS polar_webhook_events (
        id TEXT PRIMARY KEY,
        event_id TEXT NOT NULL UNIQUE,
        event_type TEXT NOT NULL,
        processed BOOLEAN NOT NULL DEFAULT FALSE,
        payload_hash TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        processed_at TIMESTAMPTZ
      );

      CREATE INDEX IF NOT EXISTS idx_polar_webhook_events_event_id ON polar_webhook_events(event_id);
      CREATE INDEX IF NOT EXISTS idx_polar_webhook_events_created_at ON polar_webhook_events(created_at DESC);
    `);

    console.log('[Migration] Billing tables and indexes created successfully in Neon.');
  } finally {
    client.release();
  }
}

// Run directly if invoked as a CLI script
if (process.argv[1]?.endsWith('migrate-billing.ts') || process.argv[1]?.endsWith('migrate-billing.js')) {
  runBillingMigrations()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[Migration Error]:', err);
      process.exit(1);
    });
}
