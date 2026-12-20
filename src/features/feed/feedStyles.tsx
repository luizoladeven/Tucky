import React, { useState } from 'react';
import { ExternalLink, Play } from 'lucide-react';
import {
  RareLinkEffectId,
  StyledLinkAttachment,
  StyledLinkColorId,
} from '../../types';
import type { YouTubeVideoInfo } from '../../utils/youtubeUtils';

export interface StyledLinkColorOption {
  id: StyledLinkColorId;
  labelPt: string;
  labelEn: string;
  surfaceBg: string;
  swatchColor: string;
  inkColor: string;
  subInkColor: string;
  badgeBg: string;
  borderColor: string;
}

export const STYLED_LINK_COLORS: StyledLinkColorOption[] = [
  {
    id: 'rose',
    labelPt: 'Rosa Coquette',
    labelEn: 'Coquette Rose',
    surfaceBg: 'linear-gradient(135deg, #FFE4EF 0%, #FFC9DF 100%)',
    swatchColor: '#F26398',
    inkColor: '#4A1D2F',
    subInkColor: '#8A4862',
    badgeBg: '#FFF8FB',
    borderColor: '#4A1D2F',
  },
  {
    id: 'butter',
    labelPt: 'Blush Pétala',
    labelEn: 'Petal Blush',
    surfaceBg: 'linear-gradient(135deg, #FFF0F6 0%, #FFD6E8 100%)',
    swatchColor: '#F26398',
    inkColor: '#4A1D2F',
    subInkColor: '#8A4862',
    badgeBg: '#FFF8FB',
    borderColor: '#4A1D2F',
  },
  {
    id: 'sage',
    labelPt: 'Sálvia Botânica',
    labelEn: 'Botanical Sage',
    surfaceBg: 'linear-gradient(135deg, #E2F4E7 0%, #BEE5CA 100%)',
    swatchColor: '#56A96E',
    inkColor: '#193B24',
    subInkColor: '#436E50',
    badgeBg: '#F6FCF8',
    borderColor: '#193B24',
  },
  {
    id: 'lavender',
    labelPt: 'Lavanda Suave',
    labelEn: 'Soft Lavender',
    surfaceBg: 'linear-gradient(135deg, #EFE5FF 0%, #D9C3FF 100%)',
    swatchColor: '#8C63DB',
    inkColor: '#2F1D52',
    subInkColor: '#664B94',
    badgeBg: '#FAF7FF',
    borderColor: '#2F1D52',
  },
  {
    id: 'peach',
    labelPt: 'Pêssego Quente',
    labelEn: 'Warm Peach',
    surfaceBg: 'linear-gradient(135deg, #FFE8DA 0%, #FFC7A8 100%)',
    swatchColor: '#EB7D4B',
    inkColor: '#4B2212',
    subInkColor: '#8D523A',
    badgeBg: '#FFF8F3',
    borderColor: '#4B2212',
  },
  {
    id: 'espresso',
    labelPt: 'Cacau Editorial',
    labelEn: 'Editorial Cocoa',
    surfaceBg: 'linear-gradient(135deg, #F5ECE4 0%, #E4D2C1 100%)',
    swatchColor: '#6F4A33',
    inkColor: '#362115',
    subInkColor: '#735340',
    badgeBg: '#FCF8F4',
    borderColor: '#362115',
  },
];

export interface RareLinkEffectOption {
  id: RareLinkEffectId;
  labelPt: string;
  labelEn: string;
  descPt: string;
  descEn: string;
  className: string;
}

export const RARE_LINK_EFFECTS: RareLinkEffectOption[] = [
  {
    id: 'none',
    labelPt: 'Clássico',
    labelEn: 'Classic',
    descPt: 'Cartão limpo de papelaria',
    descEn: 'Clean stationery card',
    className: '',
  },
  {
    id: 'holo',
    labelPt: 'Holográfico',
    labelEn: 'Holographic',
    descPt: 'Reflexo iridescente suave',
    descEn: 'Soft iridescent sweep',
    className: 'tucky-link-rare-holo',
  },
  {
    id: 'petals',
    labelPt: 'Pétalas',
    labelEn: 'Petals',
    descPt: 'Pétalas delicadas flutuantes',
    descEn: 'Gentle floating petals',
    className: '',
  },
  {
    id: 'foil',
    labelPt: 'Foil Dourado',
    labelEn: 'Gold Foil',
    descPt: 'Brilho metálico em fita',
    descEn: 'Warm metallic foil gleam',
    className: 'tucky-link-rare-foil',
  },
  {
    id: 'velvet',
    labelPt: 'Veludo',
    labelEn: 'Velvet',
    descPt: 'Moldura dupla acetinada',
    descEn: 'Satin double-rim sheen',
    className: 'tucky-link-rare-velvet',
  },
  {
    id: 'prism',
    labelPt: 'Prisma',
    labelEn: 'Prism',
    descPt: 'Luz cristalina diagonal',
    descEn: 'Diagonal crystal sheen',
    className: 'tucky-link-rare-prism',
  },
];

