import React from 'react';

export type StickerCategoryId =
  | 'all'
  | 'animals'
  | 'hearts'
  | 'stars'
  | 'flowers'
  | 'butterflies'
  | 'clouds'
  | 'moons'
  | 'coffee'
  | 'books'
  | 'bows'
  | 'sparkles'
  | 'clips'
  | 'washi'
  | 'handdrawn'
  | 'arrows'
  | 'frames';

export interface StickerDefinition {
  id: string;
  category: Exclude<StickerCategoryId, 'all'>;
  labelPt: string;
  labelEn: string;
  animated?: boolean;
  animationClass?: string;
  tags: string[];
  renderSvg: (size?: number) => React.ReactNode;
}

export const STICKER_CATEGORIES: { id: StickerCategoryId; labelPt: string; labelEn: string }[] = [
  { id: 'all', labelPt: 'Todos', labelEn: 'All' },
  { id: 'animals', labelPt: 'Mascotes & Pets', labelEn: 'Pets & Tucky' },
  { id: 'stars', labelPt: 'Estrelas', labelEn: 'Stars' },
  { id: 'hearts', labelPt: 'Corações', labelEn: 'Hearts' },
  { id: 'bows', labelPt: 'Laços & Coroas', labelEn: 'Bows & Crowns' },
  { id: 'flowers', labelPt: 'Flores', labelEn: 'Flowers' },
  { id: 'sparkles', labelPt: 'Brilhos', labelEn: 'Sparkles' },
  { id: 'clouds', labelPt: 'Nuvens', labelEn: 'Clouds' },
  { id: 'moons', labelPt: 'Luas', labelEn: 'Moons' },
  { id: 'butterflies', labelPt: 'Borboletas', labelEn: 'Butterflies' },
  { id: 'coffee', labelPt: 'Café', labelEn: 'Coffee' },
  { id: 'books', labelPt: 'Livros', labelEn: 'Books' },
  { id: 'clips', labelPt: 'Clipes', labelEn: 'Paper Clips' },
  { id: 'washi', labelPt: 'Washi Tape', labelEn: 'Washi Tape' },
  { id: 'handdrawn', labelPt: 'Desenhos à mão', labelEn: 'Hand-drawn' },
  { id: 'arrows', labelPt: 'Setas', labelEn: 'Arrows' },
  { id: 'frames', labelPt: 'Molduras', labelEn: 'Frames' },
];

