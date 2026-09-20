import { AppState, AuthUser, Collection, LinkItem, UrlMetadata, UserSettings } from '../types';

const API_BASE = '/api';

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

  async createCollection(data: { name: string; color: string; icon: string; parentId?: string }): Promise<Collection> {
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
    const res = await fetch(`${API_BASE}/notifications`, { headers: getHeaders() });
    return parseJsonResponse<any[]>(res, 'Falha ao listar notificações');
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
    const res = await fetch(`${API_BASE}/billing/me`, { headers: getHeaders() });
    return parseJsonResponse<UserEntitlement>(res, 'Falha ao consultar assinatura');
  },

  async createCheckoutSession(
    plan: 'monthly' | 'annual',
    successUrl?: string
  ): Promise<{ url: string; id: string; plan: string }> {
    const res = await fetch(`${API_BASE}/billing/checkout`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ plan, successUrl }),
    });
    return parseJsonResponse<{ url: string; id: string; plan: string }>(res, 'Falha ao iniciar checkout Polar');
  },

  async getCustomerPortalSession(
    returnUrl?: string
  ): Promise<{ url: string }> {
    const res = await fetch(`${API_BASE}/billing/portal`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ returnUrl }),
    });
    return parseJsonResponse<{ url: string }>(res, 'Falha ao acessar portal da Polar');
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
