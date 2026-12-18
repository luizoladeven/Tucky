import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  ArrowLeft,
  Plus,
  Search,
  Pin,
  Trash2,
  ArrowUpDown,
  X,
  Copy,
  MoreHorizontal,
  LayoutTemplate,
  Feather,
  CheckSquare,
} from 'lucide-react';
import { NoteItem } from '../../types';
import { useI18n } from '../../context/I18nContext';
import { resolveNoteBannerUrl } from './notesBanners';
import { useNotesCatalog } from './notesCatalogStore';
import { getNoteFont } from './notesThemes';
import { findStickerById } from './notesStickers';
import { NOTE_TEMPLATES, NoteTemplateDefinition } from './notesTemplates';
import { CoquetteBowAccent } from '../../components/DuotoneIcons';

interface NotesLibraryViewProps {
  notes: NoteItem[];
  isLoading: boolean;
  error: string | null;
  searchQuery: string;
  sortBy: 'updated' | 'created' | 'alpha';
  isBR?: boolean;
  onBack: () => void;
  onSearchChange: (q: string) => void;
  onSortChange: (sort: 'updated' | 'created' | 'alpha') => void;
  onCreateBlankNote: (presetMood?: string) => void;
  onCreateFromTemplate: (template: NoteTemplateDefinition) => void;
  onOpenNote: (note: NoteItem) => void;
  onTogglePin: (note: NoteItem) => void;
  onDuplicateNote?: (note: NoteItem) => void;
  onDeleteNote: (noteId: string) => Promise<void>;
  onRetry: () => void;
}

type DiaryFilterTab = 'all' | 'pinned' | 'banner';

const QUICK_MOOD_STARTERS = [
  { id: 'Radiante', labelPt: 'Radiante', labelEn: 'Radiant', swatch: '#FFD1E3', dot: '#E04382' },
  { id: 'Calma', labelPt: 'Calma', labelEn: 'Calm', swatch: '#EFE6D5', dot: '#8D7355' },
  { id: 'Inspirada', labelPt: 'Inspirada', labelEn: 'Inspired', swatch: '#F5DBEA', dot: '#C23872' },
  { id: 'Criativa', labelPt: 'Criativa', labelEn: 'Creative', swatch: '#DFEFE3', dot: '#3D6B4A' },
  { id: 'Nostálgica', labelPt: 'Nostálgica', labelEn: 'Nostalgic', swatch: '#F4E5D2', dot: '#9A6B44' },
  { id: 'Grata', labelPt: 'Grata', labelEn: 'Grateful', swatch: '#FFF0C2', dot: '#C98A08' },
];

