import React from 'react';
import { NoteItem } from '../../types';
import { getNoteFont } from './notesThemes';
import { resolveNoteBannerUrl } from './notesBanners';
import { useNotesCatalog } from './notesCatalogStore';
import { findStickerById } from './notesStickers';

interface PhysicalBookCoverContentProps {
  note: NoteItem;
  isBR: boolean;
  shortMeta?: string;
  sizeVariant?: 'shelf' | 'hero';
}

/**
 * Renders a full-bleed physical hardcover book cover:
 * - Note banner fills 100% of the cover surface edge-to-edge (or theme surface when no banner)
 * - Smooth bottom contrast scrim with unboxed title, sticker, and clean metadata
 * - Contoured 3D left spine with raised binding bands & hinge crease
 * - Zero inner border frame or title box/bubble
 */
export const PhysicalBookCoverContent: React.FC<PhysicalBookCoverContentProps> = ({
  note,
  isBR,
  shortMeta,
  sizeVariant = 'shelf',
}) => {
  const { getTheme, banners } = useNotesCatalog();
  const theme = getTheme(note.themeId);
  const titleFont = getNoteFont(note.fontConfig?.titleFont || theme.defaultTitleFont);
  const bannerUrl = resolveNoteBannerUrl(note.banner, banners);
  const coverSticker = findStickerById(note.coverIcon || note.stickers?.[0]?.stickerId);
  const accentColor = note.colorConfig?.accentColor || theme.accent;
  const primaryInk = note.colorConfig?.textColor || theme.textPrimary;
  const metaText = [shortMeta ?? note.noteDate, note.mood].filter(Boolean).join(' · ') || theme.name;
  const isHero = sizeVariant === 'hero';

  const resolvedTitleColor = bannerUrl ? '#FFFFFF' : primaryInk;
  const resolvedMetaColor = bannerUrl ? 'rgba(255,255,255,0.84)' : theme.textSecondary;

  return (
    <div
      className="tucky-note-themed relative flex h-full w-full flex-col overflow-hidden rounded-r-[10px] rounded-l-[3px]"
      style={{
        backgroundColor: theme.cardSurface,
        color: resolvedTitleColor,
        ['--note-text-primary' as any]: resolvedTitleColor,
      }}
    >
      {/* Full-Bleed Cover Artwork (100% of book cover when banner exists) */}
      {bannerUrl ? (
        <>
          <img
            src={bannerUrl}
            alt={note.title || 'Book cover'}
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
          {/* Smooth Bottom Gradient Scrim keeping top artwork vibrant & bottom typography legible */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(to top, rgba(10, 9, 13, 0.90) 0%, rgba(10, 9, 13, 0.62) 38%, rgba(10, 9, 13, 0.16) 66%, transparent 100%)',
            }}
            aria-hidden="true"
          />
        </>
      ) : (
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-2.5"
          style={{ backgroundColor: accentColor }}
          aria-hidden="true"
        />
      )}

      {/* Subtle Linen / Hardcover Lighting Sheen */}
      <div className="tucky-book-cloth-texture pointer-events-none absolute inset-0 z-10" aria-hidden="true" />

      {/* 3D Cylindrical Left Spine + Embossed Binding Bands */}
      <div
        className={`pointer-events-none absolute inset-y-0 left-0 z-20 ${isHero ? 'w-[18px]' : 'w-[13px]'}`}
        style={{
          background:
            'linear-gradient(90deg, rgba(0,0,0,0.50) 0%, rgba(255,255,255,0.22) 26%, rgba(0,0,0,0.18) 56%, rgba(255,255,255,0.12) 78%, rgba(0,0,0,0.34) 100%)',
        }}
        aria-hidden="true"
      >
        <span className="tucky-book-spine-band top-[14%]" />
        <span className="tucky-book-spine-band top-[50%]" />
        <span className="tucky-book-spine-band bottom-[14%]" />
      </div>

      {/* Tactile Cover Hinge Crease */}
      <div
        className={`pointer-events-none absolute inset-y-0 z-20 w-[2px] ${isHero ? 'left-[18px]' : 'left-[13px]'}`}
        style={{
          background: 'linear-gradient(90deg, rgba(0,0,0,0.30), rgba(255,255,255,0.18))',
        }}
        aria-hidden="true"
      />

      {/* Clean Unboxed Sticker, Title & Metadata sitting directly on the cover */}
      <div
        className={`relative z-10 flex flex-1 flex-col justify-end ${
          isHero ? 'p-5 pl-8 pb-4' : 'p-2.5 pl-[20px] pb-2'
        }`}
      >
        {coverSticker && (
          <div
            className={`${isHero ? 'mb-2.5' : 'mb-1.5'} inline-block self-start drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]`}
          >
            {coverSticker.renderSvg(isHero ? 36 : 24)}
          </div>
        )}

        <h3
          className={`font-bold leading-tight break-words ${
            isHero ? 'line-clamp-3 text-2xl sm:text-[26px]' : 'line-clamp-2 text-[13px] sm:text-sm'
          }`}
          style={{
            fontFamily: titleFont.cssFamily,
            color: resolvedTitleColor,
            textShadow: bannerUrl ? '0 2px 10px rgba(0,0,0,0.72)' : undefined,
          }}
        >
          {note.title || (isBR ? 'Sem título' : 'Untitled')}
        </h3>

        <div
          className={`mt-1 truncate font-medium ${
            isHero ? 'text-[11px]' : 'text-[8.5px] sm:text-[9px]'
          }`}
          style={{
            color: resolvedMetaColor,
            textShadow: bannerUrl ? '0 1px 6px rgba(0,0,0,0.65)' : undefined,
          }}
        >
          {metaText}
        </div>
      </div>
    </div>
  );
};
