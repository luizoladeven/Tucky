import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Pencil, Share2, Trash2 } from 'lucide-react';
import { Collection } from '../types';
import { IconRenderer } from './IconRenderer';
import { useI18n } from '../context/I18nContext';

interface RectType {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface CollectionHoldMenuProps {
  collection: Collection | null;
  linkCount: number;
  isOpen: boolean;
  rect?: RectType | DOMRect | null;
  cardRect?: RectType | DOMRect | null;
  onClose: () => void;
  onEdit: (collection: Collection) => void;
  onDelete: (collection: Collection) => void;
  onShare: (collection: Collection) => void;
}

export const CollectionHoldMenu: React.FC<CollectionHoldMenuProps> = ({
  collection,
  linkCount,
  isOpen,
  rect,
  cardRect,
  onClose,
  onEdit,
  onDelete,
  onShare,
}) => {
  const { t, locale } = useI18n();
  const [activeDialog, setActiveDialog] = useState<'none' | 'nothingToShare' | 'confirmDelete'>('none');
  const [hoveredAction, setHoveredAction] = useState<'edit' | 'share' | 'delete' | null>(null);

  const editBtnRef = useRef<HTMLButtonElement>(null);
  const shareBtnRef = useRef<HTMLButtonElement>(null);
  const deleteBtnRef = useRef<HTMLButtonElement>(null);
  const hoveredActionRef = useRef<'edit' | 'share' | 'delete' | null>(null);

  // Keep ref synchronized with state
  useEffect(() => {
    hoveredActionRef.current = hoveredAction;
  }, [hoveredAction]);

  // Reset internal state when menu closes or opens
  useEffect(() => {
    if (isOpen) {
      setActiveDialog('none');
      setHoveredAction(null);
      hoveredActionRef.current = null;
    }
  }, [isOpen]);

  const handleShareClick = () => {
    if (linkCount === 0) {
      setActiveDialog('nothingToShare');
    } else {
      if (collection) {
        onShare(collection);
      }
      onClose();
    }
  };

  const handleDeleteClick = () => {
    setActiveDialog('confirmDelete');
  };

  const handleEditClick = () => {
    if (collection) {
      onEdit(collection);
    }
    onClose();
  };

  // Helper: check which action button is at screen coordinate (x, y)
  const getActionAtCoords = (x: number, y: number): 'edit' | 'share' | 'delete' | null => {
    const getDist = (btn: HTMLButtonElement | null) => {
      if (!btn) return Infinity;
      const r = btn.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      return Math.hypot(x - cx, y - cy);
    };

    const dEdit = getDist(editBtnRef.current);
    const dShare = getDist(shareBtnRef.current);
    const dDelete = getDist(deleteBtnRef.current);

    // 48px hit radius for easy and forgiving finger targeting
    const HIT_RADIUS = 48;
    const minD = Math.min(dEdit, dShare, dDelete);

    if (minD <= HIT_RADIUS) {
      if (minD === dDelete) return 'delete';
      if (minD === dShare) return 'share';
      if (minD === dEdit) return 'edit';
    }
    return null;
  };

  // Touch & Pointer Slide-to-Action gesture listener
  useEffect(() => {
    if (!isOpen || activeDialog !== 'none') return;

    const handlePointerMove = (e: TouchEvent | MouseEvent) => {
      let x = 0;
      let y = 0;
      if ('touches' in e) {
        if (e.touches.length === 0) return;
        x = e.touches[0].clientX;
        y = e.touches[0].clientY;
        if (e.cancelable) {
          e.preventDefault();
        }
      } else {
        x = e.clientX;
        y = e.clientY;
      }

      const action = getActionAtCoords(x, y);

      if (action !== hoveredActionRef.current) {
        if (action && navigator.vibrate) {
          try {
            navigator.vibrate([18]);
          } catch {}
        }
        hoveredActionRef.current = action;
        setHoveredAction(action);
      }
    };

    const handlePointerUp = (e: TouchEvent | MouseEvent) => {
      let x = 0;
      let y = 0;
      if ('changedTouches' in e && e.changedTouches.length > 0) {
        x = e.changedTouches[0].clientX;
        y = e.changedTouches[0].clientY;
      } else if ('clientX' in e) {
        x = e.clientX;
        y = e.clientY;
      }

      const finalAction = getActionAtCoords(x, y) || hoveredActionRef.current;

      if (finalAction) {
        hoveredActionRef.current = null;
        setHoveredAction(null);
        if (finalAction === 'delete') {
          handleDeleteClick();
        } else if (finalAction === 'share') {
          handleShareClick();
        } else if (finalAction === 'edit') {
          handleEditClick();
        }
      }
    };

    window.addEventListener('touchmove', handlePointerMove, { passive: false });
    window.addEventListener('touchend', handlePointerUp);
    window.addEventListener('mousemove', handlePointerMove);
    window.addEventListener('mouseup', handlePointerUp);

    return () => {
      window.removeEventListener('touchmove', handlePointerMove);
      window.removeEventListener('touchend', handlePointerUp);
      window.removeEventListener('mousemove', handlePointerMove);
      window.removeEventListener('mouseup', handlePointerUp);
    };
  }, [isOpen, activeDialog]);

  if (!isOpen || !collection) return null;

  const targetRect = cardRect || rect;

  // Calculate top/left so the elevated card sits right over where it was held
  let cardPositionStyle: React.CSSProperties = {};
  if (targetRect) {
    const maxX = window.innerWidth - targetRect.width - 32;
    const adjustedLeft = Math.min(Math.max(16, targetRect.left), maxX);
    const maxY = window.innerHeight - targetRect.height - 40;
    const adjustedTop = Math.min(Math.max(24, targetRect.top), maxY);
    cardPositionStyle = {
      position: 'fixed',
      top: `${adjustedTop}px`,
      left: `${adjustedLeft}px`,
      width: `${targetRect.width}px`,
    };
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-50 flex flex-col items-center justify-center p-5 bg-black/75 backdrop-blur-[2px] select-none touch-none"
      >
        {activeDialog === 'none' && (
          <div
            onClick={(e) => e.stopPropagation()}
            style={targetRect ? cardPositionStyle : undefined}
            className={`relative flex flex-col items-center ${!targetRect ? 'w-[230px] sm:w-[250px]' : ''}`}
          >
            {/* Elevated Collection Card */}
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 420, damping: 24 }}
              className="relative w-full select-none pointer-events-auto"
            >
              {/* Top Tab */}
              <div className="relative flex items-end">
                <div
                  className="h-5 w-24 rounded-t-xl border-t-2.5 border-l-2.5 border-r-2.5 border-black text-[9px] font-black uppercase tracking-wider px-2 pt-0.5"
                  style={{ backgroundColor: collection.color }}
                />
                <div className="h-2 flex-1 border-b-2.5 border-black" />
              </div>

              {/* Main Card Body */}
              <div className="relative -mt-[2.5px] flex flex-col justify-between rounded-b-2xl rounded-tr-2xl border-2.5 border-black bg-white p-4 shadow-[5px_5px_0px_#000000] min-h-[125px]">
                {/* Top Row: Icon + Link Count */}
                <div className="flex items-start justify-between">
                  <div
                    className="tucky-swatch flex h-11 w-11 items-center justify-center rounded-xl border-2 border-black shadow-[2px_2px_0px_#000000] text-black"
                    style={{ backgroundColor: collection.color }}
                  >
                    <IconRenderer icon={collection.icon} size={22} />
                  </div>

                  <span className="rounded-full border border-black/30 bg-neutral-100 px-2.5 py-0.5 text-[11px] font-bold text-neutral-600">
                    {linkCount} {linkCount === 1 ? t.link : t.links}
                  </span>
                </div>

                {/* Bottom Row: Collection Name */}
                <div className="mt-3">
                  <h3 className="text-base font-black leading-snug tracking-tight text-neutral-900 line-clamp-2">
                    {collection.name}
                  </h3>
                </div>
              </div>

              {/* Arc Action Buttons attached to Top-Right Corner */}
              {/* 1. Edit (Pencil) */}
              <motion.button
                ref={editBtnRef}
                initial={{ scale: 0, opacity: 0, x: -10, y: 10 }}
                animate={{
                  scale: hoveredAction === 'edit' ? 1.25 : 1,
                  opacity: 1,
                  x: 0,
                  y: 0,
                }}
                transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                onClick={handleEditClick}
                onMouseEnter={() => setHoveredAction('edit')}
                onMouseLeave={() => setHoveredAction((prev) => (prev === 'edit' ? null : prev))}
                className={`absolute -top-5 right-11 z-20 flex h-11 w-11 items-center justify-center rounded-full border-2.5 border-black transition-colors cursor-pointer ${
                  hoveredAction === 'edit'
                    ? 'bg-[#FDC835] text-black shadow-[4px_4px_0px_#000000] ring-4 ring-[#FDC835]/40'
                    : 'bg-white text-black shadow-[3px_3px_0px_#000000] hover:bg-neutral-50'
                }`}
                title={t.editCollection}
              >
                <Pencil size={18} strokeWidth={2.4} className="text-black" />
              </motion.button>

              {/* 2. Share (Share2) */}
              <motion.button
                ref={shareBtnRef}
                initial={{ scale: 0, opacity: 0, x: -15, y: 0 }}
                animate={{
                  scale: hoveredAction === 'share' ? 1.25 : 1,
                  opacity: 1,
                  x: 0,
                  y: 0,
                }}
                transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                onClick={handleShareClick}
                onMouseEnter={() => setHoveredAction('share')}
                onMouseLeave={() => setHoveredAction((prev) => (prev === 'share' ? null : prev))}
                className={`absolute -top-1 -right-5 z-20 flex h-11 w-11 items-center justify-center rounded-full border-2.5 border-black transition-colors cursor-pointer ${
                  hoveredAction === 'share'
                    ? 'bg-[#FDC835] text-black shadow-[4px_4px_0px_#000000] ring-4 ring-[#FDC835]/40'
                    : 'bg-white text-black shadow-[3px_3px_0px_#000000] hover:bg-neutral-50'
                }`}
                title={t.shareCollection}
              >
                <Share2 size={19} strokeWidth={2.4} className="text-black" />
              </motion.button>

              {/* 3. Delete (Trash2) */}
              <motion.button
                ref={deleteBtnRef}
                initial={{ scale: 0, opacity: 0, x: -15, y: -10 }}
                animate={{
                  scale: hoveredAction === 'delete' ? 1.25 : 1,
                  opacity: 1,
                  x: 0,
                  y: 0,
                }}
                transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                onClick={handleDeleteClick}
                onMouseEnter={() => setHoveredAction('delete')}
                onMouseLeave={() => setHoveredAction((prev) => (prev === 'delete' ? null : prev))}
                className={`absolute top-12 -right-5 z-20 flex h-11 w-11 items-center justify-center rounded-full border-2.5 border-black transition-colors cursor-pointer ${
                  hoveredAction === 'delete'
                    ? 'bg-[#FF4D6D] text-white shadow-[4px_4px_0px_#000000] ring-4 ring-[#FF4D6D]/40'
                    : 'bg-white text-black shadow-[3px_3px_0px_#000000] hover:bg-neutral-50'
                }`}
                title={t.deleteCollection}
              >
                <Trash2
                  size={19}
                  strokeWidth={2.4}
                  className={hoveredAction === 'delete' ? 'text-white' : 'text-black'}
                />
              </motion.button>
            </motion.div>

            {/* Dynamic visual action label displayed on hover / slide matching Screenshot 3 */}
            <div className="mt-14 h-10 flex items-center justify-center pointer-events-none select-none">
              <AnimatePresence mode="wait">
                {hoveredAction === 'delete' && (
                  <motion.div
                    key="delete"
                    initial={{ opacity: 0, scale: 0.85, y: 8 }}
                    animate={{ opacity: 1, scale: 1.1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.85 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 22 }}
                    className="text-3xl font-black tracking-widest text-[#FF4D6D] uppercase drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]"
                  >
                    {t.deleteUpper}
                  </motion.div>
                )}
                {hoveredAction === 'share' && (
                  <motion.div
                    key="share"
                    initial={{ opacity: 0, scale: 0.85, y: 8 }}
                    animate={{ opacity: 1, scale: 1.05, y: 0 }}
                    exit={{ opacity: 0, scale: 0.85 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 22 }}
                    className="text-2xl font-black tracking-widest text-[#FDC835] uppercase drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]"
                  >
                    {t.shareUpper}
                  </motion.div>
                )}
                {hoveredAction === 'edit' && (
                  <motion.div
                    key="edit"
                    initial={{ opacity: 0, scale: 0.85, y: 8 }}
                    animate={{ opacity: 1, scale: 1.05, y: 0 }}
                    exit={{ opacity: 0, scale: 0.85 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 22 }}
                    className="text-2xl font-black tracking-widest text-[#FDC835] uppercase drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]"
                  >
                    {t.editUpper}
                  </motion.div>
                )}
                {!hoveredAction && (
                  <motion.div
                    key="hint"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.8 }}
                    exit={{ opacity: 0 }}
                    className="text-xs font-black tracking-wider text-white/70 uppercase"
                  >
                    {locale === 'pt-BR' ? 'Deslize até a função' : 'Slide to action'}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        )}

