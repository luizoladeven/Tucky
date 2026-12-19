import pg from 'pg';
import 'dotenv/config';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';

const { Pool } = pg;

// Helper to ensure Neon connection uses the pooled host (-pooler.)
function resolveNeonConnectionString(originalUrl?: string): { connectionString: string; isPooled: boolean } {
  if (!originalUrl) return { connectionString: '', isPooled: false };
  try {
    const parsed = new URL(originalUrl);
    if (parsed.host.includes('.neon.tech')) {
      if (parsed.host.includes('-pooler.')) {
        return { connectionString: originalUrl, isPooled: true };
      }
      // Insert -pooler before the first dot of the Neon host
      const hostParts = parsed.host.split('.');
      hostParts[0] = `${hostParts[0]}-pooler`;
      parsed.host = hostParts.join('.');
      return { connectionString: parsed.toString(), isPooled: true };
    }
    return { connectionString: originalUrl, isPooled: false };
  } catch {
    return { connectionString: originalUrl, isPooled: false };
  }
}

// Global pool cache to prevent connection leaks across hot-reloads / serverless invocations
declare global {
  var __neonPgPool: pg.Pool | undefined;
  var __neonIsPooled: boolean | undefined;
}

export function getOrCreateNeonPool(): { pool: pg.Pool; isPooled: boolean } {
  const { connectionString, isPooled } = resolveNeonConnectionString(process.env.DATABASE_URL);
  
  if (globalThis.__neonPgPool) {
    return { pool: globalThis.__neonPgPool, isPooled: Boolean(globalThis.__neonIsPooled) };
  }

  const maxPoolSize = process.env.PG_POOL_MAX
    ? parseInt(process.env.PG_POOL_MAX, 10)
    : (process.env.VERCEL ? 2 : 10);

  const pool = new Pool({
    connectionString,
    ssl: { rejectUnauthorized: false },
    max: maxPoolSize,
    min: 0,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 15000,
  });

  // Handle idle connection drops gracefully so Node.js process does not crash
  pool.on('error', (err: any) => {
    console.warn('[Neon Pool] Background client drop (connection will be re-established):', err.message);
  });

  globalThis.__neonPgPool = pool;
  globalThis.__neonIsPooled = isPooled;

  return { pool, isPooled };
}

export interface LinkPaginationOptions {
  collectionId?: string;
  limit?: number;
  cursor?: string;
  page?: number;
  offset?: number;
}

export interface PaginatedLinksResult {
  links: any[];
  items: any[];
  nextCursor: string | null;
  hasMore: boolean;
  total: number;
  limit: number;
  page?: number;
}

function decodeCursor(cursorStr?: string): { p: number; t: string; id: string } | null {
  if (!cursorStr || typeof cursorStr !== 'string') return null;
  try {
    const raw = Buffer.from(cursorStr, 'base64url').toString('utf8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length >= 3) {
      return { p: Number(parsed[0]) ? 1 : 0, t: String(parsed[1]), id: String(parsed[2]) };
    }
  } catch {}
  return null;
}

function encodeCursor(item: { isPinned?: boolean; createdAt?: string; id?: string }): string {
  const p = item.isPinned ? 1 : 0;
  const t = item.createdAt || new Date().toISOString();
  const id = item.id || '';
  return Buffer.from(JSON.stringify([p, t, id])).toString('base64url');
}

function mapCollectionRow(r: any) {
  return {
    id: r.id,
    name: r.name,
    color: r.color,
    icon: r.icon,
    paperSticker: r.paper_sticker || undefined,
    parentId: r.parent_id || undefined,
    isPublic: Boolean(r.is_public),
    createdAt: new Date(r.created_at).toISOString(),
    updatedAt: new Date(r.updated_at).toISOString(),
    linkCount: r.link_count !== undefined && r.link_count !== null ? Number(r.link_count) : undefined,
  };
}
function mapLinkRow(r: any) {
  return {
    id: r.id,
    url: r.url,
    title: r.title,
    description: r.description || '',
    imageUrl: r.image_url || undefined,
    favicon: r.favicon || undefined,
    domain: r.domain || 'link',
    collectionId: r.collection_id || '',
    tags: Array.isArray(r.tags) ? r.tags : [],
    isPinned: Boolean(r.is_pinned),
    isNew: r.is_new !== null ? Boolean(r.is_new) : true,
    isVideo: Boolean(r.is_video),
    videoUrl: r.video_url || undefined,
    paperSticker: r.paper_sticker || undefined,
    isSaving: Boolean(r.is_saving),
    notes: r.notes || '',
    intention: (r.intention || 'guardar') as 'fazer' | 'comprar' | 'estudar' | 'rever' | 'guardar',
    when: (r.when_bucket || 'sem_pressa') as 'hoje' | 'fim_de_semana' | 'data' | 'sem_pressa',
    scheduledDate: r.scheduled_date || undefined,
    intentionNote: r.intention_note || '',
    status: (r.status === 'fiz' || r.status === 'amei' ? 'fiz' : 'pendente') as 'pendente' | 'fiz',
    completedAt: r.completed_at ? new Date(r.completed_at).toISOString() : undefined,
    isImageItem: Boolean(r.is_image_item),
    isFlagged: Boolean(r.is_flagged),
    flagReason: r.flag_reason || undefined,
    deletedAt: r.deleted_at ? new Date(r.deleted_at).toISOString() : undefined,
    createdAt: new Date(r.created_at).toISOString(),
    updatedAt: new Date(r.updated_at).toISOString(),
  };
}

export class StorageService {
  private pool: pg.Pool;
  public readonly isPooled: boolean;
  private static initPromise: Promise<void> | null = null;

  constructor() {
    const { pool, isPooled } = getOrCreateNeonPool();
    this.pool = pool;
    this.isPooled = isPooled;
    this.ensureReady().catch(err => {
      console.warn('[Neon] Initial background setup warning:', err.message);
    });
  }

  getPool(): pg.Pool {
    return this.pool;
  }

  getPoolStats() {
    return {
      totalCount: this.pool.totalCount,
      idleCount: this.pool.idleCount,
      waitingCount: this.pool.waitingCount,
      isPooled: this.isPooled,
    };
  }

  async query(text: string, params?: any[]) {
    await this.ensureReady();
    try {
      return await this.pool.query(text, params);
    } catch (err: any) {
      const msg = err.message || '';
      if (
        msg.includes('Connection terminated') ||
        msg.includes('connection closed') ||
        msg.includes('timeout exceeded') ||
        msg.includes('Connection reset')
      ) {
        console.warn('[Neon Pool] Retrying query after transient connection issue:', msg);
        return await this.pool.query(text, params);
      }
      throw err;
    }
  }

  async connect() {
    await this.ensureReady();
    return this.pool.connect();
  }

