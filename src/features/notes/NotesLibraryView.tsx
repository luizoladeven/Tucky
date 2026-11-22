import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Plus,
  Search,
  Pin,
  Copy,
  Trash2,
  Sparkles,
  MoreVertical,
  ArrowUpDown,
  X,
  BookOpen,
} from 'lucide-react';
import { NoteItem } from '../../types';
import { useI18n } from '../../context/I18nContext';
import { resolveNoteBannerUrl } from './notesBanners';
import { useNotesCatalog } from './notesCatalogStore';
import { NOTE_TEMPLATES, NoteTemplateDefinition } from './notesTemplates';
import { BookOriginRect } from './BookOpenOverlay';
import { PhysicalBookCoverContent } from './PhysicalBookCard';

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
  onDuplicateNote: (note: NoteItem) => void;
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
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [confirmDeleteNote, setConfirmDeleteNote] = useState<NoteItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [booksPerShelf, setBooksPerShelf] = useState<number>(() => {
    if (typeof window !== 'undefined' && window.innerWidth >= 640) return 4;
    return 3;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 640px)');
    const update = () => setBooksPerShelf(mq.matches ? 4 : 3);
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

  const handleBookClick = (e: React.MouseEvent<HTMLButtonElement>, note: NoteItem) => {
    const rect = e.currentTarget.getBoundingClientRect();
    onOpenNote(note, {
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height,
    });
  };

  const renderMiniBook = (note: NoteItem) => {
    const theme = getTheme(note.themeId);
    const menuOpen = openMenuId === note.id;
    const shortMeta = note.noteDate || formatShortDate(note.updatedAt, isBR);

    return (
      <div key={note.id} className="relative flex flex-col items-stretch">
        {/* Pinned Satin Bookmark Ribbon peeking above top page edge */}
        {note.isPinned && (
          <div
            className="pointer-events-none absolute -top-2 left-5 z-20 h-5 w-3 rounded-t-sm shadow-sm"
            style={{
              background: 'linear-gradient(180deg, #FFD859 0%, #FFC629 65%, #D99B06 100%)',
              clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 74%, 0 100%)',
            }}
            aria-hidden="true"
          />
        )}

        {/* Realistic Hardcover Mini-Book with Overhanging Boards & Layered Page Stack */}
        <button
          type="button"
          onClick={(e) => handleBookClick(e, note)}
          className="tucky-shelf-book group relative aspect-[3/4] w-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC629] rounded-r-[11px] rounded-l-[4px]"
          aria-label={note.title || (isBR ? 'Abrir nota' : 'Open note')}
        >
          {/* Back Hardcover Board Edge */}
          <div
            className="pointer-events-none absolute top-[3px] right-0 bottom-0 left-[3px] rounded-r-[10px] rounded-l-[3px] border"
            style={{
              backgroundColor: theme.elevatedSurface,
              borderColor: theme.border,
            }}
            aria-hidden="true"
          />

          {/* Stacked Paper Edge Margin (Right) */}
          <div
            className="tucky-book-paper-edge-right pointer-events-none absolute top-[4px] right-[2px] bottom-[4px] w-[6px] rounded-r-[3px]"
            aria-hidden="true"
          />

          {/* Stacked Paper Edge Margin (Bottom) */}
          <div
            className="tucky-book-paper-edge-bottom pointer-events-none absolute right-[4px] bottom-[2px] left-[8px] h-[5px] rounded-b-[3px]"
            aria-hidden="true"
          />

          {/* Front Hardcover Board (offset slightly from right/bottom paper stack) */}
          <div
            className="relative h-[calc(100%-5px)] w-[calc(100%-6px)] overflow-hidden rounded-r-[10px] rounded-l-[3px] border shadow-sm"
            style={{
              borderColor: theme.border,
            }}
          >
            <PhysicalBookCoverContent
              note={note}
              isBR={isBR}
              shortMeta={shortMeta}
              sizeVariant="shelf"
            />
          </div>
        </button>

        {/* Subtle Book Context Menu Trigger */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setOpenMenuId(menuOpen ? null : note.id);
          }}
          className="absolute right-2.5 top-1.5 z-20 flex h-7 w-7 items-center justify-center rounded-full backdrop-blur-md transition-opacity sm:opacity-85 hover:opacity-100 cursor-pointer"
          style={{
            backgroundColor: theme.isDarkSurface ? 'rgba(14,14,18,0.68)' : 'rgba(255,255,255,0.82)',
            color: theme.textPrimary,
            border: `1px solid ${theme.border}`,
          }}
          aria-label={isBR ? 'Opções do livro' : 'Book options'}
        >
          <MoreVertical size={13} />
        </button>

        {menuOpen && (
          <div
            className="tucky-notes-popover absolute right-0 top-9 z-30 w-36 overflow-hidden rounded-2xl border border-black/15 bg-white p-1.5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => {
                setOpenMenuId(null);
                onTogglePin(note);
              }}
              className="flex min-h-[38px] w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs font-bold text-neutral-800 hover:bg-neutral-100 cursor-pointer"
            >
              <Pin size={13} />
              <span>{note.isPinned ? (isBR ? 'Desafixar' : 'Unpin') : (isBR ? 'Fixar' : 'Pin')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOpenMenuId(null);
                onDuplicateNote(note);
              }}
              className="flex min-h-[38px] w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs font-bold text-neutral-800 hover:bg-neutral-100 cursor-pointer"
            >
              <Copy size={13} />
              <span>{isBR ? 'Duplicar' : 'Duplicate'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOpenMenuId(null);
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
    );
  };

  const renderShelfRow = (rowBooks: NoteItem[], key: string) => (
    <div key={key} className="relative">
      <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 sm:gap-4 px-2.5 pb-1 items-end">
        {rowBooks.map(renderMiniBook)}
      </div>
      {/* Wooden Shelf Plank */}
      <div className="tucky-shelf-plank relative z-0 w-full" aria-hidden="true" />
    </div>
  );

  return (
    <div
      className="tucky-bookshelf-room flex-1 flex flex-col min-h-screen"
      onClick={() => openMenuId && setOpenMenuId(null)}
    >
      {/* Sticky Top Header (Clean localized slogan) */}
      <header className="sticky top-0 z-30 border-b-2.5 border-black bg-[#FAF6EE] px-4 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2.5 border-black bg-white text-neutral-900 shadow-[2.5px_2.5px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer"
              aria-label={isBR ? 'Voltar' : 'Back'}
            >
              <ArrowLeft size={20} strokeWidth={2.5} />
            </button>

            <div className="flex items-center gap-2 min-w-0">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-black shadow-[2px_2px_0px_#000000]"
                style={{ backgroundColor: '#FFFFFF' }}
              >
                <img
                  src="/assets/aistudio/d0f2d83ae711f18260d4f72c83332a215617c0d7347caefddc1e3ec320060a03_b589078a.png"
                  alt="Tucky Notes"
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-base font-black tracking-tight text-neutral-900">
                  Tucky Notes
                </h1>
                <p className="truncate text-[11px] font-semibold text-neutral-500">
                  {isBR ? 'Muito mais que notas. Seu cantinho.' : 'Not just notes. Your little space.'}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowSearchBar((s) => !s)}
              className="flex h-11 w-11 items-center justify-center rounded-2xl border-2.5 border-black bg-white text-neutral-900 shadow-[2.5px_2.5px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-pointer"
              aria-label={isBR ? 'Buscar notas' : 'Search notes'}
            >
              <Search size={18} strokeWidth={2.5} />
            </button>

            <button
              type="button"
              onClick={onCreateBlankNote}
              className="flex h-11 items-center gap-1.5 rounded-2xl border-2.5 border-black bg-[#FFC629] px-3.5 text-xs font-black text-black shadow-[2.5px_2.5px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none hover:bg-[#FFD54A] cursor-pointer whitespace-nowrap shrink-0"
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
                className="w-full rounded-xl border-2 border-black bg-white py-2 pl-9 pr-9 text-xs font-semibold text-neutral-900 focus:outline-none"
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
                className="rounded-xl border-2 border-black bg-white px-2.5 py-2 text-xs font-bold text-neutral-800 cursor-pointer"
              >
                <option value="updated">{isBR ? 'Editadas recentemente' : 'Recently edited'}</option>
                <option value="created">{isBR ? 'Criadas recentemente' : 'Recently created'}</option>
                <option value="alpha">{isBR ? 'Ordem alfabética (A–Z)' : 'Alphabetical (A–Z)'}</option>
              </select>
            </div>
          </div>
        )}
      </header>

      {/* Main Bookshelf Content */}
      <div className="flex-1 px-4 py-4 space-y-5 pb-20">
        {/* Compact Templates Action Row */}
        <div className="tucky-notes-surface flex items-center justify-between gap-3 rounded-2xl border border-black/15 bg-white/85 px-3.5 py-2.5 shadow-sm backdrop-blur-sm">
          <div className="min-w-0">
            <p className="truncate text-xs font-black text-neutral-900">
              {isBR ? 'Sua estante pessoal' : 'Your personal bookshelf'}
            </p>
            <p className="truncate text-[11px] font-medium text-neutral-500">
              {isBR
                ? 'Toque em um livro para ler com foco ou crie um novo.'
                : 'Tap any book to open and read, or start a new one.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowTemplatesDrawer(true)}
            className="flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border-2 border-black bg-white px-3 py-1.5 text-xs font-black text-neutral-900 shadow-[2px_2px_0px_#000000] hover:bg-neutral-50 cursor-pointer whitespace-nowrap"
          >
            <Sparkles size={14} className="text-amber-500" />
            <span>{isBR ? 'Modelos (12)' : 'Templates (12)'}</span>
          </button>
        </div>

        {/* Loading / Error / Empty / Shelf Rows */}
        {isLoading && notes.length === 0 ? (
          <div className="space-y-6">
            <div>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 px-2.5 pb-1">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="aspect-[3/4] animate-pulse rounded-r-xl rounded-l-[4px] bg-black/10" />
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
              <h2 className="mt-5 text-xl font-black text-neutral-900">
                {searchQuery
                  ? (isBR ? 'Nenhum livro encontrado' : 'No matching books')
                  : (isBR ? 'Sua prateleira está esperando' : 'Your bookshelf is waiting')}
              </h2>
              <p className="mt-1.5 max-w-xs text-xs font-semibold leading-relaxed text-neutral-600">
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
                  <Sparkles size={16} />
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
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-1.5">
                    <Pin size={13} className="text-amber-600" />
                    <h2 className="text-xs font-bold tracking-wide text-neutral-700">
                      {isBR ? 'Favoritos na Estante' : 'Pinned on Shelf'}
                    </h2>
                  </div>
                  <span className="text-[11px] font-medium text-neutral-500 tabular-nums">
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
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-xs font-bold tracking-wide text-neutral-700">
                    {pinnedNotes.length > 0
                      ? (isBR ? 'Todos os Livros' : 'All Books')
                      : (isBR ? 'Prateleira Principal' : 'Main Shelf')}
                  </h2>
                  <span className="text-[11px] font-medium text-neutral-500 tabular-nums">
                    {notes.length} {notes.length === 1 ? (isBR ? 'livro' : 'book') : (isBR ? 'livros' : 'books')}
                  </span>
                </div>
                <div className="space-y-6">
                  {regularShelves.map((row, idx) => renderShelfRow(row, `main-shelf-${idx}`))}
                </div>
              </section>
            )}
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