function formatShortDate(iso: string, isBR: boolean): string {
  try {
    return new Intl.DateTimeFormat(isBR ? 'pt-BR' : 'en-US', {
      day: '2-digit',
      month: 'short',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

function extractNotePreview(note: NoteItem, isBR: boolean): { text: string; checklistSummary: string | null } {
  const blocks = Array.isArray(note.contentBlocks) ? note.contentBlocks : [];
  const checklists = blocks.filter((b) => b.type === 'checklist' && (b.text || '').trim().length > 0);
  const doneCount = checklists.filter((b) => b.checked).length;
  const checklistSummary =
    checklists.length > 0 ? `${doneCount}/${checklists.length}` : null;

  const textParts: string[] = [];
  if (note.subtitle && note.subtitle.trim()) {
    textParts.push(note.subtitle.trim());
  }
  for (const blk of blocks) {
    if (textParts.length >= 2) break;
    const raw = (blk.text || '').trim();
    if (!raw) continue;
    if (blk.type === 'checklist') {
      textParts.push(`${blk.checked ? '✓' : '○'} ${raw}`);
    } else if (blk.type === 'quote') {
      textParts.push(`“${raw}”`);
    } else if (blk.type !== 'divider') {
      textParts.push(raw);
    }
  }

  const combined = textParts.join(' · ').trim();
  return {
    text: combined || (isBR ? 'Toque para começar a escrever...' : 'Tap to start writing...'),
    checklistSummary,
  };
}

export const NotesLibraryView: React.FC<NotesLibraryViewProps> = ({
  notes,
  isLoading,
  error,
  searchQuery,
  sortBy,
  onBack,
  onSearchChange,
  onSortChange,
  onCreateBlankNote,
  onCreateFromTemplate,
  onOpenNote,
  onTogglePin,
  onDuplicateNote,
  onDeleteNote,
  onRetry,
}) => {
  const { locale } = useI18n();
  const isBR = locale === 'pt-BR';
  const { getTheme, banners } = useNotesCatalog();

  const [showSearchBar, setShowSearchBar] = useState(false);
  const [showTemplatesDrawer, setShowTemplatesDrawer] = useState(false);
  const [activeTab, setActiveTab] = useState<DiaryFilterTab>('all');
  const [openMenuNoteId, setOpenMenuNoteId] = useState<string | null>(null);
  const [confirmDeleteNote, setConfirmDeleteNote] = useState<NoteItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressTriggeredRef = useRef(false);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);

  const clearLongPressTimer = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearLongPressTimer();
  }, []);

  useEffect(() => {
    if (!openMenuNoteId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenuNoteId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openMenuNoteId]);

  const pinnedCount = useMemo(() => notes.filter((n) => n.isPinned).length, [notes]);
  const withBannerCount = useMemo(
    () => notes.filter((n) => Boolean(resolveNoteBannerUrl(n.banner, banners))).length,
    [notes, banners]
  );

  const filteredNotes = useMemo(() => {
    const base =
      activeTab === 'pinned'
        ? notes.filter((n) => n.isPinned)
        : activeTab === 'banner'
        ? notes.filter((n) => Boolean(resolveNoteBannerUrl(n.banner, banners)))
        : notes;

    // Keep pinned notes first when viewing all
    if (activeTab === 'all') {
      const pinned = base.filter((n) => n.isPinned);
      const rest = base.filter((n) => !n.isPinned);
      return [...pinned, ...rest];
    }
    return base;
  }, [notes, activeTab, banners]);

  const handleConfirmDelete = async () => {
    if (!confirmDeleteNote) return;
    setIsDeleting(true);
    try {
      await onDeleteNote(confirmDeleteNote.id);
      setConfirmDeleteNote(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCardPointerDown = (e: React.PointerEvent<HTMLElement>, noteId: string) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if ((e.target as HTMLElement)?.closest('[data-card-action="true"]')) return;
    clearLongPressTimer();
    longPressTriggeredRef.current = false;
    pointerStartRef.current = { x: e.clientX, y: e.clientY };

    longPressTimerRef.current = setTimeout(() => {
      longPressTriggeredRef.current = true;
      setOpenMenuNoteId(noteId);
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(16);
        } catch {}
      }
    }, 420);
  };

  const handleCardPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!pointerStartRef.current || !longPressTimerRef.current) return;
    const dx = Math.abs(e.clientX - pointerStartRef.current.x);
    const dy = Math.abs(e.clientY - pointerStartRef.current.y);
    if (dx > 10 || dy > 10) {
      clearLongPressTimer();
      pointerStartRef.current = null;
    }
  };

  const handleCardPointerEnd = () => {
    clearLongPressTimer();
    pointerStartRef.current = null;
  };

  const renderDiaryCard = (note: NoteItem) => {
    const theme = getTheme(note.themeId);
    const titleFont = getNoteFont(note.fontConfig?.titleFont || theme.defaultTitleFont);
    const coverSticker = findStickerById(note.coverIcon || note.stickers?.[0]?.stickerId);
    const bannerUrl = resolveNoteBannerUrl(note.banner, banners);
    const preview = extractNotePreview(note, isBR);
    const shortDate = note.noteDate?.trim() || formatShortDate(note.updatedAt, isBR);
    const menuOpen = openMenuNoteId === note.id;

    return (
      <article
        key={note.id}
        onPointerDown={(e) => handleCardPointerDown(e, note.id)}
        onPointerMove={handleCardPointerMove}
        onPointerUp={handleCardPointerEnd}
        onPointerCancel={handleCardPointerEnd}
        onContextMenu={(e) => {
          e.preventDefault();
          setOpenMenuNoteId(note.id);
        }}
        onClick={(e) => {
          if ((e.target as HTMLElement)?.closest('[data-card-action="true"]')) return;
          if (longPressTriggeredRef.current) {
            longPressTriggeredRef.current = false;
            return;
          }
          if (openMenuNoteId) {
            setOpenMenuNoteId(null);
            return;
          }
          onOpenNote(note);
        }}
        className={`group relative flex flex-col rounded-2xl border-2 border-black bg-white shadow-[3px_3px_0px_#000000] transition-all duration-150 hover:-translate-y-0.5 active:translate-x-[1px] active:translate-y-[1px] cursor-pointer select-none ${
          menuOpen ? 'z-30 ring-2 ring-[#F26398]' : ''
        }`}
      >
        {/* Sleek Compact Mini Banner Header (Uses user's note banner without wasting vertical space) */}
        <div
          className="relative h-14 sm:h-16 w-full overflow-hidden rounded-t-[13px] border-b border-black/10 shrink-0"
          style={{
            background: bannerUrl
              ? theme.cardSurface
              : `linear-gradient(135deg, ${theme.cardSurface} 0%, ${theme.accent}33 100%)`,
          }}
        >
          {bannerUrl ? (
            <>
              <img
                src={bannerUrl}
                alt={note.title || (isBR ? 'Banner da nota' : 'Note banner')}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/30 via-black/5 to-transparent"
                aria-hidden="true"
              />
            </>
          ) : (
            <div
              className="pointer-events-none absolute inset-0 opacity-45"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(180deg, transparent 0px, transparent 13px, rgba(0,0,0,0.06) 13px, rgba(0,0,0,0.06) 14px)',
              }}
              aria-hidden="true"
            />
          )}

          {/* Top-right Pinned Bookmark Indicator */}
          {note.isPinned && (
            <span
              className="absolute right-2 top-2 inline-flex h-6 w-6 items-center justify-center rounded-full border border-black/25 bg-white/90 text-[#E04382] shadow-xs backdrop-blur-xs"
              title={isBR ? 'Fixada' : 'Pinned'}
            >
              <Pin size={11} strokeWidth={2.6} className="fill-current" />
            </span>
          )}

          {/* Cover Sticker Tucked Gracefully in Banner Bottom-Left Corner */}
          {coverSticker && (
            <div className="pointer-events-none absolute bottom-1 left-2 flex h-7 w-7 items-center justify-center rounded-lg bg-white/88 shadow-xs backdrop-blur-xs p-0.5">
              {coverSticker.renderSvg(20)}
            </div>
          )}
        </div>

        {/* Compact Card Content Body */}
        <div className="flex flex-1 flex-col justify-between p-3">
          <div>
            <h3
              className="line-clamp-2 text-[14px] sm:text-[15px] font-black leading-snug text-neutral-900"
              style={{ fontFamily: titleFont.cssFamily }}
            >
              {note.title?.trim() || (isBR ? 'Página sem título' : 'Untitled page')}
            </h3>

            <p className="mt-1 line-clamp-2 text-[11.5px] font-medium leading-relaxed text-neutral-600">
              {preview.text}
            </p>
          </div>

          {/* Unboxed Clean Typographic Footer + Quick Action Menu */}
          <div className="mt-2.5 pt-2 border-t border-black/10 flex items-center justify-between gap-1">
            <div className="min-w-0 flex items-center gap-1.5 text-[10.5px] font-semibold text-neutral-500 truncate tabular-nums">
              <span className="truncate">{shortDate}</span>
              {note.mood && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="truncate text-neutral-700 font-bold">{note.mood}</span>
                </>
              )}
              {preview.checklistSummary && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-0.5 shrink-0 text-neutral-700">
                    <CheckSquare size={10} />
                    {preview.checklistSummary}
                  </span>
                </>
              )}
            </div>

            <div className="relative shrink-0" data-card-action="true">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenMenuNoteId((prev) => (prev === note.id ? null : note.id));
                }}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 cursor-pointer transition-colors"
                aria-label={isBR ? 'Opções da nota' : 'Note options'}
              >
                <MoreHorizontal size={15} />
              </button>

              {menuOpen && (
                <div
                  className="absolute right-0 bottom-full mb-1.5 z-40 w-40 rounded-2xl border-2 border-black bg-white p-1 shadow-[3px_3px_0px_#000000]"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenuNoteId(null);
                      onTogglePin(note);
                    }}
                    className="flex min-h-[38px] w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs font-bold text-neutral-900 hover:bg-neutral-100 cursor-pointer"
                  >
                    <Pin size={13} className={note.isPinned ? 'text-[#E04382]' : ''} />
                    <span>{note.isPinned ? (isBR ? 'Desafixar' : 'Unpin') : (isBR ? 'Fixar' : 'Pin')}</span>
                  </button>
                  {onDuplicateNote && (
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenuNoteId(null);
                        onDuplicateNote(note);
                      }}
                      className="flex min-h-[38px] w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs font-bold text-neutral-900 hover:bg-neutral-100 cursor-pointer"
                    >
                      <Copy size={13} />
                      <span>{isBR ? 'Duplicar' : 'Duplicate'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenuNoteId(null);
                      setConfirmDeleteNote(note);
                    }}
                    className="flex min-h-[38px] w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs font-bold text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 size={13} />
                    <span>{isBR ? 'Excluir' : 'Delete'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div
      className="flex-1 flex flex-col min-h-screen select-none"
      onClick={() => {
        if (openMenuNoteId) setOpenMenuNoteId(null);
      }}
    >
      {/* Clean Top Bar */}
      <header className="px-4 sm:px-6 pt-5 pb-3">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-black bg-white text-neutral-900 shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer"
            aria-label={isBR ? 'Voltar' : 'Back'}
          >
            <ArrowLeft size={19} strokeWidth={2.5} />
          </button>

          <div className="min-w-0 flex-1 text-center px-1">
            <div className="inline-flex items-center justify-center gap-1.5">
              <CoquetteBowAccent size={16} className="text-[#E04382] shrink-0" />
              <h1 className="truncate text-base sm:text-lg font-black tracking-tight text-neutral-900">
                {isBR ? 'Tucky Diário' : 'Tucky Journal'}
              </h1>
            </div>
            <p className="truncate text-[11px] font-semibold text-neutral-500 tabular-nums">
              {notes.length}{' '}
              {notes.length === 1
                ? isBR
                  ? 'página guardada'
                  : 'saved page'
                : isBR
                ? 'páginas guardadas'
                : 'saved pages'}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowSearchBar((s) => !s)}
              className={`flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-black shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-pointer transition-colors ${
                showSearchBar ? 'bg-black text-white' : 'bg-white text-neutral-900'
              }`}
              aria-label={isBR ? 'Buscar no diário' : 'Search journal'}
              title={isBR ? 'Buscar' : 'Search'}
            >
              <Search size={17} strokeWidth={2.5} />
            </button>

            <button
              type="button"
              onClick={() => setShowTemplatesDrawer(true)}
              className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-black bg-white text-neutral-900 shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-pointer hover:bg-neutral-50"
              aria-label={isBR ? 'Modelos prontos' : 'Templates'}
              title={isBR ? 'Modelos (12)' : 'Templates (12)'}
            >
              <LayoutTemplate size={17} strokeWidth={2.3} />
            </button>

            <button
              type="button"
              onClick={() => onCreateBlankNote()}
              className="flex h-11 items-center gap-1.5 rounded-2xl border-2 border-black bg-[#FFC629] px-3.5 text-xs font-black text-black shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none hover:bg-[#FFD54A] cursor-pointer whitespace-nowrap shrink-0"
              aria-label={isBR ? 'Escrever nota' : 'New note'}
            >
              <Plus size={17} strokeWidth={2.8} />
              <span className="hidden sm:inline">{isBR ? 'Escrever' : 'Write'}</span>
            </button>
          </div>
        </div>

        {/* Collapsible Search & Sort Bar */}
        {showSearchBar && (
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={isBR ? 'Buscar por título, texto ou humor...' : 'Search by title, text or mood...'}
                className="w-full rounded-xl border-2 border-black bg-white py-2.5 pl-9 pr-9 text-xs font-semibold text-neutral-900 focus:outline-none"
                autoFocus
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 cursor-pointer"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <ArrowUpDown size={14} className="text-neutral-500 shrink-0" />
              <select
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value as 'updated' | 'created' | 'alpha')}
                className="rounded-xl border-2 border-black bg-white px-2.5 py-2.5 text-xs font-bold text-neutral-800 cursor-pointer"
              >
                <option value="updated">{isBR ? 'Editadas recentemente' : 'Recently edited'}</option>
                <option value="created">{isBR ? 'Criadas recentemente' : 'Recently created'}</option>
                <option value="alpha">{isBR ? 'Ordem alfabética (A–Z)' : 'Alphabetical (A–Z)'}</option>
              </select>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <div className="flex-1 px-4 sm:px-6 pb-20 space-y-4">
        {/* Daily Diary Mood Quick-Start Strip ("Better than Stock Notes") */}
        <section className="rounded-2xl border-2 border-black bg-white/90 p-3 shadow-[2.5px_2.5px_0px_#000000]">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Feather size={14} className="text-[#E04382] shrink-0" strokeWidth={2.4} />
              <span className="truncate text-xs font-black text-neutral-900">
                {isBR ? 'Como você está hoje? Comece uma página:' : 'How are you feeling today? Start a page:'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowTemplatesDrawer(true)}
              className="shrink-0 text-[11px] font-black text-[#D82E6F] hover:underline cursor-pointer whitespace-nowrap"
            >
              {isBR ? 'Ver modelos' : 'Templates'}
            </button>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {QUICK_MOOD_STARTERS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onCreateBlankNote(m.id)}
                style={{ backgroundColor: m.swatch }}
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl border-1.5 border-black px-2.5 py-1 text-[11.5px] font-black text-neutral-900 shadow-[1.5px_1.5px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none hover:brightness-97 transition-all cursor-pointer whitespace-nowrap"
              >
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: m.dot }}
                  aria-hidden="true"
                />
                <span>{isBR ? m.labelPt : m.labelEn}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Segmented Filter Tabs */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className={`min-h-[36px] rounded-xl border-2 border-black px-3 py-1 text-xs font-black transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'all'
                  ? 'bg-black text-white'
                  : 'bg-white text-neutral-800 shadow-[1.5px_1.5px_0px_#000000]'
              }`}
            >
              {isBR ? 'Todas' : 'All'} ({notes.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('pinned')}
              className={`min-h-[36px] rounded-xl border-2 border-black px-3 py-1 text-xs font-black transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'pinned'
                  ? 'bg-black text-white'
                  : 'bg-white text-neutral-800 shadow-[1.5px_1.5px_0px_#000000]'
              }`}
            >
              {isBR ? 'Fixadas' : 'Pinned'} ({pinnedCount})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('banner')}
              className={`min-h-[36px] rounded-xl border-2 border-black px-3 py-1 text-xs font-black transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'banner'
                  ? 'bg-black text-white'
                  : 'bg-white text-neutral-800 shadow-[1.5px_1.5px_0px_#000000]'
              }`}
            >
              {isBR ? 'Com Banner' : 'With Banner'} ({withBannerCount})
            </button>
          </div>
        </div>

        {/* Loading / Error / Empty / Compact 2-Column Diary Grid */}
        {isLoading && notes.length === 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="h-44 rounded-2xl border-2 border-black/15 bg-white/75 animate-pulse"
              />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-3xl border-2 border-rose-300 bg-rose-50 p-6 text-center">
            <p className="text-sm font-bold text-rose-800">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-3 rounded-xl border-2 border-black bg-[#FFC629] px-4 py-2 text-xs font-black text-black cursor-pointer"
            >
              {isBR ? 'Tentar novamente' : 'Retry'}
            </button>
          </div>
        ) : filteredNotes.length === 0 ? (
          <div className="rounded-3xl border-2.5 border-black bg-white p-7 text-center shadow-[4px_4px_0px_#000000]">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-black bg-[#FFE1EE] text-[#D82E6F] shadow-[2px_2px_0px_#000000]">
              <Feather size={26} strokeWidth={2.2} />
            </div>
            <h2 className="mt-4 text-lg font-black text-neutral-900">
              {searchQuery
                ? isBR
                  ? 'Nenhuma página encontrada'
                  : 'No matching pages'
                : activeTab === 'pinned'
                ? isBR
                  ? 'Nenhuma página fixada ainda'
                  : 'No pinned pages yet'
                : isBR
                ? 'Seu diário fofo está te esperando'
                : 'Your cute diary is waiting'}
            </h2>
            <p className="mt-1.5 mx-auto max-w-xs text-xs font-semibold leading-relaxed text-neutral-600">
              {searchQuery
                ? isBR
                  ? 'Tente outro termo na busca ou limpe o filtro.'
                  : 'Try another keyword or clear your search filter.'
                : isBR
                ? 'Crie uma anotação com mini banner personalizado, adesivos de papel e seu humor do dia.'
                : 'Write a note with a custom mini banner, paper stickers, and your daily mood.'}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => onCreateBlankNote()}
                className="flex min-h-[44px] items-center gap-2 rounded-2xl border-2 border-black bg-[#FFC629] px-5 py-2.5 text-xs font-black text-black shadow-[3px_3px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] cursor-pointer"
              >
                <Plus size={16} strokeWidth={2.8} />
                <span>{isBR ? 'Escrever primeira página' : 'Write first page'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowTemplatesDrawer(true)}
                className="flex min-h-[44px] items-center gap-2 rounded-2xl border-2 border-black bg-white px-5 py-2.5 text-xs font-black text-neutral-900 shadow-[3px_3px_0px_#000000] hover:bg-neutral-50 cursor-pointer"
              >
                <LayoutTemplate size={16} />
                <span>{isBR ? 'Explorar modelos' : 'Browse templates'}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {filteredNotes.map((note) => renderDiaryCard(note))}
          </div>
        )}
      </div>

      {/* Templates Gallery Sheet */}
      {showTemplatesDrawer && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 sm:items-center sm:p-4"
          onClick={() => setShowTemplatesDrawer(false)}
        >
          <div
            className="tucky-notes-surface flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border-2 border-black bg-[#FAF6EE] sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto my-2 h-1.5 w-10 rounded-full bg-black/20 sm:hidden" />
            <div className="flex items-center justify-between border-b border-black/10 px-5 py-3.5">
              <div>
                <h3 className="text-base font-black text-neutral-900">
                  {isBR ? 'Modelos Prontos do Tucky Diário' : 'Tucky Journal Templates'}
                </h3>
                <p className="text-xs font-semibold text-neutral-500">
                  {isBR ? 'Escolha um modelo totalmente editável para começar' : 'Pick any customizable template to start'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowTemplatesDrawer(false)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-black/15 bg-white text-neutral-800 cursor-pointer"
                aria-label={isBR ? 'Fechar' : 'Close'}
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid flex-1 grid-cols-1 gap-3 overflow-y-auto p-4 sm:grid-cols-2">
              {NOTE_TEMPLATES.map((tpl) => {
                const tplTheme = getTheme(tpl.themeId);
                const bannerUrl = resolveNoteBannerUrl(tpl.banner, banners);
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      setShowTemplatesDrawer(false);
                      onCreateFromTemplate(tpl);
                    }}
                    className="tucky-note-themed flex flex-col overflow-hidden rounded-2xl border text-left transition-transform hover:scale-[1.01] cursor-pointer"
                    style={{
                      backgroundColor: tplTheme.cardSurface,
                      borderColor: tplTheme.border,
                      color: tplTheme.textPrimary,
                      ['--note-text-primary' as any]: tplTheme.textPrimary,
                    }}
                  >
                    {bannerUrl && (
                      <img src={bannerUrl} alt={tpl.nameEn} className="h-20 w-full object-cover" />
                    )}
                    <div className="p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-black" style={{ color: tplTheme.textPrimary }}>
                          {isBR ? tpl.namePt : tpl.nameEn}
                        </span>
                        <span className="text-[11px] font-semibold" style={{ color: tplTheme.accent }}>
                          {tplTheme.name}
                        </span>
                      </div>
                      <p className="mt-1 text-xs" style={{ color: tplTheme.textSecondary }}>
                        {isBR ? tpl.descPt : tpl.descEn}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteNote && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
          onClick={() => !isDeleting && setConfirmDeleteNote(null)}
        >
          <div
            className="tucky-notes-surface w-full max-w-sm rounded-3xl border-2.5 border-black bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-black text-neutral-900">
              {isBR ? 'Excluir esta página?' : 'Delete this note page?'}
            </h3>
            <p className="mt-1.5 text-xs font-semibold text-neutral-600">
              {isBR
                ? `“${confirmDeleteNote.title || 'Página sem título'}” será removida permanentemente do seu diário.`
                : `“${confirmDeleteNote.title || 'Untitled page'}” will be permanently removed from your journal.`}
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setConfirmDeleteNote(null)}
                className="min-h-[40px] rounded-xl border border-black/20 bg-neutral-100 px-4 py-2 text-xs font-bold text-neutral-800 cursor-pointer"
              >
                {isBR ? 'Cancelar' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="min-h-[40px] rounded-xl border-2 border-black bg-rose-500 px-4 py-2 text-xs font-black text-white cursor-pointer"
              >
                {isDeleting ? (isBR ? 'Excluindo...' : 'Deleting...') : (isBR ? 'Excluir' : 'Delete')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
