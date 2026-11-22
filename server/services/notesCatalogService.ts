import crypto from 'crypto';
import { db } from '../db.js';

export type CatalogStatus = 'draft' | 'published';

export const ALLOWED_BANNER_CATEGORIES = [
  'midnight',
  'cozy-paper',
  'soft-pink',
  'dark-academia',
  'botanical',
  'y2k',
  'minimal',
] as const;

export type BannerCategoryId = (typeof ALLOWED_BANNER_CATEGORIES)[number];

export interface NoteThemePalette {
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
}

export interface CatalogBannerRecord {
  id: string;
  category: BannerCategoryId;
  labelPt: string;
  labelEn: string;
  imageUrl: string;
  status: CatalogStatus;
  isDefault: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface CatalogThemeRecord {
  id: string;
  name: string;
  taglinePt: string;
  taglineEn: string;
  isDarkSurface: boolean;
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
  defaultTitleFont: string;
  defaultBodyFont: string;
  defaultBannerPresetId: string;
  patternStyle: string;
  status: CatalogStatus;
  isDefault: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

const DEFAULT_BANNERS: Array<{
  id: string;
  category: BannerCategoryId;
  labelPt: string;
  labelEn: string;
  imageUrl: string;
  sortOrder: number;
}> = [
  { id: 'midnight-moon', category: 'midnight', labelPt: 'Lua Crepuscular', labelEn: 'Twilight Moon', imageUrl: 'preset:midnight-moon', sortOrder: 1 },
  { id: 'midnight-galaxy', category: 'midnight', labelPt: 'Noite na Montanha', labelEn: 'Mountain Night', imageUrl: 'preset:midnight-galaxy', sortOrder: 2 },
  { id: 'midnight-aurora', category: 'midnight', labelPt: 'Cometas Dourados', labelEn: 'Golden Comets', imageUrl: 'preset:midnight-aurora', sortOrder: 3 },

  { id: 'cozy-desk', category: 'cozy-paper', labelPt: 'Flores Secas', labelEn: 'Pressed Blooms', imageUrl: 'preset:cozy-desk', sortOrder: 4 },
  { id: 'cozy-linen', category: 'cozy-paper', labelPt: 'Chá da Manhã', labelEn: 'Morning Tea', imageUrl: 'preset:cozy-linen', sortOrder: 5 },
  { id: 'cozy-cafe', category: 'cozy-paper', labelPt: 'Caderno & Café', labelEn: 'Sketchbook Latte', imageUrl: 'preset:cozy-cafe', sortOrder: 6 },

  { id: 'pink-hearts', category: 'soft-pink', labelPt: 'Corações Aquarela', labelEn: 'Watercolor Hearts', imageUrl: 'preset:pink-hearts', sortOrder: 7 },
  { id: 'pink-clouds', category: 'soft-pink', labelPt: 'Nuvens Sakura', labelEn: 'Sakura Clouds', imageUrl: 'preset:pink-clouds', sortOrder: 8 },
  { id: 'pink-ribbon', category: 'soft-pink', labelPt: 'Cetim & Pérolas', labelEn: 'Satin & Pearls', imageUrl: 'preset:pink-ribbon', sortOrder: 9 },

  { id: 'academia-library', category: 'dark-academia', labelPt: 'Luminária Clássica', labelEn: 'Library Lamp', imageUrl: 'preset:academia-library', sortOrder: 10 },
  { id: 'academia-desk', category: 'dark-academia', labelPt: 'Diário à Vela', labelEn: 'Candlelight Desk', imageUrl: 'preset:academia-desk', sortOrder: 11 },
  { id: 'academia-arch', category: 'dark-academia', labelPt: 'Janela Gótica', labelEn: 'Rainy Study Arch', imageUrl: 'preset:academia-arch', sortOrder: 12 },

  { id: 'botanical-leaves', category: 'botanical', labelPt: 'Ramos de Oliveira', labelEn: 'Olive Branches', imageUrl: 'preset:botanical-leaves', sortOrder: 13 },
  { id: 'botanical-fern', category: 'botanical', labelPt: 'Estufa Verde', labelEn: 'Greenhouse Ferns', imageUrl: 'preset:botanical-fern', sortOrder: 14 },
  { id: 'botanical-herbs', category: 'botanical', labelPt: 'Herbário Lavanda', labelEn: 'Herbarium Lavender', imageUrl: 'preset:botanical-herbs', sortOrder: 15 },

  { id: 'y2k-stars', category: 'y2k', labelPt: 'Estrelas Holográficas', labelEn: 'Holo Stars', imageUrl: 'preset:y2k-stars', sortOrder: 16 },
  { id: 'y2k-chrome', category: 'y2k', labelPt: 'Cromo Líquido', labelEn: 'Liquid Chrome', imageUrl: 'preset:y2k-chrome', sortOrder: 17 },
  { id: 'y2k-pixel', category: 'y2k', labelPt: 'Horizonte Cristal', labelEn: 'Crystal Horizon', imageUrl: 'preset:y2k-pixel', sortOrder: 18 },

  { id: 'minimal-arch', category: 'minimal', labelPt: 'Arcos Travertino', labelEn: 'Travertine Arches', imageUrl: 'preset:minimal-arch', sortOrder: 19 },
  { id: 'minimal-sand', category: 'minimal', labelPt: 'Ondas Alabastro', labelEn: 'Alabaster Waves', imageUrl: 'preset:minimal-sand', sortOrder: 20 },
  { id: 'minimal-mono', category: 'minimal', labelPt: 'Tinta Carvão', labelEn: 'Charcoal Ink', imageUrl: 'preset:minimal-mono', sortOrder: 21 },
];

const DEFAULT_THEMES: Array<{
  id: string;
  name: string;
  taglinePt: string;
  taglineEn: string;
  isDarkSurface: boolean;
  palette: NoteThemePalette;
  defaultTitleFont: string;
  defaultBodyFont: string;
  defaultBannerPresetId: string;
  patternStyle: string;
  sortOrder: number;
}> = [
  {
    id: 'midnight',
    name: 'Midnight',
    taglinePt: 'Noite estrelada e aconchegante',
    taglineEn: 'Dreamy late-night journal',
    isDarkSurface: true,
    palette: {
      canvasBg: '#0E0E13',
      cardSurface: '#17171F',
      elevatedSurface: '#22222E',
      textPrimary: '#F6F4EF',
      textSecondary: '#B5B2C2',
      textMuted: '#7B778C',
      accent: '#FFC629',
      accentContrast: '#111116',
      border: '#2D2D3A',
      divider: 'rgba(255, 255, 255, 0.12)',
    },
    defaultTitleFont: 'caveat',
    defaultBodyFont: 'caveat',
    defaultBannerPresetId: 'midnight-moon',
    patternStyle: 'starfield',
    sortOrder: 1,
  },
  {
    id: 'cozy-paper',
    name: 'Cozy Paper',
    taglinePt: 'Papel creme e café da manhã',
    taglineEn: 'Warm paper & morning tea',
    isDarkSurface: false,
    palette: {
      canvasBg: '#F6EFE0',
      cardSurface: '#FFFDF7',
      elevatedSurface: '#F3E9D2',
      textPrimary: '#2D2118',
      textSecondary: '#6F5B4B',
      textMuted: '#9B8776',
      accent: '#D97706',
      accentContrast: '#FFFFFF',
      border: '#DFD2B7',
      divider: 'rgba(45, 33, 24, 0.14)',
    },
    defaultTitleFont: 'lora',
    defaultBodyFont: 'nunito',
    defaultBannerPresetId: 'cozy-desk',
    patternStyle: 'paper-dots',
    sortOrder: 2,
  },
  {
    id: 'soft-pink',
    name: 'Soft Pink',
    taglinePt: 'Pétalas suaves e fitas',
    taglineEn: 'Blush petals & ribbons',
    isDarkSurface: false,
    palette: {
      canvasBg: '#FFEBF2',
      cardSurface: '#FFF9FB',
      elevatedSurface: '#FFE0EB',
      textPrimary: '#432531',
      textSecondary: '#8B5B6E',
      textMuted: '#B38597',
      accent: '#EC4899',
      accentContrast: '#FFFFFF',
      border: '#F2C7D7',
      divider: 'rgba(67, 37, 49, 0.12)',
    },
    defaultTitleFont: 'playfair',
    defaultBodyFont: 'dm-sans',
    defaultBannerPresetId: 'pink-hearts',
    patternStyle: 'hearts-soft',
    sortOrder: 3,
  },
  {
    id: 'dark-academia',
    name: 'Dark Academia',
    taglinePt: 'Biblioteca clássica e luz âmbar',
    taglineEn: 'Antique study & candlelight',
    isDarkSurface: true,
    palette: {
      canvasBg: '#17120E',
      cardSurface: '#211A14',
      elevatedSurface: '#2C231B',
      textPrimary: '#F2E8D5',
      textSecondary: '#C5B59B',
      textMuted: '#8D7C64',
      accent: '#D49B4B',
      accentContrast: '#17120E',
      border: '#3C3025',
      divider: 'rgba(242, 232, 213, 0.14)',
    },
    defaultTitleFont: 'playfair',
    defaultBodyFont: 'lora',
    defaultBannerPresetId: 'academia-library',
    patternStyle: 'library-grain',
    sortOrder: 4,
  },
  {
    id: 'botanical',
    name: 'Botanical',
    taglinePt: 'Jardim calmo e folhas secas',
    taglineEn: 'Calm sage & herbarium leaves',
    isDarkSurface: false,
    palette: {
      canvasBg: '#EAF1E6',
      cardSurface: '#FAFDF8',
      elevatedSurface: '#DFEAD8',
      textPrimary: '#1E2F23',
      textSecondary: '#546E5A',
      textMuted: '#809986',
      accent: '#4D7C5B',
      accentContrast: '#FFFFFF',
      border: '#C6D7BF',
      divider: 'rgba(30, 47, 35, 0.14)',
    },
    defaultTitleFont: 'lora',
    defaultBodyFont: 'dm-sans',
    defaultBannerPresetId: 'botanical-leaves',
    patternStyle: 'botanical-wash',
    sortOrder: 5,
  },
  {
    id: 'y2k',
    name: 'Y2K',
    taglinePt: 'Estrelas cromadas e nostalgia 2000',
    taglineEn: 'Glossy stars & 2000s shimmer',
    isDarkSurface: true,
    palette: {
      canvasBg: '#141026',
      cardSurface: '#1D1736',
      elevatedSurface: '#2B224D',
      textPrimary: '#FAF5FF',
      textSecondary: '#C4B5FD',
      textMuted: '#8B7EC8',
      accent: '#FF6EC7',
      accentContrast: '#141026',
      border: '#3B2F68',
      divider: 'rgba(255, 255, 255, 0.14)',
    },
    defaultTitleFont: 'space-grotesk',
    defaultBodyFont: 'dm-sans',
    defaultBannerPresetId: 'y2k-stars',
    patternStyle: 'y2k-grid',
    sortOrder: 6,
  },
  {
    id: 'minimal',
    name: 'Minimal',
    taglinePt: 'Editorial limpo e sereno',
    taglineEn: 'Quiet architectural clarity',
    isDarkSurface: false,
    palette: {
      canvasBg: '#F2F1EE',
      cardSurface: '#FFFFFF',
      elevatedSurface: '#E9E7E2',
      textPrimary: '#18181B',
      textSecondary: '#52525B',
      textMuted: '#A1A1AA',
      accent: '#27272A',
      accentContrast: '#FFFFFF',
      border: '#E2E0D8',
      divider: 'rgba(24, 24, 27, 0.1)',
    },
    defaultTitleFont: 'inter',
    defaultBodyFont: 'inter',
    defaultBannerPresetId: 'minimal-arch',
    patternStyle: 'minimal-clean',
    sortOrder: 7,
  },
  {
    id: 'tucky-yellow',
    name: 'Tucky Yellow',
    taglinePt: 'Solar, alegre e criativo',
    taglineEn: 'Signature sunny Tucky mood',
    isDarkSurface: false,
    palette: {
      canvasBg: '#FFF7D6',
      cardSurface: '#FFFFFF',
      elevatedSurface: '#FEF0B3',
      textPrimary: '#1A160B',
      textSecondary: '#665424',
      textMuted: '#99844D',
      accent: '#FFC629',
      accentContrast: '#111111',
      border: '#EEDB8B',
      divider: 'rgba(26, 22, 11, 0.12)',
    },
    defaultTitleFont: 'nunito',
    defaultBodyFont: 'dm-sans',
    defaultBannerPresetId: 'cozy-cafe',
    patternStyle: 'warm-grid',
    sortOrder: 8,
  },
];

const ALLOWED_FONTS = new Set([
  'dm-sans',
  'caveat',
  'lora',
  'playfair',
  'nunito',
  'space-grotesk',
  'inter',
  'jetbrains',
]);

const ALLOWED_PATTERNS = new Set([
  'paper-dots',
  'starfield',
  'hearts-soft',
  'library-grain',
  'botanical-wash',
  'y2k-grid',
  'minimal-clean',
  'warm-grid',
]);

function sanitizeSlug(input: string, fallbackPrefix: string): string {
  const cleaned = (input || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned || `${fallbackPrefix}-${Date.now().toString(36)}`;
}

function sanitizeText(input: unknown, maxLen: number): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .trim()
    .slice(0, maxLen);
}

function isSafeColorToken(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(trimmed)) return true;
  if (/^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/.test(trimmed)) {
    return true;
  }
  return false;
}

function validateBannerImageUrl(raw: unknown): string {
  if (typeof raw !== 'string' || !raw.trim()) {
    throw new Error('Imagem do banner é obrigatória.');
  }
  const trimmed = raw.trim();
  if (/^preset:[a-z0-9-]+$/i.test(trimmed)) {
    return trimmed;
  }
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=]+)$/i.test(trimmed)) {
    const b64 = trimmed.split(',')[1] || '';
    const approxBytes = Math.ceil((b64.length * 3) / 4);
    if (approxBytes <= 0 || approxBytes > 750 * 1024) {
      throw new Error('Imagem enviada excede o limite máximo permitido de 750KB.');
    }
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      if (trimmed.length > 2048) {
        throw new Error('URL da imagem muito longa.');
      }
      return trimmed;
    }
  } catch {
    // ignore URL parse error and fall through
  }
  throw new Error('Formato de imagem inválido. Envie PNG, JPEG, WebP, GIF ou URL HTTP/HTTPS.');
}

