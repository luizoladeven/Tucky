import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Check } from 'lucide-react';
import { Collection } from '../types';
import { AVAILABLE_COLORS, AVAILABLE_ICONS, IconRenderer } from './IconRenderer';
import { useI18n } from '../context/I18nContext';

interface AddCollectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: { name: string; color: string; icon: string; id?: string; parentId?: string }) => void;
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
  const { t } = useI18n();
  const [name, setName] = useState('');
  const [color, setColor] = useState(AVAILABLE_COLORS[0]);
  const [icon, setIcon] = useState(AVAILABLE_ICONS[0].id);

  useEffect(() => {
    if (initialData) {
      setName(initialData.name);
      setColor(initialData.color);
      setIcon(initialData.icon);
    } else {
      setName('');
      setColor(AVAILABLE_COLORS[Math.floor(Math.random() * 4)]);
      setIcon(AVAILABLE_ICONS[0].id);
    }
  }, [initialData, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      id: initialData?.id,
      name: name.trim(),
      color,
      icon,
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
                className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-black bg-white text-neutral-800 shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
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

              {/* COLOR Swatches (16 colors matching screenshot 5) */}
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
                      className={`tucky-swatch relative flex h-9 w-9 items-center justify-center rounded-xl border-2 border-black transition-all ${
                        color === c
                          ? 'tucky-swatch-ring scale-110 shadow-[2px_2px_0px_#000000] ring-2 ring-black ring-offset-2'
                          : 'hover:scale-105 opacity-90 hover:opacity-100'
                      }`}
                    >
                      {color === c && (
                        <Check
                          size={16}
                          strokeWidth={3}
                          className={['#2D3748', '#374151', '#6C5CE7'].includes(c) ? 'text-white' : 'text-black'}
                        />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* ICON Picker (24 icons in grid matching screenshot 5) */}
              <div>
                <div className="mb-2 text-xs font-black uppercase tracking-wider text-neutral-700">
                  {t.collectionIconLabel}
                </div>
                <div className="grid grid-cols-8 gap-2">
                  {AVAILABLE_ICONS.slice(0, 24).map((item) => {
                    const isSelected = icon === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setIcon(item.id)}
                        className={`flex h-9 w-9 items-center justify-center rounded-xl border-2 border-black transition-all ${
                          isSelected
                            ? 'tucky-swatch shadow-[2px_2px_0px_#000000]'
                            : 'bg-white hover:bg-neutral-100'
                        }`}
                        style={isSelected ? { backgroundColor: color } : undefined}
                      >
                        <IconRenderer
                          icon={item.id}
                          size={16}
                          className={
                            isSelected && ['#2D3748', '#374151', '#6C5CE7'].includes(color)
                              ? 'text-white'
                              : 'text-black'
                          }
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={!name.trim()}
                className={`tucky-swatch-submit w-full rounded-2xl border-2.5 border-black bg-neutral-100 py-3.5 text-sm font-black shadow-[3px_3px_0px_#000000] transition-all hover:bg-neutral-200 active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0px_#000000] disabled:opacity-50 ${
                  name.trim()
                    ? ['#2D3748', '#374151', '#6C5CE7'].includes(color)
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
