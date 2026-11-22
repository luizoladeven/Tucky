import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  BookOpen,
  Image as ImageIcon,
  Palette,
  Plus,
  Upload,
  Send,
  Archive,
  Trash2,
  Edit3,
  Check,
  X,
  Loader2,
  AlertCircle,
  Eye,
  ArrowLeft,
  Layers,
  Sun,
  Moon,
} from 'lucide-react';
import { adminApi } from '../adminApi';
import {
  AdminNoteBannerItem,
  AdminNotesCatalogResponse,
  AdminNoteThemeItem,
  NotesBannerCategoryId,
  NotesCatalogStatus,
} from '../types';
import { ConfirmModal } from '../components/ConfirmModal';
import { AdminLoadingState } from '../components/AdminLoadingState';
import { BANNER_CATEGORIES, resolveCatalogImageSrc } from '../../features/notes/notesBanners';
import { NOTE_FONTS, getNoteFont } from '../../features/notes/notesThemes';
import { compressImageToDataUrl } from '../../features/notes/notesSanitize';
import { invalidateNotesCatalog } from '../../features/notes/notesCatalogStore';

type SubSection = 'banners' | 'themes';
type StatusFilter = 'all' | 'published' | 'draft';

interface ThemeDraftState {
  mode: 'create' | 'edit';
  editingId?: string;
  id: string;
  name: string;
  taglinePt: string;
  taglineEn: string;
  isDarkSurface: boolean;
  canvasBg: string;
  cardSurface: string;
  elevatedSurface: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentContrast: string;
  border: string;
  divider: string;
  defaultTitleFont: string;
  defaultBodyFont: string;
  defaultBannerPresetId: string;
  patternStyle: string;
}

const PATTERN_OPTIONS = [
  { id: 'minimal-clean', label: 'Minimalista Limpo' },
  { id: 'paper-dots', label: 'Papel Pontilhado' },
  { id: 'starfield', label: 'Céu Estrelado' },
  { id: 'hearts-soft', label: 'Corações Suaves' },
  { id: 'library-grain', label: 'Grão Clássico' },
  { id: 'botanical-wash', label: 'Botânico Suave' },
  { id: 'y2k-grid', label: 'Grade Y2K' },
  { id: 'warm-grid', label: 'Grade Quente' },
];

const QUICK_PALETTE_STARTERS = [
  {
    label: 'Terracota Solar',
    isDarkSurface: false,
    canvasBg: '#F9ECE4',
    cardSurface: '#FFFBF8',
    elevatedSurface: '#F3DDD0',
    textPrimary: '#3A1F16',
    textSecondary: '#7B4E3E',
    textMuted: '#A87D6D',
    accent: '#E0643C',
    accentContrast: '#FFFFFF',
    border: '#E5C3B0',
    divider: '#E5C3B0',
  },
  {
    label: 'Veludo Oceano',
    isDarkSurface: true,
    canvasBg: '#0B1522',
    cardSurface: '#122033',
    elevatedSurface: '#1B2E47',
    textPrimary: '#EEF6FF',
    textSecondary: '#9DB8D6',
    textMuted: '#6583A6',
    accent: '#38BDF8',
    accentContrast: '#0A1929',
    border: '#274263',
    divider: '#274263',
  },
  {
    label: 'Matcha & Creme',
    isDarkSurface: false,
    canvasBg: '#EDF3E5',
    cardSurface: '#FCFEF9',
    elevatedSurface: '#E0EAD3',
    textPrimary: '#213019',
    textSecondary: '#556B49',
    textMuted: '#839977',
    accent: '#65A30D',
    accentContrast: '#FFFFFF',
    border: '#C7D9B4',
    divider: '#C7D9B4',
  },
  {
    label: 'Berry Noturno',
    isDarkSurface: true,
    canvasBg: '#1B0E1A',
    cardSurface: '#281526',
    elevatedSurface: '#371E35',
    textPrimary: '#FFF1FA',
    textSecondary: '#D9A7CB',
    textMuted: '#996D8E',
    accent: '#F472B6',
    accentContrast: '#1F0C1C',
    border: '#4D2B4A',
    divider: '#4D2B4A',
  },
];

function createEmptyThemeDraft(): ThemeDraftState {
  return {
    mode: 'create',
    id: '',
    name: '',
    taglinePt: '',
    taglineEn: '',
    isDarkSurface: false,
    canvasBg: '#F7F1E5',
    cardSurface: '#FFFDF8',
    elevatedSurface: '#EFE4D0',
    textPrimary: '#231B14',
    textSecondary: '#665344',
    textMuted: '#968372',
    accent: '#FFC629',
    accentContrast: '#111111',
    border: '#DECDB1',
    divider: '#E5D9C3',
    defaultTitleFont: 'lora',
    defaultBodyFont: 'dm-sans',
    defaultBannerPresetId: '',
    patternStyle: 'paper-dots',
  };
}

function parseHexToRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace('#', '');
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  return null;
}