  async ensureReady(): Promise<void> {
    if (!StorageService.initPromise) {
      StorageService.initPromise = (async () => {
        try {
          const client = await this.pool.connect();
          try {
            // Check if core schema is already provisioned to prevent running 30+ DDL statements on every cold start
            const tableCheck = await client.query(
              "SELECT 1 FROM information_schema.tables WHERE table_name = 'users' LIMIT 1"
            );
            if (tableCheck.rows.length > 0) {
              // Ensure additive Tucky Notes, Profile, Feed, and Link Intention columns exist even on already-provisioned databases
              await this.ensureNotesSchema(client);
              await this.ensureLinkIntentionSchema(client);
              await this.ensureProfileSchema(client);
              await this.ensureFeedSchema(client);
              return;
            }

            await client.query(`
              CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                name TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'user',
                status TEXT NOT NULL DEFAULT 'active',
                last_login_at TIMESTAMPTZ,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
              );

              ALTER TABLE users 
                ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'user',
                ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active',
                ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ,
                ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                ADD COLUMN IF NOT EXISTS avatar_url TEXT,
                ADD COLUMN IF NOT EXISTS bio TEXT;

              CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
              CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);

              CREATE TABLE IF NOT EXISTS user_sessions (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                token_hash TEXT NOT NULL UNIQUE,
                user_agent TEXT,
                ip_address TEXT,
                expires_at TIMESTAMPTZ NOT NULL,
                revoked BOOLEAN NOT NULL DEFAULT FALSE,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                last_used_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
              );

              CREATE INDEX IF NOT EXISTS idx_user_sessions_token_hash ON user_sessions(token_hash);
              CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON user_sessions(user_id);
              CREATE INDEX IF NOT EXISTS idx_user_sessions_expires_at ON user_sessions(expires_at);

              CREATE TABLE IF NOT EXISTS admin_audit_logs (
                id TEXT PRIMARY KEY,
                admin_id TEXT REFERENCES users(id) ON DELETE SET NULL,
                action TEXT NOT NULL,
                target_type TEXT NOT NULL,
                target_id TEXT,
                details JSONB NOT NULL DEFAULT '{}'::jsonb,
                ip_address TEXT,
                user_agent TEXT,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
              );

              CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON admin_audit_logs(created_at DESC);
              CREATE INDEX IF NOT EXISTS idx_audit_logs_admin_id ON admin_audit_logs(admin_id);

              CREATE TABLE IF NOT EXISTS collections (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                name TEXT NOT NULL,
                color TEXT NOT NULL,
                icon TEXT NOT NULL,
                parent_id TEXT,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
              );

              CREATE TABLE IF NOT EXISTS links (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                url TEXT NOT NULL,
                title TEXT NOT NULL,
                description TEXT DEFAULT '',
                image_url TEXT,
                favicon TEXT,
                domain TEXT DEFAULT 'link',
                collection_id TEXT,
                tags TEXT[] DEFAULT '{}',
                is_pinned BOOLEAN DEFAULT FALSE,
                is_new BOOLEAN DEFAULT TRUE,
                is_video BOOLEAN DEFAULT FALSE,
                is_saving BOOLEAN DEFAULT FALSE,
                notes TEXT DEFAULT '',
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
              );

              CREATE TABLE IF NOT EXISTS tags (
                user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                tag TEXT NOT NULL,
                PRIMARY KEY(user_id, tag)
              );

              CREATE TABLE IF NOT EXISTS settings (
                user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
                haptic_feedback BOOLEAN DEFAULT TRUE,
                reminders BOOLEAN DEFAULT FALSE,            
                is_pro BOOLEAN DEFAULT FALSE,
                is_manual_pro BOOLEAN DEFAULT FALSE,
                theme TEXT DEFAULT 'cozy',
                locale TEXT DEFAULT 'pt-BR',
                country TEXT DEFAULT 'BR'
              );

              ALTER TABLE settings
                ADD COLUMN IF NOT EXISTS is_manual_pro BOOLEAN DEFAULT FALSE;

              CREATE INDEX IF NOT EXISTS idx_collections_user_id ON collections(user_id);
              CREATE INDEX IF NOT EXISTS idx_collections_parent_id ON collections(parent_id);
              CREATE INDEX IF NOT EXISTS idx_links_user_id ON links(user_id);
              CREATE INDEX IF NOT EXISTS idx_links_collection_id ON links(collection_id);
              CREATE INDEX IF NOT EXISTS idx_links_is_pinned ON links(is_pinned);
              CREATE INDEX IF NOT EXISTS idx_links_user_pagination ON links(user_id, is_pinned DESC, created_at DESC, id DESC);
              CREATE INDEX IF NOT EXISTS idx_links_user_col_pagination ON links(user_id, collection_id, is_pinned DESC, created_at DESC, id DESC);
              CREATE INDEX IF NOT EXISTS idx_tags_user_id ON tags(user_id);
              CREATE INDEX IF NOT EXISTS idx_links_domain ON links(domain);
              CREATE INDEX IF NOT EXISTS idx_links_created_at ON links(created_at DESC);
              CREATE INDEX IF NOT EXISTS idx_collections_created_at ON collections(created_at DESC);
              CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at DESC);
              CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON admin_audit_logs(action);
              CREATE INDEX IF NOT EXISTS idx_audit_logs_target_id ON admin_audit_logs(target_id);

              ALTER TABLE links 
                ADD COLUMN IF NOT EXISTS is_flagged BOOLEAN NOT NULL DEFAULT FALSE,
                ADD COLUMN IF NOT EXISTS flag_reason TEXT,
                ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

              CREATE INDEX IF NOT EXISTS idx_links_is_flagged ON links(is_flagged);
              CREATE INDEX IF NOT EXISTS idx_links_deleted_at ON links(deleted_at);

              CREATE TABLE IF NOT EXISTS domain_blacklist (
                id TEXT PRIMARY KEY,
                domain TEXT UNIQUE NOT NULL,
                reason TEXT,
                created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
              );

              CREATE TABLE IF NOT EXISTS user_reviews (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
                review TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'PENDING',
                show_on_landing BOOLEAN NOT NULL DEFAULT FALSE,
                show_on_plans BOOLEAN NOT NULL DEFAULT FALSE,
                moderation_note TEXT,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                reviewed_at TIMESTAMPTZ,
                reviewed_by TEXT REFERENCES users(id) ON DELETE SET NULL
              );

              CREATE UNIQUE INDEX IF NOT EXISTS idx_user_reviews_user_id ON user_reviews(user_id);
              CREATE INDEX IF NOT EXISTS idx_user_reviews_status ON user_reviews(status);
              CREATE INDEX IF NOT EXISTS idx_user_reviews_landing ON user_reviews(show_on_landing) WHERE status = 'APPROVED';
              CREATE INDEX IF NOT EXISTS idx_user_reviews_plans ON user_reviews(show_on_plans) WHERE status = 'APPROVED';
              CREATE INDEX IF NOT EXISTS idx_user_reviews_created_at ON user_reviews(created_at DESC);

              CREATE TABLE IF NOT EXISTS blog_posts (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                subtitle TEXT,
                content TEXT NOT NULL,
                image_url TEXT,
                slug TEXT UNIQUE NOT NULL,
                status TEXT NOT NULL DEFAULT 'DRAFT',
                created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
                published_at TIMESTAMPTZ,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
              );

              CREATE UNIQUE INDEX IF NOT EXISTS idx_blog_posts_slug ON blog_posts(slug);
              CREATE INDEX IF NOT EXISTS idx_blog_posts_status ON blog_posts(status);
              CREATE INDEX IF NOT EXISTS idx_blog_posts_published_at ON blog_posts(published_at DESC) WHERE status = 'PUBLISHED';
              CREATE INDEX IF NOT EXISTS idx_blog_posts_created_at ON blog_posts(created_at DESC);

              CREATE INDEX IF NOT EXISTS idx_domain_blacklist_domain ON domain_blacklist(domain);

              CREATE TABLE IF NOT EXISTS feedbacks (
                id TEXT PRIMARY KEY,
                user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
                origin TEXT NOT NULL DEFAULT 'APP',
                visitor_name TEXT,
                visitor_email TEXT,
                status TEXT NOT NULL DEFAULT 'open',
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                admin_last_read_at TIMESTAMPTZ,
                user_last_read_at TIMESTAMPTZ
              );

              ALTER TABLE feedbacks 
                ADD COLUMN IF NOT EXISTS origin TEXT NOT NULL DEFAULT 'APP',
                ADD COLUMN IF NOT EXISTS visitor_name TEXT,
                ADD COLUMN IF NOT EXISTS visitor_email TEXT;

              DO $$ BEGIN
                ALTER TABLE feedbacks ALTER COLUMN user_id DROP NOT NULL;
              EXCEPTION WHEN OTHERS THEN NULL;
              END $$;

              CREATE INDEX IF NOT EXISTS idx_feedbacks_user_id ON feedbacks(user_id);
              CREATE INDEX IF NOT EXISTS idx_feedbacks_origin ON feedbacks(origin);
              CREATE INDEX IF NOT EXISTS idx_feedbacks_status ON feedbacks(status);
              CREATE INDEX IF NOT EXISTS idx_feedbacks_created_at ON feedbacks(created_at DESC);
              CREATE INDEX IF NOT EXISTS idx_feedbacks_last_message_at ON feedbacks(last_message_at DESC);

              CREATE TABLE IF NOT EXISTS feedback_messages (
                id TEXT PRIMARY KEY,
                feedback_id TEXT NOT NULL REFERENCES feedbacks(id) ON DELETE CASCADE,
                sender_type TEXT NOT NULL,
                sender_id TEXT REFERENCES users(id) ON DELETE CASCADE,
                sender_email TEXT,
                message TEXT NOT NULL,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
              );

              DO $$ BEGIN
                ALTER TABLE feedback_messages ALTER COLUMN sender_id DROP NOT NULL;
              EXCEPTION WHEN OTHERS THEN NULL;
              END $$;

              ALTER TABLE feedback_messages
                ADD COLUMN IF NOT EXISTS sender_email TEXT;

              CREATE INDEX IF NOT EXISTS idx_feedback_messages_feedback_id ON feedback_messages(feedback_id);

              CREATE TABLE IF NOT EXISTS notifications (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                type TEXT NOT NULL,
                feedback_id TEXT REFERENCES feedbacks(id) ON DELETE SET NULL,
                title TEXT NOT NULL,
                message TEXT NOT NULL,
                read_at TIMESTAMPTZ,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
              );

              CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
              CREATE INDEX IF NOT EXISTS idx_notifications_read_at ON notifications(read_at);
              CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at DESC);

              CREATE TABLE IF NOT EXISTS subscriptions (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                provider TEXT NOT NULL DEFAULT 'polar',
                polar_subscription_id TEXT UNIQUE,
                paddle_subscription_id TEXT UNIQUE,
                paddle_customer_id TEXT,
                paddle_price_id TEXT,
                paddle_transaction_id TEXT,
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

              ALTER TABLE subscriptions
                ADD COLUMN IF NOT EXISTS provider TEXT NOT NULL DEFAULT 'polar',
                ADD COLUMN IF NOT EXISTS paddle_subscription_id TEXT UNIQUE,
                ADD COLUMN IF NOT EXISTS paddle_customer_id TEXT,
                ADD COLUMN IF NOT EXISTS paddle_price_id TEXT,
                ADD COLUMN IF NOT EXISTS paddle_transaction_id TEXT,
                ADD COLUMN IF NOT EXISTS stripe_subscription_id TEXT UNIQUE,
                ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT,
                ADD COLUMN IF NOT EXISTS stripe_price_id TEXT,
                ADD COLUMN IF NOT EXISTS stripe_session_id TEXT;

              DO $$ BEGIN
                ALTER TABLE subscriptions ALTER COLUMN polar_subscription_id DROP NOT NULL;
              EXCEPTION WHEN OTHERS THEN NULL;
              END $$;

              CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON subscriptions(user_id);
              CREATE INDEX IF NOT EXISTS idx_subscriptions_provider ON subscriptions(provider);
              CREATE INDEX IF NOT EXISTS idx_subscriptions_polar_subscription_id ON subscriptions(polar_subscription_id);
              CREATE INDEX IF NOT EXISTS idx_subscriptions_paddle_subscription_id ON subscriptions(paddle_subscription_id);
              CREATE INDEX IF NOT EXISTS idx_subscriptions_paddle_customer_id ON subscriptions(paddle_customer_id);
              CREATE INDEX IF NOT EXISTS idx_subscriptions_stripe_subscription_id ON subscriptions(stripe_subscription_id);
              CREATE INDEX IF NOT EXISTS idx_subscriptions_stripe_customer_id ON subscriptions(stripe_customer_id);
              CREATE INDEX IF NOT EXISTS idx_subscriptions_polar_customer_id ON subscriptions(polar_customer_id);
              CREATE INDEX IF NOT EXISTS idx_subscriptions_polar_product_id ON subscriptions(polar_product_id);
              CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions(status);
              CREATE INDEX IF NOT EXISTS idx_subscriptions_current_period_end ON subscriptions(current_period_end);

              -- Safe cleanup: Purge only fake subscriptions created for manual admin grants,
              -- strictly preserving all real Polar, Paddle, and Stripe subscriptions.
              DELETE FROM subscriptions WHERE polar_subscription_id LIKE 'manual_%' OR paddle_subscription_id LIKE 'manual_%' OR stripe_subscription_id LIKE 'manual_%';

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

              CREATE TABLE IF NOT EXISTS paddle_webhook_events (
                id TEXT PRIMARY KEY,
                event_id TEXT NOT NULL UNIQUE,
                event_type TEXT NOT NULL,
                processed BOOLEAN NOT NULL DEFAULT FALSE,
                payload_hash TEXT,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                processed_at TIMESTAMPTZ
              );

              CREATE INDEX IF NOT EXISTS idx_paddle_webhook_events_event_id ON paddle_webhook_events(event_id);
              CREATE INDEX IF NOT EXISTS idx_paddle_webhook_events_created_at ON paddle_webhook_events(created_at DESC);

              CREATE TABLE IF NOT EXISTS stripe_webhook_events (
                id TEXT PRIMARY KEY,
                event_id TEXT NOT NULL UNIQUE,
                event_type TEXT NOT NULL,
                processed BOOLEAN NOT NULL DEFAULT FALSE,
                payload_hash TEXT,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                processed_at TIMESTAMPTZ
              );

              CREATE INDEX IF NOT EXISTS idx_stripe_webhook_events_event_id ON stripe_webhook_events(event_id);
              CREATE INDEX IF NOT EXISTS idx_stripe_webhook_events_created_at ON stripe_webhook_events(created_at DESC);

              CREATE TABLE IF NOT EXISTS announcements (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                message TEXT NOT NULL,
                type TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'DRAFT',
                audience_type TEXT NOT NULL DEFAULT 'ALL',
                audience_config JSONB NOT NULL DEFAULT '{}'::jsonb,
                created_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                published_at TIMESTAMPTZ,
                archived_at TIMESTAMPTZ,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
              );

              CREATE INDEX IF NOT EXISTS idx_announcements_status ON announcements(status);
              CREATE INDEX IF NOT EXISTS idx_announcements_published_at ON announcements(published_at DESC);
              CREATE INDEX IF NOT EXISTS idx_announcements_type ON announcements(type);
              CREATE INDEX IF NOT EXISTS idx_announcements_created_at ON announcements(created_at DESC);
              CREATE INDEX IF NOT EXISTS idx_announcements_audience_type ON announcements(audience_type);

              CREATE TABLE IF NOT EXISTS announcement_recipients (
                id TEXT PRIMARY KEY,
                announcement_id TEXT NOT NULL REFERENCES announcements(id) ON DELETE CASCADE,
                user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                notification_id TEXT REFERENCES notifications(id) ON DELETE SET NULL,
                delivered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                viewed_at TIMESTAMPTZ,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                CONSTRAINT uq_announcement_user UNIQUE (announcement_id, user_id)
              );

              CREATE INDEX IF NOT EXISTS idx_announcement_recipients_announcement_id ON announcement_recipients(announcement_id);
              CREATE INDEX IF NOT EXISTS idx_announcement_recipients_user_id ON announcement_recipients(user_id);
              CREATE INDEX IF NOT EXISTS idx_announcement_recipients_viewed_at ON announcement_recipients(viewed_at);
              CREATE INDEX IF NOT EXISTS idx_announcement_recipients_ann_user ON announcement_recipients(announcement_id, user_id);

              ALTER TABLE notifications 
                ADD COLUMN IF NOT EXISTS announcement_id TEXT REFERENCES announcements(id) ON DELETE CASCADE;

              CREATE INDEX IF NOT EXISTS idx_notifications_announcement_id ON notifications(announcement_id);
            `);
            await this.ensureNotesSchema(client);
            await this.ensureLinkIntentionSchema(client);
            await this.ensureProfileSchema(client);
            await this.ensureFeedSchema(client);
            console.log(`[Neon] Database schema initialized safely (Pooled: ${this.isPooled}).`);
          } finally {
            client.release();
          }
        } catch (err: any) {
          console.error('[Neon] Failed to setup database:', err.message);
          StorageService.initPromise = null;
          throw err;
        }
      })();
    }
    return StorageService.initPromise;
  }

  async ensureUser(userId: string, name = 'User') {
    if (!userId) return;
    try {
      await this.query(
        `INSERT INTO users (id, email, password_hash, name, role, status)
         VALUES ($1, $2, '', $3, 'user', 'active')
         ON CONFLICT (id) DO NOTHING`,
        [userId, `${userId}@tucky.local`, name]
      );
      await this.query(
        `INSERT INTO settings (user_id, haptic_feedback, reminders, is_pro, is_manual_pro, theme, locale, country)
         VALUES ($1, true, false, false, false, 'cozy-pink', 'pt-BR', 'BR')
         ON CONFLICT (user_id) DO NOTHING`,
        [userId]
      );
    } catch (e: any) {
      console.error('[DB] ensureUser error:', e.message);
    }
  }

  // Password Security & Progressive Migration from SHA-256 to Bcrypt
  private isBcryptHash(hash: string): boolean {
    return typeof hash === 'string' && (hash.startsWith('$2a$') || hash.startsWith('$2b$') || hash.startsWith('$2y$'));
  }

  private async verifyPasswordAndUpgrade(password: string, storedHash: string, userId: string): Promise<boolean> {
    if (!storedHash) return false;

    // Modern Bcrypt check
    if (this.isBcryptHash(storedHash)) {
      return bcrypt.compare(password, storedHash);
    }

    // Legacy SHA-256 fallback check (64 hex characters)
    const legacyCandidate = crypto.createHash('sha256').update(password).digest('hex');
    const isLegacyMatch = legacyCandidate.toLowerCase() === storedHash.toLowerCase();

    if (isLegacyMatch) {
      // Automatically and transparently upgrade legacy SHA-256 hash to Bcrypt
      try {
        const modernHash = await bcrypt.hash(password, 10);
        await this.query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [modernHash, userId]);
        console.log(`[Security] Usuário ${userId} atualizado com sucesso de SHA-256 legado para Bcrypt.`);
      } catch (upgradeErr: any) {
        console.warn(`[Security] Aviso: Falha na migração automática de senha para ${userId}:`, upgradeErr.message);
      }
      return true;
    }