function validatePalette(input: any, fallback?: NoteThemePalette): NoteThemePalette {
  const base = fallback || {
    canvasBg: '#FAF6EE',
    cardSurface: '#FFFFFF',
    elevatedSurface: '#F3ECE0',
    textPrimary: '#1A160B',
    textSecondary: '#665424',
    textMuted: '#99844D',
    accent: '#FFC629',
    accentContrast: '#111111',
    border: '#DFD2B7',
    divider: 'rgba(26, 22, 11, 0.12)',
  };
  const keys: Array<keyof NoteThemePalette> = [
    'canvasBg',
    'cardSurface',
    'elevatedSurface',
    'textPrimary',
    'textSecondary',
    'textMuted',
    'accent',
    'accentContrast',
    'border',
    'divider',
  ];

  const out: Record<string, string> = {};
  for (const k of keys) {
    const candidate = input?.[k];
    if (candidate !== undefined && candidate !== '') {
      if (!isSafeColorToken(candidate)) {
        throw new Error(`Cor inválida para o token "${k}". Use hexadecimal (#RRGGBB) ou rgba().`);
      }
      out[k] = candidate.trim();
    } else {
      out[k] = base[k];
    }
  }
  return out as unknown as NoteThemePalette;
}

function mapBannerRow(r: any): CatalogBannerRecord {
  return {
    id: r.id,
    category: r.category,
    labelPt: r.label_pt,
    labelEn: r.label_en,
    imageUrl: r.image_url,
    status: r.status === 'published' ? 'published' : 'draft',
    isDefault: Boolean(r.is_default),
    sortOrder: Number(r.sort_order || 0),
    createdAt: new Date(r.created_at).toISOString(),
    updatedAt: new Date(r.updated_at).toISOString(),
  };
}

