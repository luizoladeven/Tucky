import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Check } from 'lucide-react';
import { Collection } from '../types';
import { AVAILABLE_COLORS, AVAILABLE_ICONS, CollectionIconCategory, IconRenderer, isDarkSwatch } from './IconRenderer';
import { PAPER_2D_ICONS, Paper2DIcon } from './Paper2DIcons';
import { useI18n } from '../context/I18nContext';

interface AddCollectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: { name: string; color: string; icon: string; paperSticker?: string | null; isPublic?: boolean; id?: string; parentId?: string }) => void;
  initialData?: Collection | null;
  parentCollection?: Collection | null;
}

export const AddCollectionModal: React.FC<AddCollectionModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialData,
  parentCollection,
}) => {
  const { t, country } = useI18n();
  const isBR = country === 'BR';
  const [name, setName] = useState('');
  const [color, setColor] = useState(AVAILABLE_COLORS[0]);
  const [icon, setIcon] = useState('folder');
  const [paperSticker, setPaperSticker] = useState<string | null>(null);
  const [isPublic, setIsPublic] = useState(false);

  useEffect(() => {
    if (initialData) {
      setName(initialData.name);
      setColor(initialData.color);
      setIcon(initialData.icon);
      setPaperSticker(initialData.paperSticker || null);
      setIsPublic(Boolean(initialData.isPublic));
    } else {
      setName('');
      setColor(AVAILABLE_COLORS[Math.floor(Math.random() * 6)]);
      setIcon('folder');
      setPaperSticker(null);
      setIsPublic(false);
    }
  }, [initialData, isOpen]);

  const iconGroups: { id: CollectionIconCategory; label: string }[] = [
    { id: 'animated', label: isBR ? 'Animados (Stop-Motion)' : 'Animated (Stop-Motion)' },
    { id: 'social', label: isBR ? 'Redes Sociais' : 'Social Media' },
    { id: 'coquette', label: isBR ? 'Coquette & Vintage' : 'Coquette & Vintage' },
    { id: 'classic', label: isBR ? 'Clássicos' : 'Classics' },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      id: initialData?.id,
      name: name.trim(),
      color,
      icon,
      paperSticker: paperSticker || null,
      isPublic: parentCollection ? Boolean(initialData?.isPublic) : isPublic,
      parentId: parentCollection ? parentCollection.id : (initialData?.parentId || undefined),
    });
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/45 backdrop-blur-xs"
          />

          {/* Bottom Sheet on Mobile, Centered Modal on Desktop */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 350 }}
            className="relative w-full max-w-md max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border-3 border-black bg-white p-6 shadow-[6px_6px_0px_#000000] select-none"
          >
            {/* Top Sheet Pill Handle */}
            <div className="tucky-sheet-handle mx-auto mb-4 h-1.5 w-12 rounded-full bg-neutral-300 sm:hidden" />

            {/* Header with Title and Close X */}
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-xl font-black tracking-tight text-neutral-900">
                {parentCollection
                  ? t.createSubcollectionIn(parentCollection.name)
                  : initialData
                  ? t.editCollection
                  : t.addCollectionTitle}
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-black bg-white text-neutral-800 shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-pointer"
                aria-label={t.close}
              >
                <X size={18} strokeWidth={2.5} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* NAME Section */}
              <div>
                <div className="flex items-center justify-between mb-2 text-xs font-black uppercase tracking-wider text-neutral-700">
                  <span>{t.collectionNameLabel}</span>
                  <span className="text-neutral-400 font-medium">{name.length}/40</span>
                </div>
                <input
                  type="text"
                  maxLength={40}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.collectionNamePlaceholder}
                  className="w-full rounded-2xl border-2.5 border-black bg-neutral-50 px-4 py-3 text-sm font-bold text-neutral-900 placeholder:text-neutral-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-black shadow-[2px_2px_0px_#000000]"
                  autoFocus
                />
              </div>

              {/* COLOR Swatches (24 colors with expanded pinks & pastels) */}
              <div>
                <div className="mb-2 text-xs font-black uppercase tracking-wider text-neutral-700">
                  {t.collectionColorLabel}
                </div>
                <div className="grid grid-cols-8 gap-2">
                  {AVAILABLE_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      style={{ backgroundColor: c }}
                      className={`tucky-swatch relative flex h-9 w-9 items-center justify-center rounded-xl border-2 border-black transition-all cursor-pointer ${
                        color === c
                          ? 'tucky-swatch-ring scale-110 shadow-[2px_2px_0px_#000000] ring-2 ring-black ring-offset-2'
                          : 'hover:scale-105 opacity-95 hover:opacity-100'
                      }`}
                    >
                      {color === c && (
                        <Check
                          size={16}
                          strokeWidth={3}
                          className={isDarkSwatch(c) ? 'text-white' : 'text-black'}
                        />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* ICON Picker (Categorized: Animated Stop-Motion, Social, Coquette, Classic) */}
              <div>
                <div className="mb-2 text-xs font-black uppercase tracking-wider text-neutral-700">
                  {t.collectionIconLabel}
                </div>
                <div className="max-h-56 overflow-y-auto pr-1 space-y-3 rounded-2xl border-2 border-black/15 bg-neutral-50/70 p-2.5">
                  {iconGroups.map((group) => {
                    const groupIcons = AVAILABLE_ICONS.filter((item) => item.category === group.id);
                    if (groupIcons.length === 0) return null;
                    return (
                      <div key={group.id}>
                        <div className="mb-1.5 text-[10px] font-black uppercase tracking-wider text-neutral-500">
                          {group.label}
                        </div>
                        <div className="grid grid-cols-7 sm:grid-cols-8 gap-1.5">
                          {groupIcons.map((item) => {
                            const isSelected = icon === item.id;
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => setIcon(item.id)}
                                title={item.name}
                                aria-label={item.name}
                                className={`flex h-9 w-9 items-center justify-center rounded-xl border-2 border-black transition-all cursor-pointer ${
                                  isSelected
                                    ? 'tucky-swatch shadow-[2px_2px_0px_#000000] scale-105'
                                    : 'bg-white hover:bg-neutral-100'
                                }`}
                                style={isSelected ? { backgroundColor: color } : undefined}
                              >
                                <IconRenderer
                                  icon={item.id}
                                  size={16}
                                  className={
                                    isSelected && isDarkSwatch(color)
                                      ? 'text-white'
                                      : 'text-black'
                                  }
                                />
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 2D PAPER STICKER DECORATION Picker */}
              <div>
                <div className="mb-2 flex items-center justify-between text-xs font-black uppercase tracking-wider text-neutral-700">
                  <span>{isBR ? 'Enfeite de Papel 2D (Capa)' : '2D Paper Sticker (Cover)'}</span>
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
                <div className="flex items-center gap-2 overflow-x-auto pb-1.5 px-0.5">
                  <button
                    type="button"
                    onClick={() => setPaperSticker(null)}
                    className={`flex h-11 shrink-0 items-center justify-center rounded-xl border-2 border-black px-2.5 text-[10px] font-black transition-all cursor-pointer ${
                      !paperSticker
                        ? 'bg-[#F26398] text-white shadow-[2px_2px_0px_#000000]'
                        : 'bg-white text-neutral-600 hover:bg-neutral-50'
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
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-black transition-all cursor-pointer ${
                          active
                            ? 'bg-[#FFE5F1] shadow-[2px_2px_0px_#000000] scale-105'
                            : 'bg-white hover:bg-neutral-50'
                        }`}
                      >
                        <Paper2DIcon id={st.id} size={26} />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Public visibility toggle for root collections */}
              {!parentCollection && !initialData?.parentId && (
                <button
                  type="button"
                  onClick={() => setIsPublic((v) => !v)}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl border-2 border-black bg-[#FFF8FB] px-3.5 py-2.5 text-left shadow-[2px_2px_0px_#000000] cursor-pointer"
                >
                  <div>
                    <div className="text-xs font-black text-neutral-900">
                      {isBR ? 'Coleção pública no perfil' : 'Public collection on profile'}
                    </div>
                    <div className="text-[11px] font-semibold text-neutral-500">
                      {isPublic
                        ? isBR
                          ? 'Aparece na aba Coleções do seu perfil.'
                          : 'Shown on your public profile Collections tab.'
                        : isBR
                        ? 'Privada: visível apenas para você (a menos que publique no Feed).'
                        : 'Private: visible only to you unless shared in Feed.'}
                    </div>
                  </div>
                  <span
                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border-2 border-black transition-colors ${
                      isPublic ? 'bg-[#F26398]' : 'bg-neutral-200'
                    }`}
                  >
                    <span
                      className={`inline-block h-4.5 w-4.5 transform rounded-full border border-black bg-white transition-transform ${
                        isPublic ? 'translate-x-5.5' : 'translate-x-1'
                      }`}
                    />
                  </span>
                </button>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={!name.trim()}
                className={`tucky-swatch-submit w-full rounded-2xl border-2.5 border-black bg-neutral-100 py-3.5 text-sm font-black shadow-[3px_3px_0px_#000000] transition-all hover:bg-neutral-200 active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0px_#000000] disabled:opacity-50 cursor-pointer ${
                  name.trim()
                    ? isDarkSwatch(color)
                      ? 'text-white'
                      : 'text-black'
                    : 'text-neutral-900'
                }`}
                style={name.trim() ? { backgroundColor: color } : undefined}
              >
                {initialData ? t.saveChanges : t.createCollectionBtn}
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
