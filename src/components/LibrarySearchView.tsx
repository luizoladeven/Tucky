import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Collection, LinkItem, LibraryFilter } from '../types';
import {
  Search,
  X,
  Clock,
  Folder,
  Link2,
  Pin,
  Tag,
  Play,
  Globe,
  ArrowRight,
  Check,
  Image as ImageIcon,
} from 'lucide-react';
import { CollectionCard } from './CollectionCard';
import { LinkDetailModal } from './LinkDetailModal';
import { DeckReaderView } from './DeckReaderView';
import { Paper2DIcon, isPaper2DIconId } from './Paper2DIcons';
import { TuckyMascot } from './TuckyMascot';
import { api } from '../services/api';
import { useI18n } from '../context/I18nContext';
import { triggerHaptic } from '../utils/haptics';
import {
  getIntentionOption,
  getWhenLabel,
  isImageOnlyUrl,
  isVideoLink,
  matchesLinkQuery,
} from '../utils/shareUtils';

interface LibrarySearchViewProps {
  collections: Collection[];
  links: LinkItem[];
  tags: string[];
  onClose: () => void;
  onSelectCollection: (col: Collection) => void;
  onOpenActions: (link: LinkItem) => void;
  onOpenUrl: (url: string) => void;
  onHoldCollection?: (col: Collection, rect: DOMRect) => void;
  onUpdateLink?: (id: string, updates: Partial<LinkItem>) => Promise<void>;
  onRefreshMetadata?: (link: LinkItem) => Promise<void>;
  onDeleteLink?: (link: LinkItem) => void;
  onShareLink?: (link: LinkItem) => void;
  onMoveLink?: (link: LinkItem) => void;
}

