import express, { Request, Response } from 'express';
import { requireUser } from '../middleware/auth.js';
import type { SpotifyTrackItem } from '../../src/types.js';

export const spotifyRouter = express.Router();

const SPOTIFY_TOKEN_URL = 'https://accounts.spotify.com/api/token';
const SPOTIFY_API_BASE = 'https://api.spotify.com/v1';
const QUOTA_PAUSE_MS = 15 * 60 * 1000;

interface AppTokenCache {
  accessToken: string;
  expiresAt: number;
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

declare global {
  var __spotifyAppToken: AppTokenCache | undefined;
  var __spotifyCache: Map<string, CacheEntry<any>> | undefined;
  var __spotifyQuotaPausedUntil: number | undefined;
}

const spotifyCache: Map<string, CacheEntry<any>> =
  globalThis.__spotifyCache ?? new Map<string, CacheEntry<any>>();
globalThis.__spotifyCache = spotifyCache;

const VIBE_QUERIES: Record<string, string> = {
  all: 'lofi chill aesthetic',
  lofi: 'lofi beats chill',
  pop: 'pop hits upbeat',
  indie: 'indie dream pop',
  rnb: 'r&b soul chill',
};

function getCache<T>(key: string): T | null {
  const entry = spotifyCache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    spotifyCache.delete(key);
    return null;
  }
  return entry.value as T;
}

function setCache<T>(key: string, value: T, ttlMs: number) {
  if (spotifyCache.size > 500) {
    const now = Date.now();
    for (const [k, v] of spotifyCache.entries()) {
      if (v.expiresAt <= now) spotifyCache.delete(k);
    }
    if (spotifyCache.size > 500) {
      const oldest = spotifyCache.keys().next().value;
      if (oldest) spotifyCache.delete(oldest);
    }
  }
  spotifyCache.set(key, { value, expiresAt: Date.now() + ttlMs });
}

function getSpotifyCredentials(): { clientId: string; clientSecret: string } | null {
  const clientId = String(process.env.SPOTIFY_CLIENT_ID || '').trim();
  const clientSecret = String(process.env.SPOTIFY_CLIENT_SECRET || '').trim();
  if (
    !clientId ||
    !clientSecret ||
    clientId === 'MY_SPOTIFY_CLIENT_ID' ||
    clientSecret === 'MY_SPOTIFY_CLIENT_SECRET'
  ) {
    return null;
  }
  return { clientId, clientSecret };
}

class SpotifyApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly retryAfter?: number;

  constructor(status: number, code: string, message: string, retryAfter?: number) {
    super(message);
    this.status = status;
    this.code = code;
    this.retryAfter = retryAfter;
  }
}

function mapSpotifyTrack(raw: any): SpotifyTrackItem | null {
  if (!raw || typeof raw !== 'object' || !raw.id) return null;
  const images = Array.isArray(raw.album?.images) ? raw.album.images : [];
  const bestImage = images[0]?.url || images[1]?.url || images[2]?.url || null;
  const artists = Array.isArray(raw.artists)
    ? raw.artists.map((a: any) => String(a?.name || '').trim()).filter(Boolean).join(', ')
    : '';
  return {
    id: String(raw.id),
    uri: String(raw.uri || `spotify:track:${raw.id}`),
    name: String(raw.name || 'Faixa sem título'),
    artists: artists || 'Artista no Spotify',
    albumName: String(raw.album?.name || ''),
    albumImageUrl: typeof bestImage === 'string' ? bestImage : null,
    durationMs: Math.max(0, Number(raw.duration_ms || 0)),
    previewUrl: typeof raw.preview_url === 'string' ? raw.preview_url : null,
    externalUrl: String(raw.external_urls?.spotify || `https://open.spotify.com/track/${raw.id}`),
  };
}

function checkQuotaPaused() {
  const pausedUntil = globalThis.__spotifyQuotaPausedUntil || 0;
  if (pausedUntil > Date.now()) {
    const mins = Math.max(1, Math.ceil((pausedUntil - Date.now()) / 60000));
    throw new SpotifyApiError(
      429,
      'QUOTA_EXCEEDED',
      `Cota da API Spotify pausada temporariamente. Tente novamente em cerca de ${mins} min.`
    );
  }
}

