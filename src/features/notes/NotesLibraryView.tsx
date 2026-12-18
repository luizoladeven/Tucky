import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  Plus,
  Search,
  Pin,
  Trash2,
  ArrowUpDown,
  X,
  BookOpen,
  Check,
} from 'lucide-react';
import { NoteItem } from '../../types';
import { useI18n } from '../../context/I18nContext';
import { resolveNoteBannerUrl } from './notesBanners';
import { useNotesCatalog } from './notesCatalogStore';
import { getNoteFont } from './notesThemes';
import { findStickerById } from './notesStickers';
import { NOTE_TEMPLATES, NoteTemplateDefinition } from './notesTemplates';
import { BookOriginRect } from './BookOpenOverlay';
import {
  SHELF_THEMES,
  ShelfThemeId,
  getShelfTheme,
  getSavedShelfThemeId,
  saveShelfThemeId,
} from './shelfThemes';
import { ShelfBackdrop } from './ShelfBackdrop';

/** Hand-drawn dark-pencil sketch icon: open template notebook with ribbon */
const HandDrawnTemplatesPencilIcon: React.FC<{ color?: string }> = ({ color = '#24181D' }) => (
  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M3.6 6.2C6.4 5.2 9.4 5.5 11.9 7.1C14.4 5.4 17.5 5.2 20.4 6.2C20.6 10.6 20.5 14.3 20.2 18.2C17.2 17.3 14.3 17.6 11.9 19.2C9.5 17.6 6.5 17.3 3.8 18.3C3.5 14.2 3.4 10.4 3.6 6.2Z"
      stroke={color}
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M11.9 7.2C12 11.2 12 15.1 11.9 19.1"
      stroke={color}
      strokeWidth="1.45"
      strokeLinecap="round"
    />
    <path
      d="M6.2 9.6C7.5 9.3 8.8 9.4 9.8 9.9M6.1 12.6C7.4 12.3 8.6 12.4 9.7 12.8M14.3 9.8C15.5 9.4 16.8 9.3 17.9 9.7"
      stroke={color}
      strokeWidth="1.25"
      strokeLinecap="round"
    />
    <path
      d="M16.1 12.8L16.3 17.5L17.4 16.4L18.4 17.6L18.5 12.7"
      stroke={color}
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** Hand-drawn dark-pencil sketch icon: paintbrush & flower motif for shelf themes */
const HandDrawnThemePencilIcon: React.FC<{ color?: string }> = ({ color = '#24181D' }) => (
  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M18.4 4.2C19.5 5.3 19.1 7.2 17.2 9.2L10.4 16.1C9.5 17 8.4 17.2 7.5 16.5C6.8 15.7 7 14.5 7.9 13.6L14.8 6.8C16.7 4.9 17.5 3.3 18.4 4.2Z"
      stroke={color}
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M7.6 16.5C6.1 16.8 4.9 17.6 4.4 19.4C6.2 19.8 7.9 19.2 8.7 17.4"
      stroke={color}
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M6.4 6.1C6.4 4.9 7.5 4.2 8.2 5.2C9.2 4.5 10.2 5.4 9.4 6.5C10.3 7.3 9.4 8.5 8.2 8C7.6 9 6.3 8.6 6.5 7.5C5.3 7.5 5.2 6.2 6.4 6.1Z"
      stroke={color}
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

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
  onCreateBlankNote: () => void;
  onCreateFromTemplate: (template: NoteTemplateDefinition) => void;
  onOpenNote: (note: NoteItem, originRect?: BookOriginRect | null) => void;
  onTogglePin: (note: NoteItem) => void;
  onDuplicateNote?: (note: NoteItem) => void;
  onDeleteNote: (noteId: string) => Promise<void>;
  onRetry: () => void;
}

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

function chunkBooks<T>(items: T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    rows.push(items.slice(i, i + size));
  }
  return rows;
}

const SPINE_HEIGHTS = [162, 180, 198, 170, 188, 204];
const SPINE_WIDTHS = [30, 34, 37, 32, 36, 39];

