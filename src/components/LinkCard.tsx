import React, { useRef } from 'react';
import { LinkItem } from '../types';
import { Pin, MoreVertical, Check, Play, Loader2, Globe, Image as ImageIcon } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { triggerHaptic } from '../utils/haptics';
import { getIntentionOption, getWhenLabel, isImageOnlyUrl, isVideoLink } from '../utils/shareUtils';
import { Paper2DIcon, isPaper2DIconId } from './Paper2DIcons';

interface LinkCardProps {
  link: LinkItem;
  viewMode?: 'grid' | 'list';
  isSelectMode?: boolean;
  isSelected?: boolean;
  isNew?: boolean;
  onSelect?: () => void;
  onOpenActions: (link: LinkItem) => void;
  onOpenUrl: (url: string) => void;
  onOpenDetail?: (link: LinkItem) => void;
}

export const LinkCard: React.FC<LinkCardProps> = ({
  link,
  viewMode = 'grid',
  isSelectMode = false,
  isSelected = false,
  isNew,
  onSelect,
  onOpenActions,
  onOpenUrl,
  onOpenDetail,
}) => {
  const showNew = isNew !== undefined ? isNew : link.isNew;
  const { country } = useI18n();
  const isBR = country === 'BR';
  const touchStartRef = useRef<{ x: number; y: number; time: number }>({ x: 0, y: 0, time: 0 });
  const isDraggingRef = useRef(false);
  const holdTimerRef = useRef<NodeJS.Timeout | null>(null);
  const didLongPressRef = useRef(false);

  const clearHoldTimer = () => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  const handleTouchStart = (e: React.TouchEvent | React.MouseEvent | React.PointerEvent) => {
    isDraggingRef.current = false;
    didLongPressRef.current = false;
    clearHoldTimer();

    const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;
    touchStartRef.current = { x: clientX, y: clientY, time: Date.now() };

    // Don't start long-press in selection mode or saving state
    if (isSelectMode || link.isSaving) return;

    // Start 480ms hold timer to open the editor if user holds fixamente without scrolling
    holdTimerRef.current = setTimeout(() => {
      if (!isDraggingRef.current) {
        didLongPressRef.current = true;
        triggerHaptic(true, [45, 30, 45]);
        onOpenActions(link);
      }
    }, 480);
  };

  const handleTouchMove = (e: React.TouchEvent | React.MouseEvent | React.PointerEvent) => {
    const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;
    const deltaX = Math.abs(clientX - touchStartRef.current.x);
    const deltaY = Math.abs(clientY - touchStartRef.current.y);

    // If movement exceeds 8px, it is a scroll/swipe -> cancel hold timer immediately
    if (deltaX > 8 || deltaY > 8) {
      isDraggingRef.current = true;
      clearHoldTimer();
    }
  };

  const handleTouchCancel = () => {
    clearHoldTimer();
  };

  const handlePointerUp = (e: React.PointerEvent | React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    clearHoldTimer();

    // If user held fixamente and triggered editor, suppress regular tap action
    if (didLongPressRef.current) {
      didLongPressRef.current = false;
      return;
    }

    if (isDraggingRef.current) return;

    const duration = Date.now() - touchStartRef.current.time;
    // Suppress if held too long without triggering
    if (touchStartRef.current.time > 0 && duration > 450) return;

    if (isSelectMode) {
      onSelect?.();
      return;
    }
    if (link.isSaving) return;

    if (onOpenDetail) {
      onOpenDetail(link);
    } else {
      onOpenUrl(link.url);
    }
  };

  const handleMoreClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    clearHoldTimer();
    onOpenActions(link);
  };

  const isVideo = isVideoLink(link);

  const isImageOnly = Boolean(link.isImageItem) || isImageOnlyUrl(link.url);
  const intentionOpt = getIntentionOption(link.intention);
  const whenText = getWhenLabel(link.when, link.scheduledDate);
  const showIntentionLine =
    (link.intention && link.intention !== 'guardar') ||
    (link.when && link.when !== 'sem_pressa') ||
    (link.status && link.status !== 'pendente');

  // Domain icon helper matching screenshot
  const renderDomainIcon = () => {
    if (isImageOnly) {
      return <ImageIcon size={12} className="text-neutral-600 shrink-0" strokeWidth={2.3} />;
    }
    const lower = (link.url + ' ' + link.domain).toLowerCase();
    if (lower.includes('threads.net')) {
      return (
        <span className="tucky-threads-badge flex h-3.5 w-3.5 items-center justify-center rounded-full bg-black text-white text-[8px] font-black shrink-0">
          @
        </span>
      );
    }
    if (lower.includes('twitter.com') || lower.includes('x.com')) {
      return (
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" className="tucky-x-icon text-black shrink-0">
          <path d="M4 4l11.733 16h4.267l-11.733 -16z" />
          <path d="M4 20l6.768 -6.768m2.46 -2.46l6.772 -6.772" />
        </svg>
      );
    }
    if (lower.includes('instagram.com') || lower.includes('instagr.am')) {
      return (
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#E1306C" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
          <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
          <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
        </svg>
      );
    }
    if (lower.includes('youtube.com') || lower.includes('youtu.be')) {
      return (
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#FF0000" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
          <path d="M22.54 6.42a2.78 2.78 0 0 0-1.95-1.96C18.88 4 12 4 12 4s-6.88 0-8.59.46a2.78 2.78 0 0 0-1.95 1.96A29 29 0 0 0 1 12a29 29 0 0 0 .46 5.58 2.78 2.78 0 0 0 1.95 1.96C5.12 20 12 20 12 20s6.88 0 8.59-.46a2.78 2.78 0 0 0 1.95-1.96A29 29 0 0 0 23 12a29 29 0 0 0-.46-5.58z"></path>
          <polygon points="9.75 15.02 15.5 12 9.75 8.98 9.75 15.02" fill="currentColor"></polygon>
        </svg>
      );
    }
    if (link.favicon) {
      return (
        <img
          src={link.favicon}
          alt=""
          className="w-3.5 h-3.5 rounded-xs shrink-0 object-contain"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
      );
    }
    return <Globe size={12} className="text-neutral-500 shrink-0" strokeWidth={2.3} />;
  };

  // Domain label helper matching screenshot
  const formatDomain = () => {
    if (isImageOnly) return 'Print / Foto';
    const lower = (link.url + ' ' + link.domain).toLowerCase();
    if (lower.includes('threads.net')) return 'Threads';
    if (lower.includes('twitter.com') || lower.includes('x.com')) return 'X (Twitter)';
    if (lower.includes('instagram.com')) return 'Instagram';
    if (lower.includes('youtube.com') || lower.includes('youtu.be')) return 'YouTube';
    if (lower.includes('tiktok.com')) return 'TikTok';
    if (lower.includes('github.com')) return 'GitHub';
    if (link.domain) return link.domain.replace(/^www\./, '');
    return 'Web';
  };

  // Saving state matching Screenshot 1
  if (link.isSaving) {
    return (
      <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border-2.5 border-black bg-white shadow-[3px_3px_0px_#000000] select-none">
        {/* Top half: Dark slate container with waiting mascot & SAVING badge */}
        <div className="tucky-saving-stage relative aspect-video w-full flex flex-col items-center justify-center border-b-2.5 border-black bg-[#4B5563] p-4 text-white">
          {/* Waiting face expression */}
          <div className="flex flex-col items-center mb-2.5">
            <div className="flex items-center gap-3">
              <span className="h-2 w-2 rounded-full bg-white/90" />
              <span className="h-2 w-2 rounded-full bg-white/90" />
            </div>
            <div className="mt-1 h-2 w-4 border-b-2 border-white/90 rounded-full" />
          </div>

          {/* Yellow SAVING... pill */}
          <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-black bg-[#F26398] px-3.5 py-1 text-[11px] font-black tracking-wider text-white shadow-[1.5px_1.5px_0px_#000000] animate-pulse">
            <Loader2 size={13} className="animate-spin text-black stroke-[3]" />
            <span>SAVING...</span>
          </div>
        </div>

        {/* Bottom half: URL and domain */}
        <div className="p-3">
          <p className="text-xs font-black text-neutral-900 line-clamp-2 break-all mb-2">
            {link.url}
          </p>
          <div className="flex items-center gap-1.5">
            {link.favicon ? (
              <img
                src={link.favicon}
                alt=""
                className="h-3 w-3 rounded-xs"
                onError={(e) => (e.currentTarget.style.display = 'none')}
              />
            ) : (
              <span className="h-2.5 w-2.5 rounded-full bg-black/40" />
            )}
            <span className="text-[10px] font-black text-neutral-600 truncate">
              {link.domain.replace(/\.[^.]+$/, '')}
            </span>
          </div>
        </div>
      </div>
    );
  }

  // Grid Card View
  if (viewMode === 'grid') {
    return (
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handlePointerUp}
        onTouchCancel={handleTouchCancel}
        onMouseDown={handleTouchStart}
        onMouseMove={handleTouchMove}
        onMouseUp={handlePointerUp}
        onMouseLeave={handleTouchCancel}
        onContextMenu={(e) => e.preventDefault()}
        className={`group relative flex flex-col justify-between overflow-visible rounded-2xl border-2.5 border-black bg-white shadow-[2.5px_2.5px_0px_#000000] transition-all hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[4px_4px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_#000000] cursor-pointer select-none ${
          isSelected ? 'ring-2.5 ring-[#F26398] bg-pink-50/50' : ''
        }`}
      >
        {/* Selection Checkbox Overlay in Bulk Mode */}
        {isSelectMode && (
          <div className="absolute top-2.5 left-2.5 z-20">
            <div
              className={`flex h-5 w-5 items-center justify-center rounded-full border-2 border-black shadow-xs transition-colors ${
                isSelected ? 'bg-[#F26398]' : 'bg-white'
              }`}
            >
              {isSelected && <Check size={12} strokeWidth={3.2} className="text-black" />}
            </div>
          </div>
        )}

        {/* NEW / NOVO Sticker Badge on the outer curved top-left corner */}
        {!isSelectMode && showNew && (
          <span className="absolute -top-2.5 -left-2 z-20 rounded-md border-1.5 border-black bg-[#F26398] px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-white shadow-[2px_2px_0px_#000000] -rotate-6 pointer-events-none select-none">
            {isBR ? 'NOVO' : 'NEW'}
          </span>
        )}

        {/* Pinned Badge on top-right */}
        {link.isPinned && (
          <div className="absolute top-2.5 right-2.5 z-10 flex h-6 w-6 items-center justify-center rounded-lg border-2 border-black bg-[#F26398] text-white shadow-[1.5px_1.5px_0px_#000000]">
            <Pin size={12} className="fill-black text-black" />
          </div>
        )}

        {/* 2D Paper Sticker Decoration on top-right corner */}
        {link.paperSticker && isPaper2DIconId(link.paperSticker) && (
          <div
            className={`absolute z-20 pointer-events-none select-none ${
              link.isPinned ? 'top-9 right-1.5' : '-top-2 -right-2'
            }`}
          >
            <Paper2DIcon id={link.paperSticker} size={28} />
          </div>
        )}

        {/* Thumbnail Image - Compact aspect 4:3 with smooth neo-brutalist styling & rounded top corners */}
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-t-[13.5px] border-b-2.5 border-black bg-neutral-900">
          {link.imageUrl ? (
            <img
              src={link.imageUrl}
              alt=""
              referrerPolicy="no-referrer"
              draggable={false}
              onContextMenu={(e) => e.preventDefault()}
              style={{ WebkitTouchCallout: 'none' }}
              className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300 select-none [-webkit-touch-callout:none]"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          ) : (
            <div className="tucky-fallback-thumb flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#FFF9E6] to-[#FDE8AA] p-3 text-center select-none">
              {link.favicon ? (
                <div className="tucky-fallback-iconbox flex h-10 w-10 items-center justify-center rounded-xl border-2 border-black bg-white shadow-[2px_2px_0px_#000000] mb-1.5">
                  <img
                    src={link.favicon}
                    alt=""
                    className="h-5 w-5 object-contain"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                </div>
              ) : (
                <div className="tucky-fallback-iconbox flex h-10 w-10 items-center justify-center rounded-xl border-2 border-black bg-white shadow-[2px_2px_0px_#000000] mb-1.5 text-base font-black text-black">
                  {link.domain ? link.domain.charAt(0).toUpperCase() : '🔗'}
                </div>
              )}
              <span className="text-[11px] font-black text-neutral-800 tracking-tight truncate max-w-[120px]">
                {formatDomain()}
              </span>
            </div>
          )}

          {/* Video Play Button Overlay */}
          {isVideo && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#4A1D2F] bg-[#F26398]/95 text-white shadow-[2.5px_2.5px_0px_#4A1D2F]">
                <Play size={18} className="fill-white text-white ml-0.5" />
              </div>
            </div>
          )}
        </div>

        {/* Content Body - Compact, modern and balanced */}
        <div className="p-3 flex flex-col justify-between min-h-[64px] bg-white rounded-b-[13.5px]">
          <h4 className="text-xs font-black leading-snug tracking-tight text-neutral-900 group-hover:text-black line-clamp-1">
            {link.title || link.url}
          </h4>

          {/* Clean Intention + When Line */}
          {showIntentionLine && (
            <div className="mt-1 flex items-center gap-1 text-[10px] font-bold text-neutral-700 truncate">
              {link.status === 'fiz' && <Check size={10} strokeWidth={3} className="text-emerald-700 shrink-0" />}
              <span className="truncate">
                {link.status === 'fiz'
                  ? `Fiz · ${intentionOpt.shortLabel}`
                  : `${intentionOpt.label} · ${whenText}`}
              </span>
            </div>
          )}

          {/* Domain & Favicon Row */}
          <div className="mt-1.5 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-600 truncate">
              {renderDomainIcon()}
              <span className="truncate">{formatDomain()}</span>
            </div>

            {!isSelectMode && (
              <button
                type="button"
                onTouchStart={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
                onClick={handleMoreClick}
                className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 text-neutral-400 hover:text-black cursor-pointer"
                aria-label="Link actions"
              >
                <MoreVertical size={13} />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // List Item View
  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handlePointerUp}
      onTouchCancel={handleTouchCancel}
      onMouseDown={handleTouchStart}
      onMouseMove={handleTouchMove}
      onMouseUp={handlePointerUp}
      onMouseLeave={handleTouchCancel}
      onContextMenu={(e) => e.preventDefault()}
      className={`group relative flex items-center justify-between gap-3 rounded-2xl border-2.5 border-black bg-white p-3 shadow-[2.5px_2.5px_0px_#000000] hover:translate-x-[-1px] hover:shadow-[3.5px_3.5px_0px_#000000] active:translate-x-[1px] active:shadow-[1px_1px_0px_#000000] cursor-pointer select-none transition-all ${
        isSelected ? 'ring-2.5 ring-[#F26398] bg-pink-50/50' : ''
      }`}
    >
      {/* Selection Checkbox */}
      {isSelectMode && (
        <div className="shrink-0">
          <div
            className={`flex h-5.5 w-5.5 items-center justify-center rounded-full border-2 border-black transition-colors ${
              isSelected ? 'bg-[#F26398]' : 'bg-white'
            }`}
          >
            {isSelected && <Check size={13} strokeWidth={3.2} className="text-black" />}
          </div>
        </div>
      )}

      {/* Thumbnail */}
      <div className="relative shrink-0">
        {link.imageUrl ? (
          <img
            src={link.imageUrl}
            alt=""
            referrerPolicy="no-referrer"
            draggable={false}
            onContextMenu={(e) => e.preventDefault()}
            style={{ WebkitTouchCallout: 'none' }}
            className="h-14 w-14 rounded-xl border-2 border-black object-cover select-none [-webkit-touch-callout:none]"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        ) : (
          <div className="tucky-fallback-thumb h-14 w-14 rounded-xl border-2 border-black bg-[#FADCE8] flex items-center justify-center text-lg">
            🔗
          </div>
        )}

        {/* Small play icon */}
        {isVideo && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="h-6 w-6 rounded-full bg-white/90 border border-black flex items-center justify-center">
              <Play size={10} className="fill-black text-black ml-0.5" />
            </div>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 mb-0.5">
          {showNew && (
            <span className="rounded-md border border-black bg-[#F26398] px-1 text-[8px] font-black uppercase text-white">
              NEW
            </span>
          )}
          {link.isPinned && <Pin size={10} className="fill-[#F26398] text-black" />}
          <span className="text-[10px] font-bold text-neutral-500 truncate">
            {formatDomain()} · {intentionOpt.label} · {whenText}
          </span>
        </div>
        <h4 className="text-xs font-black text-neutral-900 truncate mb-1">{link.title}</h4>
        {link.intentionNote && (
          <p className="text-[11px] font-medium text-neutral-600 truncate mb-1">
            “{link.intentionNote}”
          </p>
        )}
        <div className="flex flex-wrap items-center gap-1.5">
          {link.status === 'fiz' && (
            <span className="inline-flex items-center gap-0.5 text-[10px] font-black text-emerald-700">
              <Check size={10} strokeWidth={3} /> Fiz
            </span>
          )}
          {link.tags.slice(0, 3).map((t, idx) => (
            <span
              key={`${t}-${idx}`}
              className="rounded-md border border-black/20 bg-pink-50 px-1.5 py-0.2 text-[8px] font-bold text-neutral-700"
            >
              #{t}
            </span>
          ))}
        </div>
      </div>

      {/* 2D Paper Sticker Decoration */}
      {link.paperSticker && isPaper2DIconId(link.paperSticker) && (
        <div className="shrink-0 pointer-events-none select-none">
          <Paper2DIcon id={link.paperSticker} size={24} />
        </div>
      )}

      {/* Actions */}
      {!isSelectMode && (
        <button
          type="button"
          onClick={handleMoreClick}
          className="shrink-0 rounded-lg p-1.5 text-neutral-400 hover:text-black hover:bg-neutral-100 cursor-pointer"
        >
          <MoreVertical size={16} strokeWidth={2.5} />
        </button>
      )}
    </div>
  );
};
