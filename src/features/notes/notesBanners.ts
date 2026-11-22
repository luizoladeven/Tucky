import bannerCozyDesk from '../../assets/images/banner_cozy_desk_1795312820249.jpg';
import bannerCozyLinen from '../../assets/images/banner_cozy_linen_1795312888867.jpg';
import bannerCozyCafe from '../../assets/images/banner_cozy_cafe_1795312888839.jpg';

import bannerMidnightMoon from '../../assets/images/banner_midnight_moon_1795312821275.jpg';
import bannerMidnightGalaxy from '../../assets/images/banner_midnight_galaxy_1795312822284.jpg';
import bannerMidnightAurora from '../../assets/images/banner_midnight_aurora_1795312821731.jpg';

import bannerPinkHearts from '../../assets/images/banner_pink_hearts_1795312897881.jpg';
import bannerPinkClouds from '../../assets/images/banner_pink_clouds_1795312820726.jpg';
import bannerPinkRibbon from '../../assets/images/banner_pink_ribbon_1795312897777.jpg';

import bannerAcademiaLibrary from '../../assets/images/banner_academia_library_1795312821208.jpg';
import bannerAcademiaDesk from '../../assets/images/banner_academia_desk_1795312822285.jpg';
import bannerAcademiaArch from '../../assets/images/banner_academia_arch_1795312821278.jpg';

import bannerBotanicalLeaves from '../../assets/images/banner_botanical_leaves_1795312897727.jpg';
import bannerBotanicalFern from '../../assets/images/banner_botanical_fern_1795312897784.jpg';
import bannerBotanicalHerbs from '../../assets/images/banner_botanical_herbs_1795312821416.jpg';

import bannerY2kStars from '../../assets/images/banner_y2k_stars_1795312897771.jpg';
import bannerY2kChrome from '../../assets/images/banner_y2k_chrome_1795312819204.jpg';
import bannerY2kPixel from '../../assets/images/banner_y2k_pixel_1795312898005.jpg';

import bannerMinimalArch from '../../assets/images/banner_minimal_arch_1795312821453.jpg';
import bannerMinimalSand from '../../assets/images/banner_minimal_sand_1795312821652.jpg';
import bannerMinimalMono from '../../assets/images/banner_minimal_mono_1795312822164.jpg';

import { NoteBanner } from '../../types';

export type BannerCategory =
  | 'midnight'
  | 'cozy-paper'
  | 'soft-pink'
  | 'dark-academia'
  | 'botanical'
  | 'y2k'
  | 'minimal';

export interface NoteBannerPreset {
  id: string;
  category: BannerCategory;
  labelPt: string;
  labelEn: string;
  src: string;
}

export const BANNER_CATEGORIES: { id: BannerCategory; label: string }[] = [
  { id: 'midnight', label: 'Midnight' },
  { id: 'cozy-paper', label: 'Cozy Paper' },
  { id: 'soft-pink', label: 'Soft Pink' },
  { id: 'dark-academia', label: 'Dark Academia' },
  { id: 'botanical', label: 'Botanical' },
  { id: 'y2k', label: 'Y2K' },
  { id: 'minimal', label: 'Minimal' },
];

