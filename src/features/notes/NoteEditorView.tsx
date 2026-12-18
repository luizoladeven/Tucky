import React, { useState, useRef, useMemo, useEffect } from 'react';
import {
  ArrowLeft,
  Eye,
  Edit3,
  Check,
  Image as ImageIcon,
  MoreHorizontal,
  Calendar,
  Smile,
  Palette,
  Shapes,
  PlayCircle,
  LayoutTemplate,
  ChevronRight,
  Plus,
  Undo2,
  Redo2,
  Pin,
  Copy,
  Trash2,
  Share2,
  Link2,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  AlignRight,
  ChevronUp,
  ChevronDown,
  X,
  ExternalLink,
  Search,
  Heart,
  Upload,
  Heading2,
  Loader2,
  Type,
  CheckSquare,
  List,
  ListOrdered,
  Quote,
  Minus,
  MessageSquareHeart,
  RefreshCw,
} from 'lucide-react';
import {
  LinkItem,
  NoteBanner,
  NoteBlockType,
  NoteContentBlock,
  NoteFontConfig,
  NoteItem,
  NoteStickerPlacement,
  NoteThemeId,
} from '../../types';
import {
  NOTE_ACCENT_SWATCHES,
  NOTE_FONTS,
  NOTE_MOOD_OPTIONS,
  NOTE_TEXT_SWATCHES,
  getNoteFont,
} from './notesThemes';
import {
  BANNER_CATEGORIES,
  BannerCategory,
  resolveNoteBannerUrl,
} from './notesBanners';
import { useNotesCatalog } from './notesCatalogStore';
import {
  STICKER_CATEGORIES,
  STICKER_LIBRARY,
  StickerCategoryId,
  findStickerById,
} from './notesStickers';
import { NOTE_TEMPLATES, NoteTemplateDefinition } from './notesTemplates';
import {
  compressImageToDataUrl,
  isSafeImageSrc,
  normalizeSafeUrlInput,
  renderFormattedTextNodes,
} from './notesSanitize';
import { NoteExportModal } from './NoteExportModal';
import { NotePagePreview } from './NotePagePreview';
import { api } from '../../services/api';
import { useI18n } from '../../context/I18nContext';

interface NoteEditorViewProps {
  note: NoteItem;
  initialMode?: 'read' | 'edit';
  userLinks: LinkItem[];
  saveState: 'saved' | 'saving' | 'dirty' | 'error';
  saveError: string | null;
  canUndo: boolean;
  canRedo: boolean;
  isBR?: boolean;
  onBack: () => void;
  onChangeNote: (updater: (prev: NoteItem) => NoteItem, recordHistory?: boolean) => void;
  onManualSave: () => Promise<void>;
  onUndo: () => void;
  onRedo: () => void;
  onTogglePin: () => void;
  onDuplicate: () => void;
  onDelete: () => Promise<void>;
  onApplyTemplate: (template: NoteTemplateDefinition) => void;
  onShowToast: (msg: string) => void;
}

type StudioTab = 'personalizar' | 'elementos' | 'gifs' | 'modelos';

