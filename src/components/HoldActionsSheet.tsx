import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ExternalLink, Pin, Share2, Trash2, FolderInput, Edit3, X, Check, Heart } from 'lucide-react';
import { LinkItem, LinkStatus } from '../types';
import { useI18n } from '../context/I18nContext';
import { getIntentionOption, getWhenLabel, isImageOnlyUrl } from '../utils/shareUtils';

interface HoldActionsSheetProps {
  link: LinkItem | null;
  isOpen: boolean;
  onClose: () => void;
  onOpenExternal: (link: LinkItem) => void;
  onTogglePin: (link: LinkItem) => void;
  onEdit: (link: LinkItem) => void;
  onMove: (link: LinkItem) => void;
  onShare: (link: LinkItem) => void;
  onDelete: (link: LinkItem) => void;
  onMarkStatus?: (link: LinkItem, status: LinkStatus) => void;
}

export const HoldActionsSheet: React.FC<HoldActionsSheetProps> = ({
  link,
  isOpen,
  onClose,
  onOpenExternal,
  onTogglePin,
  onEdit,
  onMove,
  onShare,
  onDelete,
  onMarkStatus,
}) => {
  const { t } = useI18n();
  if (!link) return null;
  const intentionOpt = getIntentionOption(link.intention);
  const whenText = getWhenLabel(link.when, link.scheduledDate);
  const isImgOnly = isImageOnlyUrl(link.url);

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

          {/* Action Sheet Card */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 350 }}
            className="relative w-full max-w-sm rounded-t-3xl sm:rounded-3xl border-3 border-black bg-white p-5 shadow-[6px_6px_0px_#000000] select-none"
          >
            {/* Top Sheet Handle */}
            <div className="tucky-sheet-handle mx-auto mb-3 h-1.5 w-12 rounded-full bg-neutral-300 sm:hidden" />

            {/* Link Preview Snippet */}
            <div className="mb-4 flex items-center gap-3 rounded-2xl border-2 border-black bg-[#FAF6EE] p-3 shadow-[2px_2px_0px_#000000]">
              {link.imageUrl && (
                <img
                  src={link.imageUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                  style={{ WebkitTouchCallout: 'none' }}
                  className="h-12 w-12 shrink-0 rounded-xl border border-black object-cover select-none [-webkit-touch-callout:none]"
                />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-xs font-black text-neutral-900 truncate">{link.title}</p>
                <p className="text-[10px] font-bold text-neutral-500 truncate">
                  {isImgOnly ? 'Print / Foto' : link.domain} · {intentionOpt.label} · {whenText}
                </p>
              </div>
              <button
                onClick={onClose}
                className="p-1 text-neutral-400 hover:text-black"
                aria-label={t.close}
              >
                <X size={18} />
              </button>
            </div>

            {/* Quick Actions List */}
            <div className="space-y-2">
              {onMarkStatus && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onMarkStatus(link, link.status === 'fiz' ? 'pendente' : 'fiz');
                      onClose();
                    }}
                    className={`min-h-[42px] flex items-center justify-center gap-1.5 rounded-2xl border-2 border-black px-3 py-2 text-xs font-black shadow-[2px_2px_0px_#000000] cursor-pointer ${
                      link.status === 'fiz' ? 'bg-[#85E3A0]' : 'bg-[#D7F9E1]'
                    }`}
                  >
                    <Check size={14} strokeWidth={2.8} />
                    <span>{link.status === 'fiz' ? 'Fiz ✓' : 'Marcar Fiz'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onMarkStatus(link, link.status === 'amei' ? 'pendente' : 'amei');
                      onClose();
                    }}
                    className={`min-h-[42px] flex items-center justify-center gap-1.5 rounded-2xl border-2 border-black px-3 py-2 text-xs font-black shadow-[2px_2px_0px_#000000] cursor-pointer ${
                      link.status === 'amei' ? 'bg-[#FFB3CC]' : 'bg-[#FFE0EB]'
                    }`}
                  >
                    <Heart size={13} className="fill-rose-500 text-rose-600" />
                    <span>{link.status === 'amei' ? 'Amei ♥' : 'Marcar Amei'}</span>
                  </button>
                </div>
              )}

              {/* OPEN (only when there's an external URL) */}
              {!isImgOnly && (
                <button
                  onClick={() => {
                    onOpenExternal(link);
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-2xl border-2 border-black bg-[#FDC835] px-4 py-3 text-sm font-black text-black shadow-[3px_3px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <ExternalLink size={18} strokeWidth={2.5} />
                    <span>{t.openInBrowser}</span>
                  </div>
                  <span className="text-xs font-black uppercase">{t.go}</span>
                </button>
              )}

              {/* PIN / UNPIN */}
              <button
                onClick={() => {
                  onTogglePin(link);
                  onClose();
                }}
                className="flex w-full items-center justify-between rounded-2xl border-2 border-black bg-white px-4 py-2.5 text-xs font-bold text-neutral-900 shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] hover:bg-neutral-50"
              >
                <div className="flex items-center gap-2.5">
                  <Pin size={16} strokeWidth={2.2} className={link.isPinned ? 'fill-black' : ''} />
                  <span>{link.isPinned ? t.unpinFromTop : t.pinToTop}</span>
                </div>
              </button>

              {/* EDIT DETAILS */}
              <button
                onClick={() => {
                  onEdit(link);
                  onClose();
                }}
                className="flex w-full items-center justify-between rounded-2xl border-2 border-black bg-white px-4 py-2.5 text-xs font-bold text-neutral-900 shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] hover:bg-neutral-50"
              >
                <div className="flex items-center gap-2.5">
                  <Edit3 size={16} strokeWidth={2.2} />
                  <span>{t.editTitleTags}</span>
                </div>
              </button>

              {/* MOVE COLLECTION */}
              <button
                onClick={() => {
                  onMove(link);
                  onClose();
                }}
                className="flex w-full items-center justify-between rounded-2xl border-2 border-black bg-white px-4 py-2.5 text-xs font-bold text-neutral-900 shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] hover:bg-neutral-50"
              >
                <div className="flex items-center gap-2.5">
                  <FolderInput size={16} strokeWidth={2.2} />
                  <span>{t.moveToAnotherCollection}</span>
                </div>
              </button>

              {/* SHARE */}
              <button
                onClick={() => {
                  onShare(link);
                  onClose();
                }}
                className="flex w-full items-center justify-between rounded-2xl border-2 border-black bg-white px-4 py-2.5 text-xs font-bold text-neutral-900 shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] hover:bg-neutral-50"
              >
                <div className="flex items-center gap-2.5">
                  <Share2 size={16} strokeWidth={2.2} />
                  <span>{t.share} {t.link}</span>
                </div>
              </button>

              {/* DELETE */}
              <button
                onClick={() => {
                  onDelete(link);
                  onClose();
                }}
                className="tucky-danger-card flex w-full items-center justify-between rounded-2xl border-2 border-rose-500 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700 shadow-[2px_2px_0px_#f43f5e] active:translate-x-[1px] active:translate-y-[1px] hover:bg-rose-100"
              >
                <div className="flex items-center gap-2.5">
                  <Trash2 size={16} strokeWidth={2.2} />
                  <span>{t.deleteLink}</span>
                </div>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
