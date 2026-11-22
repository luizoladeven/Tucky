import { useEffect, useState, useCallback } from 'react';
import { api } from '../../services/api';
import {
  NOTE_BANNER_PRESETS,
  NoteBannerPreset,
  resolveCatalogImageSrc,
  setLiveBannerRegistry,
} from './notesBanners';
import {
  NOTE_THEMES,
  NOTE_THEME_LIST,
  NoteThemeSpec,
  setLiveThemeRegistry,
} from './notesThemes';

interface CatalogSnapshot {
  banners: NoteBannerPreset[];
  themes: NoteThemeSpec[];
  themeMap: Record<string, NoteThemeSpec>;
  loadedFromServer: boolean;
  isLoading: boolean;
}

let snapshot: CatalogSnapshot = {
  banners: NOTE_BANNER_PRESETS,
  themes: NOTE_THEME_LIST,
  themeMap: { ...NOTE_THEMES },
  loadedFromServer: false,
  isLoading: false,
};

let lastFetchAt = 0;
let inflightPromise: Promise<void> | null = null;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((fn) => fn());
}

function mapServerBanner(raw: any): NoteBannerPreset {
  return {
    id: String(raw.id),
    category: raw.category,
    labelPt: String(raw.labelPt || raw.label_pt || raw.id),
    labelEn: String(raw.labelEn || raw.label_en || raw.labelPt || raw.id),
    src: resolveCatalogImageSrc(raw.imageUrl || raw.image_url, raw.id),
  };
}

function mapServerTheme(raw: any): NoteThemeSpec {
  return {
    id: String(raw.id),
    name: String(raw.name || raw.id),
    taglinePt: String(raw.taglinePt || ''),
    taglineEn: String(raw.taglineEn || ''),
    isDarkSurface: Boolean(raw.isDarkSurface),
    canvasBg: String(raw.canvasBg || '#0E0E13'),
    cardSurface: String(raw.cardSurface || '#17171F'),
    elevatedSurface: String(raw.elevatedSurface || '#22222E'),
    textPrimary: String(raw.textPrimary || '#F6F4EF'),
    textSecondary: String(raw.textSecondary || '#B5B2C2'),
    textMuted: String(raw.textMuted || '#7B778C'),
    accent: String(raw.accent || '#FFC629'),
    accentContrast: String(raw.accentContrast || '#111116'),
    border: String(raw.border || '#2D2D3A'),
    divider: String(raw.divider || 'rgba(255, 255, 255, 0.12)'),
    defaultTitleFont: String(raw.defaultTitleFont || 'dm-sans'),
    defaultBodyFont: String(raw.defaultBodyFont || 'dm-sans'),
    defaultBannerPresetId: String(raw.defaultBannerPresetId || ''),
    patternStyle: String(raw.patternStyle || 'minimal-clean'),
  };
}

export async function refreshNotesCatalog(force = false): Promise<void> {
  const now = Date.now();
  if (!force && snapshot.loadedFromServer && now - lastFetchAt < 15000) {
    return;
  }
  if (inflightPromise && !force) {
    return inflightPromise;
  }

  snapshot = { ...snapshot, isLoading: true };
  notify();

  inflightPromise = (async () => {
    try {
      const data = await api.getNotesCatalog();
      if (data && Array.isArray(data.banners) && Array.isArray(data.themes)) {
        const nextBanners = data.banners.map(mapServerBanner);
        const nextThemes = data.themes.map(mapServerTheme);
        const nextMap = nextThemes.reduce<Record<string, NoteThemeSpec>>((acc, t) => {
          acc[t.id] = t;
          return acc;
        }, {});

        setLiveBannerRegistry(nextBanners);
        setLiveThemeRegistry(nextThemes);

        snapshot = {
          banners: nextBanners,
          themes: nextThemes,
          themeMap: nextMap,
          loadedFromServer: true,
          isLoading: false,
        };
        lastFetchAt = Date.now();
      } else {
        snapshot = { ...snapshot, isLoading: false };
      }
    } catch {
      snapshot = { ...snapshot, isLoading: false };
    } finally {
      inflightPromise = null;
      notify();
    }
  })();

  return inflightPromise;
}

export function invalidateNotesCatalog(): void {
  lastFetchAt = 0;
  refreshNotesCatalog(true);
}

export function useNotesCatalog() {
  const [state, setState] = useState<CatalogSnapshot>(snapshot);

  useEffect(() => {
    const sync = () => setState(snapshot);
    listeners.add(sync);
    refreshNotesCatalog(false);
    return () => {
      listeners.delete(sync);
    };
  }, []);

  const getTheme = useCallback(
    (themeId?: string | null): NoteThemeSpec => {
      if (themeId && state.themeMap[themeId]) return state.themeMap[themeId];
      if (state.themes.length > 0) return state.themes[0];
      return (themeId && NOTE_THEMES[themeId]) || NOTE_THEMES.midnight;
    },
    [state]
  );

  return {
    banners: state.banners,
    themes: state.themes,
    themeMap: state.themeMap,
    isLoading: state.isLoading,
    loadedFromServer: state.loadedFromServer,
    getTheme,
    refreshCatalog: () => refreshNotesCatalog(true),
  };
}
