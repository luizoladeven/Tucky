import React from 'react';
import { Calendar, Check, ExternalLink, Link2, Smile } from 'lucide-react';
import { NoteItem } from '../../types';
import { getNoteFont } from './notesThemes';
import { resolveNoteBannerUrl } from './notesBanners';
import { useNotesCatalog } from './notesCatalogStore';
import { findStickerById } from './notesStickers';
import { isSafeImageSrc, renderFormattedTextNodes } from './notesSanitize';

interface NotePagePreviewProps {
  note: NoteItem;
  isBR: boolean;
  frameless?: boolean;
  onToggleChecklist?: (blockId: string) => void;
  disableInteractiveLinks?: boolean;
  showFooterControls?: React.ReactNode;
}

export const NotePagePreview: React.FC<NotePagePreviewProps> = ({
  note,
  isBR,
  frameless = false,
  onToggleChecklist,
  disableInteractiveLinks = false,
  showFooterControls,
}) => {
  const { getTheme, banners } = useNotesCatalog();
  const theme = getTheme(note.themeId);
  const titleFont = getNoteFont(note.fontConfig?.titleFont || theme.defaultTitleFont);
  const bodyFont = getNoteFont(note.fontConfig?.bodyFont || theme.defaultBodyFont);
  const accentColor = note.colorConfig?.accentColor || theme.accent;
  const primaryText = note.colorConfig?.textColor || theme.textPrimary;
  const bannerUrl = resolveNoteBannerUrl(note.banner, banners);

  const sizeScaleClass =
    note.fontConfig?.sizeScale === 'sm'
      ? 'text-[15px]'
      : note.fontConfig?.sizeScale === 'lg'
      ? 'text-[19px]'
      : 'text-[17px]';

  const weightStyle =
    note.fontConfig?.weight === 'bold'
      ? 700
      : note.fontConfig?.weight === 'semibold'
      ? 600
      : note.fontConfig?.weight === 'medium'
      ? 500
      : 400;

  const lineHeightClass =
    note.fontConfig?.lineHeight === 'snug'
      ? 'leading-snug'
      : note.fontConfig?.lineHeight === 'normal'
      ? 'leading-normal'
      : 'leading-relaxed';

  const globalAlign = note.fontConfig?.align || 'left';

  const cornerSticker = (note.stickers || []).find((s) => s.placement === 'banner-corner');
  const titleRightSticker = (note.stickers || []).find((s) => s.placement === 'title-right');

  let numberedCounter = 0;

  return (
    <div
      className={`tucky-note-themed w-full overflow-hidden ${
        frameless ? '' : 'rounded-[26px] border shadow-xl'
      }`}
      style={{
        backgroundColor: theme.cardSurface,
        borderColor: frameless ? 'transparent' : theme.border,
        color: primaryText,
        ['--note-text-primary' as any]: primaryText,
        ['--note-text-secondary' as any]: theme.textSecondary,
        ['--note-text-muted' as any]: theme.textMuted,
        ['--note-accent' as any]: accentColor,
      }}
    >
      {/* BANNER AREA */}
      {bannerUrl && (
        <div className="relative h-40 sm:h-48 w-full">
          <img
            src={bannerUrl}
            alt={note.banner?.alt || 'Note banner'}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: `linear-gradient(to top, ${theme.cardSurface} 0%, transparent 45%)`,
            }}
          />

          {note.banner?.overlayTag && (
            <div className="pointer-events-none absolute right-4 top-3 text-right font-handwriting text-xl font-bold text-white/90 drop-shadow">
              {note.banner.overlayTag}
            </div>
          )}

          {cornerSticker && (() => {
            const def = findStickerById(cornerSticker.stickerId);
            if (!def) return null;
            return (
              <div
                className={`absolute -bottom-6 left-4 z-10 ${def.animationClass || ''}`}
                style={{ transform: `rotate(${cornerSticker.rotation || 0}deg)` }}
              >
                {def.renderSvg(cornerSticker.size || 68)}
              </div>
            );
          })()}
        </div>
      )}

      {/* NOTE CONTENT BODY */}
      <div className={`px-5 pb-5 ${cornerSticker && bannerUrl ? 'pt-8' : 'pt-5'} sm:px-7`}>
        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h1
              className="text-3xl sm:text-4xl font-bold leading-tight break-words"
              style={{
                fontFamily: titleFont.cssFamily,
                color: primaryText,
                textAlign: globalAlign,
              }}
            >
              {note.title || (isBR ? 'Nota sem título' : 'Untitled note')}
            </h1>

            {note.subtitle && (
              <p
                className="mt-1.5 text-sm sm:text-base leading-relaxed"
                style={{
                  fontFamily: bodyFont.cssFamily,
                  color: theme.textSecondary,
                  textAlign: globalAlign,
                }}
              >
                {note.subtitle}
              </p>
            )}
          </div>

          {titleRightSticker && (() => {
            const def = findStickerById(titleRightSticker.stickerId);
            if (!def) return null;
            return (
              <div
                className={`shrink-0 pt-1 ${def.animationClass || ''}`}
                style={{ transform: `rotate(${titleRightSticker.rotation || 0}deg)` }}
              >
                {def.renderSvg(titleRightSticker.size || 44)}
              </div>
            );
          })()}
        </div>

        <div className="my-4 h-px w-full" style={{ backgroundColor: theme.divider }} />

        <div
          className={`space-y-3 ${sizeScaleClass} ${lineHeightClass}`}
          style={{ fontFamily: bodyFont.cssFamily, fontWeight: weightStyle }}
        >
          {(note.contentBlocks || []).map((block) => {
            if (block.type === 'numbered_list') {
              numberedCounter += 1;
            } else {
              numberedCounter = 0;
            }
            const currentNum = numberedCounter;
            const blockAlign = block.align || globalAlign;
            const blockTextColor = block.textColor || primaryText;

            if (block.type === 'divider') {
              return (
                <div key={block.id} className="py-2 flex items-center justify-center">
                  {block.dividerStyle === 'dots' ? (
                    <span className="tracking-[0.6em] text-sm opacity-60">• • •</span>
                  ) : block.dividerStyle === 'stars' ? (
                    <span className="tracking-[0.5em] text-xs" style={{ color: accentColor }}>
                      ✦ ✦ ✦
                    </span>
                  ) : (
                    <div
                      className={`w-full ${block.dividerStyle === 'dashed' ? 'border-t border-dashed' : 'h-px'}`}
                      style={{
                        backgroundColor: block.dividerStyle === 'dashed' ? 'transparent' : theme.divider,
                        borderColor: theme.divider,
                      }}
                    />
                  )}
                </div>
              );
            }

            if (block.type === 'checklist') {
              return (
                <div key={block.id} className="flex items-start gap-3">
                  <button
                    type="button"
                    disabled={!onToggleChecklist}
                    onClick={() => onToggleChecklist?.(block.id)}
                    className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors ${
                      onToggleChecklist ? 'cursor-pointer' : 'cursor-default'
                    }`}
                    style={{
                      borderColor: block.checked ? accentColor : theme.textSecondary,
                      backgroundColor: block.checked ? accentColor : 'transparent',
                      color: theme.accentContrast,
                    }}
                    aria-label={block.text || 'Checklist'}
                  >
                    {block.checked ? <Check size={13} strokeWidth={3} /> : null}
                  </button>
                  <span
                    className={`flex-1 ${block.checked ? 'line-through opacity-65' : ''}`}
                    style={{ textAlign: blockAlign, color: blockTextColor }}
                  >
                    {renderFormattedTextNodes(block.text, block.runs, blockTextColor)}
                  </span>
                </div>
              );
            }

            if (block.type === 'bullet_list' || block.type === 'numbered_list') {
              return (
                <div key={block.id} className="flex items-start gap-2.5">
                  <span className="mt-0.5 shrink-0 font-bold" style={{ color: accentColor }}>
                    {block.type === 'bullet_list' ? '•' : `${currentNum}.`}
                  </span>
                  <span className="flex-1" style={{ textAlign: blockAlign, color: blockTextColor }}>
                    {renderFormattedTextNodes(block.text, block.runs, blockTextColor)}
                  </span>
                </div>
              );
            }

            if (block.type === 'heading') {
              return (
                <h3
                  key={block.id}
                  className="text-xl sm:text-2xl font-bold"
                  style={{ fontFamily: titleFont.cssFamily, textAlign: blockAlign, color: blockTextColor }}
                >
                  {renderFormattedTextNodes(block.text, block.runs, blockTextColor)}
                </h3>
              );
            }

            if (block.type === 'quote' || block.type === 'callout') {
              return (
                <div
                  key={block.id}
                  className="rounded-2xl border px-4 py-3"
                  style={{
                    borderColor: theme.border,
                    backgroundColor: theme.elevatedSurface,
                  }}
                >
                  <p className={block.type === 'quote' ? 'italic' : ''} style={{ textAlign: blockAlign, color: blockTextColor }}>
                    {renderFormattedTextNodes(block.text, block.runs, blockTextColor)}
                  </p>
                </div>
              );
            }

            if (block.type === 'paragraph' || block.type === 'caption') {
              return (
                <p
                  key={block.id}
                  className={block.type === 'caption' ? 'text-sm italic opacity-80' : ''}
                  style={{
                    textAlign: blockAlign,
                    color: block.type === 'caption' ? theme.textSecondary : blockTextColor,
                  }}
                >
                  {renderFormattedTextNodes(block.text, block.runs, blockTextColor)}
                </p>
              );
            }

            if (block.type === 'link' && block.linkUrl) {
              return (
                <a
                  key={block.id}
                  href={disableInteractiveLinks ? undefined : block.linkUrl}
                  target={disableInteractiveLinks ? undefined : '_blank'}
                  rel={disableInteractiveLinks ? undefined : 'noopener noreferrer'}
                  onClick={disableInteractiveLinks ? (e) => e.preventDefault() : undefined}
                  className="flex items-center gap-3 rounded-2xl border p-2.5 transition-transform hover:scale-[1.01]"
                  style={{
                    backgroundColor: theme.elevatedSurface,
                    borderColor: theme.border,
                  }}
                >
                  {block.linkImageUrl && isSafeImageSrc(block.linkImageUrl) ? (
                    <img
                      src={block.linkImageUrl}
                      alt={block.linkTitle || ''}
                      referrerPolicy="no-referrer"
                      className="h-14 w-16 shrink-0 rounded-xl object-cover"
                    />
                  ) : (
                    <div
                      className="flex h-14 w-16 shrink-0 items-center justify-center rounded-xl"
                      style={{ backgroundColor: theme.cardSurface, color: accentColor }}
                    >
                      <Link2 size={20} />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold" style={{ color: theme.textPrimary }}>
                      {block.linkTitle || block.linkUrl}
                    </p>
                    <p className="truncate text-xs" style={{ color: theme.textSecondary }}>
                      {block.linkDomain || block.linkUrl}
                    </p>
                  </div>
                  <ExternalLink size={16} className="shrink-0 mr-1" style={{ color: theme.textSecondary }} />
                </a>
              );
            }

            if (block.type === 'image' && isSafeImageSrc(block.imageUrl)) {
              return (
                <div key={block.id} className="overflow-hidden rounded-2xl border" style={{ borderColor: theme.border }}>
                  <img
                    src={block.imageUrl}
                    alt={block.imageCaption || 'Note photo'}
                    referrerPolicy="no-referrer"
                    className={`w-full object-cover ${
                      block.imageRatio === 'square'
                        ? 'aspect-square'
                        : block.imageRatio === 'tall'
                        ? 'max-h-96'
                        : 'max-h-64'
                    }`}
                  />
                  {block.imageCaption && (
                    <p className="px-3 py-2 text-xs italic" style={{ color: theme.textSecondary }}>
                      {block.imageCaption}
                    </p>
                  )}
                </div>
              );
            }

            if (block.type === 'sticker') {
              return (
                <div key={block.id} className="flex flex-wrap items-center gap-3 py-1">
                  {block.stickerKind === 'gif' && block.stickerUrl && isSafeImageSrc(block.stickerUrl) ? (
                    <img
                      src={block.stickerUrl}
                      alt={block.stickerCaption || 'GIF'}
                      referrerPolicy="no-referrer"
                      className="h-20 w-20 rounded-2xl object-cover"
                    />
                  ) : (
                    (() => {
                      const def = findStickerById(block.stickerId);
                      if (!def) return null;
                      return <div className={def.animationClass || ''}>{def.renderSvg(block.stickerSize || 74)}</div>;
                    })()
                  )}
                  {block.stickerCaption && (
                    <span
                      className="font-handwriting text-2xl font-bold underline decoration-1 underline-offset-4"
                      style={{ color: accentColor }}
                    >
                      {block.stickerCaption}
                    </span>
                  )}
                </div>
              );
            }

            return null;
          })}
        </div>

        {/* FOOTER DATE / MOOD BAR */}
        {(note.noteDate || note.mood || showFooterControls) && (
          <div
            className="relative mt-6 flex items-center justify-between gap-2 pt-3"
            style={{ borderTop: `1px solid ${theme.divider}` }}
          >
            <div className="flex items-center gap-2 text-xs font-medium" style={{ color: theme.textSecondary }}>
              {note.noteDate && (
                <span className="flex items-center gap-1.5">
                  <Calendar size={13} />
                  <span>{note.noteDate}</span>
                </span>
              )}
              {note.noteDate && note.mood && <span className="opacity-45">·</span>}
              {note.mood && (
                <span className="flex items-center gap-1.5">
                  <Smile size={13} />
                  <span>{note.mood}</span>
                </span>
              )}
            </div>
            {showFooterControls}
          </div>
        )}
      </div>
    </div>
  );
};