async function getAppSpotifyAccessToken(forceRefresh = false): Promise<string> {
  const creds = getSpotifyCredentials();
  if (!creds) {
    throw new SpotifyApiError(
      503,
      'SPOTIFY_NOT_CONFIGURED',
      'As credenciais do Spotify ainda não estão ativas no servidor.'
    );
  }

  const cached = globalThis.__spotifyAppToken;
  if (!forceRefresh && cached && Date.now() < cached.expiresAt - 60_000) {
    return cached.accessToken;
  }

  const basicAuth = Buffer.from(`${creds.clientId}:${creds.clientSecret}`).toString('base64');
  const body = new URLSearchParams({
    grant_type: 'client_credentials',
  });

  const res = await fetch(SPOTIFY_TOKEN_URL, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basicAuth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });

  const data: any = await res.json().catch(() => ({}));
  if (!res.ok || !data?.access_token) {
    globalThis.__spotifyAppToken = undefined;
    throw new SpotifyApiError(
      res.status >= 500 ? 500 : res.status,
      'SPOTIFY_APP_AUTH_FAILED',
      data?.error_description || 'Não foi possível autenticar o aplicativo no Spotify.'
    );
  }

  const expiresIn = Math.max(60, Number(data.expires_in || 3600));
  globalThis.__spotifyAppToken = {
    accessToken: String(data.access_token),
    expiresAt: Date.now() + expiresIn * 1000,
  };

  return globalThis.__spotifyAppToken.accessToken;
}

async function spotifyAppRequest<T = any>(
  pathWithQuery: string,
  attempt = 0
): Promise<T> {
  checkQuotaPaused();

  const accessToken = await getAppSpotifyAccessToken(attempt > 0);
  const url = `${SPOTIFY_API_BASE}${pathWithQuery}`;

  const res = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (res.status === 401 && attempt === 0) {
    globalThis.__spotifyAppToken = undefined;
    return spotifyAppRequest<T>(pathWithQuery, attempt + 1);
  }

  const rawText = await res.text().catch(() => '');
  let parsed: any = null;
  if (rawText) {
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = null;
    }
  }

  if (res.status === 429) {
    const reason = String(parsed?.reason || parsed?.error?.reason || '').toUpperCase();
    if (reason === 'QUOTA_EXCEEDED') {
      globalThis.__spotifyQuotaPausedUntil = Date.now() + QUOTA_PAUSE_MS;
      throw new SpotifyApiError(
        429,
        'QUOTA_EXCEEDED',
        'Cota da API Spotify excedida temporariamente. As consultas foram pausadas por 15 minutos.'
      );
    }
    const retryAfterSec = Math.max(1, parseInt(res.headers.get('Retry-After') || '2', 10) || 2);
    if (retryAfterSec <= 3 && attempt < 2) {
      await new Promise((r) => setTimeout(r, retryAfterSec * 1000));
      return spotifyAppRequest<T>(pathWithQuery, attempt + 1);
    }
    throw new SpotifyApiError(
      429,
      'RATE_LIMITED',
      `Limite temporário do Spotify. Aguarde ${retryAfterSec}s e tente novamente.`,
      retryAfterSec
    );
  }

  if (res.status === 403) {
    throw new SpotifyApiError(
      403,
      'SPOTIFY_FORBIDDEN',
      'Acesso negado pelo Spotify nas chaves configuradas (verifique se a conta dona do app possui Spotify Premium ativo).'
    );
  }

  if (res.status === 404) {
    throw new SpotifyApiError(
      404,
      'SPOTIFY_NOT_FOUND',
      parsed?.error?.message || 'Faixa não encontrada no Spotify.'
    );
  }

  if (!res.ok) {
    throw new SpotifyApiError(
      res.status >= 500 ? 500 : res.status,
      'SPOTIFY_API_ERROR',
      parsed?.error?.message || 'Erro ao consultar o catálogo do Spotify.'
    );
  }

  return parsed as T;
}

