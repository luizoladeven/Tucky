import { AppState, Collection, LinkItem, UrlMetadata, UserSettings } from '../types';

const API_BASE = '/api';

function getHeaders() {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  try {
    const authData = localStorage.getItem('tucky_auth_user');
    if (authData) {
      const user = JSON.parse(authData);
      if (user.id) headers['x-user-id'] = user.id;
    }
  } catch {}
  return headers;
}

export const api = {
  async getState(): Promise<AppState> {
    const res = await fetch(`${API_BASE}/state`, { headers: getHeaders() });
    if (!res.ok) {
      if (res.status === 401) throw new Error('Unauthorized');
      throw new Error('Failed to fetch state');
    }
    return res.json();
  },

  async fetchMetadata(url: string): Promise<UrlMetadata> {
    try {
      const res = await fetch(`${API_BASE}/metadata?url=${encodeURIComponent(url)}`, { headers: getHeaders() });
      if (!res.ok) throw new Error('Failed to scrape metadata');
      return await res.json();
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
    if (!res.ok) throw new Error('Failed to create collection');
    return res.json();
  },

  async updateCollection(id: string, data: Partial<Collection>): Promise<Collection> {
    const res = await fetch(`${API_BASE}/collections/${id}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to update collection');
    return res.json();
  },

  async deleteCollection(id: string): Promise<boolean> {
    const res = await fetch(`${API_BASE}/collections/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    return res.ok;
  },

  async createLink(data: Partial<LinkItem>): Promise<LinkItem> {
    const res = await fetch(`${API_BASE}/links`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to create link');
    return res.json();
  },

  async updateLink(id: string, data: Partial<LinkItem>): Promise<LinkItem> {
    const res = await fetch(`${API_BASE}/links/${id}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to update link');
    return res.json();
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
    const data = await res.json();
    return data.deletedCount || 0;
  },

  async bulkMoveLinks(ids: string[], targetCollectionId: string): Promise<number> {
    const res = await fetch(`${API_BASE}/links/bulk-move`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ ids, targetCollectionId }),
    });
    const data = await res.json();
    return data.movedCount || 0;
  },

  async resetAll(): Promise<void> {
    const res = await fetch(`${API_BASE}/reset`, { method: 'POST', headers: getHeaders() });
    if (!res.ok) throw new Error('Failed to reset');
  },
  
  async importData(data: Partial<AppState>): Promise<AppState> {
    const res = await fetch(`${API_BASE}/backup/import`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to import');
    return (await res.json()).state;
  },
  
  
  async searchLibrary(query: string, tag?: string, filter?: string): Promise<{links: LinkItem[], collections: Collection[]}> {
    const params = new URLSearchParams();
    if (query) params.append('q', query);
    if (tag) params.append('tag', tag);
    if (filter) params.append('filter', filter);
    
    const res = await fetch(`${API_BASE}/search?${params.toString()}`, { headers: getHeaders() });
    if (!res.ok) throw new Error('Failed to search');
    return res.json();
  },

  async updateSettings(settings: Partial<UserSettings>): Promise<UserSettings> {
    const res = await fetch(`${API_BASE}/settings`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(settings),
    });
    if (!res.ok) throw new Error('Failed to update settings');
    return res.json();
  },
};
