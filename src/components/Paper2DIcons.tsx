import React from 'react';

export interface Paper2DIconMeta {
  id: string;
  label: string;
  labelEn: string;
}

export const PAPER_2D_ICONS: Paper2DIconMeta[] = [
  { id: 'paper-wax-letter', label: 'Carta Selada', labelEn: 'Wax Letter' },
  { id: 'paper-ribbon-letter', label: 'Carta c/ Laço', labelEn: 'Ribbon Letter' },
  { id: 'paper-stamps', label: 'Selos Postais', labelEn: 'Postage Stamps' },
  { id: 'paper-books-stack', label: 'Livros Antigos', labelEn: 'Vintage Books' },
  { id: 'paper-clock', label: 'Relógio Retrô', labelEn: 'Antique Clock' },
  { id: 'paper-candle', label: 'Vela Aconchego', labelEn: 'Wax Candle' },
  { id: 'paper-keys', label: 'Chaves Antigas', labelEn: 'Brass Keys' },
  { id: 'paper-butterfly', label: 'Borboleta Papel', labelEn: 'Painted Moth' },
  { id: 'paper-teacup', label: 'Xícara Quente', labelEn: 'Warm Teacup' },
  { id: 'paper-moon', label: 'Lua Vintage', labelEn: 'Crescent Moon' },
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
 * Hand-painted / die-cut 2D realistic paper-style animated SVG icons.
 * Features warm cream paper edge shading, painted pigment gradients, soft tactile depth,
 * and discrete stop-motion motion frames.
 */
export const Paper2DIcon: React.FC<Paper2DIconProps> = ({
  id,
  size = 28,
  className = '',
  animated = true,
}) => {
  const animClass = animated ? 'tucky-paper-sm' : '';
  const svgProps = {
    width: size,
    height: size,
    viewBox: '0 0 40 40',
    fill: 'none',
    className: `${animClass} shrink-0 select-none ${className}`,
    style: {
      filter: 'drop-shadow(0 1.5px 1.5px rgba(58, 30, 22, 0.28)) drop-shadow(0 0 0.7px #FFFBF2)',
    },
    'aria-hidden': true as const,
  };

  switch (id) {
    case 'paper-wax-letter':
      return (
        <svg {...svgProps}>
          <defs>
            <linearGradient id="p-env-bg" x1="4" y1="8" x2="36" y2="32" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F5ECD9" />
              <stop offset="65%" stopColor="#E6D6B9" />
              <stop offset="100%" stopColor="#D4BE9B" />
            </linearGradient>
            <radialGradient id="p-wax" cx="50%" cy="45%" r="55%">
              <stop offset="0%" stopColor="#C43B4E" />
              <stop offset="70%" stopColor="#8F1D2C" />
              <stop offset="100%" stopColor="#5C101B" />
            </radialGradient>
          </defs>
          <rect x="4.5" y="9" width="31" height="22" rx="2.5" fill="url(#p-env-bg)" stroke="#705841" strokeWidth="1.2" />
          <path d="M5 10l15 11.5L35 10" stroke="#9B8267" strokeWidth="1.15" fill="#EDE0C8" fillOpacity="0.6" />
          <path d="M5 30.5l11-9.5M35 30.5l-11-9.5" stroke="#AE9578" strokeWidth="1" />
          <circle cx="20" cy="21" r="4.6" fill="url(#p-wax)" stroke="#540D17" strokeWidth="0.9" />
          <circle cx="19.2" cy="20.2" r="2.3" stroke="#E47A88" strokeOpacity="0.45" strokeWidth="0.8" />
        </svg>
      );

    case 'paper-ribbon-letter':
      return (
        <svg {...svgProps}>
          <defs>
            <linearGradient id="p-rib-env" x1="4" y1="8" x2="36" y2="32" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#DCE6DA" />
              <stop offset="100%" stopColor="#B8CBB5" />
            </linearGradient>
          </defs>
          <rect x="4.5" y="9" width="31" height="22" rx="2.5" fill="url(#p-rib-env)" stroke="#566B55" strokeWidth="1.2" />
          <path d="M5 10l15 11L35 10" fill="#E8EFE7" fillOpacity="0.55" stroke="#6E846D" strokeWidth="1.1" />
          <rect x="17.8" y="9" width="4.4" height="22" fill="#A8283B" fillOpacity="0.9" />
          <path d="M20 20c-4-4-8.5-2.5-7.5 1s4.5 2 7.5-1Zm0 0c4-4 8.5-2.5 7.5 1s-4.5 2-7.5-1Z" fill="#C6394E" stroke="#6E1522" strokeWidth="0.9" />
          <path d="M19 21.5l-3.5 5.5M21 21.5l3.5 5.5" stroke="#9B2032" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );

    case 'paper-stamps':
      return (
        <svg {...svgProps}>
          <g transform="rotate(-8 15 20)">
            <rect x="6" y="7" width="16" height="20" rx="1.5" fill="#F8F0DF" stroke="#6E5A44" strokeWidth="1.2" strokeDasharray="2 1.2" />
            <rect x="8.3" y="9.3" width="11.4" height="15.4" fill="#6F8A73" />
            <path d="M14 22c-2-2.2-2.5-5.5 0-8 2.5 2.5 2 5.8 0 8Z" fill="#E9DEC8" />
          </g>
          <g transform="rotate(9 26 22)">
            <rect x="17" y="13" width="16" height="20" rx="1.5" fill="#FBF4E6" stroke="#6E5A44" strokeWidth="1.2" strokeDasharray="2 1.2" />
            <rect x="19.3" y="15.3" width="11.4" height="15.4" fill="#8C3649" />
            <circle cx="25" cy="21" r="2.8" fill="#F3D6CC" />
            <path d="M21 28c1.5-2.5 6.5-2.5 8 0" stroke="#F3D6CC" strokeWidth="1.4" strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'paper-books-stack':
      return (
        <svg {...svgProps}>
          <rect x="5" y="25.5" width="29" height="6.8" rx="1.5" fill="#7D2936" stroke="#3F141B" strokeWidth="1.15" />
          <path d="M9 27.5h12M25 27.5h4" stroke="#E0BE7D" strokeWidth="1.1" strokeLinecap="round" />
          <rect x="7.5" y="18.5" width="26.5" height="6.8" rx="1.5" fill="#3D5A58" stroke="#223534" strokeWidth="1.15" />
          <path d="M10.5 20.5h14" stroke="#DFC896" strokeWidth="1.1" strokeLinecap="round" />
          <rect x="6" y="11.8" width="25" height="6.6" rx="1.5" fill="#B58D54" stroke="#5A4223" strokeWidth="1.15" />
          <rect x="11" y="13.4" width="14" height="3.4" rx="0.8" fill="#F4EAD5" />
          <path d="M8.5 7.5h19v4.2h-19z" fill="#EDE1C9" stroke="#7A664C" strokeWidth="1" />
        </svg>
      );

    case 'paper-clock':
      return (
        <svg {...svgProps}>
          <path d="M10 10.5a4.5 4.5 0 0 1 6.5-1.5M23.5 9a4.5 4.5 0 0 1 6.5 1.5" stroke="#5C5343" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M13 31l-2.2 3M27 31l2.2 3" stroke="#5C5343" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="20" cy="21" r="11.5" fill="#6F7A68" stroke="#394034" strokeWidth="1.3" />
          <circle cx="20" cy="21" r="8.6" fill="#F4EAD3" stroke="#85745A" strokeWidth="1" />
          <path d="M20 15.5v5.8l3.8 2.2" stroke="#3A2B20" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="20" cy="21" r="1.2" fill="#8E2A38" />
        </svg>
      );

    case 'paper-candle':
      return (
        <svg {...svgProps}>
          <ellipse cx="20" cy="32.5" rx="11" ry="3.2" fill="#A58246" stroke="#57411D" strokeWidth="1.15" />
          <rect x="14.5" y="15.5" width="11" height="16.5" rx="2" fill="#F6EBD4" stroke="#8C7A5D" strokeWidth="1.15" />
          <path d="M14.5 18.5c2.2 2 3.2 0 5.5 1.5s3.5-1.5 5.5.5" fill="#FAF4E6" stroke="#CBB99B" strokeWidth="0.8" />
          <path d="M20 12.5v3" stroke="#3E2A1E" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M20 6c2.6 2.8 3.2 5.8 0 7.5-3.2-1.7-2.6-4.7 0-7.5Z" fill="#F5B642" stroke="#B66B19" strokeWidth="0.9" />
          <path d="M20 8.5c1.1 1.3 1.2 2.8 0 3.7-1.2-.9-1.1-2.4 0-3.7Z" fill="#FFF7D6" />
        </svg>
      );

    case 'paper-keys':
      return (
        <svg {...svgProps}>
          <g transform="rotate(-14 20 20)">
            <circle cx="20" cy="11.5" r="5" fill="#C9A45C" fillOpacity="0.25" stroke="#6E5225" strokeWidth="2.4" />
            <circle cx="17" cy="9.5" r="1.4" stroke="#6E5225" strokeWidth="1.4" />
            <circle cx="23" cy="9.5" r="1.4" stroke="#6E5225" strokeWidth="1.4" />
            <path d="M20 16.5v16M20 27.5h4.5M20 31h3.5" stroke="#6E5225" strokeWidth="2.3" strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'paper-butterfly':
      return (
        <svg {...svgProps}>
          <defs>
            <linearGradient id="p-wing" x1="6" y1="8" x2="34" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#94AD9A" />
              <stop offset="55%" stopColor="#C8D3C2" />
              <stop offset="100%" stopColor="#7C9083" />
            </linearGradient>
          </defs>
          <path
            d="M19.5 17.5C15 9 5.5 8 5.5 15.5c0 4.5 5 6.5 9.5 6.2-3.8 1.5-6.5 5.2-4.2 8.8 2.4 3.5 7.5 1.2 8.7-5.5m1-7.5C25 9 34.5 8 34.5 15.5c0 4.5-5 6.5-9.5 6.2 3.8 1.5 6.5 5.2 4.2 8.8-2.4 3.5-7.5 1.2-8.7-5.5"
            fill="url(#p-wing)"
            stroke="#48594E"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <circle cx="11.5" cy="14.5" r="1.7" fill="#F4EAD4" fillOpacity="0.7" />
          <circle cx="28.5" cy="14.5" r="1.7" fill="#F4EAD4" fillOpacity="0.7" />
          <rect x="18.6" y="12.5" width="2.8" height="16" rx="1.4" fill="#46372C" />
          <path d="M19 12.5c-1.5-2.5-3-3.5-4.5-3.5M21 12.5c1.5-2.5 3-3.5 4.5-3.5" stroke="#46372C" strokeWidth="1.1" strokeLinecap="round" />
        </svg>
      );

    case 'paper-teacup':
      return (
        <svg {...svgProps}>
          <path d="M15.5 12c-1.5-2 1.2-3.5-.4-5.5M21 12c-1.5-2 1.2-3.5-.4-5.5" stroke="#B7A38B" strokeWidth="1.5" strokeLinecap="round" />
          <ellipse cx="19" cy="31" rx="12.5" ry="3.2" fill="#EDE1C8" stroke="#6E5D48" strokeWidth="1.2" />
          <path d="M9 17.5h18v7.5a8.5 8.5 0 0 1-9 8.2A8.5 8.5 0 0 1 9 25v-7.5Z" fill="#FAF2E2" stroke="#6E5D48" strokeWidth="1.25" />
          <path d="M27 19.5h2.2a3 3 0 0 1 0 6H27" stroke="#6E5D48" strokeWidth="1.8" strokeLinecap="round" />
          <ellipse cx="18" cy="17.5" rx="9" ry="2.2" fill="#7D4C32" stroke="#6E5D48" strokeWidth="1" />
          <path d="M11.5 23.5c2 1.5 4 1.5 6.5 0s4.5-1.5 6.5 0" stroke="#7A8F7C" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );

    case 'paper-moon':
      return (
        <svg {...svgProps}>
          <defs>
            <linearGradient id="p-moon" x1="8" y1="6" x2="30" y2="34" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F4E3AF" />
              <stop offset="65%" stopColor="#D8B970" />
              <stop offset="100%" stopColor="#A98544" />
            </linearGradient>
          </defs>
          <path
            d="M25.5 7.5A13.5 13.5 0 1 0 31.5 29a10.6 10.6 0 0 1-6-21.5Z"
            fill="url(#p-moon)"
            stroke="#6C5226"
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          <circle cx="14.5" cy="19.5" r="1.4" fill="#9A7839" fillOpacity="0.45" />
          <circle cx="17.5" cy="26.5" r="1.1" fill="#9A7839" fillOpacity="0.4" />
          <circle cx="16.5" cy="13.5" r="0.9" fill="#FFF7DE" fillOpacity="0.65" />
        </svg>
      );

    case 'paper-camera':
      return (
        <svg {...svgProps}>
          <rect x="6" y="12.5" width="28" height="19" rx="3.2" fill="#3B3A37" stroke="#1E1D1B" strokeWidth="1.25" />
          <rect x="6.6" y="17.5" width="26.8" height="10" fill="#524E48" />
          <path d="M13 12.5l2.2-3.5h9.6l2.2 3.5" fill="#C9BFAD" stroke="#4D4840" strokeWidth="1.15" />
          <circle cx="20" cy="22" r="6.4" fill="#D5CCB9" stroke="#2D2B27" strokeWidth="1.3" />
          <circle cx="20" cy="22" r="4.1" fill="#232930" stroke="#7A7060" strokeWidth="1" />
          <circle cx="18.6" cy="20.6" r="1.2" fill="#FFFFFF" fillOpacity="0.65" />
          <rect x="27.5" y="14.5" width="3.8" height="2.4" rx="0.6" fill="#E8D8B5" />
        </svg>
      );

    case 'paper-rose':
      return (
        <svg {...svgProps}>
          <path d="M20 22v12.5" stroke="#4D6E48" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M20 29c-3.5-2.5-6.5-1.5-7 1 2.8 1.5 5.2 1 7-1Zm0-2c3.5-2.5 6.5-1.5 7 1-2.8 1.5-5.2 1-7-1Z" fill="#688D61" stroke="#3B5437" strokeWidth="1" />
          <circle cx="20" cy="14.5" r="8.2" fill="#9E2B3E" stroke="#57121E" strokeWidth="1.15" />
          <path d="M14.5 14c0-3.2 2.6-5.2 5.5-5.2s5.2 2 5.2 4.8-2.3 4.8-5.2 4.8-4.5-1.8-4.5-4.4Z" fill="#C43D54" stroke="#6D1927" strokeWidth="0.95" />
          <path d="M17.5 13.8c0-1.6 1.2-2.6 2.6-2.6s2.5 1 2.5 2.4-1.2 2.3-2.6 2.3" stroke="#F0A3B0" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );

    case 'paper-quill':
      return (
        <svg {...svgProps}>
          <path d="M11.5 25.5h8.5l1.2 6.8a1.5 1.5 0 0 1-1.5 1.7h-7.9a1.5 1.5 0 0 1-1.5-1.7l1.2-6.8Z" fill="#3D6064" stroke="#22373A" strokeWidth="1.2" />
          <rect x="13" y="22.5" width="5.5" height="3" rx="0.8" fill="#B59B70" stroke="#52442D" strokeWidth="1" />
          <path d="M16.5 22.5C19 15 24 8.5 32 6.5c-1.5 7-6 12-13.5 15.2l-2 .8Z" fill="#F4EAD5" stroke="#7A6850" strokeWidth="1.15" />
          <path d="M16.5 22.5C21 17 25.5 12 31.5 7" stroke="#A59177" strokeWidth="1" />
        </svg>
      );

    case 'paper-folder':
    default:
      return (
        <svg {...svgProps}>
          <path
            d="M5.5 12.5a2.5 2.5 0 0 1 2.5-2.5h7.2l2.6 3H32a2.5 2.5 0 0 1 2.5 2.5v14a2.5 2.5 0 0 1-2.5 2.5H8a2.5 2.5 0 0 1-2.5-2.5v-17Z"
            fill="#6C857A"
            stroke="#374841"
            strokeWidth="1.25"
          />
          <rect x="5.5" y="15" width="29" height="17" rx="2.5" fill="#829D91" stroke="#374841" strokeWidth="1.25" />
          <rect x="11" y="19.5" width="18" height="7" rx="1" fill="#F4EAD5" stroke="#6E5D46" strokeWidth="0.9" />
          <path d="M14 22.2h12M14 24.4h8" stroke="#85745A" strokeWidth="1" strokeLinecap="round" />
        </svg>
      );
  }
};