function sendSpotifyError(res: Response, err: any, fallbackMessage: string) {
  if (err instanceof SpotifyApiError) {
    return res.status(err.status).json({
      error: err.message,
      code: err.code,
      ...(err.retryAfter ? { retryAfter: err.retryAfter } : {}),
    });
  }
  return res.status(500).json({
    error: err?.message || fallbackMessage,
    code: 'SPOTIFY_INTERNAL_ERROR',
  });
}

// Authenticated app-level Spotify endpoints (no per-user Spotify OAuth required)
spotifyRouter.use(requireUser);

spotifyRouter.get('/status', (_req: Request, res: Response) => {
  const creds = getSpotifyCredentials();
  const pausedUntil = globalThis.__spotifyQuotaPausedUntil || 0;
  res.json({
    configured: Boolean(creds),
    quotaPausedUntil: pausedUntil > Date.now() ? new Date(pausedUntil).toISOString() : null,
  });
});

spotifyRouter.get('/suggestions', async (req: Request, res: Response) => {
  try {
    const rawVibe = String(req.query.vibe || 'all').trim().toLowerCase();
    const vibeKey = VIBE_QUERIES[rawVibe] ? rawVibe : 'all';
    const query = VIBE_QUERIES[vibeKey];

    const cacheKey = `suggestions:${vibeKey}`;
    const cached = getCache<SpotifyTrackItem[]>(cacheKey);
    if (cached) {
      return res.json({ vibe: vibeKey, tracks: cached });
    }

    const params = new URLSearchParams({
      q: query,
      type: 'track',
      limit: '8',
    });
    const data = await spotifyAppRequest<any>(`/search?${params.toString()}`);
    const items = Array.isArray(data?.tracks?.items) ? data.tracks.items : [];
    const tracks = items.map(mapSpotifyTrack).filter(Boolean) as SpotifyTrackItem[];
    setCache(cacheKey, tracks, 30 * 60 * 1000);
    res.json({ vibe: vibeKey, tracks });
  } catch (err: any) {
    sendSpotifyError(res, err, 'Falha ao carregar sugestões do Spotify.');
  }
});

spotifyRouter.get('/search', async (req: Request, res: Response) => {
  try {
    const q = String(req.query.q || '').trim().slice(0, 100);
    if (!q) {
      return res.json({ tracks: [] });
    }

    const cacheKey = `search:${q.toLowerCase()}`;
    const cached = getCache<SpotifyTrackItem[]>(cacheKey);
    if (cached) {
      return res.json({ tracks: cached });
    }

    const params = new URLSearchParams({
      q,
      type: 'track',
      limit: '10',
    });
    const data = await spotifyAppRequest<any>(`/search?${params.toString()}`);
    const items = Array.isArray(data?.tracks?.items) ? data.tracks.items : [];
    const tracks = items.map(mapSpotifyTrack).filter(Boolean) as SpotifyTrackItem[];
    setCache(cacheKey, tracks, 5 * 60 * 1000);
    res.json({ tracks });
  } catch (err: any) {
    sendSpotifyError(res, err, 'Falha ao buscar músicas no Spotify.');
  }
});

spotifyRouter.get('/tracks/:id', async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id || '').trim().replace(/[^a-zA-Z0-9]/g, '');
    if (!id) {
      return res.status(400).json({ error: 'ID de faixa inválido.' });
    }
    const cacheKey = `track:${id}`;
    const cached = getCache<SpotifyTrackItem>(cacheKey);
    if (cached) {
      return res.json({ track: cached });
    }

    const data = await spotifyAppRequest<any>(`/tracks/${encodeURIComponent(id)}`);
    const track = mapSpotifyTrack(data);
    if (!track) {
      return res.status(404).json({ error: 'Faixa não encontrada.' });
    }
    setCache(cacheKey, track, 15 * 60 * 1000);
    res.json({ track });
  } catch (err: any) {
    sendSpotifyError(res, err, 'Falha ao carregar faixa do Spotify.');
  }
});
