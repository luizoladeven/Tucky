import React, { useId } from 'react';

export interface Paper2DIconMeta {
  id: string;
  label: string;
  labelEn: string;
}

export const PAPER_2D_ICONS: Paper2DIconMeta[] = [
  { id: 'paper-wax-letter', label: 'Carta Selada', labelEn: 'Wax Letter' },
  { id: 'paper-ribbon-letter', label: 'Carta c/ Laço', labelEn: 'Ribbon Letter' },
  { id: 'paper-stamps', label: 'Selos Postais', labelEn: 'Postage Stamps' },
  { id: 'paper-books-stack', label: 'Diários Empilhados', labelEn: 'Stacked Journals' },
  { id: 'paper-clock', label: 'Relógio Retrô', labelEn: 'Antique Clock' },
  { id: 'paper-candle', label: 'Vela Aconchego', labelEn: 'Wax Candle' },
  { id: 'paper-keys', label: 'Chaves Antigas', labelEn: 'Brass Keys' },
  { id: 'paper-butterfly', label: 'Borboleta Papel', labelEn: 'Painted Moth' },
  { id: 'paper-teacup', label: 'Xícara Porcelana', labelEn: 'Porcelain Teacup' },
  { id: 'paper-moon', label: 'Lua Pergaminho', labelEn: 'Parchment Moon' },
  { id: 'paper-camera', label: 'Câmera Filme', labelEn: 'Film Camera' },
  { id: 'paper-rose', label: 'Rosa Veludo', labelEn: 'Velvet Rose' },
  { id: 'paper-quill', label: 'Pena & Tinta', labelEn: 'Quill & Ink' },
  { id: 'paper-folder', label: 'Pasta Linho', labelEn: 'Linen Folder' },
];

export interface ProfileBannerPreset {
  id: string;
  label: string;
  labelEn: string;
  cssBackground: string;
  previewHex: string;
}

/**
 * Exclusive Profile-only banner presets (completely separate from Tucky Notes banners).
 * Rendered with a smooth TikTok-style bottom transparency fade inside ProfileView.
 */
export const PROFILE_BANNER_PRESETS: ProfileBannerPreset[] = [
  {
    id: 'profile-rose-silk',
    label: 'Seda Rosa',
    labelEn: 'Rose Silk',
    cssBackground:
      'linear-gradient(135deg, rgba(255,212,230,0.96) 0%, rgba(249,158,197,0.9) 48%, rgba(244,114,167,0.88) 100%)',
    previewHex: '#F99EC5',
  },
  {
    id: 'profile-blush-gingham',
    label: 'Vichy Blush',
    labelEn: 'Blush Gingham',
    cssBackground:
      'repeating-linear-gradient(0deg, rgba(255,190,218,0.42) 0 18px, rgba(255,244,248,0.75) 18px 36px), repeating-linear-gradient(90deg, rgba(255,176,210,0.38) 0 18px, transparent 18px 36px), #FFF6FA',
    previewHex: '#FFC6DE',
  },
  {
    id: 'profile-strawberry-glass',
    label: 'Morango Translúcido',
    labelEn: 'Strawberry Glass',
    cssBackground:
      'radial-gradient(circle at 20% 28%, rgba(255,255,255,0.78) 0%, transparent 45%), radial-gradient(circle at 82% 24%, rgba(242,99,152,0.45) 0%, transparent 50%), linear-gradient(120deg, #FFDDE9 0%, #F7B4CE 100%)',
    previewHex: '#F7B4CE',
  },
  {
    id: 'profile-cream-linen',
    label: 'Linho Creme',
    labelEn: 'Cream Linen',
    cssBackground:
      'repeating-linear-gradient(45deg, rgba(168,140,112,0.06) 0 2px, transparent 2px 6px), linear-gradient(135deg, #FAF2E4 0%, #EFE2CB 100%)',
    previewHex: '#EFE2CB',
  },
  {
    id: 'profile-lilac-mist',
    label: 'Névoa Lilás',
    labelEn: 'Lilac Mist',
    cssBackground:
      'radial-gradient(circle at 75% 30%, rgba(255,255,255,0.65) 0%, transparent 45%), linear-gradient(135deg, #EFE5FF 0%, #D9BFFF 52%, #F6C8E2 100%)',
    previewHex: '#D9BFFF',
  },
  {
    id: 'profile-peach-pearl',
    label: 'Pérola Pêssego',
    labelEn: 'Peach Pearl',
    cssBackground:
      'radial-gradient(circle at 24% 25%, rgba(255,255,255,0.72) 0%, transparent 48%), linear-gradient(135deg, #FFE8D9 0%, #FFC7B8 55%, #F8B0C6 100%)',
    previewHex: '#FFC7B8',
  },
  {
    id: 'profile-sage-paper',
    label: 'Papel Sálvia',
    labelEn: 'Sage Paper',
    cssBackground:
      'repeating-linear-gradient(90deg, rgba(84,114,96,0.07) 0 1px, transparent 1px 14px), linear-gradient(135deg, #E5F0E6 0%, #C6DEC9 100%)',
    previewHex: '#C6DEC9',
  },
  {
    id: 'profile-butter-stripe',
    label: 'Listras Manteiga',
    labelEn: 'Butter Stripe',
    cssBackground:
      'repeating-linear-gradient(90deg, rgba(253,200,53,0.22) 0 16px, rgba(255,248,231,0.85) 16px 32px)',
    previewHex: '#FDE49B',
  },
];

