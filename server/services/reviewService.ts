import { db } from '../db.js';
import crypto from 'crypto';

function sanitizeText(str: string): string {
  if (!str) return '';
  return str
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<[^>]+>/g, '')
    .trim();
}

export const reviewService = {
  async upsertReview(userId: string, data: { rating: number; review: string }) {
    const rating = Number(data.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      throw new Error('A nota (rating) deve ser um número inteiro entre 1 e 5.');
    }

    if (!data.review || typeof data.review !== 'string') {
      throw new Error('O texto da avaliação é obrigatório.');
    }

    const sanitized = sanitizeText(data.review);
    if (sanitized.length < 3) {
      throw new Error('A avaliação deve ter pelo menos 3 caracteres.');
    }
    if (sanitized.length > 1000) {
      throw new Error('A avaliação não pode exceder 1000 caracteres.');
    }

    const pool = db.getPool();
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      // Check existing review
      const existingRes = await client.query('SELECT * FROM user_reviews WHERE user_id = $1', [userId]);
      let reviewId: string;
      let isUpdate = false;

      if (existingRes.rows.length > 0) {
        reviewId = existingRes.rows[0].id;
        isUpdate = true;
        // Updating resets status to PENDING per requirement 9
        await client.query(
          `UPDATE user_reviews 
           SET rating = $1, review = $2, status = 'PENDING', updated_at = NOW() 
           WHERE id = $3`,
          [rating, sanitized, reviewId]
        );
      } else {
        reviewId = 'rev_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);
        await client.query(
          `INSERT INTO user_reviews (id, user_id, rating, review, status, created_at, updated_at) 
           VALUES ($1, $2, $3, $4, 'PENDING', NOW(), NOW())`,
          [reviewId, userId, rating, sanitized]
        );
      }

      await client.query('COMMIT');

      const updatedRes = await client.query('SELECT * FROM user_reviews WHERE id = $1', [reviewId]);
      return {
        success: true,
        isUpdate,
        review: {
          id: updatedRes.rows[0].id,
          rating: updatedRes.rows[0].rating,
          review: updatedRes.rows[0].review,
          status: updatedRes.rows[0].status,
          showOnLanding: updatedRes.rows[0].show_on_landing,
          showOnPlans: updatedRes.rows[0].show_on_plans,
          createdAt: updatedRes.rows[0].created_at,
          updatedAt: updatedRes.rows[0].updated_at,
        }
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async getUserReview(userId: string) {
    const res = await db.query('SELECT * FROM user_reviews WHERE user_id = $1', [userId]);
    if (res.rows.length === 0) return null;
    const r = res.rows[0];
    return {
      id: r.id,
      rating: r.rating,
      review: r.review,
      status: r.status,
      showOnLanding: r.show_on_landing,
      showOnPlans: r.show_on_plans,
      moderationNote: r.moderation_note || undefined,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      reviewedAt: r.reviewed_at || undefined,
    };
  },

  async getPublicReviews(placement?: 'landing' | 'plans') {
    let query = `
      SELECT DISTINCT ON (r.user_id) r.id, r.user_id, r.rating, r.review, r.created_at, u.name, u.avatar_url, u.bio 
      FROM user_reviews r 
      JOIN users u ON r.user_id = u.id 
      WHERE r.status = 'APPROVED'
    `;
    const params: any[] = [];

    if (placement === 'landing') {
      query += ` AND r.show_on_landing = TRUE`;
    } else if (placement === 'plans') {
      query += ` AND r.show_on_plans = TRUE`;
    } else {
      query += ` AND (r.show_on_landing = TRUE OR r.show_on_plans = TRUE)`;
    }

    query += ` ORDER BY r.user_id, r.created_at DESC LIMIT 50`;

    const res = await db.query(query, params);
    return res.rows.map(r => ({
      id: r.id,
      name: r.name || 'Usuário Tucky',
      avatarUrl: r.avatar_url || undefined,
      bio: r.bio || undefined,
      rating: r.rating,
      review: r.review,
      createdAt: r.created_at,
    }));
  },

  async getAdminReviews(options?: { status?: string; placement?: string; q?: string; limit?: number; offset?: number }) {
    const limit = options?.limit ? Math.min(Math.max(options.limit, 1), 100) : 25;
    const offset = options?.offset ? Math.max(options.offset, 0) : 0;

    let whereClauses: string[] = [];
    let params: any[] = [];
    let paramIdx = 1;

    if (options?.status) {
      whereClauses.push(`r.status = $${paramIdx++}`);
      params.push(options.status.toUpperCase());
    }

    if (options?.placement === 'landing') {
      whereClauses.push(`r.show_on_landing = TRUE`);
    } else if (options?.placement === 'plans') {
      whereClauses.push(`r.show_on_plans = TRUE`);
    }

    if (options?.q) {
      whereClauses.push(`(r.review ILIKE $${paramIdx} OR u.name ILIKE $${paramIdx} OR u.email ILIKE $${paramIdx})`);
      params.push(`%${options.q}%`);
      paramIdx++;
    }

    const whereStr = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const countRes = await db.query(
      `SELECT COUNT(*)::int AS total FROM user_reviews r JOIN users u ON r.user_id = u.id ${whereStr}`,
      params
    );
    const total = countRes.rows[0]?.total || 0;

    params.push(limit);
    params.push(offset);

    const listRes = await db.query(
      `SELECT r.*, u.name as user_name, u.email as user_email, u.avatar_url as user_avatar,
              adm.name as reviewer_name
       FROM user_reviews r 
       JOIN users u ON r.user_id = u.id 
       LEFT JOIN users adm ON r.reviewed_by = adm.id
       ${whereStr} 
       ORDER BY r.created_at DESC 
       LIMIT $${paramIdx++} OFFSET $${paramIdx++}`,
      params
    );

    return {
      reviews: listRes.rows.map(r => ({
        id: r.id,
        userId: r.user_id,
        userName: r.user_name,
        userEmail: r.user_email,
        userAvatar: r.user_avatar,
        rating: r.rating,
        review: r.review,
        status: r.status,
        showOnLanding: r.show_on_landing,
        showOnPlans: r.show_on_plans,
        moderationNote: r.moderation_note,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
        reviewedAt: r.reviewed_at,
        reviewedBy: r.reviewed_by,
        reviewerName: r.reviewer_name,
      })),
      total,
      limit,
      offset,
    };
  },

  async getAdminReviewById(id: string) {
    const res = await db.query(
      `SELECT r.*, u.name as user_name, u.email as user_email, u.avatar_url as user_avatar,
              adm.name as reviewer_name
       FROM user_reviews r 
       JOIN users u ON r.user_id = u.id 
       LEFT JOIN users adm ON r.reviewed_by = adm.id
       WHERE r.id = $1`,
      [id]
    );
    if (res.rows.length === 0) return null;
    const r = res.rows[0];
    return {
      id: r.id,
      userId: r.user_id,
      userName: r.user_name,
      userEmail: r.user_email,
      userAvatar: r.user_avatar,
      rating: r.rating,
      review: r.review,
      status: r.status,
      showOnLanding: r.show_on_landing,
      showOnPlans: r.show_on_plans,
      moderationNote: r.moderation_note,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      reviewedAt: r.reviewed_at,
      reviewedBy: r.reviewed_by,
      reviewerName: r.reviewer_name,
    };
  },

  async moderateReview(
    adminId: string,
    reviewId: string,
    data: {
      status?: 'PENDING' | 'APPROVED' | 'REJECTED';
      showOnLanding?: boolean;
      showOnPlans?: boolean;
      moderationNote?: string;
    },
    meta?: { ipAddress?: string; userAgent?: string }
  ) {
    const pool = db.getPool();
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      const currentRes = await client.query('SELECT * FROM user_reviews WHERE id = $1', [reviewId]);
      if (currentRes.rows.length === 0) {
        throw new Error('Avaliação não encontrada.');
      }
      const current = currentRes.rows[0];

      const newStatus = data.status ? data.status.toUpperCase() : current.status;
      if (!['PENDING', 'APPROVED', 'REJECTED'].includes(newStatus)) {
        throw new Error('Status inválido. Use PENDING, APPROVED ou REJECTED.');
      }

      const newLanding = data.showOnLanding !== undefined ? Boolean(data.showOnLanding) : current.show_on_landing;
      const newPlans = data.showOnPlans !== undefined ? Boolean(data.showOnPlans) : current.show_on_plans;
      const newNote = data.moderationNote !== undefined ? data.moderationNote : current.moderation_note;

      await client.query(
        `UPDATE user_reviews 
         SET status = $1, show_on_landing = $2, show_on_plans = $3, moderation_note = $4,
             reviewed_at = NOW(), reviewed_by = $5, updated_at = NOW()
         WHERE id = $6`,
        [newStatus, newLanding, newPlans, newNote, adminId, reviewId]
      );

      // Determine audit action
      let auditAction = 'REVIEW_UPDATED';
      if (current.status !== newStatus) {
        if (newStatus === 'APPROVED') auditAction = 'REVIEW_APPROVED';
        else if (newStatus === 'REJECTED') auditAction = 'REVIEW_REJECTED';
      } else if (current.show_on_landing !== newLanding || current.show_on_plans !== newPlans) {
        auditAction = newLanding || newPlans ? 'REVIEW_PUBLISHED' : 'REVIEW_UNPUBLISHED';
      }

      const auditId = 'aud_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);
      await client.query(
        `INSERT INTO admin_audit_logs (id, admin_id, action, target_type, target_id, details, ip_address, user_agent, created_at)
         VALUES ($1, $2, $3, 'REVIEW', $4, $5, $6, $7, NOW())`,
        [
          auditId,
          adminId,
          auditAction,
          reviewId,
          JSON.stringify({
            previousStatus: current.status,
            newStatus,
            previousLanding: current.show_on_landing,
            newLanding,
            previousPlans: current.show_on_plans,
            newPlans,
          }),
          meta?.ipAddress || null,
          meta?.userAgent || null,
        ]
      );

      await client.query('COMMIT');

      const updated = await this.getAdminReviewById(reviewId);
      return { success: true, review: updated };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
};