function mapThemeRow(r: any): CatalogThemeRecord {
  const p = r.palette_json || {};
  return {
    id: r.id,
    name: r.name,
    taglinePt: r.tagline_pt || '',
    taglineEn: r.tagline_en || '',
    isDarkSurface: Boolean(r.is_dark_surface),
    canvasBg: p.canvasBg || '#0E0E13',
    cardSurface: p.cardSurface || '#17171F',
    elevatedSurface: p.elevatedSurface || '#22222E',
    textPrimary: p.textPrimary || '#F6F4EF',
    textSecondary: p.textSecondary || '#B5B2C2',
    textMuted: p.textMuted || '#7B778C',
    accent: p.accent || '#FFC629',
    accentContrast: p.accentContrast || '#111116',
    border: p.border || '#2D2D3A',
    divider: p.divider || 'rgba(255, 255, 255, 0.12)',
    defaultTitleFont: r.default_title_font || 'dm-sans',
    defaultBodyFont: r.default_body_font || 'dm-sans',
    defaultBannerPresetId: r.default_banner_preset_id || '',
    patternStyle: r.pattern_style || 'minimal-clean',
    status: r.status === 'published' ? 'published' : 'draft',
    isDefault: Boolean(r.is_default),
    sortOrder: Number(r.sort_order || 0),
    createdAt: new Date(r.created_at).toISOString(),
    updatedAt: new Date(r.updated_at).toISOString(),
  };
}