export const STICKER_LIBRARY: StickerDefinition[] = [
  // ANIMALS / TUCKY MASCOT
  {
    id: 'cat-cloud-sleep',
    category: 'animals',
    labelPt: 'Gatinho na Nuvem',
    labelEn: 'Sleeping Cloud Cat',
    animated: true,
    animationClass: 'tucky-anim-float',
    tags: ['cat', 'gato', 'cloud', 'nuvem', 'cozy', 'sleep', 'cute'],
    renderSvg: (size = 64) => (
      <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
        {/* Cloud */}
        <path d="M16 58C10 58 6 53.5 6 48C6 43 9.5 39 14 38C15.5 31 22 26 30 26C35 26 39.5 28 42.5 31.5C45 29.5 48.2 28.5 52 28.5C59 28.5 64.5 33.5 65.5 40C70.5 41 74 45 74 50C74 54.8 70 58 64.5 58H16Z" fill="#FFFDF8" stroke="#1E1B18" strokeWidth="2.5" strokeLinejoin="round" />
        {/* Cat body */}
        <path d="M25 46C25 36 32 30 41 30C50 30 56 36 56 46C56 50 53 52 40 52C28 52 25 49.5 25 46Z" fill="#FFE6C7" stroke="#1E1B18" strokeWidth="2.4" />
        {/* Ears */}
        <path d="M27 36L24 23L34 31Z" fill="#F8AD6B" stroke="#1E1B18" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M53 36L56 23L46 31Z" fill="#F8AD6B" stroke="#1E1B18" strokeWidth="2.2" strokeLinejoin="round" />
        {/* Calico patch */}
        <path d="M35 30C38 30 41 31 43 34C39 36 36 34 35 30Z" fill="#F2944B" />
        {/* Sleeping closed eyes & blush */}
        <path d="M31 40C32.5 42 35.5 42 37 40" stroke="#1E1B18" strokeWidth="2" strokeLinecap="round" />
        <path d="M44 40C45.5 42 48.5 42 50 40" stroke="#1E1B18" strokeWidth="2" strokeLinecap="round" />
        <ellipse cx="30" cy="43" rx="3" ry="1.8" fill="#FDA4AF" />
        <ellipse cx="51" cy="43" rx="3" ry="1.8" fill="#FDA4AF" />
        <path d="M39 42.5L40.5 44L42 42.5" stroke="#1E1B18" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        {/* Zzz */}
        <path d="M56 20H62L57 26H63" stroke="#F26398" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M64 13H68L64.5 17.5H68.5" stroke="#FDE68A" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: 'cat-cloud-hearts',
    category: 'animals',
    labelPt: 'Gatinho Apaixonado',
    labelEn: 'Lovely Cloud Cat',
    animated: true,
    animationClass: 'tucky-anim-pulse-soft',
    tags: ['cat', 'gato', 'hearts', 'coracoes', 'love', 'cute'],
    renderSvg: (size = 64) => (
      <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
        <path d="M14 60C8.5 60 5 55.5 5 50.5C5 46 8.2 42 12.8 41.2C14.5 34.5 21 30 28.5 30C33.5 30 38 32 41 35C44 33 47.5 32 51.5 32C58.5 32 64 36.8 65 43C69.8 44 73 48 73 52.5C73 57 69.2 60 63.8 60H14Z" fill="#FFFDF8" stroke="#1E1B18" strokeWidth="2.4" />
        <ellipse cx="40" cy="43" rx="14" ry="11" fill="#FFF6EC" stroke="#1E1B18" strokeWidth="2.3" />
        <path d="M29 36L26 24L35 32Z" fill="#FFD6DF" stroke="#1E1B18" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M51 36L54 24L45 32Z" fill="#FFD6DF" stroke="#1E1B18" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M33 41C34 39.5 36.5 39.5 37.5 41" stroke="#1E1B18" strokeWidth="2" strokeLinecap="round" />
        <path d="M43 41C44 39.5 46.5 39.5 47.5 41" stroke="#1E1B18" strokeWidth="2" strokeLinecap="round" />
        <ellipse cx="31" cy="44" rx="2.6" ry="1.6" fill="#FB7185" opacity="0.65" />
        <ellipse cx="49" cy="44" rx="2.6" ry="1.6" fill="#FB7185" opacity="0.65" />
        <path d="M14 25C14 22.8 17 22.2 18 24.4C19 22.2 22 22.8 22 25C22 28 18 30.5 18 30.5C18 30.5 14 28 14 25Z" fill="#FB7185" />
        <path d="M58 21C58 19.2 60.5 18.7 61.5 20.5C62.5 18.7 65 19.2 65 21C65 23.5 61.5 25.5 61.5 25.5C61.5 25.5 58 23.5 58 21Z" fill="#F472B6" />
        <path d="M65 32C65 30.6 67 30.2 67.8 31.6C68.6 30.2 70.6 30.6 70.6 32C70.6 34 67.8 35.6 67.8 35.6C67.8 35.6 65 34 65 32Z" fill="#FDA4AF" />
      </svg>
    ),
  },
  {
    id: 'tucky-mascot-happy',
    category: 'animals',
    labelPt: 'Tucky Feliz',
    labelEn: 'Happy Tucky',
    animated: true,
    animationClass: 'tucky-anim-bounce-gentle',
    tags: ['tucky', 'mascot', 'bookmark', 'yellow', 'cute'],
    renderSvg: (size = 64) => (
      <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
        {/* Bookmark ribbon mascot */}
        <path d="M22 14C22 10.7 24.7 8 28 8H52C55.3 8 58 10.7 58 14V68L40 57L22 68V14Z" fill="#F26398" stroke="#18181B" strokeWidth="3" strokeLinejoin="round" />
        <path d="M26 15H54V20H26V15Z" fill="#FFE082" opacity="0.6" />
        {/* Eyes */}
        <circle cx="33" cy="31" r="2.8" fill="#18181B" />
        <circle cx="47" cy="31" r="2.8" fill="#18181B" />
        <circle cx="32" cy="30" r="1" fill="#FFFFFF" />
        <circle cx="46" cy="30" r="1" fill="#FFFFFF" />
        {/* Smile + blush */}
        <path d="M35 37C36.8 40 43.2 40 45 37" stroke="#18181B" strokeWidth="2.5" strokeLinecap="round" />
        <ellipse cx="29" cy="36" rx="3" ry="1.8" fill="#FB7185" opacity="0.7" />
        <ellipse cx="51" cy="36" rx="3" ry="1.8" fill="#FB7185" opacity="0.7" />
        {/* Sparkle */}
        <path d="M64 14L66 19L71 21L66 23L64 28L62 23L57 21L62 19L64 14Z" fill="#FFDCEB" stroke="#18181B" strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    id: 'tucky-mascot-study',
    category: 'animals',
    labelPt: 'Tucky Estudando',
    labelEn: 'Study Tucky',
    tags: ['tucky', 'glasses', 'study', 'notes', 'mascot'],
    renderSvg: (size = 64) => (
      <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
        <path d="M22 15C22 11.7 24.7 9 28 9H52C55.3 9 58 11.7 58 15V67L40 57L22 67V15Z" fill="#F26398" stroke="#18181B" strokeWidth="3" strokeLinejoin="round" />
        <circle cx="33" cy="31" r="6" fill="#FFFFFF" stroke="#18181B" strokeWidth="2.2" />
        <circle cx="47" cy="31" r="6" fill="#FFFFFF" stroke="#18181B" strokeWidth="2.2" />
        <line x1="39" y1="31" x2="41" y2="31" stroke="#18181B" strokeWidth="2.2" />
        <circle cx="33" cy="31" r="2" fill="#18181B" />
        <circle cx="47" cy="31" r="2" fill="#18181B" />
        <path d="M36 41C38.5 43 41.5 43 44 41" stroke="#18181B" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'bunny-peach',
    category: 'animals',
    labelPt: 'Coelhinho Fofo',
    labelEn: 'Sweet Bunny',
    tags: ['bunny', 'rabbit', 'coelho', 'cute', 'animal'],
    renderSvg: (size = 64) => (
      <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
        <ellipse cx="31" cy="24" rx="5.5" ry="15" transform="rotate(-8 31 24)" fill="#FFFDF9" stroke="#1E1B18" strokeWidth="2.4" />
        <ellipse cx="49" cy="24" rx="5.5" ry="15" transform="rotate(8 49 24)" fill="#FFFDF9" stroke="#1E1B18" strokeWidth="2.4" />
        <ellipse cx="31" cy="25" rx="2.6" ry="9" transform="rotate(-8 31 25)" fill="#FBCFE8" />
        <ellipse cx="49" cy="25" rx="2.6" ry="9" transform="rotate(8 49 25)" fill="#FBCFE8" />
        <ellipse cx="40" cy="48" rx="18" ry="15" fill="#FFFDF9" stroke="#1E1B18" strokeWidth="2.5" />
        <circle cx="33" cy="46" r="2.2" fill="#1E1B18" />
        <circle cx="47" cy="46" r="2.2" fill="#1E1B18" />
        <ellipse cx="29" cy="50" rx="3" ry="1.8" fill="#FDA4AF" />
        <ellipse cx="51" cy="50" rx="3" ry="1.8" fill="#FDA4AF" />
        <path d="M38 49L40 51L42 49" stroke="#FB7185" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },

  // STARS
  {
    id: 'star-gold-kawaii',
    category: 'stars',
    labelPt: 'Estrela Dourada',
    labelEn: 'Golden Star',
    animated: true,
    animationClass: 'tucky-anim-twinkle',
    tags: ['star', 'estrela', 'gold', 'yellow', 'cute'],
    renderSvg: (size = 64) => (
      <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
        <path d="M40 10L48.5 28.5L69 31L53.8 45L58 65L40 55L22 65L26.2 45L11 31L31.5 28.5L40 10Z" fill="#F26398" stroke="#18181B" strokeWidth="2.8" strokeLinejoin="round" />
        <circle cx="35" cy="39" r="2.1" fill="#18181B" />
        <circle cx="45" cy="39" r="2.1" fill="#18181B" />
        <path d="M37 44C38.5 46 41.5 46 43 44" stroke="#18181B" strokeWidth="2" strokeLinecap="round" />
        <ellipse cx="32" cy="42.5" rx="2.2" ry="1.4" fill="#FB7185" opacity="0.65" />
        <ellipse cx="48" cy="42.5" rx="2.2" ry="1.4" fill="#FB7185" opacity="0.65" />
      </svg>
    ),
  },
  {
    id: 'star-sketch-gold',
    category: 'stars',
    labelPt: 'Estrela Rabiscada',
    labelEn: 'Doodle Star',
    tags: ['star', 'estrela', 'doodle', 'handdrawn'],
    renderSvg: (size = 64) => (
      <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
        <path d="M41 11L49 30L69 32L52 45L57 66L39 53L21 64L27 44L12 30L32 29L41 11Z" stroke="#F26398" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M41 15L47 31L64 33L50 44L54 61L39 50L25 59L30 43L17 32L34 31L41 15Z" stroke="#F687B3" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.7" />
      </svg>
    ),
  },

  // HEARTS
  {
    id: 'heart-double-pink',
    category: 'hearts',
    labelPt: 'Coração Bordado',
    labelEn: 'Double Pink Heart',
    animated: true,
    animationClass: 'tucky-anim-pulse-soft',
    tags: ['heart', 'coracao', 'pink', 'rosa', 'love'],
    renderSvg: (size = 64) => (
      <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
        <path d="M40 65C40 65 13 48.5 13 28.5C13 19.5 20 13 28 13C33.5 13 38 16 40 20.5C42 16 46.5 13 52 13C60 13 67 19.5 67 28.5C67 48.5 40 65 40 65Z" fill="#F472B6" stroke="#18181B" strokeWidth="2.8" strokeLinejoin="round" />
        <path d="M40 57C40 57 20 44.5 20 29.5C20 23.5 24.5 19 30 19C34 19 37.8 21.5 40 25C42.2 21.5 46 19 50 19C55.5 19 60 23.5 60 29.5C60 44.5 40 57 40 57Z" fill="#FBCFE8" />
        <path d="M26 26C27.5 24 30 23.5 32 24" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'heart-outline-doodle',
    category: 'hearts',
    labelPt: 'Coração Traço',
    labelEn: 'Chalk Heart',
    tags: ['heart', 'coracao', 'minimal', 'white'],
    renderSvg: (size = 64) => (
      <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
        <path d="M40 64C40 64 15 47 15 29C15 21 21 15 28.5 15C33.8 15 38 18.2 40 22.8C42 18.2 46.2 15 51.5 15C59 15 65 21 65 29C65 47 40 64 40 64Z" stroke="#FB7185" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },

  // BOWS & CROWNS
  {
    id: 'bow-coquette-pink',
    category: 'bows',
    labelPt: 'Laço Coquette',
    labelEn: 'Coquette Ribbon Bow',
    tags: ['bow', 'laco', 'ribbon', 'pink', 'coquette'],
    renderSvg: (size = 64) => (
      <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
        <path d="M35 42L21 64L30 62L38 46Z" fill="#F472B6" stroke="#18181B" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M45 42L59 64L50 62L42 46Z" fill="#F472B6" stroke="#18181B" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M37 36C27 22 12 24 14 38C15.5 48 28 48 37 40Z" fill="#F9A8D4" stroke="#18181B" strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M43 36C53 22 68 24 66 38C64.5 48 52 48 43 40Z" fill="#F9A8D4" stroke="#18181B" strokeWidth="2.6" strokeLinejoin="round" />
        <circle cx="40" cy="38" r="6" fill="#EC4899" stroke="#18181B" strokeWidth="2.4" />
      </svg>
    ),
  },
  {
    id: 'crown-gold-gem',
    category: 'bows',
    labelPt: 'Coroa Dourada',
    labelEn: 'Royal Crown',
    animated: true,
    animationClass: 'tucky-anim-float',
    tags: ['crown', 'coroa', 'gold', 'queen', 'pro'],
    renderSvg: (size = 64) => (
      <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
        <path d="M14 56L10 26L28 38L40 18L52 38L70 26L66 56H14Z" fill="#F26398" stroke="#18181B" strokeWidth="2.8" strokeLinejoin="round" />
        <rect x="14" y="54" width="52" height="8" rx="3" fill="#E04B83" stroke="#18181B" strokeWidth="2.5" />
        <circle cx="40" cy="40" r="3.5" fill="#FB7185" />
        <circle cx="25" cy="44" r="2.6" fill="#38BDF8" />
        <circle cx="55" cy="44" r="2.6" fill="#38BDF8" />
      </svg>
    ),
  },

  // FLOWERS
  {
    id: 'flower-sakura',
    category: 'flowers',
    labelPt: 'Flor de Cerejeira',
    labelEn: 'Sakura Blossom',
    tags: ['flower', 'flor', 'sakura', 'pink', 'spring'],
    renderSvg: (size = 64) => (
      <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
        <path d="M40 14C46 14 49 22 44 30C52 25 62 28 63 36C64 43 55 46 48 43C54 50 53 60 46 64C40 67 35 59 38 50C31 58 21 57 18 50C15 44 22 39 30 41C21 36 20 26 27 21C32 17 37 22 38 29C37 21 36 14 40 14Z" fill="#FBCFE8" stroke="#18181B" strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx="40" cy="40" r="7" fill="#F687B3" stroke="#18181B" strokeWidth="2.2" />
      </svg>
    ),
  },
  {
    id: 'flower-botanical-daisy',
    category: 'flowers',
    labelPt: 'Margarida Campo',
    labelEn: 'Pressed Daisy',
    tags: ['flower', 'daisy', 'botanical', 'cozy'],
    renderSvg: (size = 64) => (
      <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
          <ellipse key={deg} cx="40" cy="20" rx="6" ry="14" transform={`rotate(${deg} 40 40)`} fill="#FFFDF7" stroke="#1E1B18" strokeWidth="2" />
        ))}
        <circle cx="40" cy="40" r="9" fill="#F26398" stroke="#1E1B18" strokeWidth="2.2" />
      </svg>
    ),
  },

  // SPARKLES
  {
    id: 'sparkle-trio-gold',
    category: 'sparkles',
    labelPt: 'Brilhos Mágicos',
    labelEn: 'Magic Sparkles',
    animated: true,
    animationClass: 'tucky-anim-twinkle',
    tags: ['sparkle', 'brilho', 'magic', 'gold'],
    renderSvg: (size = 64) => (
      <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
        <path d="M35 12L40 28L56 33L40 38L35 54L30 38L14 33L30 28L35 12Z" fill="#FFA6CA" stroke="#18181B" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M58 44L61 52L69 55L61 58L58 66L55 58L47 55L55 52L58 44Z" fill="#F687B3" stroke="#18181B" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="20" cy="58" r="3.5" fill="#FFDCEB" stroke="#18181B" strokeWidth="1.8" />
      </svg>
    ),
  },

  // CLOUDS
  {
    id: 'cloud-happy-day',
    category: 'clouds',
    labelPt: 'Nuvem Macia',
    labelEn: 'Soft Cloud',
    animated: true,
    animationClass: 'tucky-anim-float',
    tags: ['cloud', 'nuvem', 'sky', 'calm'],
    renderSvg: (size = 64) => (
      <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
        <path d="M18 55C11.5 55 7 50 7 44C7 38.5 11 34 16.5 33.2C18.5 25 25.8 19 34.5 19C41.8 19 48.2 23 51.2 29.2C53 28.5 55 28 57.2 28C65 28 71 34 71 41.5C71 49 65 55 57.2 55H18Z" fill="#E0F2FE" stroke="#18181B" strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M32 41C33.5 43 36 43 37.5 41" stroke="#18181B" strokeWidth="2" strokeLinecap="round" />
        <path d="M43 41C44.5 43 47 43 48.5 41" stroke="#18181B" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },

  // MOONS
  {
    id: 'moon-crescent-glow',
    category: 'moons',
    labelPt: 'Lua Crescente',
    labelEn: 'Crescent Moon',
    animated: true,
    animationClass: 'tucky-anim-twinkle',
    tags: ['moon', 'lua', 'midnight', 'dream'],
    renderSvg: (size = 64) => (
      <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
        <path d="M48 14C34 15.5 23 27 23 41C23 56.5 35.5 68 51 68C58 68 64.5 65.5 69 61C54 60 43 48 43 33C43 25.5 45 19 48 14Z" fill="#FDE68A" stroke="#18181B" strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M58 20L60 25L65 27L60 29L58 34L56 29L51 27L56 25L58 20Z" fill="#F26398" />
      </svg>
    ),
  },

  // BUTTERFLIES
  {
    id: 'butterfly-lavender',
    category: 'butterflies',
    labelPt: 'Borboleta Lilás',
    labelEn: 'Lavender Butterfly',
    animated: true,
    animationClass: 'tucky-anim-flutter',
    tags: ['butterfly', 'borboleta', 'lavender', 'y2k'],
    renderSvg: (size = 64) => (
      <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
        <path d="M38 38C25 18 10 20 12 36C13.5 46 25 46 37 42Z" fill="#C4B5FD" stroke="#18181B" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M42 38C55 18 70 20 68 36C66.5 46 55 46 43 42Z" fill="#C4B5FD" stroke="#18181B" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M38 43C26 46 18 57 25 63C31 68 38 56 39 46Z" fill="#A78BFA" stroke="#18181B" strokeWidth="2.3" strokeLinejoin="round" />
        <path d="M42 43C54 46 62 57 55 63C49 68 42 56 41 46Z" fill="#A78BFA" stroke="#18181B" strokeWidth="2.3" strokeLinejoin="round" />
        <rect x="38" y="29" width="4" height="24" rx="2" fill="#18181B" />
      </svg>
    ),
  },

  // COFFEE
  {
    id: 'coffee-cozy-mug',
    category: 'coffee',
    labelPt: 'Xícara Quentinha',
    labelEn: 'Cozy Latte Mug',
    animated: true,
    animationClass: 'tucky-anim-float',
    tags: ['coffee', 'cafe', 'tea', 'mug', 'cozy'],
    renderSvg: (size = 64) => (
      <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
        <path d="M30 16C28 19 32 22 30 25" stroke="#D97706" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M40 14C38 17 42 20 40 23" stroke="#D97706" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M50 16C48 19 52 22 50 25" stroke="#D97706" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M56 36H63C67 36 69 39 69 43C69 47 67 50 63 50H56" stroke="#18181B" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M20 32H56V50C56 58.5 48 64 38 64C28 64 20 58.5 20 50V32Z" fill="#FFFDF5" stroke="#18181B" strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M34 45C34 43 36.8 42.5 38 44.5C39.2 42.5 42 43 42 45C42 47.8 38 50.5 38 50.5C38 50.5 34 47.8 34 45Z" fill="#FB7185" />
      </svg>
    ),
  },

  // BOOKS
  {
    id: 'book-open-journal',
    category: 'books',
    labelPt: 'Diário Aberto',
    labelEn: 'Open Journal',
    tags: ['book', 'livro', 'journal', 'study', 'reading'],
    renderSvg: (size = 64) => (
      <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
        <path d="M12 22C24 22 34 25 40 30V60C34 55 24 52 12 52V22Z" fill="#FFE1EE" stroke="#18181B" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M68 22C56 22 46 25 40 30V60C46 55 56 52 68 52V22Z" fill="#FFF5F9" stroke="#18181B" strokeWidth="2.5" strokeLinejoin="round" />
        <line x1="18" y1="32" x2="32" y2="34" stroke="#A16207" strokeWidth="2" strokeLinecap="round" />
        <line x1="18" y1="40" x2="32" y2="42" stroke="#A16207" strokeWidth="2" strokeLinecap="round" />
        <line x1="48" y1="34" x2="62" y2="32" stroke="#A16207" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },

  // PAPER CLIPS
  {
    id: 'clip-brass',
    category: 'clips',
    labelPt: 'Clipe Dourado',
    labelEn: 'Brass Paper Clip',
    tags: ['clip', 'clipe', 'stationery', 'desk'],
    renderSvg: (size = 64) => (
      <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
        <path d="M46 18V51C46 57.6 40.6 63 34 63C27.4 63 22 57.6 22 51V24C22 19.6 25.6 16 30 16C34.4 16 38 19.6 38 24V48C38 50.2 36.2 52 34 52C31.8 52 30 50.2 30 48V26" stroke="#D97706" strokeWidth="4" strokeLinecap="round" />
      </svg>
    ),
  },

  // WASHI TAPE
  {
    id: 'washi-pink-dots',
    category: 'washi',
    labelPt: 'Fita Washi Rosa',
    labelEn: 'Blush Washi Tape',
    tags: ['washi', 'tape', 'fita', 'scrapbook'],
    renderSvg: (size = 64) => (
      <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
        <g transform="rotate(-12 40 40)">
          <path d="M10 30L14 34L10 38L14 42L10 46L14 50H66L70 46L66 42L70 38L66 34L70 30H10Z" fill="#F9A8D4" opacity="0.92" stroke="#18181B" strokeWidth="2" />
          <circle cx="24" cy="40" r="2.5" fill="#FFF1F2" />
          <circle cx="40" cy="40" r="2.5" fill="#FFF1F2" />
          <circle cx="56" cy="40" r="2.5" fill="#FFF1F2" />
        </g>
      </svg>
    ),
  },

  // HAND-DRAWN DECORATIONS
  {
    id: 'doodle-dream-big',
    category: 'handdrawn',
    labelPt: 'Traço Rabisco',
    labelEn: 'Hand-drawn Underline',
    tags: ['handdrawn', 'doodle', 'underline', 'sketch'],
    renderSvg: (size = 64) => (
      <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
        <path d="M12 44C28 38 50 36 68 41" stroke="#F472B6" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M18 52C34 48 52 47 64 50" stroke="#F472B6" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
        <path d="M58 22L66 18M62 28L71 29M58 34L66 37" stroke="#F5F5F5" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    ),
  },

  // ARROWS
  {
    id: 'arrow-curvy-yellow',
    category: 'arrows',
    labelPt: 'Seta Curva',
    labelEn: 'Curved Loop Arrow',
    tags: ['arrow', 'seta', 'note', 'pointer'],
    renderSvg: (size = 64) => (
      <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
        <path d="M16 54C22 30 46 22 62 30" stroke="#F26398" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M54 22L64 31L52 37" stroke="#F26398" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },

  // ORNAMENTAL FRAMES
  {
    id: 'frame-polaroid-corner',
    category: 'frames',
    labelPt: 'Moldura Ornamental',
    labelEn: 'Corner Ornament Frame',
    tags: ['frame', 'moldura', 'border', 'ornament'],
    renderSvg: (size = 64) => (
      <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
        <rect x="14" y="14" width="52" height="52" rx="10" stroke="#D49B4B" strokeWidth="2.8" strokeDasharray="6 4" />
        <circle cx="14" cy="14" r="4" fill="#F26398" stroke="#18181B" strokeWidth="1.8" />
        <circle cx="66" cy="14" r="4" fill="#F26398" stroke="#18181B" strokeWidth="1.8" />
        <circle cx="14" cy="66" r="4" fill="#F26398" stroke="#18181B" strokeWidth="1.8" />
        <circle cx="66" cy="66" r="4" fill="#F26398" stroke="#18181B" strokeWidth="1.8" />
      </svg>
    ),
  },
];

export function findStickerById(stickerId?: string): StickerDefinition | undefined {
  if (!stickerId) return undefined;
  return STICKER_LIBRARY.find((s) => s.id === stickerId);
}

export const ANIMATED_STICKER_IDS = STICKER_LIBRARY.filter((s) => s.animated).map((s) => s.id);
