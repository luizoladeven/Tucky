import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/500.css';
import '@fontsource/dm-sans/700.css';
import '@fontsource/nunito/400.css';
import '@fontsource/nunito/600.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import '@fontsource/lora/400.css';
import '@fontsource/lora/600.css';
import '@fontsource/lora/700.css';
import '@fontsource/lora/400-italic.css';
import '@fontsource/playfair-display/600.css';
import '@fontsource/playfair-display/700.css';
import '@fontsource/playfair-display/400-italic.css';
import '@fontsource/caveat/500.css';
import '@fontsource/caveat/700.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/600.css';

import { NoteThemeId } from '../../types';

export interface NoteThemeSpec {
  id: NoteThemeId;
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
}

export const NOTE_THEMES: Record<string, NoteThemeSpec> = {
  midnight: {
    id: 'midnight',
    name: 'Midnight',
    taglinePt: 'Noite estrelada e aconchegante',
    taglineEn: 'Dreamy late-night journal',
    isDarkSurface: true,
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
    defaultTitleFont: 'caveat',
    defaultBodyFont: 'caveat',
    defaultBannerPresetId: 'midnight-moon',
    patternStyle: 'starfield',
  },
  'cozy-paper': {
    id: 'cozy-paper',
    name: 'Cozy Paper',
    taglinePt: 'Papel creme e café da manhã',
    taglineEn: 'Warm paper & morning tea',
    isDarkSurface: false,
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
    defaultTitleFont: 'lora',
    defaultBodyFont: 'nunito',
    defaultBannerPresetId: 'cozy-desk',
    patternStyle: 'paper-dots',
  },
  'soft-pink': {
    id: 'soft-pink',
    name: 'Soft Pink',
    taglinePt: 'Pétalas suaves e fitas',
    taglineEn: 'Blush petals & ribbons',
    isDarkSurface: false,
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
    defaultTitleFont: 'playfair',
    defaultBodyFont: 'dm-sans',
    defaultBannerPresetId: 'pink-hearts',
    patternStyle: 'hearts-soft',
  },
  'dark-academia': {
    id: 'dark-academia',
    name: 'Dark Academia',
    taglinePt: 'Biblioteca clássica e luz âmbar',
    taglineEn: 'Antique study & candlelight',
    isDarkSurface: true,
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
    defaultTitleFont: 'playfair',
    defaultBodyFont: 'lora',
    defaultBannerPresetId: 'academia-library',
    patternStyle: 'library-grain',
  },
  botanical: {
    id: 'botanical',
    name: 'Botanical',
    taglinePt: 'Jardim calmo e folhas secas',
    taglineEn: 'Calm sage & herbarium leaves',
    isDarkSurface: false,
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
    defaultTitleFont: 'lora',
    defaultBodyFont: 'dm-sans',
    defaultBannerPresetId: 'botanical-leaves',
    patternStyle: 'botanical-wash',
  },
  y2k: {
    id: 'y2k',
    name: 'Y2K',
    taglinePt: 'Estrelas cromadas e nostalgia 2000',
    taglineEn: 'Glossy stars & 2000s shimmer',
    isDarkSurface: true,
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
    defaultTitleFont: 'space-grotesk',
    defaultBodyFont: 'dm-sans',
    defaultBannerPresetId: 'y2k-stars',
    patternStyle: 'y2k-grid',
  },
  minimal: {
    id: 'minimal',
    name: 'Minimal',
    taglinePt: 'Editorial limpo e sereno',
    taglineEn: 'Quiet architectural clarity',
    isDarkSurface: false,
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
    defaultTitleFont: 'inter',
    defaultBodyFont: 'inter',
    defaultBannerPresetId: 'minimal-arch',
    patternStyle: 'minimal-clean',
  },
  'tucky-yellow': {
    id: 'tucky-yellow',
    name: 'Tucky Yellow',
    taglinePt: 'Solar, alegre e criativo',
    taglineEn: 'Signature sunny Tucky mood',
    isDarkSurface: false,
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
    defaultTitleFont: 'nunito',
    defaultBodyFont: 'dm-sans',
    defaultBannerPresetId: 'cozy-cafe',
    patternStyle: 'warm-grid',
  },
};

export const NOTE_THEME_LIST: NoteThemeSpec[] = Object.values(NOTE_THEMES);

let liveThemeMapRegistry: Record<string, NoteThemeSpec> | null = null;
let liveThemeListRegistry: NoteThemeSpec[] | null = null;

export function setLiveThemeRegistry(themes: NoteThemeSpec[] | null) {
  if (!themes) {
    liveThemeMapRegistry = null;
    liveThemeListRegistry = null;
    return;
  }
  liveThemeListRegistry = themes;
  liveThemeMapRegistry = themes.reduce<Record<string, NoteThemeSpec>>((acc, t) => {
    acc[t.id] = t;
    return acc;
  }, {});
}

export function getNoteTheme(themeId?: string | null): NoteThemeSpec {
  const map = liveThemeMapRegistry || NOTE_THEMES;
  if (themeId && map[themeId]) return map[themeId];
  if (liveThemeListRegistry && liveThemeListRegistry.length > 0) {
    return liveThemeListRegistry[0];
  }
  return (themeId && NOTE_THEMES[themeId]) || NOTE_THEMES.midnight;
}

