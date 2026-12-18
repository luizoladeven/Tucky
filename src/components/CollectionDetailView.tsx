import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Collection, LinkIntention, LinkItem, LinkStatus } from '../types';
import { IconRenderer } from './IconRenderer';
import { LinkCard } from './LinkCard';
import { LinkDetailModal } from './LinkDetailModal';
import { ShareCollectionModal } from './ShareCollectionModal';
import { DeckReaderView } from './DeckReaderView';
import { MoveCollectionSheet } from './MoveCollectionSheet';
import { ThreeFramesIcon } from './ThreeFramesIcon';
import { INTENTION_OPTIONS, STATUS_OPTIONS, isVideoLink, matchesLinkQuery } from '../utils/shareUtils';
import {
  ArrowLeft,
  Plus,
  LayoutGrid,
  List,
  CheckSquare,
  Search,
  Share2,
  Trash2,
  FolderInput,
  FolderPlus,
  Crown,
  Edit2,
  MoreVertical,
  X,
  Link2,
  MessageCircle,
  FileText,
  MoreHorizontal,
} from 'lucide-react';
import { TuckyMascot } from './TuckyMascot';
import { useI18n } from '../context/I18nContext';

const EmptyFolderIllustration: React.FC<{ className?: string }> = ({
  className = 'w-24 h-24',
}) => (
  <svg
    viewBox="0 0 100 85"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`tucky-empty-folder ${className}`}
  >
    {/* Soft drop shadow behind */}
    <ellipse cx="50" cy="77" rx="36" ry="5" fill="#000000" fillOpacity="0.08" />

    {/* Folder Back Tab */}
    <path
      d="M18 17C18 12.5817 21.5817 9 26 9H45C48 9 50.5 10.5 52.5 13.5L55.5 18.5H82C86.4183 18.5 90 22.0817 90 26.5V36H18V17Z"
      fill="#D1D5DB"
      stroke="#1E1E1E"
      strokeWidth="2.8"
      strokeLinejoin="round"
    />

    {/* Folder Front Body */}
    <rect
      x="12"
      y="23"
      width="76"
      height="49"
      rx="9"
      fill="#E5E7EB"
      stroke="#1E1E1E"
      strokeWidth="2.8"
    />
  </svg>
);

interface CollectionDetailViewProps {
  collection: Collection;
  links: LinkItem[];
  allCollections: Collection[];
  allLinks?: LinkItem[];
  isPro?: boolean;
  onBack: () => void;
  onAddLink: () => void;
  onEditCollection: (col: Collection) => void;
  onDeleteCollection: (col: Collection) => void;
  onHoldCollection?: (col: Collection, rect: DOMRect) => void;
  onOpenActions: (link: LinkItem) => void;
  onOpenUrl: (url: string) => void;
  onBulkDelete: (ids: string[]) => void;
  onBulkMove: (ids: string[], targetCollectionId: string) => void;
  onShareCollection: (col: Collection) => void;
  onCreateSubcollection?: (parentCol: Collection) => void;
  onSelectCollection?: (col: Collection) => void;
  onOpenPremium?: () => void;
  onUpdateLink?: (id: string, updates: Partial<LinkItem>) => Promise<void>;
  onRefreshMetadata?: (link: LinkItem) => Promise<LinkItem | null | void>;
  onDeleteLink?: (link: LinkItem) => void;
  onShareLink?: (link: LinkItem) => void;
  onMoveLink?: (link: LinkItem) => void;
}

const SubcollectionItem: React.FC<{
  sub: Collection;
  subCount: number;
  isDraggingSub: boolean;
  onSelect: () => void;
  onHold?: (col: Collection, rect: DOMRect) => void;
}> = ({ sub, subCount, isDraggingSub, onSelect, onHold }) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);
  const isHeldRef = useRef(false);

  const startHoldTimer = (clientX: number, clientY: number) => {
    isHeldRef.current = false;
    startPosRef.current = { x: clientX, y: clientY };
    timerRef.current = setTimeout(() => {
      isHeldRef.current = true;
      if (cardRef.current && onHold) {
        if (navigator.vibrate) {
          try { navigator.vibrate([30]); } catch {}
        }
        const rect = cardRef.current.getBoundingClientRect();
        onHold(sub, rect);
      }
    }, 270);
  };

  const cancelHoldTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  return (
    <div
      ref={cardRef}
      onTouchStart={(e) => {
        const touch = e.touches[0];
        startHoldTimer(touch.clientX, touch.clientY);
      }}
      onTouchMove={(e) => {
        if (isHeldRef.current) {
          if (e.cancelable) e.preventDefault();
          return;
        }
        if (!startPosRef.current) return;
        const touch = e.touches[0];
        if (Math.abs(touch.clientX - startPosRef.current.x) > 12 || Math.abs(touch.clientY - startPosRef.current.y) > 12) {
          cancelHoldTimer();
        }
      }}
      onTouchEnd={cancelHoldTimer}
      onMouseDown={(e) => {
        if (e.button !== 0) return;
        startHoldTimer(e.clientX, e.clientY);
      }}
      onMouseMove={(e) => {
        if (isHeldRef.current) return;
        if (!startPosRef.current) return;
        if (Math.abs(e.clientX - startPosRef.current.x) > 12 || Math.abs(e.clientY - startPosRef.current.y) > 12) {
          cancelHoldTimer();
        }
      }}
      onMouseUp={cancelHoldTimer}
      onContextMenu={(e) => {
        e.preventDefault();
        cancelHoldTimer();
        if (cardRef.current && onHold) {
          const rect = cardRef.current.getBoundingClientRect();
          onHold(sub, rect);
        }
      }}
      onClick={(e) => {
        if (isHeldRef.current) {
          e.stopPropagation();
          e.preventDefault();
          isHeldRef.current = false;
          return;
        }
        if (!isDraggingSub) onSelect();
      }}
      className="flex-shrink-0 min-w-[145px] max-w-[190px] flex items-center gap-2.5 p-2.5 rounded-2xl border-2 border-black bg-white shadow-[2px_2px_0px_#000000] text-left hover:bg-neutral-50 active:translate-x-[1px] active:translate-y-[1px] transition-all cursor-pointer"
    >
      <div
        className="tucky-swatch w-8 h-8 rounded-xl border border-black flex items-center justify-center shrink-0 shadow-xs text-black"
        style={{ backgroundColor: sub.color }}
      >
        <IconRenderer icon={sub.icon} size={15} />
      </div>
      <div className="min-w-0 flex-1">
        <span className="block text-xs font-black text-neutral-900 truncate">
          {sub.name}
        </span>
        <span className="text-[10px] font-bold text-neutral-500">
          {subCount} {subCount === 1 ? 'link' : 'links'}
        </span>
      </div>
    </div>
  );
};

