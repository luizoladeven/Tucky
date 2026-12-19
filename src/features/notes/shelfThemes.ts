export type ShelfThemeId = 'pink-ivy' | 'classic-wood' | 'matcha-garden' | 'starry-night';

export interface ShelfThemeDefinition {
  id: ShelfThemeId;
  namePt: string;
  nameEn: string;
  subtitlePt: string;
  subtitleEn: string;
  previewWall: string;
  previewPlank: string;
  previewAccent: string;
  hasIvy: boolean;
  hasSakura: boolean;
  hasFairyLights: boolean;
  hasStarLights: boolean;
  isDarkWall: boolean;
  headingColor?: string;
  subtextColor?: string;
  plankColorHex: string;
  wallColorHex: string;
}

export const SHELF_THEME_STORAGE_KEY = 'tucky_notes_shelf_theme';
export const DEFAULT_SHELF_THEME_ID: ShelfThemeId = 'pink-ivy';

export const SHELF_THEMES: ShelfThemeDefinition[] = [
  {
    id: 'pink-ivy',
    namePt: 'Hera Rosa Coquette',
    nameEn: 'Pink Ivy Coquette',
    subtitlePt: 'Parede rosa, hera, sakura e luzes',
    subtitleEn: 'Pink wall, ivy, sakura & lights',
    previewWall: '#FFE9F1',
    previewPlank: '#FFC0D9',
    previewAccent: '#FFE89A',
    hasIvy: true,
    hasSakura: true,
    hasFairyLights: true,
    hasStarLights: false,
    isDarkWall: false,
    headingColor: '#432531',
    subtextColor: '#7D5163',
    wallColorHex: '#FFE9F1',
    plankColorHex: '#FFC0D9',
  },
  {
    id: 'classic-wood',
    namePt: 'Madeira Clássica',
    nameEn: 'Classic Oak',
    subtitlePt: 'Estante tradicional em madeira',
    subtitleEn: 'Warm traditional oak shelf',
    previewWall: '#F4ECE0',
    previewPlank: '#C4935B',
    previewAccent: '#F26398',
    hasIvy: false,
    hasSakura: false,
    hasFairyLights: false,
    hasStarLights: false,
    isDarkWall: false,
    wallColorHex: '#F4ECE0',
    plankColorHex: '#C4935B',
  },
  {
    id: 'matcha-garden',
    namePt: 'Jardim Matcha',
    nameEn: 'Matcha Garden',
    subtitlePt: 'Folhagem suave e luz morna',
    subtitleEn: 'Soft sage wall & warm glow',
    previewWall: '#EDF6EB',
    previewPlank: '#CDE0C4',
    previewAccent: '#FFE89A',
    hasIvy: true,
    hasSakura: false,
    hasFairyLights: true,
    hasStarLights: false,
    isDarkWall: false,
    headingColor: '#253827',
    subtextColor: '#526B55',
    wallColorHex: '#EDF6EB',
    plankColorHex: '#CDE0C4',
  },
  {
    id: 'starry-night',
    namePt: 'Noite Estrelada',
    nameEn: 'Starry Night',
    subtitlePt: 'Estante noturna com pontos de luz',
    subtitleEn: 'Deep twilight & golden lights',
    previewWall: '#171A2E',
    previewPlank: '#2F3659',
    previewAccent: '#FFE89A',
    hasIvy: false,
    hasSakura: false,
    hasFairyLights: false,
    hasStarLights: true,
    isDarkWall: true,
    headingColor: '#F7F4FF',
    subtextColor: '#B8BEDD',
    wallColorHex: '#171A2E',
    plankColorHex: '#2F3659',
  },
];

export function getShelfTheme(id?: string | null): ShelfThemeDefinition {
  return SHELF_THEMES.find((t) => t.id === id) || SHELF_THEMES[0];
}

export function getSavedShelfThemeId(): ShelfThemeId {
  if (typeof window === 'undefined') return DEFAULT_SHELF_THEME_ID;
  try {
    const raw = window.localStorage.getItem(SHELF_THEME_STORAGE_KEY);
    if (raw && SHELF_THEMES.some((t) => t.id === raw)) {
      return raw as ShelfThemeId;
    }
  } catch {
    // ignore storage access issues
  }
  return DEFAULT_SHELF_THEME_ID;
}

export function saveShelfThemeId(id: ShelfThemeId): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SHELF_THEME_STORAGE_KEY, id);
  } catch {
    // ignore storage access issues
  }
}
