import { db } from '../db.js';

export type AnnouncementType = 'FEATURE' | 'UPDATE' | 'IMPORTANT' | 'OFFER' | 'MAINTENANCE' | 'TIP';
export type AnnouncementStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
export type AnnouncementAudienceType = 'ALL' | 'FREE' | 'PRO' | 'INACTIVE' | 'USER';

export interface AnnouncementAudienceConfig {
  user_id?: string;
  userId?: string;
  inactive_days?: number;
  [key: string]: any;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  message: string;
  type: AnnouncementType;
  status: AnnouncementStatus;
  audienceType: AnnouncementAudienceType;
  audienceConfig: AnnouncementAudienceConfig;
  createdBy: string;
  authorName?: string;
  authorEmail?: string;
  publishedAt: string | null;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
  metrics?: {
    delivered: number;
    reached: number;
    viewed: number;
    notViewed: number;
    viewRate: number;
  };
}

export interface CreateAnnouncementInput {
  title: string;
  message: string;
  type: string;
  audience_type?: string;
  audience_config?: AnnouncementAudienceConfig;
}

export interface UpdateAnnouncementInput {
  title?: string;
  message?: string;
  type?: string;
  audience_type?: string;
  audience_config?: AnnouncementAudienceConfig;
}

export interface AuditContext {
  ipAddress?: string;
  userAgent?: string;
}

const VALID_TYPES: AnnouncementType[] = ['FEATURE', 'UPDATE', 'IMPORTANT', 'OFFER', 'MAINTENANCE', 'TIP'];
const VALID_AUDIENCE_TYPES: AnnouncementAudienceType[] = ['ALL', 'FREE', 'PRO', 'INACTIVE', 'USER'];

export class AnnouncementService {
  /**
   * Helper to validate announcement type
   */
  private normalizeType(typeStr: string): AnnouncementType {
    const upper = (typeStr || '').trim().toUpperCase() as AnnouncementType;
    if (!VALID_TYPES.includes(upper)) {
      throw new Error(`Tipo de comunicado inválido: ${typeStr}. Tipos permitidos: ${VALID_TYPES.join(', ')}`);
    }
    return upper;
  }

  /**
   * Helper to validate audience type
   */
  private normalizeAudienceType(audienceStr?: string): AnnouncementAudienceType {
    if (!audienceStr) return 'ALL';
    const upper = audienceStr.trim().toUpperCase() as AnnouncementAudienceType;
    if (!VALID_AUDIENCE_TYPES.includes(upper)) {
      throw new Error(`Público inválido: ${audienceStr}. Públicos permitidos: ${VALID_AUDIENCE_TYPES.join(', ')}`);
    }
    return upper;
  }

  /**
   * Helper to record admin audit log
   */
  private async recordAuditLog(
    client: any,
    adminId: string,
    action: string,
    targetId: string,
    details: any,
    context?: AuditContext
  ) {
    const logId = 'log_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);
    await client.query(
      `INSERT INTO admin_audit_logs (id, admin_id, action, target_type, target_id, details, ip_address, user_agent, created_at)
       VALUES ($1, $2, $3, 'announcement', $4, $5, $6, $7, NOW())`,
      [
        logId,
        adminId,
        action,
        targetId,
        JSON.stringify(details),
        context?.ipAddress || null,
        context?.userAgent || null,
      ]
    );
  }