export const CollectionDetailView: React.FC<CollectionDetailViewProps> = ({
  collection,
  links = [],
  allCollections,
  allLinks = [],
  isPro = false,
  onBack,
  onAddLink,
  onEditCollection,
  onDeleteCollection,
  onHoldCollection,
  onOpenActions,
  onOpenUrl,
  onBulkDelete,
  onBulkMove,
  onShareCollection,
  onCreateSubcollection,
  onSelectCollection,
  onOpenPremium,
  onUpdateLink,
  onRefreshMetadata,
  onDeleteLink,
  onShareLink,
  onMoveLink,
}) => {
  const { t, country } = useI18n();
  const isBR = country === 'BR';
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [intentionFilter, setIntentionFilter] = useState<LinkIntention | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<LinkStatus | 'all'>('all');
  const [showMoveModal, setShowMoveModal] = useState(false);
  const [showOptionsMenu, setShowOptionsMenu] = useState(false);
  const [showHowModal, setShowHowModal] = useState(false);
  const [selectedDetailLink, setSelectedDetailLink] = useState<LinkItem | null>(null);

  // New features: Share Collection modal & Deck Reader View
  const [showShareModal, setShowShareModal] = useState(false);
  const [showDeckView, setShowDeckView] = useState(false);
  const [deckInitialIndex, setDeckInitialIndex] = useState(0);

  // Smooth scroll-driven transparency fade for top collection header (0 = visible, 1 = faded out)
  const [headerFade, setHeaderFade] = useState(0);

  useEffect(() => {
    let rafId = 0;
    const updateScrollFade = () => {
      rafId = 0;
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      const next = Math.min(1, Math.max(0, y / 72));
      setHeaderFade(next);
    };
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateScrollFade);
    };
    updateScrollFade();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Keep selectedDetailLink in sync if links prop updates
  useEffect(() => {
    if (selectedDetailLink) {
      const match = links.find((l) => l.id === selectedDetailLink.id);
      if (match) setSelectedDetailLink(match);
    }
  }, [links]);

  // Sub-collections horizontal drag scroll
  const subcollectionsScrollRef = useRef<HTMLDivElement | null>(null);
  const isDraggingSubRef = useRef(false);
  const startXRef = useRef(0);
  const scrollLeftRef = useRef(0);
  const [isDraggingSub, setIsDraggingSub] = useState(false);

  const handleSubMouseDown = (e: React.MouseEvent) => {
    if (!subcollectionsScrollRef.current) return;
    isDraggingSubRef.current = true;
    setIsDraggingSub(false);
    startXRef.current = e.pageX - subcollectionsScrollRef.current.offsetLeft;
    scrollLeftRef.current = subcollectionsScrollRef.current.scrollLeft;
  };

  const handleSubMouseLeave = () => {
    isDraggingSubRef.current = false;
  };

  const handleSubMouseUp = () => {
    isDraggingSubRef.current = false;
    setTimeout(() => setIsDraggingSub(false), 50);
  };

  const handleSubMouseMove = (e: React.MouseEvent) => {
    if (!isDraggingSubRef.current || !subcollectionsScrollRef.current) return;
    e.preventDefault();
    setIsDraggingSub(true);
    const x = e.pageX - subcollectionsScrollRef.current.offsetLeft;
    const walk = (x - startXRef.current) * 1.5;
    subcollectionsScrollRef.current.scrollLeft = scrollLeftRef.current - walk;
  };

  // Sub-collections of current collection (Max 24 for Pro users)
  const subcollections = allCollections.filter((c) => c.parentId === collection.id);

  // Helper to recursively collect all descendant collection IDs
  const getAllSubcollectionIds = (parentId: string): string[] => {
    const direct = allCollections.filter((c) => c.parentId === parentId);
    const ids: string[] = [];
    for (const d of direct) {
      ids.push(d.id);
      ids.push(...getAllSubcollectionIds(d.id));
    }
    return ids;
  };

  const descendantIds = getAllSubcollectionIds(collection.id);
  const allSubcollectionLinks = allLinks.filter(
    (l) => l.collectionId === collection.id || descendantIds.includes(l.collectionId)
  );

  const handleConfirmShareModal = async (mode: 'root' | 'all', linksToShare: LinkItem[]) => {
    if (linksToShare.length === 0) {
      alert(t.nothingToShareDesc || 'No links to share');
      return;
    }
    const modeLabel = mode === 'all' && descendantIds.length > 0 ? (isBR ? ' (incl. subcoleções)' : ' (incl. sub-collections)') : '';
    const shareTitle = `${collection.name}${modeLabel}`;
    const shareText =
      `${shareTitle} - ${linksToShare.length} ${linksToShare.length === 1 ? 'link' : 'links'}:\n` +
      linksToShare.map((l) => `• ${l.title}: ${l.url}`).join('\n');

    if (navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: window.location.href,
        });
        return;
      } catch (err) {}
    }
    try {
      await navigator.clipboard.writeText(shareText);
      alert(isBR ? 'Lista da coleção copiada!' : 'Collection list copied to clipboard!');
    } catch {}
  };

  const handleBulkShare = async () => {
    const selectedLinks = sortedLinks.filter((l) => selectedIds.includes(l.id));
    if (selectedLinks.length === 0) return;
    const shareText =
      `${collection.name} (${selectedLinks.length} ${selectedLinks.length === 1 ? 'link' : 'links'}):\n` +
      selectedLinks.map((l) => `• ${l.title}: ${l.url}`).join('\n');

    if (navigator.share) {
      try {
        await navigator.share({
          title: collection.name,
          text: shareText,
          url: window.location.href,
        });
        return;
      } catch (err) {}
    }
    try {
      await navigator.clipboard.writeText(shareText);
      alert(isBR ? 'Links copiados para a área de transferência!' : 'Links copied to clipboard!');
    } catch {}
  };

  // Filter links by search (including intention & intentionNote), intention filter, and status filter
  const filteredLinks = links.filter((l) => {
    const linkIntention: LinkIntention = l.intention || 'guardar';
    const linkStatus: LinkStatus = l.status || 'pendente';

    if (intentionFilter !== 'all' && linkIntention !== intentionFilter) {
      return false;
    }
    if (statusFilter !== 'all' && linkStatus !== statusFilter) {
      return false;
    }
    if (searchQuery.trim() && !matchesLinkQuery(l, searchQuery)) {
      return false;
    }
    return true;
  });

  // Separate pinned and unpinned
  const pinnedLinks = filteredLinks
    .filter((l) => l.isPinned)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const unpinnedLinks = filteredLinks
    .filter((l) => !l.isPinned)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  // Full sorted links
  const sortedLinks = [...pinnedLinks, ...unpinnedLinks];
  const lastLinkId = sortedLinks[0]?.id;

  const toggleSelectId = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((i) => i !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const handleSelectAll = () => {
    if (selectedIds.length === sortedLinks.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(sortedLinks.map((l) => l.id));
    }
  };

  const handleConfirmBulkDelete = () => {
    if (selectedIds.length === 0) return;
    if (window.confirm(t.confirmBulkDelete(selectedIds.length))) {
      onBulkDelete(selectedIds);
      setSelectedIds([]);
      setIsSelectMode(false);
    }
  };

  const handleConfirmBulkMove = (targetColId: string) => {
    if (selectedIds.length === 0) return;
    onBulkMove(selectedIds, targetColId);
    setSelectedIds([]);
    setIsSelectMode(false);
    setShowMoveModal(false);
  };

  const headerOpacity = isSelectMode ? 1 : Math.max(0, 1 - headerFade);
  const headerShiftY = isSelectMode ? 0 : -(headerFade * 10);

  return (
    <div className="flex-1 flex flex-col pb-20 select-none">
      {/* Compact Sticky Top Bar with Smooth Scroll-Fade Transparency (no hard clipping edge) */}
      <div
        className="sticky top-0 z-40 px-5 pt-3.5 pb-4 transition-[backdrop-filter] duration-150"
        style={{
          opacity: headerOpacity,
          transform: `translate3d(0, ${headerShiftY}px, 0)`,
          pointerEvents: headerOpacity < 0.08 ? 'none' : 'auto',
          background: isSelectMode
            ? 'color-mix(in srgb, var(--theme-bg-main, #FAF6EE) 90%, transparent)'
            : 'linear-gradient(180deg, color-mix(in srgb, var(--theme-bg-main, #FAF6EE) 78%, transparent) 0%, color-mix(in srgb, var(--theme-bg-main, #FAF6EE) 34%, transparent) 68%, transparent 100%)',
          backdropFilter: headerOpacity > 0.15 ? 'blur(10px)' : 'none',
          WebkitBackdropFilter: headerOpacity > 0.15 ? 'blur(10px)' : 'none',
          willChange: 'opacity, transform',
        }}
      >
        {isSelectMode ? (
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-black text-neutral-900 tracking-tight shrink-0">
              {selectedIds.length} {isBR ? 'selecionados' : 'selected'}
            </span>

            <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
              {/* All */}
              <button
                onClick={handleSelectAll}
                className="rounded-xl border-2 border-black bg-white px-2.5 py-1.5 text-xs font-black text-neutral-900 shadow-[1.5px_1.5px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none hover:bg-neutral-50 cursor-pointer whitespace-nowrap"
              >
                {isBR ? 'Todos' : 'All'}
              </button>

              {/* Share */}
              <button
                onClick={handleBulkShare}
                disabled={selectedIds.length === 0}
                className={`rounded-xl border-2 border-black bg-white px-2.5 py-1.5 text-xs font-black text-neutral-900 shadow-[1.5px_1.5px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all whitespace-nowrap ${
                  selectedIds.length === 0 ? 'opacity-40 cursor-not-allowed' : 'hover:bg-neutral-50 cursor-pointer'
                }`}
              >
                {isBR ? 'Compartilhar' : 'Share'}
              </button>

              {/* Move */}
              <button
                onClick={() => setShowMoveModal(true)}
                disabled={selectedIds.length === 0}
                className={`rounded-xl border-2 border-black bg-white px-2.5 py-1.5 text-xs font-black text-neutral-900 shadow-[1.5px_1.5px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all whitespace-nowrap ${
                  selectedIds.length === 0 ? 'opacity-40 cursor-not-allowed' : 'hover:bg-neutral-50 cursor-pointer'
                }`}
              >
                {isBR ? 'Mover' : 'Move'}
              </button>

              {/* Delete */}
              <button
                onClick={handleConfirmBulkDelete}
                disabled={selectedIds.length === 0}
                className={`rounded-xl border-2 border-black bg-[#FF5B82] px-2.5 py-1.5 text-xs font-black text-white shadow-[1.5px_1.5px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all whitespace-nowrap ${
                  selectedIds.length === 0 ? 'opacity-40 cursor-not-allowed' : 'hover:bg-[#f04971] cursor-pointer'
                }`}
              >
                {isBR ? 'Excluir' : 'Delete'}
              </button>

              {/* Cancel */}
              <button
                onClick={() => {
                  setIsSelectMode(false);
                  setSelectedIds([]);
                }}
                className="rounded-xl border-2 border-black bg-white px-2.5 py-1.5 text-xs font-black text-neutral-900 shadow-[1.5px_1.5px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none hover:bg-neutral-50 cursor-pointer whitespace-nowrap"
              >
                {isBR ? 'Cancelar' : 'Cancel'}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <button
              onClick={onBack}
              className="flex h-11 w-11 items-center justify-center rounded-2xl border-2.5 border-black bg-white/95 text-neutral-900 shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-pointer transition-all hover:bg-white"
              aria-label={t.back}
            >
              <ArrowLeft size={20} strokeWidth={2.5} />
            </button>

            {/* Collection Title & Subtitle */}
            <div className="flex flex-col items-center text-center px-2 min-w-0">
              <h2 className="text-base font-black text-neutral-900 truncate max-w-[180px] sm:max-w-xs leading-tight">
                {collection.name}
              </h2>
              <span className="text-[11px] font-medium text-neutral-600 tabular-nums">
                {links.length} {links.length === 1 ? t.link : t.links} · {t.subcollectionsCount(subcollections.length)}
              </span>
            </div>

            {/* Right Action Menu */}
            <div className="flex items-center gap-2">
              <motion.button
                whileTap={{ scale: 0.88 }}
                transition={{ type: 'spring', stiffness: 450, damping: 18 }}
                onClick={() => {
                  if (sortedLinks.length > 0) {
                    setDeckInitialIndex(0);
                    setShowDeckView(true);
                  } else {
                    onAddLink();
                  }
                }}
                className="flex h-11 w-11 items-center justify-center rounded-2xl border-2.5 border-black bg-[#FDC835] shadow-[2px_2px_0px_#000000] active:shadow-none cursor-pointer transition-colors hover:bg-[#fed34c]"
                aria-label={sortedLinks.length > 0 ? (isBR ? 'Modo Cartões' : 'Deck Mode') : 'Add Link'}
                title={sortedLinks.length > 0 ? (isBR ? 'Modo Cartões' : 'Deck Mode') : 'Add Link'}
              >
                <ThreeFramesIcon size={21} className="text-neutral-900" />
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.88 }}
                transition={{ type: 'spring', stiffness: 450, damping: 18 }}
                onClick={() => {
                  if (navigator.vibrate) {
                    try {
                      navigator.vibrate([20]);
                    } catch {}
                  }
                  setShowOptionsMenu(true);
                }}
                className="flex h-11 w-11 items-center justify-center rounded-2xl border-2.5 border-black bg-white/95 shadow-[2px_2px_0px_#000000] active:shadow-none cursor-pointer transition-colors hover:bg-white"
                aria-label="Options"
                title="Options"
              >
                <MoreVertical size={20} strokeWidth={2.5} className="text-neutral-900" />
              </motion.button>
            </div>
          </div>
        )}
      </div>

      {/* Scrollable Subcollections & Filters Area (scrolls freely without blocking the screen) */}
      <div className="px-5 pt-0.5 pb-1 space-y-3">
        {/* Subcollections row at the top - only for root collections, with strict plan limits (Free: 3, Pro: 24) */}
        {!collection.parentId && (
          <div className="pt-1">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-black uppercase tracking-wider text-neutral-800">
                  {isBR ? 'Subcoleções' : 'Sub-collections'}
                </span>
                <span className="rounded-full border border-black bg-[#FDC835] px-2 py-0.5 text-[10px] font-black text-black">
                  {subcollections.length}/{isPro ? 24 : 3}
                </span>
              </div>
              {onCreateSubcollection && (
                <button
                  type="button"
                  onClick={() => {
                    if (subcollections.length >= (isPro ? 24 : 3)) {
                      if (!isPro) onOpenPremium?.();
                    } else {
                      onCreateSubcollection(collection);
                    }
                  }}
                  className="tucky-action-link flex items-center gap-1 text-[11px] font-black text-black hover:underline cursor-pointer"
                >
                  <Plus size={13} strokeWidth={3} />
                  <span>
                    {subcollections.length >= (isPro ? 24 : 3) && !isPro
                      ? isBR
                        ? 'Desbloquear mais'
                        : 'Unlock more'
                      : isBR
                      ? 'Adicionar'
                      : 'Add'}
                  </span>
                </button>
              )}
            </div>

            {/* Straight horizontal line - draggable & sideways scrollable */}
            <div
              ref={subcollectionsScrollRef}
              onMouseDown={handleSubMouseDown}
              onMouseLeave={handleSubMouseLeave}
              onMouseUp={handleSubMouseUp}
              onMouseMove={handleSubMouseMove}
              className="flex items-center gap-2.5 overflow-x-auto py-1 px-0.5 no-scrollbar scroll-smooth select-none cursor-grab active:cursor-grabbing"
            >
              {subcollections.map((sub) => {
                const subCount = allLinks.filter((l) => l.collectionId === sub.id).length;
                return (
                  <SubcollectionItem
                    key={sub.id}
                    sub={sub}
                    subCount={subCount}
                    isDraggingSub={isDraggingSub}
                    onSelect={() => onSelectCollection?.(sub)}
                    onHold={onHoldCollection}
                  />
                );
              })}

              {/* Add subcollection button in horizontal line */}
              {onCreateSubcollection && (
                <button
                  type="button"
                  onClick={() => {
                    if (subcollections.length >= (isPro ? 24 : 3)) {
                      if (!isPro) onOpenPremium?.();
                    } else {
                      onCreateSubcollection(collection);
                    }
                  }}
                  className="flex-shrink-0 flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl border-2 border-dashed border-black/40 bg-neutral-50 hover:bg-amber-50 hover:border-black text-neutral-700 hover:text-black transition-all cursor-pointer text-xs font-black"
                >
                  <Plus size={15} strokeWidth={2.5} />
                  <span>
                    {subcollections.length >= (isPro ? 24 : 3) && !isPro
                      ? isBR
                        ? 'Mais com Pro (até 24)'
                        : 'More with Pro (up to 24)'
                      : isBR
                      ? 'Nova Subcoleção'
                      : 'New Sub-collection'}
                  </span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Search, Intention & Status Filters Row (shown when collection has links) */}
        {links.length > 0 && (
          <div className="mt-3.5 space-y-2.5">
            <div className="flex items-center gap-2">
              {/* Filter Search input */}
              <div className="relative flex-1 flex items-center rounded-xl border-2 border-black bg-white px-2.5 py-1.5 shadow-[2px_2px_0px_#000000]">
                <Search size={14} className="text-neutral-400 mr-1.5 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.searchInFolder}
                  className="w-full bg-transparent text-xs font-semibold text-neutral-900 placeholder:text-neutral-400 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="text-neutral-400 hover:text-black cursor-pointer"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              {/* View Mode Toggle */}
              <div className="flex rounded-xl border-2 border-black bg-white p-0.5 shadow-[2px_2px_0px_#000000]">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                    viewMode === 'grid' ? 'bg-[#FDC835] text-black font-bold' : 'text-neutral-400'
                  }`}
                >
                  <LayoutGrid size={15} />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                    viewMode === 'list' ? 'bg-[#FDC835] text-black font-bold' : 'text-neutral-400'
                  }`}
                >
                  <List size={15} />
                </button>
              </div>

              {/* Bulk Select Mode Toggle */}
              <button
                onClick={() => {
                  setIsSelectMode(!isSelectMode);
                  setSelectedIds([]);
                }}
                className={`tucky-select-pill flex items-center gap-1 rounded-xl border-2 border-black px-2.5 py-1.5 text-xs font-bold shadow-[2px_2px_0px_#000000] transition-colors cursor-pointer ${
                  isSelectMode ? 'bg-black text-white is-active' : 'bg-white text-neutral-900'
                }`}
              >
                <CheckSquare size={14} />
                <span className="hidden sm:inline">{isSelectMode ? t.cancel : t.select}</span>
              </button>
            </div>

            {/* Intention & Status Filters */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                <button
                  type="button"
                  onClick={() => setIntentionFilter('all')}
                  className={`tucky-filter-chip shrink-0 min-h-[34px] rounded-xl border-2 border-black px-2.5 py-1 text-[11px] font-black whitespace-nowrap cursor-pointer transition-all ${
                    intentionFilter === 'all'
                      ? 'is-active bg-black text-white shadow-none'
                      : 'bg-white text-neutral-900 shadow-[1.5px_1.5px_0px_#000000]'
                  }`}
                >
                  {isBR ? 'Todas intenções' : 'All'}
                </button>
                {INTENTION_OPTIONS.map((opt) => {
                  const active = intentionFilter === opt.value;
                  const count = links.filter((l) => (l.intention || 'guardar') === opt.value).length;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setIntentionFilter(active ? 'all' : opt.value)}
                      className={`tucky-filter-chip shrink-0 min-h-[34px] rounded-xl border-2 border-black px-2.5 py-1 text-[11px] font-black whitespace-nowrap cursor-pointer transition-all ${
                        active
                          ? 'is-active bg-black text-white shadow-none'
                          : 'bg-white text-neutral-900 shadow-[1.5px_1.5px_0px_#000000]'
                      }`}
                    >
                      {opt.shortLabel} {count > 0 ? `(${count})` : ''}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                <button
                  type="button"
                  onClick={() => setStatusFilter('all')}
                  className={`tucky-filter-chip shrink-0 min-h-[32px] rounded-xl border border-black px-2.5 py-1 text-[11px] font-bold whitespace-nowrap cursor-pointer transition-all ${
                    statusFilter === 'all'
                      ? 'is-active bg-black text-white'
                      : 'bg-white/80 text-neutral-800'
                  }`}
                >
                  {isBR ? 'Todos status' : 'Any status'}
                </button>
                {STATUS_OPTIONS.map((st) => {
                  const active = statusFilter === st.value;
                  const count = links.filter((l) => (l.status || 'pendente') === st.value).length;
                  return (
                    <button
                      key={st.value}
                      type="button"
                      onClick={() => setStatusFilter(active ? 'all' : st.value)}
                      className={`tucky-filter-chip shrink-0 min-h-[32px] rounded-xl border border-black px-2.5 py-1 text-[11px] font-bold whitespace-nowrap cursor-pointer transition-all ${
                        active
                          ? 'is-active bg-black text-white'
                          : 'bg-white/80 text-neutral-800'
                      }`}
                    >
                      {st.label} ({count})
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Main Links List / Grid / Empty State */}
      <div className="px-5 py-3">
        {links.length === 0 ? (
          /* Empty state matching Screenshot 2 */
          <div className="flex flex-col items-center justify-center text-center py-16 px-4">
            <EmptyFolderIllustration className="w-28 h-28 mb-3" />
            <h3 className="text-base sm:text-lg font-black text-neutral-900">
              {t.noLinksYet}
            </h3>
            <p className="mt-1 text-xs text-neutral-600 font-medium">
              {t.tapPlusOrShare}
            </p>
            <button
              onClick={() => setShowHowModal(true)}
              className="mt-4 rounded-2xl border-2.5 border-black bg-[#FDC835] px-6 py-2.5 text-xs font-black text-neutral-900 shadow-[2.5px_2.5px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] hover:bg-[#fed34c] transition-all cursor-pointer"
            >
              {t.seeHow}
            </button>
          </div>
        ) : sortedLinks.length > 0 ? (() => {
          const handleOpenLinkCard = (targetLink: LinkItem) => {
            if (isVideoLink(targetLink)) {
              const idx = sortedLinks.findIndex((item) => item.id === targetLink.id);
              setDeckInitialIndex(idx >= 0 ? idx : 0);
              setShowDeckView(true);
              return;
            }
            setSelectedDetailLink(targetLink);
          };

          return (
          <div className="space-y-6">
            {/* PINNED SECTION (Image 4) */}
            {pinnedLinks.length > 0 && (
              <div>
                <div className="text-xs font-black uppercase tracking-wider text-neutral-900 pb-2">
                  PINNED ({pinnedLinks.length})
                </div>
                {viewMode === 'grid' ? (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                    {pinnedLinks.map((link) => (
                      <LinkCard
                        key={link.id}
                        link={link}
                        viewMode="grid"
                        isSelectMode={isSelectMode}
                        isSelected={selectedIds.includes(link.id)}
                        isNew={link.id === lastLinkId}
                        onSelect={() => toggleSelectId(link.id)}
                        onOpenActions={onOpenActions}
                        onOpenUrl={onOpenUrl}
                        onOpenDetail={handleOpenLinkCard}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {pinnedLinks.map((link) => (
                      <LinkCard
                        key={link.id}
                        link={link}
                        viewMode="list"
                        isSelectMode={isSelectMode}
                        isSelected={selectedIds.includes(link.id)}
                        isNew={link.id === lastLinkId}
                        onSelect={() => toggleSelectId(link.id)}
                        onOpenActions={onOpenActions}
                        onOpenUrl={onOpenUrl}
                        onOpenDetail={handleOpenLinkCard}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ALL LINKS SECTION (Image 1, 2, 4) */}
            {(unpinnedLinks.length > 0 || pinnedLinks.length === 0) && (
              <div>
                <div className="text-xs font-black uppercase tracking-wider text-neutral-900 pb-2">
                  {pinnedLinks.length > 0
                    ? `ALL LINKS (${unpinnedLinks.length})`
                    : `ALL LINKS (${sortedLinks.length})`}
                </div>
                {viewMode === 'grid' ? (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                    {(pinnedLinks.length > 0 ? unpinnedLinks : sortedLinks).map((link) => (
                      <LinkCard
                        key={link.id}
                        link={link}
                        viewMode="grid"
                        isSelectMode={isSelectMode}
                        isSelected={selectedIds.includes(link.id)}
                        isNew={link.id === lastLinkId}
                        onSelect={() => toggleSelectId(link.id)}
                        onOpenActions={onOpenActions}
                        onOpenUrl={onOpenUrl}
                        onOpenDetail={handleOpenLinkCard}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {(pinnedLinks.length > 0 ? unpinnedLinks : sortedLinks).map((link) => (
                      <LinkCard
                        key={link.id}
                        link={link}
                        viewMode="list"
                        isSelectMode={isSelectMode}
                        isSelected={selectedIds.includes(link.id)}
                        isNew={link.id === lastLinkId}
                        onSelect={() => toggleSelectId(link.id)}
                        onOpenActions={onOpenActions}
                        onOpenUrl={onOpenUrl}
                        onOpenDetail={handleOpenLinkCard}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
          );
        })() : (
          /* Search Empty State */
          <div className="flex flex-col items-center justify-center text-center py-12 px-4">
            <TuckyMascot size={64} withShadow />
            <h3 className="mt-4 text-base font-black text-neutral-900">
              {t.searchInFolderEmpty}
            </h3>
            <p className="mt-1 text-xs text-neutral-500 max-w-xs">
              {t.noLinksFound}
            </p>
          </div>
        )}
      </div>

      {/* Android Share Tutorial Bottom Sheet (Screenshot 3) */}
      {showHowModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200">
          {/* Backdrop click */}
          <div
            className="absolute inset-0"
            onClick={() => setShowHowModal(false)}
          />

          {/* Bottom Sheet Drawer */}
          <div className="relative z-10 w-full max-w-lg rounded-t-[32px] border-t-3 border-x-3 border-black bg-white p-5 sm:p-6 shadow-[0_-8px_30px_rgba(0,0,0,0.3)] max-h-[92vh] overflow-y-auto">
            {/* Pill Handle */}
            <div className="tucky-sheet-handle w-12 h-1.5 bg-black rounded-full mx-auto mb-4" />

            {/* Header */}
            <div className="flex items-start justify-between gap-3 mb-2">
              <div>
                <h3 className="text-lg font-black text-neutral-900 leading-tight">
                  {t.saveLinksFromAnyApp}
                </h3>
                <p className="mt-1 text-xs font-medium text-neutral-600 leading-relaxed">
                  {t.saveLinksFromAnyAppDesc}
                </p>
              </div>
              <button
                onClick={() => setShowHowModal(false)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-black bg-white text-neutral-800 hover:bg-neutral-100 shadow-[1.5px_1.5px_0px_#000000] cursor-pointer transition-colors"
                aria-label={t.close}
              >
                <X size={16} strokeWidth={2.5} />
              </button>
            </div>

            {/* Steps List */}
            <div className="space-y-2.5 my-4">
              {/* Step 1 */}
              <div className="rounded-2xl border-2 border-black p-3.5 bg-white flex items-start gap-3.5 shadow-[1.5px_1.5px_0px_#000000]">
                <span className="text-base font-black text-neutral-900 w-4 shrink-0 pt-0.5">
                  1
                </span>
                <span className="text-xs font-bold text-neutral-800 leading-snug">
                  {t.howStep1}
                </span>
              </div>

              {/* Step 2 */}
              <div className="rounded-2xl border-2 border-black p-3.5 bg-white flex items-start gap-3.5 shadow-[1.5px_1.5px_0px_#000000]">
                <span className="text-base font-black text-neutral-900 w-4 shrink-0 pt-0.5">
                  2
                </span>
                <span className="text-xs font-bold text-neutral-800 leading-snug">
                  {t.howStep2}
                </span>
              </div>

              {/* Step 3 */}
              <div className="rounded-2xl border-2 border-black p-3.5 bg-white flex items-start gap-3.5 shadow-[1.5px_1.5px_0px_#000000]">
                <span className="text-base font-black text-neutral-900 w-4 shrink-0 pt-0.5">
                  3
                </span>
                <span className="text-xs font-bold text-neutral-800 leading-snug">
                  {t.howStep3}
                </span>
              </div>

              {/* Share Simulation Box */}
              <div className="rounded-2xl border-2 border-black bg-neutral-50 p-4 shadow-[1.5px_1.5px_0px_#000000]">
                <div className="w-10 h-1 bg-neutral-300 rounded-full mx-auto mb-3" />
                <div className="text-xs font-black text-neutral-900 mb-3">
                  {t.shareWith}
                </div>
                <div className="grid grid-cols-4 gap-2 text-center">
                  {/* Messages */}
                  <div className="flex flex-col items-center">
                    <div className="w-12 h-12 rounded-full bg-neutral-200 border border-neutral-300 flex items-center justify-center text-neutral-500 mb-1">
                      <MessageCircle size={22} />
                    </div>
                    <span className="text-[10px] font-medium text-neutral-600">Messages</span>
                  </div>

                  {/* Notes */}
                  <div className="flex flex-col items-center">
                    <div className="w-12 h-12 rounded-full bg-neutral-200 border border-neutral-300 flex items-center justify-center text-neutral-500 mb-1">
                      <FileText size={22} />
                    </div>
                    <span className="text-[10px] font-medium text-neutral-600">Notes</span>
                  </div>

                  {/* Tucky - Highlighted */}
                  <div className="flex flex-col items-center">
                    <div className="w-12 h-12 rounded-2xl border-2 border-black bg-[#FFF7D6] flex items-center justify-center shadow-[2px_2px_0px_#000000] ring-2 ring-amber-400 mb-1">
                      <TuckyMascot size={28} />
                    </div>
                    <span className="text-[10px] font-black text-amber-600">Tucky</span>
                  </div>

                  {/* More */}
                  <div className="flex flex-col items-center">
                    <div className="w-12 h-12 rounded-full bg-neutral-200 border border-neutral-300 flex items-center justify-center text-neutral-500 mb-1">
                      <MoreHorizontal size={22} />
                    </div>
                    <span className="text-[10px] font-medium text-neutral-600">More</span>
                  </div>
                </div>
                <p className="mt-3 text-[10px] text-neutral-400 text-center font-medium leading-normal">
                  {t.howStep3Note}
                </p>
              </div>

              {/* Step 4 */}
              <div className="rounded-2xl border-2 border-black p-3.5 bg-white flex items-start gap-3.5 shadow-[1.5px_1.5px_0px_#000000]">
                <span className="text-base font-black text-neutral-900 w-4 shrink-0 pt-0.5">
                  4
                </span>
                <span className="text-xs font-bold text-neutral-800 leading-snug">
                  {t.howStep4}
                </span>
              </div>
            </div>

            {/* Action buttons in How Modal */}
            <div className="space-y-2">
              <button
                onClick={() => setShowHowModal(false)}
                className="w-full min-h-[44px] rounded-2xl border-2.5 border-black bg-white py-3 text-xs font-black text-neutral-900 shadow-[2.5px_2.5px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] hover:bg-neutral-50 transition-all cursor-pointer"
              >
                {t.done}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Move to another collection bottom sheet (Screenshot_20260913-165404.png) */}
      <MoveCollectionSheet
        isOpen={showMoveModal}
        onClose={() => setShowMoveModal(false)}
        currentCollectionId={collection.id}
        allCollections={allCollections}
        linkCount={selectedIds.length}
        onConfirmMove={handleConfirmBulkMove}
        onCreateNewCollection={() => {
          if (!isPro) {
            onOpenPremium?.();
          } else {
            onCreateSubcollection?.(collection);
          }
        }}
      />

      {/* 3-DOTS COLLECTION OPTIONS BOTTOM SHEET DRAWER (Smooth Slide Up & Slide Down with AnimatePresence) */}
      <AnimatePresence>
        {showOptionsMenu && (
          <div className="fixed inset-0 z-50 flex items-end justify-center pointer-events-auto">
            {/* Backdrop click to dismiss */}
            <motion.div
              key="options-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="absolute inset-0 bg-black/60 backdrop-blur-xs cursor-pointer"
              onClick={() => setShowOptionsMenu(false)}
            />

            {/* Bottom Sheet Drawer */}
            <motion.div
              key="options-sheet"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{
                type: 'spring',
                damping: 30,
                stiffness: 240,
                mass: 0.9,
              }}
              drag="y"
              dragConstraints={{ top: 0 }}
              dragElastic={{ top: 0, bottom: 0.5 }}
              onDragEnd={(_, info) => {
                if (info.offset.y > 80 || info.velocity.y > 350) {
                  setShowOptionsMenu(false);
                }
              }}
              className="relative z-10 w-full max-w-lg rounded-t-[36px] border-t-3 border-x-3 border-black bg-white pt-4 pb-8 shadow-[0_-10px_35px_rgba(0,0,0,0.35)] select-none touch-pan-y"
            >
              {/* Black drag handle pill */}
              <div className="tucky-sheet-handle w-12 h-1.5 bg-black rounded-full mx-auto mb-3 cursor-grab active:cursor-grabbing" />

              {/* List of actions separated by solid black dividers */}
              <div className="flex flex-col">
                {/* 1. Add Link */}
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    setShowOptionsMenu(false);
                    onAddLink();
                  }}
                  className="flex items-center gap-4 px-6 py-4 text-left hover:bg-neutral-50 active:bg-neutral-100 transition-colors cursor-pointer"
                >
                  <Plus size={22} strokeWidth={2.6} className="text-black shrink-0" />
                  <span className="text-base font-black text-black tracking-tight">
                    {t.addLinkAction || 'Add Link'}
                  </span>
                </motion.button>

                <div className="border-b border-black mx-6" />

                {/* 2. Select Links */}
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    setShowOptionsMenu(false);
                    setIsSelectMode(true);
                    setSelectedIds([]);
                  }}
                  className="flex items-center gap-4 px-6 py-4 text-left hover:bg-neutral-50 active:bg-neutral-100 transition-colors cursor-pointer"
                >
                  <CheckSquare size={22} strokeWidth={2.4} className="text-black shrink-0" />
                  <span className="text-base font-black text-black tracking-tight">
                    {t.selectLinks || 'Select Links'}
                  </span>
                </motion.button>

                <div className="border-b border-black mx-6" />

                {/* 3. Create Sub-collection (with Crown badge) */}
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    setShowOptionsMenu(false);
                    if (!isPro) {
                      onOpenPremium?.();
                    } else {
                      onCreateSubcollection?.(collection);
                    }
                  }}
                  className="flex items-center justify-between px-6 py-4 text-left hover:bg-neutral-50 active:bg-neutral-100 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-4">
                    <FolderPlus size={22} strokeWidth={2.4} className="text-black shrink-0" />
                    <span className="text-base font-black text-black tracking-tight">
                      {t.createSubcollection || 'Create Sub-collection'}
                    </span>
                  </div>
                  <Crown size={22} className="text-[#FDC835] fill-[#FDC835] shrink-0" strokeWidth={1.5} />
                </motion.button>

                <div className="border-b border-black mx-6" />

                {/* 4. Share Collection */}
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    setShowOptionsMenu(false);
                    setShowShareModal(true);
                  }}
                  className="flex items-center gap-4 px-6 py-4 text-left hover:bg-neutral-50 active:bg-neutral-100 transition-colors cursor-pointer"
                >
                  <Share2 size={22} strokeWidth={2.4} className="text-black shrink-0" />
                  <span className="text-base font-black text-black tracking-tight">
                    {t.shareCollection || 'Share Collection'}
                  </span>
                </motion.button>

                {/* 5. Review Links / Deck Mode */}
                {sortedLinks.length > 0 && (
                  <>
                    <div className="border-b border-black mx-6" />
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      onClick={() => {
                        setShowOptionsMenu(false);
                        setDeckInitialIndex(0);
                        setShowDeckView(true);
                      }}
                      className="flex items-center gap-4 px-6 py-4 text-left hover:bg-neutral-50 active:bg-neutral-100 transition-colors cursor-pointer"
                    >
                      <ThreeFramesIcon size={22} className="text-black shrink-0" />
                      <span className="text-base font-black text-black tracking-tight">
                        {isBR ? 'Modo Cartões (Deck)' : 'Review Links (Deck Mode)'}
                      </span>
                    </motion.button>
                  </>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Link Detail Modal (Image 3) */}
      <LinkDetailModal
        link={selectedDetailLink}
        isOpen={selectedDetailLink !== null}
        collectionName={collection.name}
        onClose={() => setSelectedDetailLink(null)}
        onDelete={(l) => {
          if (onDeleteLink) {
            onDeleteLink(l);
          } else {
            onOpenActions(l);
          }
          setSelectedDetailLink(null);
        }}
        onShare={(l) => {
          if (onShareLink) {
            onShareLink(l);
          } else {
            onOpenActions(l);
          }
        }}
        onMove={(l) => {
          setSelectedDetailLink(null);
          if (onMoveLink) {
            onMoveLink(l);
          } else {
            onOpenActions(l);
          }
        }}
        onRefreshMetadata={async (l) => {
          if (onRefreshMetadata) {
            const updated = await onRefreshMetadata(l);
            if (updated) {
              setSelectedDetailLink(updated);
            }
          }
        }}
        onUpdateLink={async (id, updates) => {
          if (onUpdateLink) {
            await onUpdateLink(id, updates);
          }
          if (selectedDetailLink && selectedDetailLink.id === id) {
            setSelectedDetailLink((prev) => (prev ? { ...prev, ...updates } : null));
          }
        }}
        onOpenExternal={onOpenUrl}
        onPlayInDeck={(l) => {
          const idx = sortedLinks.findIndex((item) => item.id === l.id);
          setDeckInitialIndex(idx >= 0 ? idx : 0);
          setShowDeckView(true);
        }}
      />

      {/* Share Collection Modal (Choose what to share) */}
      <ShareCollectionModal
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
        collection={collection}
        rootLinks={links}
        allLinks={allSubcollectionLinks}
        subcollections={subcollections}
        onConfirmShare={handleConfirmShareModal}
      />

      {/* Deck Reader Fullscreen Modal */}
      <DeckReaderView
        isOpen={showDeckView}
        links={sortedLinks}
        collection={collection}
        initialIndex={deckInitialIndex}
        onClose={() => setShowDeckView(false)}
        onOpenUrl={onOpenUrl}
        onUpdateLink={onUpdateLink}
        onOpenDetail={(l) => {
          setSelectedDetailLink(l);
        }}
      />
    </div>
  );
};
