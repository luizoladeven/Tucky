import { db } from '../db.js';
import { metricsCollector } from '../middleware/metrics.js';

export interface AdminOverviewResult {
  users: {
    total: number;
    active: number;
    suspended: number;
    banned: number;
    admins: number;
    superadmins: number;
    new24h: number;
    new7d: number;
    new30d: number;
  };
  plans: {
    free: number;
    pro: number;
    proRatio: number; // e.g. 0.15 for 15%
  };
  content: {
    totalLinks: number;
    totalCollections: number;
    totalSubcollections: number;
    totalTags: number;
  };
  activity: {
    newUsersByDay: Array<{ date: string; count: number }>;
    linksCreatedByDay: Array<{ date: string; count: number }>;
    collectionsCreatedByDay: Array<{ date: string; count: number }>;
  };
  domains: {
    topDomains: Array<{ domain: string; count: number }>;
  };
}

export interface AdminUsersQueryOptions {
  q?: string;
  role?: 'user' | 'admin' | 'superadmin';
  status?: 'active' | 'suspended' | 'banned';
  isPro?: boolean;
  limit?: number;
  offset?: number;
  cursor?: string;
}

export interface AdminUserListItem {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin' | 'superadmin';
  status: 'active' | 'suspended' | 'banned';
  createdAt: string;
  lastLoginAt: string | null;
  isPro: boolean;
  linksCount: number;
  collectionsCount: number;
  subcollectionsCount: number;
}

export interface AdminUsersListResult {
  users: AdminUserListItem[];
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
  nextCursor: string | null;
}

export interface AdminUserDetailsResult {
  user: {
    id: string;
    name: string;
    email: string;
    role: 'user' | 'admin' | 'superadmin';
    status: 'active' | 'suspended' | 'banned';
    createdAt: string;
    updatedAt: string;
    lastLoginAt: string | null;
  };
  plan: {
    isPro: boolean;
    isManualPro?: boolean;
    locale: string;
    theme: string;
    country: string;
    hapticFeedback: boolean;
    reminders: boolean;
  };
  stats: {
    linksCount: number;
    collectionsCount: number;
    subcollectionsCount: number;
    tagsCount: number;
    pinnedLinksCount: number;
    videoLinksCount: number;
    savingLinksCount: number;
    newLinksCount: number;
  };
  collections: Array<{
    id: string;
    name: string;
    icon: string;
    color: string;
    parentId?: string;
    createdAt: string;
    linkCount: number;
  }>;
  sessions: {
    activeSessionsCount: number;
    latestSession: {
      ipAddress?: string;
      userAgent?: string;
      createdAt?: string;
      lastUsedAt?: string;
    } | null;
  };
  recentAuditLogs: Array<{
    id: string;
    action: string;
    adminId: string;
    adminName?: string;
    adminEmail?: string;
    details: any;
    createdAt: string;
  }>;
}

export interface AdminAuditLogsQueryOptions {
  adminId?: string;
  action?: string;
  targetType?: string;
  targetId?: string;
  startDate?: string;
  endDate?: string;
  limit?: number;
  offset?: number;
}

export interface AdminAuditLogsResult {
  logs: Array<{
    id: string;
    adminId: string | null;
    adminName?: string;
    adminEmail?: string;
    action: string;
    targetType: string;
    targetId: string | null;
    details: any;
    ipAddress: string | null;
    userAgent: string | null;
    createdAt: string;
  }>;
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
}

export class AdminService {
  /**
   * Returns global system overview with strictly real database aggregations.
   */
  async getOverview(): Promise<AdminOverviewResult> {
    const pool = db.getPool();

    // 1. Consolidated user & status metrics
    const userStatsQuery = `
      SELECT
        COUNT(*)::int AS total_users,
        COUNT(*) FILTER (WHERE status = 'active')::int AS active_users,
        COUNT(*) FILTER (WHERE status = 'suspended')::int AS suspended_users,
        COUNT(*) FILTER (WHERE status = 'banned')::int AS banned_users,
        COUNT(*) FILTER (WHERE role = 'admin')::int AS admin_users,
        COUNT(*) FILTER (WHERE role = 'superadmin')::int AS superadmin_users,
        COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '24 hours')::int AS new_24h,
        COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '7 days')::int AS new_7d,
        COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '30 days')::int AS new_30d
      FROM users;
    `;

    // 2. Plans metrics (from users LEFT JOIN settings to accurately reflect full userbase)
    const planStatsQuery = `
      SELECT
        COUNT(*) FILTER (WHERE s.is_pro = TRUE)::int AS pro_users,
        COUNT(*) FILTER (WHERE s.is_pro IS NOT TRUE)::int AS free_users
      FROM users u
      LEFT JOIN settings s ON u.id = s.user_id;
    `;

    // 3. Content metrics (active links excluding soft deleted, collections, subcollections, tags)
    const contentStatsQuery = `
      SELECT
        (SELECT COUNT(*)::int FROM links WHERE deleted_at IS NULL) AS total_links,
        (SELECT COUNT(*)::int FROM collections WHERE parent_id IS NULL) AS total_collections,
        (SELECT COUNT(*)::int FROM collections WHERE parent_id IS NOT NULL) AS total_subcollections,
        (SELECT COUNT(*)::int FROM tags) AS total_tags;
    `;

    // 4. Activity per day (last 14 days)
    const usersPerDayQuery = `
      SELECT TO_CHAR(DATE(created_at), 'YYYY-MM-DD') AS day, COUNT(*)::int AS count
      FROM users
      WHERE created_at >= CURRENT_DATE - INTERVAL '13 days'
      GROUP BY DATE(created_at)
      ORDER BY DATE(created_at) ASC;
    `;

    const linksPerDayQuery = `
      SELECT TO_CHAR(DATE(created_at), 'YYYY-MM-DD') AS day, COUNT(*)::int AS count
      FROM links
      WHERE created_at >= CURRENT_DATE - INTERVAL '13 days'
      GROUP BY DATE(created_at)
      ORDER BY DATE(created_at) ASC;
    `;

    const collectionsPerDayQuery = `
      SELECT TO_CHAR(DATE(created_at), 'YYYY-MM-DD') AS day, COUNT(*)::int AS count
      FROM collections
      WHERE created_at >= CURRENT_DATE - INTERVAL '13 days'
      GROUP BY DATE(created_at)
      ORDER BY DATE(created_at) ASC;
    `;

    // 5. Top 10 saved domains
    const topDomainsQuery = `
      SELECT domain, COUNT(*)::int AS count
      FROM links
      WHERE domain IS NOT NULL AND domain != '' AND domain != 'link'
      GROUP BY domain
      ORDER BY count DESC
      LIMIT 10;
    `;

    // Run independent aggregate queries in parallel
    const [
      userStatsRes,
      planStatsRes,
      contentStatsRes,
      usersPerDayRes,
      linksPerDayRes,
      collectionsPerDayRes,
      topDomainsRes,
    ] = await Promise.all([
      pool.query(userStatsQuery),
      pool.query(planStatsQuery),
      pool.query(contentStatsQuery),
      pool.query(usersPerDayQuery),
      pool.query(linksPerDayQuery),
      pool.query(collectionsPerDayQuery),
      pool.query(topDomainsQuery),
    ]);

    const u = userStatsRes.rows[0] || {};
    const p = planStatsRes.rows[0] || {};
    const c = contentStatsRes.rows[0] || {};

    const totalUsers = u.total_users || 0;
    const proUsers = p.pro_users || 0;
    const freeUsers = p.free_users || 0;
    const proRatio = totalUsers > 0 ? Number((proUsers / totalUsers).toFixed(4)) : 0;

    return {
      users: {
        total: totalUsers,
        active: u.active_users || 0,
        suspended: u.suspended_users || 0,
        banned: u.banned_users || 0,
        admins: u.admin_users || 0,
        superadmins: u.superadmin_users || 0,
        new24h: u.new_24h || 0,
        new7d: u.new_7d || 0,
        new30d: u.new_30d || 0,
      },
      plans: {
        free: freeUsers,
        pro: proUsers,
        proRatio,
      },
      content: {
        totalLinks: c.total_links || 0,
        totalCollections: c.total_collections || 0,
        totalSubcollections: c.total_subcollections || 0,
        totalTags: c.total_tags || 0,
      },
      activity: {
        newUsersByDay: usersPerDayRes.rows.map((r) => ({ date: r.day, count: r.count })),
        linksCreatedByDay: linksPerDayRes.rows.map((r) => ({ date: r.day, count: r.count })),
        collectionsCreatedByDay: collectionsPerDayRes.rows.map((r) => ({ date: r.day, count: r.count })),
      },
      domains: {
        topDomains: topDomainsRes.rows.map((r) => ({ domain: r.domain, count: r.count })),
      },
    };
  }

