import React, { useRef } from 'react';
import { LinkItem } from '../types';
import { Pin, MoreVertical, Check, Play, Loader2, Globe, Instagram, Youtube, Twitter } from 'lucide-react';
import { useI18n } from '../context/I18nContext';

interface LinkCardProps {
  link: LinkItem;
  viewMode?: 'grid' | 'list';
  isSelectMode?: boolean;
  isSelected?: boolean;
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
  onSelect,
  onOpenActions,
  onOpenUrl,
  onOpenDetail,
}) => {
  const { country } = useI18n();
  const isBR = country === 'BR';
  const holdTimerRef = useRef<NodeJS.Timeout | null>(null);

  const handleTouchStart = () => {
    if (isSelectMode) return;
    holdTimerRef.current = setTimeout(() => {
      onOpenActions(link);
    }, 550);
  };

  const handleTouchEnd = () => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  const handleClick = (e: React.MouseEvent) => {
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
    onOpenActions(link);
  };

  const isVideo =
    link.isVideo ||
    link.url.includes('/reel/') ||
    link.url.includes('tiktok.com') ||
    link.url.includes('youtube.com') ||
    link.url.includes('youtu.be');

  // Domain icon helper matching screenshot
  const renderDomainIcon = () => {
    const lower = (link.url + ' ' + link.domain).toLowerCase();
    if (lower.includes('threads.net')) {
      return (
        <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-black text-white text-[8px] font-black shrink-0">
          @
        </span>
      );
    }
    if (lower.includes('twitter.com') || lower.includes('x.com')) {
      return <Twitter size={12} className="text-black shrink-0" strokeWidth={2.3} />;
    }
    if (lower.includes('instagram.com') || lower.includes('instagr.am')) {
      return <Instagram size={12} className="text-[#E1306C] shrink-0" strokeWidth={2.3} />;
    }
    if (lower.includes('youtube.com') || lower.includes('youtu.be')) {
      return <Youtube size={12} className="text-[#FF0000] shrink-0" strokeWidth={2.3} />;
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
        <div className="relative aspect-video w-full flex flex-col items-center justify-center border-b-2.5 border-black bg-[#4B5563] p-4 text-white">
          {/* Waiting face expression */}
          <div className="flex flex-col items-center mb-2.5">
            <div className="flex items-center gap-3">
              <span className="h-2 w-2 rounded-full bg-white/90" />
              <span className="h-2 w-2 rounded-full bg-white/90" />
            </div>
            <div className="mt-1 h-2 w-4 border-b-2 border-white/90 rounded-full" />
          </div>

          {/* Yellow SAVING... pill */}
          <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-black bg-[#FDC835] px-3.5 py-1 text-[11px] font-black tracking-wider text-black shadow-[1.5px_1.5px_0px_#000000] animate-pulse">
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
        onClick={handleClick}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onMouseDown={handleTouchStart}
        onMouseUp={handleTouchEnd}
        className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border-2.5 border-black bg-white shadow-[2.5px_2.5px_0px_#000000] transition-all hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[4px_4px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_#000000] cursor-pointer select-none ${
          isSelected ? 'ring-2.5 ring-[#FDC835] bg-amber-50/50' : ''
        }`}
      >
        {/* Selection Checkbox Overlay in Bulk Mode */}
        {isSelectMode && (
          <div className="absolute top-2 left-2 z-20">
            <div
              className={`flex h-5 w-5 items-center justify-center rounded-full border-2 border-black shadow-xs transition-colors ${
                isSelected ? 'bg-[#FDC835]' : 'bg-white'
              }`}
            >
              {isSelected && <Check size={12} strokeWidth={3.2} className="text-black" />}
            </div>
          </div>
        )}

        {/* NEW / NOVO Sticker Badge tilted */}
        {!isSelectMode && link.isNew && (
          <div className="absolute -top-1.5 -left-1.5 z-20 rounded-md bg-[#FFC436] px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-black shadow-xs -rotate-[13deg] pointer-events-none select-none">
            {isBR ? 'NOVO' : 'NEW'}
          </div>
        )}

        {/* Pinned Badge on top-right (Exact match to Screenshot) */}
        {link.isPinned && (
          <div className="absolute top-2 right-2 z-10 flex h-6 w-6 items-center justify-center rounded-lg border-2 border-black bg-[#FDC835] text-black shadow-[1.5px_1.5px_0px_#000000]">
            <Pin size={12} className="fill-black text-black" />
          </div>
        )}

        {/* Thumbnail Image - Compact aspect 4:3 matching Screenshot */}
        <div className="relative aspect-[4/3] w-full overflow-hidden border-b-2.5 border-black bg-neutral-900">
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
            <div className="flex h-full w-full items-center justify-center bg-[#FAF6EE] text-2xl font-black">
              🔗
            </div>
          )}

          {/* Video Play Button Overlay */}
          {isVideo && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-black/40 backdrop-blur-xs text-white shadow-md border border-white/40">
                <Play size={16} className="fill-white text-white translate-x-[1px]" />
              </div>
            </div>
          )}
        </div>

        {/* Content Body - Compact and clean matching Screenshot */}
        <div className="p-2.5 flex flex-col justify-between min-h-[56px] bg-white">
          <h4 className="text-xs font-black leading-snug tracking-tight text-neutral-900 group-hover:text-black line-clamp-1">
            {link.title}
          </h4>

          {/* Domain & Favicon Row */}
          <div className="mt-1 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-600 truncate">
              {renderDomainIcon()}
              <span className="truncate">{formatDomain()}</span>
            </div>

            {!isSelectMode && (
              <button
                type="button"
                onClick={handleMoreClick}
                className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 text-neutral-400 hover:text-black"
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
      onClick={handleClick}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onMouseDown={handleTouchStart}
      onMouseUp={handleTouchEnd}
      className={`group relative flex items-center justify-between gap-3 rounded-2xl border-2.5 border-black bg-white p-3 shadow-[2.5px_2.5px_0px_#000000] hover:translate-x-[-1px] hover:shadow-[3.5px_3.5px_0px_#000000] active:translate-x-[1px] active:shadow-[1px_1px_0px_#000000] cursor-pointer select-none transition-all ${
        isSelected ? 'ring-2.5 ring-[#FDC835] bg-amber-50/50' : ''
      }`}
    >
      {/* Selection Checkbox */}
      {isSelectMode && (
        <div className="shrink-0">
          <div
            className={`flex h-5.5 w-5.5 items-center justify-center rounded-full border-2 border-black transition-colors ${
              isSelected ? 'bg-[#FDC835]' : 'bg-white'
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
          <div className="h-14 w-14 rounded-xl border-2 border-black bg-[#FAF6EE] flex items-center justify-center text-lg">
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
        <div className="flex items-center gap-1.5 mb-1">
          {link.isNew && (
            <span className="rounded-md border border-black bg-[#FDC835] px-1 text-[8px] font-black uppercase text-black">
              NEW
            </span>
          )}
          {link.isPinned && <Pin size={10} className="fill-[#FDC835] text-black" />}
          <span className="text-[10px] font-bold text-neutral-500 truncate">{link.domain}</span>
        </div>
        <h4 className="text-xs font-black text-neutral-900 truncate mb-1">{link.title}</h4>
        <div className="flex flex-wrap gap-1">
          {link.tags.slice(0, 3).map((t) => (
            <span
              key={t}
              className="rounded-md border border-black/20 bg-amber-50 px-1.5 py-0.2 text-[8px] font-bold text-neutral-700"
            >
              #{t}
            </span>
          ))}
        </div>
      </div>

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