export const isPaper2DIconId = (id?: string | null): boolean =>
  Boolean(id && PAPER_2D_ICONS.some((item) => item.id === id));

export const getPaper2DIconMeta = (id?: string | null): Paper2DIconMeta | undefined =>
  PAPER_2D_ICONS.find((item) => item.id === id);

interface Paper2DIconProps {
  id: string;
  size?: number;
  className?: string;
  animated?: boolean;
}

/**
 * Tactile die-cut 2D realistic cut-paper craft stickers.
 * Crafted with organic paper grain, cream die-cut cardstock backing rim,
 * layered fold shadows, watercolor/gouache washes, and crisp non-jitter presentation.
 */
export const Paper2DIcon: React.FC<Paper2DIconProps> = ({
  id,
  size = 28,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const g1 = `${uid}-g1`;
  const g2 = `${uid}-g2`;
  const g3 = `${uid}-g3`;
  const grainId = `${uid}-grain`;

  const svgProps = {
    width: size,
    height: size,
    viewBox: '0 0 44 44',
    fill: 'none',
    className: `shrink-0 select-none ${className}`,
    style: {
      filter:
        'drop-shadow(0 2px 2.2px rgba(48, 26, 20, 0.25)) drop-shadow(0 0.6px 0.7px rgba(48, 26, 20, 0.22))',
    },
    'aria-hidden': true as const,
  };

  const renderPaperGrainFilter = () => (
    <filter id={grainId} x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" result="noise" />
      <feColorMatrix
        type="matrix"
        values="0 0 0 0 0.35  0 0 0 0 0.24  0 0 0 0 0.18  0 0 0 0.08 0"
        in="noise"
        result="tintedNoise"
      />
      <feComposite in="tintedNoise" in2="SourceAlpha" operator="in" result="clippedNoise" />
      <feBlend in="SourceGraphic" in2="clippedNoise" mode="multiply" />
    </filter>
  );

  switch (id) {
    case 'paper-wax-letter':
      return (
        <svg {...svgProps}>
          <defs>
            {renderPaperGrainFilter()}
            <linearGradient id={g1} x1="5" y1="10" x2="38" y2="34" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FBF6EB" />
              <stop offset="55%" stopColor="#EFE3CC" />
              <stop offset="100%" stopColor="#DECBAE" />
            </linearGradient>
            <linearGradient id={g2} x1="22" y1="10" x2="22" y2="25" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFDF8" />
              <stop offset="100%" stopColor="#EADBC1" />
            </linearGradient>
            <radialGradient id={g3} cx="42%" cy="38%" r="58%">
              <stop offset="0%" stopColor="#D64A61" />
              <stop offset="58%" stopColor="#A62236" />
              <stop offset="100%" stopColor="#6D1120" />
            </radialGradient>
          </defs>
          {/* Die-cut cream paper backing */}
          <rect x="3.5" y="9.5" width="37" height="25" rx="4" fill="#FFFDF8" />
          <g filter={`url(#${grainId})`}>
            {/* Main cotton paper envelope */}
            <rect x="5" y="11" width="34" height="22" rx="2.4" fill={`url(#${g1})`} stroke="#7E654B" strokeWidth="1" />
            {/* Bottom fold shadow */}
            <path d="M5.5 32.5L17.5 22H26.5L38.5 32.5" fill="#E3D2B6" stroke="#9B8267" strokeWidth="0.85" />
            {/* Top flap with crease highlight */}
            <path d="M5.3 11.4L22 24.4L38.7 11.4Z" fill={`url(#${g2})`} stroke="#8F7559" strokeWidth="0.95" strokeLinejoin="round" />
            <path d="M6.5 11.8L22 23.4L37.5 11.8" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="0.7" />
            {/* Subtle handwritten ink lines */}
            <path d="M8.5 27.5H14.5M8.5 29.6H12.5" stroke="#8C735B" strokeOpacity="0.45" strokeWidth="0.8" strokeLinecap="round" />
            {/* Organic poured wax seal */}
            <path
              d="M22 17.6C24.7 17.4 26.9 19.3 26.9 22.1C26.9 24.9 24.9 27.1 22.1 27.1C19.2 27.1 17.2 25.1 17.2 22.2C17.2 19.4 19.4 17.8 22 17.6Z"
              fill="#530B16"
              fillOpacity="0.35"
              transform="translate(0.5 0.9)"
            />
            <path
              d="M22 17.5C24.8 17.3 27 19.2 27 22C27 24.8 25 27 22.2 27C19.3 27 17.3 25 17.3 22.1C17.3 19.3 19.5 17.7 22 17.5Z"
              fill={`url(#${g3})`}
              stroke="#5A0D19"
              strokeWidth="0.75"
            />
            <circle cx="22.1" cy="22.2" r="2.7" stroke="#EE8E9C" strokeOpacity="0.55" strokeWidth="0.75" />
            <path d="M20.3 19.9C21.1 19.3 22.2 19.2 23.1 19.6" stroke="#FFD0D8" strokeOpacity="0.7" strokeWidth="0.8" strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'paper-ribbon-letter':
      return (
        <svg {...svgProps}>
          <defs>
            {renderPaperGrainFilter()}
            <linearGradient id={g1} x1="5" y1="11" x2="39" y2="33" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#EFF4ED" />
              <stop offset="60%" stopColor="#D4E1D1" />
              <stop offset="100%" stopColor="#B8CAB5" />
            </linearGradient>
            <linearGradient id={g2} x1="12" y1="16" x2="32" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E45276" />
              <stop offset="55%" stopColor="#BA2C52" />
              <stop offset="100%" stopColor="#851936" />
            </linearGradient>
          </defs>
          <rect x="3.5" y="9.5" width="37" height="25" rx="4" fill="#FFFDF8" />
          <g filter={`url(#${grainId})`}>
            <rect x="5" y="11" width="34" height="22" rx="2.4" fill={`url(#${g1})`} stroke="#5C715B" strokeWidth="1" />
            <path d="M5.5 11.6L22 23.2L38.5 11.6" fill="#F6FAF5" fillOpacity="0.6" stroke="#6E846C" strokeWidth="0.9" />
            {/* Vertical silk ribbon with stitched edge */}
            <rect x="19.6" y="11" width="4.8" height="22" fill={`url(#${g2})`} />
            <line x1="20.4" y1="11.4" x2="20.4" y2="32.6" stroke="#FFD6E2" strokeOpacity="0.45" strokeWidth="0.6" strokeDasharray="1.5 1.2" />
            <line x1="23.6" y1="11.4" x2="23.6" y2="32.6" stroke="#641026" strokeOpacity="0.4" strokeWidth="0.6" />
            {/* Silk bow */}
            <path d="M21 21.5C16.5 16.5 11.2 18.2 12.2 22C13.2 25.5 17.8 24.4 21 21.5Z" fill={`url(#${g2})`} stroke="#6A1228" strokeWidth="0.85" />
            <path d="M23 21.5C27.5 16.5 32.8 18.2 31.8 22C30.8 25.5 26.2 24.4 23 21.5Z" fill={`url(#${g2})`} stroke="#6A1228" strokeWidth="0.85" />
            <path d="M20.5 23L16.2 30.2L18.4 29.4L21.5 24Z" fill="#9E2042" stroke="#6A1228" strokeWidth="0.7" />
            <path d="M23.5 23L27.8 30.2L25.6 29.4L22.5 24Z" fill="#BA2C52" stroke="#6A1228" strokeWidth="0.7" />
            <rect x="19.8" y="19.8" width="4.4" height="3.6" rx="1.4" fill="#D94168" stroke="#6A1228" strokeWidth="0.8" />
          </g>
        </svg>
      );

    case 'paper-stamps':
      return (
        <svg {...svgProps}>
          <defs>
            {renderPaperGrainFilter()}
            <linearGradient id={g1} x1="8" y1="8" x2="24" y2="28" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#89A48D" />
              <stop offset="100%" stopColor="#5D7862" />
            </linearGradient>
            <linearGradient id={g2} x1="18" y1="14" x2="35" y2="35" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#C95975" />
              <stop offset="100%" stopColor="#8C2E47" />
            </linearGradient>
          </defs>
          <g filter={`url(#${grainId})`}>
            {/* Back perforated stamp */}
            <g transform="rotate(-9 16 20)">
              <rect x="5.5" y="6.5" width="19" height="23.5" rx="1.5" fill="#FBF5E8" stroke="#7A654E" strokeWidth="1.15" strokeDasharray="1.8 1.3" />
              <rect x="8" y="9" width="14" height="18.5" rx="0.8" fill={`url(#${g1})`} />
              <path d="M15 24.5C12.2 21.5 11.8 16.5 15 12.5C18.2 16.5 17.8 21.5 15 24.5Z" fill="#F4ECDA" fillOpacity="0.92" />
              <path d="M15 13V24.5" stroke="#5D7862" strokeWidth="0.9" />
            </g>
            {/* Front perforated stamp with shadow */}
            <g transform="rotate(8 27 24)">
              <rect x="17" y="13" width="19.5" height="24" rx="1.5" fill="#3B211A" fillOpacity="0.2" transform="translate(0.6 1)" />
              <rect x="17" y="13" width="19.5" height="24" rx="1.5" fill="#FFF9EE" stroke="#7A654E" strokeWidth="1.15" strokeDasharray="1.8 1.3" />
              <rect x="19.6" y="15.6" width="14.3" height="18.8" rx="0.8" fill={`url(#${g2})`} />
              {/* Cameo flower silhouette */}
              <circle cx="26.7" cy="23.5" r="4.2" fill="#FBE6EC" fillOpacity="0.9" />
              <path d="M26.7 21.2C27.9 21.2 28.8 22.1 28.8 23.3C28.8 24.5 27.9 25.5 26.7 25.5C25.5 25.5 24.6 24.5 24.6 23.3" stroke="#9B3852" strokeWidth="1" strokeLinecap="round" />
              <text x="21.2" y="32.5" fill="#FFE8EF" fontSize="3.4" fontWeight="bold" fontFamily="serif">10¢</text>
            </g>
            {/* Postal ink cancellation mark */}
            <circle cx="19" cy="19" r="5.5" stroke="#4D3D35" strokeOpacity="0.45" strokeWidth="0.85" strokeDasharray="2 1" />
            <path d="M12 16.5C15 15.5 17 17.5 20 16.5" stroke="#4D3D35" strokeOpacity="0.42" strokeWidth="0.8" />
          </g>
        </svg>
      );

    case 'paper-books-stack':
      return (
        <svg {...svgProps}>
          <defs>
            {renderPaperGrainFilter()}
            <linearGradient id={g1} x1="5" y1="26" x2="38" y2="34" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#A63A50" />
              <stop offset="100%" stopColor="#6D1E2E" />
            </linearGradient>
            <linearGradient id={g2} x1="8" y1="19" x2="36" y2="26" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#527974" />
              <stop offset="100%" stopColor="#314E4A" />
            </linearGradient>
            <linearGradient id={g3} x1="6" y1="11" x2="33" y2="18" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E4B878" />
              <stop offset="100%" stopColor="#B88848" />
            </linearGradient>
          </defs>
          <path d="M4 11H38V36H4Z" fill="transparent" />
          <g filter={`url(#${grainId})`}>
            {/* Bottom cloth hardcover */}
            <rect x="4.5" y="27" width="33.5" height="7.4" rx="2" fill="#FFFDF8" />
            <rect x="5.5" y="27.8" width="31.5" height="5.8" rx="1.4" fill={`url(#${g1})`} stroke="#45111B" strokeWidth="0.95" />
            <rect x="31" y="28.7" width="5.5" height="4" rx="0.5" fill="#F5EBD8" />
            <path d="M9.5 30.7H23M25.5 30.7H28.5" stroke="#ECCD8A" strokeWidth="1" strokeLinecap="round" />

            {/* Middle linen journal */}
            <rect x="7" y="19.6" width="30.5" height="7.4" rx="2" fill="#FFFDF8" />
            <rect x="8" y="20.4" width="28.5" height="5.8" rx="1.4" fill={`url(#${g2})`} stroke="#203432" strokeWidth="0.95" />
            <path d="M11.5 23.3H24.5" stroke="#E5D5A8" strokeWidth="1" strokeLinecap="round" />
            <rect x="28.5" y="21.2" width="6.5" height="4.2" rx="0.5" fill="#F7EFE0" />

            {/* Top ochre diary with cream plate */}
            <rect x="6" y="12.2" width="28.5" height="7.4" rx="2" fill="#FFFDF8" />
            <rect x="7" y="13" width="26.5" height="5.8" rx="1.4" fill={`url(#${g3})`} stroke="#634521" strokeWidth="0.95" />
            <rect x="13" y="14.2" width="14" height="3.4" rx="0.7" fill="#FCF6E8" stroke="#9D7D50" strokeWidth="0.6" />
            {/* Tiny pink ribbon bookmark */}
            <path d="M29.5 18.8V24.5L31 23.3L32.5 24.5V18.8" fill="#E8608C" stroke="#7A2442" strokeWidth="0.65" />
            {/* Open top notebook pages */}
            <path d="M9.5 8.8H29.5L31 12.8H8L9.5 8.8Z" fill="#FAF2DF" stroke="#857054" strokeWidth="0.85" />
            <line x1="10.5" y1="10.8" x2="28.5" y2="10.8" stroke="#D1C0A1" strokeWidth="0.6" />
          </g>
        </svg>
      );

    case 'paper-clock':
      return (
        <svg {...svgProps}>
          <defs>
            {renderPaperGrainFilter()}
            <linearGradient id={g1} x1="10" y1="11" x2="34" y2="35" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#8DA08E" />
              <stop offset="100%" stopColor="#5E6E5F" />
            </linearGradient>
            <radialGradient id={g2} cx="45%" cy="40%" r="60%">
              <stop offset="0%" stopColor="#FFFDF6" />
              <stop offset="100%" stopColor="#EADBBF" />
            </radialGradient>
          </defs>
          <g filter={`url(#${grainId})`}>
            {/* Backing silhouette */}
            <circle cx="22" cy="23.5" r="14" fill="#FFFDF8" />
            {/* Twin bells */}
            <path d="M10.5 12.5C12.2 9.2 15.8 8.8 18 10.6" stroke="#8B6F3D" strokeWidth="3.6" strokeLinecap="round" />
            <path d="M33.5 12.5C31.8 9.2 28.2 8.8 26 10.6" stroke="#8B6F3D" strokeWidth="3.6" strokeLinecap="round" />
            <path d="M22 8.5V11" stroke="#6E552B" strokeWidth="1.6" strokeLinecap="round" />
            {/* Feet */}
            <path d="M14 33.5L11.5 37M30 33.5L32.5 37" stroke="#5A4A35" strokeWidth="2.3" strokeLinecap="round" />
            {/* Enameled bezel */}
            <circle cx="22" cy="23.5" r="12.2" fill={`url(#${g1})`} stroke="#3B473C" strokeWidth="1.15" />
            {/* Aged paper clock dial */}
            <circle cx="22" cy="23.5" r="9.2" fill={`url(#${g2})`} stroke="#8E7B5D" strokeWidth="0.95" />
            {/* Hour tick marks */}
            <path d="M22 15.6V17M22 30V31.4M14.1 23.5H15.5M28.5 23.5H29.9" stroke="#6B5A42" strokeWidth="1" strokeLinecap="round" />
            {/* Clock hands */}
            <path d="M22 17.5V23.8L26.2 26.1" stroke="#36271C" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="22" cy="23.5" r="1.3" fill="#A82C42" />
            {/* Subtle glass sheen */}
            <path d="M16.2 18.2C17.8 16.4 20.1 15.7 22.3 15.9" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="1.1" strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'paper-candle':
      return (
        <svg {...svgProps}>
          <defs>
            {renderPaperGrainFilter()}
            <linearGradient id={g1} x1="16" y1="16" x2="28" y2="35" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFDF5" />
              <stop offset="65%" stopColor="#F2E4C8" />
              <stop offset="100%" stopColor="#DCC8A3" />
            </linearGradient>
            <linearGradient id={g2} x1="22" y1="5" x2="22" y2="14.5" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFE98A" />
              <stop offset="60%" stopColor="#F5A623" />
              <stop offset="100%" stopColor="#D66814" />
            </linearGradient>
          </defs>
          <g filter={`url(#${grainId})`}>
            {/* Backing cardstock aura */}
            <ellipse cx="22" cy="34.5" rx="13.5" ry="4.8" fill="#FFFDF8" />
            <rect x="14.8" y="15.5" width="14.4" height="19.5" rx="4" fill="#FFFDF8" />
            {/* Warm flame glow */}
            <circle cx="22" cy="10.2" r="5.5" fill="#FDE08D" fillOpacity="0.45" />
            {/* Brass saucer holder */}
            <ellipse cx="22" cy="34.5" rx="11.8" ry="3.4" fill="#C49E5B" stroke="#664E22" strokeWidth="1.1" />
            <path d="M33.5 34C36 33.8 36.8 31.8 34.8 31" stroke="#664E22" strokeWidth="1.4" strokeLinecap="round" />
            {/* Beeswax pillar */}
            <rect x="16.2" y="16.8" width="11.6" height="17.2" rx="2.2" fill={`url(#${g1})`} stroke="#8F7A5B" strokeWidth="1" />
            {/* Melted wax drips */}
            <path d="M16.5 19.2C18.2 20.6 19 23.4 20.2 21.8C21.2 20.5 22.8 22.8 24.4 20.8C25.6 19.4 26.8 21.6 27.6 19.8" fill="#FFFBF0" stroke="#CDBB9B" strokeWidth="0.75" />
            {/* Wick + layered flame */}
            <path d="M22 13.8V16.8" stroke="#3D2B20" strokeWidth="1.2" strokeLinecap="round" />
            <path d="M22 5.8C24.8 9 25.4 12.2 22 14.2C18.6 12.2 19.2 9 22 5.8Z" fill={`url(#${g2})`} stroke="#AF5D10" strokeWidth="0.8" />
            <path d="M22 8.7C23.1 10.2 23.2 11.9 22 13C20.8 11.9 20.9 10.2 22 8.7Z" fill="#FFF9DF" />
          </g>
        </svg>
      );

    case 'paper-keys':
      return (
        <svg {...svgProps}>
          <defs>
            {renderPaperGrainFilter()}
            <linearGradient id={g1} x1="12" y1="8" x2="32" y2="36" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E9C77B" />
              <stop offset="55%" stopColor="#C49A4B" />
              <stop offset="100%" stopColor="#8B6627" />
            </linearGradient>
          </defs>
          <g filter={`url(#${grainId})`}>
            {/* Backing key ring silhouette */}
            <g transform="rotate(-16 22 22)">
              <circle cx="22" cy="12.5" r="7.2" fill="#FFFDF8" />
              <rect x="19.5" y="16" width="5" height="20" rx="2" fill="#FFFDF8" />
            </g>
            {/* Second background vintage key */}
            <g transform="rotate(18 24 23)" opacity="0.85">
              <circle cx="22" cy="12.5" r="4.6" fill="#B58D4E" fillOpacity="0.22" stroke="#6E5225" strokeWidth="2" />
              <path d="M22 17V33.5M22 29H25.5M22 32.5H24.5" stroke="#6E5225" strokeWidth="2" strokeLinecap="round" />
            </g>
            {/* Foreground ornate brass key */}
            <g transform="rotate(-16 22 22)">
              <circle cx="22" cy="12.5" r="5.3" fill="#E9C982" fillOpacity="0.35" stroke={`url(#${g1})`} strokeWidth="2.6" />
              <circle cx="22" cy="12.5" r="5.3" stroke="#5E4318" strokeWidth="0.9" />
              <circle cx="19" cy="10.5" r="1.45" stroke="#6D4E1D" strokeWidth="1.2" />
              <circle cx="25" cy="10.5" r="1.45" stroke="#6D4E1D" strokeWidth="1.2" />
              <path d="M22 17.8V35.2" stroke={`url(#${g1})`} strokeWidth="2.6" strokeLinecap="round" />
              <path d="M22 17.8V35.2M22 29.8H26.6M22 33.4H25.2" stroke="#5E4318" strokeWidth="1.15" strokeLinecap="round" />
              <line x1="21.2" y1="19.2" x2="21.2" y2="33" stroke="#FFF2C7" strokeOpacity="0.65" strokeWidth="0.7" strokeLinecap="round" />
            </g>
          </g>
        </svg>
      );

    case 'paper-butterfly':
      return (
        <svg {...svgProps}>
          <defs>
            {renderPaperGrainFilter()}
            <linearGradient id={g1} x1="6" y1="10" x2="38" y2="34" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#9AB6A1" />
              <stop offset="52%" stopColor="#D6E0D0" />
              <stop offset="100%" stopColor="#E6B2C1" />
            </linearGradient>
            <linearGradient id={g2} x1="22" y1="20" x2="37" y2="35" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F1CAD5" />
              <stop offset="100%" stopColor="#B87E8F" />
            </linearGradient>
          </defs>
          <g filter={`url(#${grainId})`}>
            {/* Die-cut white backing */}
            <path
              d="M21.2 18.8C16 9.5 4.8 8.4 4.8 17C4.8 22 10.4 24.4 15.2 24.1C11 25.8 8 29.8 10.5 34C13.2 38 19.2 35.4 20.6 28H23.4C24.8 35.4 30.8 38 33.5 34C36 29.8 33 25.8 28.8 24.1C33.6 24.4 39.2 22 39.2 17C39.2 8.4 28 9.5 22.8 18.8Z"
              fill="#FFFDF8"
            />
            {/* Upper painted watercolor wings */}
            <path
              d="M21.5 19.5C16.8 10.5 6.5 9.6 6.5 17.3C6.5 21.8 11.8 23.7 16.5 23.4C12.5 25 9.8 28.8 12.2 32.5C14.7 36.1 19.8 33.8 21.3 26.8M22.5 19.5C27.2 10.5 37.5 9.6 37.5 17.3C37.5 21.8 32.2 23.7 27.5 23.4C31.5 25 34.2 28.8 31.8 32.5C29.3 36.1 24.2 33.8 22.7 26.8"
              fill={`url(#${g1})`}
              stroke="#4D6153"
              strokeWidth="1.05"
              strokeLinejoin="round"
            />
            {/* Lower wing wash */}
            <path d="M16.2 23.8C13 25.5 11.2 29 13 31.6C14.8 34 18.8 32.2 20.2 26.6Z" fill={`url(#${g2})`} fillOpacity="0.55" />
            <path d="M27.8 23.8C31 25.5 32.8 29 31 31.6C29.2 34 25.2 32.2 23.8 26.6Z" fill={`url(#${g2})`} fillOpacity="0.55" />
            {/* Delicate wing veins & cream spots */}
            <circle cx="12.5" cy="16.2" r="1.7" fill="#FFF9EE" fillOpacity="0.82" />
            <circle cx="31.5" cy="16.2" r="1.7" fill="#FFF9EE" fillOpacity="0.82" />
            <path d="M18.5 19.2L10.5 15M25.5 19.2L33.5 15" stroke="#4D6153" strokeOpacity="0.45" strokeWidth="0.7" strokeLinecap="round" />
            {/* Body & antennae */}
            <rect x="20.6" y="13.5" width="2.8" height="16.8" rx="1.4" fill="#46342A" />
            <path d="M21 13.8C19.4 11 17.6 9.8 15.8 9.8M23 13.8C24.6 11 26.4 9.8 28.2 9.8" stroke="#46342A" strokeWidth="1" strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'paper-teacup':
      return (
        <svg {...svgProps}>
          <defs>
            {renderPaperGrainFilter()}
            <linearGradient id={g1} x1="10" y1="18" x2="30" y2="35" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFDF8" />
              <stop offset="70%" stopColor="#F5EAD6" />
              <stop offset="100%" stopColor="#E3D2B6" />
            </linearGradient>
          </defs>
          <g filter={`url(#${grainId})`}>
            {/* Backing */}
            <ellipse cx="21" cy="33.5" rx="14.5" ry="4.4" fill="#FFFDF8" />
            {/* Steam curls */}
            <path d="M17.2 12.8C15.8 10.6 18.6 8.8 16.8 6.6M22.8 12.8C21.4 10.6 24.2 8.8 22.4 6.6" stroke="#B7A38B" strokeWidth="1.3" strokeLinecap="round" />
            {/* Scalloped saucer */}
            <ellipse cx="21" cy="33.2" rx="13.2" ry="3.4" fill="#EFE3CA" stroke="#7A664F" strokeWidth="1" />
            {/* Cup handle */}
            <path d="M29.8 20.5H32.5C34.4 20.5 35.4 21.8 35.4 23.6C35.4 25.4 34.4 26.8 32.5 26.8H29.4" stroke="#7A664F" strokeWidth="2.1" strokeLinecap="round" />
            {/* Porcelain cup body */}
            <path d="M10.5 18.2H30.5V26C30.5 30.8 26.2 34.2 20.5 34.2C14.8 34.2 10.5 30.8 10.5 26V18.2Z" fill={`url(#${g1})`} stroke="#7A664F" strokeWidth="1.05" />
            {/* Gilded rim & tea surface */}
            <ellipse cx="20.5" cy="18.2" rx="10" ry="2.5" fill="#8B5434" stroke="#C59D54" strokeWidth="1.05" />
            <path d="M15 18.2C17 17.5 20.5 17.5 23 18.1" stroke="#C89B75" strokeOpacity="0.65" strokeWidth="0.9" strokeLinecap="round" />
            {/* Delicate painted rose sprig */}
            <circle cx="17.5" cy="25.5" r="1.7" fill="#DC6685" />
            <circle cx="22.8" cy="26.5" r="1.4" fill="#E888A2" />
            <path d="M14.2 26.8C16.5 28 21.5 28.5 25.5 26.5" stroke="#6E8D70" strokeWidth="1.05" strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'paper-moon':
      return (
        <svg {...svgProps}>
          <defs>
            {renderPaperGrainFilter()}
            <linearGradient id={g1} x1="9" y1="6" x2="32" y2="37" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FAEDC4" />
              <stop offset="55%" stopColor="#DFBE74" />
              <stop offset="100%" stopColor="#B3893E" />
            </linearGradient>
          </defs>
          <g filter={`url(#${grainId})`}>
            {/* Backing */}
            <path
              d="M27.2 7C17 8 10 17.2 11.4 27.6C12.8 36 22.8 40.2 31 35.6C33.4 34.2 35.2 32.1 36.2 29.6C29 31.8 21.8 27.2 20.6 20C19.6 14 22.6 9 27.2 7Z"
              fill="#FFFDF8"
            />
            {/* Gilded parchment crescent */}
            <path
              d="M27 8.4C18 9.2 11.8 17.4 13 26.5C14.2 34 23 37.8 30.2 33.8C32.2 32.6 33.8 31 34.6 29C28 30.8 21.8 26.4 20.8 19.6C20 14.3 22.8 10.1 27 8.4Z"
              fill={`url(#${g1})`}
              stroke="#745724"
              strokeWidth="1.05"
              strokeLinejoin="round"
            />
            {/* Subtle parchment texture markings */}
            <circle cx="16.5" cy="21" r="1.45" fill="#9A7634" fillOpacity="0.4" />
            <circle cx="19.5" cy="28.5" r="1.1" fill="#9A7634" fillOpacity="0.35" />
            <path d="M18.2 13.5C16.4 15.2 15.5 17.2 15.3 19.2" stroke="#FFF9E4" strokeOpacity="0.6" strokeWidth="0.9" strokeLinecap="round" />
            {/* Hanging pearl charm on gold thread */}
            <line x1="27" y1="8.8" x2="27" y2="17" stroke="#A6823B" strokeWidth="0.9" />
            <circle cx="27" cy="18.6" r="2.2" fill="#FFF7FA" stroke="#B59150" strokeWidth="0.8" />
            <circle cx="26.3" cy="17.9" r="0.7" fill="#FFFFFF" />
          </g>
        </svg>
      );

    case 'paper-camera':
      return (
        <svg {...svgProps}>
          <defs>
            {renderPaperGrainFilter()}
            <linearGradient id={g1} x1="6" y1="13" x2="38" y2="34" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E6DFD2" />
              <stop offset="100%" stopColor="#BFB4A0" />
            </linearGradient>
            <radialGradient id={g2} cx="38%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#486375" />
              <stop offset="60%" stopColor="#1F2830" />
              <stop offset="100%" stopColor="#12161A" />
            </radialGradient>
          </defs>
          <g filter={`url(#${grainId})`}>
            <rect x="4.5" y="11" width="35" height="24" rx="4.2" fill="#FFFDF8" />
            {/* Metal top & leatherette body */}
            <rect x="6.5" y="13.5" width="31" height="20" rx="3" fill={`url(#${g1})`} stroke="#453E36" strokeWidth="1" />
            <rect x="6.9" y="19" width="30.2" height="11.2" fill="#463E38" />
            {/* Viewfinder prism & dials */}
            <path d="M14.5 13.5L16.7 9.8H27.3L29.5 13.5Z" fill="#D5CCB9" stroke="#453E36" strokeWidth="1" strokeLinejoin="round" />
            <rect x="9.5" y="11.2" width="3.5" height="2.3" rx="0.6" fill="#A69882" stroke="#453E36" strokeWidth="0.7" />
            <rect x="31" y="15.2" width="4.2" height="2.6" rx="0.7" fill="#F6E5BF" stroke="#5A4D38" strokeWidth="0.7" />
            {/* Multi-ring optical lens */}
            <circle cx="22" cy="24.2" r="7.2" fill="#EAE2D3" stroke="#2D2722" strokeWidth="1.2" />
            <circle cx="22" cy="24.2" r="5.6" fill="#7D7466" stroke="#2D2722" strokeWidth="0.8" />
            <circle cx="22" cy="24.2" r="4.1" fill={`url(#${g2})`} />
            <circle cx="20.4" cy="22.5" r="1.35" fill="#FFFFFF" fillOpacity="0.72" />
            <circle cx="23.6" cy="25.8" r="0.65" fill="#A9E2F5" fillOpacity="0.65" />
          </g>
        </svg>
      );

    case 'paper-rose':
      return (
        <svg {...svgProps}>
          <defs>
            {renderPaperGrainFilter()}
            <radialGradient id={g1} cx="42%" cy="38%" r="60%">
              <stop offset="0%" stopColor="#E65773" />
              <stop offset="55%" stopColor="#BA2847" />
              <stop offset="100%" stopColor="#7C1329" />
            </radialGradient>
            <linearGradient id={g2} x1="12" y1="26" x2="32" y2="35" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#7EA375" />
              <stop offset="100%" stopColor="#4F7148" />
            </linearGradient>
          </defs>
          <g filter={`url(#${grainId})`}>
            {/* Backing */}
            <circle cx="22" cy="15.5" r="10.2" fill="#FFFDF8" />
            {/* Stem & botanical veined leaves */}
            <path d="M22 23V37.5" stroke="#4D6E48" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M22 31.2C17.8 28.4 14 29.4 13.4 32.4C16.8 34.2 19.8 33.4 22 31.2Z" fill={`url(#${g2})`} stroke="#385234" strokeWidth="0.9" />
            <path d="M22 28.8C26.2 26 30 27 30.6 30C27.2 31.8 24.2 31 22 28.8Z" fill={`url(#${g2})`} stroke="#385234" strokeWidth="0.9" />
            {/* Outer & inner layered velvet petals */}
            <circle cx="22" cy="15.5" r="8.8" fill={`url(#${g1})`} stroke="#5C101F" strokeWidth="1" />
            <path d="M16 15.2C16 11.4 18.8 9.2 22 9.2C25.2 9.2 28 11.4 28 14.8C28 18.2 25.2 20.6 22 20.6C18.8 20.6 16.4 18.2 16 15.2Z" fill="#CE3856" stroke="#6E1528" strokeWidth="0.85" />
            <path d="M18.6 15C18.6 12.8 20.2 11.4 22.2 11.4C24.2 11.4 25.6 12.8 25.6 14.6C25.6 16.6 24 18 22 18C20.6 18 19.4 17 19.2 15.6" stroke="#F7B3C2" strokeWidth="1.2" strokeLinecap="round" />
            <path d="M20.8 14.2C21.5 13.4 22.8 13.4 23.3 14.4" stroke="#FFE2E9" strokeWidth="0.95" strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'paper-quill':
      return (
        <svg {...svgProps}>
          <defs>
            {renderPaperGrainFilter()}
            <linearGradient id={g1} x1="12" y1="25" x2="23" y2="37" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#588085" />
              <stop offset="100%" stopColor="#2C4A4E" />
            </linearGradient>
            <linearGradient id={g2} x1="18" y1="7" x2="36" y2="25" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFDF7" />
              <stop offset="65%" stopColor="#F3E7CF" />
              <stop offset="100%" stopColor="#DFCBA6" />
            </linearGradient>
          </defs>
          <g filter={`url(#${grainId})`}>
            {/* Backing */}
            <path d="M12 24H23L24.5 36.5H10.5Z" fill="#FFFDF8" />
            {/* Faceted glass inkwell */}
            <path d="M12.5 27.5H21.8L23.2 35.2C23.4 36.2 22.6 37 21.6 37H12.7C11.7 37 10.9 36.2 11.1 35.2L12.5 27.5Z" fill={`url(#${g1})`} stroke="#1F3336" strokeWidth="1" />
            <line x1="14" y1="29" x2="13.3" y2="35" stroke="#A6CFD4" strokeOpacity="0.5" strokeWidth="0.9" strokeLinecap="round" />
            {/* Brass neck collar */}
            <rect x="14.2" y="24.2" width="6" height="3.3" rx="0.9" fill="#C9AA72" stroke="#5A4726" strokeWidth="0.9" />
            {/* Feather quill with natural notches */}
            <path
              d="M18 24.4C20.5 16 26.2 8.8 35.8 6.5C34.2 13.8 30.2 18.6 25 21.6L23.4 20.6L22.6 22.8C21.1 23.5 19.6 24 18 24.4Z"
              fill={`url(#${g2})`}
              stroke="#7A654B"
              strokeWidth="1"
              strokeLinejoin="round"
            />
            <path d="M18 24.4C23.2 18.2 28.4 12.6 35.2 7" stroke="#A89275" strokeWidth="0.95" strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'paper-folder':
    default:
      return (
        <svg {...svgProps}>
          <defs>
            {renderPaperGrainFilter()}
            <linearGradient id={g1} x1="6" y1="11" x2="38" y2="35" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#9AB3A8" />
              <stop offset="100%" stopColor="#6D877C" />
            </linearGradient>
          </defs>
          <g filter={`url(#${grainId})`}>
            {/* Backing */}
            <rect x="4" y="10" width="36" height="26" rx="4" fill="#FFFDF8" />
            {/* Back folder tab */}
            <path
              d="M6 13.2C6 11.7 7.2 10.5 8.7 10.5H16.8L19.6 13.8H35.3C36.8 13.8 38 15 38 16.5V31.3C38 32.8 36.8 34 35.3 34H8.7C7.2 34 6 32.8 6 31.3V13.2Z"
              fill="#627B70"
              stroke="#34453E"
              strokeWidth="1"
            />
            {/* Front linen pocket */}
            <rect x="6" y="16.2" width="32" height="17.8" rx="2.5" fill={`url(#${g1})`} stroke="#34453E" strokeWidth="1" />
            {/* Cream paper index label */}
            <rect x="12" y="21" width="20" height="8" rx="1.2" fill="#FAF2E0" stroke="#7A684F" strokeWidth="0.85" />
            <path d="M15 24H29M15 26.5H24.5" stroke="#8C795E" strokeWidth="0.95" strokeLinecap="round" />
            {/* Tiny brass eyelet */}
            <circle cx="9.6" cy="19.5" r="1.2" fill="#DFBE74" stroke="#6E5525" strokeWidth="0.6" />
          </g>
        </svg>
      );
  }
};
