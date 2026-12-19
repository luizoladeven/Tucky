import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  RotateCw,
  Share2,
  Maximize2,
  Trash2,
  Folder,
  FolderInput,
  ExternalLink,
  Crown,
  Play,
  Pencil,
  Check,
  X,
  Crop,
  Clock,
  Calendar,
} from 'lucide-react';
import { LinkIntention, LinkItem, LinkStatus, LinkWhen } from '../types';
import { useI18n } from '../context/I18nContext';
import { PAPER_2D_ICONS, Paper2DIcon } from './Paper2DIcons';
import {
  INTENTION_OPTIONS,
  WHEN_OPTIONS,
  extractUrlFromSharedText,
  getLocalIsoDate,
  isImageOnlyUrl,
  isVideoLink,
} from '../utils/shareUtils';

interface LinkDetailModalProps {
  link: LinkItem | null;
  isOpen: boolean;
  collectionName?: string;
  onClose: () => void;
  onDelete: (link: LinkItem) => void;
  onShare: (link: LinkItem) => void;
  onMove: (link: LinkItem) => void;
  onRefreshMetadata: (link: LinkItem) => Promise<void>;
  onUpdateLink: (id: string, updates: Partial<LinkItem>) => Promise<void>;
  onOpenExternal: (url: string) => void;
  onPlayInDeck?: (link: LinkItem) => void;
  onOpenPro?: () => void;
}