export function getStyledLinkColor(colorId?: string): StyledLinkColorOption {
  return (
    STYLED_LINK_COLORS.find((c) => c.id === colorId) || STYLED_LINK_COLORS[0]
  );
}

export function getRareLinkEffect(effectId?: string): RareLinkEffectOption {
  return (
    RARE_LINK_EFFECTS.find((e) => e.id === effectId) || RARE_LINK_EFFECTS[0]
  );
}

export function formatRelativeTime(isoDate: string, isBR: boolean): string {
  const ts = new Date(isoDate).getTime();
  if (!Number.isFinite(ts)) return isBR ? 'agora' : 'now';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return isBR ? 'agora' : 'now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return isBR ? `há ${mins} min` : `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return isBR ? `há ${hours} h` : `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return isBR ? `há ${days} d` : `${days}d ago`;
  try {
    return new Date(ts).toLocaleDateString(isBR ? 'pt-BR' : 'en-US', {
      day: '2-digit',
      month: 'short',
    });
  } catch {
    return `${days}d`;
  }
}

export const StyledLinkCard: React.FC<{
  link: StyledLinkAttachment;
  isBR: boolean;
  onOpen?: (link: StyledLinkAttachment) => void;
}> = ({ link, isBR, onOpen }) => {
  const color = getStyledLinkColor(link.colorId);
  const effect = getRareLinkEffect(link.rareEffectId);

  const dynamicBackground =
    link.rareEffectId === 'holo'
      ? 'linear-gradient(125deg, #FFE1EF 0%, #FFEFC8 36%, #DCF7EE 68%, #E5DCFF 100%)'
      : link.rareEffectId === 'prism'
      ? 'linear-gradient(135deg, #EAF6FF 0%, #FFE5F2 52%, #FFF3CE 100%)'
      : color.surfaceBg;

  return (
    <button
      type="button"
      onClick={() => onOpen?.(link)}
      style={{
        backgroundImage: dynamicBackground,
        borderColor: color.borderColor,
        color: color.inkColor,
      }}
      className={`group relative w-full overflow-hidden rounded-2xl border-2 p-3 text-left transition-transform active:scale-[0.99] cursor-pointer shadow-[2.5px_2.5px_0px_#000000] ${effect.className}`}
    >
      {/* Decorative vector petals (No AI stars) */}
      {link.rareEffectId === 'petals' && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            className="tucky-link-rare-petal-float absolute right-3 top-2 opacity-75"
            fill="none"
          >
            <path
              d="M12 4C15.5 6.5 17 10.5 14 14C11 17.5 6.5 15.5 7 11.5C7.4 8 9.8 5.5 12 4Z"
              fill={color.swatchColor}
              fillOpacity="0.34"
              stroke={color.inkColor}
              strokeOpacity="0.35"
              strokeWidth="1.2"
            />
          </svg>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            className="tucky-link-rare-petal-float absolute right-11 bottom-2 opacity-60"
            style={{ animationDelay: '-1.4s' }}
            fill="none"
          >
            <path
              d="M12 4C15.5 6.5 17 10.5 14 14C11 17.5 6.5 15.5 7 11.5C7.4 8 9.8 5.5 12 4Z"
              fill={color.swatchColor}
              fillOpacity="0.32"
            />
          </svg>
        </div>
      )}

      {/* Subtle gold corner ribbon for foil */}
      {link.rareEffectId === 'foil' && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-5 top-2.5 rotate-45 bg-gradient-to-r from-pink-300 via-pink-100 to-pink-400 px-6 py-0.5 text-[8px] font-black uppercase tracking-wider text-pink-950 border-y border-black/25"
        >
          FOIL
        </span>
      )}

      {link.isVideo ? (
        <div className="relative z-10 space-y-2.5">
          <div
            className="relative aspect-video w-full overflow-hidden rounded-xl border-1.5 border-black/80 bg-[#240B15]"
          >
            {link.imageUrl ? (
              <img
                src={link.imageUrl}
                alt={link.title}
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            ) : link.favicon ? (
              <div className="absolute inset-0 flex items-center justify-center">
                <img
                  src={link.favicon}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="h-10 w-10 object-contain"
                />
              </div>
            ) : null}
            <div className="pointer-events-none absolute inset-0 bg-black/25" />
            <span
              className="pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 flex h-14 w-14 items-center justify-center rounded-full border-2.5 border-[#4A1D2F] bg-[#F26398] text-white shadow-[3px_3px_0px_#4A1D2F] transition-transform group-hover:scale-105 group-active:scale-95"
              aria-hidden="true"
            >
              <Play size={22} className="ml-0.5 fill-white" />
            </span>
          </div>

          <div className="min-w-0">
            {link.caption && (
              <p
                className="text-xs font-extrabold leading-snug line-clamp-2 mb-1"
                style={{ color: color.inkColor }}
              >
                “{link.caption}”
              </p>
            )}
            <div
              className="truncate text-xs font-black leading-tight"
              style={{ color: color.inkColor }}
            >
              {link.title || link.domain || link.url}
            </div>
            <div
              className="mt-1 flex items-center gap-1.5 text-[10.5px] font-bold truncate"
              style={{ color: color.subInkColor }}
            >
              <span className="truncate">{link.domain}</span>
              {link.rareEffectId !== 'none' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{isBR ? effect.labelPt : effect.labelEn}</span>
                </>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="relative z-10 flex items-center gap-3">
          {/* Link Preview Thumbnail or Favicon */}
          <div
            className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border-1.5 border-black/80 flex items-center justify-center"
            style={{ backgroundColor: color.badgeBg }}
          >
            {link.imageUrl ? (
              <img
                src={link.imageUrl}
                alt={link.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : link.favicon ? (
              <img
                src={link.favicon}
                alt=""
                referrerPolicy="no-referrer"
                className="h-6 w-6 object-contain"
              />
            ) : (
              <ExternalLink size={18} style={{ color: color.inkColor }} />
            )}
          </div>

          <div className="min-w-0 flex-1">
            {link.caption && (
              <p
                className="text-xs font-extrabold leading-snug line-clamp-2 mb-1"
                style={{ color: color.inkColor }}
              >
                “{link.caption}”
              </p>
            )}
            <div
              className="truncate text-xs font-black leading-tight"
              style={{ color: color.inkColor }}
            >
              {link.title || link.domain || link.url}
            </div>
            <div
              className="mt-1 flex items-center gap-1.5 text-[10.5px] font-bold truncate"
              style={{ color: color.subInkColor }}
            >
              <span className="truncate">{link.domain}</span>
              {link.rareEffectId !== 'none' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{isBR ? effect.labelPt : effect.labelEn}</span>
                </>
              )}
            </div>
          </div>

          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-1.5 border-black/80 transition-transform group-hover:scale-105"
            style={{ backgroundColor: color.badgeBg, color: color.inkColor }}
            aria-hidden="true"
          >
            <ExternalLink size={13} />
          </span>
        </div>
      )}
    </button>
  );
};