export const NOTE_BANNER_PRESETS: NoteBannerPreset[] = [
  // Midnight (3)
  { id: 'midnight-moon', category: 'midnight', labelPt: 'Lua Crepuscular', labelEn: 'Twilight Moon', src: bannerMidnightMoon },
  { id: 'midnight-galaxy', category: 'midnight', labelPt: 'Noite na Montanha', labelEn: 'Mountain Night', src: bannerMidnightGalaxy },
  { id: 'midnight-aurora', category: 'midnight', labelPt: 'Cometas Dourados', labelEn: 'Golden Comets', src: bannerMidnightAurora },

  // Cozy Paper (3)
  { id: 'cozy-desk', category: 'cozy-paper', labelPt: 'Flores Secas', labelEn: 'Pressed Blooms', src: bannerCozyDesk },
  { id: 'cozy-linen', category: 'cozy-paper', labelPt: 'Chá da Manhã', labelEn: 'Morning Tea', src: bannerCozyLinen },
  { id: 'cozy-cafe', category: 'cozy-paper', labelPt: 'Caderno & Café', labelEn: 'Sketchbook Latte', src: bannerCozyCafe },

  // Soft Pink (3)
  { id: 'pink-hearts', category: 'soft-pink', labelPt: 'Corações Aquarela', labelEn: 'Watercolor Hearts', src: bannerPinkHearts },
  { id: 'pink-clouds', category: 'soft-pink', labelPt: 'Nuvens Sakura', labelEn: 'Sakura Clouds', src: bannerPinkClouds },
  { id: 'pink-ribbon', category: 'soft-pink', labelPt: 'Cetim & Pérolas', labelEn: 'Satin & Pearls', src: bannerPinkRibbon },

  // Dark Academia (3)
  { id: 'academia-library', category: 'dark-academia', labelPt: 'Luminária Clássica', labelEn: 'Library Lamp', src: bannerAcademiaLibrary },
  { id: 'academia-desk', category: 'dark-academia', labelPt: 'Diário à Vela', labelEn: 'Candlelight Desk', src: bannerAcademiaDesk },
  { id: 'academia-arch', category: 'dark-academia', labelPt: 'Janela Gótica', labelEn: 'Rainy Study Arch', src: bannerAcademiaArch },

  // Botanical (3)
  { id: 'botanical-leaves', category: 'botanical', labelPt: 'Ramos de Oliveira', labelEn: 'Olive Branches', src: bannerBotanicalLeaves },
  { id: 'botanical-fern', category: 'botanical', labelPt: 'Estufa Verde', labelEn: 'Greenhouse Ferns', src: bannerBotanicalFern },
  { id: 'botanical-herbs', category: 'botanical', labelPt: 'Herbário Lavanda', labelEn: 'Herbarium Lavender', src: bannerBotanicalHerbs },

  // Y2K (3)
  { id: 'y2k-stars', category: 'y2k', labelPt: 'Estrelas Holográficas', labelEn: 'Holo Stars', src: bannerY2kStars },
  { id: 'y2k-chrome', category: 'y2k', labelPt: 'Cromo Líquido', labelEn: 'Liquid Chrome', src: bannerY2kChrome },
  { id: 'y2k-pixel', category: 'y2k', labelPt: 'Horizonte Cristal', labelEn: 'Crystal Horizon', src: bannerY2kPixel },

  // Minimal (3)
  { id: 'minimal-arch', category: 'minimal', labelPt: 'Arcos Travertino', labelEn: 'Travertine Arches', src: bannerMinimalArch },
  { id: 'minimal-sand', category: 'minimal', labelPt: 'Ondas Alabastro', labelEn: 'Alabaster Waves', src: bannerMinimalSand },
  { id: 'minimal-mono', category: 'minimal', labelPt: 'Tinta Carvão', labelEn: 'Charcoal Ink', src: bannerMinimalMono },
];

export const BUILTIN_BANNER_SRC_MAP: Record<string, string> = NOTE_BANNER_PRESETS.reduce<Record<string, string>>(
  (acc, item) => {
    acc[item.id] = item.src;
    return acc;
  },
  {}
);

export function resolveCatalogImageSrc(imageUrl: string | undefined | null, fallbackId?: string): string {
  if (imageUrl && imageUrl.startsWith('preset:')) {
    const key = imageUrl.slice('preset:'.length);
    return BUILTIN_BANNER_SRC_MAP[key] || '';
  }
  if (imageUrl) return imageUrl;
  if (fallbackId && BUILTIN_BANNER_SRC_MAP[fallbackId]) {
    return BUILTIN_BANNER_SRC_MAP[fallbackId];
  }
  return '';
}

let liveBannerRegistry: NoteBannerPreset[] | null = null;

export function setLiveBannerRegistry(banners: NoteBannerPreset[] | null) {
  liveBannerRegistry = banners;
}

export function resolveNoteBannerUrl(
  banner: NoteBanner | null | undefined,
  overrideList?: NoteBannerPreset[]
): string | null {
  if (!banner || banner.type === 'none') return null;
  if (banner.type === 'upload' && banner.url) return banner.url;
  if (banner.presetId) {
    const list = overrideList || liveBannerRegistry || NOTE_BANNER_PRESETS;
    const found = list.find((b) => b.id === banner.presetId);
    if (found && found.src) return found.src;
    if (BUILTIN_BANNER_SRC_MAP[banner.presetId]) {
      return BUILTIN_BANNER_SRC_MAP[banner.presetId];
    }
  }
  return banner.url || null;
}