export const LinkDetailModal: React.FC<LinkDetailModalProps> = ({
  link,
  isOpen,
  collectionName = 'Unsorted',
  onClose,
  onDelete,
  onShare,
  onMove,
  onRefreshMetadata,
  onUpdateLink,
  onOpenExternal,
  onPlayInDeck,
  onOpenPro,
}) => {
  const { t, country } = useI18n();

  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');
  const [notesDraft, setNotesDraft] = useState('');
  const [intentionNoteDraft, setIntentionNoteDraft] = useState('');
  const [associatedUrlDraft, setAssociatedUrlDraft] = useState('');
  const [isEditingUrl, setIsEditingUrl] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [imageFit, setImageFit] = useState<'cover' | 'contain'>('cover');
  const [newTagInput, setNewTagInput] = useState('');
  const [showTagInput, setShowTagInput] = useState(false);

  // Sync draft states when link changes
  React.useEffect(() => {
    if (link) {
      setTitleDraft(link.title);
      setNotesDraft(link.notes || '');
      setIntentionNoteDraft(link.intentionNote || '');
      setAssociatedUrlDraft(isImageOnlyUrl(link.url) ? '' : link.url);
      setIsEditingTitle(false);
      setIsEditingUrl(false);
      setShowTagInput(false);
      setNewTagInput('');
    }
  }, [link]);

  if (!link) return null;

  const handleSaveTitle = async () => {
    if (titleDraft.trim() && titleDraft !== link.title) {
      await onUpdateLink(link.id, { title: titleDraft.trim() });
    }
    setIsEditingTitle(false);
  };

  const handleBlurNotes = async () => {
    if (notesDraft !== (link.notes || '')) {
      await onUpdateLink(link.id, { notes: notesDraft });
    }
  };

  const handleBlurIntentionNote = async () => {
    if (intentionNoteDraft !== (link.intentionNote || '')) {
      await onUpdateLink(link.id, { intentionNote: intentionNoteDraft });
    }
  };

  const handleSaveAssociatedUrl = async () => {
    const trimmed = associatedUrlDraft.trim();
    if (!trimmed) {
      setIsEditingUrl(false);
      return;
    }
    const { extractedUrl } = extractUrlFromSharedText(trimmed, trimmed);
    const nextUrl = extractedUrl || (trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    let nextDomain = link.domain;
    try {
      nextDomain = new URL(nextUrl).hostname.replace(/^www\./, '');
    } catch {}
    await onUpdateLink(link.id, { url: nextUrl, domain: nextDomain });
    setIsEditingUrl(false);
  };

  const handleTriggerRefresh = async () => {
    if (isImageOnlyUrl(link.url)) return;
    setIsRefreshing(true);
    try {
      await onRefreshMetadata(link);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleAddTag = async () => {
    const clean = newTagInput.trim().replace(/^#/, '');
    if (!clean) {
      setShowTagInput(false);
      return;
    }
    if (!link.tags.includes(clean)) {
      const updatedTags = [...link.tags, clean];
      await onUpdateLink(link.id, { tags: updatedTags });
    }
    setNewTagInput('');
    setShowTagInput(false);
  };

  const handleRemoveTag = async (tagToRemove: string) => {
    const updatedTags = link.tags.filter((t) => t !== tagToRemove);
    await onUpdateLink(link.id, { tags: updatedTags });
  };

  const formattedDate = () => {
    try {
      const d = new Date(link.createdAt);
      return d.toLocaleDateString(country === 'BR' ? 'pt-BR' : 'en-US', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

  const isVideo = isVideoLink(link);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ scale: 0.94, opacity: 0, y: 15 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.94, opacity: 0, y: 15 }}
            transition={{ type: 'spring', damping: 26, stiffness: 320 }}
            className="relative z-10 w-full max-w-md rounded-3xl border-3 border-black bg-white shadow-[6px_6px_0px_#000000] overflow-hidden my-auto max-h-[92vh] flex flex-col"
          >
            {/* Top Bar with Domain and Action Buttons */}
            <div className="flex items-center justify-between border-b-2.5 border-black px-4 py-3 bg-white">
              <span className="text-xs font-black uppercase tracking-wider text-neutral-800 truncate max-w-[140px]">
                {link.domain.replace(/\.[^.]+$/, '').toUpperCase()}
              </span>

              {/* Action Buttons: Refresh, Share, Move, Delete */}
              <div className="flex items-center gap-1.5">
                {/* Refresh Metadata (hidden for image-only prints) */}
                {!isImageOnlyUrl(link.url) && (
                  <button
                    type="button"
                    onClick={handleTriggerRefresh}
                    disabled={isRefreshing}
                    className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-black bg-white shadow-[1.5px_1.5px_0px_#000000] hover:bg-neutral-50 active:translate-x-[1px] active:translate-y-[1px] transition-all cursor-pointer"
                    title="Atualizar pré-visualização"
                  >
                    <RotateCw
                      size={16}
                      strokeWidth={2.5}
                      className={`text-neutral-900 ${isRefreshing ? 'animate-spin' : ''}`}
                    />
                  </button>
                )}

                {/* Share */}
                <button
                  type="button"
                  onClick={() => onShare(link)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-black bg-white shadow-[1.5px_1.5px_0px_#000000] hover:bg-neutral-50 active:translate-x-[1px] active:translate-y-[1px] transition-all cursor-pointer"
                  title="Compartilhar"
                >
                  <Share2 size={16} strokeWidth={2.5} className="text-neutral-900" />
                </button>

                {/* Move to another collection */}
                <button
                  type="button"
                  onClick={() => onMove(link)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-black bg-white shadow-[1.5px_1.5px_0px_#000000] hover:bg-neutral-50 active:translate-x-[1px] active:translate-y-[1px] transition-all cursor-pointer"
                  title={country === 'BR' ? 'Mover para outra coleção' : 'Move to another collection'}
                >
                  <FolderInput size={16} strokeWidth={2.5} className="text-neutral-900" />
                </button>

                {/* Delete (Red button) */}
                <button
                  type="button"
                  onClick={() => {
                    onDelete(link);
                    onClose();
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-black bg-[#FF495C] text-white shadow-[1.5px_1.5px_0px_#000000] hover:bg-[#e0384a] active:translate-x-[1px] active:translate-y-[1px] transition-all cursor-pointer"
                  title="Excluir link"
                >
                  <Trash2 size={16} strokeWidth={2.5} className="text-white" />
                </button>

                {/* Close modal */}
                <button
                  type="button"
                  onClick={onClose}
                  className="ml-1 flex h-9 w-9 items-center justify-center rounded-xl border-2 border-black bg-neutral-100 text-neutral-800 hover:bg-neutral-200 active:translate-x-[1px] active:translate-y-[1px] transition-all cursor-pointer"
                  title="Fechar"
                >
                  <X size={16} strokeWidth={2.8} />
                </button>
              </div>
            </div>

            {/* Scrollable Content Body */}
            <div className="overflow-y-auto p-4 space-y-4">
              {/* Media Preview Box */}
              <div className="relative w-full aspect-video rounded-2xl border-2.5 border-black bg-neutral-900 overflow-hidden shadow-[2.5px_2.5px_0px_#000000]">
                {/* Refreshing state overlay */}
                {isRefreshing && (
                  <div className="absolute inset-0 bg-black/65 flex flex-col items-center justify-center gap-2 text-white z-20 backdrop-blur-xs">
                    <RotateCw size={28} className="animate-spin text-[#F26398]" />
                    <span className="text-xs font-black tracking-wide">
                      {country === 'BR' ? 'Buscando nova pré-visualização...' : 'Fetching new preview...'}
                    </span>
                  </div>
                )}

                {link.imageUrl ? (
                  <img
                    key={link.imageUrl}
                    src={link.imageUrl}
                    alt=""
                    referrerPolicy="no-referrer"
                    draggable={false}
                    onContextMenu={(e) => e.preventDefault()}
                    style={{ WebkitTouchCallout: 'none' }}
                    className={`w-full h-full transition-opacity duration-300 select-none [-webkit-touch-callout:none] ${
                      imageFit === 'cover' ? 'object-cover' : 'object-contain'
                    }`}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-neutral-800 text-neutral-300 font-bold text-sm">
                    {link.title}
                  </div>
                )}

                {/* Play Button Overlay if Video */}
                {isVideo && (
                  <button
                    type="button"
                    onClick={() => {
                      if (onPlayInDeck) {
                        onClose();
                        onPlayInDeck(link);
                      } else {
                        onOpenExternal(link.url);
                      }
                    }}
                    className="tucky-media-overlay-btn absolute inset-0 m-auto flex h-14 w-14 items-center justify-center rounded-full bg-white/85 text-black shadow-lg border-2 border-black/80 hover:scale-105 active:scale-95 transition-transform cursor-pointer"
                    title="Reproduzir vídeo em tela cheia"
                  >
                    <Play size={26} className="fill-black ml-1 text-black" />
                  </button>
                )}

                {/* Aspect Ratio / Fit Toggle Icon on top right */}
                <button
                  type="button"
                  onClick={() => setImageFit(imageFit === 'cover' ? 'contain' : 'cover')}
                  className="tucky-media-overlay-btn absolute top-2.5 right-2.5 flex h-7 w-7 items-center justify-center rounded-lg border-1.5 border-black bg-white/90 text-black shadow-xs hover:bg-white transition-colors cursor-pointer"
                  title="Ajustar proporção"
                >
                  <Crop size={14} strokeWidth={2.5} />
                </button>
              </div>

              {/* Title Section */}
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex-1 min-w-0">
                  {isEditingTitle ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={titleDraft}
                        onChange={(e) => setTitleDraft(e.target.value)}
                        className="w-full rounded-xl border-2 border-black px-3 py-1.5 text-base font-black text-neutral-900 focus:outline-none focus:ring-2 focus:ring-black"
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSaveTitle();
                          if (e.key === 'Escape') setIsEditingTitle(false);
                        }}
                      />
                      <button
                        onClick={handleSaveTitle}
                        className="p-2 rounded-xl border-2 border-black bg-[#F26398] text-white shadow-[1.5px_1.5px_0px_#000000] cursor-pointer"
                      >
                        <Check size={16} strokeWidth={3} />
                      </button>
                    </div>
                  ) : (
                    <h2 className="text-lg sm:text-xl font-black text-neutral-900 leading-snug tracking-tight">
                      {link.title}
                    </h2>
                  )}
                </div>

                {!isEditingTitle && (
                  <button
                    type="button"
                    onClick={() => setIsEditingTitle(true)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-black bg-white shadow-[1.5px_1.5px_0px_#000000] hover:bg-neutral-50 active:translate-x-[1px] active:translate-y-[1px] transition-all cursor-pointer"
                    title="Editar título"
                  >
                    <Pencil size={15} strokeWidth={2.5} className="text-neutral-800" />
                  </button>
                )}
              </div>

              {/* Solid divider line */}
              <div className="border-b-2 border-black/80" />

              {/* Collection & Date Info */}
              <div className="flex items-center gap-2 text-xs font-bold text-neutral-600">
                <Folder size={14} className="text-neutral-700 shrink-0" />
                <span>{collectionName}</span>
                <span>·</span>
                <span>{formattedDate()}</span>
              </div>

              {/* DESCRIPTION */}
              {link.description && (
                <div className="space-y-1">
                  <span className="text-[11px] font-black uppercase tracking-wider text-neutral-900">
                    DESCRIPTION
                  </span>
                  <p className="text-xs sm:text-sm font-medium text-neutral-700 leading-relaxed break-words">
                    {link.description}
                  </p>
                </div>
              )}

              {/* Intention, When, Status & Intention Note Editor */}
              <div className="space-y-3 rounded-2xl border-2 border-black bg-[#FADCE8] p-3.5">
                {/* Quick Status Buttons */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateLink(link.id, {
                        status: link.status === 'fiz' ? 'pendente' : 'fiz',
                        completedAt: link.status === 'fiz' ? undefined : new Date().toISOString(),
                        isNew: false,
                      })
                    }
                    className={`min-h-[38px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-black px-3 py-1.5 text-xs font-black transition-all cursor-pointer ${
                      link.status === 'fiz'
                        ? 'bg-[#85E3A0] text-black shadow-none'
                        : 'bg-white text-neutral-900 shadow-[1.5px_1.5px_0px_#000000]'
                    }`}
                  >
                    <Check size={14} strokeWidth={2.8} />
                    <span>{link.status === 'fiz' ? 'Fiz ✓' : 'Fiz'}</span>
                  </button>

                  {(link.when === 'hoje' || link.when === 'fim_de_semana' || link.when === 'data') && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateLink(link.id, {
                          when: 'sem_pressa',
                          scheduledDate: undefined,
                          status: 'pendente',
                        })
                      }
                      className="min-h-[38px] inline-flex items-center justify-center gap-1 rounded-xl border-2 border-black bg-white px-3 py-1.5 text-xs font-black text-neutral-900 shadow-[1.5px_1.5px_0px_#000000] cursor-pointer"
                    >
                      <Clock size={13} />
                      <span>Adiar</span>
                    </button>
                  )}
                </div>

                {/* Intention Chips */}
                <div>
                  <span className="block mb-1.5 text-[10px] font-black uppercase tracking-wider text-neutral-600">
                    Intenção
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {INTENTION_OPTIONS.map((opt) => {
                      const active = (link.intention || 'guardar') === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => onUpdateLink(link.id, { intention: opt.value as LinkIntention })}
                          className={`tucky-filter-chip min-h-[34px] rounded-xl border-2 border-black px-2.5 py-1 text-[11px] font-black whitespace-nowrap cursor-pointer ${
                            active ? 'is-active bg-black text-white' : 'bg-white text-neutral-900'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* When Chips */}
                <div>
                  <span className="block mb-1.5 text-[10px] font-black uppercase tracking-wider text-neutral-600">
                    Quando
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {WHEN_OPTIONS.map((opt) => {
                      const active = (link.when || 'sem_pressa') === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() =>
                            onUpdateLink(link.id, {
                              when: opt.value as LinkWhen,
                              scheduledDate:
                                opt.value === 'data' ? (link.scheduledDate || getLocalIsoDate()) : undefined,
                            })
                          }
                          className={`tucky-filter-chip min-h-[34px] inline-flex items-center gap-1 rounded-xl border-2 border-black px-2.5 py-1 text-[11px] font-black whitespace-nowrap cursor-pointer ${
                            active ? 'is-active bg-black text-white' : 'bg-white text-neutral-900'
                          }`}
                        >
                          {opt.value === 'data' && <Calendar size={11} />}
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  {link.when === 'data' && (
                    <input
                      type="date"
                      value={link.scheduledDate || getLocalIsoDate()}
                      onChange={(e) => onUpdateLink(link.id, { scheduledDate: e.target.value })}
                      className="mt-2 w-full rounded-xl border-2 border-black bg-white px-3 py-1.5 text-xs font-bold text-neutral-900"
                    />
                  )}
                </div>

                {/* Intention Note */}
                <div>
                  <span className="block mb-1 text-[10px] font-black uppercase tracking-wider text-neutral-600">
                    Por que salvei
                  </span>
                  <input
                    type="text"
                    value={intentionNoteDraft}
                    onChange={(e) => setIntentionNoteDraft(e.target.value)}
                    onBlur={handleBlurIntentionNote}
                    placeholder="Escreva o motivo em poucas palavras..."
                    className="w-full rounded-xl border-2 border-black bg-white px-3 py-1.5 text-xs font-semibold text-neutral-900 focus:outline-none focus:ring-2 focus:ring-black"
                  />
                </div>
              </div>

              {/* URL Action Button or Optional URL Editor for Image/Print items */}
              {isImageOnlyUrl(link.url) ? (
                <div className="space-y-2">
                  {isEditingUrl ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={associatedUrlDraft}
                        onChange={(e) => setAssociatedUrlDraft(e.target.value)}
                        placeholder="https://... (opcional)"
                        className="flex-1 rounded-xl border-2 border-black bg-white px-3 py-2 text-xs font-semibold text-neutral-900"
                      />
                      <button
                        type="button"
                        onClick={handleSaveAssociatedUrl}
                        className="min-h-[38px] rounded-xl border-2 border-black bg-[#F26398] px-3 py-1.5 text-xs font-black text-white cursor-pointer"
                      >
                        Salvar link
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsEditingUrl(true)}
                      className="w-full min-h-[42px] flex items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-black/50 bg-neutral-50 px-4 py-2.5 text-xs font-black text-neutral-800 hover:bg-neutral-100 cursor-pointer"
                    >
                      <ExternalLink size={15} />
                      <span>Associar link a este print (opcional)</span>
                    </button>
                  )}
                </div>
              ) : (
                <div>
                  <button
                    type="button"
                    onClick={() => onOpenExternal(link.url)}
                    className="w-full flex items-center justify-start gap-2.5 rounded-2xl border-2.5 border-black bg-[#F26398] px-4 py-3 text-xs sm:text-sm font-black text-white shadow-[3px_3px_0px_#000000] active:translate-x-[1.5px] active:translate-y-[1.5px] active:shadow-[1px_1px_0px_#000000] hover:bg-[#E04B83] transition-all cursor-pointer"
                    title="Abrir link original"
                  >
                    <ExternalLink size={18} strokeWidth={2.5} className="shrink-0 text-black" />
                    <span className="truncate text-left">{link.url}</span>
                  </button>
                </div>
              )}

              {/* TAGS */}
              <div className="space-y-2">
                <span className="text-[11px] font-black uppercase tracking-wider text-neutral-900">
                  TAGS
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {link.tags.map((tag, idx) => (
                    <span
                      key={`${tag}-${idx}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-black/30 bg-pink-50 px-2 py-1 text-xs font-bold text-neutral-800"
                    >
                      #{tag}
                      <button
                        onClick={() => handleRemoveTag(tag)}
                        className="text-neutral-400 hover:text-black"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}

                  {/* Add Tag Pro Button */}
                  {showTagInput ? (
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        value={newTagInput}
                        onChange={(e) => setNewTagInput(e.target.value)}
                        placeholder="tag..."
                        className="w-24 rounded-lg border border-black px-2 py-0.5 text-xs font-bold focus:outline-none"
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleAddTag();
                          if (e.key === 'Escape') setShowTagInput(false);
                        }}
                      />
                      <button
                        onClick={handleAddTag}
                        className="rounded-lg border border-black bg-[#F26398] px-1.5 py-0.5 text-xs font-bold text-white"
                      >
                        ✓
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setShowTagInput(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-black bg-white px-2.5 py-1 text-xs font-black text-neutral-800 shadow-[1px_1px_0px_#000000] hover:bg-neutral-50 active:translate-x-[0.5px] active:translate-y-[0.5px] cursor-pointer"
                    >
                      <Crown size={13} className="text-pink-500 fill-pink-500" />
                      <span>Add</span>
                    </button>
                  )}
                </div>
              </div>

              {/* 2D Paper Sticker Picker */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black uppercase tracking-wider text-neutral-900">
                    {country === 'BR' ? 'Enfeite 2D (Papel)' : '2D Paper Sticker'}
                  </span>
                  {link.paperSticker && (
                    <button
                      type="button"
                      onClick={() => onUpdateLink(link.id, { paperSticker: null })}
                      className="text-[10px] font-bold text-rose-600 hover:underline cursor-pointer"
                    >
                      {country === 'BR' ? 'Remover' : 'Remove'}
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => onUpdateLink(link.id, { paperSticker: null })}
                    className={`flex h-10 shrink-0 items-center justify-center rounded-xl border-2 border-black px-2.5 text-[10px] font-black cursor-pointer ${
                      !link.paperSticker ? 'bg-[#F26398] text-white' : 'bg-white text-neutral-600'
                    }`}
                  >
                    {country === 'BR' ? 'Sem' : 'None'}
                  </button>
                  {PAPER_2D_ICONS.map((st) => {
                    const active = link.paperSticker === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => onUpdateLink(link.id, { paperSticker: st.id })}
                        title={country === 'BR' ? st.label : st.labelEn}
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-black transition-all cursor-pointer ${
                          active
                            ? 'bg-[#FFE5F1] shadow-[1.5px_1.5px_0px_#000000] scale-105'
                            : 'bg-white hover:bg-neutral-50'
                        }`}
                      >
                        <Paper2DIcon id={st.id} size={24} />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Solid divider line */}
              <div className="border-b-2 border-black/80" />

              {/* NOTES */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-black uppercase tracking-wider text-neutral-900">
                  NOTES
                </span>
                <div className="rounded-2xl border-2.5 border-black bg-[#FFFDF0] p-3 shadow-[2.5px_2.5px_0px_#000000] focus-within:ring-2 focus-within:ring-black">
                  <textarea
                    rows={3}
                    value={notesDraft}
                    onChange={(e) => setNotesDraft(e.target.value)}
                    onBlur={handleBlurNotes}
                    placeholder="Tap to add notes..."
                    className="w-full bg-transparent text-xs sm:text-sm font-medium text-neutral-900 placeholder:text-neutral-400 placeholder:italic focus:outline-none resize-none"
                  />
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