  /**
   * Returns paginated list of users with search, filtering, and content counters.
   */
  async getUsers(options: AdminUsersQueryOptions): Promise<AdminUsersListResult> {
    const pool = db.getPool();
    const limit = Math.min(Math.max(1, options.limit ?? 20), 100);
    const offset = Math.max(0, options.offset ?? 0);

    const conditions: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (options.q && options.q.trim()) {
      const queryPattern = `%${options.q.trim().toLowerCase()}%`;
      conditions.push(`(LOWER(u.name) LIKE $${paramIndex} OR LOWER(u.email) LIKE $${paramIndex})`);
      params.push(queryPattern);
      paramIndex++;
    }

    if (options.role) {
      conditions.push(`u.role = $${paramIndex}`);
      params.push(options.role);
      paramIndex++;
    }

    if (options.status) {
      conditions.push(`u.status = $${paramIndex}`);
      params.push(options.status);
      paramIndex++;
    }

    if (options.isPro !== undefined) {
      if (options.isPro) {
        conditions.push(`s.is_pro = TRUE`);
      } else {
        conditions.push(`(s.is_pro = FALSE OR s.is_pro IS NULL)`);
      }
    }

    // Cursor pagination support
    if (options.cursor) {
      try {
        const decoded = Buffer.from(options.cursor, 'base64url').toString('utf8');
        const [cCreatedAt, cId] = JSON.parse(decoded);
        if (cCreatedAt && cId) {
          conditions.push(`(u.created_at, u.id) < ($${paramIndex}, $${paramIndex + 1})`);
          params.push(cCreatedAt, cId);
          paramIndex += 2;
        }
      } catch {}
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // Total count matching filters
    const countSql = `
      SELECT COUNT(*)::int AS total
      FROM users u
      LEFT JOIN settings s ON s.user_id = u.id
      ${whereClause};
    `;
    const countRes = await pool.query(countSql, params);
    const total = countRes.rows[0]?.total || 0;

    // Users with correlated content counts
    const usersSql = `
      SELECT
        u.id,
        u.name,
        u.email,
        u.role,
        u.status,
        u.created_at,
        u.last_login_at,
        COALESCE(s.is_pro, FALSE) AS is_pro,
        (SELECT COUNT(*)::int FROM links l WHERE l.user_id = u.id) AS links_count,
        (SELECT COUNT(*)::int FROM collections c WHERE c.user_id = u.id AND c.parent_id IS NULL) AS collections_count,
        (SELECT COUNT(*)::int FROM collections c WHERE c.user_id = u.id AND c.parent_id IS NOT NULL) AS subcollections_count
      FROM users u
      LEFT JOIN settings s ON s.user_id = u.id
      ${whereClause}
      ORDER BY u.created_at DESC, u.id DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1};
    `;

    const queryParams = [...params, limit + 1, offset];
    const usersRes = await pool.query(usersSql, queryParams);

    const hasMore = usersRes.rows.length > limit;
    const rows = hasMore ? usersRes.rows.slice(0, limit) : usersRes.rows;

    let nextCursor: string | null = null;
    if (hasMore && rows.length > 0) {
      const lastRow = rows[rows.length - 1];
      nextCursor = Buffer.from(JSON.stringify([lastRow.created_at, lastRow.id])).toString('base64url');
    }

    const mappedUsers: AdminUserListItem[] = rows.map((r) => ({
      id: r.id,
      name: r.name,
      email: r.email,
      role: r.role,
      status: r.status,
      createdAt: new Date(r.created_at).toISOString(),
      lastLoginAt: r.last_login_at ? new Date(r.last_login_at).toISOString() : null,
      isPro: Boolean(r.is_pro),
      linksCount: r.links_count ?? 0,
      collectionsCount: r.collections_count ?? 0,
      subcollectionsCount: r.subcollections_count ?? 0,
    }));

    return {
      users: mappedUsers,
      total,
      limit,
      offset,
      hasMore,
      nextCursor,
    };
  }

  /**
   * Returns complete details and aggregated statistics for a specific user.
   */
  async getUserDetails(userId: string): Promise<AdminUserDetailsResult | null> {
    const pool = db.getPool();

    // 1. User & Settings
    const userRes = await pool.query(
      `SELECT
        u.id, u.name, u.email, u.role, u.status, u.created_at, u.updated_at, u.last_login_at,
        s.is_pro, s.is_manual_pro, s.locale, s.theme, s.country, s.haptic_feedback, s.reminders
       FROM users u
       LEFT JOIN settings s ON s.user_id = u.id
       WHERE u.id = $1`,
      [userId]
    );

    if (userRes.rows.length === 0) {
      return null;
    }

    const u = userRes.rows[0];

    // 2. Stats
    const statsRes = await pool.query(
      `SELECT
        (SELECT COUNT(*)::int FROM links WHERE user_id = $1) AS total_links,
        (SELECT COUNT(*)::int FROM collections WHERE user_id = $1 AND parent_id IS NULL) AS total_collections,
        (SELECT COUNT(*)::int FROM collections WHERE user_id = $1 AND parent_id IS NOT NULL) AS total_subcollections,
        (SELECT COUNT(*)::int FROM tags WHERE user_id = $1) AS total_tags,
        (SELECT COUNT(*)::int FROM links WHERE user_id = $1 AND is_pinned = TRUE) AS pinned_links,
        (SELECT COUNT(*)::int FROM links WHERE user_id = $1 AND is_video = TRUE) AS video_links,
        (SELECT COUNT(*)::int FROM links WHERE user_id = $1 AND is_saving = TRUE) AS saving_links,
        (SELECT COUNT(*)::int FROM links WHERE user_id = $1 AND is_new = TRUE) AS new_links;`,
      [userId]
    );
    const s = statsRes.rows[0] || {};

    // 3. User collections summary
    const collectionsRes = await pool.query(
      `SELECT
        c.id, c.name, c.icon, c.color, c.parent_id, c.created_at,
        (SELECT COUNT(*)::int FROM links l WHERE l.collection_id = c.id) AS link_count
       FROM collections c
       WHERE c.user_id = $1
       ORDER BY c.created_at DESC`,
      [userId]
    );

    // 4. User sessions summary
    const sessionsRes = await pool.query(
      `SELECT
        COUNT(*) FILTER (WHERE revoked = FALSE AND expires_at > NOW())::int AS active_count,
        (SELECT json_build_object('ipAddress', ip_address, 'userAgent', user_agent, 'createdAt', created_at, 'lastUsedAt', last_used_at)
         FROM user_sessions
         WHERE user_id = $1
         ORDER BY last_used_at DESC
         LIMIT 1) AS latest_session
       FROM user_sessions
       WHERE user_id = $1;`,
      [userId]
    );
    const sess = sessionsRes.rows[0] || {};

    // 5. Recent audit logs concerning this user
    const auditRes = await pool.query(
      `SELECT
        l.id, l.action, l.admin_id, l.details, l.created_at,
        a.name AS admin_name, a.email AS admin_email
       FROM admin_audit_logs l
       LEFT JOIN users a ON a.id = l.admin_id
       WHERE l.target_id = $1
       ORDER BY l.created_at DESC
       LIMIT 10;`,
      [userId]
    );

    return {
      user: {
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        status: u.status,
        createdAt: new Date(u.created_at).toISOString(),
        updatedAt: new Date(u.updated_at).toISOString(),
        lastLoginAt: u.last_login_at ? new Date(u.last_login_at).toISOString() : null,
      },
      plan: {
        isPro: Boolean(u.is_pro),
        isManualPro: Boolean(u.is_manual_pro),
        locale: u.locale || 'pt-BR',
        theme: u.theme || 'cozy',
        country: u.country || 'BR',
        hapticFeedback: u.haptic_feedback !== false,
        reminders: Boolean(u.reminders),
      },
      stats: {
        linksCount: s.total_links || 0,
        collectionsCount: s.total_collections || 0,
        subcollectionsCount: s.total_subcollections || 0,
        tagsCount: s.total_tags || 0,
        pinnedLinksCount: s.pinned_links || 0,
        videoLinksCount: s.video_links || 0,
        savingLinksCount: s.saving_links || 0,
        newLinksCount: s.new_links || 0,
      },
      collections: collectionsRes.rows.map((c) => ({
        id: c.id,
        name: c.name,
        icon: c.icon,
        color: c.color,
        parentId: c.parent_id || undefined,
        createdAt: new Date(c.created_at).toISOString(),
        linkCount: c.link_count || 0,
      })),
      sessions: {
        activeSessionsCount: sess.active_count || 0,
        latestSession: sess.latest_session || null,
      },
      recentAuditLogs: auditRes.rows.map((al) => ({
        id: al.id,
        action: al.action,
        adminId: al.admin_id,
        adminName: al.admin_name,
        adminEmail: al.admin_email,
        details: al.details,
        createdAt: new Date(al.created_at).toISOString(),
      })),
    };
  }

  /**
   * Updates user subscription plan (Free <-> Pro) with verification, transaction and audit log.
   */
  async updateUserPlan(params: {
    userId: string;
    isPro: boolean;
    adminId: string;
    reason?: string;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<{ success: boolean; previousPlan: 'free' | 'pro'; newPlan: 'free' | 'pro' }> {
    const pool = db.getPool();
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      // 1. Verify user exists
      const userCheck = await client.query('SELECT id, email FROM users WHERE id = $1', [params.userId]);
      if (userCheck.rows.length === 0) {
        throw new Error('Usuário não encontrado.');
      }

      // 2. Fetch current plan
      const settingsCheck = await client.query('SELECT is_pro, is_manual_pro FROM settings WHERE user_id = $1', [params.userId]);
      const currentIsPro = settingsCheck.rows.length > 0 ? Boolean(settingsCheck.rows[0].is_pro) : false;
      const previousPlan = currentIsPro ? 'pro' : 'free';

      // 3. Determine new is_pro and is_manual_pro values
      let targetIsPro: boolean;
      let targetIsManualPro: boolean;

      if (params.isPro) {
        // Promoting to Pro: grant administrative manual Pro
        targetIsManualPro = true;
        targetIsPro = true;
      } else {
        // Revoking manual pro: turn off manual flag
        targetIsManualPro = false;

        // Check if user has an active real Polar subscription
        const now = Date.now();
        const subRes = await client.query(
          `SELECT status, current_period_end FROM subscriptions 
           WHERE user_id = $1 
             AND NOT (polar_subscription_id LIKE 'manual_%')
           ORDER BY 
             CASE 
               WHEN status IN ('active', 'trialing') THEN 1
               WHEN status = 'canceled' THEN 2
               WHEN status = 'past_due' THEN 3
               ELSE 4
             END ASC,
             current_period_end DESC NULLS LAST
           LIMIT 1`,
          [params.userId]
        );

        let hasActiveRealSub = false;
        if (subRes.rows.length > 0) {
          const s = subRes.rows[0];
          const status = (s.status || '').toLowerCase();
          const periodEnd = s.current_period_end ? new Date(s.current_period_end).getTime() : null;
          const isPeriodEndInFuture = periodEnd ? periodEnd > now : false;

          if (status === 'active' || status === 'trialing' || ((status === 'canceled' || status === 'past_due') && isPeriodEndInFuture)) {
            hasActiveRealSub = true;
          }
        }

        // User remains Pro if they have an active real Polar subscription, otherwise Free
        targetIsPro = hasActiveRealSub;
      }

      const newPlan = targetIsPro ? 'pro' : 'free';

      // 4. Upsert settings table with is_manual_pro (never creates fake subscriptions!)
      await client.query(
        `INSERT INTO settings (user_id, is_pro, is_manual_pro)
         VALUES ($1, $2, $3)
         ON CONFLICT (user_id)
         DO UPDATE SET is_pro = $2, is_manual_pro = $3`,
        [params.userId, targetIsPro, targetIsManualPro]
      );

      // 5. Create immutable audit log
      const logId = `log_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
      const auditAction = params.isPro ? 'MANUAL_PRO_GRANTED' : 'MANUAL_PRO_REVOKED';
      await client.query(
        `INSERT INTO admin_audit_logs (id, admin_id, action, target_type, target_id, details, ip_address, user_agent, created_at)
         VALUES ($1, $2, $3, 'user', $4, $5, $6, $7, NOW())`,
        [
          logId,
          params.adminId,
          auditAction,
          params.userId,
          JSON.stringify({
            previous_plan: previousPlan,
            new_plan: newPlan,
            is_manual_pro: targetIsManualPro,
            action: auditAction,
            reason: params.reason || null,
            user_email: userCheck.rows[0].email,
          }),
          params.ipAddress || null,
          params.userAgent || null,
        ]
      );

      await client.query('COMMIT');
      return { success: true, previousPlan, newPlan };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Updates user account status (active, suspended, banned).
   * Validates safety rules:
   * - Admin cannot suspend or ban themselves.
   * - Normal admin cannot suspend or ban a superadmin.
   * - Automatically revokes all active sessions when status is not active.
   */
  async updateUserStatus(params: {
    userId: string;
    status: 'active' | 'suspended' | 'banned';
    adminId: string;
    adminRole: 'admin' | 'superadmin';
    reason?: string;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<{ success: boolean; previousStatus: string; newStatus: string }> {
    const pool = db.getPool();
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      // Safety rule 1: Admin cannot suspend/ban themselves
      if (params.userId === params.adminId) {
        throw new Error('Operação negada: Um administrador não pode alterar o status de sua própria conta.');
      }

      // Safety rule 2: Check target user existence and role
      const targetUser = await client.query('SELECT id, email, role, status FROM users WHERE id = $1', [params.userId]);
      if (targetUser.rows.length === 0) {
        throw new Error('Usuário não encontrado.');
      }

      const target = targetUser.rows[0];

      // Safety rule 3: Normal admin cannot suspend or ban a superadmin
      if (target.role === 'superadmin' && params.adminRole !== 'superadmin') {
        throw new Error('Operação negada: Somente um Superadministrador pode alterar o status de outro Superadministrador.');
      }

      const previousStatus = target.status;
      const newStatus = params.status;

      // Update status
      await client.query('UPDATE users SET status = $1, updated_at = NOW() WHERE id = $2', [newStatus, params.userId]);

      // If account suspended or banned, immediately revoke all active sessions
      let revokedCount = 0;
      if (newStatus !== 'active') {
        const revokeRes = await client.query(
          'UPDATE user_sessions SET revoked = TRUE WHERE user_id = $1 AND revoked = FALSE',
          [params.userId]
        );
        revokedCount = revokeRes.rowCount || 0;
      }

      // Create immutable audit log
      const logId = `log_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
      await client.query(
        `INSERT INTO admin_audit_logs (id, admin_id, action, target_type, target_id, details, ip_address, user_agent, created_at)
         VALUES ($1, $2, 'UPDATE_USER_STATUS', 'user', $3, $4, $5, $6, NOW())`,
        [
          logId,
          params.adminId,
          params.userId,
          JSON.stringify({
            previous_status: previousStatus,
            new_status: newStatus,
            user_email: target.email,
            reason: params.reason || 'Alteração administrativa de status',
            sessions_revoked: revokedCount,
          }),
          params.ipAddress || null,
          params.userAgent || null,
        ]
      );

      await client.query('COMMIT');
      return { success: true, previousStatus, newStatus };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Updates user role (user, admin, superadmin).
   * Strict Superadmin privileges only.
   */
  async updateUserRole(params: {
    userId: string;
    role: 'user' | 'admin' | 'superadmin';
    adminId: string;
    reason?: string;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<{ success: boolean; previousRole: string; newRole: string }> {
    const pool = db.getPool();
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      const targetRes = await client.query('SELECT id, email, role FROM users WHERE id = $1', [params.userId]);
      if (targetRes.rows.length === 0) {
        throw new Error('Usuário não encontrado.');
      }

      const target = targetRes.rows[0];
      const previousRole = target.role;
      const newRole = params.role;

      // Safety rule: Prevent removing the last superadmin
      if (previousRole === 'superadmin' && newRole !== 'superadmin') {
        const superadminsCountRes = await client.query(
          "SELECT COUNT(*)::int AS count FROM users WHERE role = 'superadmin' AND status = 'active'"
        );
        const count = superadminsCountRes.rows[0]?.count || 0;
        if (count <= 1) {
          throw new Error('Operação negada: Não é possível remover o único Superadministrador ativo do sistema.');
        }
      }

      // Update role
      await client.query('UPDATE users SET role = $1, updated_at = NOW() WHERE id = $2', [newRole, params.userId]);

      // Create audit log
      const logId = `log_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
      const action = newRole === 'superadmin' && previousRole !== 'superadmin' ? 'PROMOTE_SUPERADMIN' : 'UPDATE_USER_ROLE';
      await client.query(
        `INSERT INTO admin_audit_logs (id, admin_id, action, target_type, target_id, details, ip_address, user_agent, created_at)
         VALUES ($1, $2, $3, 'user', $4, $5, $6, $7, NOW())`,
        [
          logId,
          params.adminId,
          action,
          params.userId,
          JSON.stringify({
            previous_role: previousRole,
            new_role: newRole,
            user_email: target.email,
            reason: params.reason || 'Alteração administrativa de role',
          }),
          params.ipAddress || null,
          params.userAgent || null,
        ]
      );

      await client.query('COMMIT');
      return { success: true, previousRole, newRole };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Retrieves paginated audit logs with administrative filtering.
   */
  async getAuditLogs(options: AdminAuditLogsQueryOptions): Promise<AdminAuditLogsResult> {
    const pool = db.getPool();
    const limit = Math.min(Math.max(1, options.limit ?? 25), 100);
    const offset = Math.max(0, options.offset ?? 0);

    const conditions: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (options.adminId) {
      conditions.push(`l.admin_id = $${paramIndex}`);
      params.push(options.adminId);
      paramIndex++;
    }

    if (options.action) {
      conditions.push(`l.action = $${paramIndex}`);
      params.push(options.action);
      paramIndex++;
    }

    if (options.targetType) {
      conditions.push(`l.target_type = $${paramIndex}`);
      params.push(options.targetType);
      paramIndex++;
    }

    if (options.targetId) {
      conditions.push(`l.target_id = $${paramIndex}`);
      params.push(options.targetId);
      paramIndex++;
    }

    if (options.startDate) {
      conditions.push(`l.created_at >= $${paramIndex}`);
      params.push(new Date(options.startDate));
      paramIndex++;
    }

    if (options.endDate) {
      conditions.push(`l.created_at <= $${paramIndex}`);
      params.push(new Date(options.endDate));
      paramIndex++;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countSql = `SELECT COUNT(*)::int AS total FROM admin_audit_logs l ${whereClause};`;
    const countRes = await pool.query(countSql, params);
    const total = countRes.rows[0]?.total || 0;

    const logsSql = `
      SELECT
        l.id,
        l.admin_id,
        l.action,
        l.target_type,
        l.target_id,
        l.details,
        l.ip_address,
        l.user_agent,
        l.created_at,
        a.name AS admin_name,
        a.email AS admin_email
      FROM admin_audit_logs l
      LEFT JOIN users a ON a.id = l.admin_id
      ${whereClause}
      ORDER BY l.created_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1};
    `;

    const queryParams = [...params, limit + 1, offset];
    const logsRes = await pool.query(logsSql, queryParams);

    const hasMore = logsRes.rows.length > limit;
    const rows = hasMore ? logsRes.rows.slice(0, limit) : logsRes.rows;

    const logs = rows.map((r) => ({
      id: r.id,
      adminId: r.admin_id,
      adminName: r.admin_name,
      adminEmail: r.admin_email,
      action: r.action,
      targetType: r.target_type,
      targetId: r.target_id,
      details: r.details,
      ipAddress: r.ip_address,
      userAgent: r.user_agent,
      createdAt: new Date(r.created_at).toISOString(),
    }));

    return {
      logs,
      total,
      limit,
      offset,
      hasMore,
    };
  }

  /**
   * Returns system health, resource consumption, and non-blocking database diagnostics.
   */
  async getSystemHealth() {
    const pool = db.getPool();

    // Measure real database ping latency
    const pingStart = Date.now();
    await pool.query('SELECT 1');
    const pingMs = Date.now() - pingStart;

    // Safe table row counts
    const countsRes = await pool.query(`
      SELECT
        (SELECT COUNT(*)::int FROM users) AS users,
        (SELECT COUNT(*)::int FROM links) AS links,
        (SELECT COUNT(*)::int FROM links WHERE is_flagged = TRUE) AS flagged_links,
        (SELECT COUNT(*)::int FROM links WHERE deleted_at IS NOT NULL) AS deleted_links,
        (SELECT COUNT(*)::int FROM collections) AS collections,
        (SELECT COUNT(*)::int FROM tags) AS tags,
        (SELECT COUNT(*)::int FROM user_sessions) AS sessions,
        (SELECT COUNT(*)::int FROM admin_audit_logs) AS audit_logs,
        (SELECT COUNT(*)::int FROM domain_blacklist) AS domain_blacklist;
    `);
    const counts = countsRes.rows[0] || {};

    const poolStats = db.getPoolStats();
    const memory = process.memoryUsage();
    const httpMetrics = metricsCollector.getMetrics();

    return {
      node: {
        uptimeSeconds: Math.floor(process.uptime()),
        nodeVersion: process.version,
        environment: process.env.NODE_ENV || 'development',
        memory: {
          rssMb: Math.round((memory.rss / 1024 / 1024) * 100) / 100,
          heapTotalMb: Math.round((memory.heapTotal / 1024 / 1024) * 100) / 100,
          heapUsedMb: Math.round((memory.heapUsed / 1024 / 1024) * 100) / 100,
        },
      },
      postgres: {
        status: pingMs < 1000 ? 'healthy' : 'degraded',
        pingLatencyMs: pingMs,
        pool: {
          totalConnections: poolStats.totalCount,
          idleConnections: poolStats.idleCount,
          waitingRequests: poolStats.waitingCount,
          isPooled: poolStats.isPooled,
        },
        tableRowCounts: {
          users: counts.users || 0,
          links: counts.links || 0,
          flaggedLinks: counts.flagged_links || 0,
          deletedLinks: counts.deleted_links || 0,
          collections: counts.collections || 0,
          tags: counts.tags || 0,
          userSessions: counts.sessions || 0,
          auditLogs: counts.audit_logs || 0,
          domainBlacklist: counts.domain_blacklist || 0,
        },
      },
      httpMetrics,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Retrieves content links with author information, moderation flags and soft-delete filters.
   */
  async getContentLinks(options: {
    q?: string;
    isFlagged?: boolean;
    isDeleted?: boolean;
    domain?: string;
    userId?: string;
    limit?: number;
    offset?: number;
  }) {
    const pool = db.getPool();
    const limit = Math.min(Math.max(1, options.limit || 20), 100);
    const offset = Math.max(0, options.offset || 0);

    const whereConditions: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (options.userId) {
      whereConditions.push(`l.user_id = $${paramIndex++}`);
      params.push(options.userId);
    }

    if (options.domain) {
      whereConditions.push(`LOWER(l.domain) = LOWER($${paramIndex++})`);
      params.push(options.domain.trim());
    }

    if (options.isFlagged !== undefined) {
      whereConditions.push(`l.is_flagged = $${paramIndex++}`);
      params.push(options.isFlagged);
    }

    if (options.isDeleted !== undefined) {
      if (options.isDeleted) {
        whereConditions.push(`l.deleted_at IS NOT NULL`);
      } else {
        whereConditions.push(`l.deleted_at IS NULL`);
      }
    }

    if (options.q && options.q.trim()) {
      const search = `%${options.q.trim().toLowerCase()}%`;
      whereConditions.push(`(
        LOWER(l.title) LIKE $${paramIndex} OR
        LOWER(l.url) LIKE $${paramIndex} OR
        LOWER(l.domain) LIKE $${paramIndex} OR
        LOWER(u.name) LIKE $${paramIndex} OR
        LOWER(u.email) LIKE $${paramIndex}
      )`);
      params.push(search);
      paramIndex++;
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    const countSql = `
      SELECT COUNT(*)::int AS total
      FROM links l
      LEFT JOIN users u ON u.id = l.user_id
      ${whereClause};
    `;
    const countRes = await pool.query(countSql, params);
    const total = countRes.rows[0]?.total || 0;

    const dataSql = `
      SELECT
        l.id,
        l.user_id,
        l.url,
        l.title,
        l.description,
        l.image_url,
        l.favicon,
        l.domain,
        l.collection_id,
        l.tags,
        l.is_pinned,
        l.is_flagged,
        l.flag_reason,
        l.deleted_at,
        l.created_at,
        l.updated_at,
        u.name AS owner_name,
        u.email AS owner_email
      FROM links l
      LEFT JOIN users u ON u.id = l.user_id
      ${whereClause}
      ORDER BY l.created_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1};
    `;

    const dataRes = await pool.query(dataSql, [...params, limit + 1, offset]);
    const hasMore = dataRes.rows.length > limit;
    const rows = hasMore ? dataRes.rows.slice(0, limit) : dataRes.rows;

    const links = rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      url: r.url,
      title: r.title,
      description: r.description || '',
      imageUrl: r.image_url || undefined,
      favicon: r.favicon || undefined,
      domain: r.domain || 'link',
      collectionId: r.collection_id || undefined,
      tags: Array.isArray(r.tags) ? r.tags : [],
      isPinned: Boolean(r.is_pinned),
      isFlagged: Boolean(r.is_flagged),
      flagReason: r.flag_reason || undefined,
      deletedAt: r.deleted_at ? new Date(r.deleted_at).toISOString() : undefined,
      createdAt: new Date(r.created_at).toISOString(),
      updatedAt: new Date(r.updated_at).toISOString(),
      owner: {
        id: r.user_id,
        name: r.owner_name || 'Usuário Desconhecido',
        email: r.owner_email || '—',
      },
    }));

    return {
      links,
      total,
      limit,
      offset,
      hasMore,
    };
  }

  /**
   * Flags or unflags a link with mandatory audit logging.
   */
  async flagLink(params: {
    linkId: string;
    flagged: boolean;
    reason?: string;
    adminId: string;
    ipAddress?: string;
    userAgent?: string;
  }) {
    const pool = db.getPool();
    const linkRes = await pool.query(
      'SELECT l.id, l.user_id, l.title, l.url, l.is_flagged, u.email AS owner_email FROM links l LEFT JOIN users u ON u.id = l.user_id WHERE l.id = $1',
      [params.linkId]
    );

    if (linkRes.rows.length === 0) {
      throw new Error('Link não encontrado.');
    }

    const link = linkRes.rows[0];
    const previousFlagged = Boolean(link.is_flagged);
    const newFlagged = params.flagged;
    const cleanReason = params.reason ? params.reason.trim() : null;

    await pool.query(
      'UPDATE links SET is_flagged = $1, flag_reason = $2, updated_at = NOW() WHERE id = $3',
      [newFlagged, newFlagged ? cleanReason : null, params.linkId]
    );

    const logId = `log_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    const action = newFlagged ? 'FLAG_LINK' : 'UNFLAG_LINK';

    await pool.query(
      `INSERT INTO admin_audit_logs (id, admin_id, action, target_type, target_id, details, ip_address, user_agent, created_at)
       VALUES ($1, $2, $3, 'link', $4, $5, $6, $7, NOW())`,
      [
        logId,
        params.adminId,
        action,
        params.linkId,
        JSON.stringify({
          link_id: params.linkId,
          title: link.title,
          url: link.url,
          owner_id: link.user_id,
          owner_email: link.owner_email,
          previous_flagged: previousFlagged,
          new_flagged: newFlagged,
          reason: cleanReason || (newFlagged ? 'Sinalização administrativa' : 'Remoção de sinalização'),
        }),
        params.ipAddress || null,
        params.userAgent || null,
      ]
    );

    return {
      success: true,
      linkId: params.linkId,
      isFlagged: newFlagged,
      flagReason: newFlagged ? cleanReason : undefined,
    };
  }

  /**
   * Soft deletes a link, removing it from end-user view while preserving database integrity.
   */
  async softDeleteLink(params: {
    linkId: string;
    reason?: string;
    adminId: string;
    ipAddress?: string;
    userAgent?: string;
  }) {
    const pool = db.getPool();
    const linkRes = await pool.query(
      'SELECT l.id, l.user_id, l.title, l.url, l.deleted_at, u.email AS owner_email FROM links l LEFT JOIN users u ON u.id = l.user_id WHERE l.id = $1',
      [params.linkId]
    );

    if (linkRes.rows.length === 0) {
      throw new Error('Link não encontrado.');
    }

    const link = linkRes.rows[0];
    if (link.deleted_at) {
      return { success: true, linkId: params.linkId, alreadyDeleted: true };
    }

    await pool.query('UPDATE links SET deleted_at = NOW(), updated_at = NOW() WHERE id = $1', [params.linkId]);

    const logId = `log_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    await pool.query(
      `INSERT INTO admin_audit_logs (id, admin_id, action, target_type, target_id, details, ip_address, user_agent, created_at)
       VALUES ($1, $2, 'SOFT_DELETE_LINK', 'link', $3, $4, $5, $6, NOW())`,
      [
        logId,
        params.adminId,
        params.linkId,
        JSON.stringify({
          link_id: params.linkId,
          title: link.title,
          url: link.url,
          owner_id: link.user_id,
          owner_email: link.owner_email,
          reason: params.reason ? params.reason.trim() : 'Exclusão lógica administrativa',
        }),
        params.ipAddress || null,
        params.userAgent || null,
      ]
    );

    return { success: true, linkId: params.linkId, deletedAt: new Date().toISOString() };
  }

  /**
   * Restores a soft-deleted link back into normal visibility.
   */
  async restoreLink(params: {
    linkId: string;
    reason?: string;
    adminId: string;
    ipAddress?: string;
    userAgent?: string;
  }) {
    const pool = db.getPool();
    const linkRes = await pool.query(
      'SELECT l.id, l.user_id, l.title, l.url, l.deleted_at, u.email AS owner_email FROM links l LEFT JOIN users u ON u.id = l.user_id WHERE l.id = $1',
      [params.linkId]
    );

    if (linkRes.rows.length === 0) {
      throw new Error('Link não encontrado.');
    }

    const link = linkRes.rows[0];

    await pool.query('UPDATE links SET deleted_at = NULL, updated_at = NOW() WHERE id = $1', [params.linkId]);

    const logId = `log_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    await pool.query(
      `INSERT INTO admin_audit_logs (id, admin_id, action, target_type, target_id, details, ip_address, user_agent, created_at)
       VALUES ($1, $2, 'RESTORE_LINK', 'link', $3, $4, $5, $6, NOW())`,
      [
        logId,
        params.adminId,
        params.linkId,
        JSON.stringify({
          link_id: params.linkId,
          title: link.title,
          url: link.url,
          owner_id: link.user_id,
          owner_email: link.owner_email,
          reason: params.reason ? params.reason.trim() : 'Restauração administrativa de link',
        }),
        params.ipAddress || null,
        params.userAgent || null,
      ]
    );

    return { success: true, linkId: params.linkId };
  }

  /**
   * Normalizes domain name by trimming, lowercasing, and removing scheme, path, query and www.
   */
  normalizeDomain(rawDomain: string): string {
    if (!rawDomain || typeof rawDomain !== 'string') return '';
    let domain = rawDomain.trim().toLowerCase();
    domain = domain.replace(/^(?:https?:\/\/)?/i, '');
    domain = domain.split('/')[0];
    domain = domain.split('?')[0];
    domain = domain.split('#')[0];
    domain = domain.replace(/^www\./i, '');
    domain = domain.split(':')[0];
    return domain.trim();
  }

  /**
   * Lists all blacklisted domains.
   */
  async getDomainBlacklist() {
    const pool = db.getPool();
    const res = await pool.query(`
      SELECT 
        b.id,
        b.domain,
        b.reason,
        b.created_by,
        b.created_at,
        b.updated_at,
        u.name AS created_by_name,
        u.email AS created_by_email
      FROM domain_blacklist b
      LEFT JOIN users u ON u.id = b.created_by
      ORDER BY b.created_at DESC;
    `);

    return res.rows.map((r) => ({
      id: r.id,
      domain: r.domain,
      reason: r.reason || '',
      createdBy: r.created_by,
      createdByName: r.created_by_name || 'Administrador',
      createdByEmail: r.created_by_email || '—',
      createdAt: new Date(r.created_at).toISOString(),
      updatedAt: new Date(r.updated_at).toISOString(),
    }));
  }

  /**
   * Adds domain to blacklist with normalization, duplicate check and audit log.
   */
  async addDomainToBlacklist(params: {
    domain: string;
    reason?: string;
    adminId: string;
    ipAddress?: string;
    userAgent?: string;
  }) {
    const pool = db.getPool();
    const normalized = this.normalizeDomain(params.domain);

    if (!normalized || !normalized.includes('.')) {
      throw new Error('Domínio inválido. Forneça um domínio válido (ex: exemplo.com).');
    }

    const existsCheck = await pool.query('SELECT id FROM domain_blacklist WHERE domain = $1', [normalized]);
    if (existsCheck.rows.length > 0) {
      throw new Error(`O domínio "${normalized}" já está cadastrado na blacklist.`);
    }

    const id = `blk_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    const reason = params.reason ? params.reason.trim() : 'Bloqueio administrativo';

    await pool.query(
      `INSERT INTO domain_blacklist (id, domain, reason, created_by, created_at, updated_at)
       VALUES ($1, $2, $3, $4, NOW(), NOW())`,
      [id, normalized, reason, params.adminId]
    );

    const logId = `log_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    await pool.query(
      `INSERT INTO admin_audit_logs (id, admin_id, action, target_type, target_id, details, ip_address, user_agent, created_at)
       VALUES ($1, $2, 'ADD_DOMAIN_BLACKLIST', 'domain', $3, $4, $5, $6, NOW())`,
      [
        logId,
        params.adminId,
        id,
        JSON.stringify({ domain: normalized, reason }),
        params.ipAddress || null,
        params.userAgent || null,
      ]
    );

    return {
      id,
      domain: normalized,
      reason,
      createdAt: new Date().toISOString(),
    };
  }

  /**
   * Removes domain from blacklist with audit log.
   */
  async removeDomainFromBlacklist(params: {
    id: string;
    adminId: string;
    ipAddress?: string;
    userAgent?: string;
  }) {
    const pool = db.getPool();
    const check = await pool.query('SELECT id, domain, reason FROM domain_blacklist WHERE id = $1', [params.id]);
    if (check.rows.length === 0) {
      throw new Error('Registro de blacklist não encontrado.');
    }

    const record = check.rows[0];
    await pool.query('DELETE FROM domain_blacklist WHERE id = $1', [params.id]);

    const logId = `log_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    await pool.query(
      `INSERT INTO admin_audit_logs (id, admin_id, action, target_type, target_id, details, ip_address, user_agent, created_at)
       VALUES ($1, $2, 'REMOVE_DOMAIN_BLACKLIST', 'domain', $3, $4, $5, $6, NOW())`,
      [
        logId,
        params.adminId,
        params.id,
        JSON.stringify({ domain: record.domain, reason: record.reason }),
        params.ipAddress || null,
        params.userAgent || null,
      ]
    );

    return { success: true, removedDomain: record.domain };
  }

  /**
   * Get paginated feedbacks with search and status filters for admin.
   */
  async getFeedbacks(options: { q?: string; status?: string; origin?: string; limit?: number; offset?: number }) {
    const pool = db.getPool();
    const limit = options.limit || 20;
    const offset = options.offset || 0;
    let query = `
      SELECT f.*, 
             COALESCE(u.name, f.visitor_name, 'Visitante Landing Page') AS user_name,
             COALESCE(u.email, f.visitor_email, '') AS user_email,
             (SELECT m.message FROM feedback_messages m WHERE m.feedback_id = f.id ORDER BY m.created_at DESC LIMIT 1) AS last_message,
             (CASE WHEN f.admin_last_read_at IS NULL OR f.admin_last_read_at < f.last_message_at THEN true ELSE false END) AS has_unread
      FROM feedbacks f
      LEFT JOIN users u ON f.user_id = u.id
      WHERE 1=1
    `;
    let countQuery = `
      SELECT COUNT(f.id)::int AS total
      FROM feedbacks f
      LEFT JOIN users u ON f.user_id = u.id
      WHERE 1=1
    `;
    const params: any[] = [];
    let idx = 1;

    if (options.status) {
      const cond = ` AND f.status = $${idx++}`;
      query += cond;
      countQuery += cond;
      params.push(options.status);
    }

    if (options.origin) {
      const cond = ` AND f.origin = $${idx++}`;
      query += cond;
      countQuery += cond;
      params.push(options.origin);
    }

    if (options.q) {
      const q = `%${options.q.toLowerCase()}%`;
      const cond = ` AND (LOWER(COALESCE(u.name, f.visitor_name, '')) LIKE $${idx} OR LOWER(COALESCE(u.email, f.visitor_email, '')) LIKE $${idx} OR EXISTS (SELECT 1 FROM feedback_messages m WHERE m.feedback_id = f.id AND LOWER(m.message) LIKE $${idx}))`;
      query += cond;
      countQuery += cond;
      params.push(q);
      idx++;
    }

    // Count query
    const countRes = await pool.query(countQuery, params);
    const total = countRes.rows[0]?.total || 0;

    // Unread count
    const unreadRes = await pool.query(`SELECT COUNT(*)::int AS unread FROM feedbacks WHERE admin_last_read_at IS NULL OR admin_last_read_at < last_message_at`);
    const unreadTotal = unreadRes.rows[0]?.unread || 0;

    query += ` ORDER BY f.last_message_at DESC LIMIT $${idx++} OFFSET $${idx++}`;
    params.push(limit, offset);

    const res = await pool.query(query, params);

    return {
      feedbacks: res.rows.map(r => ({
        id: r.id,
        userId: r.user_id,
        userName: r.user_name,
        userEmail: r.user_email,
        origin: (r.origin || 'APP') as 'APP' | 'LANDING_PAGE',
        visitorName: r.visitor_name || null,
        visitorEmail: r.visitor_email || null,
        status: r.status,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
        lastMessageAt: r.last_message_at,
        adminLastReadAt: r.admin_last_read_at,
        userLastReadAt: r.user_last_read_at,
        lastMessage: r.last_message,
        hasUnread: r.has_unread,
      })),
      total,
      unreadTotal,
      limit,
      offset,
    };
  }

  /**
   * Get feedback details for admin, marks as read, and logs audit.
   */
  async getFeedbackDetails(params: { feedbackId: string; adminId: string; ipAddress?: string; userAgent?: string }) {
    const pool = db.getPool();
    const fbRes = await pool.query(
      `SELECT f.*, 
              COALESCE(u.name, f.visitor_name, 'Visitante Landing Page') AS user_name,
              COALESCE(u.email, f.visitor_email, '') AS user_email
       FROM feedbacks f
       LEFT JOIN users u ON f.user_id = u.id
       WHERE f.id = $1`,
      [params.feedbackId]
    );

    if (fbRes.rows.length === 0) {
      return null;
    }

    const fb = fbRes.rows[0];

    // Mark admin read
    await pool.query('UPDATE feedbacks SET admin_last_read_at = NOW(), updated_at = NOW() WHERE id = $1', [params.feedbackId]);

    const msgRes = await pool.query(
      'SELECT * FROM feedback_messages WHERE feedback_id = $1 ORDER BY created_at ASC',
      [params.feedbackId]
    );

    // Audit log
    const logId = `log_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    await pool.query(
      `INSERT INTO admin_audit_logs (id, admin_id, action, target_type, target_id, details, ip_address, user_agent, created_at)
       VALUES ($1, $2, 'VIEW_FEEDBACK', 'feedback', $3, $4, $5, $6, NOW())`,
      [
        logId,
        params.adminId,
        params.feedbackId,
        JSON.stringify({ user_email: fb.user_email, origin: fb.origin }),
        params.ipAddress || null,
        params.userAgent || null,
      ]
    );

    return {
      feedback: {
        id: fb.id,
        userId: fb.user_id,
        userName: fb.user_name,
        userEmail: fb.user_email,
        origin: (fb.origin || 'APP') as 'APP' | 'LANDING_PAGE',
        visitorName: fb.visitor_name || null,
        visitorEmail: fb.visitor_email || null,
        status: fb.status,
        createdAt: fb.created_at,
        updatedAt: fb.updated_at,
        lastMessageAt: fb.last_message_at,
        adminLastReadAt: fb.admin_last_read_at,
        userLastReadAt: fb.user_last_read_at,
      },
      messages: msgRes.rows.map(m => ({
        id: m.id,
        feedbackId: m.feedback_id,
        senderType: m.sender_type,
        senderId: m.sender_id,
        senderEmail: m.sender_email || null,
        message: m.message,
        createdAt: m.created_at,
      })),
    };
  }

  /**
   * Admin replies to a feedback in a transaction, updates feedback, creates notification, and logs audit.
   */
  async replyFeedback(params: { feedbackId: string; adminId: string; message: string; ipAddress?: string; userAgent?: string }) {
    const pool = db.getPool();
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const fbCheck = await client.query('SELECT * FROM feedbacks WHERE id = $1', [params.feedbackId]);
      if (fbCheck.rows.length === 0) {
        throw new Error('Feedback não encontrado.');
      }
      const fb = fbCheck.rows[0];

      const messageId = `msg_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
      const notifId = `notif_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
      const logId = `log_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;

      // 1. Insert admin message
      await client.query(
        `INSERT INTO feedback_messages (id, feedback_id, sender_type, sender_id, message, created_at)
         VALUES ($1, $2, 'admin', $3, $4, NOW())`,
        [messageId, params.feedbackId, params.adminId, params.message]
      );

      // 2. Update feedback
      await client.query(
        `UPDATE feedbacks SET last_message_at = NOW(), status = 'in_progress', updated_at = NOW() WHERE id = $1`,
        [params.feedbackId]
      );

      // 3. Create notification for registered user if user_id exists
      if (fb.user_id) {
        await client.query(
          `INSERT INTO notifications (id, user_id, type, feedback_id, title, message, created_at)
           VALUES ($1, $2, 'feedback_reply', $3, 'O Tucky respondeu seu feedback', 'Toque para ver a resposta', NOW())`,
          [notifId, fb.user_id, params.feedbackId]
        );
      }

      // 4. Audit log
      await client.query(
        `INSERT INTO admin_audit_logs (id, admin_id, action, target_type, target_id, details, ip_address, user_agent, created_at)
         VALUES ($1, $2, 'REPLY_FEEDBACK', 'feedback', $3, $4, $5, $6, NOW())`,
        [
          logId,
          params.adminId,
          params.feedbackId,
          JSON.stringify({ recipient_user_id: fb.user_id, visitor_email: fb.visitor_email, origin: fb.origin }),
          params.ipAddress || null,
          params.userAgent || null,
        ]
      );

      await client.query('COMMIT');
      return this.getFeedbackDetails({ feedbackId: params.feedbackId, adminId: params.adminId, ipAddress: params.ipAddress, userAgent: params.userAgent });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Retrieves real billing metrics and paginated subscription list from the subscriptions table
   */
  async getSubscriptionsBilling(options: {
    q?: string;
    status?: string;
    plan?: string;
    limit?: number;
    offset?: number;
  }): Promise<AdminBillingResult> {
    const limit = Math.min(Math.max(options.limit || 50, 1), 100);
    const offset = Math.max(options.offset || 0, 0);

    // 1. Real metrics calculated directly from subscriptions
    const metricsRes = await db.query(`
      SELECT 
        COUNT(*) AS total,
        COUNT(*) FILTER (WHERE status IN ('active', 'trialing')) AS active,
        COUNT(*) FILTER (WHERE status = 'active' AND plan = 'monthly') AS monthly,
        COUNT(*) FILTER (WHERE status = 'active' AND plan = 'annual') AS annual,
        COUNT(*) FILTER (WHERE status = 'trialing') AS trialing,
        COUNT(*) FILTER (WHERE status = 'past_due') AS past_due,
        COUNT(*) FILTER (WHERE status = 'canceled') AS canceled,
        COALESCE(SUM(CASE 
          WHEN status IN ('active', 'trialing') AND plan = 'monthly' THEN 16.99
          WHEN status IN ('active', 'trialing') AND plan = 'annual' THEN 119.99 / 12.0
          ELSE 0 
        END), 0) AS estimated_mrr_brl,
        COALESCE(SUM(CASE 
          WHEN status IN ('active', 'trialing') AND plan = 'monthly' THEN 13.99
          WHEN status IN ('active', 'trialing') AND plan = 'annual' THEN 119.99 / 12.0
          ELSE 0 
        END), 0) AS estimated_mrr_usd
      FROM subscriptions
      WHERE (provider IS NULL OR provider != 'paddle')
    `);

    const m = metricsRes.rows[0];

    // 2. Filtered list query
    const whereClauses: string[] = ["(s.provider IS NULL OR s.provider != 'paddle')"];
    const params: any[] = [];

    if (options.status) {
      params.push(options.status.toLowerCase());
      whereClauses.push(`LOWER(s.status) = $${params.length}`);
    }

    if (options.plan) {
      params.push(options.plan.toLowerCase());
      whereClauses.push(`LOWER(s.plan) = $${params.length}`);
    }

    if (options.q && options.q.trim()) {
      params.push(`%${options.q.trim()}%`);
      whereClauses.push(`(
        u.name ILIKE $${params.length} OR 
        u.email ILIKE $${params.length} OR 
        s.user_id ILIKE $${params.length} OR 
        s.polar_subscription_id ILIKE $${params.length} OR
        s.polar_customer_id ILIKE $${params.length} OR
        s.stripe_subscription_id ILIKE $${params.length} OR
        s.stripe_customer_id ILIKE $${params.length}
      )`);
    }

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const countRes = await db.query(
      `SELECT COUNT(*) FROM subscriptions s LEFT JOIN users u ON s.user_id = u.id ${whereSql}`,
      params
    );
    const total = parseInt(countRes.rows[0].count, 10);

    const listParams = [...params, limit, offset];
    const listRes = await db.query(
      `SELECT 
        s.id,
        s.user_id,
        COALESCE(u.name, 'Usuário') AS user_name,
        COALESCE(u.email, s.user_id) AS user_email,
        s.plan,
        s.status,
        s.currency,
        s.amount,
        s.recurring_interval,
        COALESCE(s.provider, 'stripe') AS provider,
        s.stripe_subscription_id,
        s.stripe_customer_id,
        s.stripe_price_id,
        s.polar_subscription_id,
        s.polar_customer_id,
        s.polar_product_id,
        s.current_period_start,
        s.current_period_end,
        s.cancel_at_period_end,
        s.canceled_at,
        s.created_at,
        s.updated_at
      FROM subscriptions s
      LEFT JOIN users u ON s.user_id = u.id
      ${whereSql}
      ORDER BY s.created_at DESC
      LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`,
      listParams
    );

    return {
      metrics: {
        totalSubscriptions: parseInt(m.total, 10) || 0,
        activeSubscriptions: parseInt(m.active, 10) || 0,
        monthlySubscriptions: parseInt(m.monthly, 10) || 0,
        annualSubscriptions: parseInt(m.annual, 10) || 0,
        trialingSubscriptions: parseInt(m.trialing, 10) || 0,
        pastDueSubscriptions: parseInt(m.past_due, 10) || 0,
        canceledSubscriptions: parseInt(m.canceled, 10) || 0,
        estimatedMrrBrl: Math.round(parseFloat(m.estimated_mrr_brl || '0') * 100) / 100,
        estimatedMrrUsd: Math.round(parseFloat(m.estimated_mrr_usd || '0') * 100) / 100,
      },
      subscriptions: listRes.rows.map((row) => ({
        id: row.id,
        userId: row.user_id,
        userName: row.user_name,
        userEmail: row.user_email,
        plan: row.plan === 'annual' ? 'annual' : 'monthly',
        status: row.status,
        currency: row.currency || 'BRL',
        amount: row.amount,
        recurringInterval: row.recurring_interval,
        provider: row.provider || 'stripe',
        stripeSubscriptionId: row.stripe_subscription_id,
        stripeCustomerId: row.stripe_customer_id,
        stripePriceId: row.stripe_price_id,
        polarSubscriptionId: row.polar_subscription_id,
        polarCustomerId: row.polar_customer_id,
        polarProductId: row.polar_product_id,
        currentPeriodStart: row.current_period_start ? new Date(row.current_period_start).toISOString() : null,
        currentPeriodEnd: row.current_period_end ? new Date(row.current_period_end).toISOString() : null,
        cancelAtPeriodEnd: Boolean(row.cancel_at_period_end),
        canceledAt: row.canceled_at ? new Date(row.canceled_at).toISOString() : null,
        createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
        updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
      })),
      total,
      limit,
      offset,
    };
  }
}

export interface AdminBillingResult {
  metrics: {
    totalSubscriptions: number;
    activeSubscriptions: number;
    monthlySubscriptions: number;
    annualSubscriptions: number;
    trialingSubscriptions: number;
    pastDueSubscriptions: number;
    canceledSubscriptions: number;
    estimatedMrrBrl: number;
    estimatedMrrUsd: number;
  };
  subscriptions: Array<{
    id: string;
    userId: string;
    userName: string;
    userEmail: string;
    plan: 'monthly' | 'annual';
    status: string;
    currency: string;
    amount: number | null;
    recurringInterval: string | null;
    provider?: string;
    stripeSubscriptionId?: string;
    stripeCustomerId?: string;
    stripePriceId?: string;
    paddleSubscriptionId?: string;
    paddleCustomerId?: string;
    paddlePriceId?: string;
    polarSubscriptionId: string;
    polarCustomerId: string;
    polarProductId: string;
    currentPeriodStart: string | null;
    currentPeriodEnd: string | null;
    cancelAtPeriodEnd: boolean;
    canceledAt: string | null;
    createdAt: string;
    updatedAt: string;
  }>;
  total: number;
  limit: number;
  offset: number;
}

export const adminService = new AdminService();