export const YouTubePreviewCard: React.FC<{
  video: YouTubeVideoInfo;
  title?: string;
  caption?: string;
  isBR: boolean;
  compact?: boolean;
}> = ({ video, title, caption, isBR, compact = false }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [imgSrc, setImgSrc] = useState(video.thumbnailUrl);

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="overflow-hidden rounded-2xl border-2 border-[#4A1D2F] bg-[#FFF0F6] shadow-[2.5px_2.5px_0px_#4A1D2F]"
    >
      <div className="relative aspect-video w-full bg-[#240B15]">
        {isPlaying ? (
          <iframe
            src={video.embedUrl}
            title={title || 'YouTube'}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            className="h-full w-full border-0"
          />
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsPlaying(true);
            }}
            className="group relative block h-full w-full overflow-hidden cursor-pointer"
            aria-label={isBR ? 'Reproduzir vídeo do YouTube' : 'Play YouTube video'}
          >
            <img
              src={imgSrc}
              onError={() => {
                if (imgSrc !== video.fallbackThumbnailUrl) {
                  setImgSrc(video.fallbackThumbnailUrl);
                }
              }}
              alt={title || 'YouTube'}
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#240B15]/60 via-transparent to-[#240B15]/20" />
            <span className="pointer-events-none absolute left-2.5 top-2.5 z-10 inline-flex items-center gap-1 rounded-full border border-[#4A1D2F] bg-[#FFF8FB]/95 px-2.5 py-0.5 text-[10px] font-black text-[#4A1D2F]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#F26398]" />
              {video.isShorts ? 'YouTube Shorts' : 'YouTube'}
            </span>
            <span className="pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 flex h-14 w-14 items-center justify-center rounded-full border-2.5 border-[#4A1D2F] bg-[#F26398] text-white shadow-[3px_3px_0px_#4A1D2F] transition-transform group-hover:scale-105 group-active:scale-95">
              <Play size={22} className="ml-0.5 fill-white" />
            </span>
          </button>
        )}
      </div>

      {!compact && (
        <div className="flex items-center justify-between gap-2.5 border-t-2 border-[#4A1D2F] bg-[#FFF8FB] px-3 py-2.5">
          <div className="min-w-0 flex-1">
            {caption && (
              <p className="mb-0.5 truncate text-[11px] font-extrabold text-[#7C475C]">
                “{caption}”
              </p>
            )}
            <div className="truncate text-xs font-black text-[#4A1D2F]">
              {title || (isBR ? 'Vídeo no YouTube' : 'YouTube video')}
            </div>
            <div className="text-[10.5px] font-bold text-[#7C475C]">
              youtube.com · {isPlaying ? (isBR ? 'Reproduzindo' : 'Playing') : (isBR ? 'Toque para assistir' : 'Tap to watch')}
            </div>
          </div>
          <a
            href={video.originalUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-1.5 border-[#4A1D2F] bg-[#FFE4EF] text-[#4A1D2F] hover:bg-[#FADCE8]"
            aria-label={isBR ? 'Abrir no YouTube' : 'Open on YouTube'}
          >
            <ExternalLink size={14} />
          </a>
        </div>
      )}
    </div>
  );
};
