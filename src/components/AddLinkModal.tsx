import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Globe, Pin, Loader2, Clipboard, Sparkles } from 'lucide-react';
import { Collection, LinkItem } from '../types';
import { api } from '../services/api';
import { useI18n } from '../context/I18nContext';

interface AddLinkModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<LinkItem>) => void;
  collections: Collection[];
  initialUrl?: string;
  initialLink?: LinkItem | null;
  defaultCollectionId?: string;
}

export const AddLinkModal: React.FC<AddLinkModalProps> = ({
  isOpen,
  onClose,
  onSave,
  collections,
  initialUrl = '',
  initialLink = null,
  defaultCollectionId,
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
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [isPinned, setIsPinned] = useState(false);
  const [notes, setNotes] = useState('');
  const [isLoadingMeta, setIsLoadingMeta] = useState(false);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (initialLink) {
      setUrl(initialLink.url);
      setTitle(initialLink.title);
      setDescription(initialLink.description);
      setImageUrl(initialLink.imageUrl);
      setFavicon(initialLink.favicon);
      setDomain(initialLink.domain);
      setCollectionId(initialLink.collectionId || collections[0]?.id || '');
      setTags(initialLink.tags || []);
      setIsPinned(initialLink.isPinned);
      setNotes(initialLink.notes || '');
    } else if (initialUrl) {
      setUrl(initialUrl);
      setCollectionId(defaultCollectionId || collections[0]?.id || '');
      setTags([]);
      setIsPinned(false);
      setNotes('');
      fetchMeta(initialUrl);
    } else {
      setUrl('');
      setTitle('');
      setDescription('');
      setImageUrl(undefined);
      setFavicon(undefined);
      setDomain('');
      setCollectionId(defaultCollectionId || collections[0]?.id || '');
      setTags([]);
      setIsPinned(false);
      setNotes('');
    }

    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, [initialLink, initialUrl, defaultCollectionId, isOpen]);

  const fetchMeta = async (linkUrl: string) => {
    let clean = linkUrl.trim();
    if (!clean) return;
    if (!clean.startsWith('http://') && !clean.startsWith('https://')) {
      clean = 'https://' + clean;
    }
    setIsLoadingMeta(true);
    try {
      const meta = await api.fetchMetadata(clean);
      if (meta.title) setTitle(meta.title);
      if (meta.description) setDescription(meta.description);
      if (meta.imageUrl) setImageUrl(meta.imageUrl);
      if (meta.favicon) setFavicon(meta.favicon);
      if (meta.domain) setDomain(meta.domain);
    } catch (err) {
      console.warn('Error scraping URL metadata:', err);
    } finally {
      setIsLoadingMeta(false);
    }
  };

  const handleUrlChange = (newUrl: string) => {
    setUrl(newUrl);
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    const clean = newUrl.trim();
    if (clean.length > 5 && clean.includes('.') && !clean.includes(' ')) {
      debounceTimerRef.current = setTimeout(() => {
        fetchMeta(clean);
      }, 500);
    }
  };

  const handleUrlPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text');
    if (pasted && pasted.trim()) {
      setUrl(pasted.trim());
      fetchMeta(pasted.trim());
    }
  };

  const handlePasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text && text.trim()) {
        setUrl(text.trim());
        fetchMeta(text.trim());
      }
    } catch (err) {
      console.warn('Clipboard read error:', err);
    }
  };

  const handleUrlBlur = () => {
    if (!initialLink && url.trim() && !title) {
      fetchMeta(url);
    }
  };

  const handleAddTag = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const clean = tagInput.trim().toLowerCase().replace(/^#/, '');
      if (clean) {
        // Automatic replacement: if a link already has a tag and user enters a new one, replace the previous tag
        setTags([clean]);
        setTagInput('');
      }
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  const editTag = (tagToEdit: string) => {
    setTagInput(tagToEdit);
    setTags(tags.filter((t) => t !== tagToEdit));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    let finalTags = [...tags];
    if (tagInput.trim()) {
      const clean = tagInput.trim().toLowerCase().replace(/^#/, '');
      if (clean) {
        finalTags = [clean];
      }
    }

    onSave({
      id: initialLink?.id,
      url: url.trim(),
      title: title.trim() || url.trim(),
      description: description.trim(),
      imageUrl,
      favicon,
      domain: domain || 'link',
      collectionId: collectionId || (collections[0]?.id ?? ''),
      tags: finalTags,
      isPinned,
      notes: notes.trim(),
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
            className="relative w-full max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border-3 border-black bg-white p-6 shadow-[6px_6px_0px_#000000] select-none"
          >
            {/* Top Sheet Handle */}
            <div className="tucky-sheet-handle mx-auto mb-4 h-1.5 w-12 rounded-full bg-neutral-300 sm:hidden" />

            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-black tracking-tight text-neutral-900">
                {initialLink ? t.editLinkTitle : t.addLinkTitle}
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-black bg-white text-neutral-800 shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
                aria-label={t.close}
              >
                <X size={18} strokeWidth={2.5} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* URL Input */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-black uppercase tracking-wider text-neutral-700">
                    {t.urlLabel}
                  </label>
                  <button
                    type="button"
                    onClick={handlePasteFromClipboard}
                    className="flex items-center gap-1 text-[11px] font-black text-neutral-600 hover:text-black hover:underline cursor-pointer"
                  >
                    <Clipboard size={12} strokeWidth={2.5} />
                    <span>{isBR ? 'Colar do clipboard' : 'Paste clipboard'}</span>
                  </button>
                </div>
                <div className="relative flex items-center">
                  <input
                    type="text"
                    value={url}
                    onChange={(e) => handleUrlChange(e.target.value)}
                    onPaste={handleUrlPaste}
                    onBlur={handleUrlBlur}
                    placeholder="https://example.com/article"
                    className="w-full rounded-2xl border-2.5 border-black bg-neutral-50 pl-4 pr-11 py-2.5 text-sm font-semibold text-neutral-900 placeholder:text-neutral-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-black shadow-[2px_2px_0px_#000000]"
                    required
                  />
                  <div className="absolute right-3 flex items-center gap-1">
                    {isLoadingMeta ? (
                      <Loader2 size={18} className="animate-spin text-neutral-800" />
                    ) : url.trim() ? (
                      <button
                        type="button"
                        onClick={() => fetchMeta(url)}
                        title={isBR ? 'Atualizar dados do link' : 'Fetch metadata'}
                        className="text-neutral-500 hover:text-black cursor-pointer"
                      >
                        <Sparkles size={16} strokeWidth={2.5} />
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* Loading Preview State matching quick save */}
              {isLoadingMeta && (
                <div className="rounded-2xl border-2 border-black bg-[#FDC835]/25 p-3.5 shadow-[2px_2px_0px_#000000] flex items-center gap-3 animate-pulse">
                  <div className="h-16 w-16 shrink-0 rounded-xl border-2 border-black bg-[#FDC835] flex items-center justify-center shadow-xs">
                    <Loader2 size={24} className="animate-spin text-neutral-900" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="inline-block px-2 py-0.5 rounded-full border border-black bg-[#FDC835] text-[10px] font-black text-black uppercase tracking-wider mb-1">
                      {isBR ? 'BUSCANDO DADOS...' : 'FETCHING DATA...'}
                    </span>
                    <p className="text-xs font-bold text-neutral-800">
                      {isBR ? 'Buscando título, descrição e imagem de pré-visualização...' : 'Extracting title, description and preview image...'}
                    </p>
                  </div>
                </div>
              )}

              {/* Scraped Visual Preview Card */}
              {!isLoadingMeta && (title || imageUrl) && (
                <div className="rounded-2xl border-2 border-black bg-[#FAF6EE] p-3 shadow-[2px_2px_0px_#000000] flex gap-3 items-center">
                  {imageUrl && (
                    <img
                      src={imageUrl}
                      alt="Link preview"
                      referrerPolicy="no-referrer"
                      draggable={false}
                      onContextMenu={(e) => e.preventDefault()}
                      style={{ WebkitTouchCallout: 'none' }}
                      className="h-16 w-16 shrink-0 rounded-xl border border-black object-cover select-none [-webkit-touch-callout:none]"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 mb-1">
                      {favicon && (
                        <img
                          src={favicon}
                          alt=""
                          className="h-3.5 w-3.5 rounded-xs"
                          onError={(e) => (e.currentTarget.style.display = 'none')}
                        />
                      )}
                      <span className="text-[10px] font-bold text-neutral-500 truncate">
                        {domain || 'link'}
                      </span>
                    </div>
                    <p className="text-xs font-black text-neutral-900 line-clamp-1">
                      {title || t.loadingTitle}
                    </p>
                    <p className="text-[11px] text-neutral-600 line-clamp-1">
                      {description}
                    </p>
                  </div>
                </div>
              )}

              {/* Title Input */}
              <div>
                <label className="block mb-1.5 text-xs font-black uppercase tracking-wider text-neutral-700">
                  {t.titleLabel}
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t.titlePlaceholder}
                  className="w-full rounded-2xl border-2 border-black bg-white px-3.5 py-2 text-xs font-bold text-neutral-900 focus:outline-none focus:ring-2 focus:ring-black"
                />
              </div>

              {/* Collection Picker */}
              <div>
                <label className="block mb-1.5 text-xs font-black uppercase tracking-wider text-neutral-700">
                  {t.collectionLabel}
                </label>
                <div className="flex flex-wrap gap-2">
                  {collections.map((col) => {
                    const isSelected = collectionId === col.id;
                    return (
                      <button
                        key={col.id}
                        type="button"
                        onClick={() => setCollectionId(col.id)}
                        className={`flex items-center gap-1.5 rounded-xl border-2 border-black px-3 py-1.5 text-xs font-bold transition-all ${
                          isSelected
                            ? `tucky-selected-swatch shadow-[2px_2px_0px_#000000] scale-105 ${
                                ['#2D3748', '#374151', '#6C5CE7'].includes(col.color) ? 'text-white' : 'text-black'
                              }`
                            : 'bg-white hover:bg-neutral-50 opacity-80 text-neutral-900'
                        }`}
                        style={isSelected ? { backgroundColor: col.color } : undefined}
                      >
                        <span>{col.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tags Input */}
              <div>
                <label className="block mb-1.5 text-xs font-black uppercase tracking-wider text-neutral-700">
                  {t.tagsLabel}
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-lg border border-black bg-amber-100 px-2 py-0.5 text-xs font-bold text-neutral-800"
                    >
                      #{tag}
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        className="hover:text-rose-600 ml-0.5"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleAddTag}
                  placeholder={t.tagsPlaceholder}
                  className="w-full rounded-2xl border-2 border-black bg-white px-3.5 py-2 text-xs font-bold text-neutral-900 focus:outline-none focus:ring-2 focus:ring-black"
                />
              </div>

              {/* Pin & Notes */}
              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => setIsPinned(!isPinned)}
                  className={`flex items-center gap-2 rounded-xl border-2 border-black px-3.5 py-2 text-xs font-bold transition-all ${
                    isPinned
                      ? 'bg-[#FDC835] shadow-[2px_2px_0px_#000000]'
                      : 'bg-white hover:bg-neutral-50'
                  }`}
                >
                  <Pin size={14} className={isPinned ? 'fill-black' : ''} />
                  <span>{isPinned ? t.pinnedToTop : t.pinToTop}</span>
                </button>
              </div>

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={!url.trim()}
                className="w-full rounded-2xl border-2.5 border-black bg-[#FDC835] py-3.5 text-sm font-black text-black shadow-[3px_3px_0px_#000000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0px_#000000] transition-transform disabled:opacity-50"
              >
                {initialLink ? t.saveChanges : t.saveLinkToTucky}
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