        {/* SCREENSHOT 2: "Nothing to share" Modal */}
        {activeDialog === 'nothingToShare' && (
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 10 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 400, damping: 25 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[310px] rounded-3xl border-3 border-black bg-white p-6 shadow-[6px_6px_0px_#000000] text-center pointer-events-auto"
          >
            <h3 className="text-base font-black text-neutral-900">
              {t.nothingToShareTitle}
            </h3>
            <p className="mt-2 text-xs font-semibold text-neutral-600">
              {t.nothingToShareDesc}
            </p>
            <button
              onClick={onClose}
              className="mt-6 w-full rounded-2xl border-2.5 border-black bg-[#FDC835] py-3 text-xs font-black text-black shadow-[2.5px_2.5px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] hover:bg-[#fed34c] transition-all cursor-pointer"
            >
              {t.ok}
            </button>
          </motion.div>
        )}

        {/* SCREENSHOT 4: "Delete collection" Modal */}
        {activeDialog === 'confirmDelete' && (
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 10 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 400, damping: 25 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[310px] rounded-3xl border-3 border-black bg-white p-6 shadow-[6px_6px_0px_#000000] text-center pointer-events-auto"
          >
            <h3 className="text-base font-black text-neutral-900">
              {t.deleteCollectionModalTitle}
            </h3>
            <p className="mt-2 text-xs font-semibold text-neutral-600 leading-relaxed">
              {t.deleteCollectionModalDesc}
            </p>
            <div className="mt-6 flex gap-3">
              <button
                onClick={onClose}
                className="flex-1 rounded-2xl border-2.5 border-black bg-white py-3 text-xs font-black text-neutral-900 shadow-[2.5px_2.5px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] hover:bg-neutral-100 transition-all cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                onClick={() => {
                  onDelete(collection);
                  onClose();
                }}
                className="flex-1 rounded-2xl border-2.5 border-black bg-[#FF4D6D] py-3 text-xs font-black text-white shadow-[2.5px_2.5px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] hover:bg-[#ff3358] transition-all cursor-pointer"
              >
                {t.delete}
              </button>
            </div>
          </motion.div>
        )}
      </motion.div>
    </AnimatePresence>
  );
};