function getRelativeLuminance(rgb: [number, number, number]): number {
  const [r, g, b] = rgb.map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function computeContrastRatio(hexA: string, hexB: string): number | null {
  const rgbA = parseHexToRgb(hexA);
  const rgbB = parseHexToRgb(hexB);
  if (!rgbA || !rgbB) return null;
  const lumA = getRelativeLuminance(rgbA);
  const lumB = getRelativeLuminance(rgbB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 10) / 10;
}

function normalizeColorForPicker(color: string, fallback = '#CCCCCC'): string {
  return /^#[0-9a-fA-F]{6}$/.test(color.trim()) ? color.trim() : fallback;
}

export const TuckyNotesAdminView: React.FC = () => {
  const [catalog, setCatalog] = useState<AdminNotesCatalogResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const [subSection, setSubSection] = useState<SubSection>('banners');
  const [selectedCategory, setSelectedCategory] = useState<'all' | NotesBannerCategoryId>('all');
  const [bannerStatusFilter, setBannerStatusFilter] = useState<StatusFilter>('all');
  const [themeStatusFilter, setThemeStatusFilter] = useState<StatusFilter>('all');

  // Banner Modal state
  const [isBannerModalOpen, setIsBannerModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<AdminNoteBannerItem | null>(null);
  const [bannerFormCategory, setBannerFormCategory] = useState<NotesBannerCategoryId>('midnight');
  const [bannerFormLabelPt, setBannerFormLabelPt] = useState('');
  const [bannerFormLabelEn, setBannerFormLabelEn] = useState('');
  const [bannerFormImageUrl, setBannerFormImageUrl] = useState('');
  const [bannerFormError, setBannerFormError] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isSavingBanner, setIsSavingBanner] = useState(false);
  const bannerFileInputRef = useRef<HTMLInputElement>(null);

  // Theme Editor state
  const [themeDraft, setThemeDraft] = useState<ThemeDraftState | null>(null);
  const [themeFormError, setThemeFormError] = useState<string | null>(null);
  const [isSavingTheme, setIsSavingTheme] = useState(false);

  // Confirm Deletion / Toggle Loading
  const [deleteTarget, setDeleteTarget] = useState<
    | { kind: 'banner'; item: AdminNoteBannerItem }
    | { kind: 'theme'; item: AdminNoteThemeItem }
    | null
  >(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const showNotice = useCallback((text: string, type: 'success' | 'error' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => {
      setToastMsg((prev) => (prev?.text === text ? null : prev));
    }, 3600);
  }, []);

  const loadCatalog = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await adminApi.getNotesCatalog();
      setCatalog(data);
    } catch (err: any) {
      setError(err.message || 'Não foi possível carregar os dados do Tucky Notes.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  // --- BANNER HANDLERS ---

  const handleOpenNewBanner = (presetCat?: NotesBannerCategoryId) => {
    setEditingBanner(null);
    setBannerFormCategory(presetCat || (selectedCategory !== 'all' ? selectedCategory : 'midnight'));
    setBannerFormLabelPt('');
    setBannerFormLabelEn('');
    setBannerFormImageUrl('');
    setBannerFormError(null);
    setIsBannerModalOpen(true);
  };

  const handleOpenEditBanner = (banner: AdminNoteBannerItem) => {
    setEditingBanner(banner);
    setBannerFormCategory(banner.category);
    setBannerFormLabelPt(banner.labelPt);
    setBannerFormLabelEn(banner.labelEn);
    setBannerFormImageUrl(banner.imageUrl);
    setBannerFormError(null);
    setIsBannerModalOpen(true);
  };

  const handleBannerFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsUploadingImage(true);
    setBannerFormError(null);
    try {
      const dataUrl = await compressImageToDataUrl(file, {
        maxWidth: 1200,
        maxHeight: 900,
        maxBytes: 420 * 1024,
        quality: 0.85,
      });
      setBannerFormImageUrl(dataUrl);
      if (!bannerFormLabelPt.trim()) {
        const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ').trim();
        setBannerFormLabelPt(cleanName.slice(0, 60));
        if (!bannerFormLabelEn.trim()) {
          setBannerFormLabelEn(cleanName.slice(0, 60));
        }
      }
    } catch (err: any) {
      setBannerFormError(err.message || 'Erro ao processar imagem selecionada.');
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleSaveBanner = async (targetStatus: NotesCatalogStatus) => {
    if (!bannerFormLabelPt.trim()) {
      setBannerFormError('Informe um título para o banner.');
      return;
    }
    if (!bannerFormImageUrl.trim()) {
      setBannerFormError('Suba uma imagem do seu dispositivo ou informe uma URL válida.');
      return;
    }

    setIsSavingBanner(true);
    setBannerFormError(null);
    try {
      const payload = {
        category: bannerFormCategory,
        labelPt: bannerFormLabelPt.trim(),
        labelEn: bannerFormLabelEn.trim() || bannerFormLabelPt.trim(),
        imageUrl: bannerFormImageUrl.trim(),
        status: targetStatus,
      };

      if (editingBanner) {
        await adminApi.updateNoteBanner(editingBanner.id, payload);
        showNotice(
          targetStatus === 'published'
            ? 'Banner atualizado e publicado no Tucky Notes!'
            : 'Banner salvo como rascunho.'
        );
      } else {
        await adminApi.createNoteBanner(payload);
        showNotice(
          targetStatus === 'published'
            ? 'Novo banner publicado no Tucky Notes!'
            : 'Novo banner salvo nos rascunhos.'
        );
      }

      setIsBannerModalOpen(false);
      invalidateNotesCatalog();
      await loadCatalog();
    } catch (err: any) {
      setBannerFormError(err.message || 'Erro ao salvar banner.');
    } finally {
      setIsSavingBanner(false);
    }
  };

  const handleToggleBannerStatus = async (banner: AdminNoteBannerItem) => {
    const nextStatus: NotesCatalogStatus = banner.status === 'published' ? 'draft' : 'published';
    setTogglingId(`banner-${banner.id}`);
    try {
      await adminApi.updateNoteBanner(banner.id, { status: nextStatus });
      showNotice(
        nextStatus === 'published'
          ? `Banner "${banner.labelPt}" publicado no Tucky Notes!`
          : `Banner "${banner.labelPt}" movido para rascunho.`
      );
      invalidateNotesCatalog();
      await loadCatalog();
    } catch (err: any) {
      showNotice(err.message || 'Erro ao alterar status do banner.', 'error');
    } finally {
      setTogglingId(null);
    }
  };

  // --- THEME HANDLERS ---

  const handleOpenNewTheme = () => {
    setThemeFormError(null);
    setThemeDraft(createEmptyThemeDraft());
  };

  const handleOpenEditTheme = (theme: AdminNoteThemeItem) => {
    setThemeFormError(null);
    setThemeDraft({
      mode: 'edit',
      editingId: theme.id,
      id: theme.id,
      name: theme.name,
      taglinePt: theme.taglinePt,
      taglineEn: theme.taglineEn,
      isDarkSurface: theme.isDarkSurface,
      canvasBg: theme.canvasBg,
      cardSurface: theme.cardSurface,
      elevatedSurface: theme.elevatedSurface,
      textPrimary: theme.textPrimary,
      textSecondary: theme.textSecondary,
      textMuted: theme.textMuted,
      accent: theme.accent,
      accentContrast: theme.accentContrast,
      border: theme.border,
      divider: theme.divider,
      defaultTitleFont: theme.defaultTitleFont,
      defaultBodyFont: theme.defaultBodyFont,
      defaultBannerPresetId: theme.defaultBannerPresetId,
      patternStyle: theme.patternStyle || 'minimal-clean',
    });
  };

  const handleSaveTheme = async (targetStatus: NotesCatalogStatus) => {
    if (!themeDraft) return;
    if (!themeDraft.name.trim()) {
      setThemeFormError('Informe o nome do tema.');
      return;
    }

    setIsSavingTheme(true);
    setThemeFormError(null);
    try {
      const palette = {
        canvasBg: themeDraft.canvasBg,
        cardSurface: themeDraft.cardSurface,
        elevatedSurface: themeDraft.elevatedSurface,
        textPrimary: themeDraft.textPrimary,
        textSecondary: themeDraft.textSecondary,
        textMuted: themeDraft.textMuted,
        accent: themeDraft.accent,
        accentContrast: themeDraft.accentContrast,
        border: themeDraft.border,
        divider: themeDraft.divider,
      };

      if (themeDraft.mode === 'edit' && themeDraft.editingId) {
        await adminApi.updateNoteTheme(themeDraft.editingId, {
          name: themeDraft.name.trim(),
          taglinePt: themeDraft.taglinePt.trim(),
          taglineEn: themeDraft.taglineEn.trim() || themeDraft.taglinePt.trim(),
          isDarkSurface: themeDraft.isDarkSurface,
          palette,
          defaultTitleFont: themeDraft.defaultTitleFont,
          defaultBodyFont: themeDraft.defaultBodyFont,
          defaultBannerPresetId: themeDraft.defaultBannerPresetId,
          patternStyle: themeDraft.patternStyle,
          status: targetStatus,
        });
        showNotice(
          targetStatus === 'published'
            ? `Tema "${themeDraft.name}" atualizado e publicado!`
            : `Tema "${themeDraft.name}" salvo como rascunho.`
        );
      } else {
        await adminApi.createNoteTheme({
          id: themeDraft.id.trim() || undefined,
          name: themeDraft.name.trim(),
          taglinePt: themeDraft.taglinePt.trim(),
          taglineEn: themeDraft.taglineEn.trim() || themeDraft.taglinePt.trim(),
          isDarkSurface: themeDraft.isDarkSurface,
          palette,
          defaultTitleFont: themeDraft.defaultTitleFont,
          defaultBodyFont: themeDraft.defaultBodyFont,
          defaultBannerPresetId: themeDraft.defaultBannerPresetId,
          patternStyle: themeDraft.patternStyle,
          status: targetStatus,
        });
        showNotice(
          targetStatus === 'published'
            ? `Novo tema "${themeDraft.name}" publicado no Tucky Notes!`
            : `Novo tema "${themeDraft.name}" salvo nos rascunhos.`
        );
      }

      setThemeDraft(null);
      invalidateNotesCatalog();
      await loadCatalog();
    } catch (err: any) {
      setThemeFormError(err.message || 'Erro ao salvar tema.');
    } finally {
      setIsSavingTheme(false);
    }
  };

  const handleToggleThemeStatus = async (theme: AdminNoteThemeItem) => {
    const nextStatus: NotesCatalogStatus = theme.status === 'published' ? 'draft' : 'published';
    setTogglingId(`theme-${theme.id}`);
    try {
      await adminApi.updateNoteTheme(theme.id, { status: nextStatus });
      showNotice(
        nextStatus === 'published'
          ? `Tema "${theme.name}" publicado no Tucky Notes!`
          : `Tema "${theme.name}" movido para rascunho.`
      );
      invalidateNotesCatalog();
      await loadCatalog();
    } catch (err: any) {
      showNotice(err.message || 'Erro ao alterar status do tema.', 'error');
    } finally {
      setTogglingId(null);
    }
  };

  // --- DELETE HANDLER ---

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      if (deleteTarget.kind === 'banner') {
        await adminApi.deleteNoteBanner(deleteTarget.item.id);
        showNotice(`Banner "${deleteTarget.item.labelPt}" removido.`);
      } else {
        await adminApi.deleteNoteTheme(deleteTarget.item.id);
        if (themeDraft?.editingId === deleteTarget.item.id) {
          setThemeDraft(null);
        }
        showNotice(`Tema "${deleteTarget.item.name}" removido.`);
      }
      setDeleteTarget(null);
      invalidateNotesCatalog();
      await loadCatalog();
    } catch (err: any) {
      showNotice(err.message || 'Erro ao remover item.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading && !catalog) {
    return <AdminLoadingState message="Carregando estúdio do Tucky Notes e métricas dos livros..." />;
  }

  if (error && !catalog) {
    return (
      <div className="rounded-3xl border-3 border-black bg-white p-8 text-center shadow-[5px_5px_0px_#000000]">
        <AlertCircle size={32} className="mx-auto mb-3 text-rose-500" />
        <h3 className="text-base font-black text-neutral-900">Falha ao carregar Tucky Notes Admin</h3>
        <p className="mt-1 text-xs font-medium text-neutral-600">{error}</p>
        <button
          type="button"
          onClick={loadCatalog}
          className="tucky-admin-cta mt-4 rounded-xl border-2 border-black bg-[#FFE600] px-5 py-2 text-xs font-black text-black shadow-[3px_3px_0px_#000000] cursor-pointer"
        >
          Tentar novamente
        </button>
      </div>
    );
  }

  const stats = catalog?.stats || {
    totalBooks: 0,
    publishedBanners: 0,
    draftBanners: 0,
    totalBanners: 0,
    publishedThemes: 0,
    draftThemes: 0,
    totalThemes: 0,
  };
  const themeDistribution = catalog?.themeDistribution || [];
  const allBanners = catalog?.banners || [];
  const allThemes = catalog?.themes || [];

  const filteredBanners = allBanners.filter((b) => {
    if (selectedCategory !== 'all' && b.category !== selectedCategory) return false;
    if (bannerStatusFilter !== 'all' && b.status !== bannerStatusFilter) return false;
    return true;
  });

  const filteredThemes = allThemes.filter((t) => {
    if (themeStatusFilter !== 'all' && t.status !== themeStatusFilter) return false;
    return true;
  });

  const bannerPreviewResolved = resolveCatalogImageSrc(bannerFormImageUrl, editingBanner?.id);

  // Category groups to display
  const categoriesToRender =
    selectedCategory === 'all'
      ? BANNER_CATEGORIES
      : BANNER_CATEGORIES.filter((c) => c.id === selectedCategory);

  const contrastRatio = themeDraft
    ? computeContrastRatio(themeDraft.cardSurface, themeDraft.textPrimary)
    : null;

  const selectedThemeBanner = themeDraft?.defaultBannerPresetId
    ? allBanners.find((b) => b.id === themeDraft.defaultBannerPresetId)
    : null;
  const selectedThemeBannerSrc = selectedThemeBanner
    ? resolveCatalogImageSrc(selectedThemeBanner.imageUrl, selectedThemeBanner.id)
    : '';

  return (
    <div className="space-y-6">
      {/* Inline Notification Toast */}
      {toastMsg && (
        <div
          className={`flex items-center justify-between gap-3 rounded-2xl border-2 border-black px-4 py-3 text-xs font-black shadow-[3px_3px_0px_#000000] ${
            toastMsg.type === 'error'
              ? 'bg-rose-200 text-rose-950'
              : 'bg-emerald-200 text-emerald-950'
          }`}
        >
          <div className="flex items-center gap-2">
            {toastMsg.type === 'error' ? <AlertCircle size={16} /> : <Check size={16} />}
            <span>{toastMsg.text}</span>
          </div>
          <button type="button" onClick={() => setToastMsg(null)} className="cursor-pointer">
            <X size={14} />
          </button>
        </div>
      )}

      {/* TOP SECTION: Books KPIs & Per-Theme Distribution */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left KPI Stack */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-5 lg:grid-cols-1">
          {/* Total Books KPI */}
          <div className="tucky-admin-kpi-pro rounded-3xl border-3 border-black bg-[#FFE600] p-5 shadow-[4px_4px_0px_#000000]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-black uppercase tracking-wider text-neutral-800">
                  Livros (Notas) Criados
                </p>
                <div className="mt-1 text-3xl font-black tracking-tight text-neutral-950 tabular-nums">
                  {stats.totalBooks}
                </div>
                <p className="mt-1 text-[11px] font-semibold text-neutral-800/80">
                  Total de cadernos ativos na estante dos usuários
                </p>
              </div>
              <div className="tucky-admin-kpi-pro-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-black bg-white shadow-[2px_2px_0px_#000000]">
                <BookOpen size={20} className="text-black" />
              </div>
            </div>
          </div>

          {/* Banners & Themes Ready Counters */}
          <div className="grid grid-cols-2 gap-3 sm:col-span-2 lg:col-span-1">
            <div className="tucky-admin-card rounded-2xl border-2 border-black bg-white p-4 shadow-[3px_3px_0px_#000000]">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-wider text-neutral-500">
                  Banners
                </span>
                <ImageIcon size={15} className="text-neutral-600" />
              </div>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span className="text-2xl font-black text-neutral-900 tabular-nums">
                  {stats.publishedBanners}
                </span>
                <span className="text-[11px] font-bold text-emerald-600">publicados</span>
              </div>
              <div className="mt-0.5 text-[11px] font-semibold text-neutral-500 tabular-nums">
                {stats.draftBanners} em rascunho · {stats.totalBanners} total
              </div>
            </div>

            <div className="tucky-admin-card rounded-2xl border-2 border-black bg-white p-4 shadow-[3px_3px_0px_#000000]">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-wider text-neutral-500">
                  Temas
                </span>
                <Palette size={15} className="text-neutral-600" />
              </div>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span className="text-2xl font-black text-neutral-900 tabular-nums">
                  {stats.publishedThemes}
                </span>
                <span className="text-[11px] font-bold text-emerald-600">publicados</span>
              </div>
              <div className="mt-0.5 text-[11px] font-semibold text-neutral-500 tabular-nums">
                {stats.draftThemes} em rascunho · {stats.totalThemes} total
              </div>
            </div>
          </div>
        </div>

        {/* Right: Distribution by Theme Used */}
        <div className="tucky-admin-card rounded-3xl border-3 border-black bg-white p-5 shadow-[4px_4px_0px_#000000] lg:col-span-7 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-black/10">
            <div>
              <h2 className="text-sm font-black text-neutral-900 flex items-center gap-2">
                <Layers size={16} />
                Distribuição de Livros por Tema Usado
              </h2>
              <p className="text-[11px] font-medium text-neutral-500">
                Preferência estética dos usuários entre os temas ativos e legados
              </p>
            </div>
            <span className="rounded-lg border border-black/15 bg-neutral-100 px-2.5 py-1 text-[10px] font-black text-neutral-700 tabular-nums">
              {themeDistribution.length} {themeDistribution.length === 1 ? 'tema em uso' : 'temas em uso'}
            </span>
          </div>

          {themeDistribution.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
              <BookOpen size={24} className="mb-2 text-neutral-400" />
              <p className="text-xs font-bold text-neutral-600">
                Nenhum livro foi criado pelos usuários ainda.
              </p>
              <p className="mt-0.5 text-[11px] text-neutral-400">
                Assim que os cadernos forem criados no Tucky Notes, a distribuição aparecerá aqui.
              </p>
            </div>
          ) : (
            <div className="mt-3 space-y-2.5 max-h-56 overflow-y-auto pr-1">
              {themeDistribution.map((item) => (
                <div key={item.themeId} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/30"
                        style={{
                          background: `linear-gradient(135deg, ${item.cardSurface} 50%, ${item.accent} 50%)`,
                        }}
                      />
                      <span className="font-bold text-neutral-900 truncate">{item.themeName}</span>
                      {item.isRemoved && (
                        <span className="rounded-md bg-rose-100 px-1.5 py-0.5 text-[9px] font-black uppercase text-rose-700">
                          Removido
                        </span>
                      )}
                      {!item.isRemoved && item.status === 'draft' && (
                        <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[9px] font-black uppercase text-amber-800">
                          Rascunho
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0 font-bold text-neutral-700 tabular-nums">
                      <span>{item.count} {item.count === 1 ? 'livro' : 'livros'}</span>
                      <span className="text-[11px] text-neutral-400">({item.percentage}%)</span>
                    </div>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-100 border border-black/10">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.max(4, item.percentage)}%`,
                        backgroundColor: item.accent || '#FFC629',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* SECTION SWITCHER: Banners vs Theme Studio */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-2xl border-2 border-black bg-white p-1 shadow-[3px_3px_0px_#000000] self-start">
          <button
            type="button"
            onClick={() => {
              setSubSection('banners');
              setThemeDraft(null);
            }}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-black transition-all cursor-pointer ${
              subSection === 'banners'
                ? 'tucky-admin-seg-active bg-black text-white shadow-[2px_2px_0px_#000000]'
                : 'text-neutral-700 hover:bg-neutral-100'
            }`}
          >
            <ImageIcon size={15} />
            <span>Banners por Categoria</span>
            <span className="rounded-md bg-black/15 px-1.5 py-0.5 text-[10px] tabular-nums">
              {allBanners.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSubSection('themes')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-black transition-all cursor-pointer ${
              subSection === 'themes'
                ? 'tucky-admin-seg-active bg-black text-white shadow-[2px_2px_0px_#000000]'
                : 'text-neutral-700 hover:bg-neutral-100'
            }`}
          >
            <Palette size={15} />
            <span>Editor de Temas</span>
            <span className="rounded-md bg-black/15 px-1.5 py-0.5 text-[10px] tabular-nums">
              {allThemes.length}
            </span>
          </button>
        </div>

        {subSection === 'banners' ? (
          <button
            type="button"
            onClick={() => handleOpenNewBanner()}
            className="tucky-admin-cta flex items-center justify-center gap-2 rounded-2xl border-2 border-black bg-[#FFE600] px-5 py-2.5 text-xs font-black uppercase tracking-wider text-neutral-950 shadow-[3px_3px_0px_#000000] hover:translate-y-[-1px] active:translate-y-[1px] transition-all cursor-pointer"
          >
            <Upload size={15} />
            <span>Subir Banner Local</span>
          </button>
        ) : (
          !themeDraft && (
            <button
              type="button"
              onClick={handleOpenNewTheme}
              className="tucky-admin-cta flex items-center justify-center gap-2 rounded-2xl border-2 border-black bg-[#FFE600] px-5 py-2.5 text-xs font-black uppercase tracking-wider text-neutral-950 shadow-[3px_3px_0px_#000000] hover:translate-y-[-1px] active:translate-y-[1px] transition-all cursor-pointer"
            >
              <Plus size={16} />
              <span>Criar Novo Tema</span>
            </button>
          )
        )}
      </div>

      {/* ===================================================================== */}
      {/* SUB-SECTION 1: BANNERS POR CATEGORIA                                  */}
      {/* ===================================================================== */}
      {subSection === 'banners' && (
        <div className="space-y-5">
          {/* Category Pills & Status Filter */}
          <div className="tucky-admin-card rounded-3xl border-2 border-black bg-white p-4 shadow-[3px_3px_0px_#000000] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`rounded-xl border-2 px-3 py-1.5 text-xs font-black transition-all cursor-pointer ${
                    selectedCategory === 'all'
                      ? 'tucky-admin-seg-active border-black bg-black text-white'
                      : 'border-black/15 bg-neutral-50 text-neutral-700 hover:bg-neutral-100'
                  }`}
                >
                  Todas ({allBanners.length})
                </button>
                {BANNER_CATEGORIES.map((cat) => {
                  const catCount = allBanners.filter((b) => b.category === cat.id).length;
                  const active = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`rounded-xl border-2 px-3 py-1.5 text-xs font-black transition-all cursor-pointer ${
                        active
                          ? 'tucky-admin-seg-active border-black bg-black text-white'
                          : 'border-black/15 bg-neutral-50 text-neutral-700 hover:bg-neutral-100'
                      }`}
                    >
                      {cat.label} ({catCount})
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1 rounded-xl border border-black/20 bg-neutral-50 p-1">
                {(
                  [
                    { id: 'all', label: 'Todos' },
                    { id: 'published', label: 'Publicados' },
                    { id: 'draft', label: 'Rascunhos' },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setBannerStatusFilter(st.id)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-black transition-all cursor-pointer ${
                      bannerStatusFilter === st.id
                        ? 'tucky-admin-seg-active bg-black text-white'
                        : 'text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Category-Grouped Banners */}
          {categoriesToRender.map((cat) => {
            const catBanners = filteredBanners.filter((b) => b.category === cat.id);
            return (
              <section
                key={cat.id}
                className="tucky-admin-card rounded-3xl border-2 border-black bg-white p-5 shadow-[4px_4px_0px_#000000]"
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-black/10 pb-3">
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-sm font-black text-neutral-900">{cat.label}</h3>
                    <span className="rounded-lg border border-black/15 bg-neutral-100 px-2 py-0.5 text-[10px] font-black text-neutral-700 tabular-nums">
                      {catBanners.length} {catBanners.length === 1 ? 'banner' : 'banners'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenNewBanner(cat.id)}
                    className="tucky-admin-manage-btn inline-flex items-center gap-1.5 rounded-xl border-2 border-black bg-white px-3 py-1.5 text-[11px] font-black text-neutral-900 shadow-[2px_2px_0px_#000000] hover:bg-[#FFE600] cursor-pointer"
                  >
                    <Plus size={13} />
                    <span>Subir em {cat.label}</span>
                  </button>
                </div>

                {catBanners.length === 0 ? (
                  <div className="rounded-2xl border-2 border-dashed border-black/15 bg-neutral-50/70 py-8 text-center">
                    <ImageIcon size={22} className="mx-auto mb-1.5 text-neutral-400" />
                    <p className="text-xs font-bold text-neutral-600">
                      Nenhum banner encontrado nesta categoria para o filtro atual.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {catBanners.map((banner) => {
                      const imgSrc = resolveCatalogImageSrc(banner.imageUrl, banner.id);
                      const isToggling = togglingId === `banner-${banner.id}`;
                      return (
                        <div
                          key={banner.id}
                          className="tucky-admin-card flex flex-col overflow-hidden rounded-2xl border-2 border-black bg-[#FAF6EE] shadow-[3px_3px_0px_#000000]"
                        >
                          {/* Book-cover Aspect Preview */}
                          <div className="relative h-36 w-full overflow-hidden bg-neutral-900">
                            {imgSrc ? (
                              <img
                                src={imgSrc}
                                alt={banner.labelPt}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center text-xs font-bold text-neutral-400">
                                Sem imagem
                              </div>
                            )}

                            {/* Subtle 3D Book Spine Shading on Left so Admin visualizes final cover look */}
                            <div
                              className="pointer-events-none absolute inset-y-0 left-0 w-3"
                              style={{
                                background:
                                  'linear-gradient(90deg, rgba(0,0,0,0.48), rgba(255,255,255,0.18) 45%, rgba(0,0,0,0.28))',
                              }}
                            />
                            <div
                              className="pointer-events-none absolute inset-0"
                              style={{
                                background:
                                  'linear-gradient(to top, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.15) 55%, transparent 100%)',
                              }}
                            />

                            {/* Badges */}
                            <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                              {banner.isDefault && (
                                <span className="rounded-lg border border-black/40 bg-white/90 px-2 py-0.5 text-[9px] font-black uppercase text-neutral-900">
                                  Padrão
                                </span>
                              )}
                              <span
                                className={`rounded-lg border border-black px-2 py-0.5 text-[9px] font-black uppercase ${
                                  banner.status === 'published'
                                    ? 'bg-emerald-300 text-neutral-950'
                                    : 'bg-amber-300 text-neutral-950'
                                }`}
                              >
                                {banner.status === 'published' ? 'Publicado' : 'Rascunho'}
                              </span>
                            </div>

                            <div className="absolute inset-x-0 bottom-2.5 pl-5 pr-3" style={{ color: '#FFFFFF' }}>
                              <div className="truncate text-sm font-black drop-shadow" style={{ color: '#FFFFFF' }}>
                                {banner.labelPt}
                              </div>
                              <div className="truncate text-[10px] font-semibold" style={{ color: 'rgba(255,255,255,0.82)' }}>
                                {banner.labelEn}
                              </div>
                            </div>
                          </div>

                          {/* Banner Action Bar */}
                          <div className="flex items-center justify-between gap-2 border-t-2 border-black bg-white p-2.5">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleOpenEditBanner(banner)}
                                className="tucky-admin-btn-amber inline-flex items-center gap-1 rounded-xl border-2 border-black bg-amber-200 px-2.5 py-1.5 text-[11px] font-black text-neutral-950 shadow-[1px_1px_0px_#000000] hover:bg-amber-300 cursor-pointer"
                              >
                                <Edit3 size={12} />
                                <span>Editar</span>
                              </button>
                              <button
                                type="button"
                                disabled={isToggling}
                                onClick={() => handleToggleBannerStatus(banner)}
                                className={`inline-flex items-center gap-1 rounded-xl border-2 border-black px-2.5 py-1.5 text-[11px] font-black shadow-[1px_1px_0px_#000000] cursor-pointer disabled:opacity-50 ${
                                  banner.status === 'published'
                                    ? 'tucky-admin-manage-btn bg-neutral-100 text-neutral-900 hover:bg-neutral-200'
                                    : 'tucky-admin-btn-green bg-emerald-300 text-neutral-950 hover:bg-emerald-400'
                                }`}
                              >
                                {isToggling ? (
                                  <Loader2 size={12} className="animate-spin" />
                                ) : banner.status === 'published' ? (
                                  <Archive size={12} />
                                ) : (
                                  <Send size={12} />
                                )}
                                <span>{banner.status === 'published' ? 'Rascunho' : 'Publicar'}</span>
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => setDeleteTarget({ kind: 'banner', item: banner })}
                              className="tucky-admin-btn-rose inline-flex h-8 w-8 items-center justify-center rounded-xl border-2 border-black bg-rose-200 text-rose-950 shadow-[1px_1px_0px_#000000] hover:bg-rose-300 cursor-pointer"
                              title="Remover banner"
                              aria-label="Remover banner"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* ===================================================================== */}
      {/* SUB-SECTION 2: EDITOR DE TEMAS MULTICOLORIDOS                         */}
      {/* ===================================================================== */}
      {subSection === 'themes' && !themeDraft && (
        <div className="space-y-4">
          {/* Status Filter Bar */}
          <div className="tucky-admin-card flex flex-wrap items-center justify-between gap-3 rounded-3xl border-2 border-black bg-white p-4 shadow-[3px_3px_0px_#000000]">
            <div>
              <h3 className="text-sm font-black text-neutral-900">
                Catálogo de Temas do Tucky Notes
              </h3>
              <p className="text-[11px] font-medium text-neutral-500">
                Edite cores e fontes dos temas existentes, crie novos temas multicoloridos ou remova qualquer item
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-xl border border-black/20 bg-neutral-50 p-1">
              {(
                [
                  { id: 'all', label: `Todos (${allThemes.length})` },
                  { id: 'published', label: `Publicados (${stats.publishedThemes})` },
                  { id: 'draft', label: `Rascunhos (${stats.draftThemes})` },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setThemeStatusFilter(st.id)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-black transition-all cursor-pointer ${
                    themeStatusFilter === st.id
                      ? 'tucky-admin-seg-active bg-black text-white'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {filteredThemes.length === 0 ? (
            <div className="tucky-admin-card rounded-3xl border-2 border-black bg-white py-12 text-center shadow-[3px_3px_0px_#000000]">
              <Palette size={28} className="mx-auto mb-2 text-neutral-400" />
              <p className="text-sm font-black text-neutral-700">
                Nenhum tema encontrado para o filtro selecionado.
              </p>
              <button
                type="button"
                onClick={handleOpenNewTheme}
                className="tucky-admin-cta mt-4 inline-flex items-center gap-2 rounded-xl border-2 border-black bg-[#FFE600] px-4 py-2 text-xs font-black text-black shadow-[2px_2px_0px_#000000] cursor-pointer"
              >
                <Plus size={14} />
                <span>Criar Novo Tema</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredThemes.map((t) => {
                const isToggling = togglingId === `theme-${t.id}`;
                const titleFont = getNoteFont(t.defaultTitleFont);
                return (
                  <div
                    key={t.id}
                    className="tucky-admin-card flex flex-col overflow-hidden rounded-3xl border-2 border-black bg-white shadow-[4px_4px_0px_#000000]"
                  >
                    {/* Live Theme Palette Banner Header */}
                    <div
                      className="tucky-note-themed relative p-4 border-b-2 border-black"
                      style={{
                        backgroundColor: t.canvasBg,
                        color: t.textPrimary,
                        ['--note-text-primary' as any]: t.textPrimary,
                      }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div
                          className="rounded-2xl border px-3.5 py-2.5 flex-1 min-w-0 shadow-sm"
                          style={{
                            backgroundColor: t.cardSurface,
                            borderColor: t.border,
                            color: t.textPrimary,
                          }}
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className="h-3.5 w-3.5 rounded-full shrink-0 border border-black/20"
                              style={{ backgroundColor: t.accent }}
                            />
                            <h4
                              className="truncate text-lg font-bold leading-tight"
                              style={{ fontFamily: titleFont.cssFamily }}
                            >
                              {t.name}
                            </h4>
                          </div>
                          <p
                            className="mt-0.5 truncate text-xs"
                            style={{ color: t.textSecondary }}
                          >
                            {t.taglinePt || t.taglineEn || 'Tema personalizado do Tucky Notes'}
                          </p>
                        </div>

                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span
                            className={`rounded-lg border border-black px-2 py-0.5 text-[9px] font-black uppercase ${
                              t.status === 'published'
                                ? 'bg-emerald-300 text-neutral-950'
                                : 'bg-amber-300 text-neutral-950'
                            }`}
                          >
                            {t.status === 'published' ? 'Publicado' : 'Rascunho'}
                          </span>
                          {t.isDefault && (
                            <span className="rounded-lg border border-black/30 bg-white/90 px-2 py-0.5 text-[9px] font-black uppercase text-neutral-900">
                              Padrão
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Multi-color Swatch Strip */}
                      <div className="mt-3 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          {[
                            { c: t.canvasBg, label: 'Fundo' },
                            { c: t.cardSurface, label: 'Página' },
                            { c: t.elevatedSurface, label: 'Elevado' },
                            { c: t.textPrimary, label: 'Texto' },
                            { c: t.accent, label: 'Acento' },
                            { c: t.border, label: 'Borda' },
                          ].map((sw, idx) => (
                            <span
                              key={idx}
                              title={`${sw.label}: ${sw.c}`}
                              className="h-5 w-5 rounded-lg border border-black/30 shadow-xs"
                              style={{ backgroundColor: sw.c }}
                            />
                          ))}
                        </div>
                        <span
                          className="rounded-lg px-2 py-0.5 text-[10px] font-black tabular-nums"
                          style={{
                            backgroundColor: t.elevatedSurface,
                            color: t.textSecondary,
                          }}
                        >
                          {t.booksCount ?? 0} {(t.booksCount ?? 0) === 1 ? 'livro' : 'livros'}
                        </span>
                      </div>
                    </div>

                    {/* Theme Card Footer Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-white">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEditTheme(t)}
                          className="tucky-admin-btn-amber inline-flex items-center gap-1.5 rounded-xl border-2 border-black bg-amber-200 px-3 py-1.5 text-xs font-black text-neutral-950 shadow-[2px_2px_0px_#000000] hover:bg-amber-300 cursor-pointer"
                        >
                          <Edit3 size={13} />
                          <span>Editar Cores</span>
                        </button>

                        <button
                          type="button"
                          disabled={isToggling}
                          onClick={() => handleToggleThemeStatus(t)}
                          className={`inline-flex items-center gap-1.5 rounded-xl border-2 border-black px-3 py-1.5 text-xs font-black shadow-[2px_2px_0px_#000000] cursor-pointer disabled:opacity-50 ${
                            t.status === 'published'
                              ? 'tucky-admin-manage-btn bg-neutral-100 text-neutral-900 hover:bg-neutral-200'
                              : 'tucky-admin-btn-green bg-emerald-300 text-neutral-950 hover:bg-emerald-400'
                          }`}
                        >
                          {isToggling ? (
                            <Loader2 size={13} className="animate-spin" />
                          ) : t.status === 'published' ? (
                            <Archive size={13} />
                          ) : (
                            <Send size={13} />
                          )}
                          <span>{t.status === 'published' ? 'Mover p/ Rascunho' : 'Publicar'}</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ kind: 'theme', item: t })}
                        className="tucky-admin-btn-rose inline-flex items-center gap-1 rounded-xl border-2 border-black bg-rose-200 px-2.5 py-1.5 text-xs font-black text-rose-950 shadow-[2px_2px_0px_#000000] hover:bg-rose-300 cursor-pointer"
                        title="Remover tema"
                      >
                        <Trash2 size={13} />
                        <span className="hidden sm:inline">Remover</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* SUB-SECTION 2B: ESTÚDIO VISUAL DE CRIAÇÃO / EDIÇÃO DE TEMA            */}
      {/* ===================================================================== */}
      {subSection === 'themes' && themeDraft && (
        <div className="tucky-admin-card rounded-3xl border-3 border-black bg-white p-5 sm:p-6 shadow-[5px_5px_0px_#000000] space-y-6">
          {/* Studio Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-black/10 pb-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setThemeDraft(null)}
                className="tucky-admin-manage-btn flex h-9 w-9 items-center justify-center rounded-xl border-2 border-black bg-white text-neutral-900 shadow-[2px_2px_0px_#000000] cursor-pointer"
                aria-label="Voltar para temas"
              >
                <ArrowLeft size={16} />
              </button>
              <div>
                <h3 className="text-base font-black text-neutral-900">
                  {themeDraft.mode === 'edit'
                    ? `Editar Tema: ${themeDraft.name}`
                    : 'Criar Novo Tema Multicolorido'}
                </h3>
                <p className="text-xs font-medium text-neutral-500">
                  Configure todas as cores, fontes e pré-visualize o livro e a página em tempo real
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isSavingTheme}
                onClick={() => handleSaveTheme('draft')}
                className="tucky-admin-manage-btn flex items-center gap-1.5 rounded-xl border-2 border-black bg-white px-4 py-2 text-xs font-black text-neutral-900 shadow-[2px_2px_0px_#000000] cursor-pointer disabled:opacity-50"
              >
                {isSavingTheme ? <Loader2 size={14} className="animate-spin" /> : <Archive size={14} />}
                <span>Salvar Rascunho</span>
              </button>
              <button
                type="button"
                disabled={isSavingTheme}
                onClick={() => handleSaveTheme('published')}
                className="tucky-admin-cta flex items-center gap-1.5 rounded-xl border-2 border-black bg-[#FFE600] px-5 py-2 text-xs font-black uppercase tracking-wider text-neutral-950 shadow-[3px_3px_0px_#000000] cursor-pointer disabled:opacity-50"
              >
                {isSavingTheme ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                <span>Publicar no Tucky Notes</span>
              </button>
            </div>
          </div>

          {themeFormError && (
            <div className="flex items-center gap-2 rounded-2xl border-2 border-rose-600 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-800">
              <AlertCircle size={16} />
              <span>{themeFormError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* LEFT COLUMN: Metadata + 10 Multi-Color Pickers */}
            <div className="space-y-5 xl:col-span-7">
              {/* Quick Palette Starters */}
              <div>
                <span className="mb-2 block text-[11px] font-black uppercase tracking-wider text-neutral-500">
                  Bases Rápidas de Paleta (opcional)
                </span>
                <div className="flex flex-wrap gap-2">
                  {QUICK_PALETTE_STARTERS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        setThemeDraft((prev) =>
                          prev
                            ? {
                                ...prev,
                                isDarkSurface: preset.isDarkSurface,
                                canvasBg: preset.canvasBg,
                                cardSurface: preset.cardSurface,
                                elevatedSurface: preset.elevatedSurface,
                                textPrimary: preset.textPrimary,
                                textSecondary: preset.textSecondary,
                                textMuted: preset.textMuted,
                                accent: preset.accent,
                                accentContrast: preset.accentContrast,
                                border: preset.border,
                                divider: preset.divider,
                              }
                            : prev
                        )
                      }
                      className="flex items-center gap-2 rounded-xl border-2 border-black/20 bg-neutral-50 px-3 py-1.5 text-xs font-bold text-neutral-800 hover:border-black cursor-pointer"
                    >
                      <span
                        className="h-4 w-4 rounded-full border border-black/30"
                        style={{
                          background: `linear-gradient(135deg, ${preset.cardSurface} 50%, ${preset.accent} 50%)`,
                        }}
                      />
                      <span>{preset.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Identity Fields */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-black text-neutral-800">
                    Nome do Tema *
                  </label>
                  <input
                    type="text"
                    value={themeDraft.name}
                    onChange={(e) =>
                      setThemeDraft((prev) => (prev ? { ...prev, name: e.target.value } : prev))
                    }
                    placeholder="Ex: Sunset Terracotta"
                    className="w-full rounded-xl border-2 border-black bg-white px-3 py-2 text-xs font-bold text-neutral-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-black text-neutral-800">
                    Superfície Base
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setThemeDraft((prev) => (prev ? { ...prev, isDarkSurface: false } : prev))
                      }
                      className={`flex items-center justify-center gap-1.5 rounded-xl border-2 px-3 py-2 text-xs font-black cursor-pointer ${
                        !themeDraft.isDarkSurface
                          ? 'tucky-admin-seg-active border-black bg-black text-white'
                          : 'border-black/20 bg-white text-neutral-700'
                      }`}
                    >
                      <Sun size={13} />
                      <span>Claro</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setThemeDraft((prev) => (prev ? { ...prev, isDarkSurface: true } : prev))
                      }
                      className={`flex items-center justify-center gap-1.5 rounded-xl border-2 px-3 py-2 text-xs font-black cursor-pointer ${
                        themeDraft.isDarkSurface
                          ? 'tucky-admin-seg-active border-black bg-black text-white'
                          : 'border-black/20 bg-white text-neutral-700'
                      }`}
                    >
                      <Moon size={13} />
                      <span>Escuro</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-black text-neutral-800">
                    Subtítulo (PT-BR)
                  </label>
                  <input
                    type="text"
                    value={themeDraft.taglinePt}
                    onChange={(e) =>
                      setThemeDraft((prev) => (prev ? { ...prev, taglinePt: e.target.value } : prev))
                    }
                    placeholder="Ex: Tons quentes de pôr do sol"
                    className="w-full rounded-xl border-2 border-black/25 bg-white px-3 py-2 text-xs font-medium text-neutral-900 focus:border-black focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-black text-neutral-800">
                    Tagline (English)
                  </label>
                  <input
                    type="text"
                    value={themeDraft.taglineEn}
                    onChange={(e) =>
                      setThemeDraft((prev) => (prev ? { ...prev, taglineEn: e.target.value } : prev))
                    }
                    placeholder="Ex: Warm sunset tones"
                    className="w-full rounded-xl border-2 border-black/25 bg-white px-3 py-2 text-xs font-medium text-neutral-900 focus:border-black focus:outline-none"
                  />
                </div>
              </div>

              {/* Typography + Default Banner */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-black text-neutral-800">
                    Fonte do Título
                  </label>
                  <select
                    value={themeDraft.defaultTitleFont}
                    onChange={(e) =>
                      setThemeDraft((prev) =>
                        prev ? { ...prev, defaultTitleFont: e.target.value } : prev
                      )
                    }
                    className="w-full rounded-xl border-2 border-black/25 bg-white px-2.5 py-2 text-xs font-bold text-neutral-900 focus:border-black focus:outline-none"
                  >
                    {NOTE_FONTS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-black text-neutral-800">
                    Fonte do Texto
                  </label>
                  <select
                    value={themeDraft.defaultBodyFont}
                    onChange={(e) =>
                      setThemeDraft((prev) =>
                        prev ? { ...prev, defaultBodyFont: e.target.value } : prev
                      )
                    }
                    className="w-full rounded-xl border-2 border-black/25 bg-white px-2.5 py-2 text-xs font-bold text-neutral-900 focus:border-black focus:outline-none"
                  >
                    {NOTE_FONTS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-black text-neutral-800">
                    Textura
                  </label>
                  <select
                    value={themeDraft.patternStyle}
                    onChange={(e) =>
                      setThemeDraft((prev) =>
                        prev ? { ...prev, patternStyle: e.target.value } : prev
                      )
                    }
                    className="w-full rounded-xl border-2 border-black/25 bg-white px-2.5 py-2 text-xs font-bold text-neutral-900 focus:border-black focus:outline-none"
                  >
                    {PATTERN_OPTIONS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-black text-neutral-800">
                    Banner Padrão
                  </label>
                  <select
                    value={themeDraft.defaultBannerPresetId}
                    onChange={(e) =>
                      setThemeDraft((prev) =>
                        prev ? { ...prev, defaultBannerPresetId: e.target.value } : prev
                      )
                    }
                    className="w-full rounded-xl border-2 border-black/25 bg-white px-2.5 py-2 text-xs font-bold text-neutral-900 focus:border-black focus:outline-none"
                  >
                    <option value="">Sem banner automático</option>
                    {allBanners.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.labelPt} ({b.category})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 10 Multi-Color Token Pickers */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-black uppercase tracking-wider text-neutral-500">
                    Paleta Multicolorida do Tema (10 Tokens)
                  </span>
                  {contrastRatio !== null && (
                    <span
                      className={`rounded-lg px-2 py-0.5 text-[10px] font-black ${
                        contrastRatio >= 4.5
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      Contraste texto/página: {contrastRatio}:1{' '}
                      {contrastRatio >= 4.5 ? '(Ótimo)' : '(Baixo)'}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {(
                    [
                      { key: 'canvasBg', label: 'Fundo do Ambiente (Canvas)' },
                      { key: 'cardSurface', label: 'Superfície da Página / Livro' },
                      { key: 'elevatedSurface', label: 'Blocos e Menus Elevados' },
                      { key: 'accent', label: 'Cor de Destaque (Acento)' },
                      { key: 'accentContrast', label: 'Texto sobre o Acento' },
                      { key: 'textPrimary', label: 'Texto Principal' },
                      { key: 'textSecondary', label: 'Texto Secundário' },
                      { key: 'textMuted', label: 'Texto Suave / Metadados' },
                      { key: 'border', label: 'Bordas de Cartões' },
                      { key: 'divider', label: 'Linha Divisória' },
                    ] as const
                  ).map((token) => {
                    const value = themeDraft[token.key];
                    return (
                      <div
                        key={token.key}
                        className="flex items-center justify-between gap-2 rounded-2xl border-2 border-black/15 bg-neutral-50 px-3 py-2"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-[11px] font-black text-neutral-800">
                            {token.label}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <input
                            type="color"
                            value={normalizeColorForPicker(value)}
                            onChange={(e) =>
                              setThemeDraft((prev) =>
                                prev ? { ...prev, [token.key]: e.target.value } : prev
                              )
                            }
                            className="h-8 w-8 cursor-pointer rounded-lg border border-black/25 bg-transparent p-0.5"
                            aria-label={token.label}
                          />
                          <input
                            type="text"
                            value={value}
                            onChange={(e) =>
                              setThemeDraft((prev) =>
                                prev ? { ...prev, [token.key]: e.target.value } : prev
                              )
                            }
                            className="w-24 rounded-lg border border-black/20 bg-white px-2 py-1 font-mono text-[11px] font-bold text-neutral-900"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: LIVE BOOK COVER + OPEN NOTE PAGE PREVIEW */}
            <div className="xl:col-span-5">
              <div
                className="tucky-note-themed sticky top-24 space-y-4 rounded-3xl border-2 border-black p-4 shadow-[4px_4px_0px_#000000]"
                style={{
                  backgroundColor: themeDraft.canvasBg,
                  ['--note-text-primary' as any]: themeDraft.textPrimary,
                }}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider"
                    style={{
                      backgroundColor: themeDraft.elevatedSurface,
                      color: themeDraft.textPrimary,
                      border: `1px solid ${themeDraft.border}`,
                    }}
                  >
                    <Eye size={12} />
                    <span>Prévia ao Vivo no Tucky Notes</span>
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-12 items-start">
                  {/* Live Mini Book Cover */}
                  <div className="sm:col-span-5 flex flex-col items-center">
                    <div
                      className="relative aspect-[3/4] w-36 overflow-hidden rounded-r-[11px] rounded-l-[4px] border shadow-lg flex flex-col justify-end"
                      style={{
                        backgroundColor: themeDraft.cardSurface,
                        borderColor: themeDraft.border,
                      }}
                    >
                      {selectedThemeBannerSrc ? (
                        <>
                          <img
                            src={selectedThemeBannerSrc}
                            alt="Capa do tema"
                            className="absolute inset-0 h-full w-full object-cover"
                          />
                          <div
                            className="pointer-events-none absolute inset-0"
                            style={{
                              background:
                                'linear-gradient(to top, rgba(10,9,13,0.9) 0%, rgba(10,9,13,0.45) 45%, transparent 100%)',
                            }}
                          />
                        </>
                      ) : (
                        <div
                          className="absolute inset-x-0 top-0 h-2.5"
                          style={{ backgroundColor: themeDraft.accent }}
                        />
                      )}

                      {/* 3D Left Spine */}
                      <div
                        className="pointer-events-none absolute inset-y-0 left-0 w-3"
                        style={{
                          background:
                            'linear-gradient(90deg, rgba(0,0,0,0.48) 0%, rgba(255,255,255,0.22) 35%, rgba(0,0,0,0.34) 100%)',
                        }}
                      />

                      <div className="relative z-10 p-2.5 pl-5">
                        <div
                          className="text-sm font-bold leading-tight line-clamp-2"
                          style={{
                            fontFamily: getNoteFont(themeDraft.defaultTitleFont).cssFamily,
                            color: selectedThemeBannerSrc ? '#FFFFFF' : themeDraft.textPrimary,
                          }}
                        >
                          {themeDraft.name || 'Meu Diário'}
                        </div>
                        <div
                          className="mt-0.5 text-[9px] font-medium truncate"
                          style={{
                            color: selectedThemeBannerSrc
                              ? 'rgba(255,255,255,0.82)'
                              : themeDraft.textSecondary,
                          }}
                        >
                          Hoje · Inspirado
                        </div>
                      </div>
                    </div>
                    <span
                      className="mt-1.5 text-[10px] font-bold"
                      style={{ color: themeDraft.textSecondary }}
                    >
                      Capa na Estante
                    </span>
                  </div>

                  {/* Live Open Note Page */}
                  <div className="sm:col-span-7">
                    <div
                      className="overflow-hidden rounded-2xl border shadow-md"
                      style={{
                        backgroundColor: themeDraft.cardSurface,
                        borderColor: themeDraft.border,
                        color: themeDraft.textPrimary,
                      }}
                    >
                      {selectedThemeBannerSrc && (
                        <div className="relative h-20 w-full">
                          <img
                            src={selectedThemeBannerSrc}
                            alt="Banner da página"
                            className="h-full w-full object-cover"
                          />
                          <div
                            className="pointer-events-none absolute inset-0"
                            style={{
                              background: `linear-gradient(to top, ${themeDraft.cardSurface} 0%, transparent 55%)`,
                            }}
                          />
                        </div>
                      )}
                      <div className="p-3.5 space-y-2.5">
                        <div>
                          <div
                            className="text-xl font-bold leading-tight"
                            style={{
                              fontFamily: getNoteFont(themeDraft.defaultTitleFont).cssFamily,
                              color: themeDraft.textPrimary,
                            }}
                          >
                            {themeDraft.name || 'Novo Tema'}
                          </div>
                          <div
                            className="mt-0.5 text-[11px]"
                            style={{
                              fontFamily: getNoteFont(themeDraft.defaultBodyFont).cssFamily,
                              color: themeDraft.textSecondary,
                            }}
                          >
                            {themeDraft.taglinePt || 'Anotações organizadas com a sua paleta'}
                          </div>
                        </div>

                        <div className="h-px w-full" style={{ backgroundColor: themeDraft.divider }} />

                        <div
                          className="space-y-2 text-xs"
                          style={{ fontFamily: getNoteFont(themeDraft.defaultBodyFont).cssFamily }}
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className="flex h-4 w-4 items-center justify-center rounded-sm text-[10px] font-black"
                              style={{
                                backgroundColor: themeDraft.accent,
                                color: themeDraft.accentContrast,
                              }}
                            >
                              ✓
                            </span>
                            <span style={{ color: themeDraft.textPrimary }}>
                              Checklist usando cor de acento
                            </span>
                          </div>

                          <div
                            className="rounded-xl border px-2.5 py-2 text-[11px]"
                            style={{
                              backgroundColor: themeDraft.elevatedSurface,
                              borderColor: themeDraft.border,
                              color: themeDraft.textSecondary,
                            }}
                          >
                            Bloco de destaque com superfície elevada e borda personalizada.
                          </div>

                          <div
                            className="flex items-center justify-between pt-1 text-[10px]"
                            style={{
                              borderTop: `1px solid ${themeDraft.divider}`,
                              color: themeDraft.textMuted,
                            }}
                          >
                            <span>21 nov · ✨ Inspirado</span>
                            <span
                              className="font-bold"
                              style={{ color: themeDraft.accent }}
                            >
                              Tucky Notes
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: UPLOAD LOCAL OU EDITAR BANNER                                  */}
      {/* ===================================================================== */}
      {isBannerModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          onClick={() => !isSavingBanner && setIsBannerModalOpen(false)}
        >
          <div
            className="tucky-admin-card w-full max-w-2xl rounded-3xl border-3 border-black bg-white p-6 shadow-[6px_6px_0px_#000000] max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b-2 border-black/10 pb-3.5">
              <div>
                <h3 className="text-base font-black text-neutral-900">
                  {editingBanner ? 'Editar Banner do Tucky Notes' : 'Subir Banner Local'}
                </h3>
                <p className="text-xs font-medium text-neutral-500">
                  Suba uma imagem do seu computador, escolha a categoria e publique ou salve em rascunho
                </p>
              </div>
              <button
                type="button"
                disabled={isSavingBanner}
                onClick={() => setIsBannerModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-black/20 text-neutral-600 hover:bg-neutral-100 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-12">
              {/* Live Book Cover Preview */}
              <div className="sm:col-span-5 flex flex-col items-center justify-center rounded-2xl border-2 border-black/15 bg-[#FAF6EE] p-4">
                <div className="relative aspect-[3/4] w-36 overflow-hidden rounded-r-[11px] rounded-l-[4px] border border-black/20 bg-neutral-900 shadow-lg flex flex-col justify-end">
                  {bannerPreviewResolved ? (
                    <>
                      <img
                        src={bannerPreviewResolved}
                        alt="Prévia do banner"
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                      <div
                        className="pointer-events-none absolute inset-0"
                        style={{
                          background:
                            'linear-gradient(to top, rgba(10,9,13,0.88) 0%, rgba(10,9,13,0.4) 45%, transparent 100%)',
                        }}
                      />
                    </>
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center p-3 text-center text-[11px] font-bold text-neutral-400">
                      <ImageIcon size={22} className="mb-1.5 opacity-60" />
                      Prévia da capa do livro
                    </div>
                  )}
                  <div
                    className="pointer-events-none absolute inset-y-0 left-0 w-3"
                    style={{
                      background:
                        'linear-gradient(90deg, rgba(0,0,0,0.48), rgba(255,255,255,0.2) 40%, rgba(0,0,0,0.3))',
                    }}
                  />
                  <div className="relative z-10 p-2.5 pl-4 text-white">
                    <div className="truncate text-xs font-black">
                      {bannerFormLabelPt || 'Título do Banner'}
                    </div>
                    <div className="truncate text-[9px] opacity-80">
                      {BANNER_CATEGORIES.find((c) => c.id === bannerFormCategory)?.label}
                    </div>
                  </div>
                </div>
                <span className="mt-2 text-[10px] font-bold text-neutral-500">
                  Visualização em capa inteira
                </span>
              </div>

              {/* Upload & Form Controls */}
              <div className="sm:col-span-7 space-y-3.5">
                {bannerFormError && (
                  <div className="rounded-xl border-2 border-rose-500 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800">
                    {bannerFormError}
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-xs font-black text-neutral-800">
                    Imagem do Banner (Upload Local)
                  </label>
                  <input
                    ref={bannerFileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleBannerFileSelected}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={isUploadingImage}
                    onClick={() => bannerFileInputRef.current?.click()}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-black bg-[#FAF6EE] px-4 py-4 text-xs font-black text-neutral-900 hover:bg-amber-50 transition-colors cursor-pointer"
                  >
                    {isUploadingImage ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        <span>Otimizando imagem...</span>
                      </>
                    ) : (
                      <>
                        <Upload size={16} />
                        <span>
                          {bannerPreviewResolved
                            ? 'Trocar imagem do computador'
                            : 'Escolher imagem do computador (PNG, JPG, WEBP, GIF)'}
                        </span>
                      </>
                    )}
                  </button>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-black text-neutral-800">
                    Categoria Existente *
                  </label>
                  <select
                    value={bannerFormCategory}
                    onChange={(e) => setBannerFormCategory(e.target.value as NotesBannerCategoryId)}
                    className="w-full rounded-xl border-2 border-black bg-white px-3 py-2 text-xs font-bold text-neutral-900 focus:outline-none"
                  >
                    {BANNER_CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-black text-neutral-800">
                    Nome do Banner (Português) *
                  </label>
                  <input
                    type="text"
                    value={bannerFormLabelPt}
                    onChange={(e) => setBannerFormLabelPt(e.target.value)}
                    placeholder="Ex: Entardecer na Livraria"
                    className="w-full rounded-xl border-2 border-black bg-white px-3 py-2 text-xs font-bold text-neutral-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-black text-neutral-800">
                    Nome em Inglês (opcional)
                  </label>
                  <input
                    type="text"
                    value={bannerFormLabelEn}
                    onChange={(e) => setBannerFormLabelEn(e.target.value)}
                    placeholder="Ex: Bookshop Sunset"
                    className="w-full rounded-xl border-2 border-black/25 bg-white px-3 py-2 text-xs font-medium text-neutral-900 focus:border-black focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5 border-t border-black/10 pt-4">
              <button
                type="button"
                disabled={isSavingBanner}
                onClick={() => setIsBannerModalOpen(false)}
                className="rounded-xl border-2 border-black bg-white px-4 py-2 text-xs font-bold text-neutral-800 shadow-[2px_2px_0px_#000000] cursor-pointer disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isSavingBanner || isUploadingImage}
                onClick={() => handleSaveBanner('draft')}
                className="tucky-admin-manage-btn flex items-center gap-1.5 rounded-xl border-2 border-black bg-neutral-100 px-4 py-2 text-xs font-black text-neutral-900 shadow-[2px_2px_0px_#000000] cursor-pointer disabled:opacity-50"
              >
                {isSavingBanner ? <Loader2 size={13} className="animate-spin" /> : <Archive size={13} />}
                <span>Salvar Rascunho</span>
              </button>
              <button
                type="button"
                disabled={isSavingBanner || isUploadingImage}
                onClick={() => handleSaveBanner('published')}
                className="tucky-admin-cta flex items-center gap-1.5 rounded-xl border-2 border-black bg-[#FFE600] px-5 py-2 text-xs font-black uppercase tracking-wider text-neutral-950 shadow-[3px_3px_0px_#000000] cursor-pointer disabled:opacity-50"
              >
                {isSavingBanner ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
                <span>Publicar na Hora</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMATION MODAL FOR DELETION */}
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title={
          deleteTarget?.kind === 'banner'
            ? `Remover banner "${deleteTarget.item.labelPt}"?`
            : deleteTarget?.kind === 'theme'
            ? `Remover tema "${deleteTarget.item.name}"?`
            : 'Confirmar remoção'
        }
        description={
          deleteTarget?.kind === 'banner'
            ? 'Este banner deixará de aparecer no catálogo do Tucky Notes para novos livros.'
            : 'Este tema será removido permanentemente do catálogo do Tucky Notes.'
        }
        warningNote={
          deleteTarget?.kind === 'theme' && (deleteTarget.item.booksCount || 0) > 0
            ? `Existem ${deleteTarget.item.booksCount} livros usando este tema. Eles continuarão abrindo normalmente usando o tema padrão de segurança.`
            : undefined
        }
        confirmLabel="Remover permanentemente"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
};
