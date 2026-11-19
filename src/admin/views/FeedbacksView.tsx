import React, { useState, useEffect, useCallback } from 'react';
import { MessageSquare, Search, Filter, Send, CheckCircle2, Clock, AlertCircle, ChevronRight, X, User, ArrowLeft } from 'lucide-react';
import { adminApi, AdminApiError } from '../adminApi';
import { AdminFeedbackItem, AdminFeedbackDetails, AdminFeedbackMessage } from '../types';
import { AdminLoadingState } from '../components/AdminLoadingState';
import { AdminEmptyState } from '../components/AdminEmptyState';

interface FeedbacksViewProps {
  onUpdateUnreadCount?: (count: number) => void;
}

export function FeedbacksView({ onUpdateUnreadCount }: FeedbacksViewProps) {
  const [feedbacks, setFeedbacks] = useState<AdminFeedbackItem[]>([]);
  const [total, setTotal] = useState(0);
  const [unreadTotal, setUnreadTotal] = useState(0);

  // Propagate changes to parent after render
  useEffect(() => {
    if (onUpdateUnreadCount) {
      onUpdateUnreadCount(unreadTotal);
    }
  }, [unreadTotal, onUpdateUnreadCount]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & Pagination
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [originFilter, setOriginFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchInput, setSearchInput] = useState('');

  // Selected Feedback Detail
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [details, setDetails] = useState<AdminFeedbackDetails | null>(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [isSending, setIsSending] = useState(false);

  const loadFeedbacks = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminApi.getFeedbacks({
        status: statusFilter || undefined,
        origin: originFilter || undefined,
        q: searchQuery || undefined,
        limit: 50,
      });
      setFeedbacks(res.feedbacks);
      setTotal(res.total);
      setUnreadTotal(res.unreadTotal);
    } catch (err: any) {
      setError(err.message || 'Falha ao carregar feedbacks.');
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, searchQuery]);

  useEffect(() => {
    loadFeedbacks();
  }, [loadFeedbacks]);

  const loadDetails = useCallback(async (id: string) => {
    setIsLoadingDetails(true);
    try {
      const res = await adminApi.getFeedbackDetails(id);
      setDetails(res);
      // Update local unread status
      setFeedbacks((prev) =>
        prev.map((f) => (f.id === id ? { ...f, hasUnread: false, adminLastReadAt: new Date().toISOString() } : f))
      );
      setUnreadTotal((prev) => Math.max(0, prev - 1));
    } catch (err: any) {
      alert(err.message || 'Falha ao carregar detalhes do feedback.');
    } finally {
      setIsLoadingDetails(false);
    }
  }, []);

  useEffect(() => {
    if (selectedId) {
      loadDetails(selectedId);
    } else {
      setDetails(null);
    }
  }, [selectedId, loadDetails]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchQuery(searchInput);
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedId || isSending) return;

    setIsSending(true);
    try {
      const updated = await adminApi.replyFeedback(selectedId, replyText.trim());
      setDetails(updated);
      setReplyText('');
      loadFeedbacks();
    } catch (err: any) {
      alert(err.message || 'Falha ao enviar resposta.');
    } finally {
      setIsSending(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'open':
        return <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-black text-amber-800 border border-amber-300">Aberto</span>;
      case 'in_progress':
        return <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[10px] font-black text-blue-800 border border-blue-300">Em Andamento</span>;
      case 'resolved':
        return <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-black text-emerald-800 border border-emerald-300">Resolvido</span>;
      case 'closed':
        return <span className="rounded-full bg-neutral-200 px-2.5 py-0.5 text-[10px] font-black text-neutral-700 border border-neutral-400">Fechado</span>;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-neutral-900 tracking-tight flex items-center gap-2">
            <MessageSquare size={24} className="text-[#FFE600] fill-black stroke-black" />
            Feedbacks & Suporte dos Usuários
            {unreadTotal > 0 && (
              <span className="rounded-full bg-red-500 px-2.5 py-0.5 text-xs font-black text-white">
                {unreadTotal} não lido{unreadTotal > 1 ? 's' : ''}
              </span>
            )}
          </h1>
          <p className="text-xs font-semibold text-neutral-500 mt-1">
            Gerencie feedbacks, relate problemas e responda diretamente aos usuários do Tucky.
          </p>
        </div>
      </div>

      {/* Main Container */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left List Pane */}
        <div className={`lg:col-span-5 space-y-4 ${selectedId ? 'hidden lg:block' : 'block'}`}>
          {/* Search & Filters */}
          <div className="rounded-2xl border-2 border-black bg-white p-3 shadow-[4px_4px_0px_#000000] space-y-3">
            <form onSubmit={handleSearchSubmit} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 text-neutral-400" size={16} />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Buscar por usuário, email ou mensagem..."
                  className="w-full rounded-xl border-2 border-black/20 pl-9 pr-3 py-2 text-xs font-bold text-neutral-900 focus:outline-none focus:border-black"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl border-2 border-black bg-[#FFE600] px-3.5 py-2 text-xs font-black text-black shadow-[2px_2px_0px_#000000]"
              >
                Buscar
              </button>
            </form>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                onClick={() => setStatusFilter('')}
                className={`rounded-xl px-3 py-1.5 text-[11px] font-black border-2 transition-all ${
                  statusFilter === ''
                    ? 'tucky-admin-seg-active border-black bg-black text-white shadow-[2px_2px_0px_#FFE600]'
                    : 'border-black/20 bg-neutral-50 text-neutral-600 hover:border-black'
                }`}
              >
                Todos ({total})
              </button>
              <button
                onClick={() => setStatusFilter('open')}
                className={`rounded-xl px-3 py-1.5 text-[11px] font-black border-2 transition-all ${
                  statusFilter === 'open'
                    ? 'border-black bg-amber-400 text-black shadow-[2px_2px_0px_#000000]'
                    : 'border-black/20 bg-neutral-50 text-neutral-600 hover:border-black'
                }`}
              >
                Abertos
              </button>
              <button
                onClick={() => setStatusFilter('in_progress')}
                className={`rounded-xl px-3 py-1.5 text-[11px] font-black border-2 transition-all ${
                  statusFilter === 'in_progress'
                    ? 'border-black bg-blue-400 text-black shadow-[2px_2px_0px_#000000]'
                    : 'border-black/20 bg-neutral-50 text-neutral-600 hover:border-black'
                }`}
              >
                Em Andamento
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-black/10">
              <span className="text-[10px] font-black uppercase text-neutral-500 mr-1">Origem:</span>
              <button
                onClick={() => setOriginFilter('')}
                className={`rounded-lg px-2.5 py-1 text-[10px] font-black border transition-all ${
                  originFilter === '' ? 'tucky-admin-seg-active border-black bg-neutral-800 text-white' : 'border-black/20 bg-neutral-50 text-neutral-600'
                }`}
              >
                Todas
              </button>
              <button
                onClick={() => setOriginFilter('LANDING_PAGE')}
                className={`rounded-lg px-2.5 py-1 text-[10px] font-black border transition-all ${
                  originFilter === 'LANDING_PAGE' ? 'border-black bg-purple-600 text-white' : 'border-black/20 bg-neutral-50 text-neutral-600'
                }`}
              >
                Landing Page
              </button>
              <button
                onClick={() => setOriginFilter('APP')}
                className={`rounded-lg px-2.5 py-1 text-[10px] font-black border transition-all ${
                  originFilter === 'APP' ? 'border-black bg-cyan-600 text-white' : 'border-black/20 bg-neutral-50 text-neutral-600'
                }`}
              >
                App
              </button>
            </div>
          </div>

          {/* List */}
          <div className="rounded-2xl border-2 border-black bg-white shadow-[4px_4px_0px_#000000] overflow-hidden max-h-[600px] overflow-y-auto divide-y-2 divide-black/10">
            {isLoading ? (
              <div className="p-8 text-center">
                <AdminLoadingState message="Carregando feedbacks..." />
              </div>
            ) : error ? (
              <div className="p-8 text-center text-red-600 text-xs font-bold">{error}</div>
            ) : feedbacks.length === 0 ? (
              <div className="p-8 text-center">
                <AdminEmptyState title="Nenhum feedback encontrado" description="Nenhum feedback corresponde aos filtros selecionados." />
              </div>
            ) : (
              feedbacks.map((f) => {
                const isSelected = selectedId === f.id;
                return (
                  <div
                    key={f.id}
                    onClick={() => setSelectedId(f.id)}
                    className={`p-4 cursor-pointer transition-all hover:bg-neutral-50 relative ${
                      isSelected ? 'tucky-admin-feedback-selected bg-amber-50/80 border-l-4 border-l-black' : ''
                    } ${f.hasUnread ? 'bg-blue-50/40' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2">
                        <div className="h-7 w-7 rounded-full bg-neutral-200 border border-black flex items-center justify-center text-xs font-black text-neutral-800">
                          {f.userName?.charAt(0).toUpperCase() || 'U'}
                        </div>
                        <div>
                          <div className="text-xs font-black text-neutral-900 flex items-center gap-1.5">
                            {f.userName}
                            {f.hasUnread && (
                              <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" title="Nova mensagem não lida" />
                            )}
                          </div>
                          <div className="text-[10px] font-semibold text-neutral-500">{f.userEmail}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {f.origin === 'LANDING_PAGE' ? (
                          <span className="rounded px-1.5 py-0.5 text-[9px] font-black bg-purple-100 text-purple-900 border border-purple-300">LANDING PAGE</span>
                        ) : (
                          <span className="rounded px-1.5 py-0.5 text-[9px] font-black bg-cyan-100 text-cyan-900 border border-cyan-300">APP</span>
                        )}
                        {getStatusBadge(f.status)}
                      </div>
                    </div>

                    <p className="text-xs text-neutral-700 font-medium line-clamp-2 mt-2 mb-2 pl-9">
                      {f.lastMessage || 'Sem mensagem'}
                    </p>

                    <div className="flex items-center justify-between text-[10px] font-semibold text-neutral-400 pl-9">
                      <span>{new Date(f.lastMessageAt).toLocaleString('pt-BR')}</span>
                      <ChevronRight size={14} className="text-neutral-500" />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Detail Pane */}
        <div className={`lg:col-span-7 ${selectedId ? 'block' : 'hidden lg:block'}`}>
          {selectedId ? (
            <div className="rounded-2xl border-2 border-black bg-white shadow-[4px_4px_0px_#000000] flex flex-col h-[700px]">
              {isLoadingDetails ? (
                <div className="flex-1 flex items-center justify-center">
                  <AdminLoadingState message="Carregando conversa..." />
                </div>
              ) : details ? (
                <>
                  {/* Header */}
                  <div className="p-4 border-b-2 border-black flex items-center justify-between bg-[#FAF6EE] rounded-t-2xl">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => setSelectedId(null)}
                        className="lg:hidden p-1.5 rounded-xl border-2 border-black bg-white hover:bg-neutral-100"
                      >
                        <ArrowLeft size={16} />
                      </button>
                      <div>
                        <div className="text-sm font-black text-neutral-900">{details.feedback.userName}</div>
                        <div className="text-xs text-neutral-500 font-semibold">{details.feedback.userEmail}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {getStatusBadge(details.feedback.status)}
                    </div>
                  </div>

                  {/* Messages Thread */}
                  <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-neutral-50/50">
                    {details.messages.map((m) => {
                      const isAdmin = m.senderType === 'admin';
                      return (
                        <div key={m.id} className={`flex flex-col ${isAdmin ? 'items-end' : 'items-start'}`}>
                          <div className="flex items-center gap-1.5 mb-1 text-[10px] font-bold text-neutral-500">
                            <span>{isAdmin ? 'Suporte Tucky' : details.feedback.userName}</span>
                            <span>•</span>
                            <span>{new Date(m.createdAt).toLocaleString('pt-BR')}</span>
                          </div>
                          <div
                            className={`max-w-[80%] rounded-2xl border-2 border-black p-3.5 text-xs font-medium shadow-[2px_2px_0px_#000000] ${
                              isAdmin ? 'bg-[#FFE600] text-black rounded-tr-xs' : 'bg-white text-neutral-900 rounded-tl-xs'
                            }`}
                          >
                            <p className="whitespace-pre-wrap">{m.message}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Reply Form */}
                  <form onSubmit={handleReply} className="p-4 border-t-2 border-black bg-white rounded-b-2xl flex gap-2">
                    <textarea
                      rows={2}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Digite sua resposta para o usuário..."
                      className="flex-1 rounded-xl border-2 border-black p-3 text-xs font-bold text-neutral-900 focus:outline-none focus:ring-2 focus:ring-black resize-none"
                    />
                    <button
                      type="submit"
                      disabled={isSending || !replyText.trim()}
                      className="rounded-xl border-2 border-black bg-[#FFE600] px-5 py-3 text-xs font-black text-black shadow-[2px_2px_0px_#000000] disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Send size={16} />
                      <span>Responder</span>
                    </button>
                  </form>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center text-neutral-400 text-xs font-bold">Erro ao carregar detalhes</div>
              )}
            </div>
          ) : (
            <div className="hidden lg:flex rounded-2xl border-2 border-dashed border-black/30 bg-neutral-50/50 h-[700px] items-center justify-center p-8 text-center">
              <div>
                <MessageSquare size={48} className="mx-auto text-neutral-300 mb-3" />
                <h3 className="text-sm font-black text-neutral-700">Nenhum feedback selecionado</h3>
                <p className="text-xs text-neutral-400 mt-1">Selecione uma conversa na lista à esquerda para visualizar e responder.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
