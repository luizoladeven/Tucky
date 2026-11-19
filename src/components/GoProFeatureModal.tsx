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
      iconBg: 'bg-amber-100 text-amber-900 border-amber-300',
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

          {/* Modal Card matching Screenshot_20260914-234455.png */}
          <motion.div
            initial={{ scale: 0.92, opacity: 0, y: 16 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.92, opacity: 0, y: 16 }}
            transition={{ type: 'spring', damping: 25, stiffness: 350 }}
            className="relative w-full max-w-sm max-h-[95vh] overflow-y-auto rounded-3xl border-3 border-black bg-white p-4 sm:p-5 shadow-[6px_6px_0px_#000000] select-none text-neutral-900 z-10"
          >
            {/* Mascot Illustration with Star and Sparkles */}
            <div className="flex justify-center mb-1">
              <div className="relative flex items-center justify-center w-20 h-20">
                <span className="absolute -top-1 left-2 text-amber-400 text-xs animate-pulse">✦</span>
                <span className="absolute top-0 right-3 text-amber-500 text-xs animate-pulse">★</span>
                <span className="absolute bottom-2 -left-1 text-amber-400 text-xs">✨</span>
                <span className="absolute top-4 -right-1 text-amber-400 text-xs">✨</span>

                <svg
                  viewBox="0 0 100 100"
                  className="w-18 h-18 overflow-visible filter drop-shadow-sm"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <ellipse cx="50" cy="92" rx="28" ry="4.5" fill="#000000" fillOpacity="0.15" />
                  <rect
                    x="27"
                    y="22"
                    width="48"
                    height="62"
                    rx="12"
                    fill="#000000"
                    transform="translate(2.5, 2.5)"
                  />
                  <rect
                    x="27"
                    y="22"
                    width="48"
                    height="62"
                    rx="12"
                    fill="#FDC835"
                    stroke="#000000"
                    strokeWidth="3.5"
                  />
                  <g transform="translate(42, 8) scale(0.65)">
                    <rect
                      x="10"
                      y="6"
                      width="16"
                      height="26"
                      rx="8"
                      stroke="#000000"
                      strokeWidth="4"
                      fill="#FFFFFF"
                      transform="rotate(-30 18 19)"
                    />
                    <rect
                      x="20"
                      y="16"
                      width="16"
                      height="26"
                      rx="8"
                      stroke="#000000"
                      strokeWidth="4"
                      fill="#FFFFFF"
                      transform="rotate(-30 28 29)"
                    />
                  </g>
                  {/* Waving Hand */}
                  <path
                    d="M75 38C82 32 86 26 84 22C81 18 76 22 72 28"
                    stroke="#000000"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="#FDC835"
                  />
                  <path
                    d="M27 48C21 46 17 50 18 54C20 58 24 55 27 52"
                    stroke="#000000"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="#FDC835"
                  />
                  {/* Eyes */}
                  <circle cx="42" cy="46" r="3.5" fill="#000000" />
                  <circle cx="43" cy="45" r="1.2" fill="#FFFFFF" />
                  <circle cx="60" cy="46" r="3.5" fill="#000000" />
                  <circle cx="61" cy="45" r="1.2" fill="#FFFFFF" />
                  {/* Cheeks */}
                  <ellipse cx="36" cy="52" rx="4" ry="2.2" fill="#FF8BA7" />
                  <ellipse cx="66" cy="52" rx="4" ry="2.2" fill="#FF8BA7" />
                  {/* Mouth */}
                  <path
                    d="M46 54C46 58 56 58 56 54"
                    stroke="#000000"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <path d="M48 55C48 58 54 58 54 55Z" fill="#EF4444" />
                  {/* Star */}
                  <polygon
                    points="88,14 90,19 95,20 91,24 92,29 88,26 83,29 84,24 81,20 86,19"
                    fill="#FDC835"
                    stroke="#000000"
                    strokeWidth="1.5"
                  />
                </svg>
              </div>
            </div>

            {/* Heading: ☆ GO PRO ☆ */}
            <div className="text-center mb-1">
              <h3 className="text-lg font-black tracking-tight text-neutral-900 flex items-center justify-center gap-2">
                <span className="text-neutral-900">☆</span>
                <span>GO PRO</span>
                <span className="text-neutral-900">☆</span>
              </h3>
            </div>

            {/* Subtitle */}
            <p className="text-center text-xs font-semibold text-neutral-600 whitespace-pre-line mb-3.5 leading-snug">
              {featureSubtitle || defaultSubtitle}
            </p>

            {/* Feature Comparison Table matching Screenshot_20260914-234455.png */}
            <div className="rounded-xl border-2 border-black overflow-hidden mb-4 bg-white shadow-[2px_2px_0px_#000000]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b-2 border-black text-xs font-black">
                    <th className="p-2 bg-white text-neutral-900 border-r-2 border-black w-[46%] text-[11px] font-black uppercase">
                      {isBR ? 'Recurso' : 'Feature'}
                    </th>
                    <th className="tucky-table-free-head p-2 bg-[#CBE4FE] text-neutral-900 text-center border-r-2 border-black w-[27%] text-[11px] font-black">
                      {isBR ? 'Grátis' : 'Free'}
                    </th>
                    <th className="tucky-table-pro-head p-2 bg-[#FDC835] text-neutral-900 text-center w-[27%] text-[11px] font-black">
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
                      <td className="tucky-table-pro-col p-1.5 text-center bg-amber-50/40">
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
                className="flex w-full items-center justify-center gap-1.5 rounded-2xl border-2.5 border-black bg-[#FDC835] py-2.5 text-xs sm:text-sm font-black text-black shadow-[2.5px_2.5px_0px_#000000] active:translate-x-[1.5px] active:translate-y-[1.5px] active:shadow-none transition-all text-center cursor-pointer"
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
