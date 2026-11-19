import React, { useState, useEffect } from 'react';
import { Megaphone, X, Calendar, CheckCircle2, Loader2, Sparkles, Tag } from 'lucide-react';
import { api } from '../services/api';

interface AnnouncementModalProps {
  announcementId: string | null;
  isOpen: boolean;
  onClose: () => void;
  isBR: boolean;
  onViewRecorded?: () => void;
}

export const AnnouncementModal: React.FC<AnnouncementModalProps> = ({
  announcementId,
  isOpen,
  onClose,
  isBR,
  onViewRecorded,
}) => {
  const [announcement, setAnnouncement] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && announcementId) {
      loadAnnouncementData(announcementId);
    } else {
      setAnnouncement(null);
      setError(null);
    }
  }, [isOpen, announcementId]);

  const loadAnnouncementData = async (id: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await api.getAnnouncement(id);
      const data = res.announcement || res;
      setAnnouncement(data);

      // Record view and mark notification read
      await api.viewAnnouncement(id).catch(() => {});
      if (onViewRecorded) {
        onViewRecorded();
      }
    } catch (err: any) {
      console.error('Failed to load announcement:', err);
      setError(isBR ? 'Não foi possível carregar este comunicado.' : 'Failed to load this announcement.');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  const getTypeBadge = (type: string) => {
    switch (type) {
      case 'FEATURE':
        return <span className="tucky-type-badge tucky-type-feature px-2.5 py-1 rounded-lg text-[10px] font-black bg-purple-100 text-purple-800 border border-purple-300">NOVA FEATURE</span>;
      case 'UPDATE':
        return <span className="tucky-type-badge tucky-type-update px-2.5 py-1 rounded-lg text-[10px] font-black bg-blue-100 text-blue-800 border border-blue-300">ATUALIZAÇÃO</span>;
      case 'IMPORTANT':
        return <span className="tucky-type-badge tucky-type-important px-2.5 py-1 rounded-lg text-[10px] font-black bg-rose-100 text-rose-800 border border-rose-300">IMPORTANTE</span>;
      case 'OFFER':
        return <span className="tucky-type-badge tucky-type-offer px-2.5 py-1 rounded-lg text-[10px] font-black bg-amber-100 text-amber-800 border border-amber-300">OFERTA PRO</span>;
      case 'MAINTENANCE':
        return <span className="tucky-type-badge tucky-type-maintenance px-2.5 py-1 rounded-lg text-[10px] font-black bg-orange-100 text-orange-800 border border-orange-300">MANUTENÇÃO</span>;
      case 'TIP':
        return <span className="tucky-type-badge tucky-type-tip px-2.5 py-1 rounded-lg text-[10px] font-black bg-teal-100 text-teal-800 border border-teal-300">DICA</span>;
      default:
        return <span className="tucky-type-badge px-2.5 py-1 rounded-lg text-[10px] font-black bg-neutral-100 text-neutral-800 border border-neutral-300">{type}</span>;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs select-none">
      <div className="w-full max-w-lg rounded-3xl border-3 border-black bg-white p-6 sm:p-8 shadow-[8px_8px_0px_#000000] relative max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-2xl border-2 border-black bg-white hover:bg-neutral-100 shadow-[2px_2px_0px_#000000] cursor-pointer"
        >
          <X size={18} />
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-black bg-[#FFE600] shadow-[3px_3px_0px_#000000]">
            <Megaphone size={22} className="text-black stroke-[2.5]" />
          </div>
          <div>
            <div className="text-[10px] font-black text-neutral-500 uppercase tracking-wider">
              {isBR ? 'Comunicado Oficial' : 'Official Announcement'}
            </div>
            <h3 className="text-base font-black text-neutral-900">Tucky News</h3>
          </div>
        </div>

        {isLoading ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3">
            <Loader2 className="animate-spin text-black" size={32} />
            <p className="text-xs font-bold text-neutral-500">
              {isBR ? 'Carregando comunicado...' : 'Loading announcement...'}
            </p>
          </div>
        ) : error ? (
          <div className="py-12 text-center">
            <div className="text-sm font-black text-rose-700 mb-2">{error}</div>
            <button
              onClick={() => announcementId && loadAnnouncementData(announcementId)}
              className="px-4 py-2 rounded-2xl border-2 border-black bg-[#FFE600] text-xs font-black text-black shadow-[2px_2px_0px_#000000]"
            >
              {isBR ? 'Tentar novamente' : 'Try again'}
            </button>
          </div>
        ) : announcement ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {getTypeBadge(announcement.type)}
              {announcement.publishedAt && (
                <span className="text-[11px] font-bold text-neutral-500 flex items-center gap-1">
                  <Calendar size={13} />
                  {new Date(announcement.publishedAt).toLocaleDateString(isBR ? 'pt-BR' : 'en-US')}
                </span>
              )}
            </div>

            <h2 className="text-xl font-black text-neutral-900 leading-snug">{announcement.title}</h2>

            <div className="p-5 rounded-2xl border-2 border-black bg-[#FAF6EE] text-xs sm:text-sm font-medium text-neutral-800 leading-relaxed whitespace-pre-wrap shadow-[inset_2px_2px_0px_rgba(0,0,0,0.05)]">
              {announcement.message}
            </div>

            <div className="pt-4 flex justify-end">
              <button
                onClick={onClose}
                className="w-full sm:w-auto rounded-2xl border-2 border-black bg-[#FFE600] px-6 py-3 text-xs font-black text-black shadow-[3px_3px_0px_#000000] hover:bg-[#FDD835] active:translate-x-0.5 active:translate-y-0.5 cursor-pointer"
              >
                {isBR ? 'Entendido' : 'Got it'}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};
