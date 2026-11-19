import React, { useState, useEffect, useCallback } from 'react';
import {
  Star,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  Globe,
  CreditCard,
  MessageSquare,
  Shield,
  Loader2,
  ChevronRight,
  User,
  AlertCircle,
  Check
} from 'lucide-react';
import { adminApi } from '../adminApi';

interface ReviewItem {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  userAvatar?: string;
  rating: number;
  review: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  showOnLanding: boolean;
  showOnPlans: boolean;
  moderationNote?: string;
  createdAt: string;
  updatedAt: string;
  reviewedAt?: string;
  reviewerName?: string;
}

export const ReviewsAdminView: React.FC = () => {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<string>('');
  const [placementFilter, setPlacementFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchInput, setSearchInput] = useState('');

  const [selectedReview, setSelectedReview] = useState<ReviewItem | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Edit form state in modal
  const [editStatus, setEditStatus] = useState<'PENDING' | 'APPROVED' | 'REJECTED'>('PENDING');
  const [editLanding, setEditLanding] = useState(false);
  const [editPlans, setEditPlans] = useState(false);
  const [editNote, setEditNote] = useState('');

  const loadReviews = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminApi.getReviews({
        status: statusFilter || undefined,
        placement: placementFilter || undefined,
        q: searchQuery || undefined,
        limit: 50,
      });
      setReviews(res.reviews || []);
      setTotal(res.total || 0);
    } catch (err: any) {
      setError(err.message || 'Falha ao carregar avaliações.');
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, placementFilter, searchQuery]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchQuery(searchInput.trim());
  };

  const handleOpenDetail = (rev: ReviewItem) => {
    setSelectedReview(rev);
    setEditStatus(rev.status);
    setEditLanding(rev.showOnLanding);
    setEditPlans(rev.showOnPlans);
    setEditNote(rev.moderationNote || '');
    setIsDetailModalOpen(true);
  };

  const handleSaveModeration = async () => {
    if (!selectedReview) return;
    setIsSaving(true);
    try {
      await adminApi.moderateReview(selectedReview.id, {
        status: editStatus,
        showOnLanding: editLanding,
        showOnPlans: editPlans,
        moderationNote: editNote.trim() || undefined,
      });
      setIsDetailModalOpen(false);
      loadReviews();
    } catch (err: any) {
      alert(err.message || 'Falha ao salvar moderação.');
    } finally {
      setIsSaving(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-black bg-emerald-100 text-emerald-900 text-[10px] font-black">
            <CheckCircle2 size={12} /> Aprovada
          </span>
        );
      case 'REJECTED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-black bg-rose-100 text-rose-900 text-[10px] font-black">
            <XCircle size={12} /> Rejeitada
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-black bg-amber-100 text-amber-900 text-[10px] font-black">
            <Clock size={12} /> Pendente
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Filters Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-3xl border-3 border-black bg-white shadow-[4px_4px_0px_#000000]">
        <div>
          <h2 className="text-xl font-black text-neutral-900">Moderação de Avaliações</h2>
          <p className="text-xs font-medium text-neutral-500 mt-0.5">
            Total de {total} avaliações enviadas por usuários reais.
          </p>
        </div>

        {/* Search input */}
        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Buscar por nome, email ou texto..."
              className="w-full sm:w-72 pl-9 pr-3 py-2 text-xs font-bold rounded-xl border-2 border-black outline-none bg-neutral-50"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl border-2 border-black bg-[#FFE600] px-3.5 py-2 text-xs font-black text-black shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] cursor-pointer"
          >
            Buscar
          </button>
        </form>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border-2.5 border-black shadow-[3px_3px_0px_#000000]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-black uppercase text-neutral-500 mr-2">Status:</span>
          {['', 'PENDING', 'APPROVED', 'REJECTED'].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`rounded-xl px-3 py-1.5 text-xs font-black border-2 transition-all cursor-pointer ${
                statusFilter === s
                  ? 'tucky-admin-seg-active border-black bg-black text-white shadow-[2px_2px_0px_#000000]'
                  : 'border-black/20 bg-white text-neutral-700 hover:bg-neutral-100'
              }`}
            >
              {s === '' ? 'Todas' : s === 'PENDING' ? 'Pendentes' : s === 'APPROVED' ? 'Aprovadas' : 'Rejeitadas'}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-black uppercase text-neutral-500 mr-2">Exibição:</span>
          {['', 'landing', 'plans'].map((p) => (
            <button
              key={p}
              onClick={() => setPlacementFilter(p)}
              className={`rounded-xl px-3 py-1.5 text-xs font-black border-2 transition-all cursor-pointer ${
                placementFilter === p
                  ? 'tucky-admin-seg-active border-black bg-amber-400 text-black shadow-[2px_2px_0px_#000000]'
                  : 'border-black/20 bg-white text-neutral-700 hover:bg-neutral-100'
              }`}
            >
              {p === '' ? 'Qualquer' : p === 'landing' ? 'Landing Page' : 'Planos'}
            </button>
          ))}
        </div>
      </div>

      {/* Main List */}
      {isLoading ? (
        <div className="py-20 text-center flex flex-col items-center justify-center gap-3">
          <Loader2 className="animate-spin text-black" size={32} />
          <span className="text-sm font-bold text-neutral-600">Carregando avaliações...</span>
        </div>
      ) : error ? (
        <div className="p-6 rounded-3xl border-3 border-rose-500 bg-rose-50 text-rose-900 text-center font-bold">
          {error}
        </div>
      ) : reviews.length === 0 ? (
        <div className="p-16 rounded-3xl border-3 border-black bg-white text-center shadow-[4px_4px_0px_#000000]">
          <Star size={40} className="mx-auto text-neutral-300 mb-3" />
          <h3 className="text-base font-black text-neutral-800">Nenhuma avaliação encontrada</h3>
          <p className="text-xs text-neutral-500 mt-1">Tente ajustar os filtros de busca ou aguarde novos envios.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              onClick={() => handleOpenDetail(rev)}
              className="p-5 rounded-3xl border-3 border-black bg-white shadow-[4px_4px_0px_#000000] flex flex-col justify-between cursor-pointer hover:-translate-y-1 transition-transform"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full border-2 border-black overflow-hidden bg-amber-100 flex items-center justify-center font-black text-sm shrink-0">
                      {rev.userAvatar ? (
                        <img src={rev.userAvatar} alt="" className="h-full w-full object-cover" />
                      ) : (
                        (rev.userName || 'U').charAt(0).toUpperCase()
                      )}
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-neutral-900">{rev.userName}</h4>
                      <p className="text-[11px] text-neutral-500 font-medium">{rev.userEmail}</p>
                    </div>
                  </div>
                  {getStatusBadge(rev.status)}
                </div>

                {/* Rating stars */}
                <div className="flex items-center gap-1 mb-2 text-amber-500">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <span key={i} className={`text-sm ${i < rev.rating ? 'text-amber-500' : 'text-neutral-300'}`}>
                      ♥
                    </span>
                  ))}
                  <span className="text-xs font-black text-neutral-700 ml-1.5">({rev.rating}/5)</span>
                </div>

                <p className="text-xs text-neutral-800 font-medium line-clamp-3 leading-relaxed mb-4">
                  "{rev.review}"
                </p>
              </div>

              <div className="pt-3 border-t border-black/10 flex items-center justify-between text-[11px] font-bold text-neutral-500">
                <div className="flex items-center gap-2">
                  {rev.showOnLanding && (
                    <span className="px-2 py-0.5 rounded border border-black/30 bg-purple-50 text-purple-900 font-black text-[10px]">
                      Landing
                    </span>
                  )}
                  {rev.showOnPlans && (
                    <span className="px-2 py-0.5 rounded border border-black/30 bg-cyan-50 text-cyan-900 font-black text-[10px]">
                      Planos
                    </span>
                  )}
                  {!rev.showOnLanding && !rev.showOnPlans && (
                    <span className="text-neutral-400 font-semibold">Sem exibição pública</span>
                  )}
                </div>
                <div className="flex items-center gap-1 text-black font-black">
                  <span>Moderar</span>
                  <ChevronRight size={14} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Moderation Modal */}
      {isDetailModalOpen && selectedReview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl border-3 border-black bg-[#FAF6EE] p-6 shadow-[8px_8px_0px_#000000] overflow-y-auto max-h-[90vh]">
            <div className="flex items-center justify-between pb-4 border-b-2 border-black/10 mb-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-black bg-[#FFE600] shadow-[2px_2px_0px_#000000]">
                  <Star size={20} className="text-black" />
                </div>
                <div>
                  <h3 className="text-base font-black text-neutral-900">Moderar Avaliação</h3>
                  <p className="text-xs font-semibold text-neutral-600">ID: {selectedReview.id}</p>
                </div>
              </div>
              <button
                onClick={() => setIsDetailModalOpen(false)}
                className="h-8 w-8 rounded-xl border-2 border-black bg-white flex items-center justify-center font-black hover:bg-neutral-100 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              {/* User info card */}
              <div className="p-4 rounded-2xl border-2 border-black bg-white">
                <div className="flex items-center gap-3 mb-2">
                  <div className="h-9 w-9 rounded-full border-2 border-black overflow-hidden bg-neutral-200 flex items-center justify-center font-bold">
                    {selectedReview.userAvatar ? (
                      <img src={selectedReview.userAvatar} alt="" className="h-full w-full object-cover" />
                    ) : (
                      selectedReview.userName.charAt(0)
                    )}
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-neutral-900">{selectedReview.userName}</h4>
                    <p className="text-[10px] text-neutral-500">{selectedReview.userEmail}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 text-amber-500 mb-2">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <span key={i} className={`text-sm ${i < selectedReview.rating ? 'text-amber-500' : 'text-neutral-300'}`}>
                      ♥
                    </span>
                  ))}
                  <span className="text-xs font-bold text-neutral-800 ml-1">Nota {selectedReview.rating} de 5</span>
                </div>
                <p className="text-xs font-medium text-neutral-800 bg-neutral-50 p-3 rounded-xl border border-black/10 italic">
                  "{selectedReview.review}"
                </p>
              </div>

              {/* Status Select */}
              <div>
                <label className="block text-xs font-black uppercase text-neutral-700 mb-1.5">Status de Moderação</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['PENDING', 'APPROVED', 'REJECTED'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setEditStatus(st)}
                      className={`py-2 px-3 rounded-xl border-2 border-black text-xs font-black cursor-pointer transition-all ${
                        editStatus === st
                          ? st === 'APPROVED'
                            ? 'bg-emerald-400 text-black shadow-[2px_2px_0px_#000000]'
                            : st === 'REJECTED'
                            ? 'bg-rose-400 text-black shadow-[2px_2px_0px_#000000]'
                            : 'bg-amber-400 text-black shadow-[2px_2px_0px_#000000]'
                          : 'bg-white text-neutral-700 hover:bg-neutral-100'
                      }`}
                    >
                      {st === 'PENDING' ? 'Pendente' : st === 'APPROVED' ? 'Aprovar' : 'Rejeitar'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Placements Toggles */}
              <div className="space-y-2 pt-2 border-t border-black/10">
                <label className="block text-xs font-black uppercase text-neutral-700 mb-1">Locais de Exibição Pública</label>
                <div className="flex items-center justify-between p-3 rounded-xl border-2 border-black bg-white">
                  <span className="text-xs font-bold text-neutral-900">Mostrar na Landing Page</span>
                  <input
                    type="checkbox"
                    checked={editLanding}
                    onChange={(e) => setEditLanding(e.target.checked)}
                    className="h-5 w-5 rounded border-2 border-black accent-amber-400 cursor-pointer"
                  />
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl border-2 border-black bg-white">
                  <span className="text-xs font-bold text-neutral-900">Mostrar na Área de Planos</span>
                  <input
                    type="checkbox"
                    checked={editPlans}
                    onChange={(e) => setEditPlans(e.target.checked)}
                    className="h-5 w-5 rounded border-2 border-black accent-amber-400 cursor-pointer"
                  />
                </div>
              </div>

              {/* Moderation Note */}
              <div>
                <label className="block text-xs font-black uppercase text-neutral-700 mb-1">Nota Interna (opcional)</label>
                <textarea
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  placeholder="Motivo da aprovação/rejeição..."
                  rows={2}
                  className="w-full px-3 py-2 text-xs font-medium rounded-xl border-2 border-black outline-none bg-white resize-none"
                />
              </div>

              {/* Footer Buttons */}
              <div className="pt-4 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsDetailModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border-2 border-black bg-white text-xs font-black text-neutral-800 hover:bg-neutral-100 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSaveModeration}
                  disabled={isSaving}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl border-2 border-black bg-[#FFE600] text-xs font-black text-black shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] cursor-pointer disabled:opacity-60"
                >
                  {isSaving && <Loader2 size={14} className="animate-spin" />}
                  <span>Salvar Moderação</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