export const LibrarySearchView: React.FC<LibrarySearchViewProps> = ({
  collections,
  links,
  tags,
  onClose,
  onSelectCollection,
  onOpenActions,
  onOpenUrl,
  onHoldCollection,
  onUpdateLink,
  onRefreshMetadata,
  onDeleteLink,
  onShareLink,
  onMoveLink,
}) => {
  const { t, country } = useI18n();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<LibraryFilter>('all');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<{links: LinkItem[], collections: Collection[]} | null>(null);
  const [isSearchingBackend, setIsSearchingBackend] = useState(false);
  
  React.useEffect(() => {
    if (!searchQuery.trim() && activeFilter === 'all' && !selectedTag) {
      setSearchResults(null);
      return;
    }
    
    const delayDebounceFn = setTimeout(() => {
      setIsSearchingBackend(true);
      api.searchLibrary(searchQuery.trim(), selectedTag || '', activeFilter === 'pinned' ? 'pinned' : '')
        .then(res => {
          setSearchResults(res || { links: [], collections: [] });
        })
        .catch(() => {
          setSearchResults({ links: [], collections: [] });
        })
        .finally(() => setIsSearchingBackend(false));
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, activeFilter, selectedTag]);
  const [selectedDetailLink, setSelectedDetailLink] = useState<LinkItem | null>(null);
  const [deckLinks, setDeckLinks] = useState<LinkItem[]>([]);
  const [deckInitialIndex, setDeckInitialIndex] = useState(0);
  const [showDeckView, setShowDeckView] = useState(false);

  const openDeckForLink = (targetLink: LinkItem, list: LinkItem[]) => {
    const safeList = list.length > 0 ? list : [targetLink];
    const idx = safeList.findIndex((item) => item.id === targetLink.id);
    setDeckLinks(safeList);
    setDeckInitialIndex(idx >= 0 ? idx : 0);
    setShowDeckView(true);
  };

  const handleSearchCardClick = (link: LinkItem, list: LinkItem[]) => {
    if (isVideoLink(link)) {
      openDeckForLink(link, list);
      return;
    }
    setSelectedDetailLink(link);
  };

  const isBR = country === 'BR';
  const pinnedCount = links.filter((l) => l.isPinned).length;

  // Computed list of tags: ONLY display tags currently present in at least one link
  const allAvailableTags = useMemo(() => {
    const set = new Set<string>();
    (links || []).forEach((l) => {
      (l.tags || []).forEach((t) => {
        const clean = t.trim().toLowerCase().replace(/^#/, '');
        if (clean) set.add(clean);
      });
    });
    return Array.from(set).sort();
  }, [links]);

  // If active selected tag no longer exists in any link, clear it immediately
  useEffect(() => {
    if (selectedTag) {
      const clean = selectedTag.trim().toLowerCase().replace(/^#/, '');
      if (!allAvailableTags.includes(clean)) {
        setSelectedTag(null);
      }
    }
  }, [allAvailableTags, selectedTag]);

  const handleClearTag = (e?: React.SyntheticEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    triggerHaptic(true, 40);
    setSelectedTag(null);
    setActiveFilter('all');
    setSearchResults(null);
  };

  // Count links per tag
  const getTagCount = (tag: string) => {
    const cleanTag = tag.trim().toLowerCase().replace(/^#/, '');
    return links.filter((l) =>
      (l.tags || []).some((t) => t.trim().toLowerCase().replace(/^#/, '') === cleanTag)
    ).length;
  };

  // Helper to find collection name by ID
  const getCollectionName = (collectionId: string) => {
    const col = collections.find((c) => c.id === collectionId);
    return col?.name || (isBR ? 'Sem pasta' : 'Unsorted');
  };

  // Helper for domain and social icons matching Screenshot
  const renderDomainIcon = (link: LinkItem) => {
    if (link.isImageItem || isImageOnlyUrl(link.url)) {
      return <ImageIcon size={13} className="text-neutral-700 shrink-0" strokeWidth={2.3} />;
    }
    const lower = (link.url + ' ' + link.domain).toLowerCase();
    if (lower.includes('instagram.com') || lower.includes('instagr.am')) {
      return (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#E1306C" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
          <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
          <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
        </svg>
      );
    }
    if (lower.includes('youtube.com') || lower.includes('youtu.be')) {
      return (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#FF0000" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
          <path d="M22.54 6.42a2.78 2.78 0 0 0-1.95-1.96C18.88 4 12 4 12 4s-6.88 0-8.59.46a2.78 2.78 0 0 0-1.95 1.96A29 29 0 0 0 1 12a29 29 0 0 0 .46 5.58 2.78 2.78 0 0 0 1.95 1.96C5.12 20 12 20 12 20s6.88 0 8.59-.46a2.78 2.78 0 0 0 1.95-1.96A29 29 0 0 0 23 12a29 29 0 0 0-.46-5.58z"></path>
          <polygon points="9.75 15.02 15.5 12 9.75 8.98 9.75 15.02" fill="currentColor"></polygon>
        </svg>
      );
    }
    if (lower.includes('twitter.com') || lower.includes('x.com')) {
      return (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" className="tucky-x-icon text-black shrink-0">
          <path d="M4 4l11.733 16h4.267l-11.733 -16z" />
          <path d="M4 20l6.768 -6.768m2.46 -2.46l6.772 -6.772" />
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
    return <Globe size={13} className="text-neutral-500 shrink-0" strokeWidth={2.3} />;
  };

  // Helper to format clean domain name
  const formatDomain = (link: LinkItem) => {
    if (link.isImageItem || isImageOnlyUrl(link.url)) return 'Print / Foto';
    const lower = (link.url + ' ' + link.domain).toLowerCase();
    if (lower.includes('instagram.com')) return 'Instagram';
    if (lower.includes('youtube.com') || lower.includes('youtu.be')) return 'YouTube';
    if (lower.includes('tiktok.com')) return 'TikTok';
    if (lower.includes('twitter.com') || lower.includes('x.com')) return 'X / Twitter';
    if (lower.includes('github.com')) return 'GitHub';
    if (link.domain) return link.domain.replace(/^www\./, '');
    return 'Web';
  };

  // Recently saved links sorted by newest first (matching Screenshot)
  const recentlySavedLinks = useMemo(() => {
    return [...links]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 6);
  }, [links]);

  // Filter collections by query
  const filteredCollections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return collections;
    const localMatches = collections.filter(
      (c) => c.name.toLowerCase().includes(q)
    );
    if (!searchResults) return localMatches;
    const seen = new Set(searchResults.collections.map((c) => c.id));
    return [...searchResults.collections, ...localMatches.filter((c) => !seen.has(c.id))];
  }, [collections, searchQuery, searchResults]);

  // Filter links by query, tag, and filter
  const filteredLinks = useMemo(() => {
    const q = searchQuery.trim();
    let source: LinkItem[];
    if (q) {
      const localMatches = links.filter((l) => matchesLinkQuery(l, q));
      if (searchResults && searchResults.links.length > 0) {
        const seen = new Set(searchResults.links.map((l) => l.id));
        source = [...searchResults.links, ...localMatches.filter((l) => !seen.has(l.id))];
      } else {
        source = localMatches;
      }
    } else {
      source = links;
    }

    const seenLinkIds = new Set<string>();
    return source.filter((l) => {
      if (!l?.id || seenLinkIds.has(l.id)) return false;
      seenLinkIds.add(l.id);

      if (selectedTag) {
        const cleanSelected = selectedTag.trim().toLowerCase().replace(/^#/, '');
        const hasTag = (l.tags || []).some(
          (t) => t.trim().toLowerCase().replace(/^#/, '') === cleanSelected
        );
        if (!hasTag) return false;
      } else if (activeFilter === 'tags') {
        if (!l.tags || l.tags.length === 0) return false;
      }

      if (activeFilter === 'pinned' && !l.isPinned) return false;
      return true;
    });
  }, [links, searchQuery, selectedTag, activeFilter, searchResults]);

  const isSearching = searchQuery.trim().length > 0;
  const isDefaultView = !isSearching && activeFilter === 'all' && !selectedTag;

  return (
    <div className="flex-1 flex flex-col pb-24 select-none min-h-screen bg-[#FADCE8]">
      {/* 1. TOP SEARCH BAR WITH CANCEL BUTTON (Matching Screenshot Exactly) */}
      <div className="sticky top-0 z-30 flex items-center gap-3 border-b-2.5 border-black bg-[#FADCE8] px-5 py-3.5 shadow-xs">
        {/* Search Input Box */}
        <div className="relative flex-1 flex items-center rounded-2xl border-2.5 border-black bg-white px-3.5 py-2.5 shadow-[2px_2px_0px_#000000]">
          <Search size={19} strokeWidth={2.5} className="text-black mr-2.5 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isBR ? 'Buscar coleções ou links...' : 'Find collections or links...'}
            className="w-full bg-transparent text-sm font-semibold text-neutral-900 placeholder:text-neutral-400 focus:outline-none"
            autoFocus
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="text-neutral-400 hover:text-black p-1 cursor-pointer transition-colors"
              aria-label="Clear search"
            >
              <X size={17} strokeWidth={2.5} />
            </button>
          )}
        </div>

        {/* Cancel Button */}
        <button
          onClick={onClose}
          className="rounded-xl border-2.5 border-black bg-white px-4 py-2.5 text-xs font-black text-neutral-900 shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] hover:bg-neutral-50 transition-all cursor-pointer"
        >
          {isBR ? 'Cancelar' : 'Cancel'}
        </button>
      </div>

      <div className="px-5 py-4 space-y-6">
        {/* 2. "YOUR LIBRARY" PINK CARD WITH VISIBLE ROSE-PINK MICRO-GLITTER INSIDE */}
        <div className="tucky-library-card relative overflow-hidden rounded-2xl border-2.5 border-black bg-[#F26398] p-4 text-white shadow-[3.5px_3.5px_0px_#000000]">
          {/* Rare internal rose-pink & pearl micro-glitter sparkles (clipped strictly inside the card) */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden z-0" aria-hidden="true">
            <svg className="tucky-pink-glint tucky-pink-glint-1 absolute left-[6%] top-[14%] h-3.5 w-3.5" viewBox="0 0 24 24" fill="none">
              <path d="M12 0.5L14.3 9.7L23.5 12L14.3 14.3L12 23.5L9.7 14.3L0.5 12L9.7 9.7L12 0.5Z" fill="#FFFFFF" />
            </svg>
            <svg className="tucky-pink-glint tucky-pink-glint-2 absolute left-[34%] top-[11%] h-3 w-3" viewBox="0 0 24 24" fill="none">
              <path d="M12 1L14.2 9.8L23 12L14.2 14.2L12 23L9.8 14.2L1 12L9.8 9.8L12 1Z" fill="#FF3D8B" />
            </svg>
            <svg className="tucky-pink-glint tucky-pink-glint-3 absolute left-[57%] top-[16%] h-2.5 w-2.5" viewBox="0 0 24 24" fill="none">
              <path d="M12 1.5L14.2 9.8L22.5 12L14.2 14.2L12 22.5L9.8 14.2L1.5 12L9.8 9.8L12 1.5Z" fill="#FFF0F7" />
            </svg>
            <svg className="tucky-pink-glint tucky-pink-glint-4 absolute right-[9%] top-[15%] h-4 w-4" viewBox="0 0 24 24" fill="none">
              <path d="M12 0.5L14.4 9.6L23.5 12L14.4 14.4L12 23.5L9.6 14.4L0.5 12L9.6 9.6L12 0.5Z" fill="#FFFFFF" />
            </svg>
            <svg className="tucky-pink-glint tucky-pink-glint-2 absolute left-[19%] bottom-[14%] h-3 w-3" viewBox="0 0 24 24" fill="none">
              <path d="M12 1L14.3 9.7L23 12L14.3 14.3L12 23L9.7 14.3L1 12L9.7 9.7L12 1Z" fill="#FF4D94" />
            </svg>
            <svg className="tucky-pink-glint tucky-pink-glint-1 absolute left-[46%] bottom-[12%] h-2.5 w-2.5" viewBox="0 0 24 24" fill="none">
              <path d="M12 1.5L14.2 9.8L22.5 12L14.2 14.2L12 22.5L9.8 14.2L1.5 12L9.8 9.8L12 1.5Z" fill="#FFFFFF" />
            </svg>
            <svg className="tucky-pink-glint tucky-pink-glint-3 absolute right-[24%] bottom-[13%] h-3.5 w-3.5" viewBox="0 0 24 24" fill="none">
              <path d="M12 0.5L14.3 9.7L23.5 12L14.3 14.3L12 23.5L9.7 14.3L0.5 12L9.7 9.7L12 0.5Z" fill="#FF5C9E" />
            </svg>
            <svg className="tucky-pink-glint tucky-pink-glint-4 absolute right-[6%] bottom-[22%] h-2.5 w-2.5" viewBox="0 0 24 24" fill="none">
              <path d="M12 1.5L14.1 9.9L22.5 12L14.1 14.1L12 22.5L9.9 14.1L1.5 12L9.9 9.9L12 1.5Z" fill="#FFF0F7" />
            </svg>

            {/* Micro-glitter dots */}
            <span className="tucky-pink-glint tucky-pink-glint-3 absolute left-[14%] top-[44%] h-1.5 w-1.5 rounded-full bg-white" />
            <span className="tucky-pink-glint tucky-pink-glint-1 absolute left-[28%] top-[28%] h-1.5 w-1.5 rounded-full bg-[#FF3D8B]" />
            <span className="tucky-pink-glint tucky-pink-glint-4 absolute left-[41%] top-[62%] h-1.5 w-1.5 rounded-full bg-[#FFE6F2]" />
            <span className="tucky-pink-glint tucky-pink-glint-2 absolute left-[64%] top-[34%] h-1.5 w-1.5 rounded-full bg-[#FF4D94]" />
            <span className="tucky-pink-glint tucky-pink-glint-1 absolute right-[17%] top-[48%] h-2 w-2 rounded-full bg-white" />
            <span className="tucky-pink-glint tucky-pink-glint-3 absolute left-[8%] bottom-[28%] h-1.5 w-1.5 rounded-full bg-[#FF3D8B]" />
            <span className="tucky-pink-glint tucky-pink-glint-2 absolute left-[54%] bottom-[28%] h-1.5 w-1.5 rounded-full bg-white/95" />
            <span className="tucky-pink-glint tucky-pink-glint-4 absolute right-[32%] top-[20%] h-1.5 w-1.5 rounded-full bg-[#FF6BA8]" />
            <span className="tucky-pink-glint tucky-pink-glint-1 absolute right-[11%] bottom-[44%] h-1.5 w-1.5 rounded-full bg-[#FF3D8B]" />
            <span className="tucky-pink-glint tucky-pink-glint-2 absolute left-[72%] bottom-[16%] h-1.5 w-1.5 rounded-full bg-white" />
          </div>

          {/* Card Label */}
          <div className="relative z-10 text-xs font-black uppercase tracking-wider text-black mb-3">
            {isBR ? 'SUA BIBLIOTECA' : 'YOUR LIBRARY'}
          </div>

          {/* 4 Stat Columns Divided by Vertical Lines */}
          <div className="relative z-10 grid grid-cols-4 divide-x divide-black/35 text-center">
            {/* 1. Collections */}
            <button
              onClick={() => {
                setActiveFilter(activeFilter === 'collections' ? 'all' : 'collections');
                setSelectedTag(null);
              }}
              className={`flex flex-col items-center justify-center py-1 cursor-pointer active:scale-95 transition-transform ${
                activeFilter === 'collections' ? 'opacity-100 font-extrabold' : 'opacity-95'
              }`}
            >
              <Folder size={24} strokeWidth={2.3} className="text-black" />
              <span className="text-2xl font-black text-black leading-tight mt-1">
                {collections.length}
              </span>
              <span className="text-[11px] font-bold text-black/90">
                {isBR ? 'Coleções' : 'Collections'}
              </span>
            </button>

            {/* 2. Links */}
            <button
              onClick={() => {
                setActiveFilter(activeFilter === 'links' ? 'all' : 'links');
                setSelectedTag(null);
              }}
              className={`flex flex-col items-center justify-center py-1 cursor-pointer active:scale-95 transition-transform ${
                activeFilter === 'links' ? 'opacity-100 font-extrabold' : 'opacity-95'
              }`}
            >
              <Link2 size={24} strokeWidth={2.3} className="text-black" />
              <span className="text-2xl font-black text-black leading-tight mt-1">
                {links.length}
              </span>
              <span className="text-[11px] font-bold text-black/90">
                {isBR ? 'Links' : 'Links'}
              </span>
            </button>

            {/* 3. Pinned */}
            <button
              onClick={() => {
                setActiveFilter(activeFilter === 'pinned' ? 'all' : 'pinned');
                setSelectedTag(null);
              }}
              className={`flex flex-col items-center justify-center py-1 cursor-pointer active:scale-95 transition-transform ${
                activeFilter === 'pinned' ? 'opacity-100 font-extrabold' : 'opacity-95'
              }`}
            >
              <Pin size={24} strokeWidth={2.3} className="text-black" />
              <span className="text-2xl font-black text-black leading-tight mt-1">
                {pinnedCount}
              </span>
              <span className="text-[11px] font-bold text-black/90">
                {isBR ? 'Fixados' : 'Pinned'}
              </span>
            </button>

            {/* 4. Tags */}
            <button
              onClick={() => {
                if (activeFilter === 'tags') {
                  handleClearTag();
                } else {
                  triggerHaptic(true, 30);
                  setActiveFilter('tags');
                }
              }}
              className={`flex flex-col items-center justify-center py-1 cursor-pointer active:scale-95 transition-transform ${
                activeFilter === 'tags' ? 'opacity-100 font-extrabold' : 'opacity-95'
              }`}
            >
              <Tag size={24} strokeWidth={2.3} className="text-black" />
              <span className="text-2xl font-black text-black leading-tight mt-1">
                {allAvailableTags.length}
              </span>
              <span className="text-[11px] font-bold text-black/90">
                {isBR ? 'Tags' : 'Tags'}
              </span>
            </button>
          </div>
        </div>

        {/* Selected Tag Active Filter Banner (Only shown outside Browse by Tag to prevent duplicate clear button) */}
        {selectedTag && activeFilter !== 'tags' && (
          <div className="flex items-center justify-between rounded-xl border-2 border-black bg-pink-100 px-3.5 py-2 text-xs font-bold text-black shadow-xs">
            <span>{isBR ? `Filtrando por #${selectedTag}` : `Filtering by #${selectedTag}`}</span>
            <button
              type="button"
              onClick={handleClearTag}
              className="text-neutral-900 hover:text-rose-700 underline font-extrabold cursor-pointer transition-colors px-2 py-1"
            >
              {isBR ? 'Limpar tag' : 'Clear tag'}
            </button>
          </div>
        )}

        {/* Tag Cloud when 'tags' filter is active */}
        {activeFilter === 'tags' && (
          <div className="rounded-2xl border-2.5 border-black bg-white p-4 shadow-[2.5px_2.5px_0px_#000000]">
            <div className="flex items-center justify-between mb-3">
              <div className="text-xs font-black uppercase tracking-wider text-neutral-800">
                {isBR ? 'Navegar por Tags' : 'Browse by Tag'}
              </div>
              {selectedTag && (
                <button
                  type="button"
                  onClick={handleClearTag}
                  className="flex items-center gap-1 text-xs font-black text-rose-600 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-300 rounded-lg px-2.5 py-1 transition-all cursor-pointer touch-manipulation active:scale-95"
                >
                  <X size={13} strokeWidth={2.5} />
                  <span>{isBR ? 'Limpar tag' : 'Clear tag'}</span>
                </button>
              )}
            </div>
            {allAvailableTags.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {allAvailableTags.map((tag, idx) => {
                  const isSelected = selectedTag?.toLowerCase() === tag.toLowerCase();
                  const count = getTagCount(tag);
                  return (
                    <button
                      key={`${tag}-${idx}`}
                      type="button"
                      onClick={() => {
                        if (isSelected) {
                          handleClearTag();
                        } else {
                          triggerHaptic(true, 35);
                          setSelectedTag(tag);
                        }
                      }}
                      className={`tucky-filter-chip flex items-center gap-1.5 rounded-xl border-2 border-black px-3 py-1.5 text-xs font-black shadow-[1.5px_1.5px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] transition-all cursor-pointer ${
                        isSelected
                          ? 'is-active bg-black text-white'
                          : 'bg-white text-neutral-900 hover:bg-neutral-50'
                      }`}
                    >
                      <span>#{tag}</span>
                      <span
                        className={`rounded-full px-1.5 text-[10px] font-bold ${
                          isSelected ? 'bg-white/30 text-white' : 'bg-neutral-200 text-neutral-800'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs font-medium text-neutral-500 py-2">
                {isBR ? 'Nenhuma tag criada ainda. Adicione tags aos seus links para organizar!' : 'No tags created yet. Add tags to your links to organize them!'}
              </p>
            )}
          </div>
        )}

        {/* 3. RECENTLY SAVED SECTION (Matching Screenshot 100%) */}
        {isDefaultView && recentlySavedLinks.length > 0 && (
          <div>
            {/* Header with Clock Icon */}
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-neutral-900 mb-3">
              <Clock size={16} strokeWidth={2.5} className="text-neutral-900" />
              <span>{isBR ? 'SALVOS RECENTEMENTE' : 'RECENTLY SAVED'}</span>
            </div>

            {/* 2-Column Grid matching Screenshot */}
            <div className="grid grid-cols-2 gap-3.5">
              {recentlySavedLinks.map((link) => {
                const isVideo = isVideoLink(link);
                const intentionOpt = getIntentionOption(link.intention);
                const whenText = getWhenLabel(link.when, link.scheduledDate);

                return (
                  <div
                    key={link.id}
                    onClick={() => handleSearchCardClick(link, recentlySavedLinks)}
                    className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border-2.5 border-black bg-white shadow-[2.5px_2.5px_0px_#000000] transition-all hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[4px_4px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_#000000] cursor-pointer select-none"
                  >
                    {/* NEW / NOVO Sticker Badge contained strictly inside card */}
                    {link.isNew && (
                      <span className="absolute top-2.5 left-2.5 z-10 rounded-md border-1.5 border-black bg-[#F26398] px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-white shadow-[1.5px_1.5px_0px_#000000] pointer-events-none select-none">
                        {isBR ? 'NOVO' : 'NEW'}
                      </span>
                    )}

                    {/* Top Thumbnail Container (Aspect 4:3) */}
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-t-[13px] border-b-2.5 border-black bg-neutral-900">
                      {/* Image */}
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
                        <div className="tucky-fallback-thumb flex h-full w-full items-center justify-center bg-[#FADCE8] text-3xl font-black">
                          🔗
                        </div>
                      )}

                      {/* Video Play Button in Center (Matching Screenshot) */}
                      {isVideo && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-black/40 backdrop-blur-xs text-white shadow-md border border-white/40">
                            <Play size={18} className="fill-white text-white translate-x-[1.5px]" />
                          </div>
                        </div>
                      )}

                      {/* Pinned Badge on Top-Right (Matching Screenshot Card 2) */}
                      {link.isPinned && (
                        <div className="absolute top-2 right-2 z-10 flex h-6 w-6 items-center justify-center rounded-md border border-black bg-[#F26398] text-white shadow-[1px_1px_0px_#000000]">
                          <Pin size={11} strokeWidth={2.5} className="fill-black text-black" />
                        </div>
                      )}

                      {link.paperSticker && isPaper2DIconId(link.paperSticker) && (
                        <div className={`absolute z-10 pointer-events-none select-none ${link.isPinned ? 'top-9 right-1.5' : 'top-1.5 right-1.5'}`}>
                          <Paper2DIcon id={link.paperSticker} size={24} />
                        </div>
                      )}

                      {/* Collection Pill on Bottom-Left of Thumbnail (e.g. Unsorted) */}
                      <div className="tucky-thumb-badge absolute bottom-2 left-2 z-10 rounded-md border border-black bg-white/90 backdrop-blur-xs px-2 py-0.5 text-[9px] font-bold text-black shadow-xs max-w-[80%] truncate">
                        {getCollectionName(link.collectionId)}
                      </div>
                    </div>

                    {/* Bottom Card Content */}
                    <div className="p-2.5 flex flex-col justify-between min-h-[64px]">
                      {/* Title */}
                      <h4 className="text-xs font-black text-neutral-900 group-hover:text-black line-clamp-2 leading-tight">
                        {link.title}
                      </h4>

                      {/* Intention & When */}
                      <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] font-bold text-neutral-600">
                        <span className="truncate">{intentionOpt.shortLabel} · {whenText}</span>
                        {link.status === 'fiz' && (
                          <span className="inline-flex items-center gap-0.5 font-black text-emerald-700">
                            <Check size={10} strokeWidth={3} /> Fiz
                          </span>
                        )}
                      </div>

                      {/* Domain and Favicon Row (Matching Screenshot: Instagram icon + Instagram) */}
                      <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-neutral-600">
                        {renderDomainIcon(link)}
                        <span className="truncate">{formatDomain(link)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 4. PROMPT WHEN SEARCH QUERY IS EMPTY (Matching Screenshot Exactly) */}
        {isDefaultView && (
          <div className="flex flex-col items-center justify-center text-center py-12 px-4">
            <Search size={54} strokeWidth={2.4} className="text-neutral-900 stroke-[2.4]" />
            <p className="mt-3 text-sm font-bold text-neutral-500">
              {isBR ? 'Digite algo para pesquisar...' : 'Type something to search...'}
            </p>
          </div>
        )}

        {/* 5. ACTIVE SEARCH RESULTS OR FILTERED VIEW */}
        {(!isDefaultView || isSearching) && (
          <div className="space-y-6">
            {/* Filter Pills (All / Links / Collections / Pinned) */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              <button
                onClick={() => setActiveFilter('all')}
                className={`tucky-filter-chip rounded-xl border-2 border-black px-3 py-1 text-xs font-black transition-all cursor-pointer ${
                  activeFilter === 'all'
                    ? 'is-active bg-black text-white shadow-none'
                    : 'bg-white text-black shadow-[1.5px_1.5px_0px_#000000]'
                }`}
              >
                {isBR ? 'Tudo' : 'All'}
              </button>

              <button
                onClick={() => setActiveFilter('links')}
                className={`tucky-filter-chip rounded-xl border-2 border-black px-3 py-1 text-xs font-black transition-all cursor-pointer ${
                  activeFilter === 'links'
                    ? 'is-active bg-black text-white shadow-none'
                    : 'bg-white text-black shadow-[1.5px_1.5px_0px_#000000]'
                }`}
              >
                {isBR ? `Links (${filteredLinks.length})` : `Links (${filteredLinks.length})`}
              </button>

              <button
                onClick={() => setActiveFilter('collections')}
                className={`tucky-filter-chip rounded-xl border-2 border-black px-3 py-1 text-xs font-black transition-all cursor-pointer ${
                  activeFilter === 'collections'
                    ? 'is-active bg-black text-white shadow-none'
                    : 'bg-white text-black shadow-[1.5px_1.5px_0px_#000000]'
                }`}
              >
                {isBR
                  ? `Coleções (${filteredCollections.length})`
                  : `Collections (${filteredCollections.length})`}
              </button>

              <button
                onClick={() => setActiveFilter('pinned')}
                className={`tucky-filter-chip rounded-xl border-2 border-black px-3 py-1 text-xs font-black transition-all cursor-pointer ${
                  activeFilter === 'pinned'
                    ? 'is-active bg-black text-white shadow-none'
                    : 'bg-white text-black shadow-[1.5px_1.5px_0px_#000000]'
                }`}
              >
                {isBR ? 'Fixados' : 'Pinned'}
              </button>

              <button
                onClick={() => {
                  if (activeFilter === 'tags') {
                    handleClearTag();
                  } else {
                    triggerHaptic(true, 30);
                    setActiveFilter('tags');
                  }
                }}
                className={`tucky-filter-chip rounded-xl border-2 border-black px-3 py-1 text-xs font-black transition-all cursor-pointer ${
                  activeFilter === 'tags'
                    ? 'is-active bg-black text-white shadow-none'
                    : 'bg-white text-black shadow-[1.5px_1.5px_0px_#000000]'
                }`}
              >
                {isBR ? `Tags (${allAvailableTags.length})` : `Tags (${allAvailableTags.length})`}
              </button>
            </div>

            {/* Matching Collections Section */}
            {(activeFilter === 'all' || activeFilter === 'collections') && !selectedTag && filteredCollections.length > 0 && (
              <div>
                <div className="text-xs font-black uppercase tracking-wider text-neutral-900 mb-3">
                  {isBR
                    ? `Coleções (${filteredCollections.length})`
                    : `Collections (${filteredCollections.length})`}
                </div>
                <div className="grid grid-cols-2 gap-3.5">
                  {filteredCollections.map((col) => (
                    <CollectionCard
                      key={col.id}
                      collection={col}
                      linkCount={links.filter((l) => l.collectionId === col.id).length}
                      onClick={() => onSelectCollection(col)}
                      onHold={onHoldCollection}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Matching Links Section */}
            {(activeFilter === 'all' || activeFilter === 'links' || activeFilter === 'pinned' || activeFilter === 'tags' || selectedTag) && (
              <div>
                <div className="text-xs font-black uppercase tracking-wider text-neutral-900 mb-3">
                  {selectedTag
                    ? (isBR ? `Links com #${selectedTag} (${filteredLinks.length})` : `Links tagged #${selectedTag} (${filteredLinks.length})`)
                    : activeFilter === 'tags'
                    ? (isBR ? `Todos os links com tags (${filteredLinks.length})` : `All tagged links (${filteredLinks.length})`)
                    : (isBR ? `Links (${filteredLinks.length})` : `Links (${filteredLinks.length})`)}
                </div>

                {filteredLinks.length > 0 ? (
                  <div className="grid grid-cols-2 gap-3.5">
                    {filteredLinks.map((link) => {
                      const isVideo = isVideoLink(link);
                      const intentionOpt = getIntentionOption(link.intention);
                      const whenText = getWhenLabel(link.when, link.scheduledDate);

                      return (
                        <div
                          key={link.id}
                          onClick={() => handleSearchCardClick(link, filteredLinks)}
                          className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border-2.5 border-black bg-white shadow-[2.5px_2.5px_0px_#000000] transition-all hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[4px_4px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_#000000] cursor-pointer select-none"
                        >
                          {/* NEW / NOVO Sticker Badge contained strictly inside card */}
                          {link.isNew && (
                            <span className="absolute top-2.5 left-2.5 z-10 rounded-md border-1.5 border-black bg-[#F26398] px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-white shadow-[1.5px_1.5px_0px_#000000] pointer-events-none select-none">
                              {isBR ? 'NOVO' : 'NEW'}
                            </span>
                          )}

                          {/* Thumbnail */}
                          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-t-[13px] border-b-2.5 border-black bg-neutral-900">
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
                              <div className="tucky-fallback-thumb flex h-full w-full items-center justify-center bg-[#FADCE8] text-3xl font-black">
                                🔗
                              </div>
                            )}

                            {isVideo && (
                              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-black/40 backdrop-blur-xs text-white shadow-md border border-white/40">
                                  <Play size={18} className="fill-white text-white translate-x-[1.5px]" />
                                </div>
                              </div>
                            )}

                            {link.isPinned && (
                              <div className="absolute top-2 right-2 z-10 flex h-6 w-6 items-center justify-center rounded-md border border-black bg-[#F26398] text-white shadow-[1px_1px_0px_#000000]">
                                <Pin size={11} strokeWidth={2.5} className="fill-black text-black" />
                              </div>
                            )}

                            {link.paperSticker && isPaper2DIconId(link.paperSticker) && (
                              <div className={`absolute z-10 pointer-events-none select-none ${link.isPinned ? 'top-9 right-1.5' : 'top-1.5 right-1.5'}`}>
                                <Paper2DIcon id={link.paperSticker} size={24} />
                              </div>
                            )}

                            <div className="tucky-thumb-badge absolute bottom-2 left-2 z-10 rounded-md border border-black bg-white/90 backdrop-blur-xs px-2 py-0.5 text-[9px] font-bold text-black shadow-xs max-w-[80%] truncate">
                              {getCollectionName(link.collectionId)}
                            </div>
                          </div>

                          {/* Body */}
                          <div className="p-2.5 flex flex-col justify-between min-h-[64px]">
                            <h4 className="text-xs font-black text-neutral-900 group-hover:text-black line-clamp-2 leading-tight">
                              {link.title}
                            </h4>

                            <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] font-bold text-neutral-600">
                              <span className="truncate">{intentionOpt.shortLabel} · {whenText}</span>
                              {link.status === 'fiz' && (
                                <span className="inline-flex items-center gap-0.5 font-black text-emerald-700">
                                  <Check size={10} strokeWidth={3} /> Fiz
                                </span>
                              )}
                            </div>

                            {link.intentionNote && (
                              <p className="mt-0.5 text-[10px] font-medium text-neutral-500 line-clamp-1">
                                “{link.intentionNote}”
                              </p>
                            )}

                            {link.tags && link.tags.length > 0 && (
                              <div className="mt-1 flex flex-wrap gap-1">
                                {link.tags.slice(0, 2).map((t, idx) => {
                                  const clean = t.trim().toLowerCase().replace(/^#/, '');
                                  return (
                                    <button
                                      key={`${t}-${idx}`}
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedTag(clean);
                                        setActiveFilter('tags');
                                      }}
                                      className="rounded-md border border-black/20 bg-pink-50 px-1.5 py-0.2 text-[9px] font-bold text-neutral-800 hover:bg-[#F26398] transition-colors cursor-pointer"
                                    >
                                      #{clean}
                                    </button>
                                  );
                                })}
                              </div>
                            )}

                            <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-neutral-600">
                              {renderDomainIcon(link)}
                              <span className="truncate">{formatDomain(link)}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-2xl border-2.5 border-dashed border-neutral-300 p-8 text-center bg-white">
                    <TuckyMascot size={52} className="mx-auto mb-3" withShadow />
                    <h4 className="text-sm font-black text-neutral-900">
                      {isBR ? 'Nenhum resultado encontrado' : 'No results found'}
                    </h4>
                    <p className="mt-1 text-xs text-neutral-500 max-w-xs mx-auto">
                      {selectedTag
                        ? (isBR ? `Nenhum link encontrado com a tag #${selectedTag}.` : `No links found tagged #${selectedTag}.`)
                        : searchQuery.trim()
                        ? (isBR ? `Não encontramos resultados para "${searchQuery}". Tente outro termo.` : `No items matched "${searchQuery}". Try searching with different keywords.`)
                        : (isBR ? 'Nenhum item encontrado nesta categoria.' : 'No items found in this section.')}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Link Detail Modal for full preview and actions */}
      <LinkDetailModal
        link={selectedDetailLink}
        isOpen={selectedDetailLink !== null}
        collectionName={selectedDetailLink ? getCollectionName(selectedDetailLink.collectionId) : ''}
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
            await onRefreshMetadata(l);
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
        onPlayInDeck={(l) => openDeckForLink(l, filteredLinks.length > 0 ? filteredLinks : recentlySavedLinks)}
      />

      {/* Fullscreen Video / Deck Reader */}
      <DeckReaderView
        isOpen={showDeckView}
        links={deckLinks}
        collection={
          collections.find((c) => c.id === (deckLinks[deckInitialIndex]?.collectionId || '')) || {
            id: 'search',
            name: isBR ? 'Busca' : 'Search',
            color: '#F26398',
            icon: 'search',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          }
        }
        initialIndex={deckInitialIndex}
        onClose={() => setShowDeckView(false)}
        onOpenUrl={onOpenUrl}
        onUpdateLink={onUpdateLink}
        onOpenDetail={(l) => setSelectedDetailLink(l)}
      />
    </div>
  );
};