    return false;
  }

  // Session Management
  async createSession(userId: string, options?: { userAgent?: string; ipAddress?: string; rememberMe?: boolean }): Promise<{ token: string; expiresAt: Date; sessionId: string }> {
    const rawToken = `tky_sec_${crypto.randomBytes(32).toString('hex')}`;
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const sessionId = `ses_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;

    const durationDays = options?.rememberMe === false ? 7 : 30;
    const expiresAt = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000);

    await this.query(
      `INSERT INTO user_sessions (id, user_id, token_hash, user_agent, ip_address, expires_at, revoked, created_at, last_used_at)
       VALUES ($1, $2, $3, $4, $5, $6, FALSE, NOW(), NOW())`,
      [sessionId, userId, tokenHash, options?.userAgent || null, options?.ipAddress || null, expiresAt]
    );

    return { token: rawToken, expiresAt, sessionId };
  }

  async validateSession(rawToken: string): Promise<{
    isValid: boolean;
    error?: string;
    user?: {
      id: string;
      email: string;
      name: string;
      role: 'user' | 'admin' | 'superadmin';
      status: 'active' | 'suspended' | 'banned';
      avatarUrl?: string | null;
      bio?: string | null;
    };
    sessionId?: string;
  }> {
    if (!rawToken || typeof rawToken !== 'string') {
      return { isValid: false, error: 'Token de sessão ausente.' };
    }

    const tokenHash = crypto.createHash('sha256').update(rawToken.trim()).digest('hex');

    const res = await this.query(
      `SELECT s.id AS session_id, s.expires_at, s.revoked, 
              u.id AS user_id, u.email, u.name, u.role, u.status, u.avatar_url, u.bio
       FROM user_sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = $1`,
      [tokenHash]
    );

    if (res.rows.length === 0) {
      return { isValid: false, error: 'Sessão não encontrada.' };
    }

    const row = res.rows[0];

    if (row.revoked) {
      return { isValid: false, error: 'Sessão revogada.' };
    }

    if (new Date(row.expires_at) <= new Date()) {
      return { isValid: false, error: 'Sessão expirada.' };
    }

    if (row.status === 'suspended') {
      return { isValid: false, error: 'Conta suspensa. Entre em contato com o suporte.' };
    }

    if (row.status === 'banned') {
      return { isValid: false, error: 'Conta banida.' };
    }

    // Refresh last_used_at timestamp in background
    this.query('UPDATE user_sessions SET last_used_at = NOW() WHERE id = $1', [row.session_id]).catch(() => {});

    return {
      isValid: true,
      sessionId: row.session_id,
      user: {
        id: row.user_id,
        email: row.email,
        name: row.name,
        role: row.role || 'user',
        status: row.status || 'active',
        avatarUrl: row.avatar_url || null,
        bio: row.bio || null,
      },
    };
  }

  async revokeSession(rawToken: string): Promise<boolean> {
    if (!rawToken) return false;
    const tokenHash = crypto.createHash('sha256').update(rawToken.trim()).digest('hex');
    const res = await this.query('UPDATE user_sessions SET revoked = TRUE WHERE token_hash = $1', [tokenHash]);
    return (res.rowCount || 0) > 0;
  }

  async revokeAllUserSessions(userId: string): Promise<number> {
    const res = await this.query(
      'UPDATE user_sessions SET revoked = TRUE WHERE user_id = $1 AND revoked = FALSE',
      [userId]
    );
    return res.rowCount || 0;
  }

  async updateUserStatus(userId: string, status: 'active' | 'suspended' | 'banned', adminId?: string, reason?: string): Promise<boolean> {
    const client = await this.connect();
    try {
      await client.query('BEGIN');
      const prev = await client.query('SELECT status FROM users WHERE id = $1', [userId]);
      if (prev.rows.length === 0) {
        await client.query('ROLLBACK');
        return false;
      }
      const prevStatus = prev.rows[0].status;

      await client.query('UPDATE users SET status = $1, updated_at = NOW() WHERE id = $2', [status, userId]);

      // If account is suspended or banned, immediately invalidate all active sessions!
      if (status !== 'active') {
        await client.query('UPDATE user_sessions SET revoked = TRUE WHERE user_id = $1 AND revoked = FALSE', [userId]);
      }

      if (adminId) {
        const logId = `log_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
        await client.query(
          `INSERT INTO admin_audit_logs (id, admin_id, action, target_type, target_id, details, created_at)
           VALUES ($1, $2, 'USER_STATUS_CHANGE', 'user', $3, $4, NOW())`,
          [logId, adminId, userId, JSON.stringify({ previousStatus: prevStatus, newStatus: status, reason: reason || 'Admin action' })]
        );
      }

      await client.query('COMMIT');
      return true;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async updateUserRole(userId: string, role: 'user' | 'admin' | 'superadmin', adminId?: string, reason?: string): Promise<boolean> {
    const client = await this.connect();
    try {
      await client.query('BEGIN');
      const prev = await client.query('SELECT role FROM users WHERE id = $1', [userId]);
      if (prev.rows.length === 0) {
        await client.query('ROLLBACK');
        return false;
      }
      const prevRole = prev.rows[0].role;

      await client.query('UPDATE users SET role = $1, updated_at = NOW() WHERE id = $2', [role, userId]);

      if (adminId) {
        const logId = `log_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
        await client.query(
          `INSERT INTO admin_audit_logs (id, admin_id, action, target_type, target_id, details, created_at)
           VALUES ($1, $2, 'USER_ROLE_CHANGE', 'user', $3, $4, NOW())`,
          [logId, adminId, userId, JSON.stringify({ previousRole: prevRole, newRole: role, reason: reason || 'Admin action' })]
        );
      }

      await client.query('COMMIT');
      return true;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  // Auth Operations
  async login(email: string, password: string, options?: { userAgent?: string; ipAddress?: string; rememberMe?: boolean }) {
    const cleanEmail = (email || '').trim().toLowerCase();
    const res = await this.query('SELECT * FROM users WHERE LOWER(email) = $1', [cleanEmail]);
    if (res.rows.length === 0) throw new Error('User not found');
    const user = res.rows[0];

    // Check account status
    if (user.status === 'suspended') {
      throw new Error('Conta suspensa. Entre em contato com o suporte.');
    }
    if (user.status === 'banned') {
      throw new Error('Conta banida.');
    }

    const isValid = await this.verifyPasswordAndUpgrade(password, user.password_hash, user.id);
    if (!isValid) throw new Error('Invalid password');

    // Record last login
    await this.query('UPDATE users SET last_login_at = NOW() WHERE id = $1', [user.id]);

    // Issue cryptographic session token
    const session = await this.createSession(user.id, options);

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: (user.role || 'user') as 'user' | 'admin' | 'superadmin',
      status: (user.status || 'active') as 'active' | 'suspended' | 'banned',
      avatarUrl: user.avatar_url || null,
      bio: user.bio || null,
      token: session.token,
      expiresAt: session.expiresAt.toISOString(),
    };
  }

  async register(email: string, password: string, name: string, options?: { userAgent?: string; ipAddress?: string }) {
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanName = (name || 'User').trim();
    const id = `usr-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    
    // Modern secure Bcrypt hash with salt rounds = 10
    const hash = await bcrypt.hash(password, 10);

    try {
      await this.query(
        `INSERT INTO users (id, email, password_hash, name, role, status, created_at, updated_at)
         VALUES ($1, $2, $3, $4, 'user', 'active', NOW(), NOW())`,
        [id, cleanEmail, hash, cleanName]
      );
      // Initialize default settings for user
      await this.query(
        'INSERT INTO settings (user_id, haptic_feedback, reminders, is_pro, is_manual_pro, theme, locale, country) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
        [id, true, false, false, false, 'cozy-pink', 'pt-BR', 'BR']
      );

      // Issue cryptographic session token
      const session = await this.createSession(id, options);

      return {
        id,
        email: cleanEmail,
        name: cleanName,
        role: 'user' as const,
        status: 'active' as const,
        avatarUrl: null,
        bio: null,
        token: session.token,
        expiresAt: session.expiresAt.toISOString(),
      };
    } catch (err: any) {
      if (err.code === '23505') throw new Error('Email already registered');
      throw err;
    }
  }

  async loginOrRegisterGoogle(email: string, name: string, options?: { userAgent?: string; ipAddress?: string }) {
    const cleanEmail = (email || 'user@gmail.com').trim().toLowerCase();
    const cleanName = (name || 'Usuário Tucky').trim();
    try {
      const res = await this.query('SELECT * FROM users WHERE LOWER(email) = $1', [cleanEmail]);
      if (res.rows.length > 0) {
        const user = res.rows[0];

        if (user.status === 'suspended') {
          throw new Error('Conta suspensa. Entre em contato com o suporte.');
        }
        if (user.status === 'banned') {
          throw new Error('Conta banida.');
        }

        await this.query('UPDATE users SET last_login_at = NOW() WHERE id = $1', [user.id]);
        const session = await this.createSession(user.id, options);

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: (user.role || 'user') as 'user' | 'admin' | 'superadmin',
          status: (user.status || 'active') as 'active' | 'suspended' | 'banned',
          token: session.token,
          expiresAt: session.expiresAt.toISOString(),
        };
      }
      const id = `usr-g-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
      await this.query(
        `INSERT INTO users (id, email, password_hash, name, role, status, created_at, updated_at)
         VALUES ($1, $2, $3, $4, 'user', 'active', NOW(), NOW())`,
        [id, cleanEmail, 'google_verified_account', cleanName]
      );
      await this.query(
        'INSERT INTO settings (user_id, haptic_feedback, reminders, is_pro, theme, locale, country) VALUES ($1, $2, $3, $4, $5, $6, $7)',
        [id, true, false, false, 'cozy-pink', 'pt-BR', 'BR']
      );

      const session = await this.createSession(id, options);

      return {
        id,
        email: cleanEmail,
        name: cleanName,
        role: 'user' as const,
        status: 'active' as const,
        token: session.token,
        expiresAt: session.expiresAt.toISOString(),
      };
    } catch (err: any) {
      console.warn('[DB] Google login error:', err.message);
      throw err;
    }
  }

  // State
  async getState(userId: string, linkLimit: number = 50) {
    if (!userId) throw new Error('userId is required');

    const collectionsQuery = `
      SELECT c.*, COUNT(l.id)::int AS link_count
      FROM collections c
      LEFT JOIN links l ON l.collection_id = c.id AND l.deleted_at IS NULL
      WHERE c.user_id = $1
      GROUP BY c.id
      ORDER BY c.created_at DESC
    `;

    const isUnbounded = !Number.isFinite(linkLimit) || linkLimit <= 0;

    const [cols, tagsRes, sets, linksResult] = await Promise.all([
      this.query(collectionsQuery, [userId]),
      this.query('SELECT tag FROM tags WHERE user_id = $1 ORDER BY tag ASC', [userId]),
      this.query('SELECT * FROM settings WHERE user_id = $1', [userId]),
      isUnbounded
        ? this.query(
            'SELECT * FROM links WHERE user_id = $1 AND deleted_at IS NULL ORDER BY is_pinned DESC, created_at DESC, id DESC',
            [userId]
          ).then(res => ({
            links: res.rows.map(mapLinkRow),
            nextCursor: null,
            hasMore: false,
            total: res.rows.length,
            limit: res.rows.length,
          }))
        : this.getPaginatedLinks(userId, { limit: linkLimit })
    ]);

    return {
      collections: cols.rows.map(mapCollectionRow),
      links: linksResult.links,
      tags: tagsRes.rows.map((r: any) => r.tag),
      settings: sets.rows[0] ? {
        hapticFeedback: sets.rows[0].haptic_feedback !== null && sets.rows[0].haptic_feedback !== undefined
          ? Boolean(sets.rows[0].haptic_feedback)
          : true,
        reminders: Boolean(sets.rows[0].reminders),
        isPro: Boolean(sets.rows[0].is_pro),
        theme: sets.rows[0].theme === 'cozy-pink' || sets.rows[0].theme === 'light' ? sets.rows[0].theme : 'cozy',
        locale: sets.rows[0].locale || 'pt-BR',
        userId: sets.rows[0].user_id,
        country: sets.rows[0].country || 'BR',
      } : {
        hapticFeedback: true, reminders: false, isPro: false, theme: 'cozy-pink', locale: 'pt-BR', country: 'BR'
      },
      pagination: {
        nextCursor: linksResult.nextCursor,
        hasMore: linksResult.hasMore,
        total: linksResult.total,
        limit: linksResult.limit,
      }
    };
  }

  // Helper to sync and cleanup orphan tags
  async syncUserTags(userId: string) {
    try {
      // Delete tags that are no longer used by any link of this user
      await this.query(
        `DELETE FROM tags 
         WHERE user_id = $1 
           AND tag NOT IN (
             SELECT DISTINCT unnest(tags) 
             FROM links 
             WHERE user_id = $1
           )`,
        [userId]
      );
    } catch (e) {
      // Non-blocking catch
    }
  }

  async getCollections(userId: string) {
    const res = await this.query('SELECT * FROM collections WHERE user_id = $1 ORDER BY created_at DESC', [userId]);
    return res.rows.map(mapCollectionRow);
  }

  async addCollection(userId: string, data: any) {
    await this.ensureUser(userId);

    // Rule: Sub-collections (parentId provided)
    if (data.parentId) {
      // 1. Verify parent collection exists and belongs to this user
      const parentRes = await this.query(
        'SELECT id, parent_id FROM collections WHERE id = $1 AND user_id = $2',
        [data.parentId, userId]
      );
      if (parentRes.rows.length === 0) {
        throw new Error('Coleção pai não encontrada ou não pertence a este usuário.');
      }

      const parentRow = parentRes.rows[0];

      // 2. Prevent infinite hierarchy: subcollections cannot have child subcollections
      if (parentRow.parent_id) {
        throw new Error('Não é permitido criar subcoleções dentro de outra subcoleção.');
      }

      // 3. Plan limit validation: Free max 3 subcollections, Pro max 24 subcollections
      const settingsRes = await this.query('SELECT is_pro FROM settings WHERE user_id = $1', [userId]);
      const isPro = settingsRes.rows.length > 0 ? Boolean(settingsRes.rows[0].is_pro) : false;
      const maxSubcollections = isPro ? 24 : 3;

      const countRes = await this.query(
        'SELECT COUNT(*) FROM collections WHERE user_id = $1 AND parent_id = $2',
        [userId, data.parentId]
      );
      const currentCount = parseInt(countRes.rows[0].count, 10);

      // Never exceed plan limit and absolute ceiling of 24
      if (currentCount >= maxSubcollections || currentCount >= 24) {
        if (!isPro) {
          throw new Error('O plano Free permite até 3 subcoleções por coleção. Faça upgrade para o Tucky Pro para ter até 24!');
        }
        throw new Error('Limite máximo de 24 subcoleções por coleção atingido.');
      }
    } else {
      // Rule: Free plan root collections limit (3 root collections)
      const settingsRes = await this.query('SELECT is_pro FROM settings WHERE user_id = $1', [userId]);
      const isPro = settingsRes.rows.length > 0 ? Boolean(settingsRes.rows[0].is_pro) : false;
      if (!isPro) {
        const rootCountRes = await this.query(
          'SELECT COUNT(*) FROM collections WHERE user_id = $1 AND parent_id IS NULL',
          [userId]
        );
        const rootCount = parseInt(rootCountRes.rows[0].count, 10);
        if (rootCount >= 3) {
          throw new Error('O plano Free permite até 3 coleções. Faça upgrade para o Tucky Pro para ter coleções ilimitadas!');
        }
      }
    }

    const id = data.id || `col-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const paperSticker = typeof data.paperSticker === 'string' && data.paperSticker.trim() ? data.paperSticker.trim().slice(0, 64) : null;
    const isPublic = Boolean(data.isPublic);
    await this.query(
      `INSERT INTO collections (id, user_id, name, color, icon, paper_sticker, parent_id, is_public)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [id, userId, data.name.trim(), data.color || '#F26398', data.icon || 'folder', paperSticker, data.parentId || null, isPublic]
    );
    return { id, ...data, isPublic, paperSticker: paperSticker || undefined, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  }

  async updateCollection(userId: string, id: string, updates: any) {
    await this.ensureUser(userId);
    const setClause: string[] = [];
    const values: any[] = [id, userId];
    let idx = 3;
    
    if (updates.name !== undefined) { setClause.push(`name = $${idx++}`); values.push(updates.name); }
    if (updates.color !== undefined) { setClause.push(`color = $${idx++}`); values.push(updates.color); }
    if (updates.icon !== undefined) { setClause.push(`icon = $${idx++}`); values.push(updates.icon); }
    if (updates.paperSticker !== undefined) {
      setClause.push(`paper_sticker = $${idx++}`);
      values.push(updates.paperSticker ? String(updates.paperSticker).trim().slice(0, 64) : null);
    }
    if (updates.parentId !== undefined) { setClause.push(`parent_id = $${idx++}`); values.push(updates.parentId); }
    if (updates.isPublic !== undefined) { setClause.push(`is_public = $${idx++}`); values.push(Boolean(updates.isPublic)); }
    
    setClause.push(`updated_at = NOW()`);
    
    if (setClause.length === 1) return null;
    
    await this.query(`UPDATE collections SET ${setClause.join(', ')} WHERE id = $1 AND user_id = $2`, values);
    const res = await this.query('SELECT * FROM collections WHERE id = $1 AND user_id = $2', [id, userId]);
    if (res.rows.length === 0) return null;
    return mapCollectionRow(res.rows[0]);
  }

  async deleteCollection(userId: string, id: string) {
    // 1. Get all child subcollections
    const subRes = await this.query('SELECT id FROM collections WHERE parent_id = $1 AND user_id = $2', [id, userId]);
    const allColIds = [id, ...subRes.rows.map((r: any) => r.id)];

    // 2. Cascade delete all links in this collection and its subcollections
    await this.query('DELETE FROM links WHERE collection_id = ANY($1::text[]) AND user_id = $2', [allColIds, userId]);

    // 3. Delete child subcollections
    await this.query('DELETE FROM collections WHERE parent_id = $1 AND user_id = $2', [id, userId]);

    // 4. Delete the parent collection
    const res = await this.query('DELETE FROM collections WHERE id = $1 AND user_id = $2', [id, userId]);
    return res.rowCount ? res.rowCount > 0 : false;
  }

  async getPaginatedLinks(userId: string, options: LinkPaginationOptions = {}): Promise<PaginatedLinksResult> {
    const rawLimit = Number(options.limit);
    const safeLimit = Math.max(1, Math.min(Number.isFinite(rawLimit) && rawLimit > 0 ? Math.floor(rawLimit) : 50, 100));
    const collectionId = options.collectionId;
    const cursor = decodeCursor(options.cursor);

    const whereClauses: string[] = ['user_id = $1', 'deleted_at IS NULL'];
    const params: any[] = [userId];
    let paramIdx = 2;

    if (collectionId) {
      whereClauses.push(`collection_id = $${paramIdx++}`);
      params.push(collectionId);
    }

    // 1. Total count query for current filter & user
    const countQuery = `SELECT COUNT(*)::int AS count FROM links WHERE ${whereClauses.join(' AND ')}`;
    const countRes = await this.query(countQuery, params);
    const total = countRes.rows[0]?.count || 0;

    // 2. Paginated data query
    let dataQuery = `SELECT * FROM links WHERE ${whereClauses.join(' AND ')}`;
    const dataParams = [...params];

    if (cursor) {
      const cursorPinned = cursor.p === 1;
      const cursorDate = new Date(cursor.t);
      const cursorId = cursor.id;

      dataQuery += ` AND (
        (is_pinned < $${paramIdx++})
        OR (is_pinned = $${paramIdx++} AND created_at < $${paramIdx++})
        OR (is_pinned = $${paramIdx++} AND created_at = $${paramIdx++} AND id < $${paramIdx++})
      )`;
      dataParams.push(cursorPinned, cursorPinned, cursorDate, cursorPinned, cursorDate, cursorId);
    }

    dataQuery += ` ORDER BY is_pinned DESC, created_at DESC, id DESC`;

    // Handle offset / page fallback if cursor is not provided
    if (!cursor && (options.page !== undefined || options.offset !== undefined)) {
      let offset = 0;
      if (options.offset !== undefined && Number.isFinite(Number(options.offset))) {
        offset = Math.max(0, Math.floor(Number(options.offset)));
      } else if (options.page !== undefined && Number.isFinite(Number(options.page))) {
        const pageNum = Math.max(1, Math.floor(Number(options.page)));
        offset = (pageNum - 1) * safeLimit;
      }
      dataQuery += ` LIMIT $${paramIdx++} OFFSET $${paramIdx++}`;
      dataParams.push(safeLimit + 1, offset);
    } else {
      // Keyset cursor or initial page
      dataQuery += ` LIMIT $${paramIdx++}`;
      dataParams.push(safeLimit + 1);
    }

    const res = await this.query(dataQuery, dataParams);
    const hasMore = res.rows.length > safeLimit;
    const rows = hasMore ? res.rows.slice(0, safeLimit) : res.rows;
    const mapped = rows.map(mapLinkRow);

    const nextCursor = (hasMore && mapped.length > 0)
      ? encodeCursor(mapped[mapped.length - 1])
      : null;

    return {
      links: mapped,
      items: mapped,
      nextCursor,
      hasMore,
      total,
      limit: safeLimit,
      page: options.page,
    };
  }

  async getLinks(userId: string, collectionId?: string, limit = 50) {
    const paginated = await this.getPaginatedLinks(userId, { collectionId, limit });
    return paginated.links;
  }

  async checkSubcollectionLimit(userId: string, collectionId: string | null, additionalCount = 1, excludeLinkId?: string) {
    if (!collectionId) return;
    const colRes = await this.query('SELECT parent_id FROM collections WHERE id = $1 AND user_id = $2', [collectionId, userId]);
    if (colRes.rows.length === 0 || !colRes.rows[0].parent_id) {
      return; // Not a subcollection
    }
    let countQuery = 'SELECT COUNT(*)::int AS count FROM links WHERE collection_id = $1 AND user_id = $2 AND deleted_at IS NULL';
    const params: any[] = [collectionId, userId];
    if (excludeLinkId) {
      countQuery += ' AND id != $3';
      params.push(excludeLinkId);
    }
    const countRes = await this.query(countQuery, params);
    const currentCount = countRes.rows[0]?.count || 0;
    if (currentCount + additionalCount > 10) {
      throw new Error('SUBCOLLECTION_LIMIT_REACHED');
    }
  }

  async addLink(userId: string, data: any) {
    await this.ensureUser(userId);
    const targetCollectionId = data.collectionId || null;
    await this.checkSubcollectionLimit(userId, targetCollectionId, 1);

    const id = data.id || `link-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const rawTags = (data.tags || []).map((t: string) => t.trim().toLowerCase().replace(/^#/, '')).filter(Boolean);
    const cleanTags = Array.from(new Set(rawTags));

    const allowedIntentions = new Set(['fazer', 'comprar', 'estudar', 'rever', 'guardar']);
    const allowedWhens = new Set(['hoje', 'fim_de_semana', 'data', 'sem_pressa']);
    const allowedStatuses = new Set(['pendente', 'fiz']);

    const intention = allowedIntentions.has(data.intention) ? data.intention : 'guardar';
    const whenBucket = allowedWhens.has(data.when) ? data.when : 'sem_pressa';
    const scheduledDate = whenBucket === 'data' && typeof data.scheduledDate === 'string' && data.scheduledDate.trim()
      ? data.scheduledDate.trim().slice(0, 32)
      : null;
    const intentionNote = typeof data.intentionNote === 'string' ? data.intentionNote.trim().slice(0, 280) : '';
    const normalizedStatusInput = data.status === 'amei' ? 'fiz' : data.status;
    const status = allowedStatuses.has(normalizedStatusInput) ? normalizedStatusInput : 'pendente';
    const completedAt = status === 'fiz'
      ? (data.completedAt ? new Date(data.completedAt) : new Date())
      : null;
    const isImageItem = Boolean(data.isImageItem) || (typeof data.url === 'string' && data.url.startsWith('tucky://imagem/'));
    const paperSticker = typeof data.paperSticker === 'string' && data.paperSticker.trim()
      ? data.paperSticker.trim().slice(0, 64)
      : null;

    const inserted = await this.query(
      `INSERT INTO links (
         id, user_id, url, title, description, image_url, favicon, domain, collection_id,
         tags, is_pinned, is_new, is_video, video_url, paper_sticker, is_saving, notes,
         intention, when_bucket, scheduled_date, intention_note, status, completed_at, is_image_item
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24)
       RETURNING *`,
      [
        id, userId, data.url, data.title, data.description || '', data.imageUrl || null, data.favicon || null,
        data.domain || 'link', targetCollectionId, cleanTags, Boolean(data.isPinned),
        data.isNew !== undefined ? Boolean(data.isNew) : true, Boolean(data.isVideo), data.videoUrl || null, paperSticker, Boolean(data.isSaving), data.notes || '',
        intention, whenBucket, scheduledDate, intentionNote, status, completedAt, isImageItem
      ]
    );

    if (cleanTags.length > 0) {
      for (const clean of cleanTags) {
        await this.query('INSERT INTO tags (user_id, tag) VALUES ($1, $2) ON CONFLICT (user_id, tag) DO NOTHING', [userId, clean]);
      }
    }

    return mapLinkRow(inserted.rows[0]);
  }

  async updateLink(userId: string, id: string, updates: any) {
    await this.ensureUser(userId);
    const targetCol = updates.collectionId !== undefined ? updates.collectionId : updates.collection_id;
    if (targetCol !== undefined) {
      const curRes = await this.query('SELECT collection_id FROM links WHERE id = $1 AND user_id = $2', [id, userId]);
      const oldCol = curRes.rows[0]?.collection_id;
      if (oldCol !== targetCol) {
        await this.checkSubcollectionLimit(userId, targetCol, 1, id);
      }
    }

    const sanitizedUpdates: Record<string, any> = { ...updates };
    if (sanitizedUpdates.tags) {
      const rawTags = (sanitizedUpdates.tags || []).map((t: string) => t.trim().toLowerCase().replace(/^#/, '')).filter(Boolean);
      sanitizedUpdates.tags = Array.from(new Set(rawTags));
    }

    const allowedIntentions = new Set(['fazer', 'comprar', 'estudar', 'rever', 'guardar']);
    const allowedWhens = new Set(['hoje', 'fim_de_semana', 'data', 'sem_pressa']);
    const allowedStatuses = new Set(['pendente', 'fiz']);

    if (sanitizedUpdates.intention !== undefined && !allowedIntentions.has(sanitizedUpdates.intention)) {
      sanitizedUpdates.intention = 'guardar';
    }
    if (sanitizedUpdates.when !== undefined) {
      sanitizedUpdates.when_bucket = allowedWhens.has(sanitizedUpdates.when) ? sanitizedUpdates.when : 'sem_pressa';
      delete sanitizedUpdates.when;
      if (sanitizedUpdates.when_bucket !== 'data' && sanitizedUpdates.scheduledDate === undefined && sanitizedUpdates.scheduled_date === undefined) {
        sanitizedUpdates.scheduled_date = null;
      }
    }
    if (sanitizedUpdates.scheduledDate !== undefined) {
      sanitizedUpdates.scheduled_date = sanitizedUpdates.scheduledDate ? String(sanitizedUpdates.scheduledDate).trim().slice(0, 32) : null;
      delete sanitizedUpdates.scheduledDate;
    }
    if (sanitizedUpdates.intentionNote !== undefined) {
      sanitizedUpdates.intention_note = typeof sanitizedUpdates.intentionNote === 'string'
        ? sanitizedUpdates.intentionNote.trim().slice(0, 280)
        : '';
      delete sanitizedUpdates.intentionNote;
    }
    if (sanitizedUpdates.status !== undefined) {
      const normalizedStatus = sanitizedUpdates.status === 'amei' ? 'fiz' : sanitizedUpdates.status;
      const nextStatus = allowedStatuses.has(normalizedStatus) ? normalizedStatus : 'pendente';
      sanitizedUpdates.status = nextStatus;
      if (nextStatus === 'fiz') {
        if (sanitizedUpdates.completedAt === undefined && sanitizedUpdates.completed_at === undefined) {
          sanitizedUpdates.completed_at = new Date();
        }
      } else {
        sanitizedUpdates.completed_at = null;
      }
    }
    if (sanitizedUpdates.completedAt !== undefined) {
      sanitizedUpdates.completed_at = sanitizedUpdates.completedAt ? new Date(sanitizedUpdates.completedAt) : null;
      delete sanitizedUpdates.completedAt;
    }
    if (sanitizedUpdates.paperSticker !== undefined) {
      sanitizedUpdates.paper_sticker = sanitizedUpdates.paperSticker
        ? String(sanitizedUpdates.paperSticker).trim().slice(0, 64)
        : null;
      delete sanitizedUpdates.paperSticker;
    }

    const setClause: string[] = [];
    const values: any[] = [id, userId];
    let idx = 3;

    const fields = [
      'url', 'title', 'description', 'image_url', 'favicon', 'domain', 'collection_id', 'tags',
      'is_pinned', 'is_new', 'is_video', 'video_url', 'paper_sticker', 'is_saving', 'notes',
      'intention', 'when_bucket', 'scheduled_date', 'intention_note', 'status', 'completed_at', 'is_image_item'
    ];
    
    const mapping: any = {
      imageUrl: 'image_url',
      collectionId: 'collection_id',
      isPinned: 'is_pinned',
      isNew: 'is_new',
      isVideo: 'is_video',
      videoUrl: 'video_url',
      paperSticker: 'paper_sticker',
      isSaving: 'is_saving',
      isImageItem: 'is_image_item',
    };

    for (const key of Object.keys(sanitizedUpdates)) {
      const col = mapping[key] || key;
      if (fields.includes(col)) {
        setClause.push(`${col} = $${idx++}`);
        values.push(sanitizedUpdates[key]);
      }
    }

    setClause.push(`updated_at = NOW()`);
    if (setClause.length === 1) return null;

    await this.query(`UPDATE links SET ${setClause.join(', ')} WHERE id = $1 AND user_id = $2`, values);
    
    // Add new tags to master list
    if (sanitizedUpdates.tags && sanitizedUpdates.tags.length > 0) {
      for (const tag of sanitizedUpdates.tags) {
        const clean = tag.trim().toLowerCase().replace(/^#/, '');
        if (clean) {
          await this.query('INSERT INTO tags (user_id, tag) VALUES ($1, $2) ON CONFLICT (user_id, tag) DO NOTHING', [userId, clean]);
        }
      }
    }

    // Clean up any orphan tags that are no longer used by any link of this user
    await this.syncUserTags(userId);
    
    const res = await this.query('SELECT * FROM links WHERE id = $1 AND user_id = $2', [id, userId]);
    if (res.rows.length === 0) return null;
    return mapLinkRow(res.rows[0]);
  }

  async deleteLink(userId: string, id: string) {
    const res = await this.query('DELETE FROM links WHERE id = $1 AND user_id = $2', [id, userId]);
    await this.syncUserTags(userId);
    return res.rowCount ? res.rowCount > 0 : false;
  }

  async bulkDeleteLinks(userId: string, ids: string[]) {
    const res = await this.query('DELETE FROM links WHERE user_id = $1 AND id = ANY($2)', [userId, ids]);
    await this.syncUserTags(userId);
    return res.rowCount || 0;
  }

  async bulkMoveLinks(userId: string, ids: string[], targetCollectionId: string) {
    await this.checkSubcollectionLimit(userId, targetCollectionId, ids.length);
    const res = await this.query('UPDATE links SET collection_id = $3, updated_at = NOW() WHERE user_id = $1 AND id = ANY($2)', [userId, ids, targetCollectionId]);
    return res.rowCount || 0;
  }

  
  async searchLibrary(userId: string, query: string, tag?: string, filter?: string) {
    await this.ensureUser(userId);
    let linkQuery = 'SELECT * FROM links WHERE user_id = $1 AND deleted_at IS NULL';
    let params: any[] = [userId];
    let idx = 2;

    if (tag) {
      const cleanTag = tag.trim().toLowerCase().replace(/^#/, '');
      linkQuery += ` AND EXISTS (
        SELECT 1 FROM unnest(tags) AS t 
        WHERE LOWER(TRIM(LEADING '#' FROM t)) = $${idx}
      )`;
      params.push(cleanTag);
      idx++;
    }

    if (filter === 'pinned') {
      linkQuery += ` AND is_pinned = TRUE`;
    }

    if (query) {
      const q = `%${query.toLowerCase()}%`;
      linkQuery += ` AND (
        LOWER(title) LIKE $${idx} OR 
        LOWER(url) LIKE $${idx} OR 
        LOWER(domain) LIKE $${idx} OR 
        LOWER(description) LIKE $${idx} OR 
        LOWER(notes) LIKE $${idx} OR 
        LOWER(COALESCE(intention_note, '')) LIKE $${idx} OR
        LOWER(COALESCE(intention, '')) LIKE $${idx} OR
        LOWER(
          CASE intention
            WHEN 'fazer' THEN 'quero fazer'
            WHEN 'comprar' THEN 'quero comprar'
            WHEN 'estudar' THEN 'quero estudar'
            WHEN 'rever' THEN 'quero rever'
            ELSE 'só guardar so guardar'
          END
        ) LIKE $${idx} OR
        LOWER(
          CASE when_bucket
            WHEN 'hoje' THEN 'hoje'
            WHEN 'fim_de_semana' THEN 'fim de semana'
            WHEN 'data' THEN COALESCE(scheduled_date, 'escolher data')
            ELSE 'sem pressa'
          END
        ) LIKE $${idx} OR
        EXISTS (SELECT 1 FROM unnest(tags) AS t WHERE LOWER(TRIM(LEADING '#' FROM t)) LIKE $${idx})
      )`;
      params.push(q);
      idx++;
    }

    linkQuery += ' ORDER BY is_pinned DESC, created_at DESC';

    const linksRes = await this.query(linkQuery, params);

    let colQuery = 'SELECT * FROM collections WHERE user_id = $1';
    let colParams: any[] = [userId];
    let colIdx = 2;

    if (query) {
       const q = `%${query.toLowerCase()}%`;
       colQuery += ` AND LOWER(name) LIKE $${colIdx}`;
       colParams.push(q);
    }
    
    colQuery += ' ORDER BY created_at DESC';
    const colsRes = await this.query(colQuery, colParams);

    return {
      links: linksRes.rows.map(mapLinkRow),
      collections: colsRes.rows.map(mapCollectionRow)
    };
  }

  async getTags(userId: string) {
    const res = await this.query('SELECT tag FROM tags WHERE user_id = $1 ORDER BY tag ASC', [userId]);
    return res.rows.map(r => r.tag);
  }

  async addTag(userId: string, tag: string) {
    const clean = tag.trim().toLowerCase().replace(/^#/, '');
    if (clean) {
      await this.query('INSERT INTO tags (user_id, tag) VALUES ($1, $2) ON CONFLICT (user_id, tag) DO NOTHING', [userId, clean]);
    }
    return this.getTags(userId);
  }

  async resetAll(userId: string) {
    await this.query('DELETE FROM links WHERE user_id = $1', [userId]);
    await this.query('DELETE FROM collections WHERE user_id = $1', [userId]);
    await this.query('DELETE FROM tags WHERE user_id = $1', [userId]);
  }

  async updateSettings(userId: string, settings: any) {
    const setClause: string[] = [];
    const values: any[] = [userId];
    let idx = 2;
    
    // isPro is governed by subscriptions / billing entitlement, cannot be modified via client update
    const mapping: any = {
      hapticFeedback: 'haptic_feedback', reminders: 'reminders', theme: 'theme', locale: 'locale', country: 'country'
    };

    const allowedThemes = ['cozy', 'light', 'cozy-pink'];

    for (const key of Object.keys(settings)) {
      const col = mapping[key];
      if (col) {
        let val = settings[key];
        if (col === 'theme') {
          if (!allowedThemes.includes(val)) {
            val = 'cozy';
          }
        }
        setClause.push(`${col} = $${idx++}`);
        values.push(val);
      }
    }

    if (setClause.length > 0) {
      await this.query(`UPDATE settings SET ${setClause.join(', ')} WHERE user_id = $1`, values);
    }

    const res = await this.query('SELECT * FROM settings WHERE user_id = $1', [userId]);
    if (res.rows.length === 0) return settings;
    const r = res.rows[0];
    return {
      hapticFeedback: r.haptic_feedback !== null && r.haptic_feedback !== undefined ? Boolean(r.haptic_feedback) : true,
      reminders: Boolean(r.reminders),
      isPro: Boolean(r.is_pro),
      theme: r.theme || 'cozy',
      locale: r.locale || 'pt-BR',
      userId: r.user_id,
      country: r.country || 'BR',
    };
  }

  async getUserProfile(userId: string) {
    const [res, statsRes, friendsRes] = await Promise.all([
      this.query(
        `SELECT u.id, u.email, u.name, u.username, u.role, u.status, u.avatar_url, u.banner_url,
                u.bio, u.is_private, u.social_links, u.daily_mood, u.profile_music, u.created_at,
                s.is_pro, s.is_manual_pro, s.theme, s.locale, s.country, s.haptic_feedback, s.reminders
         FROM users u
         LEFT JOIN settings s ON u.id = s.user_id
         WHERE u.id = $1`,
        [userId]
      ),
      this.query(
        `SELECT
           COUNT(*) FILTER (WHERE status IN ('fiz', 'amei'))::int AS completed_fiz_count,
           COUNT(*) FILTER (WHERE COALESCE(status, 'pendente') = 'pendente' AND (when_bucket IN ('hoje', 'fim_de_semana', 'data') OR intention != 'guardar'))::int AS pending_plans_count
         FROM links
         WHERE user_id = $1 AND deleted_at IS NULL`,
        [userId]
      ),
      this.query(
        `SELECT COUNT(*)::int AS cnt
         FROM friendships f
         WHERE f.status = 'accepted'
           AND (f.requester_id = $1 OR f.addressee_id = $1)
           AND NOT EXISTS (
             SELECT 1 FROM user_blocks b
             WHERE (b.blocker_id = $1 AND b.blocked_id = CASE WHEN f.requester_id = $1 THEN f.addressee_id ELSE f.requester_id END)
                OR (b.blocker_id = CASE WHEN f.requester_id = $1 THEN f.addressee_id ELSE f.requester_id END AND b.blocked_id = $1)
           )`,
        [userId]
      ),
    ]);
    if (res.rows.length === 0) return null;
    const r = res.rows[0];
    const st = statsRes.rows[0] || {};
    let parsedSocialLinks: any[] = [];
    if (Array.isArray(r.social_links)) {
      parsedSocialLinks = r.social_links;
    } else if (typeof r.social_links === 'string') {
      try {
        const parsed = JSON.parse(r.social_links);
        if (Array.isArray(parsed)) parsedSocialLinks = parsed;
      } catch {}
    }

    const dailyMood =
      r.daily_mood && typeof r.daily_mood === 'object' && typeof r.daily_mood.mood === 'string'
        ? {
            mood: r.daily_mood.mood,
            thought: typeof r.daily_mood.thought === 'string' ? r.daily_mood.thought : '',
            updatedAt: r.daily_mood.updatedAt || new Date().toISOString(),
          }
        : null;

    const profileMusic =
      r.profile_music && typeof r.profile_music === 'object' && typeof r.profile_music.title === 'string'
        ? {
            sourceType: ['preset', 'url', 'upload', 'spotify'].includes(r.profile_music.sourceType)
              ? r.profile_music.sourceType
              : 'preset',
            presetId: r.profile_music.presetId || null,
            title: r.profile_music.title,
            artist: typeof r.profile_music.artist === 'string' ? r.profile_music.artist : '',
            audioUrl: typeof r.profile_music.audioUrl === 'string' ? r.profile_music.audioUrl : null,
            coverUrl: typeof r.profile_music.coverUrl === 'string' ? r.profile_music.coverUrl : null,
            startSec: Math.max(0, Number(r.profile_music.startSec || 0)),
            durationSec: Number(r.profile_music.durationSec || 0) || undefined,
            accentColor:
              typeof r.profile_music.accentColor === 'string' ? r.profile_music.accentColor : undefined,
            spotifyTrackId:
              typeof r.profile_music.spotifyTrackId === 'string' ? r.profile_music.spotifyTrackId : null,
            spotifyUri: typeof r.profile_music.spotifyUri === 'string' ? r.profile_music.spotifyUri : null,
            spotifyExternalUrl:
              typeof r.profile_music.spotifyExternalUrl === 'string' ? r.profile_music.spotifyExternalUrl : null,
            previewUrl: typeof r.profile_music.previewUrl === 'string' ? r.profile_music.previewUrl : null,
          }
        : null;

    return {
      id: r.id,
      email: r.email,
      name: r.name,
      username: r.username || null,
      role: r.role,
      status: r.status,
      avatarUrl: r.avatar_url || null,
      bannerUrl: r.banner_url || null,
      bio: r.bio || null,
      isPrivate: Boolean(r.is_private),
      socialLinks: parsedSocialLinks,
      dailyMood,
      profileMusic,
      friendsCount: Number(friendsRes.rows[0]?.cnt || 0),
      createdAt: new Date(r.created_at).toISOString(),
      isPro: Boolean(r.is_pro),
      isManualPro: Boolean(r.is_manual_pro),
      completedFizCount: Number(st.completed_fiz_count || 0),
      pendingPlansCount: Number(st.pending_plans_count || 0),
      settings: {
        hapticFeedback: r.haptic_feedback !== null && r.haptic_feedback !== undefined ? Boolean(r.haptic_feedback) : true,
        reminders: Boolean(r.reminders),
        isPro: Boolean(r.is_pro),
        theme: r.theme || 'cozy',
        locale: r.locale || 'pt-BR',
        country: r.country || 'BR',
      },
    };
  }

  async updateUserProfile(
    userId: string,
    data: {
      name?: string;
      username?: string | null;
      avatarUrl?: string | null;
      bannerUrl?: string | null;
      bio?: string | null;
      isPrivate?: boolean;
      socialLinks?: Array<{ id?: string; platform?: string; url?: string; handle?: string }>;
      dailyMood?: { mood?: string; thought?: string; updatedAt?: string } | null;
      profileMusic?: {
        sourceType?: string;
        presetId?: string | null;
        title?: string;
        artist?: string;
        audioUrl?: string | null;
        coverUrl?: string | null;
        startSec?: number;
        durationSec?: number;
        accentColor?: string;
        spotifyTrackId?: string | null;
        spotifyUri?: string | null;
        spotifyExternalUrl?: string | null;
        previewUrl?: string | null;
      } | null;
    }
  ) {
    const setClauses: string[] = [];
    const values: any[] = [userId];
    let idx = 2;

    if (data.name !== undefined) {
      const cleanName = data.name.trim();
      if (!cleanName) throw new Error('Nome não pode estar vazio.');
      setClauses.push(`name = $${idx++}`);
      values.push(cleanName.slice(0, 100));
    }

    if (data.username !== undefined) {
      const cleanHandle = (data.username || '')
        .trim()
        .replace(/^@+/, '')
        .replace(/[^a-zA-Z0-9._-]/g, '')
        .toLowerCase()
        .slice(0, 32);
      setClauses.push(`username = $${idx++}`);
      values.push(cleanHandle || null);
    }

    if (data.avatarUrl !== undefined) {
      setClauses.push(`avatar_url = $${idx++}`);
      values.push(data.avatarUrl ? data.avatarUrl.trim() : null);
    }

    if (data.bannerUrl !== undefined) {
      setClauses.push(`banner_url = $${idx++}`);
      values.push(data.bannerUrl ? data.bannerUrl.trim() : null);
    }

    if (data.bio !== undefined) {
      setClauses.push(`bio = $${idx++}`);
      values.push(data.bio ? data.bio.trim().slice(0, 500) : null);
    }

    if (data.isPrivate !== undefined) {
      setClauses.push(`is_private = $${idx++}`);
      values.push(Boolean(data.isPrivate));
    }

    if (data.socialLinks !== undefined && Array.isArray(data.socialLinks)) {
      const allowedPlatforms = new Set([
        'instagram',
        'tiktok',
        'youtube',
        'twitter',
        'pinterest',
        'threads',
        'spotify',
        'website',
      ]);
      const cleanLinks = data.socialLinks
        .slice(0, 10)
        .map((item, index) => {
          const platform = allowedPlatforms.has(String(item?.platform || ''))
            ? String(item.platform)
            : 'website';
          let rawUrl = String(item?.url || '').trim();
          if (!rawUrl) return null;
          if (!/^https?:\/\//i.test(rawUrl)) {
            rawUrl = `https://${rawUrl}`;
          }
          return {
            id: String(item?.id || `soc-${Date.now()}-${index}`).slice(0, 64),
            platform,
            url: rawUrl.slice(0, 300),
            handle: item?.handle ? String(item.handle).trim().slice(0, 60) : undefined,
          };
        })
        .filter(Boolean);
      setClauses.push(`social_links = $${idx++}::jsonb`);
      values.push(JSON.stringify(cleanLinks));
    }

    if (data.dailyMood !== undefined) {
      if (data.dailyMood === null) {
        setClauses.push(`daily_mood = NULL`);
      } else if (typeof data.dailyMood === 'object') {
        const allowedMoods = new Set(['Radiante', 'Calma', 'Inspirada', 'Criativa', 'No café', 'Focada']);
        const rawMood = String(data.dailyMood.mood || 'Inspirada');
        const safeMood = allowedMoods.has(rawMood) ? rawMood : 'Inspirada';
        const safeThought = String(data.dailyMood.thought || '')
          .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
          .trim()
          .slice(0, 90);
        const payload = {
          mood: safeMood,
          thought: safeThought,
          updatedAt: new Date().toISOString(),
        };
        setClauses.push(`daily_mood = $${idx++}::jsonb`);
        values.push(JSON.stringify(payload));
      }
    }

    if (data.profileMusic !== undefined) {
      if (data.profileMusic === null) {
        setClauses.push(`profile_music = NULL`);
      } else if (typeof data.profileMusic === 'object') {
        const sourceType = ['preset', 'url', 'upload', 'spotify'].includes(String(data.profileMusic.sourceType || ''))
          ? String(data.profileMusic.sourceType)
          : 'preset';
        const safeUrl = (raw?: string | null, allowDataImage = false) => {
          if (!raw || typeof raw !== 'string') return null;
          const t = raw.trim();
          if (!t) return null;
          if (t.startsWith('/') && !t.startsWith('//')) return t.slice(0, 500);
          if (allowDataImage && /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(t) && t.length <= 1_200_000) {
            return t;
          }
          try {
            const parsed = new URL(t);
            if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return t.slice(0, 1000);
          } catch {}
          return null;
        };
        const rawTrackId =
          typeof data.profileMusic.spotifyTrackId === 'string'
            ? data.profileMusic.spotifyTrackId.trim().replace(/[^a-zA-Z0-9]/g, '').slice(0, 64)
            : '';
        const rawSpotifyUri =
          typeof data.profileMusic.spotifyUri === 'string' &&
          /^spotify:track:[a-zA-Z0-9]{8,40}$/.test(data.profileMusic.spotifyUri.trim())
            ? data.profileMusic.spotifyUri.trim()
            : rawTrackId
            ? `spotify:track:${rawTrackId}`
            : null;
        const safeSpotifyExternalUrl = (() => {
          const checked = safeUrl(data.profileMusic.spotifyExternalUrl, false);
          if (!checked) return rawTrackId ? `https://open.spotify.com/track/${rawTrackId}` : null;
          try {
            const u = new URL(checked);
            return u.hostname === 'open.spotify.com' ? checked : null;
          } catch {
            return null;
          }
        })();
        const safePreviewUrl = safeUrl(data.profileMusic.previewUrl, false);
        const safeMusic = {
          sourceType,
          presetId: data.profileMusic.presetId ? String(data.profileMusic.presetId).slice(0, 48) : null,
          title: String(data.profileMusic.title || 'Faixa Tucky').trim().slice(0, 80) || 'Faixa Tucky',
          artist: String(data.profileMusic.artist || 'Perfil').trim().slice(0, 60) || 'Perfil',
          audioUrl:
            sourceType === 'preset'
              ? null
              : sourceType === 'spotify'
              ? safePreviewUrl
              : safeUrl(data.profileMusic.audioUrl, false),
          coverUrl: safeUrl(data.profileMusic.coverUrl, true),
          startSec: Math.max(0, Math.min(3600, Math.round(Number(data.profileMusic.startSec || 0) * 10) / 10)),
          durationSec: Number.isFinite(Number(data.profileMusic.durationSec))
            ? Math.max(0, Math.min(3600, Math.round(Number(data.profileMusic.durationSec) * 10) / 10))
            : undefined,
          accentColor:
            typeof data.profileMusic.accentColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(data.profileMusic.accentColor)
              ? data.profileMusic.accentColor
              : sourceType === 'spotify'
              ? '#1ED760'
              : '#F26398',
          spotifyTrackId: sourceType === 'spotify' && rawTrackId ? rawTrackId : null,
          spotifyUri: sourceType === 'spotify' ? rawSpotifyUri : null,
          spotifyExternalUrl: sourceType === 'spotify' ? safeSpotifyExternalUrl : null,
          previewUrl: sourceType === 'spotify' ? safePreviewUrl : null,
        };
        setClauses.push(`profile_music = $${idx++}::jsonb`);
        values.push(JSON.stringify(safeMusic));
      }
    }

    if (setClauses.length > 0) {
      setClauses.push(`updated_at = NOW()`);
      await this.query(`UPDATE users SET ${setClauses.join(', ')} WHERE id = $1`, values);
    }

    return this.getUserProfile(userId);
  }

  async createFeedback(userId: string, messageText: string) {
    const client = await this.connect();
    try {
      await client.query('BEGIN');
      
      // Check for existing active conversation
      const existing = await client.query(
        "SELECT id FROM feedbacks WHERE user_id = $1 AND status IN ('open', 'in_progress') LIMIT 1",
        [userId]
      );

      let feedbackId;
      if (existing.rows.length > 0) {
        feedbackId = existing.rows[0].id;
        // Update existing feedback last_message_at
        await client.query(
          `UPDATE feedbacks SET last_message_at = NOW(), updated_at = NOW(), status = 'in_progress' WHERE id = $1`,
          [feedbackId]
        );
      } else {
        feedbackId = `fb_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
        await client.query(
          `INSERT INTO feedbacks (id, user_id, origin, status, created_at, updated_at, last_message_at)
           VALUES ($1, $2, 'APP', 'in_progress', NOW(), NOW(), NOW())`,
          [feedbackId, userId]
        );
      }

      const messageId = `msg_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;

      await client.query(
        `INSERT INTO feedback_messages (id, feedback_id, sender_type, sender_id, message, created_at)
         VALUES ($1, $2, 'user', $3, $4, NOW())`,
        [messageId, feedbackId, userId, messageText]
      );

      await client.query('COMMIT');
      return this.getUserFeedbackDetails(userId, feedbackId);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async createPublicFeedback(data: { name?: string; email?: string; message: string; ipAddress?: string; userAgent?: string }) {
    const client = await this.connect();
    try {
      await client.query('BEGIN');

      const messageText = data.message.trim();
      const visitorName = (data.name || '').trim().slice(0, 100) || null;
      const visitorEmail = (data.email || '').trim().toLowerCase().slice(0, 255) || null;

      // Check if visitor email matches an existing user in users table
      let matchedUserId: string | null = null;
      if (visitorEmail) {
        const userCheck = await client.query('SELECT id FROM users WHERE LOWER(email) = $1 LIMIT 1', [visitorEmail]);
        if (userCheck.rows.length > 0) {
          matchedUserId = userCheck.rows[0].id;
        }
      }

      // Check for active open feedback from same visitor (matched user or email)
      let existingFeedbackId: string | null = null;
      if (matchedUserId) {
        const ex = await client.query(
          "SELECT id FROM feedbacks WHERE user_id = $1 AND status IN ('open', 'in_progress') ORDER BY last_message_at DESC LIMIT 1",
          [matchedUserId]
        );
        if (ex.rows.length > 0) existingFeedbackId = ex.rows[0].id;
      } else if (visitorEmail) {
        const ex = await client.query(
          "SELECT id FROM feedbacks WHERE visitor_email = $1 AND status IN ('open', 'in_progress') ORDER BY last_message_at DESC LIMIT 1",
          [visitorEmail]
        );
        if (ex.rows.length > 0) existingFeedbackId = ex.rows[0].id;
      }

      let feedbackId: string;
      if (existingFeedbackId) {
        feedbackId = existingFeedbackId;
        await client.query(
          `UPDATE feedbacks SET last_message_at = NOW(), updated_at = NOW(), status = 'open' WHERE id = $1`,
          [feedbackId]
        );
      } else {
        feedbackId = `fb_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
        await client.query(
          `INSERT INTO feedbacks (id, user_id, origin, visitor_name, visitor_email, status, created_at, updated_at, last_message_at)
           VALUES ($1, $2, 'LANDING_PAGE', $3, $4, 'open', NOW(), NOW(), NOW())`,
          [feedbackId, matchedUserId, visitorName, visitorEmail]
        );
      }

      const messageId = `msg_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
      await client.query(
        `INSERT INTO feedback_messages (id, feedback_id, sender_type, sender_id, sender_email, message, created_at)
         VALUES ($1, $2, 'visitor', $3, $4, $5, NOW())`,
        [messageId, feedbackId, matchedUserId, visitorEmail, messageText]
      );

      await client.query('COMMIT');
      return { success: true, feedbackId, message: 'Mensagem enviada com sucesso!' };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async getUserFeedbacks(userId: string, limit = 20, offset = 0) {
    const res = await this.query(
      `SELECT f.*, 
              (SELECT m.message FROM feedback_messages m WHERE m.feedback_id = f.id ORDER BY m.created_at DESC LIMIT 1) AS last_message,
              (CASE WHEN f.user_last_read_at IS NULL OR f.user_last_read_at < f.last_message_at THEN true ELSE false END) AS has_unread_reply
       FROM feedbacks f
       WHERE f.user_id = $1
       ORDER BY f.last_message_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );
    return res.rows.map(r => ({
      id: r.id,
      userId: r.user_id,
      status: r.status,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      lastMessageAt: r.last_message_at,
      adminLastReadAt: r.admin_last_read_at,
      userLastReadAt: r.user_last_read_at,
      lastMessage: r.last_message,
      hasUnreadReply: r.has_unread_reply,
    }));
  }

  async getUserFeedbackDetails(userId: string, feedbackId: string) {
    const fbRes = await this.query('SELECT * FROM feedbacks WHERE id = $1 AND user_id = $2', [feedbackId, userId]);
    if (fbRes.rows.length === 0) return null;
    const fb = fbRes.rows[0];

    await this.query('UPDATE feedbacks SET user_last_read_at = NOW(), updated_at = NOW() WHERE id = $1', [feedbackId]);

    const msgRes = await this.query(
      'SELECT * FROM feedback_messages WHERE feedback_id = $1 ORDER BY created_at ASC',
      [feedbackId]
    );

    return {
      id: fb.id,
      userId: fb.user_id,
      status: fb.status,
      createdAt: fb.created_at,
      updatedAt: fb.updated_at,
      lastMessageAt: fb.last_message_at,
      adminLastReadAt: fb.admin_last_read_at,
      userLastReadAt: fb.user_last_read_at,
      messages: msgRes.rows.map(m => ({
        id: m.id,
        feedbackId: m.feedback_id,
        senderType: m.sender_type,
        senderId: m.sender_id,
        message: m.message,
        createdAt: m.created_at,
      })),
    };
  }

  async addUserMessage(userId: string, feedbackId: string, messageText: string) {
    const fbRes = await this.query('SELECT * FROM feedbacks WHERE id = $1 AND user_id = $2', [feedbackId, userId]);
    if (fbRes.rows.length === 0) throw new Error('Feedback não encontrado.');

    const client = await this.connect();
    try {
      await client.query('BEGIN');
      const messageId = `msg_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;

      await client.query(
        `INSERT INTO feedback_messages (id, feedback_id, sender_type, sender_id, message, created_at)
         VALUES ($1, $2, 'user', $3, $4, NOW())`,
        [messageId, feedbackId, userId, messageText]
      );

      await client.query(
        `UPDATE feedbacks SET last_message_at = NOW(), status = 'open', updated_at = NOW() WHERE id = $1`,
        [feedbackId]
      );

      await client.query('COMMIT');
      return this.getUserFeedbackDetails(userId, feedbackId);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async getUserNotifications(userId: string, limit = 30) {
    const res = await this.query(
      `SELECT n.*,
              au.name AS actor_name,
              au.username AS actor_username,
              au.avatar_url AS actor_avatar_url
       FROM notifications n
       LEFT JOIN users au ON au.id = n.actor_id
       WHERE n.user_id = $1
       ORDER BY n.read_at IS NULL DESC, n.created_at DESC
       LIMIT $2`,
      [userId, limit]
    );
    return res.rows.map(n => ({
      id: n.id,
      userId: n.user_id,
      type: n.type,
      category: n.category || 'system',
      feedbackId: n.feedback_id,
      announcementId: n.announcement_id,
      actorId: n.actor_id || null,
      actor: n.actor_id
        ? {
            id: n.actor_id,
            name: n.actor_name || 'Usuário Tucky',
            username: n.actor_username || null,
            avatarUrl: n.actor_avatar_url || null,
          }
        : null,
      postId: n.post_id || null,
      commentId: n.comment_id || null,
      friendshipId: n.friendship_id || null,
      conversationId: n.conversation_id || null,
      metadata: n.metadata && typeof n.metadata === 'object' ? n.metadata : {},
      title: n.title,
      message: n.message,
      readAt: n.read_at ? new Date(n.read_at).toISOString() : null,
      createdAt: new Date(n.created_at).toISOString(),
    }));
  }

  async markNotificationRead(userId: string, notificationId: string) {
    const res = await this.query(
      `UPDATE notifications SET read_at = NOW() WHERE id = $1 AND user_id = $2 RETURNING *`,
      [notificationId, userId]
    );
    return res.rows.length > 0;
  }

  async markAllNotificationsRead(userId: string) {
    const res = await this.query(
      `UPDATE notifications SET read_at = NOW() WHERE user_id = $1 AND read_at IS NULL`,
      [userId]
    );
    return res.rowCount || 0;
  }

  private async ensureProfileSchema(client: pg.PoolClient) {
    await client.query(`
      ALTER TABLE users
        ADD COLUMN IF NOT EXISTS username TEXT,
        ADD COLUMN IF NOT EXISTS banner_url TEXT,
        ADD COLUMN IF NOT EXISTS is_private BOOLEAN NOT NULL DEFAULT FALSE,
        ADD COLUMN IF NOT EXISTS social_links JSONB NOT NULL DEFAULT '[]'::jsonb;

      CREATE TABLE IF NOT EXISTS spotify_tokens (
        user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        spotify_user_id TEXT,
        display_name TEXT,
        product TEXT,
        external_url TEXT,
        scope TEXT NOT NULL DEFAULT '',
        access_token TEXT NOT NULL,
        refresh_token TEXT,
        expires_at TIMESTAMPTZ NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
  }

  private async ensureLinkIntentionSchema(client: pg.PoolClient) {
    await client.query(`
      ALTER TABLE collections
        ADD COLUMN IF NOT EXISTS paper_sticker TEXT,
        ADD COLUMN IF NOT EXISTS is_public BOOLEAN NOT NULL DEFAULT FALSE;

      ALTER TABLE links
        ADD COLUMN IF NOT EXISTS intention TEXT NOT NULL DEFAULT 'guardar',
        ADD COLUMN IF NOT EXISTS when_bucket TEXT NOT NULL DEFAULT 'sem_pressa',
        ADD COLUMN IF NOT EXISTS scheduled_date TEXT,
        ADD COLUMN IF NOT EXISTS intention_note TEXT NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'pendente',
        ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ,
        ADD COLUMN IF NOT EXISTS is_image_item BOOLEAN NOT NULL DEFAULT FALSE,
        ADD COLUMN IF NOT EXISTS video_url TEXT,
        ADD COLUMN IF NOT EXISTS paper_sticker TEXT;

      UPDATE settings
      SET theme = 'cozy'
      WHERE theme IN ('cozy-dark', 'zen');

      CREATE INDEX IF NOT EXISTS idx_links_intention ON links(user_id, intention);
      CREATE INDEX IF NOT EXISTS idx_links_status ON links(user_id, status);
      CREATE INDEX IF NOT EXISTS idx_links_when_bucket ON links(user_id, when_bucket);

      UPDATE links
      SET
        intention = COALESCE(NULLIF(intention, ''), 'guardar'),
        when_bucket = COALESCE(NULLIF(when_bucket, ''), 'sem_pressa'),
        intention_note = COALESCE(intention_note, ''),
        status = COALESCE(NULLIF(status, ''), 'pendente'),
        is_image_item = COALESCE(is_image_item, FALSE)
      WHERE intention IS NULL
         OR intention = ''
         OR when_bucket IS NULL
         OR when_bucket = ''
         OR intention_note IS NULL
         OR status IS NULL
         OR status = ''
         OR is_image_item IS NULL;
    `);
  }

  private async ensureNotesSchema(client: pg.PoolClient) {
    await client.query(`
      CREATE TABLE IF NOT EXISTS notes (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title TEXT NOT NULL DEFAULT '',
        subtitle TEXT NOT NULL DEFAULT '',
        content_blocks JSONB NOT NULL DEFAULT '[]'::jsonb,
        theme_id TEXT NOT NULL DEFAULT 'midnight',
        banner_json JSONB,
        font_config JSONB NOT NULL DEFAULT '{}'::jsonb,
        color_config JSONB NOT NULL DEFAULT '{}'::jsonb,
        stickers JSONB NOT NULL DEFAULT '[]'::jsonb,
        mood TEXT NOT NULL DEFAULT '',
        note_date TEXT NOT NULL DEFAULT '',
        cover_icon TEXT NOT NULL DEFAULT '',
        is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
        deleted_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_notes_user_id ON notes(user_id);
      CREATE INDEX IF NOT EXISTS idx_notes_user_active ON notes(user_id, deleted_at, is_pinned DESC, updated_at DESC);
    `);
  }

  private async ensureFeedSchema(client: pg.PoolClient) {
    await client.query(`
      CREATE TABLE IF NOT EXISTS feed_posts (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        content TEXT NOT NULL DEFAULT '',
        audience TEXT NOT NULL DEFAULT 'everyone',
        styled_link JSONB,
        linked_collection JSONB,
        media_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
        poll JSONB,
        likes_count INTEGER NOT NULL DEFAULT 0,
        comments_count INTEGER NOT NULL DEFAULT 0,
        deleted_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_feed_posts_created_at ON feed_posts(created_at DESC) WHERE deleted_at IS NULL;
      CREATE INDEX IF NOT EXISTS idx_feed_posts_user_id ON feed_posts(user_id, created_at DESC) WHERE deleted_at IS NULL;
      CREATE INDEX IF NOT EXISTS idx_feed_posts_audience ON feed_posts(audience, created_at DESC) WHERE deleted_at IS NULL;

      CREATE TABLE IF NOT EXISTS feed_post_likes (
        post_id TEXT NOT NULL REFERENCES feed_posts(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        PRIMARY KEY (post_id, user_id)
      );
      CREATE INDEX IF NOT EXISTS idx_feed_post_likes_user ON feed_post_likes(user_id);

      CREATE TABLE IF NOT EXISTS feed_saved_posts (
        post_id TEXT NOT NULL REFERENCES feed_posts(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        PRIMARY KEY (post_id, user_id)
      );
      CREATE INDEX IF NOT EXISTS idx_feed_saved_posts_user ON feed_saved_posts(user_id, created_at DESC);

      CREATE TABLE IF NOT EXISTS feed_poll_votes (
        post_id TEXT NOT NULL REFERENCES feed_posts(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        option_id TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        PRIMARY KEY (post_id, user_id)
      );

      CREATE TABLE IF NOT EXISTS feed_comments (
        id TEXT PRIMARY KEY,
        post_id TEXT NOT NULL REFERENCES feed_posts(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        parent_comment_id TEXT REFERENCES feed_comments(id) ON DELETE CASCADE,
        reply_to_username TEXT,
        content TEXT NOT NULL,
        likes_count INTEGER NOT NULL DEFAULT 0,
        deleted_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_feed_comments_post_id ON feed_comments(post_id, created_at ASC) WHERE deleted_at IS NULL;
      CREATE INDEX IF NOT EXISTS idx_feed_comments_user_id ON feed_comments(user_id, created_at DESC) WHERE deleted_at IS NULL;

      CREATE TABLE IF NOT EXISTS feed_comment_likes (
        comment_id TEXT NOT NULL REFERENCES feed_comments(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        PRIMARY KEY (comment_id, user_id)
      );

      CREATE TABLE IF NOT EXISTS feed_saved_comments (
        comment_id TEXT NOT NULL REFERENCES feed_comments(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        PRIMARY KEY (comment_id, user_id)
      );

      CREATE TABLE IF NOT EXISTS friendships (
        id TEXT PRIMARY KEY,
        requester_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        addressee_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        status TEXT NOT NULL DEFAULT 'pending',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        CONSTRAINT uq_friendship_pair UNIQUE (requester_id, addressee_id)
      );
      CREATE INDEX IF NOT EXISTS idx_friendships_req ON friendships(requester_id, status);
      CREATE INDEX IF NOT EXISTS idx_friendships_addr ON friendships(addressee_id, status);

      CREATE TABLE IF NOT EXISTS user_blocks (
        blocker_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        blocked_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        PRIMARY KEY (blocker_id, blocked_id)
      );
      CREATE INDEX IF NOT EXISTS idx_user_blocks_blocked ON user_blocks(blocked_id);

      CREATE TABLE IF NOT EXISTS content_reports (
        id TEXT PRIMARY KEY,
        reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        target_type TEXT NOT NULL,
        target_id TEXT NOT NULL,
        reason TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'open',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_content_reports_target ON content_reports(target_type, target_id);

      ALTER TABLE feed_posts
        ADD COLUMN IF NOT EXISTS engagement_score REAL NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS recommendation_score REAL NOT NULL DEFAULT 0;

      CREATE INDEX IF NOT EXISTS idx_feed_posts_recommendation
        ON feed_posts(recommendation_score DESC, engagement_score DESC, created_at DESC)
        WHERE deleted_at IS NULL;

      CREATE TABLE IF NOT EXISTS feed_media (
        id TEXT PRIMARY KEY,
        user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
        mime_type TEXT NOT NULL,
        size_bytes INTEGER NOT NULL DEFAULT 0,
        duration_sec REAL,
        data BYTEA NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      ALTER TABLE notifications
        ADD COLUMN IF NOT EXISTS actor_id TEXT REFERENCES users(id) ON DELETE CASCADE,
        ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'system',
        ADD COLUMN IF NOT EXISTS post_id TEXT,
        ADD COLUMN IF NOT EXISTS comment_id TEXT,
        ADD COLUMN IF NOT EXISTS friendship_id TEXT,
        ADD COLUMN IF NOT EXISTS conversation_id TEXT,
        ADD COLUMN IF NOT EXISTS metadata JSONB NOT NULL DEFAULT '{}'::jsonb;

      CREATE INDEX IF NOT EXISTS idx_notifications_user_cat ON notifications(user_id, category, created_at DESC);

      ALTER TABLE users
        ADD COLUMN IF NOT EXISTS daily_mood JSONB,
        ADD COLUMN IF NOT EXISTS profile_music JSONB;

      CREATE TABLE IF NOT EXISTS private_conversations (
        id TEXT PRIMARY KEY,
        user_a TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        user_b TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        wallpaper_id TEXT NOT NULL DEFAULT 'hearts-cream',
        streak_days INTEGER NOT NULL DEFAULT 0,
        last_streak_date DATE,
        last_message_at TIMESTAMPTZ,
        last_message_preview TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        CONSTRAINT uq_private_conv_pair UNIQUE (user_a, user_b),
        CONSTRAINT chk_private_conv_order CHECK (user_a < user_b)
      );
      CREATE INDEX IF NOT EXISTS idx_private_conv_a ON private_conversations(user_a, updated_at DESC);
      CREATE INDEX IF NOT EXISTS idx_private_conv_b ON private_conversations(user_b, updated_at DESC);

      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_private_conv_wallpaper') THEN
          ALTER TABLE private_conversations
            ADD CONSTRAINT chk_private_conv_wallpaper
            CHECK (wallpaper_id IN ('hearts-cream','gingham-rose','petals-blush','plaid-berry','stars-milk','solid-rose'));
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_private_conv_streak_nonneg') THEN
          ALTER TABLE private_conversations
            ADD CONSTRAINT chk_private_conv_streak_nonneg
            CHECK (streak_days >= 0);
        END IF;
      END $$;

      CREATE TABLE IF NOT EXISTS private_messages (
        id TEXT PRIMARY KEY,
        conversation_id TEXT NOT NULL REFERENCES private_conversations(id) ON DELETE CASCADE,
        sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        recipient_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        content TEXT NOT NULL DEFAULT '',
        attachment_json JSONB,
        read_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_private_messages_conv ON private_messages(conversation_id, created_at ASC);
      CREATE INDEX IF NOT EXISTS idx_private_messages_recipient_unread ON private_messages(recipient_id, read_at) WHERE read_at IS NULL;

      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_private_msg_distinct_users') THEN
          ALTER TABLE private_messages
            ADD CONSTRAINT chk_private_msg_distinct_users
            CHECK (sender_id <> recipient_id);
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_private_msg_content_len') THEN
          ALTER TABLE private_messages
            ADD CONSTRAINT chk_private_msg_content_len
            CHECK (char_length(content) <= 1200);
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_private_msg_nonempty') THEN
          ALTER TABLE private_messages
            ADD CONSTRAINT chk_private_msg_nonempty
            CHECK (char_length(btrim(content)) > 0 OR attachment_json IS NOT NULL);
        END IF;
      END $$;

      CREATE OR REPLACE FUNCTION enforce_private_message_friendship()
      RETURNS TRIGGER AS $$
      DECLARE
        conv_a TEXT;
        conv_b TEXT;
      BEGIN
        IF NEW.sender_id = NEW.recipient_id THEN
          RAISE EXCEPTION 'Cannot send private message to self' USING ERRCODE = '42501';
        END IF;

        -- Enforce that sender and recipient match the exact conversation pair
        SELECT user_a, user_b INTO conv_a, conv_b
        FROM private_conversations
        WHERE id = NEW.conversation_id;

        IF conv_a IS NULL OR conv_b IS NULL THEN
          RAISE EXCEPTION 'Private conversation not found' USING ERRCODE = '42501';
        END IF;

        IF NOT (
          (LEAST(NEW.sender_id, NEW.recipient_id) = conv_a)
          AND (GREATEST(NEW.sender_id, NEW.recipient_id) = conv_b)
        ) THEN
          RAISE EXCEPTION 'Message participants do not match conversation' USING ERRCODE = '42501';
        END IF;

        IF NOT EXISTS (
          SELECT 1 FROM friendships
          WHERE status = 'accepted'
            AND (
              (requester_id = NEW.sender_id AND addressee_id = NEW.recipient_id)
              OR (requester_id = NEW.recipient_id AND addressee_id = NEW.sender_id)
            )
        ) THEN
          RAISE EXCEPTION 'Private messages require accepted mutual friendship' USING ERRCODE = '42501';
        END IF;

        IF EXISTS (
          SELECT 1 FROM user_blocks
          WHERE (blocker_id = NEW.sender_id AND blocked_id = NEW.recipient_id)
             OR (blocker_id = NEW.recipient_id AND blocked_id = NEW.sender_id)
        ) THEN
          RAISE EXCEPTION 'Private messages blocked between users' USING ERRCODE = '42501';
        END IF;

        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;

      DROP TRIGGER IF EXISTS trg_enforce_private_message_friendship ON private_messages;
      CREATE TRIGGER trg_enforce_private_message_friendship
        BEFORE INSERT ON private_messages
        FOR EACH ROW
        EXECUTE FUNCTION enforce_private_message_friendship();

      CREATE OR REPLACE FUNCTION enforce_private_message_immutability()
      RETURNS TRIGGER AS $$
      BEGIN
        IF NEW.id <> OLD.id
           OR NEW.conversation_id <> OLD.conversation_id
           OR NEW.sender_id <> OLD.sender_id
           OR NEW.recipient_id <> OLD.recipient_id
           OR NEW.content <> OLD.content
           OR NEW.attachment_json IS DISTINCT FROM OLD.attachment_json
           OR NEW.created_at <> OLD.created_at THEN
          RAISE EXCEPTION 'Private messages are immutable after sending' USING ERRCODE = '42501';
        END IF;

        IF OLD.read_at IS NOT NULL AND NEW.read_at IS DISTINCT FROM OLD.read_at THEN
          RAISE EXCEPTION 'read_at cannot be altered once set' USING ERRCODE = '42501';
        END IF;

        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;

      DROP TRIGGER IF EXISTS trg_enforce_private_message_immutability ON private_messages;
      CREATE TRIGGER trg_enforce_private_message_immutability
        BEFORE UPDATE ON private_messages
        FOR EACH ROW
        EXECUTE FUNCTION enforce_private_message_immutability();
    `);
  }

  private mapNoteRow(r: any) {
    return {
      id: r.id,
      userId: r.user_id,
      title: r.title || '',
      subtitle: r.subtitle || '',
      contentBlocks: Array.isArray(r.content_blocks) ? r.content_blocks : [],
      themeId: r.theme_id || 'midnight',
      banner: r.banner_json || null,
      fontConfig: r.font_config && typeof r.font_config === 'object' ? r.font_config : {},
      colorConfig: r.color_config && typeof r.color_config === 'object' ? r.color_config : {},
      stickers: Array.isArray(r.stickers) ? r.stickers : [],
      mood: r.mood || '',
      noteDate: r.note_date || '',
      coverIcon: r.cover_icon || '',
      isPinned: Boolean(r.is_pinned),
      createdAt: new Date(r.created_at).toISOString(),
      updatedAt: new Date(r.updated_at).toISOString(),
    };
  }

  async getNotes(userId: string, options?: { q?: string; sort?: 'updated' | 'created' | 'alpha' }) {
    await this.ensureUser(userId);
    const params: any[] = [userId];
    let sql = `SELECT * FROM notes WHERE user_id = $1 AND deleted_at IS NULL`;

    if (options?.q && options.q.trim()) {
      const pattern = `%${options.q.trim().toLowerCase()}%`;
      params.push(pattern);
      sql += ` AND (
        LOWER(title) LIKE $2 OR
        LOWER(subtitle) LIKE $2 OR
        LOWER(mood) LIKE $2 OR
        LOWER(content_blocks::text) LIKE $2
      )`;
    }

    const sort = options?.sort || 'updated';
    if (sort === 'created') {
      sql += ` ORDER BY is_pinned DESC, created_at DESC, id DESC`;
    } else if (sort === 'alpha') {
      sql += ` ORDER BY is_pinned DESC, LOWER(COALESCE(NULLIF(title, ''), 'Sem título')) ASC, updated_at DESC`;
    } else {
      sql += ` ORDER BY is_pinned DESC, updated_at DESC, created_at DESC`;
    }

    const res = await this.query(sql, params);
    return res.rows.map((r) => this.mapNoteRow(r));
  }

  async getNoteById(userId: string, noteId: string) {
    const res = await this.query(
      `SELECT * FROM notes WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL`,
      [noteId, userId]
    );
    if (res.rows.length === 0) return null;
    return this.mapNoteRow(res.rows[0]);
  }

  async createNote(userId: string, data: any) {
    await this.ensureUser(userId);
    const id = (typeof data.id === 'string' && data.id.startsWith('note-') && data.id.length <= 64)
      ? data.id
      : `note-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;

    const res = await this.query(
      `INSERT INTO notes (
        id, user_id, title, subtitle, content_blocks, theme_id, banner_json,
        font_config, color_config, stickers, mood, note_date, cover_icon, is_pinned
      ) VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7::jsonb, $8::jsonb, $9::jsonb, $10::jsonb, $11, $12, $13, $14)
      RETURNING *`,
      [
        id,
        userId,
        data.title || '',
        data.subtitle || '',
        JSON.stringify(data.contentBlocks || []),
        data.themeId || 'midnight',
        data.banner ? JSON.stringify(data.banner) : null,
        JSON.stringify(data.fontConfig || {}),
        JSON.stringify(data.colorConfig || {}),
        JSON.stringify(data.stickers || []),
        data.mood || '',
        data.noteDate || '',
        data.coverIcon || '',
        Boolean(data.isPinned),
      ]
    );
    return this.mapNoteRow(res.rows[0]);
  }

  async updateNote(userId: string, noteId: string, updates: any) {
    const setClauses: string[] = [];
    const values: any[] = [noteId, userId];
    let idx = 3;

    if (updates.title !== undefined) {
      setClauses.push(`title = $${idx++}`);
      values.push(updates.title);
    }
    if (updates.subtitle !== undefined) {
      setClauses.push(`subtitle = $${idx++}`);
      values.push(updates.subtitle);
    }
    if (updates.contentBlocks !== undefined) {
      setClauses.push(`content_blocks = $${idx++}::jsonb`);
      values.push(JSON.stringify(updates.contentBlocks));
    }
    if (updates.themeId !== undefined) {
      setClauses.push(`theme_id = $${idx++}`);
      values.push(updates.themeId);
    }
    if (updates.banner !== undefined) {
      setClauses.push(`banner_json = $${idx++}::jsonb`);
      values.push(updates.banner ? JSON.stringify(updates.banner) : null);
    }
    if (updates.fontConfig !== undefined) {
      setClauses.push(`font_config = $${idx++}::jsonb`);
      values.push(JSON.stringify(updates.fontConfig));
    }
    if (updates.colorConfig !== undefined) {
      setClauses.push(`color_config = $${idx++}::jsonb`);
      values.push(JSON.stringify(updates.colorConfig));
    }
    if (updates.stickers !== undefined) {
      setClauses.push(`stickers = $${idx++}::jsonb`);
      values.push(JSON.stringify(updates.stickers));
    }
    if (updates.mood !== undefined) {
      setClauses.push(`mood = $${idx++}`);
      values.push(updates.mood);
    }
    if (updates.noteDate !== undefined) {
      setClauses.push(`note_date = $${idx++}`);
      values.push(updates.noteDate);
    }
    if (updates.coverIcon !== undefined) {
      setClauses.push(`cover_icon = $${idx++}`);
      values.push(updates.coverIcon);
    }
    if (updates.isPinned !== undefined) {
      setClauses.push(`is_pinned = $${idx++}`);
      values.push(Boolean(updates.isPinned));
    }

    if (setClauses.length === 0) {
      return this.getNoteById(userId, noteId);
    }

    setClauses.push(`updated_at = NOW()`);

    const res = await this.query(
      `UPDATE notes SET ${setClauses.join(', ')} WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL RETURNING *`,
      values
    );
    if (res.rows.length === 0) return null;
    return this.mapNoteRow(res.rows[0]);
  }

  async duplicateNote(userId: string, noteId: string) {
    const existing = await this.getNoteById(userId, noteId);
    if (!existing) return null;

    const copyTitle = existing.title
      ? `${existing.title} (Cópia)`
      : 'Nota sem título (Cópia)';

    return this.createNote(userId, {
      title: copyTitle.slice(0, 180),
      subtitle: existing.subtitle,
      contentBlocks: existing.contentBlocks,
      themeId: existing.themeId,
      banner: existing.banner,
      fontConfig: existing.fontConfig,
      colorConfig: existing.colorConfig,
      stickers: existing.stickers,
      mood: existing.mood,
      noteDate: existing.noteDate,
      coverIcon: existing.coverIcon,
      isPinned: false,
    });
  }

  async deleteNote(userId: string, noteId: string) {
    const res = await this.query(
      `DELETE FROM notes WHERE id = $1 AND user_id = $2`,
      [noteId, userId]
    );
    return (res.rowCount || 0) > 0;
  }

  async importNotesBackup(userId: string, notesList: any[]) {
    if (!Array.isArray(notesList) || notesList.length === 0) return 0;
    await this.ensureUser(userId);
    let imported = 0;

    for (const raw of notesList.slice(0, 200)) {
      if (!raw || typeof raw !== 'object') continue;
      const safeId = `note-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
      const existing = typeof raw.id === 'string'
        ? await this.getNoteById(userId, raw.id)
        : null;

      if (existing) {
        await this.updateNote(userId, existing.id, raw);
      } else {
        await this.createNote(userId, { ...raw, id: typeof raw.id === 'string' && raw.id.startsWith('note-') ? raw.id : safeId });
      }
      imported++;
    }
    return imported;
  }

  async getSpotifyToken(userId: string) {
    const res = await this.query(
      `SELECT user_id, spotify_user_id, display_name, product, external_url, scope,
              access_token, refresh_token, expires_at, updated_at
       FROM spotify_tokens
       WHERE user_id = $1
       LIMIT 1`,
      [userId]
    );
    if (res.rows.length === 0) return null;
    const r = res.rows[0];
    return {
      userId: r.user_id as string,
      spotifyUserId: (r.spotify_user_id as string) || '',
      displayName: (r.display_name as string) || 'Spotify',
      product: (r.product as string) || 'free',
      externalUrl: (r.external_url as string) || 'https://open.spotify.com',
      scope: (r.scope as string) || '',
      accessToken: r.access_token as string,
      refreshToken: (r.refresh_token as string) || null,
      expiresAt: new Date(r.expires_at).getTime(),
      updatedAt: new Date(r.updated_at).toISOString(),
    };
  }

  async upsertSpotifyToken(
    userId: string,
    data: {
      spotifyUserId: string;
      displayName: string;
      product: string;
      externalUrl: string;
      scope: string;
      accessToken: string;
      refreshToken?: string | null;
      expiresAt: number;
    }
  ) {
    await this.ensureUser(userId);
    await this.query(
      `INSERT INTO spotify_tokens (
         user_id, spotify_user_id, display_name, product, external_url, scope,
         access_token, refresh_token, expires_at, updated_at
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
       ON CONFLICT (user_id) DO UPDATE SET
         spotify_user_id = EXCLUDED.spotify_user_id,
         display_name = EXCLUDED.display_name,
         product = EXCLUDED.product,
         external_url = EXCLUDED.external_url,
         scope = EXCLUDED.scope,
         access_token = EXCLUDED.access_token,
         refresh_token = COALESCE(EXCLUDED.refresh_token, spotify_tokens.refresh_token),
         expires_at = EXCLUDED.expires_at,
         updated_at = NOW()`,
      [
        userId,
        data.spotifyUserId,
        data.displayName,
        data.product,
        data.externalUrl,
        data.scope,
        data.accessToken,
        data.refreshToken || null,
        new Date(data.expiresAt),
      ]
    );
  }

  async deleteSpotifyToken(userId: string) {
    await this.query(`DELETE FROM spotify_tokens WHERE user_id = $1`, [userId]);
  }
}

export const db = new StorageService();
