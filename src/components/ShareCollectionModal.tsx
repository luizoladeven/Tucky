import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Folder, Layers, Crown, X, Check } from 'lucide-react';
import { Collection, LinkItem } from '../types';
import { useI18n } from '../context/I18nContext';

interface ShareCollectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  collection: Collection;
  rootLinks: LinkItem[];
  allLinks: LinkItem[];
  subcollections: Collection[];
  onConfirmShare: (mode: 'root' | 'all', linksToShare: LinkItem[]) => void;
}

export const ShareCollectionModal: React.FC<ShareCollectionModalProps> = ({
  isOpen,
  onClose,
  collection,
  rootLinks,
  allLinks,
  subcollections,
  onConfirmShare,
}) => {
  const { country } = useI18n();
  const isBR = country === 'BR';
  const [selectedMode, setSelectedMode] = useState<'root' | 'all'>('root');

  if (!isOpen) return null;

  const rootCount = rootLinks.length;
  const totalCount = allLinks.length;

  const handleShare = () => {
    const linksToShare = selectedMode === 'root' ? rootLinks : allLinks;
    onConfirmShare(selectedMode, linksToShare);
    onClose();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center pointer-events-auto">
        {/* Backdrop */}
        <motion.div
          key="share-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/60 backdrop-blur-xs cursor-pointer"
        />

        {/* Bottom Sheet Drawer */}
        <motion.div
          key="share-sheet"
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{
            type: 'spring',
            damping: 28,
            stiffness: 260,
            mass: 0.9,
          }}
          className="relative z-10 w-full max-w-lg rounded-t-[34px] sm:rounded-[34px] border-t-3 border-x-3 sm:border-3 border-black bg-white p-5 sm:p-6 shadow-[0_-10px_35px_rgba(0,0,0,0.35)] select-none"
        >
          {/* Top Pill Handle */}
          <div className="tucky-sheet-handle w-12 h-1.5 bg-neutral-300 rounded-full mx-auto mb-4" />

          {/* Header */}
          <div className="flex items-start justify-between gap-3 mb-5">
            <div>
              <h3 className="text-xl font-black text-neutral-900 leading-tight">
                {isBR ? 'Escolha o que compartilhar' : 'Choose what to share'}
              </h3>
              <p className="mt-1 text-xs font-semibold text-neutral-500">
                {isBR ? 'Compartilhando ' : 'Sharing '}
                <span className="text-[#FF5B82] font-black">“{collection.name}”</span>
              </p>
            </div>
            <button
              onClick={onClose}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-black bg-white text-neutral-800 hover:bg-neutral-100 shadow-[1.5px_1.5px_0px_#000000] cursor-pointer transition-colors"
              aria-label="Close"
            >
              <X size={16} strokeWidth={2.5} />
            </button>
          </div>

          {/* Options Cards */}
          <div className="space-y-3">
            {/* 1. Root only */}
            <div
              onClick={() => setSelectedMode('root')}
              className={`rounded-2xl border-2.5 border-black p-4 flex items-center gap-3.5 transition-all cursor-pointer ${
                selectedMode === 'root'
                  ? 'tucky-selected-row bg-amber-50/80 shadow-[3px_3px_0px_#000000] ring-2 ring-black'
                  : 'bg-white shadow-[2px_2px_0px_#000000] hover:bg-neutral-50'
              }`}
            >
              {/* Folder Icon in Purple Box */}
              <div className="tucky-icon-chip tucky-icon-purple w-12 h-12 rounded-2xl bg-[#F3E8FF] border-2 border-[#D8B4FE] text-[#9333EA] flex items-center justify-center shrink-0 shadow-xs">
                <Folder size={22} strokeWidth={2.4} />
              </div>

              {/* Text info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-black text-neutral-900">
                    {isBR ? 'Apenas raiz' : 'Root only'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-black text-neutral-700">
                      {rootCount} {rootCount === 1 ? (isBR ? 'link' : 'link') : (isBR ? 'links' : 'links')}
                    </span>
                    {selectedMode === 'root' && (
                      <div className="tucky-share-check w-4 h-4 rounded-full bg-black text-white flex items-center justify-center">
                        <Check size={10} strokeWidth={3} />
                      </div>
                    )}
                  </div>
                </div>
                <div className="border-b border-black/10 my-1.5" />
                <p className="text-[11px] text-neutral-500 font-semibold leading-snug">
                  {isBR
                    ? 'Compartilhe apenas os links do nível principal desta coleção.'
                    : 'Share only the top-level links in this collection.'}
                </p>
              </div>
            </div>

            {/* 2. All links (incl. sub-collections) */}
            <div
              onClick={() => setSelectedMode('all')}
              className={`rounded-2xl border-2.5 border-black p-4 flex items-center gap-3.5 transition-all cursor-pointer ${
                selectedMode === 'all'
                  ? 'tucky-selected-row bg-amber-50/80 shadow-[3px_3px_0px_#000000] ring-2 ring-black'
                  : 'bg-white shadow-[2px_2px_0px_#000000] hover:bg-neutral-50'
              }`}
            >
              {/* Layers Icon in Amber/Yellow Box */}
              <div className="tucky-icon-chip tucky-icon-amber w-12 h-12 rounded-2xl bg-[#FEF3C7] border-2 border-[#FDE68A] text-[#D97706] flex items-center justify-center shrink-0 shadow-xs">
                <Layers size={22} strokeWidth={2.4} />
              </div>

              {/* Text info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-black text-neutral-900">
                    {isBR ? 'Todos os links' : 'All links'}
                  </span>
                  <div className="flex items-center gap-1.5 text-right">
                    <div>
                      <span className="text-xs font-black text-neutral-700 block">
                        {totalCount} {totalCount === 1 ? (isBR ? 'link' : 'link') : (isBR ? 'links' : 'links')}
                      </span>
                      <span className="text-[10px] font-bold text-neutral-400 block leading-tight">
                        {isBR ? '(incl. subcoleções)' : '(incl. sub-collections)'}
                      </span>
                    </div>
                    {selectedMode === 'all' && (
                      <div className="tucky-share-check w-4 h-4 rounded-full bg-black text-white flex items-center justify-center mt-0.5">
                        <Check size={10} strokeWidth={3} />
                      </div>
                    )}
                  </div>
                </div>
                <div className="border-b border-black/10 my-1.5" />
                <p className="text-[11px] text-neutral-500 font-semibold leading-snug">
                  {isBR
                    ? 'Compartilhe todos os links desta coleção e de suas subcoleções.'
                    : 'Share all links in this collection and its sub-collections.'}
                </p>
              </div>
            </div>
          </div>

          {/* Bottom Share Now Button */}
          <button
            onClick={handleShare}
            className="tucky-share-now-btn mt-6 w-full rounded-2xl border-2.5 border-black bg-[#FAF6EE] hover:bg-[#F5EFE0] py-4 text-sm font-black text-neutral-900 shadow-[2.5px_2.5px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            <Crown size={18} className="text-[#FDC835] fill-[#FDC835]" strokeWidth={1.5} />
            <span>{isBR ? 'Compartilhar agora' : 'Share now'}</span>
          </button>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