let seedInitialized = false;
let seedPromise: Promise<void> | null = null;

async function ensureCatalogSeeded(): Promise<void> {
  if (seedInitialized) return;
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    const pool = db.getPool();
    const client = await pool.connect();
    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS note_catalog_meta (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS note_banner_catalog (
          id TEXT PRIMARY KEY,
          category TEXT NOT NULL,
          label_pt TEXT NOT NULL,
          label_en TEXT NOT NULL,
          image_url TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'draft',
          is_default BOOLEAN NOT NULL DEFAULT FALSE,
          sort_order INT NOT NULL DEFAULT 0,
          created_by TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_note_banner_catalog_cat_status ON note_banner_catalog(category, status, sort_order);

        CREATE TABLE IF NOT EXISTS note_theme_catalog (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          tagline_pt TEXT NOT NULL DEFAULT '',
          tagline_en TEXT NOT NULL DEFAULT '',
          is_dark_surface BOOLEAN NOT NULL DEFAULT FALSE,
          palette_json JSONB NOT NULL,
          default_title_font TEXT NOT NULL DEFAULT 'dm-sans',
          default_body_font TEXT NOT NULL DEFAULT 'dm-sans',
          default_banner_preset_id TEXT NOT NULL DEFAULT '',
          pattern_style TEXT NOT NULL DEFAULT 'minimal-clean',
          status TEXT NOT NULL DEFAULT 'draft',
          is_default BOOLEAN NOT NULL DEFAULT FALSE,
          sort_order INT NOT NULL DEFAULT 0,
          created_by TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_note_theme_catalog_status ON note_theme_catalog(status, sort_order);
      `);

      await client.query('BEGIN');
      const metaCheck = await client.query(
        `SELECT value FROM note_catalog_meta WHERE key = 'defaults_seeded_v1' FOR UPDATE`
      );

      if (metaCheck.rows.length === 0) {
        for (const b of DEFAULT_BANNERS) {
          await client.query(
            `INSERT INTO note_banner_catalog (id, category, label_pt, label_en, image_url, status, is_default, sort_order, created_at, updated_at)
             VALUES ($1, $2, $3, $4, $5, 'published', TRUE, $6, NOW(), NOW())
             ON CONFLICT (id) DO NOTHING`,
            [b.id, b.category, b.labelPt, b.labelEn, b.imageUrl, b.sortOrder]
          );
        }

        for (const t of DEFAULT_THEMES) {
          await client.query(
            `INSERT INTO note_theme_catalog (
              id, name, tagline_pt, tagline_en, is_dark_surface, palette_json,
              default_title_font, default_body_font, default_banner_preset_id, pattern_style,
              status, is_default, sort_order, created_at, updated_at
            ) VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9, $10, 'published', TRUE, $11, NOW(), NOW())
            ON CONFLICT (id) DO NOTHING`,
            [
              t.id,
              t.name,
              t.taglinePt,
              t.taglineEn,
              t.isDarkSurface,
              JSON.stringify(t.palette),
              t.defaultTitleFont,
              t.defaultBodyFont,
              t.defaultBannerPresetId,
              t.patternStyle,
              t.sortOrder,
            ]
          );
        }

        await client.query(
          `INSERT INTO note_catalog_meta (key, value, updated_at) VALUES ('defaults_seeded_v1', 'true', NOW())
           ON CONFLICT (key) DO NOTHING`
        );
      }

      await client.query('COMMIT');
      seedInitialized = true;
    } catch (err) {
      try {
        await client.query('ROLLBACK');
      } catch {}
      throw err;
    } finally {
      client.release();
    }
  })().catch((err) => {
    seedPromise = null;
    throw err;
  });

  return seedPromise;
}

async function recordAudit(
  adminId: string,
  action: string,
  targetType: string,
  targetId: string,
  details: Record<string, any>,
  meta?: { ipAddress?: string; userAgent?: string }
) {
  try {
    const auditId = 'aud_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);
    await db.query(
      `INSERT INTO admin_audit_logs (id, admin_id, action, target_type, target_id, details, ip_address, user_agent, created_at)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, NOW())`,
      [
        auditId,
        adminId,
        action,
        targetType,
        targetId,
        JSON.stringify(details),
        meta?.ipAddress || null,
        meta?.userAgent || null,
      ]
    );
  } catch (err) {
    console.warn('[NotesCatalog Audit Warning]:', err);
  }
}

export const notesCatalogService = {
  async ensureReady() {
    await ensureCatalogSeeded();
  },

  async getPublicCatalog() {
    await ensureCatalogSeeded();
    const [bannersRes, themesRes] = await Promise.all([
      db.query(
        `SELECT * FROM note_banner_catalog WHERE status = 'published' ORDER BY sort_order ASC, created_at DESC`
      ),
      db.query(
        `SELECT * FROM note_theme_catalog WHERE status = 'published' ORDER BY sort_order ASC, created_at DESC`
      ),
    ]);

    return {
      banners: bannersRes.rows.map(mapBannerRow),
      themes: themesRes.rows.map(mapThemeRow),
    };
  },

  async isThemeKnownOrPublished(themeId: string): Promise<boolean> {
    await ensureCatalogSeeded();
    const res = await db.query(
      `SELECT 1 FROM note_theme_catalog WHERE id = $1 AND status = 'published' LIMIT 1`,
      [themeId]
    );
    return res.rows.length > 0;
  },

  async getAdminDashboardData() {
    await ensureCatalogSeeded();

    const [
      bannersRes,
      themesRes,
      totalNotesRes,
      themeUsageRes,
    ] = await Promise.all([
      db.query(`SELECT * FROM note_banner_catalog ORDER BY sort_order ASC, created_at DESC`),
      db.query(`SELECT * FROM note_theme_catalog ORDER BY sort_order ASC, created_at DESC`),
      db.query(`SELECT COUNT(*)::int AS total_books FROM notes WHERE deleted_at IS NULL`),
      db.query(`
        SELECT theme_id, COUNT(*)::int AS count
        FROM notes
        WHERE deleted_at IS NULL
        GROUP BY theme_id
        ORDER BY count DESC, theme_id ASC
      `),
    ]);

    const banners = bannersRes.rows.map(mapBannerRow);
    const themes = themesRes.rows.map(mapThemeRow);
    const totalBooks = Number(totalNotesRes.rows[0]?.total_books || 0);

    const themeMap = new Map(themes.map((t) => [t.id, t]));
    const usageCountMap = new Map<string, number>();

    for (const row of themeUsageRes.rows) {
      usageCountMap.set(String(row.theme_id || 'midnight'), Number(row.count || 0));
    }

    const themeDistribution = themeUsageRes.rows.map((row: any) => {
      const id = String(row.theme_id || 'midnight');
      const count = Number(row.count || 0);
      const themeSpec = themeMap.get(id);
      const percentage = totalBooks > 0 ? Math.round((count / totalBooks) * 1000) / 10 : 0;
      return {
        themeId: id,
        themeName: themeSpec?.name || id,
        accent: themeSpec?.accent || '#FFC629',
        cardSurface: themeSpec?.cardSurface || '#17171F',
        isDarkSurface: themeSpec ? themeSpec.isDarkSurface : true,
        status: themeSpec?.status || 'removed',
        isRemoved: !themeSpec,
        count,
        percentage,
      };
    });

    const themesWithUsage = themes.map((t) => ({
      ...t,
      booksCount: usageCountMap.get(t.id) || 0,
    }));

    return {
      stats: {
        totalBooks,
        publishedBanners: banners.filter((b) => b.status === 'published').length,
        draftBanners: banners.filter((b) => b.status === 'draft').length,
        totalBanners: banners.length,
        publishedThemes: themes.filter((t) => t.status === 'published').length,
        draftThemes: themes.filter((t) => t.status === 'draft').length,
        totalThemes: themes.length,
      },
      themeDistribution,
      banners,
      themes: themesWithUsage,
    };
  },

  async createBanner(
    adminId: string,
    data: {
      category: string;
      labelPt: string;
      labelEn?: string;
      imageUrl: string;
      status?: CatalogStatus;
    },
    meta?: { ipAddress?: string; userAgent?: string }
  ) {
    await ensureCatalogSeeded();

    if (!ALLOWED_BANNER_CATEGORIES.includes(data.category as BannerCategoryId)) {
      throw new Error('Categoria de banner inválida.');
    }
    const labelPt = sanitizeText(data.labelPt, 80);
    if (!labelPt) {
      throw new Error('O nome do banner em português é obrigatório.');
    }
    const labelEn = sanitizeText(data.labelEn || labelPt, 80) || labelPt;
    const imageUrl = validateBannerImageUrl(data.imageUrl);
    const status: CatalogStatus = data.status === 'published' ? 'published' : 'draft';

    const baseSlug = sanitizeSlug(labelPt, 'banner');
    let finalId = `${data.category}-${baseSlug}`.slice(0, 64);
    const existsRes = await db.query(`SELECT 1 FROM note_banner_catalog WHERE id = $1`, [finalId]);
    if (existsRes.rows.length > 0) {
      finalId = `${finalId.slice(0, 52)}-${Date.now().toString(36)}`;
    }

    const orderRes = await db.query(`SELECT COALESCE(MAX(sort_order), 0)::int AS max_order FROM note_banner_catalog`);
    const nextOrder = Number(orderRes.rows[0]?.max_order || 0) + 1;

    const res = await db.query(
      `INSERT INTO note_banner_catalog (id, category, label_pt, label_en, image_url, status, is_default, sort_order, created_by, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, FALSE, $7, $8, NOW(), NOW())
       RETURNING *`,
      [finalId, data.category, labelPt, labelEn, imageUrl, status, nextOrder, adminId]
    );

    const banner = mapBannerRow(res.rows[0]);
    await recordAudit(adminId, 'TUCKY_NOTES_BANNER_CREATE', 'note_banner', banner.id, {
      category: banner.category,
      labelPt: banner.labelPt,
      status: banner.status,
    }, meta);

    return banner;
  },

  async updateBanner(
    adminId: string,
    id: string,
    updates: {
      category?: string;
      labelPt?: string;
      labelEn?: string;
      imageUrl?: string;
      status?: CatalogStatus;
    },
    meta?: { ipAddress?: string; userAgent?: string }
  ) {
    await ensureCatalogSeeded();
    const existingRes = await db.query(`SELECT * FROM note_banner_catalog WHERE id = $1`, [id]);
    if (existingRes.rows.length === 0) {
      throw new Error('Banner não encontrado.');
    }

    const setClauses: string[] = [];
    const values: any[] = [id];
    let idx = 2;

    if (updates.category !== undefined) {
      if (!ALLOWED_BANNER_CATEGORIES.includes(updates.category as BannerCategoryId)) {
        throw new Error('Categoria de banner inválida.');
      }
      setClauses.push(`category = $${idx++}`);
      values.push(updates.category);
    }

    if (updates.labelPt !== undefined) {
      const cleanPt = sanitizeText(updates.labelPt, 80);
      if (!cleanPt) throw new Error('O nome do banner não pode ficar vazio.');
      setClauses.push(`label_pt = $${idx++}`);
      values.push(cleanPt);
    }

    if (updates.labelEn !== undefined) {
      const cleanEn = sanitizeText(updates.labelEn, 80);
      if (!cleanEn) throw new Error('O nome em inglês não pode ficar vazio.');
      setClauses.push(`label_en = $${idx++}`);
      values.push(cleanEn);
    }

    if (updates.imageUrl !== undefined) {
      const validUrl = validateBannerImageUrl(updates.imageUrl);
      setClauses.push(`image_url = $${idx++}`);
      values.push(validUrl);
    }

    if (updates.status !== undefined) {
      if (updates.status !== 'draft' && updates.status !== 'published') {
        throw new Error('Status inválido. Use draft ou published.');
      }
      setClauses.push(`status = $${idx++}`);
      values.push(updates.status);
    }

    if (setClauses.length === 0) {
      return mapBannerRow(existingRes.rows[0]);
    }

    setClauses.push(`updated_at = NOW()`);

    const res = await db.query(
      `UPDATE note_banner_catalog SET ${setClauses.join(', ')} WHERE id = $1 RETURNING *`,
      values
    );

    const banner = mapBannerRow(res.rows[0]);
    await recordAudit(adminId, 'TUCKY_NOTES_BANNER_UPDATE', 'note_banner', banner.id, {
      category: banner.category,
      labelPt: banner.labelPt,
      status: banner.status,
    }, meta);

    return banner;
  },

  async deleteBanner(adminId: string, id: string, meta?: { ipAddress?: string; userAgent?: string }) {
    await ensureCatalogSeeded();
    const res = await db.query(
      `DELETE FROM note_banner_catalog WHERE id = $1 RETURNING id, category, label_pt, is_default`,
      [id]
    );
    if (res.rows.length === 0) {
      throw new Error('Banner não encontrado.');
    }
    const deleted = res.rows[0];
    await recordAudit(adminId, 'TUCKY_NOTES_BANNER_DELETE', 'note_banner', id, {
      category: deleted.category,
      labelPt: deleted.label_pt,
      wasDefault: Boolean(deleted.is_default),
    }, meta);
    return true;
  },

  async createTheme(
    adminId: string,
    data: {
      id?: string;
      name: string;
      taglinePt?: string;
      taglineEn?: string;
      isDarkSurface?: boolean;
      palette: NoteThemePalette;
      defaultTitleFont?: string;
      defaultBodyFont?: string;
      defaultBannerPresetId?: string;
      patternStyle?: string;
      status?: CatalogStatus;
    },
    meta?: { ipAddress?: string; userAgent?: string }
  ) {
    await ensureCatalogSeeded();

    const name = sanitizeText(data.name, 60);
    if (!name) {
      throw new Error('O nome do tema é obrigatório.');
    }

    const taglinePt = sanitizeText(data.taglinePt || '', 120);
    const taglineEn = sanitizeText(data.taglineEn || taglinePt, 120);
    const isDarkSurface = Boolean(data.isDarkSurface);
    const palette = validatePalette(data.palette);
    const defaultTitleFont = ALLOWED_FONTS.has(data.defaultTitleFont || '') ? data.defaultTitleFont! : 'dm-sans';
    const defaultBodyFont = ALLOWED_FONTS.has(data.defaultBodyFont || '') ? data.defaultBodyFont! : 'dm-sans';
    const defaultBannerPresetId = sanitizeText(data.defaultBannerPresetId || '', 80);
    const patternStyle = ALLOWED_PATTERNS.has(data.patternStyle || '') ? data.patternStyle! : 'minimal-clean';
    const status: CatalogStatus = data.status === 'published' ? 'published' : 'draft';

    const baseId = sanitizeSlug(data.id || name, 'theme');
    let finalId = baseId;
    const existsRes = await db.query(`SELECT 1 FROM note_theme_catalog WHERE id = $1`, [finalId]);
    if (existsRes.rows.length > 0) {
      finalId = `${baseId.slice(0, 52)}-${Date.now().toString(36)}`;
    }

    const orderRes = await db.query(`SELECT COALESCE(MAX(sort_order), 0)::int AS max_order FROM note_theme_catalog`);
    const nextOrder = Number(orderRes.rows[0]?.max_order || 0) + 1;

    const res = await db.query(
      `INSERT INTO note_theme_catalog (
        id, name, tagline_pt, tagline_en, is_dark_surface, palette_json,
        default_title_font, default_body_font, default_banner_preset_id, pattern_style,
        status, is_default, sort_order, created_by, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9, $10, $11, FALSE, $12, $13, NOW(), NOW())
      RETURNING *`,
      [
        finalId,
        name,
        taglinePt,
        taglineEn,
        isDarkSurface,
        JSON.stringify(palette),
        defaultTitleFont,
        defaultBodyFont,
        defaultBannerPresetId,
        patternStyle,
        status,
        nextOrder,
        adminId,
      ]
    );

    const theme = mapThemeRow(res.rows[0]);
    await recordAudit(adminId, 'TUCKY_NOTES_THEME_CREATE', 'note_theme', theme.id, {
      name: theme.name,
      status: theme.status,
      isDarkSurface: theme.isDarkSurface,
    }, meta);

    return theme;
  },

  async updateTheme(
    adminId: string,
    id: string,
    updates: {
      name?: string;
      taglinePt?: string;
      taglineEn?: string;
      isDarkSurface?: boolean;
      palette?: Partial<NoteThemePalette>;
      defaultTitleFont?: string;
      defaultBodyFont?: string;
      defaultBannerPresetId?: string;
      patternStyle?: string;
      status?: CatalogStatus;
    },
    meta?: { ipAddress?: string; userAgent?: string }
  ) {
    await ensureCatalogSeeded();
    const existingRes = await db.query(`SELECT * FROM note_theme_catalog WHERE id = $1`, [id]);
    if (existingRes.rows.length === 0) {
      throw new Error('Tema não encontrado.');
    }
    const existing = mapThemeRow(existingRes.rows[0]);

    const setClauses: string[] = [];
    const values: any[] = [id];
    let idx = 2;

    if (updates.name !== undefined) {
      const cleanName = sanitizeText(updates.name, 60);
      if (!cleanName) throw new Error('O nome do tema não pode ficar vazio.');
      setClauses.push(`name = $${idx++}`);
      values.push(cleanName);
    }

    if (updates.taglinePt !== undefined) {
      setClauses.push(`tagline_pt = $${idx++}`);
      values.push(sanitizeText(updates.taglinePt, 120));
    }

    if (updates.taglineEn !== undefined) {
      setClauses.push(`tagline_en = $${idx++}`);
      values.push(sanitizeText(updates.taglineEn, 120));
    }

    if (updates.isDarkSurface !== undefined) {
      setClauses.push(`is_dark_surface = $${idx++}`);
      values.push(Boolean(updates.isDarkSurface));
    }

    if (updates.palette !== undefined) {
      const mergedPalette = validatePalette(updates.palette, {
        canvasBg: existing.canvasBg,
        cardSurface: existing.cardSurface,
        elevatedSurface: existing.elevatedSurface,
        textPrimary: existing.textPrimary,
        textSecondary: existing.textSecondary,
        textMuted: existing.textMuted,
        accent: existing.accent,
        accentContrast: existing.accentContrast,
        border: existing.border,
        divider: existing.divider,
      });
      setClauses.push(`palette_json = $${idx++}::jsonb`);
      values.push(JSON.stringify(mergedPalette));
    }

    if (updates.defaultTitleFont !== undefined) {
      if (!ALLOWED_FONTS.has(updates.defaultTitleFont)) {
        throw new Error('Fonte do título inválida.');
      }
      setClauses.push(`default_title_font = $${idx++}`);
      values.push(updates.defaultTitleFont);
    }

    if (updates.defaultBodyFont !== undefined) {
      if (!ALLOWED_FONTS.has(updates.defaultBodyFont)) {
        throw new Error('Fonte do corpo inválida.');
      }
      setClauses.push(`default_body_font = $${idx++}`);
      values.push(updates.defaultBodyFont);
    }

    if (updates.defaultBannerPresetId !== undefined) {
      setClauses.push(`default_banner_preset_id = $${idx++}`);
      values.push(sanitizeText(updates.defaultBannerPresetId, 80));
    }

    if (updates.patternStyle !== undefined && ALLOWED_PATTERNS.has(updates.patternStyle)) {
      setClauses.push(`pattern_style = $${idx++}`);
      values.push(updates.patternStyle);
    }

    if (updates.status !== undefined) {
      if (updates.status !== 'draft' && updates.status !== 'published') {
        throw new Error('Status inválido. Use draft ou published.');
      }
      setClauses.push(`status = $${idx++}`);
      values.push(updates.status);
    }

    if (setClauses.length === 0) {
      return existing;
    }

    setClauses.push(`updated_at = NOW()`);

    const res = await db.query(
      `UPDATE note_theme_catalog SET ${setClauses.join(', ')} WHERE id = $1 RETURNING *`,
      values
    );

    const updated = mapThemeRow(res.rows[0]);
    await recordAudit(adminId, 'TUCKY_NOTES_THEME_UPDATE', 'note_theme', updated.id, {
      name: updated.name,
      status: updated.status,
      isDarkSurface: updated.isDarkSurface,
    }, meta);

    return updated;
  },

  async deleteTheme(adminId: string, id: string, meta?: { ipAddress?: string; userAgent?: string }) {
    await ensureCatalogSeeded();
    const res = await db.query(
      `DELETE FROM note_theme_catalog WHERE id = $1 RETURNING id, name, is_default`,
      [id]
    );
    if (res.rows.length === 0) {
      throw new Error('Tema não encontrado.');
    }
    const deleted = res.rows[0];
    await recordAudit(adminId, 'TUCKY_NOTES_THEME_DELETE', 'note_theme', id, {
      name: deleted.name,
      wasDefault: Boolean(deleted.is_default),
    }, meta);
    return true;
  },
};
