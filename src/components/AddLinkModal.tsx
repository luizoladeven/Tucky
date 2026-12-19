import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Pin,
  Loader2,
  Clipboard,
  RefreshCw,
  Image as ImageIcon,
  Camera,
  AlertCircle,
  ExternalLink,
  Calendar,
} from 'lucide-react';
import { PAPER_2D_ICONS, Paper2DIcon } from './Paper2DIcons';
import { Collection, LinkIntention, LinkItem, LinkWhen } from '../types';
import { api } from '../services/api';
import { useI18n } from '../context/I18nContext';
import {
  INTENTION_OPTIONS,
  WHEN_OPTIONS,
  compressImageFile,
  createImagePlaceholderUrl,
  extractUrlFromSharedText,
  findDuplicateLink,
  getLocalIsoDate,
  isImageOnlyUrl,
  suggestCollectionForSave,
} from '../utils/shareUtils';

export interface SharedSavePayload {
  url?: string;
  title?: string;
  text?: string;
  imageDataUrl?: string;
  isImageItem?: boolean;
  sourceLabel?: string;
}

interface AddLinkModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<LinkItem>) => void | Promise<void>;
  collections: Collection[];
  existingLinks?: LinkItem[];
  initialUrl?: string;
  initialLink?: LinkItem | null;
  initialSharedPayload?: SharedSavePayload | null;
  defaultCollectionId?: string;
  onOpenExistingLink?: (link: LinkItem) => void;
}