  /**
   * Creates a new announcement as DRAFT
   */
  async createAnnouncement(adminId: string, input: CreateAnnouncementInput, context?: AuditContext): Promise<AnnouncementItem> {
    const title = (input.title || '').trim();
    if (title.length < 3 || title.length > 200) {
      throw new Error('O título do comunicado deve ter entre 3 e 200 caracteres.');
    }

    const message = (input.message || '').trim();
    if (message.length < 3) {
      throw new Error('A mensagem do comunicado deve ter pelo menos 3 caracteres.');
    }

    const type = this.normalizeType(input.type);
    const audienceType = this.normalizeAudienceType(input.audience_type);
    const audienceConfig = input.audience_config || {};

    if (audienceType === 'USER') {
      const targetUserId = audienceConfig.user_id || audienceConfig.userId;
      if (!targetUserId) {
        throw new Error('Para público USER, é obrigatório informar o user_id no audience_config.');
      }
      const userCheck = await db.query('SELECT id, status FROM users WHERE id = $1', [targetUserId]);
      if (userCheck.rows.length === 0) {
        throw new Error(`Usuário de destino não encontrado: ${targetUserId}`);
      }
      if (userCheck.rows[0].status === 'banned' || userCheck.rows[0].status === 'deleted') {
        throw new Error(`Usuário de destino está com status: ${userCheck.rows[0].status}`);
      }
    }

    const id = 'ann_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);

    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const res = await client.query(
        `INSERT INTO announcements (
          id, title, message, type, status, audience_type, audience_config, created_by, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, 'DRAFT', $5, $6, $7, NOW(), NOW())
        RETURNING *`,
        [id, title, message, type, audienceType, JSON.stringify(audienceConfig), adminId]
      );

      await this.recordAuditLog(
        client,
        adminId,
        'ANNOUNCEMENT_CREATED',
        id,
        { title, type, audience_type: audienceType, audience_config: audienceConfig },
        context
      );

      await client.query('COMMIT');

      const row = res.rows[0];
      return {
        id: row.id,
        title: row.title,
        message: row.message,
        type: row.type,
        status: row.status,
        audienceType: row.audience_type,
        audienceConfig: row.audience_config,
        createdBy: row.created_by,
        publishedAt: null,
        archivedAt: null,
        createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
        updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Updates an existing announcement (restricted if published or archived)
   */
  async updateAnnouncement(
    adminId: string,
    id: string,
    input: UpdateAnnouncementInput,
    context?: AuditContext
  ): Promise<AnnouncementItem> {
    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const existingRes = await client.query('SELECT * FROM announcements WHERE id = $1 FOR UPDATE', [id]);
      if (existingRes.rows.length === 0) {
        throw new Error('Comunicado não encontrado.');
      }
      const existing = existingRes.rows[0];

      if (existing.status === 'ARCHIVED') {
        throw new Error('Comunicados arquivados não podem ser editados.');
      }

      const updates: string[] = [];
      const values: any[] = [];
      let paramIndex = 1;

      if (input.title !== undefined) {
        const title = input.title.trim();
        if (title.length < 3 || title.length > 200) {
          throw new Error('O título do comunicado deve ter entre 3 e 200 caracteres.');
        }
        updates.push(`title = $${paramIndex++}`);
        values.push(title);
      }

      if (input.message !== undefined) {
        const message = input.message.trim();
        if (message.length < 3) {
          throw new Error('A mensagem do comunicado deve ter pelo menos 3 caracteres.');
        }
        updates.push(`message = $${paramIndex++}`);
        values.push(message);
      }

      if (input.type !== undefined) {
        const type = this.normalizeType(input.type);
        updates.push(`type = $${paramIndex++}`);
        values.push(type);
      }

      if (input.audience_type !== undefined || input.audience_config !== undefined) {
        if (existing.status === 'PUBLISHED') {
          throw new Error('O público de um comunicado já publicado não pode ser alterado.');
        }

        const newAudienceType = input.audience_type ? this.normalizeAudienceType(input.audience_type) : existing.audience_type;
        const newAudienceConfig = input.audience_config !== undefined ? input.audience_config : existing.audience_config;

        if (newAudienceType === 'USER') {
          const targetUserId = newAudienceConfig.user_id || newAudienceConfig.userId;
          if (!targetUserId) {
            throw new Error('Para público USER, é obrigatório informar o user_id no audience_config.');
          }
          const userCheck = await client.query('SELECT id, status FROM users WHERE id = $1', [targetUserId]);
          if (userCheck.rows.length === 0) {
            throw new Error(`Usuário de destino não encontrado: ${targetUserId}`);
          }
        }

        if (input.audience_type !== undefined) {
          updates.push(`audience_type = $${paramIndex++}`);
          values.push(newAudienceType);
        }
        if (input.audience_config !== undefined) {
          updates.push(`audience_config = $${paramIndex++}`);
          values.push(JSON.stringify(newAudienceConfig));
        }
      }

      if (updates.length === 0) {
        await client.query('COMMIT');
        return this.getAdminAnnouncementById(id);
      }

      updates.push(`updated_at = NOW()`);
      values.push(id);

      const updateQuery = `
        UPDATE announcements
        SET ${updates.join(', ')}
        WHERE id = $${paramIndex}
        RETURNING *
      `;

      const res = await client.query(updateQuery, values);

      await this.recordAuditLog(
        client,
        adminId,
        'ANNOUNCEMENT_UPDATED',
        id,
        { previous_status: existing.status, updated_fields: Object.keys(input) },
        context
      );

      await client.query('COMMIT');

      return this.getAdminAnnouncementById(id);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Resolves eligible user IDs for a given audience configuration
   */
  private async resolveAudienceUserIds(
    client: any,
    audienceType: AnnouncementAudienceType,
    config: AnnouncementAudienceConfig
  ): Promise<string[]> {
    if (audienceType === 'ALL') {
      const res = await client.query(
        `SELECT u.id FROM users u WHERE u.status != 'banned' AND u.status != 'deleted'`
      );
      return res.rows.map((r: any) => r.id);
    }

    if (audienceType === 'FREE') {
      const res = await client.query(
        `SELECT u.id 
         FROM users u 
         LEFT JOIN settings s ON s.user_id = u.id 
         WHERE (s.is_pro IS FALSE OR s.is_pro IS NULL) 
           AND u.status != 'banned' AND u.status != 'deleted'`
      );
      return res.rows.map((r: any) => r.id);
    }

    if (audienceType === 'PRO') {
      const res = await client.query(
        `SELECT u.id 
         FROM users u 
         JOIN settings s ON s.user_id = u.id 
         WHERE s.is_pro IS TRUE 
           AND u.status != 'banned' AND u.status != 'deleted'`
      );
      return res.rows.map((r: any) => r.id);
    }

    if (audienceType === 'USER') {
      const targetUserId = config.user_id || config.userId;
      if (!targetUserId) {
        throw new Error('Público USER requer user_id válido em audience_config.');
      }
      const res = await client.query(
        `SELECT u.id FROM users u WHERE u.id = $1 AND u.status != 'banned' AND u.status != 'deleted'`,
        [targetUserId]
      );
      return res.rows.map((r: any) => r.id);
    }

    if (audienceType === 'INACTIVE') {
      // Inactive rule: users with status='inactive' OR last_login_at older than X days OR (no last_login_at and created_at older than X days)
      const days = Number(config.inactive_days || 30);
      const res = await client.query(
        `SELECT u.id 
         FROM users u 
         WHERE (
           u.status = 'inactive' 
           OR u.last_login_at < NOW() - ($1 || ' days')::interval 
           OR (u.last_login_at IS NULL AND u.created_at < NOW() - ($1 || ' days')::interval)
         )
         AND u.status != 'banned' AND u.status != 'deleted'`,
        [days]
      );
      return res.rows.map((r: any) => r.id);
    }

    return [];
  }

  /**
   * Publishes an announcement. Idempotent and transactional.
   * Creates notifications using the EXISTING notifications table and announcement_recipients.
   */
  async publishAnnouncement(
    adminId: string,
    id: string,
    context?: AuditContext
  ): Promise<{ announcement: AnnouncementItem; newlyDelivered: number; totalDelivered: number }> {
    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const existingRes = await client.query('SELECT * FROM announcements WHERE id = $1 FOR UPDATE', [id]);
      if (existingRes.rows.length === 0) {
        throw new Error('Comunicado não encontrado.');
      }
      const announcement = existingRes.rows[0];

      if (announcement.status === 'ARCHIVED') {
        throw new Error('Comunicados arquivados não podem ser publicados.');
      }

      // Resolve eligible audience
      const audienceType = announcement.audience_type as AnnouncementAudienceType;
      const audienceConfig = typeof announcement.audience_config === 'string'
        ? JSON.parse(announcement.audience_config)
        : announcement.audience_config || {};

      const eligibleUserIds = await this.resolveAudienceUserIds(client, audienceType, audienceConfig);

      // Check already delivered users for this announcement
      const existingRecipientsRes = await client.query(
        'SELECT user_id FROM announcement_recipients WHERE announcement_id = $1',
        [id]
      );
      const alreadyDeliveredSet = new Set(existingRecipientsRes.rows.map((r: any) => r.user_id));

      const usersToDeliver = eligibleUserIds.filter((uid) => !alreadyDeliveredSet.has(uid));

      let newlyDeliveredCount = 0;

      for (const userId of usersToDeliver) {
        const notifId = 'notif_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);
        const recipientId = 'rcp_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);

        // 1. Insert into existing notifications table referencing announcement_id
        await client.query(
          `INSERT INTO notifications (id, user_id, type, announcement_id, title, message, created_at)
           VALUES ($1, $2, 'announcement', $3, $4, $5, NOW())`,
          [notifId, userId, id, announcement.title, announcement.message]
        );

        // 2. Insert into announcement_recipients linking notification_id
        await client.query(
          `INSERT INTO announcement_recipients (
            id, announcement_id, user_id, notification_id, delivered_at, created_at, updated_at
          ) VALUES ($1, $2, $3, $4, NOW(), NOW(), NOW())
          ON CONFLICT (announcement_id, user_id) DO NOTHING`,
          [recipientId, id, userId, notifId]
        );

        newlyDeliveredCount++;
      }

      // Update status to PUBLISHED if it was DRAFT
      if (announcement.status === 'DRAFT') {
        await client.query(
          `UPDATE announcements
           SET status = 'PUBLISHED', published_at = NOW(), updated_at = NOW()
           WHERE id = $1`,
          [id]
        );
      } else {
        await client.query(`UPDATE announcements SET updated_at = NOW() WHERE id = $1`, [id]);
      }

      // Record audit log
      await this.recordAuditLog(
        client,
        adminId,
        'ANNOUNCEMENT_PUBLISHED',
        id,
        {
          audience_type: audienceType,
          eligible_count: eligibleUserIds.length,
          newly_delivered: newlyDeliveredCount,
          total_delivered: alreadyDeliveredSet.size + newlyDeliveredCount,
        },
        context
      );

      await client.query('COMMIT');

      const updatedAnnouncement = await this.getAdminAnnouncementById(id);
      return {
        announcement: updatedAnnouncement,
        newlyDelivered: newlyDeliveredCount,
        totalDelivered: alreadyDeliveredSet.size + newlyDeliveredCount,
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Archives an announcement
   */
  async archiveAnnouncement(adminId: string, id: string, context?: AuditContext): Promise<AnnouncementItem> {
    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const existingRes = await client.query('SELECT * FROM announcements WHERE id = $1 FOR UPDATE', [id]);
      if (existingRes.rows.length === 0) {
        throw new Error('Comunicado não encontrado.');
      }
      const existing = existingRes.rows[0];

      if (existing.status === 'ARCHIVED') {
        await client.query('COMMIT');
        return this.getAdminAnnouncementById(id);
      }

      await client.query(
        `UPDATE announcements
         SET status = 'ARCHIVED', archived_at = NOW(), updated_at = NOW()
         WHERE id = $1`,
        [id]
      );

      await this.recordAuditLog(
        client,
        adminId,
        'ANNOUNCEMENT_ARCHIVED',
        id,
        { previous_status: existing.status },
        context
      );

      await client.query('COMMIT');
      return this.getAdminAnnouncementById(id);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Retrieves real metrics for an announcement
   */
  async getAnnouncementMetrics(id: string) {
    const res = await db.query(
      `SELECT
        COUNT(*)::int AS delivered,
        COUNT(DISTINCT user_id)::int AS reached,
        COUNT(*) FILTER (WHERE viewed_at IS NOT NULL)::int AS viewed,
        COUNT(*) FILTER (WHERE viewed_at IS NULL)::int AS not_viewed
       FROM announcement_recipients
       WHERE announcement_id = $1`,
      [id]
    );

    const row = res.rows[0] || { delivered: 0, reached: 0, viewed: 0, not_viewed: 0 };
    const delivered = Number(row.delivered) || 0;
    const reached = Number(row.reached) || 0;
    const viewed = Number(row.viewed) || 0;
    const notViewed = Number(row.not_viewed) || 0;
    const viewRate = reached > 0 ? Number(((viewed / reached) * 100).toFixed(2)) : 0;

    return {
      announcementId: id,
      delivered,
      reached,
      viewed,
      notViewed,
      viewRate,
    };
  }

  /**
   * Retrieves a single announcement with metrics for Admin
   */
  async getAdminAnnouncementById(id: string): Promise<AnnouncementItem> {
    const res = await db.query(
      `SELECT
        a.*,
        u.name AS author_name,
        u.email AS author_email
       FROM announcements a
       LEFT JOIN users u ON u.id = a.created_by
       WHERE a.id = $1`,
      [id]
    );

    if (res.rows.length === 0) {
      throw new Error('Comunicado não encontrado.');
    }

    const row = res.rows[0];
    const metrics = await this.getAnnouncementMetrics(id);

    return {
      id: row.id,
      title: row.title,
      message: row.message,
      type: row.type,
      status: row.status,
      audienceType: row.audience_type,
      audienceConfig: typeof row.audience_config === 'string' ? JSON.parse(row.audience_config) : row.audience_config || {},
      createdBy: row.created_by,
      authorName: row.author_name || undefined,
      authorEmail: row.author_email || undefined,
      publishedAt: row.published_at ? new Date(row.published_at).toISOString() : null,
      archivedAt: row.archived_at ? new Date(row.archived_at).toISOString() : null,
      createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
      updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
      metrics,
    };
  }

  /**
   * Lists announcements with pagination and filtering for Admin
   */
  async getAdminAnnouncements(options: {
    q?: string;
    status?: string;
    type?: string;
    audience_type?: string;
    limit?: number;
    offset?: number;
    page?: number;
  }) {
    const limit = Math.min(Math.max(Number(options.limit) || 20, 1), 100);
    const page = Math.max(Number(options.page) || 1, 1);
    const offset = options.offset !== undefined ? Math.max(Number(options.offset) || 0, 0) : (page - 1) * limit;

    const conditions: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (options.q && options.q.trim()) {
      conditions.push(`(a.title ILIKE $${paramIndex} OR a.message ILIKE $${paramIndex})`);
      params.push(`%${options.q.trim()}%`);
      paramIndex++;
    }

    if (options.status && options.status.trim()) {
      conditions.push(`a.status = $${paramIndex}`);
      params.push(options.status.trim().toUpperCase());
      paramIndex++;
    }

    if (options.type && options.type.trim()) {
      conditions.push(`a.type = $${paramIndex}`);
      params.push(options.type.trim().toUpperCase());
      paramIndex++;
    }

    if (options.audience_type && options.audience_type.trim()) {
      conditions.push(`a.audience_type = $${paramIndex}`);
      params.push(options.audience_type.trim().toUpperCase());
      paramIndex++;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRes = await db.query(
      `SELECT COUNT(*)::int AS total FROM announcements a ${whereClause}`,
      params
    );
    const total = countRes.rows[0]?.total || 0;

    const listSql = `
      SELECT
        a.*,
        u.name AS author_name,
        u.email AS author_email,
        COUNT(r.id)::int AS total_recipients,
        COUNT(r.id) FILTER (WHERE r.viewed_at IS NOT NULL)::int AS total_viewed
      FROM announcements a
      LEFT JOIN users u ON u.id = a.created_by
      LEFT JOIN announcement_recipients r ON r.announcement_id = a.id
      ${whereClause}
      GROUP BY a.id, u.name, u.email
      ORDER BY a.created_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    const listRes = await db.query(listSql, [...params, limit, offset]);

    const announcements = listRes.rows.map((row: any) => {
      const delivered = Number(row.total_recipients) || 0;
      const viewed = Number(row.total_viewed) || 0;
      const viewRate = delivered > 0 ? Number(((viewed / delivered) * 100).toFixed(2)) : 0;

      return {
        id: row.id,
        title: row.title,
        message: row.message,
        type: row.type,
        status: row.status,
        audienceType: row.audience_type,
        audienceConfig: typeof row.audience_config === 'string' ? JSON.parse(row.audience_config) : row.audience_config || {},
        createdBy: row.created_by,
        authorName: row.author_name || undefined,
        authorEmail: row.author_email || undefined,
        publishedAt: row.published_at ? new Date(row.published_at).toISOString() : null,
        archivedAt: row.archived_at ? new Date(row.archived_at).toISOString() : null,
        createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
        updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
        metrics: {
          delivered,
          reached: delivered,
          viewed,
          notViewed: Math.max(delivered - viewed, 0),
          viewRate,
        },
      };
    });

    const totalPages = Math.ceil(total / limit) || 1;

    return {
      announcements,
      total,
      limit,
      offset,
      page,
      totalPages,
      hasMore: offset + limit < total,
    };
  }

  /**
   * Retrieves recipients of an announcement with pagination and status filtering
   */
  async getAnnouncementRecipients(
    id: string,
    options: {
      viewed?: string;
      q?: string;
      limit?: number;
      offset?: number;
      page?: number;
    }
  ) {
    const limit = Math.min(Math.max(Number(options.limit) || 20, 1), 100);
    const page = Math.max(Number(options.page) || 1, 1);
    const offset = options.offset !== undefined ? Math.max(Number(options.offset) || 0, 0) : (page - 1) * limit;

    const conditions: string[] = ['r.announcement_id = $1'];
    const params: any[] = [id];
    let paramIndex = 2;

    if (options.viewed === 'true') {
      conditions.push('r.viewed_at IS NOT NULL');
    } else if (options.viewed === 'false') {
      conditions.push('r.viewed_at IS NULL');
    }

    if (options.q && options.q.trim()) {
      conditions.push(`(u.name ILIKE $${paramIndex} OR u.email ILIKE $${paramIndex})`);
      params.push(`%${options.q.trim()}%`);
      paramIndex++;
    }

    const whereClause = `WHERE ${conditions.join(' AND ')}`;

    const countRes = await db.query(
      `SELECT COUNT(*)::int AS total 
       FROM announcement_recipients r 
       LEFT JOIN users u ON u.id = r.user_id 
       ${whereClause}`,
      params
    );
    const total = countRes.rows[0]?.total || 0;

    const listSql = `
      SELECT
        r.id AS recipient_id,
        r.announcement_id,
        r.user_id,
        r.notification_id,
        r.delivered_at,
        r.viewed_at,
        r.created_at,
        u.name AS user_name,
        u.email AS user_email
      FROM announcement_recipients r
      LEFT JOIN users u ON u.id = r.user_id
      ${whereClause}
      ORDER BY r.viewed_at DESC NULLS LAST, r.delivered_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    const listRes = await db.query(listSql, [...params, limit, offset]);

    const recipients = listRes.rows.map((row: any) => ({
      id: row.recipient_id,
      announcementId: row.announcement_id,
      userId: row.user_id,
      userName: row.user_name || 'Usuário',
      userEmail: row.user_email || '',
      notificationId: row.notification_id || null,
      deliveredAt: row.delivered_at ? new Date(row.delivered_at).toISOString() : null,
      viewedAt: row.viewed_at ? new Date(row.viewed_at).toISOString() : null,
      isViewed: row.viewed_at !== null,
    }));

    const totalPages = Math.ceil(total / limit) || 1;

    return {
      recipients,
      total,
      limit,
      offset,
      page,
      totalPages,
      hasMore: offset + limit < total,
    };
  }

  /**
   * User-facing: Lists published announcements for the authenticated user
   */
  async getUserAnnouncements(userId: string, options: { limit?: number; offset?: number }) {
    const limit = Math.min(Math.max(Number(options.limit) || 20, 1), 50);
    const offset = Math.max(Number(options.offset) || 0, 0);

    const countRes = await db.query(
      `SELECT COUNT(*)::int AS total
       FROM announcement_recipients r
       JOIN announcements a ON a.id = r.announcement_id
       WHERE r.user_id = $1 AND a.status = 'PUBLISHED'`,
      [userId]
    );
    const total = countRes.rows[0]?.total || 0;

    const listRes = await db.query(
      `SELECT
        a.id,
        a.title,
        a.message,
        a.type,
        a.published_at,
        a.created_at,
        r.delivered_at,
        r.viewed_at,
        r.notification_id
       FROM announcement_recipients r
       JOIN announcements a ON a.id = r.announcement_id
       WHERE r.user_id = $1 AND a.status = 'PUBLISHED'
       ORDER BY (r.viewed_at IS NULL) DESC, a.published_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    const announcements = listRes.rows.map((row: any) => ({
      id: row.id,
      title: row.title,
      message: row.message,
      type: row.type,
      publishedAt: row.published_at ? new Date(row.published_at).toISOString() : null,
      deliveredAt: row.delivered_at ? new Date(row.delivered_at).toISOString() : null,
      viewedAt: row.viewed_at ? new Date(row.viewed_at).toISOString() : null,
      isViewed: row.viewed_at !== null,
      notificationId: row.notification_id || null,
    }));

    return {
      announcements,
      total,
      limit,
      offset,
      hasMore: offset + limit < total,
    };
  }

  /**
   * User-facing: Gets a single announcement for the authenticated user
   */
  async getUserAnnouncementById(userId: string, announcementId: string) {
    const res = await db.query(
      `SELECT
        a.id,
        a.title,
        a.message,
        a.type,
        a.published_at,
        a.created_at,
        r.delivered_at,
        r.viewed_at,
        r.notification_id
       FROM announcements a
       JOIN announcement_recipients r ON r.announcement_id = a.id AND r.user_id = $1
       WHERE a.id = $2 AND a.status = 'PUBLISHED'`,
      [userId, announcementId]
    );

    if (res.rows.length === 0) {
      throw new Error('Comunicado não encontrado ou indisponível para este usuário.');
    }

    const row = res.rows[0];
    return {
      id: row.id,
      title: row.title,
      message: row.message,
      type: row.type,
      publishedAt: row.published_at ? new Date(row.published_at).toISOString() : null,
      deliveredAt: row.delivered_at ? new Date(row.delivered_at).toISOString() : null,
      viewedAt: row.viewed_at ? new Date(row.viewed_at).toISOString() : null,
      isViewed: row.viewed_at !== null,
      notificationId: row.notification_id || null,
    };
  }

  /**
   * User-facing: Marks an announcement as viewed by the authenticated user.
   * Idempotent:
   * 1. Updates announcement_recipients.viewed_at = NOW() (if not yet viewed).
   * 2. Marks corresponding notification in existing notifications table as read (read_at = NOW()).
   * 3. Announcement & metrics are preserved.
   * 4. Notification ceases to appear as pending/unread.
   */
  async recordAnnouncementView(userId: string, announcementId: string) {
    const client = await db.connect();
    try {
      await client.query('BEGIN');

      // Check if recipient record exists
      const recipientRes = await client.query(
        `SELECT * FROM announcement_recipients WHERE announcement_id = $1 AND user_id = $2 FOR UPDATE`,
        [announcementId, userId]
      );

      let recipient = recipientRes.rows[0];

      // If not present, verify if announcement is published and eligible for user
      if (!recipient) {
        const annRes = await client.query(
          `SELECT * FROM announcements WHERE id = $1 AND status = 'PUBLISHED'`,
          [announcementId]
        );
        if (annRes.rows.length === 0) {
          throw new Error('Comunicado não encontrado ou não está publicado.');
        }

        const ann = annRes.rows[0];
        const config = typeof ann.audience_config === 'string' ? JSON.parse(ann.audience_config) : ann.audience_config || {};
        const eligibleUserIds = await this.resolveAudienceUserIds(client, ann.audience_type, config);

        if (!eligibleUserIds.includes(userId)) {
          throw new Error('Usuário não elegível para visualizar este comunicado.');
        }

        // Create recipient record directly
        const rcpId = 'rcp_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);
        const insertRcp = await client.query(
          `INSERT INTO announcement_recipients (
            id, announcement_id, user_id, delivered_at, viewed_at, created_at, updated_at
          ) VALUES ($1, $2, $3, NOW(), NOW(), NOW(), NOW())
          ON CONFLICT (announcement_id, user_id) DO UPDATE SET viewed_at = COALESCE(announcement_recipients.viewed_at, NOW()), updated_at = NOW()
          RETURNING *`,
          [rcpId, announcementId, userId]
        );
        recipient = insertRcp.rows[0];
      } else if (!recipient.viewed_at) {
        // First view: update viewed_at
        const updateRcp = await client.query(
          `UPDATE announcement_recipients
           SET viewed_at = NOW(), updated_at = NOW()
           WHERE announcement_id = $1 AND user_id = $2 AND viewed_at IS NULL
           RETURNING *`,
          [announcementId, userId]
        );
        recipient = updateRcp.rows[0] || recipient;
      }

      // Mark the notification as read in the existing notifications table
      await client.query(
        `UPDATE notifications
         SET read_at = NOW()
         WHERE user_id = $1 
           AND (announcement_id = $2 OR (id = $3 AND $3 IS NOT NULL))
           AND read_at IS NULL`,
        [userId, announcementId, recipient.notification_id || null]
      );

      await client.query('COMMIT');

      return {
        success: true,
        announcementId,
        userId,
        viewedAt: recipient.viewed_at ? new Date(recipient.viewed_at).toISOString() : new Date().toISOString(),
        alreadyViewed: Boolean(recipientRes.rows[0]?.viewed_at),
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
}

export const announcementService = new AnnouncementService();