function uid(prefix = 'blk'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const NoteEditorView: React.FC<NoteEditorViewProps> = ({
  note,
  initialMode = 'read',
  userLinks,
  saveState,
  saveError,
  canUndo,
  canRedo,
  onBack,
  onChangeNote,
  onManualSave,
  onUndo,
  onRedo,
  onTogglePin,
  onDuplicate,
  onDelete,
  onApplyTemplate,
  onShowToast,
}) => {
  const { locale } = useI18n();
  const isBR = locale === 'pt-BR';

  const [isPreviewMode, setIsPreviewMode] = useState(initialMode === 'read');
  const [studioTab, setStudioTab] = useState<StudioTab | null>(null);
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
  const [fontTarget, setFontTarget] = useState<'both' | 'title' | 'body'>('both');

  useEffect(() => {
    setIsPreviewMode(initialMode === 'read');
    setStudioTab(null);
    setActiveBlockId(null);
  }, [note.id, initialMode]);

  const dismissStudioOnType = () => {
    if (studioTab !== null) {
      setStudioTab(null);
    }
  };

  // Modals & Popovers
  const [isBannerModalOpen, setIsBannerModalOpen] = useState(false);
  const [bannerCategory, setBannerCategory] = useState<BannerCategory>('midnight');
  const [previewBanner, setPreviewBanner] = useState<NoteBanner | null>(note.banner);
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);

  const [isAllThemesOpen, setIsAllThemesOpen] = useState(false);
  const [isAllStickersOpen, setIsAllStickersOpen] = useState(false);
  const [stickerCategory, setStickerCategory] = useState<StickerCategoryId>('all');
  const [stickerSearch, setStickerSearch] = useState('');
  const [stickerTargetPlacement, setStickerTargetPlacement] = useState<'inline' | 'banner-corner' | 'title-right'>('inline');

  const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);
  const [linkInputUrl, setLinkInputUrl] = useState('');
  const [isFetchingLink, setIsFetchingLink] = useState(false);
  const [linkSearchQuery, setLinkSearchQuery] = useState('');

  const [isDateMoodOpen, setIsDateMoodOpen] = useState(false);
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // GIFs / Animated Stickers tab state
  const [gifTabMode, setGifTabMode] = useState<'trending' | 'categories' | 'recents' | 'favorites'>('trending');
  const [gifQuery, setGifQuery] = useState('');
  const [gifCategory, setGifCategory] = useState<string>('all');
  const [giphyConfigured, setGiphyConfigured] = useState<boolean | null>(null);
  const [remoteGifs, setRemoteGifs] = useState<{ id: string; title: string; previewUrl: string; url: string; category: string }[]>([]);
  const [isLoadingGifs, setIsLoadingGifs] = useState(false);
  const [recentStickerIds, setRecentStickerIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('tucky_notes_recent_stickers');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [favStickerIds, setFavStickerIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('tucky_notes_fav_stickers');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const bannerUploadInputRef = useRef<HTMLInputElement>(null);
  const blockImageInputRef = useRef<HTMLInputElement>(null);

  const { themes: catalogThemes, banners: catalogBanners, getTheme } = useNotesCatalog();
  const theme = getTheme(note.themeId);
  const titleFont = getNoteFont(note.fontConfig?.titleFont || theme.defaultTitleFont);
  const bodyFont = getNoteFont(note.fontConfig?.bodyFont || theme.defaultBodyFont);
  const accentColor = note.colorConfig?.accentColor || theme.accent;
  const primaryText = note.colorConfig?.textColor || theme.textPrimary;
  const bannerUrl = resolveNoteBannerUrl(note.banner, catalogBanners);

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

  const activeBlock = useMemo(
    () => (note.contentBlocks || []).find((b) => b.id === activeBlockId) || null,
    [note.contentBlocks, activeBlockId]
  );

  // Check optional external GIF provider when opening GIFs tab
  useEffect(() => {
    if (studioTab !== 'gifs' || giphyConfigured !== null) return;
    setIsLoadingGifs(true);
    api.getTrendingGifs(12)
      .then((res) => {
        setGiphyConfigured(Boolean(res.configured));
        setRemoteGifs(Array.isArray(res.items) ? res.items : []);
      })
      .catch(() => {
        setGiphyConfigured(false);
      })
      .finally(() => setIsLoadingGifs(false));
  }, [studioTab, giphyConfigured]);

  const handleSearchGifs = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!giphyConfigured || !gifQuery.trim()) return;
    setIsLoadingGifs(true);
    try {
      const res = await api.searchGifs(gifQuery.trim(), 16);
      setRemoteGifs(Array.isArray(res.items) ? res.items : []);
    } finally {
      setIsLoadingGifs(false);
    }
  };

  const trackRecentSticker = (id: string) => {
    setRecentStickerIds((prev) => {
      const next = [id, ...prev.filter((x) => x !== id)].slice(0, 16);
      try {
        localStorage.setItem('tucky_notes_recent_stickers', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const toggleFavSticker = (id: string) => {
    setFavStickerIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev];
      try {
        localStorage.setItem('tucky_notes_fav_stickers', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const handleSelectTheme = (themeId: NoteThemeId) => {
    const spec = getTheme(themeId);
    onChangeNote((prev) => ({
      ...prev,
      themeId,
      banner: spec.defaultBannerPresetId ? { type: 'preset', presetId: spec.defaultBannerPresetId } : prev.banner,
      fontConfig: {
        ...prev.fontConfig,
        titleFont: spec.defaultTitleFont,
        bodyFont: spec.defaultBodyFont,
      },
      colorConfig: {
        ...prev.colorConfig,
        accentColor: spec.accent,
        textColor: '',
      },
    }));
  };

  const handleSelectFont = (fontId: string) => {
    onChangeNote((prev) => {
      const nextCfg: NoteFontConfig = { ...(prev.fontConfig || {}) };
      if (fontTarget === 'title') {
        nextCfg.titleFont = fontId;
      } else if (fontTarget === 'body') {
        nextCfg.bodyFont = fontId;
      } else {
        nextCfg.titleFont = fontId;
        nextCfg.bodyFont = fontId;
      }
      return { ...prev, fontConfig: nextCfg };
    });
  };

  const updateBlock = (blockId: string, updater: (b: NoteContentBlock) => NoteContentBlock) => {
    onChangeNote((prev) => ({
      ...prev,
      contentBlocks: (prev.contentBlocks || []).map((b) => (b.id === blockId ? updater(b) : b)),
    }));
  };

  const addBlock = (type: NoteBlockType, extra: Partial<NoteContentBlock> = {}) => {
    const newId = uid('blk');
    const newBlock: NoteContentBlock = {
      id: newId,
      type,
      text: '',
      checked: type === 'checklist' ? false : undefined,
      level: type === 'heading' ? 2 : undefined,
      dividerStyle: type === 'divider' ? 'line' : undefined,
      calloutTone: type === 'callout' ? 'warm' : undefined,
      ...extra,
    };
    onChangeNote((prev) => {
      const list = [...(prev.contentBlocks || [])];
      const activeIdx = activeBlockId ? list.findIndex((b) => b.id === activeBlockId) : -1;
      if (activeIdx >= 0) {
        list.splice(activeIdx + 1, 0, newBlock);
      } else {
        list.push(newBlock);
      }
      return { ...prev, contentBlocks: list };
    });
    setActiveBlockId(newId);
  };

  const moveBlock = (blockId: string, dir: -1 | 1) => {
    onChangeNote((prev) => {
      const list = [...(prev.contentBlocks || [])];
      const idx = list.findIndex((b) => b.id === blockId);
      const target = idx + dir;
      if (idx < 0 || target < 0 || target >= list.length) return prev;
      const [moved] = list.splice(idx, 1);
      list.splice(target, 0, moved);
      return { ...prev, contentBlocks: list };
    });
  };

  const duplicateBlock = (blockId: string) => {
    onChangeNote((prev) => {
      const list = [...(prev.contentBlocks || [])];
      const idx = list.findIndex((b) => b.id === blockId);
      if (idx < 0) return prev;
      const copy: NoteContentBlock = { ...list[idx], id: uid('blk') };
      list.splice(idx + 1, 0, copy);
      return { ...prev, contentBlocks: list };
    });
  };

  const deleteBlock = (blockId: string) => {
    onChangeNote((prev) => ({
      ...prev,
      contentBlocks: (prev.contentBlocks || []).filter((b) => b.id !== blockId),
    }));
    if (activeBlockId === blockId) setActiveBlockId(null);
  };

  const toggleBlockRunStyle = (blockId: string, styleKey: 'bold' | 'italic' | 'underline' | 'strike') => {
    const block = (note.contentBlocks || []).find((b) => b.id === blockId);
    if (!block) return;
    const currentRuns = block.runs && block.runs.length > 0
      ? block.runs
      : [{ text: block.text || '' }];
    const allActive = currentRuns.every((r) => Boolean(r[styleKey]));
    const nextRuns = currentRuns.map((r) => ({ ...r, [styleKey]: !allActive }));
    updateBlock(blockId, (b) => ({ ...b, runs: nextRuns }));
  };

  const handleInsertSticker = (stickerId: string, kind: 'svg' | 'animated' | 'gif', gifUrl?: string) => {
    trackRecentSticker(stickerId);
    if (stickerTargetPlacement === 'banner-corner' || stickerTargetPlacement === 'title-right') {
      const placement: NoteStickerPlacement = {
        id: uid('st'),
        stickerId,
        kind,
        url: gifUrl,
        placement: stickerTargetPlacement,
        size: stickerTargetPlacement === 'banner-corner' ? 68 : 44,
        rotation: stickerTargetPlacement === 'banner-corner' ? -4 : 8,
      };
      onChangeNote((prev) => ({
        ...prev,
        stickers: [
          ...(prev.stickers || []).filter((s) => s.placement !== stickerTargetPlacement),
          placement,
        ],
      }));
      setStickerTargetPlacement('inline');
      setIsAllStickersOpen(false);
      onShowToast(isBR ? 'Adesivo aplicado à página!' : 'Sticker applied to page!');
      return;
    }

    addBlock('sticker', {
      stickerId,
      stickerKind: kind,
      stickerUrl: gifUrl,
      stickerSize: 74,
      stickerCaption: '',
    });
    setIsAllStickersOpen(false);
  };

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsUploadingBanner(true);
    try {
      const dataUrl = await compressImageToDataUrl(file, { maxWidth: 1280, maxHeight: 720, maxBytes: 420 * 1024 });
      setPreviewBanner({ type: 'upload', url: dataUrl, alt: file.name });
      onShowToast(isBR ? 'Prévia do banner carregada!' : 'Banner preview ready!');
    } catch (err: any) {
      onShowToast(err.message || (isBR ? 'Falha ao enviar banner.' : 'Failed to upload banner.'));
    } finally {
      setIsUploadingBanner(false);
    }
  };

  const handleBlockImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, { maxWidth: 1200, maxHeight: 1200, maxBytes: 420 * 1024 });
      addBlock('image', { imageUrl: dataUrl, imageCaption: '', imageRatio: 'wide' });
    } catch (err: any) {
      onShowToast(err.message || (isBR ? 'Não foi possível carregar a imagem.' : 'Could not load image.'));
    }
  };

  const handleAddExternalLinkBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeSafeUrlInput(linkInputUrl);
    if (!normalized) {
      onShowToast(isBR ? 'Digite um link válido (https://...)' : 'Enter a valid URL (https://...)');
      return;
    }
    setIsFetchingLink(true);
    try {
      const meta = await api.previewNoteLink(normalized);
      addBlock('link', {
        linkUrl: meta.url || normalized,
        linkTitle: meta.title || meta.domain || normalized,
        linkDescription: meta.description || '',
        linkImageUrl: meta.imageUrl,
        linkDomain: meta.domain,
        linkFavicon: meta.favicon,
      });
      setLinkInputUrl('');
      setIsLinkModalOpen(false);
    } catch (err: any) {
      let domain = 'link';
      try {
        domain = new URL(normalized).hostname.replace(/^www\./, '');
      } catch {}
      addBlock('link', {
        linkUrl: normalized,
        linkTitle: domain,
        linkDescription: '',
        linkDomain: domain,
      });
      setLinkInputUrl('');
      setIsLinkModalOpen(false);
    } finally {
      setIsFetchingLink(false);
    }
  };

  const handleAttachSavedTuckyLink = (link: LinkItem) => {
    addBlock('link', {
      sourceLinkId: link.id,
      linkUrl: link.url,
      linkTitle: link.title || link.domain,
      linkDescription: link.description || '',
      linkImageUrl: link.imageUrl,
      linkDomain: link.domain,
      linkFavicon: link.favicon,
    });
    setIsLinkModalOpen(false);
    onShowToast(isBR ? 'Link salvo anexado à nota!' : 'Saved link embedded!');
  };

  const cornerSticker = (note.stickers || []).find((s) => s.placement === 'banner-corner');
  const titleRightSticker = (note.stickers || []).find((s) => s.placement === 'title-right');

  const filteredLibraryStickers = useMemo(() => {
    return STICKER_LIBRARY.filter((s) => {
      if (stickerCategory !== 'all' && s.category !== stickerCategory) return false;
      if (stickerSearch.trim()) {
        const q = stickerSearch.trim().toLowerCase();
        return (
          s.labelPt.toLowerCase().includes(q) ||
          s.labelEn.toLowerCase().includes(q) ||
          s.tags.some((t) => t.includes(q))
        );
      }
      return true;
    });
  }, [stickerCategory, stickerSearch]);

  const filteredAnimatedStickers = useMemo(() => {
    const base = STICKER_LIBRARY.filter((s) => s.animated);
    if (gifTabMode === 'favorites') {
      return STICKER_LIBRARY.filter((s) => favStickerIds.includes(s.id));
    }
    if (gifTabMode === 'recents') {
      return STICKER_LIBRARY.filter((s) => recentStickerIds.includes(s.id));
    }
    return base.filter((s) => {
      if (gifTabMode === 'categories' && gifCategory !== 'all' && !s.tags.includes(gifCategory)) return false;
      if (gifQuery.trim()) {
        const q = gifQuery.trim().toLowerCase();
        return s.labelPt.toLowerCase().includes(q) || s.labelEn.toLowerCase().includes(q) || s.tags.some((t) => t.includes(q));
      }
      return true;
    });
  }, [gifTabMode, gifCategory, gifQuery, favStickerIds, recentStickerIds]);

  const filteredSavedLinks = useMemo(() => {
    const q = linkSearchQuery.trim().toLowerCase();
    return (userLinks || []).filter((l) => {
      if (!q) return true;
      return (
        (l.title || '').toLowerCase().includes(q) ||
        (l.domain || '').toLowerCase().includes(q) ||
        (l.url || '').toLowerCase().includes(q)
      );
    }).slice(0, 30);
  }, [userLinks, linkSearchQuery]);

  // Numbered list running counter
  let numberedCounter = 0;

  return (
    <div
      className={`flex-1 flex flex-col min-h-screen ${isPreviewMode ? 'select-text' : 'select-none'}`}
      style={{ backgroundColor: theme.canvasBg, color: primaryText }}
      onClick={() => {
        if (isMoreMenuOpen) setIsMoreMenuOpen(false);
      }}
    >
      {/* Hidden file inputs */}
      <input
        ref={bannerUploadInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={handleBannerUpload}
      />
      <input
        ref={blockImageInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={handleBlockImageUpload}
      />

      {/* TOP BAR */}
      <header
        className="tucky-note-header tucky-note-themed sticky top-0 z-30 flex items-center justify-between gap-2 border-b px-3.5 py-2.5 backdrop-blur-md"
        style={{
          backgroundColor: theme.isDarkSurface ? 'rgba(14,14,19,0.92)' : 'rgba(255,253,247,0.92)',
          borderColor: theme.border,
          color: theme.textPrimary,
          ['--note-header-bg' as any]: theme.isDarkSurface ? 'rgba(14,14,19,0.92)' : 'rgba(255,253,247,0.92)',
          ['--note-border' as any]: theme.border,
          ['--note-text-primary' as any]: theme.textPrimary,
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer"
            style={{
              backgroundColor: theme.cardSurface,
              borderColor: theme.border,
              color: theme.textPrimary,
            }}
            aria-label={isBR ? 'Voltar para estante' : 'Back to shelf'}
          >
            <ArrowLeft size={18} strokeWidth={2.4} />
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-black"
              style={{ backgroundColor: '#FFFFFF' }}
            >
              <img
                src="/assets/aistudio/d0f2d83ae711f18260d4f72c83332a215617c0d7347caefddc1e3ec320060a03_b589078a.png"
                alt="Tucky Notes"
                className="h-full w-full object-contain"
              />
            </div>
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-sm font-black" style={{ color: theme.textPrimary }}>
                  Tucky Notes
                </span>
                {!isPreviewMode && (
                  <span
                    className="hidden sm:inline text-[10px] font-bold"
                    style={{ color: saveState === 'error' ? '#FB7185' : theme.textMuted }}
                  >
                    {saveState === 'saving'
                      ? (isBR ? '• Salvando...' : '• Saving...')
                      : saveState === 'error'
                      ? (isBR ? '• Erro ao salvar' : '• Save failed')
                      : saveState === 'dirty'
                      ? (isBR ? '• Alterações' : '• Unsaved')
                      : (isBR ? '• Salvo' : '• Saved')}
                  </span>
                )}
              </div>
              <p className="truncate text-[10px] font-medium" style={{ color: theme.textSecondary }}>
                {isBR ? 'Muito mais que notas. Seu cantinho.' : 'Not just notes. Your little space.'}
              </p>
            </div>
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          {!isPreviewMode && (
            <>
              <button
                type="button"
                onClick={onUndo}
                disabled={!canUndo}
                className="hidden sm:flex h-9 w-9 items-center justify-center rounded-full border disabled:opacity-35 cursor-pointer"
                style={{ borderColor: theme.border, color: theme.textPrimary }}
                aria-label={isBR ? 'Desfazer' : 'Undo'}
                title={isBR ? 'Desfazer' : 'Undo'}
              >
                <Undo2 size={15} />
              </button>
              <button
                type="button"
                onClick={onRedo}
                disabled={!canRedo}
                className="hidden sm:flex h-9 w-9 items-center justify-center rounded-full border disabled:opacity-35 cursor-pointer"
                style={{ borderColor: theme.border, color: theme.textPrimary }}
                aria-label={isBR ? 'Refazer' : 'Redo'}
                title={isBR ? 'Refazer' : 'Redo'}
              >
                <Redo2 size={15} />
              </button>
            </>
          )}

          {isPreviewMode ? (
            <>
              <button
                type="button"
                onClick={() => setIsExportModalOpen(true)}
                className="flex h-9 w-9 items-center justify-center rounded-full border transition-colors cursor-pointer"
                style={{
                  backgroundColor: theme.cardSurface,
                  borderColor: theme.border,
                  color: theme.textPrimary,
                }}
                aria-label={isBR ? 'Exportar ou compartilhar' : 'Share or export'}
                title={isBR ? 'Exportar PNG / PDF' : 'Export PNG / PDF'}
              >
                <Share2 size={15} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPreviewMode(false);
                  setStudioTab(null);
                }}
                className="flex h-9 items-center gap-1.5 rounded-full bg-[#FFC629] px-4 text-xs font-black text-black shadow-sm hover:bg-[#FFD54A] transition-colors cursor-pointer"
              >
                <Edit3 size={14} strokeWidth={2.5} />
                <span>{isBR ? 'Editar' : 'Edit'}</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setStudioTab(null);
                  setActiveBlockId(null);
                  setIsPreviewMode(true);
                }}
                className="flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-bold transition-colors cursor-pointer"
                style={{
                  backgroundColor: theme.cardSurface,
                  borderColor: theme.border,
                  color: theme.textPrimary,
                }}
              >
                <Eye size={14} />
                <span className="hidden xs:inline sm:inline">
                  {isBR ? 'Ler' : 'Read'}
                </span>
              </button>

              {saveState === 'error' ? (
                <button
                  type="button"
                  onClick={onManualSave}
                  className="flex h-9 items-center gap-1 rounded-full bg-rose-500 px-3 text-xs font-black text-white cursor-pointer"
                  title={saveError || ''}
                >
                  <RefreshCw size={13} />
                  <span>{isBR ? 'Tentar' : 'Retry'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onManualSave}
                  className="flex h-9 items-center gap-1 rounded-full bg-[#FFC629] px-3.5 text-xs font-black text-black shadow-sm hover:bg-[#FFD54A] cursor-pointer"
                >
                  {saveState === 'saving' ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} strokeWidth={3} />}
                  <span>{isBR ? 'Salvar' : 'Save'}</span>
                </button>
              )}
            </>
          )}
        </div>
      </header>

      {/* MAIN NOTE CARD CANVAS */}
      <div
        className={`flex-1 overflow-y-auto px-3 pt-3 ${isPreviewMode ? 'pb-10' : 'pb-24'}`}
        onClick={() => {
          if (studioTab !== null) setStudioTab(null);
        }}
      >
        {isPreviewMode ? (
          <div className="tucky-read-reveal mx-auto w-full max-w-2xl">
            <NotePagePreview
              note={note}
              isBR={isBR}
              onToggleChecklist={(blockId) =>
                updateBlock(blockId, (b) => ({ ...b, checked: !b.checked }))
              }
              showFooterControls={
                <div className="relative">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsMoreMenuOpen((o) => !o);
                    }}
                    className="flex h-9 w-9 items-center justify-center rounded-full border cursor-pointer"
                    style={{
                      backgroundColor: theme.elevatedSurface,
                      borderColor: theme.border,
                      color: theme.textPrimary,
                    }}
                    aria-label={isBR ? 'Mais opções' : 'More options'}
                  >
                    <MoreHorizontal size={17} />
                  </button>

                  {isMoreMenuOpen && (
                    <div
                      className="tucky-notes-popover absolute bottom-11 right-0 z-30 w-48 overflow-hidden rounded-2xl border border-black/15 bg-white p-1.5 shadow-2xl"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setIsMoreMenuOpen(false);
                          setIsExportModalOpen(true);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-neutral-800 hover:bg-neutral-100 cursor-pointer"
                      >
                        <Share2 size={14} />
                        <span>{isBR ? 'Exportar PNG / PDF' : 'Export PNG / PDF'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsMoreMenuOpen(false);
                          onTogglePin();
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-neutral-800 hover:bg-neutral-100 cursor-pointer"
                      >
                        <Pin size={14} />
                        <span>{note.isPinned ? (isBR ? 'Desafixar nota' : 'Unpin note') : (isBR ? 'Fixar no topo' : 'Pin note')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsMoreMenuOpen(false);
                          onDuplicate();
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-neutral-800 hover:bg-neutral-100 cursor-pointer"
                      >
                        <Copy size={14} />
                        <span>{isBR ? 'Duplicar nota' : 'Duplicate note'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsMoreMenuOpen(false);
                          setIsConfirmDeleteOpen(true);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 size={14} />
                        <span>{isBR ? 'Excluir nota' : 'Delete note'}</span>
                      </button>
                    </div>
                  )}
                </div>
              }
            />
          </div>
        ) : (
        <div
          className="tucky-note-themed mx-auto w-full max-w-2xl overflow-hidden rounded-[26px] border shadow-xl transition-colors"
          style={{
            backgroundColor: theme.cardSurface,
            borderColor: theme.border,
            ['--note-text-primary' as any]: primaryText,
            ['--note-text-secondary' as any]: theme.textSecondary,
            ['--note-text-muted' as any]: theme.textMuted,
            ['--note-accent' as any]: accentColor,
          }}
        >
          {/* BANNER AREA */}
          {bannerUrl ? (
            <div className="relative h-40 sm:h-48 w-full">
              <img
                src={bannerUrl}
                alt={note.banner?.alt || 'Note banner'}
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

              {!isPreviewMode && (
                <button
                  type="button"
                  onClick={() => {
                    setPreviewBanner(note.banner);
                    setIsBannerModalOpen(true);
                  }}
                  className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full border border-white/25 bg-black/55 px-3 py-1.5 text-xs font-bold text-white backdrop-blur-md hover:bg-black/75 cursor-pointer"
                >
                  <ImageIcon size={13} />
                  <span>{isBR ? 'Trocar banner' : 'Change banner'}</span>
                </button>
              )}

              {/* Overlapping Banner Corner Sticker */}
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
          ) : (
            !isPreviewMode && (
              <div className="flex items-center justify-between px-5 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setPreviewBanner(note.banner);
                    setIsBannerModalOpen(true);
                  }}
                  className="flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold cursor-pointer"
                  style={{
                    backgroundColor: theme.elevatedSurface,
                    borderColor: theme.border,
                    color: theme.textSecondary,
                  }}
                >
                  <ImageIcon size={13} />
                  <span>{isBR ? 'Adicionar banner' : 'Add banner'}</span>
                </button>
              </div>
            )
          )}

          {/* NOTE CONTENT BODY */}
          <div className={`px-5 pb-5 ${cornerSticker && bannerUrl ? 'pt-8' : 'pt-4'} sm:px-7`}>
            {/* Title Row + Floating Right Sticker */}
            <div className="relative flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                {isPreviewMode ? (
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
                ) : (
                  <input
                    type="text"
                    value={note.title}
                    onFocus={dismissStudioOnType}
                    onChange={(e) => onChangeNote((prev) => ({ ...prev, title: e.target.value }))}
                    placeholder={isBR ? 'Minhas ideias ♡' : 'My thoughts ♡'}
                    className="w-full bg-transparent text-3xl sm:text-4xl font-bold leading-tight focus:outline-none placeholder:opacity-40"
                    style={{
                      fontFamily: titleFont.cssFamily,
                      color: primaryText,
                      textAlign: globalAlign,
                    }}
                  />
                )}

                {isPreviewMode ? (
                  note.subtitle && (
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
                  )
                ) : (
                  <textarea
                    rows={1}
                    value={note.subtitle}
                    onFocus={dismissStudioOnType}
                    onChange={(e) => onChangeNote((prev) => ({ ...prev, subtitle: e.target.value }))}
                    placeholder={isBR ? 'Um espaço para guardar pensamentos, planos e inspirações.' : 'A calm space for ideas, memories, and plans.'}
                    className="tucky-note-subtitle mt-1.5 w-full resize-none bg-transparent text-sm sm:text-base leading-relaxed focus:outline-none placeholder:opacity-45"
                    style={{
                      fontFamily: bodyFont.cssFamily,
                      color: theme.textSecondary,
                      textAlign: globalAlign,
                    }}
                  />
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

            {/* BLOCK LIST */}
            <div className={`space-y-3 ${sizeScaleClass} ${lineHeightClass}`} style={{ fontFamily: bodyFont.cssFamily, fontWeight: weightStyle }}>
              {(note.contentBlocks || []).map((block) => {
                if (block.type === 'numbered_list') {
                  numberedCounter += 1;
                } else {
                  numberedCounter = 0;
                }
                const currentNum = numberedCounter;
                const isSelected = activeBlockId === block.id && !isPreviewMode;
                const blockAlign = block.align || globalAlign;
                const blockTextColor = block.textColor || primaryText;

                return (
                  <div
                    key={block.id}
                    onClick={() => !isPreviewMode && setActiveBlockId(block.id)}
                    className={`group relative rounded-xl transition-colors ${isSelected ? 'ring-1 px-2 py-1 -mx-2' : ''}`}
                    style={{
                      ['--tw-ring-color' as any]: isSelected ? accentColor : 'transparent',
                      ['--block-text-color' as any]: blockTextColor,
                    }}
                  >
                    {/* Inline Floating Controls for Selected Block */}
                    {isSelected && (
                      <div
                        className="mb-1.5 flex flex-wrap items-center gap-1 rounded-xl border px-2 py-1 text-[11px]"
                        style={{
                          backgroundColor: theme.elevatedSurface,
                          borderColor: theme.border,
                          color: theme.textPrimary,
                        }}
                      >
                        {(['paragraph', 'heading', 'checklist', 'bullet_list', 'numbered_list', 'quote', 'callout', 'caption'] as NoteBlockType[]).includes(block.type) && (
                          <>
                            <button type="button" onClick={() => toggleBlockRunStyle(block.id, 'bold')} className="rounded p-1 hover:bg-black/10 cursor-pointer" title="Bold"><Bold size={13} /></button>
                            <button type="button" onClick={() => toggleBlockRunStyle(block.id, 'italic')} className="rounded p-1 hover:bg-black/10 cursor-pointer" title="Italic"><Italic size={13} /></button>
                            <button type="button" onClick={() => toggleBlockRunStyle(block.id, 'underline')} className="rounded p-1 hover:bg-black/10 cursor-pointer" title="Underline"><Underline size={13} /></button>
                            <button type="button" onClick={() => toggleBlockRunStyle(block.id, 'strike')} className="rounded p-1 hover:bg-black/10 cursor-pointer" title="Strike"><Strikethrough size={13} /></button>
                            <span className="mx-0.5 h-3.5 w-px opacity-25 bg-current" />
                            <button type="button" onClick={() => updateBlock(block.id, (b) => ({ ...b, align: 'left' }))} className="rounded p-1 hover:bg-black/10 cursor-pointer"><AlignLeft size={13} /></button>
                            <button type="button" onClick={() => updateBlock(block.id, (b) => ({ ...b, align: 'center' }))} className="rounded p-1 hover:bg-black/10 cursor-pointer"><AlignCenter size={13} /></button>
                            <button type="button" onClick={() => updateBlock(block.id, (b) => ({ ...b, align: 'right' }))} className="rounded p-1 hover:bg-black/10 cursor-pointer"><AlignRight size={13} /></button>
                            <span className="mx-0.5 h-3.5 w-px opacity-25 bg-current" />
                          </>
                        )}
                        <button type="button" onClick={() => moveBlock(block.id, -1)} className="rounded p-1 hover:bg-black/10 cursor-pointer" title="Move up"><ChevronUp size={13} /></button>
                        <button type="button" onClick={() => moveBlock(block.id, 1)} className="rounded p-1 hover:bg-black/10 cursor-pointer" title="Move down"><ChevronDown size={13} /></button>
                        <button type="button" onClick={() => duplicateBlock(block.id)} className="rounded p-1 hover:bg-black/10 cursor-pointer" title="Duplicate"><Copy size={13} /></button>
                        <button type="button" onClick={() => deleteBlock(block.id)} className="rounded p-1 text-rose-400 hover:bg-rose-500/15 cursor-pointer" title="Delete"><Trash2 size={13} /></button>
                      </div>
                    )}

                    {/* BLOCK RENDERERS */}
                    {block.type === 'divider' && (
                      <div className="py-2 flex items-center justify-center">
                        {block.dividerStyle === 'dots' ? (
                          <span className="tracking-[0.6em] text-sm opacity-60">• • •</span>
                        ) : block.dividerStyle === 'stars' ? (
                          <span className="tracking-[0.5em] text-xs" style={{ color: accentColor }}>— — —</span>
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
                    )}

                    {block.type === 'checklist' && (
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateBlock(block.id, (b) => ({ ...b, checked: !b.checked }));
                          }}
                          className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors cursor-pointer"
                          style={{
                            borderColor: block.checked ? accentColor : theme.textSecondary,
                            backgroundColor: block.checked ? accentColor : 'transparent',
                            color: theme.accentContrast,
                          }}
                        >
                          {block.checked ? <Check size={13} strokeWidth={3} /> : null}
                        </button>
                        {isPreviewMode ? (
                          <span
                            className={`flex-1 ${block.checked ? 'line-through opacity-65' : ''}`}
                            style={{ textAlign: blockAlign, color: blockTextColor }}
                          >
                            {renderFormattedTextNodes(block.text, block.runs, blockTextColor)}
                          </span>
                        ) : (
                          <input
                            type="text"
                            value={block.text || ''}
                            onFocus={dismissStudioOnType}
                            onChange={(e) => {
                              const val = e.target.value;
                              updateBlock(block.id, (b) => ({ ...b, text: val, runs: b.runs ? b.runs.map((r, i) => (i === 0 ? { ...r, text: val } : r)) : undefined }));
                            }}
                            placeholder={isBR ? 'Item da lista...' : 'Checklist item...'}
                            className={`flex-1 bg-transparent focus:outline-none ${block.checked ? 'line-through opacity-65' : ''}`}
                            style={{ textAlign: blockAlign, color: blockTextColor }}
                          />
                        )}
                      </div>
                    )}

                    {(block.type === 'bullet_list' || block.type === 'numbered_list') && (
                      <div className="flex items-start gap-2.5">
                        <span className="mt-0.5 shrink-0 font-bold" style={{ color: accentColor }}>
                          {block.type === 'bullet_list' ? '•' : `${currentNum}.`}
                        </span>
                        {isPreviewMode ? (
                          <span className="flex-1" style={{ textAlign: blockAlign, color: blockTextColor }}>
                            {renderFormattedTextNodes(block.text, block.runs, blockTextColor)}
                          </span>
                        ) : (
                          <input
                            type="text"
                            value={block.text || ''}
                            onFocus={dismissStudioOnType}
                            onChange={(e) => updateBlock(block.id, (b) => ({ ...b, text: e.target.value, runs: undefined }))}
                            placeholder={isBR ? 'Escreva um tópico...' : 'List item...'}
                            className="flex-1 bg-transparent focus:outline-none"
                            style={{ textAlign: blockAlign, color: blockTextColor }}
                          />
                        )}
                      </div>
                    )}

                    {block.type === 'heading' && (
                      isPreviewMode ? (
                        <h3
                          className="text-xl sm:text-2xl font-bold"
                          style={{ fontFamily: titleFont.cssFamily, textAlign: blockAlign, color: blockTextColor }}
                        >
                          {renderFormattedTextNodes(block.text, block.runs, blockTextColor)}
                        </h3>
                      ) : (
                        <input
                          type="text"
                          value={block.text || ''}
                          onFocus={dismissStudioOnType}
                          onChange={(e) => updateBlock(block.id, (b) => ({ ...b, text: e.target.value, runs: undefined }))}
                          placeholder={isBR ? 'Subtítulo...' : 'Section heading...'}
                          className="w-full bg-transparent text-xl sm:text-2xl font-bold focus:outline-none"
                          style={{ fontFamily: titleFont.cssFamily, textAlign: blockAlign, color: blockTextColor }}
                        />
                      )
                    )}

                    {(block.type === 'quote' || block.type === 'callout') && (
                      <div
                        className="rounded-2xl border-l-4 px-4 py-3"
                        style={{
                          borderLeftColor: accentColor,
                          backgroundColor: theme.elevatedSurface,
                        }}
                      >
                        {isPreviewMode ? (
                          <p className={block.type === 'quote' ? 'italic' : ''} style={{ textAlign: blockAlign, color: blockTextColor }}>
                            {renderFormattedTextNodes(block.text, block.runs, blockTextColor)}
                          </p>
                        ) : (
                          <textarea
                            rows={2}
                            value={block.text || ''}
                            onFocus={dismissStudioOnType}
                            onChange={(e) => updateBlock(block.id, (b) => ({ ...b, text: e.target.value, runs: undefined }))}
                            placeholder={block.type === 'quote' ? (isBR ? 'Escreva uma citação...' : 'Write a quote...') : (isBR ? 'Escreva um destaque...' : 'Write a callout...')}
                            className={`w-full resize-none bg-transparent focus:outline-none ${block.type === 'quote' ? 'italic' : ''}`}
                            style={{ textAlign: blockAlign, color: blockTextColor }}
                          />
                        )}
                      </div>
                    )}

                    {(block.type === 'paragraph' || block.type === 'caption') && (
                      isPreviewMode ? (
                        <p
                          className={block.type === 'caption' ? 'text-sm italic opacity-80' : ''}
                          style={{ textAlign: blockAlign, color: block.type === 'caption' ? theme.textSecondary : blockTextColor }}
                        >
                          {renderFormattedTextNodes(block.text, block.runs, blockTextColor)}
                        </p>
                      ) : (
                        <textarea
                          rows={2}
                          value={block.text || ''}
                          onFocus={dismissStudioOnType}
                          onChange={(e) => updateBlock(block.id, (b) => ({ ...b, text: e.target.value, runs: undefined }))}
                          placeholder={block.type === 'caption' ? (isBR ? 'Legenda ou anotação...' : 'Personal caption...') : (isBR ? 'Escreva livremente...' : 'Write freely...')}
                          className={`w-full resize-none bg-transparent focus:outline-none ${block.type === 'caption' ? 'tucky-note-caption text-sm italic' : ''}`}
                          style={{
                            textAlign: blockAlign,
                            color: block.type === 'caption' ? theme.textSecondary : blockTextColor,
                          }}
                        />
                      )
                    )}

                    {block.type === 'link' && block.linkUrl && (
                      <a
                        href={block.linkUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => {
                          if (!isPreviewMode && activeBlockId !== block.id) {
                            e.preventDefault();
                            setActiveBlockId(block.id);
                          }
                        }}
                        className="flex items-center gap-3 rounded-2xl border p-2.5 transition-transform hover:scale-[1.01]"
                        style={{
                          backgroundColor: theme.elevatedSurface,
                          borderColor: theme.border,
                        }}
                      >
                        {block.linkImageUrl && isSafeImageSrc(block.linkImageUrl) ? (
                          <img src={block.linkImageUrl} alt={block.linkTitle || ''} className="h-14 w-16 shrink-0 rounded-xl object-cover" />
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
                    )}

                    {block.type === 'image' && isSafeImageSrc(block.imageUrl) && (
                      <div className="overflow-hidden rounded-2xl border" style={{ borderColor: theme.border }}>
                        <img
                          src={block.imageUrl}
                          alt={block.imageCaption || 'Note photo'}
                          className={`w-full object-cover ${
                            block.imageRatio === 'square' ? 'aspect-square' : block.imageRatio === 'tall' ? 'max-h-96' : 'max-h-64'
                          }`}
                        />
                        {!isPreviewMode ? (
                          <input
                            type="text"
                            value={block.imageCaption || ''}
                            onFocus={dismissStudioOnType}
                            onChange={(e) => updateBlock(block.id, (b) => ({ ...b, imageCaption: e.target.value }))}
                            placeholder={isBR ? 'Adicionar legenda...' : 'Add image caption...'}
                            className="tucky-note-caption w-full bg-transparent px-3 py-2 text-xs italic focus:outline-none"
                            style={{ color: theme.textSecondary }}
                          />
                        ) : (
                          block.imageCaption && (
                            <p className="px-3 py-2 text-xs italic" style={{ color: theme.textSecondary }}>
                              {block.imageCaption}
                            </p>
                          )
                        )}
                      </div>
                    )}

                    {block.type === 'sticker' && (
                      <div className="flex flex-wrap items-center gap-3 py-1">
                        {block.stickerKind === 'gif' && block.stickerUrl && isSafeImageSrc(block.stickerUrl) ? (
                          <img
                            src={block.stickerUrl}
                            alt={block.stickerCaption || 'GIF'}
                            className="h-20 w-20 rounded-2xl object-cover"
                          />
                        ) : (
                          (() => {
                            const def = findStickerById(block.stickerId);
                            if (!def) return null;
                            return <div className={def.animationClass || ''}>{def.renderSvg(block.stickerSize || 74)}</div>;
                          })()
                        )}
                        {!isPreviewMode ? (
                          <input
                            type="text"
                            value={block.stickerCaption || ''}
                            onFocus={dismissStudioOnType}
                            onChange={(e) => updateBlock(block.id, (b) => ({ ...b, stickerCaption: e.target.value }))}
                            placeholder={isBR ? 'Sonhe alto!' : 'Dream big!'}
                            className="tucky-note-accent-input min-w-[140px] flex-1 bg-transparent font-handwriting text-2xl font-bold focus:outline-none underline decoration-1 underline-offset-4"
                            style={{ color: accentColor }}
                          />
                        ) : (
                          block.stickerCaption && (
                            <span
                              className="font-handwriting text-2xl font-bold underline decoration-1 underline-offset-4"
                              style={{ color: accentColor }}
                            >
                              {block.stickerCaption}
                            </span>
                          )
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {!isPreviewMode && (
                <button
                  type="button"
                  onClick={() => addBlock('paragraph')}
                  className="mt-2 flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold opacity-70 hover:opacity-100 cursor-pointer"
                  style={{ color: theme.textSecondary }}
                >
                  <Plus size={14} />
                  <span>{isBR ? 'Adicionar parágrafo' : 'Add paragraph'}</span>
                </button>
              )}
            </div>

            {/* FOOTER DATE / MOOD BAR & MORE BUTTON */}
            <div className="relative mt-6 flex items-center justify-between gap-2 pt-3" style={{ borderTop: `1px solid ${theme.divider}` }}>
              <button
                type="button"
                onClick={() => !isPreviewMode && setIsDateMoodOpen(true)}
                className={`flex items-center gap-2.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${isPreviewMode ? 'cursor-default' : 'cursor-pointer'}`}
                style={{
                  backgroundColor: theme.elevatedSurface,
                  borderColor: theme.border,
                  color: theme.textSecondary,
                }}
              >
                <span className="flex items-center gap-1.5">
                  <Calendar size={13} />
                  <span>{note.noteDate || (isBR ? 'Definir data' : 'Set date')}</span>
                </span>
                <span className="opacity-40">|</span>
                <span className="flex items-center gap-1.5">
                  <Smile size={13} />
                  <span>{note.mood || (isBR ? 'Humor' : 'Mood')}</span>
                </span>
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsMoreMenuOpen((o) => !o);
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-full border cursor-pointer"
                  style={{
                    backgroundColor: theme.elevatedSurface,
                    borderColor: theme.border,
                    color: theme.textPrimary,
                  }}
                  aria-label={isBR ? 'Mais opções' : 'More options'}
                >
                  <MoreHorizontal size={17} />
                </button>

                {isMoreMenuOpen && (
                  <div
                    className="tucky-notes-popover absolute bottom-11 right-0 z-30 w-48 overflow-hidden rounded-2xl border border-black/15 bg-white p-1.5 shadow-2xl"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setIsMoreMenuOpen(false);
                        setIsExportModalOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-neutral-800 hover:bg-neutral-100 cursor-pointer"
                    >
                      <Share2 size={14} />
                      <span>{isBR ? 'Exportar PNG / PDF' : 'Export PNG / PDF'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsMoreMenuOpen(false);
                        onTogglePin();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-neutral-800 hover:bg-neutral-100 cursor-pointer"
                    >
                      <Pin size={14} />
                      <span>{note.isPinned ? (isBR ? 'Desafixar nota' : 'Unpin note') : (isBR ? 'Fixar no topo' : 'Pin note')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsMoreMenuOpen(false);
                        onDuplicate();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-neutral-800 hover:bg-neutral-100 cursor-pointer"
                    >
                      <Copy size={14} />
                      <span>{isBR ? 'Duplicar nota' : 'Duplicate note'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsMoreMenuOpen(false);
                        setIsConfirmDeleteOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 size={14} />
                      <span>{isBR ? 'Excluir nota' : 'Delete note'}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
        )}
      </div>

      {/* COLLAPSIBLE CUSTOMIZATION SHEET + COMPACT 1-ROW BOTTOM BAR (Only in Edit Mode) */}
      {!isPreviewMode && (
        <>
          {studioTab !== null && (
            <div
              className="fixed bottom-[54px] left-1/2 z-30 w-full max-w-3xl -translate-x-1/2 overflow-hidden rounded-t-3xl border-t border-x shadow-[0_-16px_44px_rgba(0,0,0,0.42)] backdrop-blur-xl transition-transform"
              style={{
                backgroundColor: theme.isDarkSurface ? 'rgba(18,18,22,0.98)' : 'rgba(255,253,248,0.98)',
                borderColor: theme.border,
                color: theme.textPrimary,
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Sheet Drag Handle + Header */}
              <div
                className="flex items-center justify-between border-b px-4 py-2"
                style={{ borderColor: theme.border }}
              >
                <div className="w-8" />
                <button
                  type="button"
                  onClick={() => setStudioTab(null)}
                  className="flex flex-col items-center gap-1 py-0.5 cursor-pointer"
                  aria-label={isBR ? 'Recolher painel' : 'Collapse panel'}
                >
                  <span
                    className="h-1 w-10 rounded-full opacity-40"
                    style={{ backgroundColor: theme.textSecondary }}
                  />
                  <span className="text-[11px] font-black tracking-wide" style={{ color: theme.textPrimary }}>
                    {studioTab === 'personalizar'
                      ? (isBR ? 'Personalizar' : 'Customize')
                      : studioTab === 'elementos'
                      ? (isBR ? 'Elementos' : 'Elements')
                      : studioTab === 'gifs'
                      ? 'GIFs'
                      : (isBR ? 'Modelos' : 'Templates')}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setStudioTab(null)}
                  className="flex h-8 w-8 items-center justify-center rounded-full border transition-colors cursor-pointer"
                  style={{
                    backgroundColor: theme.elevatedSurface,
                    borderColor: theme.border,
                    color: theme.textPrimary,
                  }}
                  aria-label={isBR ? 'Fechar painel' : 'Close panel'}
                >
                  <X size={15} />
                </button>
              </div>

          {/* TAB 1: PERSONALIZAR (Themes, Fonts, Colors, Stickers Strip) */}
          {studioTab === 'personalizar' && (
            <div className="max-h-60 overflow-y-auto px-4 py-3 space-y-3">
              {/* Theme Picker Row */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs font-bold" style={{ color: theme.textPrimary }}>
                    {isBR ? 'Tema' : 'Theme'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsAllThemesOpen(true)}
                    className="flex items-center gap-0.5 text-[11px] font-bold hover:underline cursor-pointer"
                    style={{ color: theme.textSecondary }}
                  >
                    <span>{isBR ? 'Ver todos' : 'See all'}</span>
                    <ChevronRight size={13} />
                  </button>
                </div>
                <div className="flex gap-2.5 overflow-x-auto pb-1">
                  {catalogThemes.slice(0, 8).map((tItem) => {
                    const selected = note.themeId === tItem.id;
                    const thumbUrl = resolveNoteBannerUrl(
                      tItem.defaultBannerPresetId ? { type: 'preset', presetId: tItem.defaultBannerPresetId } : null,
                      catalogBanners
                    );
                    return (
                      <button
                        key={tItem.id}
                        type="button"
                        onClick={() => handleSelectTheme(tItem.id)}
                        className="flex shrink-0 flex-col items-center gap-1 cursor-pointer"
                      >
                        <div
                          className="relative h-14 w-16 overflow-hidden rounded-xl border-2 transition-all"
                          style={{
                            borderColor: selected ? '#FFC629' : theme.border,
                            backgroundColor: tItem.cardSurface,
                          }}
                        >
                          {thumbUrl && <img src={thumbUrl} alt={tItem.name} className="h-full w-full object-cover" />}
                          {selected && (
                            <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#FFC629] text-black">
                              <Check size={10} strokeWidth={3.5} />
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] font-semibold" style={{ color: selected ? theme.textPrimary : theme.textSecondary }}>
                          {tItem.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Font + Color Split Row */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-xs font-bold" style={{ color: theme.textPrimary }}>
                      {isBR ? 'Fonte' : 'Font'}
                    </span>
                    <div className="flex items-center gap-1 text-[10px]">
                      {(['both', 'title', 'body'] as const).map((tMode) => (
                        <button
                          key={tMode}
                          type="button"
                          onClick={() => setFontTarget(tMode)}
                          className="rounded-md px-1.5 py-0.5 font-bold cursor-pointer"
                          style={{
                            backgroundColor: fontTarget === tMode ? '#FFC629' : theme.elevatedSurface,
                            color: fontTarget === tMode ? '#0A0A0A' : theme.textSecondary,
                          }}
                        >
                          {tMode === 'both' ? (isBR ? 'Tudo' : 'All') : tMode === 'title' ? (isBR ? 'Título' : 'Title') : (isBR ? 'Texto' : 'Body')}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-1.5 overflow-x-auto pb-1">
                    {NOTE_FONTS.map((f) => {
                      const activeFontId = fontTarget === 'title' ? titleFont.id : bodyFont.id;
                      const isSel = activeFontId === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => handleSelectFont(f.id)}
                          className="flex h-10 min-w-[46px] shrink-0 flex-col items-center justify-center rounded-xl border px-2 cursor-pointer"
                          style={{
                            borderColor: isSel ? '#FFC629' : theme.border,
                            backgroundColor: isSel ? theme.elevatedSurface : 'transparent',
                            color: theme.textPrimary,
                          }}
                          title={f.label}
                        >
                          <span className="text-sm font-bold leading-none" style={{ fontFamily: f.cssFamily }}>
                            {f.shortLabel}
                          </span>
                          <span className="mt-0.5 text-[8px] opacity-65">{f.label.split(' ')[0]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <span className="mb-1.5 block text-xs font-bold" style={{ color: theme.textPrimary }}>
                    {isBR ? 'Cores de Destaque' : 'Accent Colors'}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {NOTE_ACCENT_SWATCHES.slice(0, 6).map((sw) => {
                      const selected = accentColor.toLowerCase() === sw.hex.toLowerCase();
                      return (
                        <button
                          key={sw.id}
                          type="button"
                          onClick={() => onChangeNote((prev) => ({ ...prev, colorConfig: { ...prev.colorConfig, accentColor: sw.hex } }))}
                          className="h-7 w-7 rounded-full border-2 transition-transform hover:scale-110 cursor-pointer"
                          style={{
                            backgroundColor: sw.hex,
                            borderColor: selected ? theme.textPrimary : 'transparent',
                            boxShadow: selected ? `0 0 0 2px ${theme.cardSurface}` : undefined,
                          }}
                          aria-label={sw.label}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Quick Stickers Row */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs font-bold" style={{ color: theme.textPrimary }}>
                    {isBR ? 'Adesivos e ícones' : 'Stickers & icons'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setStickerTargetPlacement('inline');
                      setIsAllStickersOpen(true);
                    }}
                    className="flex items-center gap-0.5 text-[11px] font-bold hover:underline cursor-pointer"
                    style={{ color: theme.textSecondary }}
                  >
                    <span>{isBR ? 'Ver mais' : 'See more'}</span>
                    <ChevronRight size={13} />
                  </button>
                </div>
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {STICKER_LIBRARY.slice(0, 10).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => handleInsertSticker(st.id, st.animated ? 'animated' : 'svg')}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border hover:scale-105 transition-transform cursor-pointer"
                      style={{ backgroundColor: theme.elevatedSurface, borderColor: theme.border }}
                      title={isBR ? st.labelPt : st.labelEn}
                    >
                      {st.renderSvg(30)}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setStickerTargetPlacement('inline');
                      setIsAllStickersOpen(true);
                    }}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border cursor-pointer"
                    style={{ backgroundColor: theme.elevatedSurface, borderColor: theme.border, color: theme.textPrimary }}
                  >
                    <Plus size={18} />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ELEMENTOS (Rich Blocks + Typography Controls) */}
          {studioTab === 'elementos' && (
            <div className="max-h-60 overflow-y-auto px-4 py-3 space-y-3">
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {(
                  [
                    { type: 'paragraph', icon: Type, pt: 'Parágrafo', en: 'Paragraph' },
                    { type: 'heading', icon: Heading2, pt: 'Subtítulo', en: 'Heading' },
                    { type: 'checklist', icon: CheckSquare, pt: 'Checklist', en: 'Checklist' },
                    { type: 'bullet_list', icon: List, pt: 'Lista', en: 'Bullets' },
                    { type: 'numbered_list', icon: ListOrdered, pt: 'Numerada', en: 'Numbered' },
                    { type: 'quote', icon: Quote, pt: 'Citação', en: 'Quote' },
                    { type: 'callout', icon: MessageSquareHeart, pt: 'Destaque', en: 'Callout' },
                    { type: 'divider', icon: Minus, pt: 'Divisor', en: 'Divider' },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() => addBlock(item.type)}
                      className="flex items-center gap-2 rounded-xl border px-2.5 py-2 text-xs font-bold transition-colors hover:opacity-90 cursor-pointer"
                      style={{ backgroundColor: theme.elevatedSurface, borderColor: theme.border, color: theme.textPrimary }}
                    >
                      <Icon size={14} style={{ color: accentColor }} />
                      <span className="truncate">{isBR ? item.pt : item.en}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => blockImageInputRef.current?.click()}
                  className="flex items-center gap-2 rounded-xl border px-2.5 py-2 text-xs font-bold cursor-pointer"
                  style={{ backgroundColor: theme.elevatedSurface, borderColor: theme.border, color: theme.textPrimary }}
                >
                  <ImageIcon size={14} style={{ color: accentColor }} />
                  <span className="truncate">{isBR ? 'Foto' : 'Photo'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsLinkModalOpen(true)}
                  className="flex items-center gap-2 rounded-xl border px-2.5 py-2 text-xs font-bold cursor-pointer"
                  style={{ backgroundColor: theme.elevatedSurface, borderColor: theme.border, color: theme.textPrimary }}
                >
                  <Link2 size={14} style={{ color: accentColor }} />
                  <span className="truncate">{isBR ? 'Link' : 'Link Card'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => addBlock('caption')}
                  className="flex items-center gap-2 rounded-xl border px-2.5 py-2 text-xs font-bold cursor-pointer"
                  style={{ backgroundColor: theme.elevatedSurface, borderColor: theme.border, color: theme.textPrimary }}
                >
                  <Edit3 size={14} style={{ color: accentColor }} />
                  <span className="truncate">{isBR ? 'Anotação' : 'Caption'}</span>
                </button>
              </div>

              {/* Typography & Text Color Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2.5" style={{ borderColor: theme.border }}>
                <div className="flex items-center gap-1">
                  {(['sm', 'md', 'lg'] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => onChangeNote((prev) => ({ ...prev, fontConfig: { ...prev.fontConfig, sizeScale: sz } }))}
                      className="rounded-lg border px-2 py-1 text-[10px] font-bold uppercase cursor-pointer"
                      style={{
                        borderColor: theme.border,
                        backgroundColor: (note.fontConfig?.sizeScale || 'md') === sz ? '#FFC629' : 'transparent',
                        color: (note.fontConfig?.sizeScale || 'md') === sz ? '#0A0A0A' : theme.textSecondary,
                      }}
                    >
                      {sz}
                    </button>
                  ))}
                  {(['left', 'center', 'right'] as const).map((al) => (
                    <button
                      key={al}
                      type="button"
                      onClick={() => onChangeNote((prev) => ({ ...prev, fontConfig: { ...prev.fontConfig, align: al } }))}
                      className="rounded-lg border p-1.5 cursor-pointer"
                      style={{
                        borderColor: theme.border,
                        backgroundColor: globalAlign === al ? '#FFC629' : 'transparent',
                        color: globalAlign === al ? '#0A0A0A' : theme.textSecondary,
                      }}
                    >
                      {al === 'left' ? <AlignLeft size={12} /> : al === 'center' ? <AlignCenter size={12} /> : <AlignRight size={12} />}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  {NOTE_TEXT_SWATCHES.slice(0, 6).map((tw) => (
                    <button
                      key={tw.id}
                      type="button"
                      onClick={() => {
                        if (activeBlock) {
                          updateBlock(activeBlock.id, (b) => ({ ...b, textColor: tw.hex || undefined }));
                        } else {
                          onChangeNote((prev) => ({ ...prev, colorConfig: { ...prev.colorConfig, textColor: tw.hex } }));
                        }
                      }}
                      className="h-5 w-5 rounded-full border cursor-pointer"
                      style={{
                        backgroundColor: tw.hex || theme.textPrimary,
                        borderColor: theme.border,
                      }}
                      title={isBR ? tw.labelPt : tw.labelEn}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: GIFs & Animated Stickers */}
          {studioTab === 'gifs' && (
            <div className="max-h-60 overflow-y-auto px-4 py-3 space-y-2.5">
              <form onSubmit={handleSearchGifs} className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
                  <input
                    type="text"
                    value={gifQuery}
                    onChange={(e) => setGifQuery(e.target.value)}
                    placeholder={isBR ? 'Buscar adesivos animados e GIFs...' : 'Search animated stickers & GIFs...'}
                    className="w-full rounded-xl border bg-transparent py-1.5 pl-8 pr-3 text-xs focus:outline-none"
                    style={{ borderColor: theme.border, color: theme.textPrimary }}
                  />
                </div>
                {giphyConfigured && (
                  <button
                    type="submit"
                    className="rounded-xl bg-[#FFC629] px-3 py-1.5 text-xs font-black text-black cursor-pointer"
                  >
                    {isBR ? 'Buscar' : 'Go'}
                  </button>
                )}
              </form>

              <div className="flex items-center gap-1.5 overflow-x-auto text-[11px] font-bold">
                {(
                  [
                    { id: 'trending', pt: 'Em alta', en: 'Trending' },
                    { id: 'categories', pt: 'Categorias', en: 'Categories' },
                    { id: 'recents', pt: 'Recentes', en: 'Recents' },
                    { id: 'favorites', pt: 'Favoritos', en: 'Favorites' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setGifTabMode(m.id)}
                    className="rounded-lg px-2.5 py-1 shrink-0 cursor-pointer"
                    style={{
                      backgroundColor: gifTabMode === m.id ? '#FFC629' : theme.elevatedSurface,
                      color: gifTabMode === m.id ? '#0A0A0A' : theme.textSecondary,
                    }}
                  >
                    {isBR ? m.pt : m.en}
                  </button>
                ))}
              </div>

              {gifTabMode === 'categories' && (
                <div className="flex gap-1.5 overflow-x-auto text-[10px]">
                  {['all', 'cute', 'cozy', 'y2k', 'love', 'tucky'].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setGifCategory(cat)}
                      className="rounded-full border px-2.5 py-0.5 uppercase font-bold cursor-pointer"
                      style={{
                        borderColor: gifCategory === cat ? '#FFC629' : theme.border,
                        color: theme.textPrimary,
                      }}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                {filteredAnimatedStickers.map((st) => {
                  const isFav = favStickerIds.includes(st.id);
                  return (
                    <div
                      key={st.id}
                      className="relative flex flex-col items-center justify-center rounded-xl border p-2"
                      style={{ backgroundColor: theme.elevatedSurface, borderColor: theme.border }}
                    >
                      <button
                        type="button"
                        onClick={() => handleInsertSticker(st.id, 'animated')}
                        className={`cursor-pointer ${st.animationClass || ''}`}
                        title={isBR ? st.labelPt : st.labelEn}
                      >
                        {st.renderSvg(40)}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleFavSticker(st.id)}
                        className="absolute right-1 top-1 opacity-75 hover:opacity-100 cursor-pointer"
                        aria-label="Favorite"
                      >
                        <Heart size={10} fill={isFav ? '#FB7185' : 'none'} color={isFav ? '#FB7185' : theme.textMuted} />
                      </button>
                    </div>
                  );
                })}

                {remoteGifs.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => handleInsertSticker(g.id, 'gif', g.url)}
                    className="overflow-hidden rounded-xl border cursor-pointer"
                    style={{ borderColor: theme.border }}
                  >
                    <img src={g.previewUrl || g.url} alt={g.title} className="h-14 w-full object-cover" />
                  </button>
                ))}
              </div>

              {giphyConfigured === false && !isLoadingGifs && (
                <p className="text-[10px] opacity-65">
                  {isBR
                    ? 'Coleção animada Tucky pronta offline! Para buscar GIFs externos do GIPHY, configure GIPHY_API_KEY no servidor.'
                    : 'Built-in animated stickers work offline. Configure GIPHY_API_KEY on the server to enable live external GIF search.'}
                </p>
              )}
            </div>
          )}

          {/* TAB 4: MODELOS (12 Curated Templates) */}
          {studioTab === 'modelos' && (
            <div className="max-h-60 overflow-y-auto px-4 py-3">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {NOTE_TEMPLATES.map((tpl) => {
                  const tplTheme = getTheme(tpl.themeId);
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => onApplyTemplate(tpl)}
                      className="flex flex-col rounded-xl border p-2.5 text-left transition-transform hover:scale-[1.02] cursor-pointer"
                      style={{
                        backgroundColor: tplTheme.cardSurface,
                        borderColor: tplTheme.border,
                        color: tplTheme.textPrimary,
                      }}
                    >
                      <span className="truncate text-xs font-black">{isBR ? tpl.namePt : tpl.nameEn}</span>
                      <span className="mt-0.5 truncate text-[10px]" style={{ color: tplTheme.textSecondary }}>
                        {tplTheme.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
            </div>
          )}

          {/* Compact 1-Row Bottom Studio Bar (~54px tall, unobstructed writing) */}
          <nav
            className="fixed bottom-0 left-1/2 z-30 h-[54px] w-full max-w-3xl -translate-x-1/2 border-t backdrop-blur-lg shadow-[0_-8px_24px_rgba(0,0,0,0.22)]"
            style={{
              backgroundColor: theme.isDarkSurface ? 'rgba(18,18,22,0.96)' : 'rgba(255,253,248,0.96)',
              borderColor: theme.border,
              color: theme.textPrimary,
            }}
            aria-label={isBR ? 'Barra de personalização' : 'Customization bar'}
          >
            <div className="grid h-full grid-cols-4 text-[11px] font-bold">
              {(
                [
                  { id: 'personalizar', icon: Palette, labelPt: 'Personalizar', labelEn: 'Customize' },
                  { id: 'elementos', icon: Shapes, labelPt: 'Elementos', labelEn: 'Elements' },
                  { id: 'gifs', icon: PlayCircle, labelPt: 'GIFs', labelEn: 'GIFs' },
                  { id: 'modelos', icon: LayoutTemplate, labelPt: 'Modelos', labelEn: 'Templates' },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const isActive = studioTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStudioTab((prev) => (prev === tab.id ? null : tab.id))}
                    className="relative flex items-center justify-center gap-1.5 min-h-[44px] px-1 transition-colors cursor-pointer"
                    style={{ color: isActive ? theme.textPrimary : theme.textSecondary }}
                    aria-expanded={isActive}
                  >
                    <Icon size={16} style={{ color: isActive ? accentColor : theme.textSecondary }} />
                    <span className="truncate">{isBR ? tab.labelPt : tab.labelEn}</span>
                    {isActive && (
                      <span
                        className="absolute top-0 left-3 right-3 h-0.5 rounded-full"
                        style={{ backgroundColor: '#FFC629' }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </nav>
        </>
      )}

      {/* MODAL: BANNER PICKER & CUSTOM UPLOAD */}
      {isBannerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center sm:p-4" onClick={() => setIsBannerModalOpen(false)}>
          <div className="tucky-notes-surface flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border-2 border-black bg-[#FAF6EE] sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-black/10 px-5 py-3.5">
              <h3 className="text-base font-black text-neutral-900">
                {isBR ? 'Escolher Banner da Nota' : 'Choose Note Banner'}
              </h3>
              <button type="button" onClick={() => setIsBannerModalOpen(false)} className="flex h-8 w-8 items-center justify-center rounded-xl border border-black/15 bg-white text-neutral-800 cursor-pointer">
                <X size={16} />
              </button>
            </div>

            {/* Live Preview before applying */}
            <div className="px-5 pt-4">
              <div className="relative h-32 w-full overflow-hidden rounded-2xl border-2 border-black/15 bg-neutral-200">
                {resolveNoteBannerUrl(previewBanner, catalogBanners) ? (
                  <img src={resolveNoteBannerUrl(previewBanner, catalogBanners)!} alt="Preview" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs font-bold text-neutral-500">
                    {isBR ? 'Sem banner (visual limpo)' : 'No banner (clean canvas)'}
                  </div>
                )}
                {previewBanner?.overlayTag && (
                  <span className="absolute right-4 top-3 font-handwriting text-xl font-bold text-white drop-shadow">
                    {previewBanner.overlayTag}
                  </span>
                )}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => bannerUploadInputRef.current?.click()}
                  disabled={isUploadingBanner}
                  className="flex items-center gap-1.5 rounded-xl border-2 border-black bg-white px-3 py-1.5 text-xs font-black text-neutral-900 cursor-pointer"
                >
                  <Upload size={14} />
                  <span>{isUploadingBanner ? (isBR ? 'Otimizando...' : 'Uploading...') : (isBR ? 'Enviar imagem' : 'Upload image')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewBanner({ type: 'none' })}
                  className="rounded-xl border border-black/20 bg-white px-3 py-1.5 text-xs font-bold text-neutral-700 cursor-pointer"
                >
                  {isBR ? 'Remover banner' : 'Remove banner'}
                </button>
                <input
                  type="text"
                  value={previewBanner?.overlayTag || ''}
                  onChange={(e) => setPreviewBanner((prev) => (prev ? { ...prev, overlayTag: e.target.value } : { type: 'none', overlayTag: e.target.value }))}
                  placeholder={isBR ? 'Frase sutil no canto (ex: good vibes ♡)' : 'Optional corner text (e.g. good vibes ♡)'}
                  className="flex-1 min-w-[170px] rounded-xl border border-black/20 bg-white px-3 py-1.5 text-xs text-neutral-900"
                />
              </div>
            </div>

            {/* 7 Aesthetic Categories */}
            <div className="flex gap-1.5 overflow-x-auto px-5 pt-3 pb-1">
              {BANNER_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setBannerCategory(cat.id)}
                  className={`shrink-0 rounded-full border px-3 py-1 text-xs font-bold cursor-pointer ${
                    bannerCategory === cat.id ? 'border-black bg-[#FFC629] text-black' : 'border-black/15 bg-white text-neutral-700'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="grid flex-1 grid-cols-1 gap-3 overflow-y-auto px-5 py-3 sm:grid-cols-3">
              {catalogBanners.filter((b) => b.category === bannerCategory).length === 0 ? (
                <div className="col-span-full flex flex-col items-center justify-center rounded-2xl border border-dashed border-black/20 py-10 text-center text-xs font-semibold text-neutral-500">
                  {isBR ? 'Nenhum banner publicado nesta categoria.' : 'No banners published in this category.'}
                </div>
              ) : (
                catalogBanners.filter((b) => b.category === bannerCategory).map((preset) => {
                  const selected = previewBanner?.presetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setPreviewBanner({ type: 'preset', presetId: preset.id, overlayTag: previewBanner?.overlayTag })}
                      className={`overflow-hidden rounded-2xl border-2 text-left cursor-pointer ${
                        selected ? 'border-[#FFC629] ring-2 ring-[#FFC629]/40' : 'border-black/15'
                      }`}
                    >
                      <img src={preset.src} alt={preset.labelEn} className="h-24 w-full object-cover" />
                      <div className="bg-white px-2.5 py-1.5 text-[11px] font-bold text-neutral-800">
                        {isBR ? preset.labelPt : preset.labelEn}
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-black/10 bg-white px-5 py-3">
              <button
                type="button"
                onClick={() => setIsBannerModalOpen(false)}
                className="rounded-xl border border-black/20 px-4 py-2 text-xs font-bold text-neutral-700 cursor-pointer"
              >
                {isBR ? 'Cancelar' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onChangeNote((prev) => ({ ...prev, banner: previewBanner?.type === 'none' ? null : previewBanner }));
                  setIsBannerModalOpen(false);
                }}
                className="rounded-xl border-2 border-black bg-[#FFC629] px-5 py-2 text-xs font-black text-black cursor-pointer"
              >
                {isBR ? 'Aplicar Banner' : 'Apply Banner'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ALL 8 THEMES */}
      {isAllThemesOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center sm:p-4" onClick={() => setIsAllThemesOpen(false)}>
          <div className="tucky-notes-surface flex max-h-[82vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border-2 border-black bg-[#FAF6EE] sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-black/10 px-5 py-3.5">
              <h3 className="text-base font-black text-neutral-900">{isBR ? 'Todos os Temas' : 'All Note Themes'}</h3>
              <button type="button" onClick={() => setIsAllThemesOpen(false)} className="flex h-8 w-8 items-center justify-center rounded-xl border border-black/15 bg-white text-neutral-800 cursor-pointer">
                <X size={16} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 overflow-y-auto p-4 sm:grid-cols-2">
              {catalogThemes.map((tItem) => {
                const selected = note.themeId === tItem.id;
                const thumbUrl = resolveNoteBannerUrl(
                  tItem.defaultBannerPresetId ? { type: 'preset', presetId: tItem.defaultBannerPresetId } : null,
                  catalogBanners
                );
                return (
                  <button
                    key={tItem.id}
                    type="button"
                    onClick={() => {
                      handleSelectTheme(tItem.id);
                      setIsAllThemesOpen(false);
                    }}
                    className={`tucky-note-themed overflow-hidden rounded-2xl border-2 text-left cursor-pointer ${
                      selected ? 'ring-2 ring-[#FFC629]' : ''
                    }`}
                    style={{
                      backgroundColor: tItem.cardSurface,
                      borderColor: selected ? '#FFC629' : tItem.border,
                      color: tItem.textPrimary,
                      ['--note-text-primary' as any]: tItem.textPrimary,
                    }}
                  >
                    {thumbUrl && <img src={thumbUrl} alt={tItem.name} className="h-20 w-full object-cover" />}
                    <div className="p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-black">{tItem.name}</span>
                        <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: tItem.accent }} />
                      </div>
                      <p className="mt-0.5 text-[11px]" style={{ color: tItem.textSecondary }}>
                        {isBR ? tItem.taglinePt : tItem.taglineEn}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ALL STICKERS & 16 CATEGORIES */}
      {isAllStickersOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center sm:p-4" onClick={() => setIsAllStickersOpen(false)}>
          <div className="tucky-notes-surface flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border-2 border-black bg-[#FAF6EE] sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-black/10 px-5 py-3.5">
              <h3 className="text-base font-black text-neutral-900">
                {isBR ? 'Biblioteca de Adesivos e Ícones' : 'Stickers & Icons Library'}
              </h3>
              <button type="button" onClick={() => setIsAllStickersOpen(false)} className="flex h-8 w-8 items-center justify-center rounded-xl border border-black/15 bg-white text-neutral-800 cursor-pointer">
                <X size={16} />
              </button>
            </div>

            <div className="px-5 pt-3 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[180px]">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                  <input
                    type="text"
                    value={stickerSearch}
                    onChange={(e) => setStickerSearch(e.target.value)}
                    placeholder={isBR ? 'Buscar coração, gato, estrela, washi...' : 'Search cat, heart, star, bow...'}
                    className="w-full rounded-xl border border-black/20 bg-white py-1.5 pl-8 pr-3 text-xs text-neutral-900"
                  />
                </div>
                <select
                  value={stickerTargetPlacement}
                  onChange={(e) => setStickerTargetPlacement(e.target.value as any)}
                  className="rounded-xl border border-black/20 bg-white px-2.5 py-1.5 text-xs font-bold text-neutral-800"
                >
                  <option value="inline">{isBR ? 'Inserir no corpo' : 'Insert in body'}</option>
                  <option value="banner-corner">{isBR ? 'Canto do banner' : 'Banner corner'}</option>
                  <option value="title-right">{isBR ? 'Ao lado do título' : 'Next to title'}</option>
                </select>
              </div>

              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {STICKER_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setStickerCategory(cat.id)}
                    className={`shrink-0 rounded-full border px-3 py-1 text-xs font-bold cursor-pointer ${
                      stickerCategory === cat.id ? 'border-black bg-[#FFC629] text-black' : 'border-black/15 bg-white text-neutral-700'
                    }`}
                  >
                    {isBR ? cat.labelPt : cat.labelEn}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid flex-1 grid-cols-3 gap-2.5 overflow-y-auto p-5 sm:grid-cols-5">
              {filteredLibraryStickers.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => handleInsertSticker(st.id, st.animated ? 'animated' : 'svg')}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-black/10 bg-white p-3 hover:border-black cursor-pointer"
                >
                  <div className={st.animationClass || ''}>{st.renderSvg(46)}</div>
                  <span className="truncate w-full text-center text-[10px] font-bold text-neutral-700">
                    {isBR ? st.labelPt : st.labelEn}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: EMBED URL OR SAVED TUCKY LINK */}
      {isLinkModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center sm:p-4" onClick={() => setIsLinkModalOpen(false)}>
          <div className="tucky-notes-surface flex max-h-[84vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border-2 border-black bg-[#FAF6EE] sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-black/10 px-5 py-3.5">
              <h3 className="text-base font-black text-neutral-900">
                {isBR ? 'Incorporar Link na Nota' : 'Embed Link Card'}
              </h3>
              <button type="button" onClick={() => setIsLinkModalOpen(false)} className="flex h-8 w-8 items-center justify-center rounded-xl border border-black/15 bg-white text-neutral-800 cursor-pointer">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleAddExternalLinkBlock} className="p-5 pb-3 space-y-2 border-b border-black/10">
              <label className="block text-xs font-black text-neutral-800">
                {isBR ? 'Colar qualquer URL' : 'Paste any URL'}
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={linkInputUrl}
                  onChange={(e) => setLinkInputUrl(e.target.value)}
                  placeholder="https://viajandobem.com/santorini..."
                  className="flex-1 rounded-xl border-2 border-black bg-white px-3 py-2 text-xs text-neutral-900"
                />
                <button
                  type="submit"
                  disabled={isFetchingLink}
                  className="rounded-xl border-2 border-black bg-[#FFC629] px-4 py-2 text-xs font-black text-black cursor-pointer"
                >
                  {isFetchingLink ? '...' : (isBR ? 'Adicionar' : 'Add')}
                </button>
              </div>
            </form>

            <div className="flex-1 overflow-y-auto p-5 pt-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-neutral-800">
                  {isBR ? 'Ou escolha dos seus links salvos no Tucky' : 'Or attach from your saved Tucky links'}
                </span>
              </div>
              <input
                type="text"
                value={linkSearchQuery}
                onChange={(e) => setLinkSearchQuery(e.target.value)}
                placeholder={isBR ? 'Filtrar links salvos...' : 'Filter saved links...'}
                className="w-full rounded-xl border border-black/20 bg-white px-3 py-1.5 text-xs text-neutral-900"
              />
              <div className="space-y-2 pt-1">
                {filteredSavedLinks.length === 0 ? (
                  <p className="py-4 text-center text-xs text-neutral-500">
                    {isBR ? 'Nenhum link salvo encontrado.' : 'No saved links found.'}
                  </p>
                ) : (
                  filteredSavedLinks.map((lnk) => (
                    <button
                      key={lnk.id}
                      type="button"
                      onClick={() => handleAttachSavedTuckyLink(lnk)}
                      className="flex w-full items-center gap-3 rounded-2xl border border-black/15 bg-white p-2.5 text-left hover:border-black cursor-pointer"
                    >
                      {lnk.imageUrl ? (
                        <img src={lnk.imageUrl} alt={lnk.title} className="h-11 w-14 shrink-0 rounded-xl object-cover" />
                      ) : (
                        <div className="flex h-11 w-14 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                          <Link2 size={16} />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-neutral-900">{lnk.title || lnk.url}</p>
                        <p className="truncate text-[11px] text-neutral-500">{lnk.domain}</p>
                      </div>
                      <Plus size={16} className="shrink-0 text-neutral-600" />
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: DATE & MOOD PICKER */}
      {isDateMoodOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4" onClick={() => setIsDateMoodOpen(false)}>
          <div className="tucky-notes-surface w-full max-w-sm rounded-3xl border-2.5 border-black bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-black text-neutral-900">
              {isBR ? 'Data e Humor da Nota' : 'Note Date & Mood'}
            </h3>
            <div className="mt-3 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-neutral-700">{isBR ? 'Data exibida' : 'Displayed Date'}</label>
                <input
                  type="text"
                  value={note.noteDate || ''}
                  onChange={(e) => onChangeNote((prev) => ({ ...prev, noteDate: e.target.value }))}
                  placeholder={isBR ? 'Ex: Hoje, 12 de Mai' : 'e.g. Today, May 12'}
                  className="w-full rounded-xl border-2 border-black bg-white px-3 py-2 text-xs text-neutral-900"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-neutral-700">{isBR ? 'Como você está se sentindo?' : 'Mood'}</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {NOTE_MOOD_OPTIONS.map((m) => {
                    const label = isBR ? m.labelPt : m.labelEn;
                    const active = note.mood === label || note.mood === `${m.emoji} ${label}`;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onChangeNote((prev) => ({ ...prev, mood: active ? '' : label }))}
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer ${
                          active ? 'border-black bg-[#FFC629] text-black' : 'border-black/15 bg-neutral-50 text-neutral-800'
                        }`}
                      >
                        <span>{m.emoji}</span>
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setIsDateMoodOpen(false)}
                className="rounded-xl border-2 border-black bg-[#FFC629] px-5 py-2 text-xs font-black text-black cursor-pointer"
              >
                {isBR ? 'Pronto' : 'Done'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EXPORT / SHARE MODAL */}
      <NoteExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        note={note}
        isBR={isBR}
        onShowToast={onShowToast}
      />

      {/* DELETE CONFIRMATION MODAL */}
      {isConfirmDeleteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4" onClick={() => !isDeleting && setIsConfirmDeleteOpen(false)}>
          <div className="tucky-notes-surface w-full max-w-sm rounded-3xl border-2.5 border-black bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-black text-neutral-900">{isBR ? 'Excluir esta nota?' : 'Delete this note?'}</h3>
            <p className="mt-1.5 text-xs font-semibold text-neutral-600">
              {isBR ? 'Essa ação não pode ser desfeita.' : 'This action cannot be undone.'}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setIsConfirmDeleteOpen(false)} className="rounded-xl border border-black/20 px-4 py-2 text-xs font-bold text-neutral-700 cursor-pointer">
                {isBR ? 'Cancelar' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={async () => {
                  setIsDeleting(true);
                  try {
                    await onDelete();
                  } finally {
                    setIsDeleting(false);
                  }
                }}
                className="rounded-xl border-2 border-black bg-rose-500 px-4 py-2 text-xs font-black text-white cursor-pointer"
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