export const AddLinkModal: React.FC<AddLinkModalProps> = ({
  isOpen,
  onClose,
  onSave,
  collections,
  existingLinks = [],
  initialUrl = '',
  initialLink = null,
  initialSharedPayload = null,
  defaultCollectionId,
  onOpenExistingLink,
}) => {
  const { t, country } = useI18n();
  const isBR = country === 'BR';

  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState<string | undefined>(undefined);
  const [favicon, setFavicon] = useState<string | undefined>(undefined);
  const [domain, setDomain] = useState('');
  const [collectionId, setCollectionId] = useState('');
  const [collectionManuallyChosen, setCollectionManuallyChosen] = useState(false);
  const [suggestionReason, setSuggestionReason] = useState<string | null>(null);

  const [intention, setIntention] = useState<LinkIntention>('guardar');
  const [when, setWhen] = useState<LinkWhen>('sem_pressa');
  const [scheduledDate, setScheduledDate] = useState<string>('');
  const [intentionNote, setIntentionNote] = useState('');

  const [isImageItem, setIsImageItem] = useState(false);
  const [isVideo, setIsVideo] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | undefined>(undefined);
  const [isCompressingImage, setIsCompressingImage] = useState(false);
  const [ignoreDuplicateWarning, setIgnoreDuplicateWarning] = useState(false);

  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [isPinned, setIsPinned] = useState(false);
  const [paperSticker, setPaperSticker] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const [isLoadingMeta, setIsLoadingMeta] = useState(false);

  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const runCollectionSuggestion = (ctx: {
    url?: string;
    title?: string;
    description?: string;
    domain?: string;
    isImageItem?: boolean;
  }, force = false) => {
    if ((collectionManuallyChosen && !force) || initialLink) return;
    const { collectionId: suggestedId, reason } = suggestCollectionForSave(collections, {
      ...ctx,
      preferredCollectionId: defaultCollectionId,
    });
    if (suggestedId) {
      setCollectionId(suggestedId);
      setSuggestionReason(reason);
    }
  };

  useEffect(() => {
    if (!isOpen) return;

    setCollectionManuallyChosen(false);
    setIgnoreDuplicateWarning(false);
    setShowMoreOptions(false);

    if (initialLink) {
      const imgOnly = Boolean(initialLink.isImageItem) || isImageOnlyUrl(initialLink.url);
      setUrl(imgOnly ? '' : initialLink.url);
      setTitle(initialLink.title);
      setDescription(initialLink.description);
      setImageUrl(initialLink.imageUrl);
      setFavicon(initialLink.favicon);
      setDomain(initialLink.domain);
      setCollectionId(initialLink.collectionId || collections[0]?.id || '');
      setSuggestionReason(null);
      setIntention(initialLink.intention || 'guardar');
      setWhen(initialLink.when || 'sem_pressa');
      setScheduledDate(initialLink.scheduledDate || '');
      setIntentionNote(initialLink.intentionNote || '');
      setIsImageItem(imgOnly);
      setIsVideo(Boolean(initialLink.isVideo));
      setVideoUrl(initialLink.videoUrl);
      setTags(initialLink.tags || []);
      setIsPinned(initialLink.isPinned);
      setPaperSticker(initialLink.paperSticker || null);
      setNotes(initialLink.notes || '');
    } else if (initialSharedPayload) {
      const { extractedUrl, cleanText, cleanTitle } = extractUrlFromSharedText(
        initialSharedPayload.text,
        initialSharedPayload.url,
        initialSharedPayload.title
      );
      const hasSharedImage = Boolean(initialSharedPayload.imageDataUrl) || Boolean(initialSharedPayload.isImageItem);
      const effectiveTitle = cleanTitle || cleanText || (hasSharedImage ? 'Print salvo' : '');

      setUrl(extractedUrl);
      setTitle(effectiveTitle);
      setDescription(cleanText && cleanText !== effectiveTitle ? cleanText : '');
      setImageUrl(initialSharedPayload.imageDataUrl);
      setFavicon(undefined);
      setDomain(hasSharedImage && !extractedUrl ? 'print' : '');
      setIntention('guardar');
      setWhen('sem_pressa');
      setScheduledDate('');
      setIntentionNote('');
      setIsImageItem(hasSharedImage);
      setIsVideo(false);
      setVideoUrl(undefined);
      setTags([]);
      setIsPinned(false);
      setPaperSticker(null);
      setNotes('');

      const { collectionId: suggestedId, reason } = suggestCollectionForSave(collections, {
        url: extractedUrl,
        title: effectiveTitle,
        description: cleanText,
        isImageItem: hasSharedImage,
        preferredCollectionId: defaultCollectionId,
      });
      setCollectionId(suggestedId || collections[0]?.id || '');
      setSuggestionReason(reason);

      if (extractedUrl) {
        fetchMeta(extractedUrl, hasSharedImage, effectiveTitle);
      }
    } else if (initialUrl) {
      const { extractedUrl, cleanText, cleanTitle } = extractUrlFromSharedText(initialUrl, initialUrl);
      const targetUrl = extractedUrl || initialUrl.trim();
      setUrl(targetUrl);
      setTitle(cleanTitle || cleanText || '');
      setDescription(cleanText || '');
      setImageUrl(undefined);
      setFavicon(undefined);
      setDomain('');
      setIntention('guardar');
      setWhen('sem_pressa');
      setScheduledDate('');
      setIntentionNote('');
      setIsImageItem(false);
      setTags([]);
      setIsPinned(false);
      setPaperSticker(null);
      setNotes('');

      const { collectionId: suggestedId, reason } = suggestCollectionForSave(collections, {
        url: targetUrl,
        title: cleanTitle || cleanText,
        preferredCollectionId: defaultCollectionId,
      });
      setCollectionId(suggestedId || collections[0]?.id || '');
      setSuggestionReason(reason);

      fetchMeta(targetUrl, false, cleanTitle || cleanText);
    } else {
      setUrl('');
      setTitle('');
      setDescription('');
      setImageUrl(undefined);
      setFavicon(undefined);
      setDomain('');
      setCollectionId(defaultCollectionId || collections[0]?.id || '');
      setSuggestionReason(null);
      setIntention('guardar');
      setWhen('sem_pressa');
      setScheduledDate('');
      setIntentionNote('');
      setIsImageItem(false);
      setTags([]);
      setIsPinned(false);
      setPaperSticker(null);
      setNotes('');
    }

    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, [initialLink, initialUrl, initialSharedPayload, defaultCollectionId, isOpen]);

  const fetchMeta = async (linkUrl: string, preserveImage = false, fallbackTitle = '') => {
    const { extractedUrl } = extractUrlFromSharedText(linkUrl, linkUrl);
    let clean = (extractedUrl || linkUrl).trim();
    if (!clean || isImageOnlyUrl(clean)) return;
    if (!/^https?:\/\//i.test(clean)) {
      clean = 'https://' + clean;
    }
    setIsLoadingMeta(true);
    try {
      const meta = await api.fetchMetadata(clean);
      const nextTitle = meta.title || fallbackTitle;
      if (nextTitle) setTitle(prev => (prev && fallbackTitle && prev === fallbackTitle ? nextTitle : (prev || nextTitle)));
      if (meta.description) setDescription(prev => prev || meta.description || '');
      if (meta.imageUrl && !preserveImage) setImageUrl(meta.imageUrl);
      if (meta.favicon) setFavicon(meta.favicon);
      if (meta.domain) setDomain(meta.domain);
      if (meta.isVideo) setIsVideo(true);
      if (meta.videoUrl) setVideoUrl(meta.videoUrl);

      runCollectionSuggestion({
        url: clean,
        title: nextTitle,
        description: meta.description,
        domain: meta.domain,
        isImageItem: preserveImage,
      });
    } catch (err) {
      console.warn('Error scraping URL metadata:', err);
    } finally {
      setIsLoadingMeta(false);
    }
  };

  const applyRawInput = (rawInput: string, immediateFetch = false) => {
    const { extractedUrl, cleanText } = extractUrlFromSharedText(rawInput);
    const nextUrl = extractedUrl || rawInput;
    setUrl(nextUrl);
    setIgnoreDuplicateWarning(false);

    if (extractedUrl && cleanText && !title) {
      setTitle(cleanText.slice(0, 140));
    }

    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    if (extractedUrl) {
      if (immediateFetch) {
        fetchMeta(extractedUrl, isImageItem, cleanText);
      } else {
        debounceTimerRef.current = setTimeout(() => {
          fetchMeta(extractedUrl, isImageItem, cleanText);
        }, 450);
      }
    }
  };

  const handleUrlPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text');
    if (pasted && pasted.trim()) {
      e.preventDefault();
      applyRawInput(pasted.trim(), true);
    }
  };

  const handlePasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text && text.trim()) {
        applyRawInput(text.trim(), true);
      }
    } catch (err) {
      console.warn('Clipboard read error:', err);
    }
  };

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsCompressingImage(true);
    try {
      const { dataUrl } = await compressImageFile(file);
      setImageUrl(dataUrl);
      setIsImageItem(true);
      if (!domain) setDomain('print');
      if (!title.trim()) {
        const cleanFileName = file.name ? file.name.replace(/\.[^/.]+$/, '') : '';
        setTitle(cleanFileName && cleanFileName !== 'image' ? cleanFileName : 'Print salvo');
      }
      runCollectionSuggestion({
        url,
        title,
        isImageItem: true,
      });
    } catch (err) {
      console.warn('Failed to process image:', err);
    } finally {
      setIsCompressingImage(false);
    }
  };

  const duplicateMatch = useMemo(() => {
    if (initialLink || ignoreDuplicateWarning || !url.trim()) return undefined;
    const { extractedUrl } = extractUrlFromSharedText(url, url);
    return findDuplicateLink(existingLinks, extractedUrl || url);
  }, [existingLinks, url, initialLink, ignoreDuplicateWarning]);

  const handleAddTag = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const clean = tagInput.trim().toLowerCase().replace(/^#/, '');
      if (clean) {
        setTags(prev => Array.from(new Set([...prev, clean])));
        setTagInput('');
      }
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter((tg) => tg !== tagToRemove));
  };

  const canSubmit = Boolean(url.trim() || imageUrl || title.trim());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    let finalTags = [...tags];
    if (tagInput.trim()) {
      const clean = tagInput.trim().toLowerCase().replace(/^#/, '');
      if (clean) {
        finalTags = Array.from(new Set([...finalTags, clean]));
      }
    }

    const { extractedUrl } = url.trim() ? extractUrlFromSharedText(url, url) : { extractedUrl: '' };
    const finalUrl = extractedUrl || url.trim() || (initialLink && isImageOnlyUrl(initialLink.url) ? initialLink.url : createImagePlaceholderUrl());
    const finalIsImage = isImageItem || Boolean(imageUrl && isImageOnlyUrl(finalUrl));

    let computedDomain = domain;
    if (finalIsImage && isImageOnlyUrl(finalUrl)) {
      computedDomain = 'print';
    } else if (!computedDomain && finalUrl && !isImageOnlyUrl(finalUrl)) {
      try {
        computedDomain = new URL(finalUrl.startsWith('http') ? finalUrl : `https://${finalUrl}`).hostname.replace(/^www\./, '');
      } catch {
        computedDomain = 'link';
      }
    }

    await onSave({
      id: initialLink?.id,
      url: finalUrl,
      title: title.trim() || (finalIsImage ? 'Print salvo' : finalUrl),
      description: description.trim(),
      imageUrl,
      favicon: finalIsImage && isImageOnlyUrl(finalUrl) ? undefined : favicon,
      domain: computedDomain || 'link',
      collectionId: collectionId || (collections[0]?.id ?? ''),
      tags: finalTags,
      isPinned,
      paperSticker: paperSticker || null,
      notes: notes.trim(),
      intention,
      when,
      scheduledDate: when === 'data' ? (scheduledDate || getLocalIsoDate()) : undefined,
      intentionNote: intentionNote.trim(),
      status: initialLink?.status || 'pendente',
      isImageItem: finalIsImage,
      isVideo:
        isVideo ||
        /\.(mp4|webm|mov|m4v)(?:\?|$)/i.test(finalUrl) ||
        /youtube\.com|youtu\.be|tiktok\.com|instagram\.com\/reel|vimeo\.com/i.test(finalUrl),
      videoUrl,
    });
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/45 backdrop-blur-xs"
          />

          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 350 }}
            className="relative w-full max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border-3 border-black bg-white p-5 sm:p-6 shadow-[6px_6px_0px_#000000] select-none"
          >
            {/* Top Sheet Handle */}
            <div className="tucky-sheet-handle mx-auto mb-3.5 h-1.5 w-12 rounded-full bg-neutral-300 sm:hidden" />

            <div className="flex items-center justify-between gap-3 mb-3.5">
              <div className="min-w-0">
                {initialSharedPayload?.sourceLabel && (
                  <span className="inline-block rounded-lg border border-black bg-[#FFF3C4] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-black mb-1">
                    {initialSharedPayload.sourceLabel}
                  </span>
                )}
                <h2 className="text-lg sm:text-xl font-black tracking-tight text-neutral-900 leading-tight">
                  {initialLink
                    ? t.editLinkTitle
                    : isImageItem
                    ? (isBR ? 'Guardar print ou foto' : 'Save image or screenshot')
                    : (isBR ? 'Guardar no Tucky' : 'Save to Tucky')}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-black bg-white text-neutral-800 shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-pointer"
                aria-label={t.close}
              >
                <X size={18} strokeWidth={2.5} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Loading Preview State */}
              {isLoadingMeta && (
                <div className="rounded-2xl border-2 border-black bg-[#F26398]/20 p-3 shadow-[2px_2px_0px_#000000] flex items-center gap-3 animate-pulse">
                  <div className="h-14 w-14 shrink-0 rounded-xl border-2 border-black bg-[#F26398] flex items-center justify-center">
                    <Loader2 size={22} className="animate-spin text-neutral-900" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-black text-neutral-900">
                      {isBR ? 'Buscando prévia do link...' : 'Loading link preview...'}
                    </p>
                    <p className="text-[11px] font-medium text-neutral-600 truncate">{url}</p>
                  </div>
                </div>
              )}

              {/* Preview Card (link metadata or compressed image) */}
              {!isLoadingMeta && (title || imageUrl || domain) && (
                <div className="rounded-2xl border-2 border-black bg-[#FADCE8] p-3 shadow-[2px_2px_0px_#000000] flex gap-3 items-center">
                  {imageUrl && (
                    <div className="relative h-16 w-16 shrink-0 rounded-xl border border-black overflow-hidden bg-white">
                      <img
                        src={imageUrl}
                        alt="Prévia"
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className="h-full w-full object-cover select-none"
                      />
                      {isImageItem && (
                        <button
                          type="button"
                          onClick={() => {
                            setImageUrl(undefined);
                            setIsImageItem(false);
                          }}
                          className="absolute top-0.5 right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/80 text-white text-[10px] cursor-pointer"
                          title="Remover imagem"
                        >
                          <X size={11} />
                        </button>
                      )}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      {favicon && (
                        <img
                          src={favicon}
                          alt=""
                          className="h-3.5 w-3.5 rounded-xs"
                          onError={(e) => (e.currentTarget.style.display = 'none')}
                        />
                      )}
                      <span className="text-[10px] font-black uppercase tracking-wider text-neutral-500 truncate">
                        {domain || (isImageItem ? 'Print / Foto' : 'link')}
                      </span>
                    </div>
                    <p className="text-xs font-black text-neutral-900 line-clamp-2 leading-snug">
                      {title || url || 'Item salvo'}
                    </p>
                    {description && (
                      <p className="text-[11px] text-neutral-600 line-clamp-1 mt-0.5">
                        {description}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Duplicate Warning Banner */}
              {duplicateMatch && (
                <div className="rounded-2xl border-2 border-black bg-[#FFF3C4] p-3.5 shadow-[2px_2px_0px_#000000]">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle size={18} className="shrink-0 text-neutral-900 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-black text-neutral-900">
                        Você já salvou este link antes
                      </p>
                      <p className="text-[11px] font-medium text-neutral-700 truncate mt-0.5">
                        {duplicateMatch.title}
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {onOpenExistingLink && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenExistingLink(duplicateMatch);
                            }}
                            className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border-2 border-black bg-[#F26398] px-3 py-1.5 text-xs font-black text-white shadow-[1.5px_1.5px_0px_#000000] cursor-pointer"
                          >
                            <ExternalLink size={13} />
                            <span>Abrir existente</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setIgnoreDuplicateWarning(true)}
                          className="min-h-[36px] inline-flex items-center rounded-xl border-2 border-black bg-white px-3 py-1.5 text-xs font-bold text-neutral-900 hover:bg-neutral-50 cursor-pointer"
                        >
                          Salvar mesmo assim
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 1-Tap Intention Chips */}
              <div>
                <label className="block mb-1.5 text-xs font-black uppercase tracking-wider text-neutral-700">
                  {isBR ? 'Com qual intenção?' : 'Intention'}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {INTENTION_OPTIONS.map((opt) => {
                    const active = intention === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setIntention(opt.value)}
                        className={`tucky-filter-chip min-h-[40px] rounded-xl border-2 border-black px-3 py-1.5 text-xs font-black whitespace-nowrap transition-all cursor-pointer ${
                          active
                            ? 'is-active bg-black text-white shadow-none'
                            : 'bg-white text-neutral-900 shadow-[1.5px_1.5px_0px_#000000] hover:bg-neutral-50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 1-Tap When Chips */}
              <div>
                <label className="block mb-1.5 text-xs font-black uppercase tracking-wider text-neutral-700">
                  {isBR ? 'Quando?' : 'When?'}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {WHEN_OPTIONS.map((opt) => {
                    const active = when === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          setWhen(opt.value);
                          if (opt.value === 'data' && !scheduledDate) {
                            setScheduledDate(getLocalIsoDate());
                          }
                        }}
                        className={`tucky-filter-chip min-h-[40px] inline-flex items-center gap-1 rounded-xl border-2 border-black px-3 py-1.5 text-xs font-black whitespace-nowrap transition-all cursor-pointer ${
                          active
                            ? 'is-active bg-black text-white shadow-none'
                            : 'bg-white text-neutral-900 shadow-[1.5px_1.5px_0px_#000000] hover:bg-neutral-50'
                        }`}
                      >
                        {opt.value === 'data' && <Calendar size={12} />}
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>

                {when === 'data' && (
                  <div className="mt-2">
                    <input
                      type="date"
                      value={scheduledDate}
                      min={getLocalIsoDate()}
                      onChange={(e) => setScheduledDate(e.target.value)}
                      className="w-full min-h-[42px] rounded-xl border-2 border-black bg-white px-3 py-2 text-xs font-bold text-neutral-900 focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                )}
              </div>

              {/* Short Intention Note ("Por que salvei") */}
              <div>
                <label className="block mb-1.5 text-xs font-black uppercase tracking-wider text-neutral-700">
                  {isBR ? 'Por que salvei? (opcional)' : 'Why I saved this (optional)'}
                </label>
                <input
                  type="text"
                  maxLength={160}
                  value={intentionNote}
                  onChange={(e) => setIntentionNote(e.target.value)}
                  placeholder={isBR ? 'Ex: Testar essa receita no domingo com café' : 'Short note...'}
                  className="w-full min-h-[42px] rounded-2xl border-2 border-black bg-neutral-50 px-3.5 py-2 text-xs font-semibold text-neutral-900 placeholder:text-neutral-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-black"
                />
              </div>

              {/* Collection Picker (with auto-suggested indicator) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-black uppercase tracking-wider text-neutral-700">
                    {t.collectionLabel}
                  </label>
                  {suggestionReason && !collectionManuallyChosen && !initialLink && (
                    <span className="text-[11px] font-bold text-neutral-500 truncate max-w-[60%]">
                      Sugerida · {suggestionReason}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {collections.map((col) => {
                    const isSelected = collectionId === col.id;
                    return (
                      <button
                        key={col.id}
                        type="button"
                        onClick={() => {
                          setCollectionId(col.id);
                          setCollectionManuallyChosen(true);
                        }}
                        className={`min-h-[38px] flex items-center gap-1.5 rounded-xl border-2 border-black px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                          isSelected
                            ? `tucky-selected-swatch shadow-[2px_2px_0px_#000000] scale-[1.02] ${
                                ['#2D3748', '#374151', '#6C5CE7'].includes(col.color) ? 'text-white' : 'text-black'
                              }`
                            : 'bg-white hover:bg-neutral-50 opacity-85 text-neutral-900'
                        }`}
                        style={isSelected ? { backgroundColor: col.color } : undefined}
                      >
                        <span>{col.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* URL + Print/Camera Pickers */}
              <div>
                <div className="flex items-center justify-between mb-1.5 gap-2">
                  <label className="text-xs font-black uppercase tracking-wider text-neutral-700">
                    {isImageItem ? 'Link associado (opcional)' : t.urlLabel}
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handlePasteFromClipboard}
                      className="flex items-center gap-1 text-[11px] font-black text-neutral-600 hover:text-black cursor-pointer"
                    >
                      <Clipboard size={12} strokeWidth={2.5} />
                      <span>{isBR ? 'Colar' : 'Paste'}</span>
                    </button>
                  </div>
                </div>

                <div className="relative flex items-center">
                  <input
                    type="text"
                    value={url}
                    onChange={(e) => applyRawInput(e.target.value, false)}
                    onPaste={handleUrlPaste}
                    onBlur={() => {
                      if (!initialLink && url.trim() && !title) {
                        fetchMeta(url, isImageItem);
                      }
                    }}
                    placeholder={isImageItem ? 'https://... (opcional)' : 'Cole um link ou texto com link...'}
                    className="w-full min-h-[42px] rounded-2xl border-2 border-black bg-neutral-50 pl-3.5 pr-10 py-2 text-xs font-semibold text-neutral-900 placeholder:text-neutral-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-black"
                  />
                  <div className="absolute right-3 flex items-center gap-1">
                    {isLoadingMeta ? (
                      <Loader2 size={16} className="animate-spin text-neutral-800" />
                    ) : url.trim() ? (
                      <button
                        type="button"
                        onClick={() => fetchMeta(url, isImageItem)}
                        title={isBR ? 'Atualizar prévia' : 'Fetch metadata'}
                        className="text-neutral-500 hover:text-black cursor-pointer"
                      >
                        <RefreshCw size={15} strokeWidth={2.5} />
                      </button>
                    ) : null}
                  </div>
                </div>

                {/* Gallery / Camera image pickers */}
                <div className="mt-2 flex flex-wrap gap-2">
                  <input
                    ref={galleryInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImagePick}
                    className="hidden"
                  />
                  <input
                    ref={cameraInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleImagePick}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    disabled={isCompressingImage}
                    className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border-2 border-black bg-white px-3 py-1 text-[11px] font-black text-neutral-800 hover:bg-neutral-50 cursor-pointer"
                  >
                    {isCompressingImage ? <Loader2 size={13} className="animate-spin" /> : <ImageIcon size={13} />}
                    <span>{imageUrl && isImageItem ? 'Trocar imagem' : 'Print da galeria'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    disabled={isCompressingImage}
                    className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border-2 border-black bg-white px-3 py-1 text-[11px] font-black text-neutral-800 hover:bg-neutral-50 cursor-pointer"
                  >
                    <Camera size={13} />
                    <span>Tirar foto</span>
                  </button>
                </div>
              </div>

              {/* Editable Title & Extra Options Toggle */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-black uppercase tracking-wider text-neutral-700">
                    {t.titleLabel}
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowMoreOptions(!showMoreOptions)}
                    className="text-[11px] font-black text-neutral-600 hover:text-black underline cursor-pointer"
                  >
                    {showMoreOptions ? 'Menos opções' : 'Tags e fixar'}
                  </button>
                </div>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={isImageItem ? 'Nome do print ou foto...' : t.titlePlaceholder}
                  className="w-full min-h-[42px] rounded-2xl border-2 border-black bg-white px-3.5 py-2 text-xs font-bold text-neutral-900 focus:outline-none focus:ring-2 focus:ring-black"
                />
              </div>

              {showMoreOptions && (
                <div className="space-y-3 rounded-2xl border-2 border-black/15 bg-[#FADCE8] p-3">
                  {/* Tags Input */}
                  <div>
                    <label className="block mb-1.5 text-[11px] font-black uppercase tracking-wider text-neutral-700">
                      {t.tagsLabel}
                    </label>
                    {tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-2">
                        {tags.map((tag, idx) => (
                          <span
                            key={`${tag}-${idx}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-black bg-pink-100 px-2 py-0.5 text-xs font-bold text-neutral-800"
                          >
                            #{tag}
                            <button
                              type="button"
                              onClick={() => removeTag(tag)}
                              className="hover:text-rose-600 ml-0.5 cursor-pointer"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                    <input
                      type="text"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={handleAddTag}
                      placeholder={t.tagsPlaceholder}
                      className="w-full rounded-xl border-2 border-black bg-white px-3 py-2 text-xs font-bold text-neutral-900 focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>

                  {/* Pin Toggle */}
                  <button
                    type="button"
                    onClick={() => setIsPinned(!isPinned)}
                    className={`min-h-[40px] flex items-center gap-2 rounded-xl border-2 border-black px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
                      isPinned
                        ? 'bg-[#F26398] shadow-[2px_2px_0px_#000000]'
                        : 'bg-white hover:bg-neutral-50'
                    }`}
                  >
                    <Pin size={14} className={isPinned ? 'fill-black' : ''} />
                    <span>{isPinned ? t.pinnedToTop : t.pinToTop}</span>
                  </button>
                </div>
              )}

              {/* Compact 2D Paper Sticker Picker for Links */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-black uppercase tracking-wider text-neutral-700">
                    {isBR ? 'Enfeite 2D (Papel)' : '2D Paper Sticker'}
                  </label>
                  {paperSticker && (
                    <button
                      type="button"
                      onClick={() => setPaperSticker(null)}
                      className="text-[10px] font-bold text-rose-600 hover:underline cursor-pointer"
                    >
                      {isBR ? 'Remover' : 'Remove'}
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => setPaperSticker(null)}
                    className={`flex h-10 shrink-0 items-center justify-center rounded-xl border-2 border-black px-2.5 text-[10px] font-black cursor-pointer ${
                      !paperSticker ? 'bg-[#F26398] text-white' : 'bg-white text-neutral-600'
                    }`}
                  >
                    {isBR ? 'Nenhum' : 'None'}
                  </button>
                  {PAPER_2D_ICONS.map((st) => {
                    const active = paperSticker === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setPaperSticker(st.id)}
                        title={isBR ? st.label : st.labelEn}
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

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={!canSubmit || isCompressingImage}
                className="w-full min-h-[48px] rounded-2xl border-2.5 border-black bg-[#F26398] py-3.5 text-sm font-black text-white shadow-[3px_3px_0px_#000000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0px_#000000] transition-transform disabled:opacity-50 cursor-pointer"
              >
                {initialLink ? t.saveChanges : (isBR ? 'Guardar' : t.saveLinkToTucky)}
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
