import {
  AdminOverview,
  AdminUsersListResult,
  AdminUserDetails,
  AdminAuditLogsResult,
  AdminSystemHealth,
  AdminContentLinksResult,
  AdminContentLinkItem,
  DomainBlacklistItem,
  AdminFeedbacksResult,
  AdminFeedbackDetails,
  AdminBillingResult,
  AdminAnnouncementsResult,
  AdminAnnouncementItem,
  AdminAnnouncementRecipientsResult,
  AdminNotesCatalogResponse,
  AdminNoteBannerItem,
  AdminNoteThemeItem,
  NotesCatalogStatus,
  AdminMusicTracksResponse,
} from './types';
import { AuthUser, UserRole, UserAccountStatus, TuckyMusicTrack } from '../types';

const ADMIN_API_BASE = '/api/admin';

function getAdminHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };

  try {
    const authData = localStorage.getItem('tucky_auth_user');
    if (authData) {
      const user = JSON.parse(authData);
      if (user.token) {
        headers['Authorization'] = `Bearer ${user.token}`;
      }
      if (user.id) {
        headers['x-user-id'] = user.id;
      }
    }
  } catch {}

  return headers;
}

export class AdminApiError extends Error {
  status: number;
  code?: string;
  retryAfter?: number;

  constructor(message: string, status: number, code?: string, retryAfter?: number) {
    super(message);
    this.name = 'AdminApiError';
    this.status = status;
    this.code = code;
    this.retryAfter = retryAfter;
  }
}

async function handleResponse<T>(res: Response, defaultMessage: string): Promise<T> {
  if (res.status === 429) {
    const retryAfter = parseInt(res.headers.get('Retry-After') || '60', 10);
    throw new AdminApiError(
      `Limite de requisições excedido. Tente novamente em ${retryAfter} segundos.`,
      429,
      'RATE_LIMIT_EXCEEDED',
      retryAfter
    );
  }

  let body: any = null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      body = await res.json();
    } catch {
      body = null;
    }
  }

  if (!res.ok) {
    const errMsg = body?.error || body?.message || `${defaultMessage} (Status ${res.status})`;
    throw new AdminApiError(errMsg, res.status, body?.code);
  }

  return body as T;
}

