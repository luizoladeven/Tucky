import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Link2,
  Folder,
  Scan,
  Bell,
  Share2,
  Tag,
  Download,
  FolderGit2,
  Crown,
  Check,
  ArrowRight,
} from 'lucide-react';
import { useI18n } from '../context/I18nContext';

interface GoProFeatureModalProps {
  isOpen: boolean;
  onClose: () => void;
  onShowPlans: () => void;
  featureSubtitle?: string;
}

export const GoProFeatureModal: React.FC<GoProFeatureModalProps> = ({
  isOpen,
  onClose,
  onShowPlans,
  featureSubtitle,
}) => {
  const { country } = useI18n();
  const isBR = country === 'BR';

  const defaultSubtitle = isBR
    ? 'Mais de 3 coleções é um recurso Pro.\nVeja o que você ganha com o Pro:'
    : "More than 3 collections is a Pro feature.\nHere's what you get with Pro:";

  const rows = [
    {
      id: 'saved_links',
      name: isBR ? 'Links salvos' : 'Saved links',
      iconBg: 'bg-pink-100 text-pink-900 border-pink-300',
      icon: <Link2 size={13} strokeWidth={2.6} />,
      free: isBR ? '4/dia' : '4/day',
      pro: isBR ? 'Ilimitado' : 'Unlimited',
    },
    {
      id: 'collections',
      name: isBR ? 'Coleções' : 'Collections',
      iconBg: 'bg-emerald-100 text-emerald-900 border-emerald-300',
      icon: <Folder size={13} strokeWidth={2.6} />,
      free: '3',
      pro: isBR ? 'Ilimitado' : 'Unlimited',
    },
    {
      id: 'focus_mode',
      name: isBR ? 'Modo Foco' : 'Focus Mode',
      iconBg: 'bg-teal-100 text-teal-900 border-teal-300',
      icon: <Scan size={13} strokeWidth={2.6} />,
      free: 'check',
      pro: 'check',
    },
    {
      id: 'reminders',
      name: isBR ? 'Lembretes' : 'Reminders',
      iconBg: 'bg-orange-100 text-orange-900 border-orange-300',
      icon: <Bell size={13} strokeWidth={2.6} />,
      free: 'check',
      pro: 'check',
    },
    {
      id: 'share_collections',
      name: isBR ? 'Compartilhar coleções' : 'Share collections',
      iconBg: 'bg-blue-100 text-blue-900 border-blue-300',
      icon: <Share2 size={13} strokeWidth={2.6} />,
      free: 'dash',
      pro: 'check',
    },
    {
      id: 'tags_filters',
      name: isBR ? 'Tags e filtros' : 'Tags & filters',
      iconBg: 'bg-pink-100 text-pink-900 border-pink-300',
      icon: <Tag size={13} strokeWidth={2.6} />,
      free: 'dash',
      pro: 'check',
    },
    {
      id: 'export_backup',
      name: isBR ? 'Exportar e backup' : 'Export & backup',
      iconBg: 'bg-purple-100 text-purple-900 border-purple-300',
      icon: <Download size={13} strokeWidth={2.6} />,
      free: 'dash',
      pro: 'check',
    },
    {
      id: 'subfolders',
      name: isBR ? 'Subpastas' : 'Subfolders',
      iconBg: 'bg-indigo-100 text-indigo-900 border-indigo-300',
      icon: <FolderGit2 size={13} strokeWidth={2.6} />,
      free: 'dash',
      pro: 'check',
    },
  ];

  const renderCellContent = (val: string) => {
    if (val === 'check') {
      return (
        <div className="flex h-5 w-5 mx-auto items-center justify-center rounded-full bg-[#10B981] text-white shadow-xs">
          <Check size={12} strokeWidth={3.5} />
        </div>
      );
    }
    if (val === 'dash') {
      return <span className="text-neutral-400 font-black text-sm select-none">—</span>;
    }
    return <span className="text-[11px] font-black text-neutral-900">{val}</span>;
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
          {/* Dark backdrop blur */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-xs"
          />

          {/* Modal Card */}
          <motion.div
            initial={{ scale: 0.92, opacity: 0, y: 16 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.92, opacity: 0, y: 16 }}
            transition={{ type: 'spring', damping: 25, stiffness: 350 }}
            className="tucky-plans-pink-surface relative w-full max-w-sm max-h-[95vh] overflow-y-auto rounded-3xl border-3 border-black bg-white p-4 sm:p-5 shadow-[6px_6px_0px_#000000] select-none text-neutral-900 z-10"
          >
            {/* Official Tucky Logo with Coquette Pink Glow */}
            <div className="relative flex justify-center mb-2 pt-1">
              <div className="tucky-plans-logo-halo relative flex items-center justify-center w-24 h-24 rounded-full">
                <span className="tucky-gold-glint tucky-gold-glint-1 pointer-events-none absolute -top-0.5 right-1 text-[#F26398] text-xs font-black" aria-hidden="true">✦</span>
                <span className="tucky-gold-glint tucky-gold-glint-2 pointer-events-none absolute bottom-1 -left-0.5 text-[#F6C453] text-[11px] font-black" aria-hidden="true">✦</span>
                <span className="tucky-gold-glint tucky-gold-glint-3 pointer-events-none absolute top-2 -left-1 text-[#F99BC0] text-[10px] font-black" aria-hidden="true">★</span>
                <img
                  src="/assets/aistudio/file_00000000a944820eaca1b2a1fb40b6bb_77434b5b.png"
                  alt="Tucky"
                  className="relative z-10 w-20 h-20 object-contain drop-shadow-[0_6px_14px_rgba(242,99,152,0.4)] animate-float-subtle select-none pointer-events-none"
                  draggable={false}
                />
              </div>
            </div>

            {/* Heading: ☆ GO PRO ☆ */}
            <div className="text-center mb-1">
              <h3 className="text-lg font-black tracking-tight text-neutral-900 flex items-center justify-center gap-2">
                <span className="text-[#F26398]">☆</span>
                <span>GO PRO</span>
                <span className="text-[#F26398]">☆</span>
              </h3>
            </div>

            {/* Subtitle */}
            <p className="text-center text-xs font-semibold text-neutral-600 whitespace-pre-line mb-3.5 leading-snug">
              {featureSubtitle || defaultSubtitle}
            </p>

            {/* Feature Comparison Table */}
            <div className="rounded-xl border-2 border-black overflow-hidden mb-4 bg-white shadow-[2px_2px_0px_#000000]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b-2 border-black text-xs font-black">
                    <th className="p-2 bg-[#FFF5F9] text-neutral-900 border-r-2 border-black w-[46%] text-[11px] font-black uppercase">
                      {isBR ? 'Recurso' : 'Feature'}
                    </th>
                    <th className="tucky-table-free-head p-2 bg-[#FFE4EF] text-neutral-900 text-center border-r-2 border-black w-[27%] text-[11px] font-black">
                      {isBR ? 'Grátis' : 'Free'}
                    </th>
                    <th className="tucky-table-pro-head p-2 bg-gradient-to-r from-[#FF7BB0] to-[#F26398] text-white text-center w-[27%] text-[11px] font-black">
                      <div className="flex items-center justify-center gap-1">
                        <Crown size={11} strokeWidth={2.8} />
                        <span>Pro</span>
                      </div>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y-2 divide-black">
                  {rows.map((row) => (
                    <tr key={row.id} className="text-xs">
                      <td className="p-1.5 px-2 border-r-2 border-black bg-white">
                        <div className="flex items-center gap-1.5">
                          <div
                            className={`tucky-table-icon-chip flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${row.iconBg}`}
                          >
                            {row.icon}
                          </div>
                          <span className="font-bold text-neutral-900 text-[11px] truncate">
                            {row.name}
                          </span>
                        </div>
                      </td>
                      <td className="p-1.5 text-center border-r-2 border-black bg-white">
                        {renderCellContent(row.free)}
                      </td>
                      <td className="tucky-table-pro-col p-1.5 text-center bg-pink-50/40">
                        {renderCellContent(row.pro)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Action Buttons matching Screenshot_20260914-234455.png */}
            <div className="grid grid-cols-2 gap-2.5 pt-0.5">
              {/* Maybe later button */}
              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-2xl border-2.5 border-black bg-white py-2.5 text-xs sm:text-sm font-black text-neutral-900 hover:bg-neutral-50 active:translate-x-[1px] active:translate-y-[1px] transition-transform text-center cursor-pointer shadow-[1.5px_1.5px_0px_#000000]"
              >
                {isBR ? 'Talvez depois' : 'Maybe later'}
              </button>

              {/* Show me → button */}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onShowPlans();
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded-2xl border-2.5 border-black bg-[#F26398] py-2.5 text-xs sm:text-sm font-black text-white shadow-[2.5px_2.5px_0px_#000000] active:translate-x-[1.5px] active:translate-y-[1.5px] active:shadow-none transition-all text-center cursor-pointer"
              >
                <span>{isBR ? 'Ver planos' : 'Show me'}</span>
                <ArrowRight size={15} strokeWidth={2.8} />
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
