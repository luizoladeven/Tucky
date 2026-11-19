import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { FolderPlus, X, Check } from 'lucide-react';
import { Collection } from '../types';
import { IconRenderer } from './IconRenderer';
import { useI18n } from '../context/I18nContext';

interface MoveCollectionSheetProps {
  isOpen: boolean;
  onClose: () => void;
  currentCollectionId: string;
  allCollections: Collection[];
  linkCount: number;
  onConfirmMove: (targetCollectionId: string) => void;
  onCreateNewCollection?: () => void;
}

export const MoveCollectionSheet: React.FC<MoveCollectionSheetProps> = ({
  isOpen,
  onClose,
  currentCollectionId,
  allCollections,
  linkCount,
  onConfirmMove,
  onCreateNewCollection,
}) => {
  const { country } = useI18n();
  const isBR = country === 'BR';
  const [selectedTargetId, setSelectedTargetId] = useState<string | null>(null);

  if (!isOpen) return null;

  const availableCollections = allCollections.filter((c) => c.id !== currentCollectionId);

  const handleConfirm = () => {
    if (selectedTargetId) {
      onConfirmMove(selectedTargetId);
      onClose();
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center pointer-events-auto">
        {/* Backdrop */}
        <motion.div
          key="move-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/60 backdrop-blur-xs cursor-pointer"
        />

        {/* Sheet */}
        <motion.div
          key="move-sheet"
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{
            type: 'spring',
            damping: 28,
            stiffness: 260,
            mass: 0.9,
          }}
          className="relative z-10 w-full max-w-md rounded-t-[34px] sm:rounded-[34px] border-t-3 border-x-3 sm:border-3 border-black bg-white p-5 sm:p-6 shadow-[0_-10px_35px_rgba(0,0,0,0.35)] select-none"
        >
          {/* Drag Handle Pill */}
          <div className="tucky-sheet-handle w-12 h-1.5 bg-neutral-300 rounded-full mx-auto mb-4" />

          {/* Header */}
          <div className="flex items-center justify-between gap-3 mb-4">
            <h3 className="text-lg font-black text-neutral-900 leading-tight">
              {isBR ? 'Mover para Coleção' : 'Move to Collection'}
            </h3>

            <div className="flex items-center gap-2">
              {onCreateNewCollection && (
                <button
                  onClick={() => {
                    onClose();
                    onCreateNewCollection();
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-black bg-white text-neutral-800 hover:bg-neutral-100 shadow-[1.5px_1.5px_0px_#000000] cursor-pointer transition-colors"
                  title={isBR ? 'Nova Coleção' : 'New Collection'}
                  aria-label="New Collection"
                >
                  <FolderPlus size={18} strokeWidth={2.4} />
                </button>
              )}
              <button
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-black bg-white text-neutral-800 hover:bg-neutral-100 shadow-[1.5px_1.5px_0px_#000000] cursor-pointer transition-colors"
                aria-label="Close"
              >
                <X size={16} strokeWidth={2.5} />
              </button>
            </div>
          </div>

          {/* List or Empty State */}
          <div className="min-h-[160px] max-h-[50vh] overflow-y-auto py-2 pr-1">
            {availableCollections.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center py-10 px-4">
                <p className="text-sm font-bold text-neutral-500">
                  {isBR ? 'Nenhuma outra coleção disponível.' : 'No other collections available.'}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {availableCollections.map((col) => {
                  const isSelected = selectedTargetId === col.id;
                  return (
                    <button
                      key={col.id}
                      onClick={() => setSelectedTargetId(col.id)}
                      className={`flex w-full items-center justify-between rounded-2xl border-2 border-black p-3 transition-all cursor-pointer ${
                        isSelected
                          ? 'tucky-selected-row bg-amber-50 shadow-[2.5px_2.5px_0px_#000000] ring-2 ring-black'
                          : 'bg-white shadow-[1.5px_1.5px_0px_#000000] hover:bg-neutral-50'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="tucky-swatch h-9 w-9 rounded-xl border-1.5 border-black flex items-center justify-center shrink-0 shadow-xs text-black"
                          style={{ backgroundColor: col.color }}
                        >
                          <IconRenderer icon={col.icon} size={18} />
                        </div>
                        <span className="text-sm font-black text-neutral-900 truncate text-left">
                          {col.name}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {isSelected && (
                          <div className="w-5 h-5 rounded-full bg-[#FDC835] border-1.5 border-black flex items-center justify-center text-black">
                            <Check size={12} strokeWidth={3} />
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Bottom Confirm Button */}
          <button
            onClick={handleConfirm}
            disabled={!selectedTargetId}
            className={`mt-4 w-full rounded-2xl border-2.5 border-black py-3.5 text-sm font-black transition-all shadow-[2.5px_2.5px_0px_#000000] ${
              selectedTargetId
                ? 'bg-[#FDC835] text-neutral-900 hover:bg-[#fed34c] cursor-pointer active:translate-x-[1px] active:translate-y-[1px] active:shadow-none'
                : 'bg-neutral-100 text-neutral-400 cursor-not-allowed border-neutral-300 shadow-none'
            }`}
          >
            {selectedTargetId
              ? isBR
                ? `Mover para "${availableCollections.find((c) => c.id === selectedTargetId)?.name}"`
                : `Move to "${availableCollections.find((c) => c.id === selectedTargetId)?.name}"`
              : isBR
              ? 'Selecione uma coleção'
              : 'Select a collection'}
          </button>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
