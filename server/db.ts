import pg from 'pg';
import 'dotenv/config';
import crypto from 'crypto';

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

function getOrCreateNeonPool(): { pool: pg.Pool; isPooled: boolean } {
  const { connectionString, isPooled } = resolveNeonConnectionString(process.env.DATABASE_URL);
  
  if (globalThis.__neonPgPool) {
    return { pool: globalThis.__neonPgPool, isPooled: Boolean(globalThis.__neonIsPooled) };
  }

  const maxPoolSize = process.env.PG_POOL_MAX ? parseInt(process.env.PG_POOL_MAX, 10) : 10;

  const pool = new Pool({
    connectionString,
    ssl: { rejectUnauthorized: false },
    max: maxPoolSize,
    min: 0,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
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
    parentId: r.parent_id || undefined,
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
    isSaving: Boolean(r.is_saving),
    notes: r.notes || '',
    createdAt: new Date(r.created_at).toISOString(),
    updatedAt: new Date(r.updated_at).toISOString(),
  };
}

export class StorageService {
  private pool: pg.Pool;
  public readonly isPooled: boolean;

  constructor() {
    const { pool, isPooled } = getOrCreateNeonPool();
    this.pool = pool;
    this.isPooled = isPooled;
    this.setupDatabase();
  }

  getPoolStats() {
    return {
      totalCount: this.pool.totalCount,
      idleCount: this.pool.idleCount,
      waitingCount: this.pool.waitingCount,
      isPooled: this.isPooled,
    };
  }

  private async setupDatabase() {
    try {
      const client = await this.pool.connect();
      try {
        await client.query(`
          CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            name TEXT NOT NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );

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
            theme TEXT DEFAULT 'cozy',
            locale TEXT DEFAULT 'pt-BR',
            country TEXT DEFAULT 'BR'
          );

          CREATE INDEX IF NOT EXISTS idx_collections_user_id ON collections(user_id);
          CREATE INDEX IF NOT EXISTS idx_collections_parent_id ON collections(parent_id);
          CREATE INDEX IF NOT EXISTS idx_links_user_id ON links(user_id);
          CREATE INDEX IF NOT EXISTS idx_links_collection_id ON links(collection_id);
          CREATE INDEX IF NOT EXISTS idx_links_is_pinned ON links(is_pinned);
          CREATE INDEX IF NOT EXISTS idx_links_user_pagination ON links(user_id, is_pinned DESC, created_at DESC, id DESC);
          CREATE INDEX IF NOT EXISTS idx_links_user_col_pagination ON links(user_id, collection_id, is_pinned DESC, created_at DESC, id DESC);
          CREATE INDEX IF NOT EXISTS idx_tags_user_id ON tags(user_id);
        `);
        console.log(`[Neon] Database schema initialized (Pooled: ${this.isPooled}).`);
      } finally {
        client.release();
      }
    } catch (err: any) {
      console.error('[Neon] Failed to setup database:', err.message);
    }
  }

  async ensureUser(userId: string, name = 'User') {
    if (!userId) return;
    try {
      await this.pool.query(
        `INSERT INTO users (id, email, password_hash, name)
         VALUES ($1, $2, '', $3)
         ON CONFLICT (id) DO NOTHING`,
        [userId, `${userId}@tucky.local`, name]
      );
      await this.pool.query(
        `INSERT INTO settings (user_id, haptic_feedback, reminders, is_pro, theme, locale, country)
         VALUES ($1, true, false, false, 'cozy', 'pt-BR', 'BR')
         ON CONFLICT (user_id) DO NOTHING`,
        [userId]
      );
    } catch (e: any) {
      console.error('[DB] ensureUser error:', e.message);
    }
  }

  private hashPassword(password: string): string {
    return crypto.createHash('sha256').update(password).digest('hex');
  }

  // Auth
  async login(email: string, password: string) {
    const res = await this.pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (res.rows.length === 0) throw new Error('User not found');
    const user = res.rows[0];
    if (user.password_hash !== this.hashPassword(password)) throw new Error('Invalid password');
    return { id: user.id, email: user.email, name: user.name };
  }

  async register(email: string, password: string, name: string) {
    const id = `usr-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const hash = this.hashPassword(password);
    try {
      await this.pool.query(
        'INSERT INTO users (id, email, password_hash, name) VALUES ($1, $2, $3, $4)',
        [id, email, hash, name]
      );
      // Initialize default settings for user
      await this.pool.query(
        'INSERT INTO settings (user_id, haptic_feedback, reminders, is_pro, theme, locale, country) VALUES ($1, $2, $3, $4, $5, $6, $7)',
        [id, true, false, false, 'cozy', 'pt-BR', 'BR']
      );
      return { id, email, name };
    } catch (err: any) {
      if (err.code === '23505') throw new Error('Email already registered');
      throw err;
    }
  }

  async loginOrRegisterGoogle(email: string, name: string) {
    const cleanEmail = (email || 'user@gmail.com').trim().toLowerCase();
    const cleanName = (name || 'Usuário Tucky').trim();
    try {
      const res = await this.pool.query('SELECT * FROM users WHERE LOWER(email) = $1', [cleanEmail]);
      if (res.rows.length > 0) {
        const user = res.rows[0];
        return { id: user.id, email: user.email, name: user.name };
      }
      const id = `usr-g-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
      await this.pool.query(
        'INSERT INTO users (id, email, password_hash, name) VALUES ($1, $2, $3, $4)',
        [id, cleanEmail, 'google_verified_account', cleanName]
      );
      await this.pool.query(
        'INSERT INTO settings (user_id, haptic_feedback, reminders, is_pro, theme, locale, country) VALUES ($1, $2, $3, $4, $5, $6, $7)',
        [id, true, false, false, 'cozy', 'pt-BR', 'BR']
      );
      return { id, email: cleanEmail, name: cleanName };
    } catch (err: any) {
      console.warn('[DB] Google login fallback mode:', err.message);
      // Fallback user object if DB is unavailable
      const fallbackId = `usr-g-${cleanEmail.replace(/[^a-zA-Z0-9]/g, '').slice(0, 16) || Date.now()}`;
      return { id: fallbackId, email: cleanEmail, name: cleanName };
    }
  }

  // State
  async getState(userId: string, linkLimit: number = 50) {
    if (!userId) throw new Error('userId is required');

    const collectionsQuery = `
      SELECT c.*, COUNT(l.id)::int AS link_count
      FROM collections c
      LEFT JOIN links l ON l.collection_id = c.id
      WHERE c.user_id = $1
      GROUP BY c.id
      ORDER BY c.created_at DESC
    `;

    const isUnbounded = !Number.isFinite(linkLimit) || linkLimit <= 0;

    const [cols, tagsRes, sets, linksResult] = await Promise.all([
      this.pool.query(collectionsQuery, [userId]),
      this.pool.query('SELECT tag FROM tags WHERE user_id = $1 ORDER BY tag ASC', [userId]),
      this.pool.query('SELECT * FROM settings WHERE user_id = $1', [userId]),
      isUnbounded
        ? this.pool.query(
            'SELECT * FROM links WHERE user_id = $1 ORDER BY is_pinned DESC, created_at DESC, id DESC',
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
        theme: sets.rows[0].theme || 'cozy',
        locale: sets.rows[0].locale || 'pt-BR',
        userId: sets.rows[0].user_id,
        country: sets.rows[0].country || 'BR',
      } : {
        hapticFeedback: true, reminders: false, isPro: false, theme: 'cozy', locale: 'pt-BR', country: 'BR'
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
      await this.pool.query(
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
    const res = await this.pool.query('SELECT * FROM collections WHERE user_id = $1 ORDER BY created_at DESC', [userId]);
    return res.rows.map(mapCollectionRow);
  }

  async addCollection(userId: string, data: any) {
    await this.ensureUser(userId);

    // Rule: Sub-collections (parentId provided)
    if (data.parentId) {
      // 1. Verify parent collection exists and belongs to this user
      const parentRes = await this.pool.query(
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
      const settingsRes = await this.pool.query('SELECT is_pro FROM settings WHERE user_id = $1', [userId]);
      const isPro = settingsRes.rows.length > 0 ? Boolean(settingsRes.rows[0].is_pro) : false;
      const maxSubcollections = isPro ? 24 : 3;

      const countRes = await this.pool.query(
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
      const settingsRes = await this.pool.query('SELECT is_pro FROM settings WHERE user_id = $1', [userId]);
      const isPro = settingsRes.rows.length > 0 ? Boolean(settingsRes.rows[0].is_pro) : false;
      if (!isPro) {
        const rootCountRes = await this.pool.query(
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
    await this.pool.query(
      `INSERT INTO collections (id, user_id, name, color, icon, parent_id)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [id, userId, data.name.trim(), data.color || '#FDC835', data.icon || 'folder', data.parentId || null]
    );
    return { id, ...data, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  }

  async updateCollection(userId: string, id: string, updates: any) {
    await this.ensureUser(userId);
    const setClause: string[] = [];
    const values: any[] = [id, userId];
    let idx = 3;
    
    if (updates.name !== undefined) { setClause.push(`name = $${idx++}`); values.push(updates.name); }
    if (updates.color !== undefined) { setClause.push(`color = $${idx++}`); values.push(updates.color); }
    if (updates.icon !== undefined) { setClause.push(`icon = $${idx++}`); values.push(updates.icon); }
    if (updates.parentId !== undefined) { setClause.push(`parent_id = $${idx++}`); values.push(updates.parentId); }
    
    setClause.push(`updated_at = NOW()`);
    
    if (setClause.length === 1) return null;
    
    await this.pool.query(`UPDATE collections SET ${setClause.join(', ')} WHERE id = $1 AND user_id = $2`, values);
    const res = await this.pool.query('SELECT * FROM collections WHERE id = $1 AND user_id = $2', [id, userId]);
    if (res.rows.length === 0) return null;
    return mapCollectionRow(res.rows[0]);
  }

  async deleteCollection(userId: string, id: string) {
    // 1. Get all child subcollections
    const subRes = await this.pool.query('SELECT id FROM collections WHERE parent_id = $1 AND user_id = $2', [id, userId]);
    const allColIds = [id, ...subRes.rows.map((r: any) => r.id)];

    // 2. Cascade delete all links in this collection and its subcollections
    await this.pool.query('DELETE FROM links WHERE collection_id = ANY($1::text[]) AND user_id = $2', [allColIds, userId]);

    // 3. Delete child subcollections
    await this.pool.query('DELETE FROM collections WHERE parent_id = $1 AND user_id = $2', [id, userId]);

    // 4. Delete the parent collection
    const res = await this.pool.query('DELETE FROM collections WHERE id = $1 AND user_id = $2', [id, userId]);
    return res.rowCount ? res.rowCount > 0 : false;
  }

  async getPaginatedLinks(userId: string, options: LinkPaginationOptions = {}): Promise<PaginatedLinksResult> {
    const rawLimit = Number(options.limit);
    const safeLimit = Math.max(1, Math.min(Number.isFinite(rawLimit) && rawLimit > 0 ? Math.floor(rawLimit) : 50, 100));
    const collectionId = options.collectionId;
    const cursor = decodeCursor(options.cursor);

    const whereClauses: string[] = ['user_id = $1'];
    const params: any[] = [userId];
    let paramIdx = 2;

    if (collectionId) {
      whereClauses.push(`collection_id = $${paramIdx++}`);
      params.push(collectionId);
    }

    // 1. Total count query for current filter & user
    const countQuery = `SELECT COUNT(*)::int AS count FROM links WHERE ${whereClauses.join(' AND ')}`;
    const countRes = await this.pool.query(countQuery, params);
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

    const res = await this.pool.query(dataQuery, dataParams);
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

  async addLink(userId: string, data: any) {
    await this.ensureUser(userId);
    const id = data.id || `link-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const rawTags = (data.tags || []).map((t: string) => t.trim().toLowerCase().replace(/^#/, '')).filter(Boolean);
    const cleanTags = Array.from(new Set(rawTags));

    await this.pool.query(
      `INSERT INTO links (id, user_id, url, title, description, image_url, favicon, domain, collection_id, tags, is_pinned, is_new, is_video, is_saving, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)`,
      [
        id, userId, data.url, data.title, data.description || '', data.imageUrl || null, data.favicon || null,
        data.domain || 'link', data.collectionId || null, cleanTags, data.isPinned || false,
        data.isNew !== undefined ? data.isNew : true, data.isVideo || false, data.isSaving || false, data.notes || ''
      ]
    );

    if (cleanTags.length > 0) {
      for (const clean of cleanTags) {
        await this.pool.query('INSERT INTO tags (user_id, tag) VALUES ($1, $2) ON CONFLICT (user_id, tag) DO NOTHING', [userId, clean]);
      }
    }

    return { id, ...data, tags: cleanTags, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  }

  async updateLink(userId: string, id: string, updates: any) {
    await this.ensureUser(userId);
    const setClause: string[] = [];
    const values: any[] = [id, userId];
    let idx = 3;

    if (updates.tags) {
      const rawTags = (updates.tags || []).map((t: string) => t.trim().toLowerCase().replace(/^#/, '')).filter(Boolean);
      updates.tags = Array.from(new Set(rawTags));
    }

    const fields = ['url', 'title', 'description', 'image_url', 'favicon', 'domain', 'collection_id', 'tags', 'is_pinned', 'is_new', 'is_video', 'is_saving', 'notes'];
    
    // Simple mapping for snake_case
    const mapping: any = {
      imageUrl: 'image_url', collectionId: 'collection_id', isPinned: 'is_pinned', isNew: 'is_new', isVideo: 'is_video', isSaving: 'is_saving'
    };

    for (const key of Object.keys(updates)) {
      const col = mapping[key] || key;
      if (fields.includes(col)) {
        setClause.push(`${col} = $${idx++}`);
        values.push(updates[key]);
      }
    }

    setClause.push(`updated_at = NOW()`);
    if (setClause.length === 1) return null;

    await this.pool.query(`UPDATE links SET ${setClause.join(', ')} WHERE id = $1 AND user_id = $2`, values);
    
    // Add new tags to master list
    if (updates.tags && updates.tags.length > 0) {
      for (const tag of updates.tags) {
        const clean = tag.trim().toLowerCase().replace(/^#/, '');
        if (clean) {
          await this.pool.query('INSERT INTO tags (user_id, tag) VALUES ($1, $2) ON CONFLICT (user_id, tag) DO NOTHING', [userId, clean]);
        }
      }
    }

    // Clean up any orphan tags that are no longer used by any link of this user
    await this.syncUserTags(userId);
    
    const res = await this.pool.query('SELECT * FROM links WHERE id = $1 AND user_id = $2', [id, userId]);
    if (res.rows.length === 0) return null;
    return mapLinkRow(res.rows[0]);
  }

  async deleteLink(userId: string, id: string) {
    const res = await this.pool.query('DELETE FROM links WHERE id = $1 AND user_id = $2', [id, userId]);
    await this.syncUserTags(userId);
    return res.rowCount ? res.rowCount > 0 : false;
  }

  async bulkDeleteLinks(userId: string, ids: string[]) {
    const res = await this.pool.query('DELETE FROM links WHERE user_id = $1 AND id = ANY($2)', [userId, ids]);
    await this.syncUserTags(userId);
    return res.rowCount || 0;
  }

  async bulkMoveLinks(userId: string, ids: string[], targetCollectionId: string) {
    const res = await this.pool.query('UPDATE links SET collection_id = $3, updated_at = NOW() WHERE user_id = $1 AND id = ANY($2)', [userId, ids, targetCollectionId]);
    return res.rowCount || 0;
  }

  
  async searchLibrary(userId: string, query: string, tag?: string, filter?: string) {
    await this.ensureUser(userId);
    let linkQuery = 'SELECT * FROM links WHERE user_id = $1';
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
        EXISTS (SELECT 1 FROM unnest(tags) AS t WHERE LOWER(TRIM(LEADING '#' FROM t)) LIKE $${idx})
      )`;
      params.push(q);
      idx++;
    }

    linkQuery += ' ORDER BY is_pinned DESC, created_at DESC';

    const linksRes = await this.pool.query(linkQuery, params);

    let colQuery = 'SELECT * FROM collections WHERE user_id = $1';
    let colParams: any[] = [userId];
    let colIdx = 2;

    if (query) {
       const q = `%${query.toLowerCase()}%`;
       colQuery += ` AND LOWER(name) LIKE $${colIdx}`;
       colParams.push(q);
    }
    
    colQuery += ' ORDER BY created_at DESC';
    const colsRes = await this.pool.query(colQuery, colParams);

    return {
      links: linksRes.rows.map(mapLinkRow),
      collections: colsRes.rows.map(mapCollectionRow)
    };
  }

  async getTags(userId: string) {
    const res = await this.pool.query('SELECT tag FROM tags WHERE user_id = $1 ORDER BY tag ASC', [userId]);
    return res.rows.map(r => r.tag);
  }

  async addTag(userId: string, tag: string) {
    const clean = tag.trim().toLowerCase().replace(/^#/, '');
    if (clean) {
      await this.pool.query('INSERT INTO tags (user_id, tag) VALUES ($1, $2) ON CONFLICT (user_id, tag) DO NOTHING', [userId, clean]);
    }
    return this.getTags(userId);
  }

  async resetAll(userId: string) {
    await this.pool.query('DELETE FROM links WHERE user_id = $1', [userId]);
    await this.pool.query('DELETE FROM collections WHERE user_id = $1', [userId]);
    await this.pool.query('DELETE FROM tags WHERE user_id = $1', [userId]);
  }

  async updateSettings(userId: string, settings: any) {
    const setClause: string[] = [];
    const values: any[] = [userId];
    let idx = 2;
    
    const mapping: any = {
      hapticFeedback: 'haptic_feedback', reminders: 'reminders', isPro: 'is_pro', theme: 'theme', locale: 'locale', country: 'country'
    };

    for (const key of Object.keys(settings)) {
      const col = mapping[key];
      if (col) {
        setClause.push(`${col} = $${idx++}`);
        values.push(settings[key]);
      }
    }

    if (setClause.length > 0) {
      await this.pool.query(`UPDATE settings SET ${setClause.join(', ')} WHERE user_id = $1`, values);
    }

    const res = await this.pool.query('SELECT * FROM settings WHERE user_id = $1', [userId]);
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
}

export const db = new StorageService();
