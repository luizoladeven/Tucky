import React, { useState, useEffect, useCallback } from 'react';
import {
  Megaphone,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Archive,
  Send,
  Eye,
  Users,
  FileText,
  Calendar,
  AlertCircle,
  X,
  ChevronRight,
  ChevronLeft,
  Loader2,
  BarChart2,
  Clock,
  Sparkles,
  Info,
  Tag,
  Shield,
  HelpCircle
} from 'lucide-react';
import { adminApi } from '../adminApi';
import { AdminAnnouncementItem, AnnouncementType, AnnouncementStatus, AnnouncementAudienceType } from '../types';

export const AnnouncementsView: React.FC = () => {
  const [announcements, setAnnouncements] = useState<AdminAnnouncementItem[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [audienceFilter, setAudienceFilter] = useState<string>('ALL');
  const [offset, setOffset] = useState(0);
  const limit = 10;

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState<AdminAnnouncementItem | null>(null);
  const [selectedDetailsAnnouncement, setSelectedDetailsAnnouncement] = useState<AdminAnnouncementItem | null>(null);
  const [recipientsModalAnnouncementId, setRecipientsModalAnnouncementId] = useState<string | null>(null);
  const [recipientsList, setRecipientsList] = useState<any[]>([]);
  const [recipientsTotal, setRecipientsTotal] = useState(0);
  const [isRecipientsLoading, setIsRecipientsLoading] = useState(false);

  // Publish / Archive Confirmation
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [archivingId, setArchivingId] = useState<string | null>(null);
  const [isActionLoading, setIsActionLoading] = useState(false);

  // Form state for Create/Edit
  const [formTitle, setFormTitle] = useState('');
  const [formMessage, setFormMessage] = useState('');
  const [formType, setFormType] = useState<AnnouncementType>('FEATURE');
  const [formAudienceType, setFormAudienceType] = useState<AnnouncementAudienceType>('ALL');
  const [formUserId, setFormUserId] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadAnnouncements = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await adminApi.listAnnouncements({
        q: searchQuery.trim() || undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        type: typeFilter !== 'ALL' ? typeFilter : undefined,
        audienceType: audienceFilter !== 'ALL' ? audienceFilter : undefined,
        limit,
        offset,
      });
      setAnnouncements(res.announcements || []);
      setTotal(res.total || 0);
    } catch (err: any) {
      console.error('Failed to load announcements:', err);
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, statusFilter, typeFilter, audienceFilter, offset]);

  useEffect(() => {
    loadAnnouncements();
  }, [loadAnnouncements]);

  const handleOpenCreate = () => {
    setEditingAnnouncement(null);
    setFormTitle('');
    setFormMessage('');
    setFormType('FEATURE');
    setFormAudienceType('ALL');
    setFormUserId('');
    setFormError(null);
    setIsCreateModalOpen(true);
  };

  const handleOpenEdit = (item: AdminAnnouncementItem) => {
    setEditingAnnouncement(item);
    setFormTitle(item.title);
    setFormMessage(item.message);
    setFormType(item.type);
    setFormAudienceType(item.audienceType);
    setFormUserId(item.audienceConfig?.userId || '');
    setFormError(null);
    setIsCreateModalOpen(true);
  };

  const handleSaveAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formMessage.trim()) {
      setFormError('Título e mensagem são obrigatórios.');
      return;
    }

    if (formAudienceType === 'USER' && !formUserId.trim()) {
      setFormError('Informe o ID ou e-mail do usuário específico.');
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    try {
      const payload: any = {
        title: formTitle.trim(),
        message: formMessage.trim(),
        type: formType,
        audienceType: formAudienceType,
        audienceConfig: formAudienceType === 'USER' ? { userId: formUserId.trim() } : undefined,
      };

      if (editingAnnouncement) {
        await adminApi.updateAnnouncement(editingAnnouncement.id, payload);
      } else {
        await adminApi.createAnnouncement(payload);
      }

      setIsCreateModalOpen(false);
      loadAnnouncements();
    } catch (err: any) {
      setFormError(err.message || 'Falha ao salvar comunicado.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePublish = async (id: string) => {
    setIsActionLoading(true);
    try {
      await adminApi.publishAnnouncement(id);
      setPublishingId(null);
      loadAnnouncements();
      if (selectedDetailsAnnouncement?.id === id) {
        const updated = await adminApi.getAnnouncement(id);
        setSelectedDetailsAnnouncement(updated.announcement);
      }
    } catch (err: any) {
      alert(err.message || 'Falha ao publicar comunicado.');
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleArchive = async (id: string) => {
    setIsActionLoading(true);
    try {
      await adminApi.archiveAnnouncement(id);
      setArchivingId(null);
      loadAnnouncements();
      if (selectedDetailsAnnouncement?.id === id) {
        const updated = await adminApi.getAnnouncement(id);
        setSelectedDetailsAnnouncement(updated.announcement);
      }
    } catch (err: any) {
      alert(err.message || 'Falha ao arquivar comunicado.');
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleOpenRecipients = async (id: string) => {
    setRecipientsModalAnnouncementId(id);
    setIsRecipientsLoading(true);
    try {
      const res = await adminApi.getAnnouncementRecipients(id, { limit: 50 });
      setRecipientsList(res.recipients || []);
      setRecipientsTotal(res.total || 0);
    } catch (err) {
      console.error('Failed to load recipients:', err);
      setRecipientsList([]);
    } finally {
      setIsRecipientsLoading(false);
    }
  };

  const getTypeBadge = (type: AnnouncementType) => {
    switch (type) {
      case 'FEATURE':
        return <span className="px-2.5 py-1 rounded-lg text-[10px] font-black bg-purple-100 text-purple-800 border border-purple-300">NOVA FEATURE</span>;
      case 'UPDATE':
        return <span className="px-2.5 py-1 rounded-lg text-[10px] font-black bg-blue-100 text-blue-800 border border-blue-300">ATUALIZAÇÃO</span>;
      case 'IMPORTANT':
        return <span className="px-2.5 py-1 rounded-lg text-[10px] font-black bg-rose-100 text-rose-800 border border-rose-300">IMPORTANTE</span>;
      case 'OFFER':
        return <span className="px-2.5 py-1 rounded-lg text-[10px] font-black bg-amber-100 text-amber-800 border border-amber-300">OFERTA PRO</span>;
      case 'MAINTENANCE':
        return <span className="px-2.5 py-1 rounded-lg text-[10px] font-black bg-orange-100 text-orange-800 border border-orange-300">MANUTENÇÃO</span>;
      case 'TIP':
        return <span className="px-2.5 py-1 rounded-lg text-[10px] font-black bg-teal-100 text-teal-800 border border-teal-300">DICA</span>;
      default:
        return <span className="px-2.5 py-1 rounded-lg text-[10px] font-black bg-neutral-100 text-neutral-800 border border-neutral-300">{type}</span>;
    }
  };

  const getStatusBadge = (status: AnnouncementStatus) => {
    switch (status) {
      case 'PUBLISHED':
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300"><CheckCircle2 size={12} /> PUBLICADO</span>;
      case 'DRAFT':
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-black bg-amber-100 text-amber-800 border border-amber-300"><Clock size={12} /> RASCUNHO</span>;
      case 'ARCHIVED':
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-black bg-neutral-200 text-neutral-700 border border-neutral-400"><Archive size={12} /> ARQUIVADO</span>;
      default:
        return null;
    }
  };

  const getAudienceLabel = (aud: AnnouncementAudienceType) => {
    switch (aud) {
      case 'ALL': return 'Todos os Usuários';
      case 'FREE': return 'Usuários Free';
      case 'PRO': return 'Assinantes Pro';
      case 'INACTIVE': return 'Inativos';
      case 'USER': return 'Usuário Específico';
      default: return aud;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Bar / Header Action */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-3xl border-3 border-black shadow-[4px_4px_0px_#000000]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-black bg-[#FFE600] shadow-[2px_2px_0px_#000000]">
              <Megaphone size={16} className="text-black stroke-[2.5]" />
            </div>
            <h2 className="text-lg font-black tracking-tight text-neutral-900">Central de Comunicados</h2>
          </div>
          <p className="text-xs font-semibold text-neutral-500">
            Crie, publique e acompanhe comunicados oficiais entregues diretamente no sistema de notificações dos usuários.
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center justify-center gap-2 rounded-2xl border-2.5 border-black bg-[#FFE600] px-5 py-3 text-xs font-black text-black shadow-[3px_3px_0px_#000000] hover:bg-[#FDD835] active:translate-x-0.5 active:translate-y-0.5 cursor-pointer"
        >
          <Plus size={16} strokeWidth={3} />
          Novo Comunicado
        </button>
      </div>

      {/* Filters & Search Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-3xl border-3 border-black shadow-[4px_4px_0px_#000000] flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" size={16} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setOffset(0);
            }}
            placeholder="Buscar por título ou mensagem..."
            className="w-full rounded-2xl border-2 border-black bg-[#FAF6EE] pl-10 pr-4 py-2.5 text-xs font-bold text-neutral-900 focus:outline-none focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setOffset(0);
            }}
            className="rounded-2xl border-2 border-black bg-[#FAF6EE] px-3 py-2 text-xs font-black text-neutral-800 focus:outline-none"
          >
            <option value="ALL">Status: Todos</option>
            <option value="DRAFT">Rascunho</option>
            <option value="PUBLISHED">Publicado</option>
            <option value="ARCHIVED">Arquivado</option>
          </select>

          {/* Type Filter */}
          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setOffset(0);
            }}
            className="rounded-2xl border-2 border-black bg-[#FAF6EE] px-3 py-2 text-xs font-black text-neutral-800 focus:outline-none"
          >
            <option value="ALL">Tipo: Todos</option>
            <option value="FEATURE">Nova Feature</option>
            <option value="UPDATE">Atualização</option>
            <option value="IMPORTANT">Importante</option>
            <option value="OFFER">Oferta Pro</option>
            <option value="MAINTENANCE">Manutenção</option>
            <option value="TIP">Dica</option>
          </select>

          {/* Audience Filter */}
          <select
            value={audienceFilter}
            onChange={(e) => {
              setAudienceFilter(e.target.value);
              setOffset(0);
            }}
            className="rounded-2xl border-2 border-black bg-[#FAF6EE] px-3 py-2 text-xs font-black text-neutral-800 focus:outline-none"
          >
            <option value="ALL">Público: Todos</option>
            <option value="ALL">Todos os Usuários</option>
            <option value="FREE">Free</option>
            <option value="PRO">Pro</option>
            <option value="INACTIVE">Inativos</option>
            <option value="USER">Específico</option>
          </select>
        </div>
      </div>

      {/* Announcements List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-16 bg-white rounded-3xl border-3 border-black shadow-[4px_4px_0px_#000000]">
          <Loader2 className="animate-spin text-black" size={32} />
        </div>
      ) : announcements.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border-3 border-black shadow-[4px_4px_0px_#000000] p-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-black bg-neutral-100 text-neutral-500 mx-auto mb-3 shadow-[2px_2px_0px_#000000]">
            <Megaphone size={22} />
          </div>
          <h3 className="text-sm font-black text-neutral-900">Ainda não existem comunicados</h3>
          <p className="text-xs text-neutral-500 mt-1 max-w-sm mx-auto font-medium">
            Crie seu primeiro comunicado oficial para engajar os usuários da plataforma.
          </p>
          <button
            onClick={handleOpenCreate}
            className="mt-4 inline-flex items-center gap-2 rounded-2xl border-2 border-black bg-[#FFE600] px-4 py-2.5 text-xs font-black text-black shadow-[2px_2px_0px_#000000]"
          >
            <Plus size={14} strokeWidth={3} />
            Criar Comunicado
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {announcements.map((item) => {
            const metrics = item.metrics || { delivered: 0, reached: 0, viewed: 0, notViewed: 0, viewRate: 0 };
            return (
              <div
                key={item.id}
                className="bg-white rounded-3xl border-3 border-black p-5 sm:p-6 shadow-[4px_4px_0px_#000000] flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 transition-all hover:translate-x-0.5"
              >
                <div className="space-y-3 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {getStatusBadge(item.status)}
                    {getTypeBadge(item.type)}
                    <span className="text-[11px] font-bold text-neutral-600 bg-neutral-100 px-2.5 py-1 rounded-lg border border-neutral-300">
                      Público: {getAudienceLabel(item.audienceType)}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-black text-neutral-900 leading-snug">{item.title}</h3>
                    <p className="text-xs text-neutral-600 font-medium mt-1 line-clamp-2 leading-relaxed">
                      {item.message}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-[11px] font-bold text-neutral-500 pt-1">
                    <span className="flex items-center gap-1.5">
                      <Calendar size={13} />
                      Criado em {new Date(item.createdAt).toLocaleDateString('pt-BR')}
                    </span>
                    {item.publishedAt && (
                      <span className="flex items-center gap-1.5 text-emerald-700">
                        <Send size={13} />
                        Publicado em {new Date(item.publishedAt).toLocaleString('pt-BR')}
                      </span>
                    )}
                  </div>
                </div>

                {/* Metrics Pill Grid */}
                <div className="w-full lg:w-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-3 bg-[#FAF6EE] p-4 rounded-2xl border-2 border-black">
                  <div className="text-center sm:text-left px-2">
                    <div className="text-[10px] font-extrabold uppercase text-neutral-500 tracking-wider">Alcance</div>
                    <div className="text-sm font-black text-neutral-900">{metrics.reached}</div>
                  </div>
                  <div className="hidden sm:block w-px bg-black/10"></div>
                  <div className="text-center sm:text-left px-2">
                    <div className="text-[10px] font-extrabold uppercase text-neutral-500 tracking-wider">Visualizados</div>
                    <div className="text-sm font-black text-emerald-700">{metrics.viewed}</div>
                  </div>
                  <div className="hidden sm:block w-px bg-black/10"></div>
                  <div className="text-center sm:text-left px-2">
                    <div className="text-[10px] font-extrabold uppercase text-neutral-500 tracking-wider">Taxa</div>
                    <div className="text-sm font-black text-purple-700">{metrics.viewRate}%</div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 sm:pt-0 sm:pl-3 border-t sm:border-t-0 sm:border-l border-black/10">
                    <button
                      onClick={() => setSelectedDetailsAnnouncement(item)}
                      title="Ver Detalhes e Métricas"
                      className="p-2.5 rounded-xl border-2 border-black bg-white hover:bg-neutral-100 shadow-[2px_2px_0px_#000000] cursor-pointer"
                    >
                      <BarChart2 size={16} className="text-neutral-900" />
                    </button>
                    <button
                      onClick={() => handleOpenRecipients(item.id)}
                      title="Ver Destinatários"
                      className="p-2.5 rounded-xl border-2 border-black bg-white hover:bg-neutral-100 shadow-[2px_2px_0px_#000000] cursor-pointer"
                    >
                      <Users size={16} className="text-neutral-900" />
                    </button>

                    {item.status === 'DRAFT' && (
                      <>
                        <button
                          onClick={() => handleOpenEdit(item)}
                          title="Editar Rascunho"
                          className="px-3 py-2 rounded-xl border-2 border-black bg-blue-100 text-blue-900 font-black text-xs shadow-[2px_2px_0px_#000000] hover:bg-blue-200 cursor-pointer"
                        >
                          Editar
                        </button>
                        <button
                          onClick={() => setPublishingId(item.id)}
                          title="Publicar Comunicado"
                          className="px-3 py-2 rounded-xl border-2 border-black bg-[#FFE600] text-black font-black text-xs shadow-[2px_2px_0px_#000000] hover:bg-[#FDD835] cursor-pointer"
                        >
                          Publicar
                        </button>
                      </>
                    )}

                    {item.status === 'PUBLISHED' && (
                      <button
                        onClick={() => setArchivingId(item.id)}
                        title="Arquivar Comunicado"
                        className="px-3 py-2 rounded-xl border-2 border-black bg-neutral-200 text-neutral-800 font-black text-xs shadow-[2px_2px_0px_#000000] hover:bg-neutral-300 cursor-pointer"
                      >
                        Arquivar
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {total > limit && (
        <div className="flex items-center justify-between bg-white p-4 rounded-3xl border-3 border-black shadow-[4px_4px_0px_#000000]">
          <button
            onClick={() => setOffset(Math.max(0, offset - limit))}
            disabled={offset === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl border-2 border-black bg-white text-xs font-black text-neutral-900 shadow-[2px_2px_0px_#000000] disabled:opacity-40"
          >
            <ChevronLeft size={16} /> Anterior
          </button>
          <span className="text-xs font-bold text-neutral-600">
            Exibindo {offset + 1} a {Math.min(total, offset + limit)} de {total}
          </span>
          <button
            onClick={() => setOffset(offset + limit)}
            disabled={offset + limit >= total}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl border-2 border-black bg-white text-xs font-black text-neutral-900 shadow-[2px_2px_0px_#000000] disabled:opacity-40"
          >
            Próxima <ChevronRight size={16} />
          </button>
        </div>
      )}

      {/* CREATE / EDIT MODAL */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-xl rounded-3xl border-3 border-black bg-[#FAF6EE] p-6 shadow-[8px_8px_0px_#000000] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b-2 border-black/10 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-black bg-[#FFE600] shadow-[2px_2px_0px_#000000]">
                  <Megaphone size={18} className="text-black stroke-[2.5]" />
                </div>
                <h3 className="text-base font-black text-neutral-900">
                  {editingAnnouncement ? 'Editar Comunicado' : 'Novo Comunicado'}
                </h3>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1.5 rounded-xl border-2 border-black bg-white hover:bg-neutral-100 shadow-[2px_2px_0px_#000000]"
              >
                <X size={16} />
              </button>
            </div>

            {formError && (
              <div className="mb-4 rounded-2xl border-2 border-black bg-rose-100 p-3 text-xs font-bold text-rose-800 shadow-[2px_2px_0px_#000000] flex items-center gap-2">
                <AlertCircle size={16} /> {formError}
              </div>
            )}

            <form onSubmit={handleSaveAnnouncement} className="space-y-4">
              <div>
                <label className="block text-xs font-black text-neutral-800 uppercase tracking-wider mb-1.5">
                  Título do Comunicado *
                </label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Ex: Nova Versão Disponível com IA Avançada"
                  className="w-full rounded-2xl border-2 border-black bg-white px-4 py-3 text-xs font-bold text-neutral-900 focus:outline-none shadow-[2px_2px_0px_#000000]"
                />
              </div>

              <div>
                <label className="block text-xs font-black text-neutral-800 uppercase tracking-wider mb-1.5">
                  Mensagem *
                </label>
                <textarea
                  rows={5}
                  value={formMessage}
                  onChange={(e) => setFormMessage(e.target.value)}
                  placeholder="Escreva a mensagem oficial que será entregue na notificação do usuário..."
                  className="w-full rounded-2xl border-2 border-black bg-white px-4 py-3 text-xs font-medium text-neutral-900 focus:outline-none shadow-[2px_2px_0px_#000000]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black text-neutral-800 uppercase tracking-wider mb-1.5">
                    Categoria / Tipo
                  </label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value as AnnouncementType)}
                    className="w-full rounded-2xl border-2 border-black bg-white px-4 py-3 text-xs font-black text-neutral-900 focus:outline-none shadow-[2px_2px_0px_#000000]"
                  >
                    <option value="FEATURE">Nova Feature</option>
                    <option value="UPDATE">Atualização</option>
                    <option value="IMPORTANT">Importante</option>
                    <option value="OFFER">Oferta Pro</option>
                    <option value="MAINTENANCE">Manutenção</option>
                    <option value="TIP">Dica</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-black text-neutral-800 uppercase tracking-wider mb-1.5">
                    Público Alvo
                  </label>
                  <select
                    value={formAudienceType}
                    onChange={(e) => setFormAudienceType(e.target.value as AnnouncementAudienceType)}
                    className="w-full rounded-2xl border-2 border-black bg-white px-4 py-3 text-xs font-black text-neutral-900 focus:outline-none shadow-[2px_2px_0px_#000000]"
                  >
                    <option value="ALL">Todos os Usuários</option>
                    <option value="FREE">Usuários Free</option>
                    <option value="PRO">Assinantes Pro</option>
                    <option value="INACTIVE">Inativos (7+ dias)</option>
                    <option value="USER">Usuário Específico</option>
                  </select>
                </div>
              </div>

              {formAudienceType === 'USER' && (
                <div>
                  <label className="block text-xs font-black text-neutral-800 uppercase tracking-wider mb-1.5">
                    ID ou E-mail do Usuário Específico *
                  </label>
                  <input
                    type="text"
                    value={formUserId}
                    onChange={(e) => setFormUserId(e.target.value)}
                    placeholder="Ex: usr_12345 ou user@email.com"
                    className="w-full rounded-2xl border-2 border-black bg-white px-4 py-3 text-xs font-bold text-neutral-900 focus:outline-none shadow-[2px_2px_0px_#000000]"
                  />
                </div>
              )}

              <div className="pt-3 flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="flex-1 rounded-2xl border-2 border-black bg-white py-3 text-xs font-bold text-neutral-700 shadow-[2px_2px_0px_#000000]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-black bg-[#FFE600] py-3 text-xs font-black text-black shadow-[3px_3px_0px_#000000] hover:bg-[#FDD835] disabled:opacity-50"
                >
                  {isSubmitting && <Loader2 size={16} className="animate-spin" />}
                  Salvar Rascunho
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DETAILS / METRICS MODAL */}
      {selectedDetailsAnnouncement && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-3xl border-3 border-black bg-white p-6 sm:p-8 shadow-[8px_8px_0px_#000000] max-h-[90vh] overflow-y-auto space-y-6">
            <div className="flex items-center justify-between pb-4 border-b-2 border-black/10">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-black bg-teal-100 shadow-[2px_2px_0px_#000000]">
                  <BarChart2 size={20} className="text-teal-900" />
                </div>
                <div>
                  <h3 className="text-base font-black text-neutral-900">Detalhes & Métricas do Comunicado</h3>
                  <p className="text-[11px] font-semibold text-neutral-500">ID: {selectedDetailsAnnouncement.id}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedDetailsAnnouncement(null)}
                className="p-1.5 rounded-xl border-2 border-black bg-white hover:bg-neutral-100 shadow-[2px_2px_0px_#000000]"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {getStatusBadge(selectedDetailsAnnouncement.status)}
                {getTypeBadge(selectedDetailsAnnouncement.type)}
                <span className="text-[11px] font-bold text-neutral-600 bg-neutral-100 px-2.5 py-1 rounded-lg border border-neutral-300">
                  Público: {getAudienceLabel(selectedDetailsAnnouncement.audienceType)}
                </span>
              </div>

              <div>
                <h4 className="text-lg font-black text-neutral-900">{selectedDetailsAnnouncement.title}</h4>
                <div className="mt-2 p-4 rounded-2xl border-2 border-black bg-[#FAF6EE] text-xs font-medium text-neutral-800 leading-relaxed whitespace-pre-wrap">
                  {selectedDetailsAnnouncement.message}
                </div>
              </div>

              {/* Metrics Grid */}
              <div>
                <h5 className="text-xs font-black uppercase text-neutral-500 tracking-wider mb-3">Métricas de Engajamento</h5>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-[#FAF6EE] p-4 rounded-2xl border-2 border-black shadow-[2px_2px_0px_#000000] text-center">
                    <div className="text-[10px] font-extrabold text-neutral-500 uppercase">Alcançados</div>
                    <div className="text-lg font-black text-neutral-900 mt-1">
                      {selectedDetailsAnnouncement.metrics?.reached || 0}
                    </div>
                  </div>
                  <div className="bg-[#FAF6EE] p-4 rounded-2xl border-2 border-black shadow-[2px_2px_0px_#000000] text-center">
                    <div className="text-[10px] font-extrabold text-neutral-500 uppercase">Visualizados</div>
                    <div className="text-lg font-black text-emerald-700 mt-1">
                      {selectedDetailsAnnouncement.metrics?.viewed || 0}
                    </div>
                  </div>
                  <div className="bg-[#FAF6EE] p-4 rounded-2xl border-2 border-black shadow-[2px_2px_0px_#000000] text-center">
                    <div className="text-[10px] font-extrabold text-neutral-500 uppercase">Não Visualizados</div>
                    <div className="text-lg font-black text-rose-700 mt-1">
                      {selectedDetailsAnnouncement.metrics?.notViewed || 0}
                    </div>
                  </div>
                  <div className="bg-[#FAF6EE] p-4 rounded-2xl border-2 border-black shadow-[2px_2px_0px_#000000] text-center">
                    <div className="text-[10px] font-extrabold text-neutral-500 uppercase">Taxa Visualização</div>
                    <div className="text-lg font-black text-purple-700 mt-1">
                      {selectedDetailsAnnouncement.metrics?.viewRate || 0}%
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t-2 border-black/10">
              <button
                onClick={() => {
                  const id = selectedDetailsAnnouncement.id;
                  setSelectedDetailsAnnouncement(null);
                  handleOpenRecipients(id);
                }}
                className="rounded-2xl border-2 border-black bg-white px-4 py-2.5 text-xs font-black text-neutral-900 shadow-[2px_2px_0px_#000000]"
              >
                Ver Destinatários
              </button>
              <button
                onClick={() => setSelectedDetailsAnnouncement(null)}
                className="rounded-2xl border-2 border-black bg-[#FFE600] px-5 py-2.5 text-xs font-black text-black shadow-[2px_2px_0px_#000000]"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RECIPIENTS MODAL */}
      {recipientsModalAnnouncementId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-3xl rounded-3xl border-3 border-black bg-white p-6 sm:p-8 shadow-[8px_8px_0px_#000000] max-h-[90vh] overflow-y-auto space-y-6">
            <div className="flex items-center justify-between pb-4 border-b-2 border-black/10">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-black bg-purple-100 shadow-[2px_2px_0px_#000000]">
                  <Users size={20} className="text-purple-900" />
                </div>
                <div>
                  <h3 className="text-base font-black text-neutral-900">Destinatários do Comunicado</h3>
                  <p className="text-[11px] font-semibold text-neutral-500">Total de {recipientsTotal} usuários alcançados</p>
                </div>
              </div>
              <button
                onClick={() => setRecipientsModalAnnouncementId(null)}
                className="p-1.5 rounded-xl border-2 border-black bg-white hover:bg-neutral-100 shadow-[2px_2px_0px_#000000]"
              >
                <X size={16} />
              </button>
            </div>

            {isRecipientsLoading ? (
              <div className="py-12 flex justify-center">
                <Loader2 className="animate-spin text-black" size={32} />
              </div>
            ) : recipientsList.length === 0 ? (
              <div className="py-12 text-center text-xs font-bold text-neutral-500">
                Nenhum destinatário encontrado para este comunicado.
              </div>
            ) : (
              <div className="border-2 border-black rounded-2xl overflow-hidden shadow-[2px_2px_0px_#000000]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#FAF6EE] border-b-2 border-black font-black text-neutral-900">
                      <th className="p-3">Usuário</th>
                      <th className="p-3">E-mail</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Visualizado em</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y-2 divide-black/10 font-medium">
                    {recipientsList.map((r) => (
                      <tr key={r.id} className="hover:bg-neutral-50">
                        <td className="p-3 font-bold text-neutral-900">{r.userName}</td>
                        <td className="p-3 text-neutral-600">{r.userEmail}</td>
                        <td className="p-3">
                          {r.status === 'viewed' ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
                              Visualizado
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black bg-neutral-100 text-neutral-600 border border-neutral-300">
                              Não visualizado
                            </span>
                          )}
                        </td>
                        <td className="p-3 text-neutral-500">
                          {r.viewedAt ? new Date(r.viewedAt).toLocaleString('pt-BR') : '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex justify-end pt-4 border-t-2 border-black/10">
              <button
                onClick={() => setRecipientsModalAnnouncementId(null)}
                className="rounded-2xl border-2 border-black bg-[#FFE600] px-5 py-2.5 text-xs font-black text-black shadow-[2px_2px_0px_#000000]"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PUBLISH CONFIRM MODAL */}
      {publishingId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border-3 border-black bg-white p-6 shadow-[8px_8px_0px_#000000] text-center space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-black bg-[#FFE600] shadow-[2px_2px_0px_#000000] mx-auto">
              <Send size={22} className="text-black" />
            </div>
            <h3 className="text-base font-black text-neutral-900">Publicar Comunicado?</h3>
            <p className="text-xs text-neutral-600 font-medium leading-relaxed">
              Este comunicado será enviado imediatamente para a caixa de notificações de todos os usuários elegíveis do público selecionado. Esta ação não pode ser desfeita.
            </p>
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setPublishingId(null)}
                disabled={isActionLoading}
                className="flex-1 rounded-2xl border-2 border-black bg-white py-3 text-xs font-bold text-neutral-700 shadow-[2px_2px_0px_#000000]"
              >
                Cancelar
              </button>
              <button
                onClick={() => handlePublish(publishingId)}
                disabled={isActionLoading}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-black bg-[#FFE600] py-3 text-xs font-black text-black shadow-[2px_2px_0px_#000000] hover:bg-[#FDD835]"
              >
                {isActionLoading && <Loader2 size={16} className="animate-spin" />}
                Confirmar Publicação
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ARCHIVE CONFIRM MODAL */}
      {archivingId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border-3 border-black bg-white p-6 shadow-[8px_8px_0px_#000000] text-center space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-black bg-neutral-200 shadow-[2px_2px_0px_#000000] mx-auto">
              <Archive size={22} className="text-neutral-800" />
            </div>
            <h3 className="text-base font-black text-neutral-900">Arquivar Comunicado?</h3>
            <p className="text-xs text-neutral-600 font-medium leading-relaxed">
              O comunicado será arquivado e deixará de ser enviado, mas todo o histórico e métricas de visualização serão preservados.
            </p>
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setArchivingId(null)}
                disabled={isActionLoading}
                className="flex-1 rounded-2xl border-2 border-black bg-white py-3 text-xs font-bold text-neutral-700 shadow-[2px_2px_0px_#000000]"
              >
                Cancelar
              </button>
              <button
                onClick={() => handleArchive(archivingId)}
                disabled={isActionLoading}
                className="tucky-admin-dark-btn flex-1 inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-black bg-neutral-900 py-3 text-xs font-black text-white shadow-[2px_2px_0px_#000000] hover:bg-neutral-800"
              >
                {isActionLoading && <Loader2 size={16} className="animate-spin" />}
                Arquivar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