export const adminApi = {
  /**
   * Fast verification of administrative session
   */
  async verifyAdmin(): Promise<{ authorized: boolean; message: string; user: AuthUser }> {
    const res = await fetch(`${ADMIN_API_BASE}/verify`, {
      method: 'GET',
      headers: getAdminHeaders(),
    });
    return handleResponse<{ authorized: boolean; message: string; user: AuthUser }>(
      res,
      'Falha na verificação de acesso administrativo'
    );
  },

  /**
   * Real aggregate overview metrics
   */
  async getOverview(): Promise<AdminOverview> {
    const res = await fetch(`${ADMIN_API_BASE}/overview`, {
      method: 'GET',
      headers: getAdminHeaders(),
    });
    return handleResponse<AdminOverview>(res, 'Falha ao carregar visão geral');
  },

  /**
   * Paginated users list with search and filters
   */
  async getUsers(params: {
    q?: string;
    role?: UserRole;
    status?: UserAccountStatus;
    isPro?: boolean;
    limit?: number;
    offset?: number;
    cursor?: string;
  }): Promise<AdminUsersListResult> {
    const query = new URLSearchParams();
    if (params.q?.trim()) query.set('q', params.q.trim());
    if (params.role) query.set('role', params.role);
    if (params.status) query.set('status', params.status);
    if (typeof params.isPro === 'boolean') query.set('isPro', String(params.isPro));
    if (params.limit !== undefined) query.set('limit', String(params.limit));
    if (params.offset !== undefined) query.set('offset', String(params.offset));
    if (params.cursor) query.set('cursor', params.cursor);

    const res = await fetch(`${ADMIN_API_BASE}/users?${query.toString()}`, {
      method: 'GET',
      headers: getAdminHeaders(),
    });
    return handleResponse<AdminUsersListResult>(res, 'Falha ao buscar usuários');
  },

  /**
   * Detailed single user stats and collections
   */
  async getUserDetails(userId: string): Promise<AdminUserDetails> {
    const res = await fetch(`${ADMIN_API_BASE}/users/${encodeURIComponent(userId)}`, {
      method: 'GET',
      headers: getAdminHeaders(),
    });
    return handleResponse<AdminUserDetails>(res, 'Falha ao carregar detalhes do usuário');
  },

  /**
   * Alter user plan (Free <-> Pro)
   */
  async updateUserPlan(
    userId: string,
    isPro: boolean
  ): Promise<{ success: boolean; message: string; previousPlan: string; newPlan: string }> {
    const res = await fetch(`${ADMIN_API_BASE}/users/${encodeURIComponent(userId)}/plan`, {
      method: 'PATCH',
      headers: getAdminHeaders(),
      body: JSON.stringify({ isPro }),
    });
    return handleResponse<{ success: boolean; message: string; previousPlan: string; newPlan: string }>(
      res,
      'Falha ao atualizar plano do usuário'
    );
  },

  /**
   * Alter user status (active, suspended, banned)
   */
  async updateUserStatus(
    userId: string,
    status: UserAccountStatus,
    reason?: string
  ): Promise<{ success: boolean; message: string; previousStatus: string; newStatus: string }> {
    const res = await fetch(`${ADMIN_API_BASE}/users/${encodeURIComponent(userId)}/status`, {
      method: 'PATCH',
      headers: getAdminHeaders(),
      body: JSON.stringify({ status, reason }),
    });
    return handleResponse<{ success: boolean; message: string; previousStatus: string; newStatus: string }>(
      res,
      'Falha ao alterar status do usuário'
    );
  },

  /**
   * Alter user role (user, admin, superadmin) - Superadmin only
   */
  async updateUserRole(
    userId: string,
    role: UserRole,
    reason?: string
  ): Promise<{ success: boolean; message: string; previousRole: string; newRole: string }> {
    const res = await fetch(`${ADMIN_API_BASE}/users/${encodeURIComponent(userId)}/role`, {
      method: 'PATCH',
      headers: getAdminHeaders(),
      body: JSON.stringify({ role, reason }),
    });
    return handleResponse<{ success: boolean; message: string; previousRole: string; newRole: string }>(
      res,
      'Falha ao alterar função do usuário'
    );
  },

  /**
   * Paginated audit logs with search/filters
   */
  async getAuditLogs(params: {
    adminId?: string;
    action?: string;
    targetType?: string;
    targetId?: string;
    startDate?: string;
    endDate?: string;
    limit?: number;
    offset?: number;
  }): Promise<AdminAuditLogsResult> {
    const query = new URLSearchParams();
    if (params.adminId) query.set('adminId', params.adminId);
    if (params.action) query.set('action', params.action);
    if (params.targetType) query.set('targetType', params.targetType);
    if (params.targetId) query.set('targetId', params.targetId);
    if (params.startDate) query.set('startDate', params.startDate);
    if (params.endDate) query.set('endDate', params.endDate);
    if (params.limit !== undefined) query.set('limit', String(params.limit));
    if (params.offset !== undefined) query.set('offset', String(params.offset));

    const res = await fetch(`${ADMIN_API_BASE}/audit-logs?${query.toString()}`, {
      method: 'GET',
      headers: getAdminHeaders(),
    });
    return handleResponse<AdminAuditLogsResult>(res, 'Falha ao buscar logs de auditoria');
  },

  /**
   * Real database and system health check
   */
  async getSystemHealth(): Promise<AdminSystemHealth> {
    const res = await fetch(`${ADMIN_API_BASE}/system/health`, {
      method: 'GET',
      headers: getAdminHeaders(),
    });
    return handleResponse<AdminSystemHealth>(res, 'Falha ao verificar integridade do sistema');
  },

  /**
   * Content links moderation search & list
   */
  async getContentLinks(params: {
    q?: string;
    isFlagged?: boolean;
    isDeleted?: boolean;
    domain?: string;
    userId?: string;
    limit?: number;
    offset?: number;
  }): Promise<AdminContentLinksResult> {
    const query = new URLSearchParams();
    if (params.q) query.set('q', params.q);
    if (params.isFlagged !== undefined) query.set('isFlagged', String(params.isFlagged));
    if (params.isDeleted !== undefined) query.set('isDeleted', String(params.isDeleted));
    if (params.domain) query.set('domain', params.domain);
    if (params.userId) query.set('userId', params.userId);
    if (params.limit !== undefined) query.set('limit', String(params.limit));
    if (params.offset !== undefined) query.set('offset', String(params.offset));

    const res = await fetch(`${ADMIN_API_BASE}/content/links?${query.toString()}`, {
      method: 'GET',
      headers: getAdminHeaders(),
    });
    return handleResponse<AdminContentLinksResult>(res, 'Falha ao buscar links de conteúdo');
  },

  /**
   * Flag or unflag a link
   */
  async flagLink(
    linkId: string,
    flagged: boolean,
    reason?: string
  ): Promise<{ success: boolean; message: string; linkId: string; isFlagged: boolean; flagReason?: string }> {
    const res = await fetch(`${ADMIN_API_BASE}/links/${encodeURIComponent(linkId)}/flag`, {
      method: 'PATCH',
      headers: getAdminHeaders(),
      body: JSON.stringify({ flagged, reason }),
    });
    return handleResponse<{ success: boolean; message: string; linkId: string; isFlagged: boolean; flagReason?: string }>(
      res,
      'Falha ao alterar sinalização do link'
    );
  },

  /**
   * Soft delete a link
   */
  async softDeleteLink(
    linkId: string,
    reason?: string
  ): Promise<{ success: boolean; message: string; linkId: string; deletedAt?: string }> {
    const res = await fetch(`${ADMIN_API_BASE}/links/${encodeURIComponent(linkId)}`, {
      method: 'DELETE',
      headers: getAdminHeaders(),
      body: JSON.stringify({ reason }),
    });
    return handleResponse<{ success: boolean; message: string; linkId: string; deletedAt?: string }>(
      res,
      'Falha ao excluir link'
    );
  },

  /**
   * Restore a soft-deleted link
   */
  async restoreLink(
    linkId: string,
    reason?: string
  ): Promise<{ success: boolean; message: string; linkId: string }> {
    const res = await fetch(`${ADMIN_API_BASE}/links/${encodeURIComponent(linkId)}/restore`, {
      method: 'POST',
      headers: getAdminHeaders(),
      body: JSON.stringify({ reason }),
    });
    return handleResponse<{ success: boolean; message: string; linkId: string }>(
      res,
      'Falha ao restaurar link'
    );
  },

  /**
   * List domain blacklist
   */
  async getDomainBlacklist(): Promise<{ blacklist: DomainBlacklistItem[]; total: number }> {
    const res = await fetch(`${ADMIN_API_BASE}/blacklist`, {
      method: 'GET',
      headers: getAdminHeaders(),
    });
    return handleResponse<{ blacklist: DomainBlacklistItem[]; total: number }>(
      res,
      'Falha ao buscar blacklist de domínios'
    );
  },

  /**
   * Add domain to blacklist
   */
  async addDomainBlacklist(
    domain: string,
    reason?: string
  ): Promise<{ success: boolean; message: string; id: string; domain: string; reason: string }> {
    const res = await fetch(`${ADMIN_API_BASE}/blacklist`, {
      method: 'POST',
      headers: getAdminHeaders(),
      body: JSON.stringify({ domain, reason }),
    });
    return handleResponse<{ success: boolean; message: string; id: string; domain: string; reason: string }>(
      res,
      'Falha ao adicionar domínio à blacklist'
    );
  },

  /**
   * Remove domain from blacklist
   */
  async removeDomainBlacklist(
    id: string
  ): Promise<{ success: boolean; message: string; removedDomain: string }> {
    const res = await fetch(`${ADMIN_API_BASE}/blacklist/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getAdminHeaders(),
    });
    return handleResponse<{ success: boolean; message: string; removedDomain: string }>(
      res,
      'Falha ao remover domínio da blacklist'
    );
  },

  /**
   * List admin feedbacks
   */
  async getFeedbacks(options?: { q?: string; status?: string; origin?: string; limit?: number; offset?: number }): Promise<AdminFeedbacksResult> {
    const params = new URLSearchParams();
    if (options?.q) params.set('q', options.q);
    if (options?.status) params.set('status', options.status);
    if (options?.origin) params.set('origin', options.origin);
    if (options?.limit) params.set('limit', String(options.limit));
    if (options?.offset) params.set('offset', String(options.offset));

    const res = await fetch(`${ADMIN_API_BASE}/feedbacks?${params.toString()}`, {
      method: 'GET',
      headers: getAdminHeaders(),
    });
    return handleResponse<AdminFeedbacksResult>(res, 'Falha ao listar feedbacks');
  },

  /**
   * Get feedback details for admin
   */
  async getFeedbackDetails(id: string): Promise<AdminFeedbackDetails> {
    const res = await fetch(`${ADMIN_API_BASE}/feedbacks/${encodeURIComponent(id)}`, {
      method: 'GET',
      headers: getAdminHeaders(),
    });
    return handleResponse<AdminFeedbackDetails>(res, 'Falha ao carregar detalhes do feedback');
  },

  /**
   * Admin reply to feedback
   */
  async replyFeedback(id: string, message: string): Promise<AdminFeedbackDetails> {
    const res = await fetch(`${ADMIN_API_BASE}/feedbacks/${encodeURIComponent(id)}/reply`, {
      method: 'POST',
      headers: getAdminHeaders(),
      body: JSON.stringify({ message }),
    });
    return handleResponse<AdminFeedbackDetails>(res, 'Falha ao enviar resposta ao feedback');
  },

  /**
   * Get real billing analytics and subscriptions
   */
  async getBilling(options?: {
    q?: string;
    status?: string;
    plan?: string;
    limit?: number;
    offset?: number;
  }): Promise<AdminBillingResult> {
    const params = new URLSearchParams();
    if (options?.q) params.set('q', options.q);
    if (options?.status) params.set('status', options.status);
    if (options?.plan) params.set('plan', options.plan);
    if (options?.limit) params.set('limit', String(options.limit));
    if (options?.offset) params.set('offset', String(options.offset));

    const res = await fetch(`${ADMIN_API_BASE}/billing?${params.toString()}`, {
      method: 'GET',
      headers: getAdminHeaders(),
    });
    return handleResponse<AdminBillingResult>(res, 'Falha ao carregar métricas de assinaturas e faturamento');
  },

  /**
   * List announcements with filtering and pagination
   */
  async listAnnouncements(options?: {
    q?: string;
    status?: string;
    type?: string;
    audienceType?: string;
    limit?: number;
    offset?: number;
  }): Promise<AdminAnnouncementsResult> {
    const params = new URLSearchParams();
    if (options?.q) params.set('q', options.q);
    if (options?.status) params.set('status', options.status);
    if (options?.type) params.set('type', options.type);
    if (options?.audienceType) params.set('audienceType', options.audienceType);
    if (options?.limit) params.set('limit', String(options.limit));
    if (options?.offset) params.set('offset', String(options.offset));

    const res = await fetch(`${ADMIN_API_BASE}/announcements?${params.toString()}`, {
      method: 'GET',
      headers: getAdminHeaders(),
    });
    return handleResponse<AdminAnnouncementsResult>(res, 'Falha ao listar comunicados');
  },

  /**
   * Get single announcement details
   */
  async getAnnouncement(id: string): Promise<{ announcement: AdminAnnouncementItem }> {
    const res = await fetch(`${ADMIN_API_BASE}/announcements/${encodeURIComponent(id)}`, {
      method: 'GET',
      headers: getAdminHeaders(),
    });
    return handleResponse<{ announcement: AdminAnnouncementItem }>(res, 'Falha ao carregar detalhes do comunicado');
  },

  /**
   * Create announcement draft
   */
  async createAnnouncement(data: {
    title: string;
    message: string;
    type: string;
    audienceType: string;
    audienceConfig?: any;
  }): Promise<{ announcement: AdminAnnouncementItem }> {
    const res = await fetch(`${ADMIN_API_BASE}/announcements`, {
      method: 'POST',
      headers: getAdminHeaders(),
      body: JSON.stringify(data),
    });
    return handleResponse<{ announcement: AdminAnnouncementItem }>(res, 'Falha ao criar comunicado');
  },

  /**
   * Update announcement
   */
  async updateAnnouncement(id: string, data: {
    title?: string;
    message?: string;
    type?: string;
    audienceType?: string;
    audienceConfig?: any;
  }): Promise<{ announcement: AdminAnnouncementItem }> {
    const res = await fetch(`${ADMIN_API_BASE}/announcements/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: getAdminHeaders(),
      body: JSON.stringify(data),
    });
    return handleResponse<{ announcement: AdminAnnouncementItem }>(res, 'Falha ao atualizar comunicado');
  },

  /**
   * Publish announcement
   */
  async publishAnnouncement(id: string): Promise<{ success: boolean; publishedCount: number }> {
    const res = await fetch(`${ADMIN_API_BASE}/announcements/${encodeURIComponent(id)}/publish`, {
      method: 'POST',
      headers: getAdminHeaders(),
    });
    return handleResponse<{ success: boolean; publishedCount: number }>(res, 'Falha ao publicar comunicado');
  },

  /**
   * Archive announcement
   */
  async archiveAnnouncement(id: string): Promise<{ success: boolean }> {
    const res = await fetch(`${ADMIN_API_BASE}/announcements/${encodeURIComponent(id)}/archive`, {
      method: 'POST',
      headers: getAdminHeaders(),
    });
    return handleResponse<{ success: boolean }>(res, 'Falha ao arquivar comunicado');
  },

  /**
   * Get announcement metrics
   */
  async getAnnouncementMetrics(id: string): Promise<{ metrics: any }> {
    const res = await fetch(`${ADMIN_API_BASE}/announcements/${encodeURIComponent(id)}/metrics`, {
      method: 'GET',
      headers: getAdminHeaders(),
    });
    return handleResponse<{ metrics: any }>(res, 'Falha ao carregar métricas do comunicado');
  },

  /**
   * Get announcement recipients
   */
  async getAnnouncementRecipients(id: string, options?: { limit?: number; offset?: number }): Promise<AdminAnnouncementRecipientsResult> {
    const params = new URLSearchParams();
    if (options?.limit) params.set('limit', String(options.limit));
    if (options?.offset) params.set('offset', String(options.offset));

    const res = await fetch(`${ADMIN_API_BASE}/announcements/${encodeURIComponent(id)}/recipients?${params.toString()}`, {
      method: 'GET',
      headers: getAdminHeaders(),
    });
    return handleResponse<AdminAnnouncementRecipientsResult>(res, 'Falha ao carregar destinatários do comunicado');
  },

  async getReviews(options?: { status?: string; placement?: string; q?: string; limit?: number; offset?: number }): Promise<any> {
    const params = new URLSearchParams();
    if (options?.status) params.set('status', options.status);
    if (options?.placement) params.set('placement', options.placement);
    if (options?.q) params.set('q', options.q);
    if (options?.limit) params.set('limit', String(options.limit));
    if (options?.offset) params.set('offset', String(options.offset));

    const res = await fetch(`${ADMIN_API_BASE}/reviews?${params.toString()}`, {
      method: 'GET',
      headers: getAdminHeaders(),
    });
    const data = await handleResponse<any>(res, 'Falha ao listar avaliações');
    if (!data || typeof data !== 'object') {
      return { reviews: [], total: 0 };
    }
    return {
      reviews: Array.isArray(data.reviews) ? data.reviews : [],
      total: typeof data.total === 'number' ? data.total : (Array.isArray(data.reviews) ? data.reviews.length : 0),
    };
  },

  async getReviewDetails(id: string): Promise<any> {
    const res = await fetch(`${ADMIN_API_BASE}/reviews/${encodeURIComponent(id)}`, {
      method: 'GET',
      headers: getAdminHeaders(),
    });
    return handleResponse<any>(res, 'Falha ao carregar detalhes da avaliação');
  },

  async moderateReview(id: string, data: { status?: string; showOnLanding?: boolean; showOnPlans?: boolean; moderationNote?: string }): Promise<any> {
    const res = await fetch(`${ADMIN_API_BASE}/reviews/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: getAdminHeaders(),
      body: JSON.stringify(data),
    });
    return handleResponse<any>(res, 'Falha ao moderar avaliação');
  },

  async getBlogPosts(options?: { status?: string; q?: string; limit?: number; offset?: number }): Promise<any> {
    const params = new URLSearchParams();
    if (options?.status) params.set('status', options.status);
    if (options?.q) params.set('q', options.q);
    if (options?.limit) params.set('limit', String(options.limit));
    if (options?.offset) params.set('offset', String(options.offset));

    const res = await fetch(`${ADMIN_API_BASE}/blog?${params.toString()}`, {
      method: 'GET',
      headers: getAdminHeaders(),
    });
    const data = await handleResponse<any>(res, 'Falha ao listar posts do blog');
    if (!data || typeof data !== 'object') {
      return { posts: [], total: 0 };
    }
    return {
      posts: Array.isArray(data.posts) ? data.posts : [],
      total: typeof data.total === 'number' ? data.total : (Array.isArray(data.posts) ? data.posts.length : 0),
    };
  },

  async getBlogPostDetails(id: string): Promise<any> {
    const res = await fetch(`${ADMIN_API_BASE}/blog/${encodeURIComponent(id)}`, {
      method: 'GET',
      headers: getAdminHeaders(),
    });
    return handleResponse<any>(res, 'Falha ao carregar detalhes da publicação');
  },

  async createBlogPost(data: { title: string; subtitle?: string; content: string; imageUrl?: string | null; slug?: string; status?: string }): Promise<any> {
    const res = await fetch(`${ADMIN_API_BASE}/blog`, {
      method: 'POST',
      headers: getAdminHeaders(),
      body: JSON.stringify(data),
    });
    return handleResponse<any>(res, 'Falha ao criar publicação');
  },

  async updateBlogPost(id: string, data: { title?: string; subtitle?: string; content?: string; imageUrl?: string | null; slug?: string; status?: string }): Promise<any> {
    const res = await fetch(`${ADMIN_API_BASE}/blog/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: getAdminHeaders(),
      body: JSON.stringify(data),
    });
    return handleResponse<any>(res, 'Falha ao atualizar publicação');
  },

  async publishBlogPost(id: string): Promise<any> {
    const res = await fetch(`${ADMIN_API_BASE}/blog/${encodeURIComponent(id)}/publish`, {
      method: 'POST',
      headers: getAdminHeaders(),
    });
    return handleResponse<any>(res, 'Falha ao publicar artigo');
  },

  async archiveBlogPost(id: string): Promise<any> {
    const res = await fetch(`${ADMIN_API_BASE}/blog/${encodeURIComponent(id)}/archive`, {
      method: 'POST',
      headers: getAdminHeaders(),
    });
    return handleResponse<any>(res, 'Falha ao arquivar artigo');
  },

  async getNotesCatalog(): Promise<AdminNotesCatalogResponse> {
    const res = await fetch(`${ADMIN_API_BASE}/notes/catalog`, {
      method: 'GET',
      headers: getAdminHeaders(),
    });
    return handleResponse<AdminNotesCatalogResponse>(res, 'Falha ao carregar catálogo do Tucky Notes');
  },

  async createNoteBanner(data: {
    category: string;
    labelPt: string;
    labelEn?: string;
    imageUrl: string;
    status: NotesCatalogStatus;
  }): Promise<{ success: boolean; banner: AdminNoteBannerItem }> {
    const res = await fetch(`${ADMIN_API_BASE}/notes/banners`, {
      method: 'POST',
      headers: getAdminHeaders(),
      body: JSON.stringify(data),
    });
    return handleResponse<{ success: boolean; banner: AdminNoteBannerItem }>(res, 'Falha ao criar banner');
  },

  async updateNoteBanner(
    id: string,
    data: {
      category?: string;
      labelPt?: string;
      labelEn?: string;
      imageUrl?: string;
      status?: NotesCatalogStatus;
    }
  ): Promise<{ success: boolean; banner: AdminNoteBannerItem }> {
    const res = await fetch(`${ADMIN_API_BASE}/notes/banners/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: getAdminHeaders(),
      body: JSON.stringify(data),
    });
    return handleResponse<{ success: boolean; banner: AdminNoteBannerItem }>(res, 'Falha ao atualizar banner');
  },

  async deleteNoteBanner(id: string): Promise<{ success: boolean }> {
    const res = await fetch(`${ADMIN_API_BASE}/notes/banners/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getAdminHeaders(),
    });
    return handleResponse<{ success: boolean }>(res, 'Falha ao remover banner');
  },

  async createNoteTheme(data: {
    id?: string;
    name: string;
    taglinePt?: string;
    taglineEn?: string;
    isDarkSurface: boolean;
    palette: {
      canvasBg: string;
      cardSurface: string;
      elevatedSurface: string;
      textPrimary: string;
      textSecondary: string;
      textMuted: string;
      accent: string;
      accentContrast: string;
      border: string;
      divider: string;
    };
    defaultTitleFont: string;
    defaultBodyFont: string;
    defaultBannerPresetId?: string;
    patternStyle?: string;
    status: NotesCatalogStatus;
  }): Promise<{ success: boolean; theme: AdminNoteThemeItem }> {
    const res = await fetch(`${ADMIN_API_BASE}/notes/themes`, {
      method: 'POST',
      headers: getAdminHeaders(),
      body: JSON.stringify(data),
    });
    return handleResponse<{ success: boolean; theme: AdminNoteThemeItem }>(res, 'Falha ao criar tema');
  },

  async updateNoteTheme(
    id: string,
    data: {
      name?: string;
      taglinePt?: string;
      taglineEn?: string;
      isDarkSurface?: boolean;
      palette?: {
        canvasBg: string;
        cardSurface: string;
        elevatedSurface: string;
        textPrimary: string;
        textSecondary: string;
        textMuted: string;
        accent: string;
        accentContrast: string;
        border: string;
        divider: string;
      };
      defaultTitleFont?: string;
      defaultBodyFont?: string;
      defaultBannerPresetId?: string;
      patternStyle?: string;
      status?: NotesCatalogStatus;
    }
  ): Promise<{ success: boolean; theme: AdminNoteThemeItem }> {
    const res = await fetch(`${ADMIN_API_BASE}/notes/themes/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: getAdminHeaders(),
      body: JSON.stringify(data),
    });
    return handleResponse<{ success: boolean; theme: AdminNoteThemeItem }>(res, 'Falha ao atualizar tema');
  },

  async deleteNoteTheme(id: string): Promise<{ success: boolean }> {
    const res = await fetch(`${ADMIN_API_BASE}/notes/themes/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getAdminHeaders(),
    });
    return handleResponse<{ success: boolean }>(res, 'Falha ao remover tema');
  },

  /**
   * Tucky Music Studio & Curation
   */
  async uploadMusicAudio(
    file: File,
    durationSec: number
  ): Promise<{ url: string; type: 'audio'; durationSec: number; mimeType: string }> {
    const authHeaders = getAdminHeaders();
    const headers: Record<string, string> = {
      'Content-Type': file.type || 'audio/mpeg',
      'X-Audio-Duration': String(Math.round((durationSec || 0) * 10) / 10),
    };
    if (authHeaders['Authorization']) headers['Authorization'] = authHeaders['Authorization'];
    if (authHeaders['x-user-id']) headers['x-user-id'] = authHeaders['x-user-id'];

    const res = await fetch(`${ADMIN_API_BASE}/music/upload-audio`, {
      method: 'POST',
      headers,
      body: file,
    });
    return handleResponse(res, 'Falha ao enviar áudio');
  },

  async getMusicTracks(params?: { status?: string; q?: string }): Promise<AdminMusicTracksResponse> {
    const query = new URLSearchParams();
    if (params?.status) query.set('status', params.status);
    if (params?.q?.trim()) query.set('q', params.q.trim());
    const qs = query.toString() ? `?${query.toString()}` : '';
    const res = await fetch(`${ADMIN_API_BASE}/music/tracks${qs}`, {
      method: 'GET',
      headers: getAdminHeaders(),
    });
    return handleResponse<AdminMusicTracksResponse>(res, 'Falha ao carregar Tucky Music');
  },

  async publishMusicTrack(data: {
    title: string;
    artist: string;
    audioUrl: string;
    coverUrl?: string | null;
    durationSec?: number;
    defaultStartSec?: number;
    accentColor?: string;
  }): Promise<{ success: boolean; track: TuckyMusicTrack }> {
    const res = await fetch(`${ADMIN_API_BASE}/music/tracks`, {
      method: 'POST',
      headers: getAdminHeaders(),
      body: JSON.stringify(data),
    });
    return handleResponse(res, 'Falha ao publicar música');
  },

  async updateMusicTrack(
    id: string,
    data: {
      title?: string;
      artist?: string;
      coverUrl?: string | null;
      audioUrl?: string;
      durationSec?: number;
      defaultStartSec?: number;
      accentColor?: string;
      status?: 'pending' | 'approved' | 'rejected';
    }
  ): Promise<{ success: boolean; track: TuckyMusicTrack }> {
    const res = await fetch(`${ADMIN_API_BASE}/music/tracks/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: getAdminHeaders(),
      body: JSON.stringify(data),
    });
    return handleResponse(res, 'Falha ao atualizar música');
  },

  async deleteMusicTrack(id: string): Promise<{ success: boolean }> {
    const res = await fetch(`${ADMIN_API_BASE}/music/tracks/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getAdminHeaders(),
    });
    return handleResponse<{ success: boolean }>(res, 'Falha ao remover música');
  },
};

