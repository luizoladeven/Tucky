import {
  AppState,
  AuthUser,
  BlockedUserRecord,
  ChatWallpaperId,
  Collection,
  FeedAudience,
  FeedComment,
  FeedCommentSort,
  FeedDiscoveryTab,
  FeedNotification,
  FeedPoll,
  FeedPost,
  FriendUserSummary,
  FriendshipStatus,
  LinkItem,
  NoteItem,
  PrivateChatAttachment,
  PrivateChatMessage,
  PrivateConversationSummary,
  ProfileMoodState,
  ProfileMusicState,
  PublicUserProfile,
  TuckyMusicTrack,
  UrlMetadata,
  UserCommentActivity,
  UserReportRecord,
  UserSettings,
} from '../types';

const API_BASE =
  typeof window !== 'undefined' && window.location.hostname === 'tucky.online'
    ? 'https://www.tucky.online/api'
    : '/api';

function getHeaders() {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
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

async function parseJsonResponse<T>(res: Response, fallbackError = 'Request failed'): Promise<T> {
  const contentType = res.headers.get('content-type') || '';
  let data: any = null;
  if (contentType.includes('application/json')) {
    try {
      data = await res.json();
    } catch {
      data = null;
    }
  }

  if (res.redirected || (contentType.includes('text/html') && !contentType.includes('application/json'))) {
    throw new Error('A requisição foi interceptada pelo ambiente de teste do iframe. Abra o app em uma nova aba.');
  }

  if (!res.ok) {
    const errorMsg = data?.error || data?.message || `${fallbackError} (status ${res.status})`;
    throw new Error(errorMsg);
  }

  if (data === null) {
    return {} as T;
  }

  return data as T;
}

export const api = {
  async getState(limit?: number): Promise<AppState> {
    const url = limit !== undefined ? `${API_BASE}/state?limit=${limit}` : `${API_BASE}/state`;
    const res = await fetch(url, { headers: getHeaders() });
    if (!res.ok && res.status === 401) {
      throw new Error('Unauthorized');
    }
    return parseJsonResponse<AppState>(res, 'Failed to fetch state');
  },

  async fetchMetadata(url: string): Promise<UrlMetadata> {
    try {
      const res = await fetch(`${API_BASE}/metadata?url=${encodeURIComponent(url)}`, { headers: getHeaders() });
      return await parseJsonResponse<UrlMetadata>(res, 'Failed to scrape metadata');
    } catch (err) {
      let domain = 'link';
      try {
        domain = new URL(url.startsWith('http') ? url : `https://${url}`).hostname.replace(/^www\./, '');
      } catch {}
      return {
        url,
        title: domain ? `${domain.charAt(0).toUpperCase() + domain.slice(1)} Link` : url,
        description: `Saved link from ${domain}`,
        favicon: `https://www.google.com/s2/favicons?domain=${domain}&sz=128`,
        domain,
      };
    }
  },

  async resolveMedia(url: string): Promise<{ url: string; videoUrl: string | null; imageUrl: string | null; isVideo: boolean; title?: string }> {
    const res = await fetch(`${API_BASE}/media/resolve?url=${encodeURIComponent(url)}`, { headers: getHeaders() });
    return parseJsonResponse(res, 'Failed to resolve media');
  },

  async createCollection(data: { name: string; color: string; icon: string; parentId?: string; paperSticker?: string | null; isPublic?: boolean }): Promise<Collection> {
    const res = await fetch(`${API_BASE}/collections`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    return parseJsonResponse<Collection>(res, 'Failed to create collection');
  },

  async updateCollection(id: string, data: Partial<Collection>): Promise<Collection> {
    const res = await fetch(`${API_BASE}/collections/${id}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    return parseJsonResponse<Collection>(res, 'Failed to update collection');
  },

  async deleteCollection(id: string): Promise<boolean> {
    const res = await fetch(`${API_BASE}/collections/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    return res.ok;
  },

  async getLinks(params?: { collectionId?: string; limit?: number; cursor?: string; page?: number; offset?: number }): Promise<{ links: LinkItem[]; items: LinkItem[]; nextCursor: string | null; hasMore: boolean; total: number; limit: number }> {
    const q = new URLSearchParams();
    if (params?.collectionId) q.append('collectionId', params.collectionId);
    if (params?.limit) q.append('limit', String(params.limit));
    if (params?.cursor) q.append('cursor', params.cursor);
    if (params?.page) q.append('page', String(params.page));
    if (params?.offset !== undefined) q.append('offset', String(params.offset));
    const url = `${API_BASE}/links${q.toString() ? `?${q.toString()}` : ''}`;
    const res = await fetch(url, { headers: getHeaders() });
    return parseJsonResponse(res, 'Failed to fetch links');
  },

  async createLink(data: Partial<LinkItem>): Promise<LinkItem> {
    const res = await fetch(`${API_BASE}/links`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    return parseJsonResponse<LinkItem>(res, 'Failed to create link');
  },

  async updateLink(id: string, data: Partial<LinkItem>): Promise<LinkItem> {
    const res = await fetch(`${API_BASE}/links/${id}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    return parseJsonResponse<LinkItem>(res, 'Failed to update link');
  },

  async deleteLink(id: string): Promise<boolean> {
    const res = await fetch(`${API_BASE}/links/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    return res.ok;
  },

  async bulkDeleteLinks(ids: string[]): Promise<number> {
    const res = await fetch(`${API_BASE}/links/bulk-delete`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ ids }),
    });
    const data = await parseJsonResponse<{ deletedCount?: number }>(res, 'Failed to bulk delete links');
    return data.deletedCount || 0;
  },

  async bulkMoveLinks(ids: string[], targetCollectionId: string): Promise<number> {
    const res = await fetch(`${API_BASE}/links/bulk-move`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ ids, targetCollectionId }),
    });
    const data = await parseJsonResponse<{ movedCount?: number }>(res, 'Failed to bulk move links');
    return data.movedCount || 0;
  },

  async resetAll(): Promise<void> {
    const res = await fetch(`${API_BASE}/reset`, { method: 'POST', headers: getHeaders() });
    if (!res.ok) {
      await parseJsonResponse(res, 'Failed to reset');
    }
  },
  
  async importData(data: Partial<AppState>): Promise<AppState> {
    const res = await fetch(`${API_BASE}/backup/import`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    const json = await parseJsonResponse<{ state: AppState }>(res, 'Failed to import');
    return json.state;
  },
  
  async searchLibrary(query: string, tag?: string, filter?: string): Promise<{links: LinkItem[], collections: Collection[]}> {
    const params = new URLSearchParams();
    if (query) params.append('q', query);
    if (tag) params.append('tag', tag);
    if (filter) params.append('filter', filter);
    
    const res = await fetch(`${API_BASE}/search?${params.toString()}`, { headers: getHeaders() });
    return parseJsonResponse<{links: LinkItem[], collections: Collection[]}>(res, 'Failed to search');
  },

  async updateSettings(settings: Partial<UserSettings>): Promise<UserSettings> {
    const res = await fetch(`${API_BASE}/settings`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(settings),
    });
    return parseJsonResponse<UserSettings>(res, 'Failed to update settings');
  },

  async logout(): Promise<void> {
    try {
      await fetch(`${API_BASE}/auth/logout`, {
        method: 'POST',
        headers: getHeaders(),
      });
    } catch {}
    localStorage.removeItem('tucky_auth_user');
  },

  async getMe(): Promise<{ user: AuthUser }> {
    const res = await fetch(`${API_BASE}/auth/me`, { headers: getHeaders() });
    return parseJsonResponse<{ user: AuthUser }>(res, 'Failed to fetch user session');
  },

  async verifyAdmin(): Promise<{ authorized: boolean; message: string; user: AuthUser }> {
    const res = await fetch(`${API_BASE}/admin/verify`, { headers: getHeaders() });
    return parseJsonResponse<{ authorized: boolean; message: string; user: AuthUser }>(res, 'Admin verification failed');
  },

  async sendFeedback(message: string): Promise<any> {
    const res = await fetch(`${API_BASE}/feedbacks`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ message }),
    });
    return parseJsonResponse<any>(res, 'Falha ao enviar feedback');
  },

  async getFeedbacks(): Promise<any[]> {
    const res = await fetch(`${API_BASE}/feedbacks`, { headers: getHeaders() });
    return parseJsonResponse<any[]>(res, 'Falha ao listar feedbacks');
  },

  async getFeedbackDetails(id: string): Promise<any> {
    const res = await fetch(`${API_BASE}/feedbacks/${encodeURIComponent(id)}`, { headers: getHeaders() });
    return parseJsonResponse<any>(res, 'Falha ao carregar detalhes do feedback');
  },

  async addFeedbackMessage(id: string, message: string): Promise<any> {
    const res = await fetch(`${API_BASE}/feedbacks/${encodeURIComponent(id)}/messages`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ message }),
    });
    return parseJsonResponse<any>(res, 'Falha ao enviar mensagem');
  },

  async getNotifications(): Promise<any[]> {
    try {
      const res = await fetch(`${API_BASE}/notifications`, { headers: getHeaders() });
      const data = await parseJsonResponse<any[]>(res, 'Falha ao listar notificações');
      return Array.isArray(data) ? data : [];
    } catch (err) {
      console.warn('Failed to fetch notifications, defaulting to empty list:', err);
      return [];
    }
  },

  async markNotificationRead(id: string): Promise<boolean> {
    const res = await fetch(`${API_BASE}/notifications/${encodeURIComponent(id)}/read`, {
      method: 'PATCH',
      headers: getHeaders(),
    });
    const data = await parseJsonResponse<any>(res, 'Falha ao marcar notificação como lida');
    return data.success;
  },

  // Authoritative Billing & Polar Methods
  async getBillingEntitlement(): Promise<UserEntitlement> {
    const defaultEntitlement: UserEntitlement = {
      isPro: false,
      plan: null,
      status: 'free',
      currentPeriodEnd: null,
      cancelAtPeriodEnd: false,
      subscriptionId: null,
    };
    try {
      const res = await fetch(`${API_BASE}/billing/me`, { headers: getHeaders() });
      if (!res.ok) {
        return defaultEntitlement;
      }
      const data = await parseJsonResponse<UserEntitlement>(res, 'Falha ao consultar assinatura');
      return data && typeof data === 'object' && typeof data.isPro === 'boolean'
        ? data
        : defaultEntitlement;
    } catch (err) {
      console.warn('Billing entitlement query failed, fallback to free status:', err);
      return defaultEntitlement;
    }
  },

  async getBillingMe(): Promise<UserEntitlement> {
    return this.getBillingEntitlement();
  },

  async createCheckoutSession(
    plan: 'monthly' | 'annual',
    country?: string,
    provider?: string
  ): Promise<{
    clientSecret?: string;
    client_secret?: string;
    sessionId?: string;
    id?: string;
    url?: string;
    plan: string;
    country?: string;
    provider: string;
  }> {
    const res = await fetch(`${API_BASE}/billing/checkout`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ plan, country, provider }),
    });
    return parseJsonResponse<{
      clientSecret?: string;
      client_secret?: string;
      sessionId?: string;
      id?: string;
      url?: string;
      plan: string;
      country?: string;
      provider: string;
    }>(res, 'Falha ao iniciar checkout Stripe');
  },

  async getCustomerPortalSession(
    returnUrl?: string
  ): Promise<{ url: string }> {
    const res = await fetch(`${API_BASE}/billing/portal`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ returnUrl }),
    });
    return parseJsonResponse<{ url: string }>(res, 'Falha ao acessar portal de gerenciamento de assinaturas');
  },

  async sendPublicFeedback(data: { name?: string; email?: string; message: string }): Promise<{ success: boolean; feedbackId: string; message: string }> {
    const res = await fetch(`${API_BASE}/feedbacks/public`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return parseJsonResponse<{ success: boolean; feedbackId: string; message: string }>(res, 'Falha ao enviar mensagem de suporte');
  },

  async getUserProfile(): Promise<any> {
    const res = await fetch(`${API_BASE}/user/profile`, { headers: getHeaders() });
    return parseJsonResponse<any>(res, 'Falha ao carregar perfil do usuário');
  },

  async updateUserProfile(data: {
    name?: string;
    username?: string | null;
    avatarUrl?: string | null;
    bannerUrl?: string | null;
    bio?: string | null;
    isPrivate?: boolean;
    socialLinks?: any[];
    dailyMood?: ProfileMoodState | null;
    profileMusic?: ProfileMusicState | null;
  }): Promise<any> {
    const res = await fetch(`${API_BASE}/user/profile`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    return parseJsonResponse<any>(res, 'Falha ao atualizar perfil');
  },

  async uploadAvatar(data: { avatarUrl?: string; imageBase64?: string }): Promise<{ success: boolean; avatarUrl: string }> {
    const res = await fetch(`${API_BASE}/user/avatar`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    return parseJsonResponse<{ success: boolean; avatarUrl: string }>(res, 'Falha ao salvar foto de perfil');
  },

  async refreshLinkMetadata(linkId: string): Promise<any> {
    const res = await fetch(`${API_BASE}/links/${encodeURIComponent(linkId)}/refresh-metadata`, {
      method: 'POST',
      headers: getHeaders(),
    });
    return parseJsonResponse<any>(res, 'Falha ao atualizar metadados do link');
  },

  async getAnnouncements(): Promise<any[]> {
    try {
      const res = await fetch(`${API_BASE}/announcements`, { headers: getHeaders() });
      const data = await parseJsonResponse<any[]>(res, 'Falha ao listar comunicados');
      return Array.isArray(data) ? data : [];
    } catch (err) {
      console.warn('Failed to fetch announcements:', err);
      return [];
    }
  },

  async getAnnouncement(id: string): Promise<any> {
    const res = await fetch(`${API_BASE}/announcements/${encodeURIComponent(id)}`, { headers: getHeaders() });
    return parseJsonResponse<any>(res, 'Falha ao carregar comunicado');
  },

  async viewAnnouncement(id: string): Promise<boolean> {
    const res = await fetch(`${API_BASE}/announcements/${encodeURIComponent(id)}/view`, {
      method: 'POST',
      headers: getHeaders(),
    });
    const data = await parseJsonResponse<any>(res, 'Falha ao registrar visualização do comunicado');
    return data.success;
  },

  async getPublicBlogPosts(): Promise<{ posts: any[] }> {
    const res = await fetch(`${API_BASE}/blog`);
    const data = await parseJsonResponse<any>(res, 'Falha ao carregar posts do blog');
    
    // Ensure we return an object with posts, even if data is null or malformed
    if (!data || typeof data !== 'object') {
      return { posts: [] };
    }
    
    return {
      posts: Array.isArray(data.posts) ? data.posts : []
    };
  },

  async getPublicBlogPost(slug: string): Promise<any> {
    const res = await fetch(`${API_BASE}/blog/${encodeURIComponent(slug)}`);
    return parseJsonResponse<any>(res, 'Falha ao carregar artigo do blog');
  },

  async submitReview(data: { rating: number; review: string }): Promise<any> {
    const res = await fetch(`${API_BASE}/reviews`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    return parseJsonResponse<any>(res, 'Falha ao enviar avaliação');
  },

  async getMyReview(): Promise<{ review: any | null }> {
    const res = await fetch(`${API_BASE}/reviews/me`, { headers: getHeaders() });
    return parseJsonResponse<{ review: any | null }>(res, 'Falha ao carregar sua avaliação');
  },

  async getPublicReviews(placement?: 'landing' | 'plans'): Promise<any[]> {
    const url = placement ? `${API_BASE}/reviews/public?placement=${placement}` : `${API_BASE}/reviews/public`;
    const res = await fetch(url);
    const data = await parseJsonResponse<{ reviews: any[] }>(res, 'Falha ao carregar avaliações públicas');
    return Array.isArray(data.reviews) ? data.reviews : [];
  },

  // Tucky Notes API
  async getNotes(params?: { q?: string; sort?: 'updated' | 'created' | 'alpha' }): Promise<NoteItem[]> {
    const search = new URLSearchParams();
    if (params?.q) search.append('q', params.q);
    if (params?.sort) search.append('sort', params.sort);
    const url = `${API_BASE}/notes${search.toString() ? `?${search.toString()}` : ''}`;
    const res = await fetch(url, { headers: getHeaders() });
    const data = await parseJsonResponse<{ notes: NoteItem[] }>(res, 'Falha ao carregar notas');
    return Array.isArray(data.notes) ? data.notes : [];
  },

  async getNote(id: string): Promise<NoteItem> {
    const res = await fetch(`${API_BASE}/notes/${encodeURIComponent(id)}`, { headers: getHeaders() });
    const data = await parseJsonResponse<{ note: NoteItem }>(res, 'Falha ao carregar nota');
    return data.note;
  },

  async createNote(payload: Partial<NoteItem>): Promise<NoteItem> {
    const res = await fetch(`${API_BASE}/notes`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await parseJsonResponse<{ note: NoteItem }>(res, 'Falha ao criar nota');
    return data.note;
  },

  async updateNote(id: string, payload: Partial<NoteItem>): Promise<NoteItem> {
    const res = await fetch(`${API_BASE}/notes/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await parseJsonResponse<{ note: NoteItem }>(res, 'Falha ao salvar nota');
    return data.note;
  },

  async duplicateNote(id: string): Promise<NoteItem> {
    const res = await fetch(`${API_BASE}/notes/${encodeURIComponent(id)}/duplicate`, {
      method: 'POST',
      headers: getHeaders(),
    });
    const data = await parseJsonResponse<{ note: NoteItem }>(res, 'Falha ao duplicar nota');
    return data.note;
  },

  async deleteNote(id: string): Promise<boolean> {
    const res = await fetch(`${API_BASE}/notes/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    return res.ok;
  },

  async previewNoteLink(url: string): Promise<UrlMetadata> {
    const res = await fetch(`${API_BASE}/notes/link-preview`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ url }),
    });
    return parseJsonResponse<UrlMetadata>(res, 'Falha ao carregar prévia do link');
  },

  async getTrendingGifs(limit = 18): Promise<{ configured: boolean; items: { id: string; title: string; previewUrl: string; url: string; category: string }[] }> {
    const res = await fetch(`${API_BASE}/notes/gifs/trending?limit=${limit}`, { headers: getHeaders() });
    return parseJsonResponse(res, 'Falha ao carregar GIFs em alta');
  },

  async searchGifs(q: string, limit = 18): Promise<{ configured: boolean; items: { id: string; title: string; previewUrl: string; url: string; category: string }[] }> {
    const res = await fetch(`${API_BASE}/notes/gifs/search?q=${encodeURIComponent(q)}&limit=${limit}`, { headers: getHeaders() });
    return parseJsonResponse(res, 'Falha ao buscar GIFs');
  },

  async getNotesCatalog(): Promise<{ banners: any[] | null; themes: any[] | null; fallback?: boolean }> {
    const res = await fetch(`${API_BASE}/notes/catalog`, { headers: getHeaders() });
    return parseJsonResponse(res, 'Falha ao carregar catálogo do Tucky Notes');
  },

  // Global Feed, Comments, Friendships & Public Profiles
  async getFeedPosts(params?: { tab?: FeedDiscoveryTab; audience?: FeedAudience }): Promise<{ posts: FeedPost[] }> {
    const q = new URLSearchParams();
    if (params?.tab) q.append('tab', params.tab);
    if (params?.audience) q.append('audience', params.audience);
    const url = `${API_BASE}/feed/posts${q.toString() ? `?${q.toString()}` : ''}`;
    const res = await fetch(url, { headers: getHeaders() });
    return parseJsonResponse<{ posts: FeedPost[] }>(res, 'Falha ao carregar Feed Global');
  },

  async getFeedPostById(postId: string): Promise<FeedPost> {
    const res = await fetch(`${API_BASE}/feed/posts/${encodeURIComponent(postId)}`, { headers: getHeaders() });
    return parseJsonResponse<FeedPost>(res, 'Falha ao carregar publicação');
  },

  async createFeedPost(payload: {
    content: string;
    audience: FeedAudience;
    styledLink?: FeedPost['styledLink'];
    linkedCollection?: FeedPost['linkedCollection'];
    mediaUrls?: FeedPost['mediaUrls'];
    musicAttachment?: ProfileMusicState | null;
    poll?: { question: string; options: Array<string | { id: string; label: string; votes?: number }> } | null;
  }): Promise<FeedPost> {
    const res = await fetch(`${API_BASE}/feed/posts`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return parseJsonResponse<FeedPost>(res, 'Falha ao publicar no Feed Global');
  },

  async uploadFeedVideo(
    file: File,
    durationSec: number
  ): Promise<{ url: string; type: 'video'; durationSec: number }> {
    const authHeaders = getHeaders();
    const headers: Record<string, string> = {
      'Content-Type': file.type || 'video/mp4',
      'X-Video-Duration': String(Math.round(durationSec * 10) / 10),
    };
    if (authHeaders['Authorization']) {
      headers['Authorization'] = authHeaders['Authorization'];
    }
    if (authHeaders['x-user-id']) {
      headers['x-user-id'] = authHeaders['x-user-id'];
    }
    const res = await fetch(`${API_BASE}/feed/media/video`, {
      method: 'POST',
      headers,
      body: file,
    });
    return parseJsonResponse<{ url: string; type: 'video'; durationSec: number }>(
      res,
      'Falha ao enviar vídeo'
    );
  },

  async deleteFeedPost(postId: string): Promise<{ ok: boolean }> {
    const res = await fetch(`${API_BASE}/feed/posts/${encodeURIComponent(postId)}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    return parseJsonResponse<{ ok: boolean }>(res, 'Falha ao excluir publicação');
  },

  async togglePinFeedPost(postId: string): Promise<{ postId: string; isPinned: boolean }> {
    const res = await fetch(`${API_BASE}/feed/posts/${encodeURIComponent(postId)}/pin`, {
      method: 'POST',
      headers: getHeaders(),
    });
    return parseJsonResponse<{ postId: string; isPinned: boolean }>(res, 'Falha ao fixar publicação');
  },

  async toggleFeedPostLike(postId: string): Promise<{ liked: boolean; likesCount: number }> {
    const res = await fetch(`${API_BASE}/feed/posts/${encodeURIComponent(postId)}/like`, {
      method: 'POST',
      headers: getHeaders(),
    });
    return parseJsonResponse<{ liked: boolean; likesCount: number }>(res, 'Falha ao curtir');
  },

  async toggleFeedPostSave(postId: string): Promise<{ saved: boolean }> {
    const res = await fetch(`${API_BASE}/feed/posts/${encodeURIComponent(postId)}/save`, {
      method: 'POST',
      headers: getHeaders(),
    });
    return parseJsonResponse<{ saved: boolean }>(res, 'Falha ao salvar publicação');
  },

  async voteFeedPoll(postId: string, optionId: string): Promise<FeedPoll> {
    const res = await fetch(`${API_BASE}/feed/posts/${encodeURIComponent(postId)}/poll-vote`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ optionId }),
    });
    return parseJsonResponse<FeedPoll>(res, 'Falha ao votar na enquete');
  },

  async getFeedComments(postId: string, sort: FeedCommentSort = 'oldest'): Promise<FeedComment[]> {
    const res = await fetch(
      `${API_BASE}/feed/posts/${encodeURIComponent(postId)}/comments?sort=${encodeURIComponent(sort)}`,
      { headers: getHeaders() }
    );
    const data = await parseJsonResponse<{ comments: FeedComment[] }>(res, 'Falha ao carregar comentários');
    return Array.isArray(data.comments) ? data.comments : [];
  },

  async createFeedComment(
    postId: string,
    payload: { content: string; parentCommentId?: string | null; replyToUsername?: string | null }
  ): Promise<FeedComment> {
    const res = await fetch(`${API_BASE}/feed/posts/${encodeURIComponent(postId)}/comments`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return parseJsonResponse<FeedComment>(res, 'Falha ao enviar comentário');
  },

  async deleteFeedComment(commentId: string): Promise<{ ok: boolean }> {
    const res = await fetch(`${API_BASE}/feed/comments/${encodeURIComponent(commentId)}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    return parseJsonResponse<{ ok: boolean }>(res, 'Falha ao remover comentário');
  },

  async toggleFeedCommentLike(commentId: string): Promise<{ liked: boolean; likesCount: number }> {
    const res = await fetch(`${API_BASE}/feed/comments/${encodeURIComponent(commentId)}/like`, {
      method: 'POST',
      headers: getHeaders(),
    });
    return parseJsonResponse<{ liked: boolean; likesCount: number }>(res, 'Falha ao curtir comentário');
  },

  async toggleFeedCommentSave(commentId: string): Promise<{ saved: boolean }> {
    const res = await fetch(`${API_BASE}/feed/comments/${encodeURIComponent(commentId)}/save`, {
      method: 'POST',
      headers: getHeaders(),
    });
    return parseJsonResponse<{ saved: boolean }>(res, 'Falha ao salvar comentário');
  },

  async reportFeedContent(payload: {
    targetType: 'post' | 'comment' | 'user';
    targetId: string;
    reason: string;
  }): Promise<{ ok: boolean }> {
    const res = await fetch(`${API_BASE}/feed/report`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return parseJsonResponse<{ ok: boolean }>(res, 'Falha ao enviar denúncia');
  },

  async blockFeedUser(userId: string): Promise<{ ok: boolean }> {
    const res = await fetch(`${API_BASE}/feed/block/${encodeURIComponent(userId)}`, {
      method: 'POST',
      headers: getHeaders(),
    });
    return parseJsonResponse<{ ok: boolean }>(res, 'Falha ao bloquear usuário');
  },

  async unblockUser(userId: string): Promise<{ ok: boolean }> {
    const res = await fetch(`${API_BASE}/feed/block/${encodeURIComponent(userId)}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    return parseJsonResponse<{ ok: boolean }>(res, 'Falha ao desbloquear usuário');
  },

  async getMyFeedActivity(): Promise<{
    posts: FeedPost[];
    comments: UserCommentActivity[];
    savedPosts: FeedPost[];
    friends: FriendUserSummary[];
    incomingRequests: FriendUserSummary[];
  }> {
    const res = await fetch(`${API_BASE}/feed/my-activity`, { headers: getHeaders() });
    return parseJsonResponse(res, 'Falha ao carregar atividade no Feed');
  },

  async getPublicUserProfile(userId: string): Promise<PublicUserProfile> {
    const res = await fetch(`${API_BASE}/feed/users/${encodeURIComponent(userId)}/profile`, {
      headers: getHeaders(),
    });
    return parseJsonResponse<PublicUserProfile>(res, 'Falha ao carregar perfil');
  },

  async sendFriendRequest(userId: string): Promise<{ status: FriendshipStatus }> {
    const res = await fetch(`${API_BASE}/feed/friends/request/${encodeURIComponent(userId)}`, {
      method: 'POST',
      headers: getHeaders(),
    });
    return parseJsonResponse<{ status: FriendshipStatus }>(res, 'Falha ao enviar pedido de amizade');
  },

  async acceptFriendRequest(userId: string): Promise<{ status: FriendshipStatus }> {
    const res = await fetch(`${API_BASE}/feed/friends/accept/${encodeURIComponent(userId)}`, {
      method: 'POST',
      headers: getHeaders(),
    });
    return parseJsonResponse<{ status: FriendshipStatus }>(res, 'Falha ao aceitar amizade');
  },

  async removeFriendship(userId: string): Promise<{ ok: boolean }> {
    const res = await fetch(`${API_BASE}/feed/friends/${encodeURIComponent(userId)}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    return parseJsonResponse<{ ok: boolean }>(res, 'Falha ao atualizar amizade');
  },

  // Feed Notifications
  async getFeedNotifications(filter: 'all' | 'comments' | 'likes' = 'all'): Promise<{
    notifications: FeedNotification[];
    unreadCount: number;
  }> {
    const res = await fetch(
      `${API_BASE}/feed/notifications?filter=${encodeURIComponent(filter)}`,
      { headers: getHeaders() }
    );
    return parseJsonResponse(res, 'Falha ao carregar notificações');
  },

  async markFeedNotificationRead(id: string): Promise<{ ok: boolean }> {
    const res = await fetch(`${API_BASE}/feed/notifications/${encodeURIComponent(id)}/read`, {
      method: 'POST',
      headers: getHeaders(),
    });
    return parseJsonResponse(res, 'Falha ao marcar notificação');
  },

  async markAllFeedNotificationsRead(): Promise<{ ok: boolean; updatedCount: number }> {
    const res = await fetch(`${API_BASE}/feed/notifications/read-all`, {
      method: 'POST',
      headers: getHeaders(),
    });
    return parseJsonResponse(res, 'Falha ao marcar notificações como lidas');
  },

  // Private Chat (Mutual Friends)
  async getPrivateConversations(): Promise<{
    conversations: PrivateConversationSummary[];
    totalUnread: number;
  }> {
    const res = await fetch(`${API_BASE}/feed/chat/conversations`, { headers: getHeaders() });
    return parseJsonResponse(res, 'Falha ao carregar conversas');
  },

  async getPrivateMessages(friendId: string): Promise<{
    conversation: {
      id: string;
      wallpaperId: ChatWallpaperId;
      streakDays: number;
      lastMessageAt?: string | null;
    };
    friend: {
      id: string;
      name: string;
      username?: string | null;
      avatarUrl?: string | null;
      isPro?: boolean;
    };
    messages: PrivateChatMessage[];
  }> {
    const res = await fetch(
      `${API_BASE}/feed/chat/conversations/${encodeURIComponent(friendId)}/messages`,
      { headers: getHeaders() }
    );
    return parseJsonResponse(res, 'Falha ao carregar mensagens');
  },

  async sendPrivateMessage(
    friendId: string,
    payload: { content: string; attachment?: PrivateChatAttachment | null }
  ): Promise<{ message: PrivateChatMessage; streakDays: number }> {
    const res = await fetch(
      `${API_BASE}/feed/chat/conversations/${encodeURIComponent(friendId)}/messages`,
      {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload),
      }
    );
    return parseJsonResponse(res, 'Falha ao enviar mensagem');
  },

  async uploadFeedAudio(
    file: File,
    durationSec: number
  ): Promise<{ url: string; type: 'audio'; durationSec: number; mimeType: string }> {
    const authHeaders = getHeaders();
    const headers: Record<string, string> = {
      'Content-Type': file.type || 'audio/mpeg',
      'X-Audio-Duration': String(Math.round((durationSec || 0) * 10) / 10),
    };
    if (authHeaders['Authorization']) {
      headers['Authorization'] = authHeaders['Authorization'];
    }
    if (authHeaders['x-user-id']) {
      headers['x-user-id'] = authHeaders['x-user-id'];
    }
    const res = await fetch(`${API_BASE}/feed/media/audio`, {
      method: 'POST',
      headers,
      body: file,
    });
    return parseJsonResponse(res, 'Falha ao enviar áudio');
  },

  async getModerationHistory(): Promise<{
    blockedUsers: BlockedUserRecord[];
    reports: UserReportRecord[];
  }> {
    const res = await fetch(`${API_BASE}/feed/moderation/history`, {
      headers: getHeaders(),
    });
    return parseJsonResponse(res, 'Falha ao carregar lista de moderação');
  },

  async updatePrivateChatWallpaper(
    friendId: string,
    wallpaperId: ChatWallpaperId
  ): Promise<{ ok: boolean; wallpaperId: ChatWallpaperId }> {
    const res = await fetch(
      `${API_BASE}/feed/chat/conversations/${encodeURIComponent(friendId)}/wallpaper`,
      {
        method: 'PATCH',
        headers: getHeaders(),
        body: JSON.stringify({ wallpaperId }),
      }
    );
    return parseJsonResponse(res, 'Falha ao atualizar papel de parede');
  },

  // Tucky Music Catalog & User Submissions
  async getTuckyMusicTracks(q?: string): Promise<TuckyMusicTrack[]> {
    const query = q?.trim() ? `?q=${encodeURIComponent(q.trim())}` : '';
    const res = await fetch(`${API_BASE}/music/tracks${query}`, { headers: getHeaders() });
    const data = await parseJsonResponse<{ tracks: TuckyMusicTrack[] }>(
      res,
      'Falha ao carregar músicas do Tucky Music'
    );
    return Array.isArray(data.tracks) ? data.tracks : [];
  },

  async getMyTuckyMusicSubmissions(): Promise<TuckyMusicTrack[]> {
    const res = await fetch(`${API_BASE}/music/my-submissions`, { headers: getHeaders() });
    const data = await parseJsonResponse<{ submissions: TuckyMusicTrack[] }>(
      res,
      'Falha ao carregar envios para o Tucky Music'
    );
    return Array.isArray(data.submissions) ? data.submissions : [];
  },

  async submitTuckyMusicTrack(payload: {
    title: string;
    artist: string;
    audioUrl: string;
    coverUrl?: string | null;
    durationSec?: number;
    defaultStartSec?: number;
    accentColor?: string;
  }): Promise<{ track: TuckyMusicTrack; message: string }> {
    const res = await fetch(`${API_BASE}/music/submissions`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return parseJsonResponse(res, 'Falha ao enviar música para o Tucky Music');
  },
};


export interface UserEntitlement {
  isPro: boolean;
  plan: 'monthly' | 'annual' | null;
  status: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  subscriptionId: string | null;
}