export interface NoteFontOption {
  id: string;
  label: string;
  shortLabel: string;
  categoryPt: string;
  categoryEn: string;
  cssFamily: string;
  canvasFamily: string;
}

export const NOTE_FONTS: NoteFontOption[] = [
  {
    id: 'dm-sans',
    label: 'DM Sans',
    shortLabel: 'Aa',
    categoryPt: 'Sans Moderna',
    categoryEn: 'Modern Sans',
    cssFamily: "'DM Sans', system-ui, sans-serif",
    canvasFamily: "'DM Sans', sans-serif",
  },
  {
    id: 'caveat',
    label: 'Caveat',
    shortLabel: 'Aa',
    categoryPt: 'Manuscrita',
    categoryEn: 'Handwriting',
    cssFamily: "'Caveat', cursive",
    canvasFamily: "'Caveat', cursive",
  },
  {
    id: 'lora',
    label: 'Lora',
    shortLabel: 'Aa',
    categoryPt: 'Serif Editorial',
    categoryEn: 'Editorial Serif',
    cssFamily: "'Lora', Georgia, serif",
    canvasFamily: "'Lora', serif",
  },
  {
    id: 'playfair',
    label: 'Playfair',
    shortLabel: 'Aa',
    categoryPt: 'Serif Clássica',
    categoryEn: 'Classic Serif',
    cssFamily: "'Playfair Display', Georgia, serif",
    canvasFamily: "'Playfair Display', serif",
  },
  {
    id: 'nunito',
    label: 'Nunito',
    shortLabel: 'Aa',
    categoryPt: 'Arredondada',
    categoryEn: 'Friendly Rounded',
    cssFamily: "'Nunito', system-ui, sans-serif",
    canvasFamily: "'Nunito', sans-serif",
  },
  {
    id: 'space-grotesk',
    label: 'Space',
    shortLabel: 'Aa',
    categoryPt: 'Display Criativa',
    categoryEn: 'Display Tech',
    cssFamily: "'Space Grotesk', system-ui, sans-serif",
    canvasFamily: "'Space Grotesk', sans-serif",
  },
  {
    id: 'inter',
    label: 'Inter',
    shortLabel: 'Aa',
    categoryPt: 'Limpa',
    categoryEn: 'Clean UI',
    cssFamily: "'Inter', system-ui, sans-serif",
    canvasFamily: "'Inter', sans-serif",
  },
  {
    id: 'jetbrains',
    label: 'Mono',
    shortLabel: 'Aa',
    categoryPt: 'Monoespaçada',
    categoryEn: 'Monospace',
    cssFamily: "'JetBrains Mono', monospace",
    canvasFamily: "'JetBrains Mono', monospace",
  },
];

export function getNoteFont(fontId?: string): NoteFontOption {
  return NOTE_FONTS.find((f) => f.id === fontId) || NOTE_FONTS[0];
}

export const NOTE_ACCENT_SWATCHES = [
  { id: 'yellow', hex: '#FFC629', label: 'Tucky Yellow' },
  { id: 'pink', hex: '#F48FB1', label: 'Soft Rose' },
  { id: 'lavender', hex: '#C084FC', label: 'Lavender' },
  { id: 'sky', hex: '#60A5FA', label: 'Sky Blue' },
  { id: 'sage', hex: '#86EFAC', label: 'Sage Mint' },
  { id: 'sand', hex: '#E6C29F', label: 'Warm Sand' },
  { id: 'coral', hex: '#FB7185', label: 'Coral' },
  { id: 'amber', hex: '#F59E0B', label: 'Amber Gold' },
];

export const NOTE_TEXT_SWATCHES = [
  { id: 'auto', hex: '', labelPt: 'Auto', labelEn: 'Auto' },
  { id: 'ivory', hex: '#F5F5F5', labelPt: 'Marfim', labelEn: 'Ivory' },
  { id: 'ink', hex: '#1F1B18', labelPt: 'Tinta', labelEn: 'Ink' },
  { id: 'plum', hex: '#432531', labelPt: 'Ameixa', labelEn: 'Plum' },
  { id: 'forest', hex: '#1E3A2A', labelPt: 'Pinho', labelEn: 'Forest' },
  { id: 'gold', hex: '#FACC15', labelPt: 'Dourado', labelEn: 'Gold' },
  { id: 'rose', hex: '#F472B6', labelPt: 'Rosa', labelEn: 'Rose' },
  { id: 'sky', hex: '#7DD3FC', labelPt: 'Celeste', labelEn: 'Sky' },
];

export const NOTE_MOOD_OPTIONS = [
  { id: 'Feliz', emoji: '😊', labelPt: 'Feliz', labelEn: 'Happy' },
  { id: 'Calmo', emoji: '☁️', labelPt: 'Calmo', labelEn: 'Calm' },
  { id: 'Inspirado', emoji: '✨', labelPt: 'Inspirado', labelEn: 'Inspired' },
  { id: 'Focado', emoji: '🎯', labelPt: 'Focado', labelEn: 'Focused' },
  { id: 'Grato', emoji: '💛', labelPt: 'Grato', labelEn: 'Grateful' },
  { id: 'Sonhador', emoji: '🌙', labelPt: 'Sonhador', labelEn: 'Dreamy' },
  { id: 'Aconchego', emoji: '☕', labelPt: 'Aconchego', labelEn: 'Cozy' },
  { id: 'Criativo', emoji: '🎨', labelPt: 'Criativo', labelEn: 'Creative' },
];