const CLASSIC_SPINE_PALETTES: Record<string, { bg: string; text: string; foil: string; border: string }> = {
  midnight: { bg: '#1D223D', text: '#F6EFE0', foil: '#F2C96B', border: '#111426' },
  'dark-academia': { bg: '#4E2620', text: '#F7EDE2', foil: '#E5BD76', border: '#2D1411' },
  botanical: { bg: '#2C4F3E', text: '#F4F2EA', foil: '#D7C78E', border: '#1B3227' },
  'cozy-paper': { bg: '#B98E5C', text: '#26190E', foil: '#FFF3DA', border: '#7C5A34' },
  'soft-pink': { bg: '#CF7A97', text: '#FFF9FB', foil: '#FFE4EE', border: '#934C65' },
  y2k: { bg: '#6C52AD', text: '#FFFFFF', foil: '#FFD7EF', border: '#463278' },
  'tucky-yellow': { bg: '#D1971D', text: '#1E1608', foil: '#FFF6D6', border: '#8E620C' },
  minimal: { bg: '#384152', text: '#F9FAFB', foil: '#CBD5E1', border: '#1F2937' },
};

function hashNoteId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function getBookSpineSpecs(note: NoteItem) {
  const h = hashNoteId(note.id || note.title || 'book');
  const height = SPINE_HEIGHTS[h % SPINE_HEIGHTS.length];
  const width = SPINE_WIDTHS[(h >> 3) % SPINE_WIDTHS.length];
  const palette = CLASSIC_SPINE_PALETTES[note.themeId];
  return { height, width, palette };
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
  const [shelfThemeId, setShelfThemeId] = useState<ShelfThemeId>(() => getSavedShelfThemeId());
  const [showShelfThemeMenu, setShowShelfThemeMenu] = useState(false);
  const [floatingActionsNoteId, setFloatingActionsNoteId] = useState<string | null>(null);
  const [holdingNoteId, setHoldingNoteId] = useState<string | null>(null);
  const [confirmDeleteNote, setConfirmDeleteNote] = useState<NoteItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [booksPerShelf, setBooksPerShelf] = useState<number>(() => {
    if (typeof window !== 'undefined' && window.innerWidth >= 640) return 11;
    return 7;
  });

  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressTriggeredRef = useRef(false);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);

  const clearLongPressTimer = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    setHoldingNoteId(null);
  };

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!floatingActionsNoteId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFloatingActionsNoteId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [floatingActionsNoteId]);

  const activeShelfTheme = getShelfTheme(shelfThemeId);

  const handleSelectShelfTheme = (id: ShelfThemeId) => {
    setShelfThemeId(id);
    saveShelfThemeId(id);
    setShowShelfThemeMenu(false);
  };

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 640px)');
    const update = () => setBooksPerShelf(mq.matches ? 11 : 7);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const pinnedNotes = notes.filter((n) => n.isPinned);
  const regularNotes = notes.filter((n) => !n.isPinned);
  const pinnedShelves = chunkBooks(pinnedNotes, booksPerShelf);
  const regularShelves = chunkBooks(regularNotes, booksPerShelf);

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

  const handleBookPointerDown = (e: React.PointerEvent<HTMLButtonElement>, noteId: string) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    clearLongPressTimer();
    longPressTriggeredRef.current = false;
    pointerStartRef.current = { x: e.clientX, y: e.clientY };
    setHoldingNoteId(noteId);

    longPressTimerRef.current = setTimeout(() => {
      longPressTriggeredRef.current = true;
      setHoldingNoteId(null);
      setFloatingActionsNoteId(noteId);
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(18);
      }
    }, 420);
  };

  const handleBookPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!pointerStartRef.current || !longPressTimerRef.current) return;
    const dx = Math.abs(e.clientX - pointerStartRef.current.x);
    const dy = Math.abs(e.clientY - pointerStartRef.current.y);
    if (dx > 10 || dy > 10) {
      clearLongPressTimer();
      pointerStartRef.current = null;
    }
  };

  const handleBookPointerEnd = () => {
    clearLongPressTimer();
    pointerStartRef.current = null;
  };

  const handleBookClick = (e: React.MouseEvent<HTMLButtonElement>, note: NoteItem) => {
    if (longPressTriggeredRef.current) {
      longPressTriggeredRef.current = false;
      e.preventDefault();
      return;
    }
    if (floatingActionsNoteId) {
      setFloatingActionsNoteId(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    onOpenNote(note, {
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height,
    });
  };

  const renderMiniBook = (note: NoteItem, colIndex: number, rowLength: number) => {
    const theme = getTheme(note.themeId);
    const titleFont = getNoteFont(note.fontConfig?.titleFont || theme.defaultTitleFont);
    const coverSticker = findStickerById(note.coverIcon || note.stickers?.[0]?.stickerId);
    const bannerUrl = resolveNoteBannerUrl(note.banner, banners);
    const { height, width, palette } = getBookSpineSpecs(note);

    const spineBg = palette?.bg || (theme.isDarkSurface ? theme.elevatedSurface : theme.accent);
    const spineText = palette?.text || (theme.isDarkSurface ? theme.textPrimary : '#FFFFFF');
    const spineFoil = palette?.foil || note.colorConfig?.accentColor || theme.accent;
    const spineBorder = palette?.border || theme.border;

    const actionsOpen = floatingActionsNoteId === note.id;
    const isHolding = holdingNoteId === note.id;
    const shortYear = (() => {
      try {
        return new Date(note.updatedAt).getFullYear().toString().slice(-2);
      } catch {
        return '';
      }
    })();

    const floatAlignClass =
      colIndex === 0
        ? 'left-0'
        : colIndex >= rowLength - 1
        ? 'right-0'
        : 'left-1/2 -translate-x-1/2';

    return (
      <div
        key={note.id}
        className={`relative flex shrink-0 flex-col items-center ${actionsOpen ? 'z-30' : ''}`}
      >
        {/* Soft Floating Action Buttons above the long-pressed book spine (Pin / Delete only) */}
        {actionsOpen && (
          <div
            className={`absolute -top-14 ${floatAlignClass} z-40`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="tucky-book-float-pop flex items-center gap-1.5 rounded-2xl border-2 border-[#24181D] bg-[#FFFDF9] p-1 shadow-[3px_3px_0px_#24181D]">
              <button
                type="button"
                onClick={() => {
                  setFloatingActionsNoteId(null);
                  onTogglePin(note);
                }}
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-black text-[#24181D] hover:bg-amber-100 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
              >
                <Pin size={13} strokeWidth={2.5} className={note.isPinned ? 'text-amber-600' : ''} />
                <span>{note.isPinned ? (isBR ? 'Desafixar' : 'Unpin') : (isBR ? 'Fixar' : 'Pin')}</span>
              </button>
              <span className="h-5 w-[1px] bg-black/15" aria-hidden="true" />
              <button
                type="button"
                onClick={() => {
                  setFloatingActionsNoteId(null);
                  setConfirmDeleteNote(note);
                }}
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-black text-[#E11D48] hover:bg-rose-50 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
              >
                <Trash2 size={13} strokeWidth={2.5} />
                <span>{isBR ? 'Excluir' : 'Delete'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Pinned Satin Bookmark Ribbon peeking above spine top */}
        {note.isPinned && (
          <div
            className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 h-4 w-2 rounded-t-sm shadow-sm"
            style={{
              background: 'linear-gradient(180deg, #FFD859 0%, #FFC629 65%, #D99B06 100%)',
              clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 72%, 0 100%)',
            }}
            aria-hidden="true"
          />
        )}

        {/* Slim Antique Library Book Spine with User Banner inside Antique Gold Frame */}
        <button
          type="button"
          onPointerDown={(e) => handleBookPointerDown(e, note.id)}
          onPointerMove={handleBookPointerMove}
          onPointerUp={handleBookPointerEnd}
          onPointerCancel={handleBookPointerEnd}
          onPointerLeave={handleBookPointerEnd}
          onContextMenu={(e) => e.preventDefault()}
          onClick={(e) => handleBookClick(e, note)}
          style={{
            width: `${width}px`,
            height: `${height}px`,
            backgroundColor: spineBg,
            borderColor: spineBorder,
          }}
          className={`tucky-spine-book group relative flex flex-col items-center justify-between overflow-hidden border text-center cursor-pointer select-none touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC629] ${
            actionsOpen
              ? '-translate-y-2 scale-[1.04] ring-2 ring-[#FFC629] shadow-[0_18px_32px_rgba(36,24,29,0.45)]'
              : isHolding
              ? 'scale-[0.97]'
              : ''
          }`}
          aria-label={note.title || (isBR ? 'Abrir nota' : 'Open note')}
        >
          {/* Antique cloth/leather grain + aged vignette patina + cylindrical shading */}
          <div className="tucky-book-cloth-texture pointer-events-none absolute inset-0 z-10" aria-hidden="true" />
          <div className="tucky-spine-antique-vignette pointer-events-none absolute inset-0 z-10" aria-hidden="true" />
          <div className="tucky-spine-cylinder pointer-events-none absolute inset-0 z-10" aria-hidden="true" />

          {/* Top Headband & Raised Binding Ribs (Nervuras) */}
          <div className="relative z-20 w-full shrink-0 pt-2 px-0">
            <div className="tucky-spine-rib" />
            <div className="mx-1.5 my-1 h-[1px] rounded-full opacity-80" style={{ backgroundColor: spineFoil }} />
            <div className="tucky-spine-rib" />
          </div>

          {/* Antique Gold-Framed Banner Strip (Uses the note's chosen banner) */}
          {bannerUrl ? (
            <div className="relative z-20 w-full px-1 pt-1 shrink-0">
              <div className="tucky-spine-banner-frame relative h-8 w-full overflow-hidden rounded-[2px] bg-black/25">
                <img
                  src={bannerUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover sepia-[0.22] contrast-[1.05] brightness-[0.92]"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/15 via-transparent to-black/25" />
              </div>
            </div>
          ) : coverSticker ? (
            <div className="relative z-20 pt-1 shrink-0 opacity-90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
              {coverSticker.renderSvg(13)}
            </div>
          ) : (
            <div
              className="relative z-20 mt-1 h-2 w-2 rotate-45 border opacity-75 shrink-0"
              style={{ borderColor: spineFoil }}
              aria-hidden="true"
            />
          )}

          {/* Vertical Antique Spine Title */}
          <div className="relative z-20 flex-1 min-h-0 w-full flex flex-col items-center justify-center px-0.5 py-1.5 overflow-hidden">
            <span
              className="tucky-spine-title-vertical max-h-full overflow-hidden text-ellipsis whitespace-nowrap text-[10px] sm:text-[11px] font-bold tracking-wide leading-none"
              style={{
                fontFamily: titleFont.cssFamily,
                color: spineText,
                textShadow: '0 1px 2px rgba(0, 0, 0, 0.45)',
              }}
            >
              {note.title || (isBR ? 'Sem título' : 'Untitled')}
            </span>
          </div>

          {/* Bottom Raised Binding Ribs (Nervuras) + Library Year Mark */}
          <div className="relative z-20 w-full shrink-0 pb-1.5">
            <div className="tucky-spine-rib" />
            <div className="mx-1.5 my-1 h-[1px] rounded-full opacity-80" style={{ backgroundColor: spineFoil }} />
            <div className="tucky-spine-rib" />
            {shortYear && (
              <div
                className="mt-1 text-[7.5px] font-black tracking-widest opacity-80"
                style={{ color: spineFoil }}
              >
                ’{shortYear}
              </div>
            )}
          </div>
        </button>
      </div>
    );
  };

  const renderShelfRow = (rowBooks: NoteItem[], key: string) => (
    <div key={key} className="relative">
      <div className="relative z-20 flex items-end justify-center sm:justify-start gap-1.5 sm:gap-2 px-1 pb-0">
        {rowBooks.map((book, idx) => renderMiniBook(book, idx, rowBooks.length))}
      </div>
      {/* Bookshelf Plank extending slightly past book outer edges */}
      <div className="tucky-shelf-plank relative z-10 -mt-[2px] -mx-1.5" aria-hidden="true" />
    </div>
  );

  return (
    <div
      data-shelf-theme={shelfThemeId}
      className="tucky-bookshelf-room relative flex-1 flex flex-col min-h-screen overflow-x-clip"
      onClick={() => {
        if (floatingActionsNoteId) setFloatingActionsNoteId(null);
        if (showShelfThemeMenu) setShowShelfThemeMenu(false);
      }}
    >
      {/* Unified Botanical Vines, Sakuras & Slow-Blinking Lights connected from top to bottom */}
      <ShelfBackdrop theme={activeShelfTheme} layer="all" />

      {/* Scrollable Top Header connected directly to the full-screen canvas (not sticky) */}
      <header className="relative z-20 px-7 sm:px-10 pt-8 pb-2">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border-2 border-black bg-white/95 text-neutral-900 shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer backdrop-blur-sm"
            aria-label={isBR ? 'Voltar' : 'Back'}
          >
            <ArrowLeft size={18} strokeWidth={2.5} />
          </button>

          {/* Clean Centered 3-Line Typography (No mascot logo, no extra slogans) */}
          <div className="min-w-0 flex-1 text-center px-1">
            <h1 className="tucky-shelf-heading truncate text-[15px] sm:text-base font-black tracking-tight leading-tight text-neutral-900">
              Tucky Notes
            </h1>
            <p className="tucky-shelf-subtext truncate text-[11px] font-bold leading-tight mt-0.5 text-neutral-600">
              {isBR ? 'Sua Estante pessoal' : 'Your personal bookshelf'}
            </p>
            <div
              className="mx-auto mt-1.5 h-[2px] w-8 rounded-full opacity-40"
              style={{
                backgroundColor: activeShelfTheme.headingColor || '#432531',
              }}
              aria-hidden="true"
            />
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowSearchBar((s) => !s)}
              className="flex h-10 w-10 items-center justify-center rounded-2xl border-2 border-black bg-white/95 text-neutral-900 shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-pointer backdrop-blur-sm"
              aria-label={isBR ? 'Buscar notas' : 'Search notes'}
            >
              <Search size={17} strokeWidth={2.5} />
            </button>

            <button
              type="button"
              onClick={onCreateBlankNote}
              className="flex h-10 items-center gap-1.5 rounded-2xl border-2 border-black bg-[#FFC629] px-3 text-xs font-black text-black shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none hover:bg-[#FFD54A] cursor-pointer whitespace-nowrap shrink-0"
              aria-label={isBR ? 'Nova Nota' : 'New Note'}
            >
              <Plus size={17} strokeWidth={2.8} />
              <span className="hidden sm:inline">{isBR ? 'Nova Nota' : 'New Note'}</span>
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
                placeholder={isBR ? 'Buscar por título, conteúdo ou humor...' : 'Search by title, text or mood...'}
                className="w-full rounded-xl border-2 border-black bg-white/95 py-2 pl-9 pr-9 text-xs font-semibold text-neutral-900 focus:outline-none backdrop-blur-sm"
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
                className="rounded-xl border-2 border-black bg-white/95 px-2.5 py-2 text-xs font-bold text-neutral-800 cursor-pointer backdrop-blur-sm"
              >
                <option value="updated">{isBR ? 'Editadas recentemente' : 'Recently edited'}</option>
                <option value="created">{isBR ? 'Criadas recentemente' : 'Recently created'}</option>
                <option value="alpha">{isBR ? 'Ordem alfabética (A–Z)' : 'Alphabetical (A–Z)'}</option>
              </select>
            </div>
          </div>
        )}
      </header>

      {/* Main Bookshelf Content (Aligned cleanly inside safe ivy margins) */}
      <div className="relative z-10 flex-1 flex flex-col">
        <div className="flex-1 px-7 sm:px-10 pt-3 pb-20 space-y-5">
          {/* Compact Shelf Control Row: Shelf Title + Book Count on Left, Hand-Drawn Pencil Buttons on Right */}
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex items-baseline gap-2">
              <h2 className="tucky-shelf-heading truncate text-xs sm:text-[13px] font-black tracking-wide text-neutral-800">
                {pinnedNotes.length > 0
                  ? (isBR ? 'Destaques & Livros' : 'Highlights & Books')
                  : (isBR ? 'Prateleira Principal' : 'Main Shelf')}
              </h2>
              {notes.length > 0 && (
                <span className="tucky-shelf-subtext shrink-0 text-[11px] font-semibold text-neutral-500 tabular-nums">
                  · {notes.length} {notes.length === 1 ? (isBR ? 'livro' : 'book') : (isBR ? 'livros' : 'books')}
                </span>
              )}
            </div>

            <div className="relative flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
              {/* Hand-Drawn Dark Pencil Sketch Icon: Templates */}
              <button
                type="button"
                onClick={() => {
                  setShowShelfThemeMenu(false);
                  setShowTemplatesDrawer(true);
                }}
                aria-label={isBR ? 'Modelos de notas (12)' : 'Templates (12)'}
                title={isBR ? 'Modelos (12)' : 'Templates (12)'}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-[1.75px] border-[#24181D] bg-white/92 shadow-[1.5px_1.5px_0px_#24181D] hover:bg-white active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer backdrop-blur-sm"
              >
                <HandDrawnTemplatesPencilIcon color="#24181D" />
              </button>

              {/* Hand-Drawn Dark Pencil Sketch Icon: Bookshelf Theme */}
              <button
                type="button"
                onClick={() => setShowShelfThemeMenu((prev) => !prev)}
                aria-expanded={showShelfThemeMenu}
                aria-label={isBR ? 'Tema da prateleira' : 'Bookshelf theme'}
                title={isBR ? 'Trocar tema da prateleira' : 'Switch bookshelf theme'}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-[1.75px] border-[#24181D] shadow-[1.5px_1.5px_0px_#24181D] hover:brightness-95 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer backdrop-blur-sm relative"
                style={{
                  backgroundColor:
                    shelfThemeId === 'pink-ivy'
                      ? '#FFDCE9'
                      : shelfThemeId === 'matcha-garden'
                      ? '#E0EEDB'
                      : shelfThemeId === 'starry-night'
                      ? '#E7E9F7'
                      : '#FFF8EB',
                }}
              >
                <HandDrawnThemePencilIcon color="#24181D" />
              </button>

              {/* Mini Bookshelf Theme Menu Popover */}
              {showShelfThemeMenu && (
                <div
                  className="tucky-notes-popover absolute right-0 top-full mt-2 z-40 w-64 rounded-2xl border-2 border-black bg-white/95 p-2 shadow-[4px_4px_0px_#000000] backdrop-blur-md"
                >
                  <div className="px-2 pb-1.5 pt-0.5">
                    <p className="text-[11px] font-black tracking-tight text-neutral-900">
                      {isBR ? 'Tema da Prateleira' : 'Bookshelf Theme'}
                    </p>
                  </div>
                  <div className="space-y-1">
                    {SHELF_THEMES.map((themeItem) => {
                      const isActive = themeItem.id === shelfThemeId;
                      return (
                        <button
                          key={themeItem.id}
                          type="button"
                          onClick={() => handleSelectShelfTheme(themeItem.id)}
                          className={`flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-[#FFE9F1] ring-1 ring-[#F4A5C5]'
                              : 'hover:bg-neutral-100'
                          }`}
                        >
                          <span
                            className="relative flex h-8 w-8 shrink-0 flex-col justify-end overflow-hidden rounded-lg border border-black/15 shadow-inner"
                            style={{ backgroundColor: themeItem.previewWall }}
                            aria-hidden="true"
                          >
                            {(themeItem.hasFairyLights || themeItem.hasStarLights) && (
                              <span
                                className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full"
                                style={{
                                  backgroundColor: themeItem.previewAccent,
                                  boxShadow: '0 0 4px #FFE89A',
                                }}
                              />
                            )}
                            {themeItem.hasIvy && (
                              <span
                                className="absolute left-0 top-0 h-2.5 w-2.5 rounded-br-md opacity-85"
                                style={{ backgroundColor: '#568544' }}
                              />
                            )}
                            <span
                              className="h-2 w-full"
                              style={{ backgroundColor: themeItem.previewPlank }}
                            />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-xs font-black text-neutral-900">
                              {isBR ? themeItem.namePt : themeItem.nameEn}
                            </span>
                            <span className="block truncate text-[10px] font-medium text-neutral-500">
                              {isBR ? themeItem.subtitlePt : themeItem.subtitleEn}
                            </span>
                          </span>
                          {isActive && (
                            <Check size={14} className="shrink-0 text-rose-600" strokeWidth={2.8} />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

        {/* Loading / Error / Empty / Shelf Rows */}
        {isLoading && notes.length === 0 ? (
          <div className="space-y-6">
            <div>
              <div className="flex items-end gap-1.5 px-1 pb-0">
                {[172, 192, 162, 184, 170, 188, 164].map((h, n) => (
                  <div
                    key={n}
                    style={{ height: `${h}px` }}
                    className="w-8 sm:w-9 animate-pulse rounded-t-[5px] bg-black/10"
                  />
                ))}
              </div>
              <div className="tucky-shelf-plank w-full" />
            </div>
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
        ) : notes.length === 0 ? (
          <div className="space-y-6 pt-4">
            <div className="flex flex-col items-center justify-center px-4 py-8 text-center">
              <div className="flex h-20 w-16 items-center justify-center rounded-r-2xl rounded-l-md border-2.5 border-black bg-[#FFC629] shadow-[4px_4px_0px_#000000]">
                <BookOpen size={30} strokeWidth={2.2} className="text-black" />
              </div>
              <h2 className="tucky-shelf-heading mt-5 text-xl font-black text-neutral-900">
                {searchQuery
                  ? (isBR ? 'Nenhum livro encontrado' : 'No matching books')
                  : (isBR ? 'Sua prateleira está esperando' : 'Your bookshelf is waiting')}
              </h2>
              <p className="tucky-shelf-subtext mt-1.5 max-w-xs text-xs font-semibold leading-relaxed text-neutral-600">
                {searchQuery
                  ? (isBR ? 'Tente outro termo na busca ou limpe o filtro.' : 'Try a different keyword or clear the search filter.')
                  : (isBR
                      ? 'Crie seu primeiro livro de notas em branco ou comece com um modelo ilustrado.'
                      : 'Create your first blank notebook or begin with a styled template.')}
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={onCreateBlankNote}
                  className="flex min-h-[44px] items-center gap-2 rounded-2xl border-2.5 border-black bg-[#FFC629] px-5 py-2.5 text-xs font-black text-black shadow-[3px_3px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] cursor-pointer"
                >
                  <Plus size={16} strokeWidth={2.8} />
                  <span>{isBR ? 'Criar primeiro livro' : 'Create first book'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowTemplatesDrawer(true)}
                  className="flex min-h-[44px] items-center gap-2 rounded-2xl border-2.5 border-black bg-white px-5 py-2.5 text-xs font-black text-neutral-900 shadow-[3px_3px_0px_#000000] hover:bg-neutral-50 cursor-pointer"
                >
                  <BookOpen size={16} />
                  <span>{isBR ? 'Explorar modelos' : 'Browse templates'}</span>
                </button>
              </div>
            </div>
            <div className="tucky-shelf-plank w-full" aria-hidden="true" />
          </div>
        ) : (
            <div className="space-y-7 pt-1">
              {pinnedNotes.length > 0 && (
                <section className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Pin size={13} className="text-amber-600" />
                      <h2 className="tucky-shelf-heading text-xs font-bold tracking-wide text-neutral-700">
                        {isBR ? 'Favoritos na Estante' : 'Pinned on Shelf'}
                      </h2>
                    </div>
                    <span className="tucky-shelf-subtext text-[11px] font-medium text-neutral-500 tabular-nums">
                      {pinnedNotes.length}
                    </span>
                  </div>
                  <div className="space-y-6">
                    {pinnedShelves.map((row, idx) => renderShelfRow(row, `pinned-shelf-${idx}`))}
                  </div>
                </section>
              )}

              {regularNotes.length > 0 && (
                <section className="space-y-4">
                  {pinnedNotes.length > 0 && (
                    <div className="flex items-center justify-between">
                      <h2 className="tucky-shelf-heading text-xs font-bold tracking-wide text-neutral-700">
                        {isBR ? 'Prateleira Principal' : 'Main Shelf'}
                      </h2>
                      <span className="tucky-shelf-subtext text-[11px] font-medium text-neutral-500 tabular-nums">
                        {regularNotes.length} {regularNotes.length === 1 ? (isBR ? 'livro' : 'book') : (isBR ? 'livros' : 'books')}
                      </span>
                    </div>
                  )}
                  <div className="space-y-6">
                    {regularShelves.map((row, idx) => renderShelfRow(row, `main-shelf-${idx}`))}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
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
                  {isBR ? 'Modelos Prontos do Tucky Notes' : 'Tucky Notes Templates'}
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
              {isBR ? 'Excluir este livro?' : 'Delete this note book?'}
            </h3>
            <p className="mt-1.5 text-xs font-semibold text-neutral-600">
              {isBR
                ? `“${confirmDeleteNote.title || 'Sem título'}” será removido permanentemente da estante.`
                : `“${confirmDeleteNote.title || 'Untitled'}” will be permanently removed from your shelf.`}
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
