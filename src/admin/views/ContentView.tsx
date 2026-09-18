import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Search,
  Filter,
  Globe,
  Trash2,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Plus,
  Ban,
  User,
  Calendar,
  Lock,
  Unlock,
  RefreshCw,
  HelpCircle,
  FileText,
} from 'lucide-react';
import { adminApi } from '../adminApi';
import { AdminContentLinkItem, DomainBlacklistItem } from '../types';
import { ConfirmModal } from '../components/ConfirmModal';
import { AdminLoadingState } from '../components/AdminLoadingState';
import { AdminErrorState } from '../components/AdminErrorState';
import { AdminEmptyState } from '../components/AdminEmptyState';

export const ContentView: React.FC = () => {
  const [subTab, setSubTab] = useState<'links' | 'blacklist'>('links');

  // Links state
  const [links, setLinks] = useState<AdminContentLinkItem[]>([]);
  const [linksLoading, setLinksLoading] = useState(true);
  const [linksError, setLinksError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterFlagged, setFilterFlagged] = useState<boolean | undefined>(undefined);
  const [filterDeleted, setFilterDeleted] = useState<boolean | undefined>(undefined);
  const [filterDomain, setFilterDomain] = useState('');
  const [totalLinks, setTotalLinks] = useState(0);

  // Blacklist state
  const [blacklist, setBlacklist] = useState<DomainBlacklistItem[]>([]);
  const [blacklistLoading, setBlacklistLoading] = useState(false);
  const [blacklistError, setBlacklistError] = useState<string | null>(null);
  const [newDomain, setNewDomain] = useState('');
  const [newDomainReason, setNewDomainReason] = useState('');
  const [addingDomain, setAddingDomain] = useState(false);

  // Modals / Actions state
  const [flagModalLink, setFlagModalLink] = useState<AdminContentLinkItem | null>(null);
  const [flagReasonInput, setFlagReasonInput] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const [deleteModalLink, setDeleteModalLink] = useState<AdminContentLinkItem | null>(null);
  const [deleteReasonInput, setDeleteReasonInput] = useState('');

  const [restoreModalLink, setRestoreModalLink] = useState<AdminContentLinkItem | null>(null);

  const [removeBlacklistModal, setRemoveBlacklistModal] = useState<DomainBlacklistItem | null>(null);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  const loadLinks = async () => {
    try {
      setLinksLoading(true);
      setLinksError(null);
      const res = await adminApi.getContentLinks({
        q: searchQuery || undefined,
        isFlagged: filterFlagged,
        isDeleted: filterDeleted,
        domain: filterDomain || undefined,
        limit: 50,
      });
      setLinks(res.links);
      setTotalLinks(res.total);
    } catch (err: any) {
      console.error(err);
      setLinksError(err.message || 'Falha ao carregar links de conteúdo.');
    } finally {
      setLinksLoading(false);
    }
  };

  const loadBlacklist = async () => {
    try {
      setBlacklistLoading(true);
      setBlacklistError(null);
      const res = await adminApi.getDomainBlacklist();
      setBlacklist(res.blacklist);
    } catch (err: any) {
      console.error(err);
      setBlacklistError(err.message || 'Falha ao carregar blacklist de domínios.');
    } finally {
      setBlacklistLoading(false);
    }
  };

  useEffect(() => {
    if (subTab === 'links') {
      loadLinks();
    } else {
      loadBlacklist();
    }
  }, [subTab, filterFlagged, filterDeleted, filterDomain]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (subTab === 'links') {
      loadLinks();
    }
  };

  const handleToggleFlagConfirm = async () => {
    if (!flagModalLink) return;
    try {
      setActionLoading(true);
      const willFlag = !flagModalLink.isFlagged;
      await adminApi.flagLink(flagModalLink.id, willFlag, flagReasonInput);
      showNotification('success', willFlag ? 'Link sinalizado com sucesso.' : 'Sinalização removida.');
      setFlagModalLink(null);
      setFlagReasonInput('');
      loadLinks();
    } catch (err: any) {
      showNotification('error', err.message || 'Erro ao alterar sinalização.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSoftDeleteConfirm = async () => {
    if (!deleteModalLink) return;
    try {
      setActionLoading(true);
      await adminApi.softDeleteLink(deleteModalLink.id, deleteReasonInput);
      showNotification('success', 'Link excluído logicamente (soft delete).');
      setDeleteModalLink(null);
      setDeleteReasonInput('');
      loadLinks();
    } catch (err: any) {
      showNotification('error', err.message || 'Erro ao excluir link.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRestoreConfirm = async () => {
    if (!restoreModalLink) return;
    try {
      setActionLoading(true);
      await adminApi.restoreLink(restoreModalLink.id);
      showNotification('success', 'Link restaurado com sucesso.');
      setRestoreModalLink(null);
      loadLinks();
    } catch (err: any) {
      showNotification('error', err.message || 'Erro ao restaurar link.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddBlacklist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDomain.trim()) return;
    try {
      setAddingDomain(true);
      await adminApi.addDomainBlacklist(newDomain, newDomainReason);
      showNotification('success', `Domínio "${newDomain.trim()}" adicionado à blacklist.`);
      setNewDomain('');
      setNewDomainReason('');
      loadBlacklist();
    } catch (err: any) {
      showNotification('error', err.message || 'Erro ao adicionar domínio.');
    } finally {
      setAddingDomain(false);
    }
  };

  const handleRemoveBlacklistConfirm = async () => {
    if (!removeBlacklistModal) return;
    try {
      setActionLoading(true);
      await adminApi.removeDomainBlacklist(removeBlacklistModal.id);
      showNotification('success', `Domínio "${removeBlacklistModal.domain}" removido da blacklist.`);
      setRemoveBlacklistModal(null);
      loadBlacklist();
    } catch (err: any) {
      showNotification('error', err.message || 'Erro ao remover domínio.');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {notification && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-2xl border-2 border-black p-4 shadow-[4px_4px_0px_#000000] animate-bounce ${
            notification.type === 'success' ? 'bg-[#D1FADF]' : 'bg-[#FEE4E2]'
          }`}
        >
          {notification.type === 'success' ? <CheckCircle2 className="text-black" size={20} /> : <AlertTriangle className="text-black" size={20} />}
          <span className="text-sm font-bold text-neutral-900">{notification.message}</span>
        </div>
      )}

      {/* Header & SubTab Switcher */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-neutral-900">Moderação de Conteúdo & Blacklist</h1>
          <p className="text-sm font-medium text-neutral-600">
            Gerencie links cadastrados, aplique sinalizações de segurança e controle domínios bloqueados.
          </p>
        </div>

        <div className="flex rounded-2xl border-2 border-black bg-white p-1 shadow-[3px_3px_0px_#000000]">
          <button
            onClick={() => setSubTab('links')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-black transition-all ${
              subTab === 'links' ? 'bg-[#FFE600] text-black shadow-[2px_2px_0px_#000000]' : 'text-neutral-600 hover:text-black'
            }`}
          >
            <ShieldAlert size={16} />
            Links de Conteúdo ({totalLinks})
          </button>
          <button
            onClick={() => setSubTab('blacklist')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-black transition-all ${
              subTab === 'blacklist' ? 'bg-[#FFE600] text-black shadow-[2px_2px_0px_#000000]' : 'text-neutral-600 hover:text-black'
            }`}
          >
            <Ban size={16} />
            Blacklist de Domínios ({blacklist.length})
          </button>
        </div>
      </div>

      {subTab === 'links' ? (
        <div className="space-y-6">
          {/* Filters & Search Toolbar */}
          <div className="rounded-2xl border-2 border-black bg-white p-5 shadow-[4px_4px_0px_#000000]">
            <form onSubmit={handleSearchSubmit} className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" size={18} />
                <input
                  type="text"
                  placeholder="Pesquisar por título, URL, domínio ou proprietário..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-xl border-2 border-black bg-[#FAF6EE] pl-10 pr-4 py-2.5 text-sm font-bold text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#FFE600]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {/* Flagged Filter */}
                <select
                  value={filterFlagged === undefined ? 'all' : String(filterFlagged)}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFilterFlagged(val === 'all' ? undefined : val === 'true');
                  }}
                  className="rounded-xl border-2 border-black bg-[#FAF6EE] px-3 py-2.5 text-xs font-bold text-neutral-900 focus:outline-none"
                >
                  <option value="all">Status: Todos</option>
                  <option value="true">⚠️ Apenas Sinalizados</option>
                  <option value="false">✅ Não Sinalizados</option>
                </select>

                {/* Deleted Filter */}
                <select
                  value={filterDeleted === undefined ? 'active' : String(filterDeleted)}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFilterDeleted(val === 'active' ? undefined : val === 'true');
                  }}
                  className="rounded-xl border-2 border-black bg-[#FAF6EE] px-3 py-2.5 text-xs font-bold text-neutral-900 focus:outline-none"
                >
                  <option value="active">Visibilidade: Ativos</option>
                  <option value="true">🗑️ Apenas Excluídos (Soft Deleted)</option>
                  <option value="all-deleted">Todos (Ativos e Excluídos)</option>
                </select>

                <button
                  type="submit"
                  className="flex items-center gap-2 rounded-xl border-2 border-black bg-[#FFE600] px-4 py-2.5 text-xs font-black text-black shadow-[2px_2px_0px_#000000] hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all"
                >
                  <RefreshCw size={14} />
                  Filtrar
                </button>
              </div>
            </form>
          </div>

          {/* Links List */}
          {linksLoading ? (
            <AdminLoadingState message="Carregando links..." />
          ) : linksError ? (
            <AdminErrorState message={linksError} onRetry={loadLinks} />
          ) : links.length === 0 ? (
            <AdminEmptyState
              icon={FileText}
              title="Nenhum link encontrado"
              description="Não há links correspondentes aos filtros selecionados na plataforma."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {links.map((link) => {
                const isDeleted = Boolean(link.deletedAt);
                return (
                  <div
                    key={link.id}
                    className={`rounded-2xl border-2 border-black p-5 transition-all shadow-[4px_4px_0px_#000000] ${
                      isDeleted ? 'bg-neutral-100 opacity-75' : link.isFlagged ? 'bg-[#FFFBEB]' : 'bg-white'
                    }`}
                  >
                    <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                      <div className="space-y-2 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-lg border-2 border-black bg-[#FAF6EE] px-2 py-0.5 text-[10px] font-black text-neutral-800">
                            {link.domain}
                          </span>
                          {link.isFlagged && (
                            <span className="flex items-center gap-1 rounded-lg border-2 border-black bg-[#FEE4E2] px-2 py-0.5 text-[10px] font-black text-red-700">
                              <AlertTriangle size={12} />
                              Sinalizado
                            </span>
                          )}
                          {isDeleted && (
                            <span className="flex items-center gap-1 rounded-lg border-2 border-black bg-neutral-300 px-2 py-0.5 text-[10px] font-black text-neutral-800">
                              <Trash2 size={12} />
                              Excluído (Soft Delete)
                            </span>
                          )}
                          {link.isPinned && (
                            <span className="rounded-lg border-2 border-black bg-[#FFE600] px-2 py-0.5 text-[10px] font-black text-black">
                              Fixado
                            </span>
                          )}
                        </div>

                        <div>
                          <a
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-base font-black text-neutral-900 hover:text-blue-600 flex items-center gap-1.5 group"
                          >
                            {link.title || link.url}
                            <ExternalLink size={14} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                          </a>
                          <p className="text-xs font-medium text-neutral-500 truncate max-w-2xl mt-0.5">{link.url}</p>
                        </div>

                        {link.isFlagged && link.flagReason && (
                          <div className="rounded-xl border-2 border-black bg-[#FEF3C2] p-3 text-xs font-bold text-amber-900 flex items-start gap-2">
                            <AlertTriangle size={16} className="shrink-0 mt-0.5 text-amber-700" />
                            <div>
                              <span className="font-black">Motivo da Sinalização:</span> {link.flagReason}
                            </div>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-4 pt-2 text-xs font-semibold text-neutral-600 border-t border-black/10">
                          <div className="flex items-center gap-1.5">
                            <User size={14} className="text-neutral-400" />
                            <span>Proprietário: <strong className="text-neutral-900">{link.owner.name}</strong> ({link.owner.email})</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Calendar size={14} className="text-neutral-400" />
                            <span>Criado em: {new Date(link.createdAt).toLocaleDateString('pt-BR')}</span>
                          </div>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex items-center gap-2 self-start md:self-center">
                        <button
                          onClick={() => {
                            setFlagModalLink(link);
                            setFlagReasonInput(link.flagReason || '');
                          }}
                          className={`flex items-center gap-1.5 rounded-xl border-2 border-black px-3 py-2 text-xs font-black shadow-[2px_2px_0px_#000000] hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all ${
                            link.isFlagged ? 'bg-[#D1FADF] text-black' : 'bg-[#FEF08A] text-black'
                          }`}
                          title={link.isFlagged ? 'Remover Sinalização' : 'Sinalizar Link'}
                        >
                          <ShieldAlert size={14} />
                          {link.isFlagged ? 'Desmarcar' : 'Sinalizar'}
                        </button>

                        {isDeleted ? (
                          <button
                            onClick={() => setRestoreModalLink(link)}
                            className="flex items-center gap-1.5 rounded-xl border-2 border-black bg-[#D1FADF] px-3 py-2 text-xs font-black text-black shadow-[2px_2px_0px_#000000] hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all"
                            title="Restaurar link excluído"
                          >
                            <RotateCcw size={14} />
                            Restaurar
                          </button>
                        ) : (
                          <button
                            onClick={() => {
                              setDeleteModalLink(link);
                              setDeleteReasonInput('');
                            }}
                            className="flex items-center gap-1.5 rounded-xl border-2 border-black bg-[#FEE4E2] px-3 py-2 text-xs font-black text-red-700 shadow-[2px_2px_0px_#000000] hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all"
                            title="Exclusão lógica (soft delete)"
                          >
                            <Trash2 size={14} />
                            Excluir
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Add Domain to Blacklist Card */}
          <div className="rounded-2xl border-2 border-black bg-white p-6 shadow-[4px_4px_0px_#000000]">
            <h2 className="text-lg font-black text-neutral-900 mb-2">Adicionar Domínio à Blacklist</h2>
            <p className="text-xs font-medium text-neutral-600 mb-4">
              Domínios bloqueados impedem cadastros e indexações de links originados de fontes indesejadas (spam, phishing, etc.).
            </p>

            <form onSubmit={handleAddBlacklist} className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label className="block text-xs font-black text-neutral-700 mb-1">Domínio (ex: spam-site.com)</label>
                <input
                  type="text"
                  placeholder="exemplo.com"
                  value={newDomain}
                  onChange={(e) => setNewDomain(e.target.value)}
                  className="w-full rounded-xl border-2 border-black bg-[#FAF6EE] px-4 py-2.5 text-sm font-bold text-neutral-900 focus:outline-none focus:ring-2 focus:ring-[#FFE600]"
                  required
                />
              </div>

              <div className="md:col-span-1">
                <label className="block text-xs font-black text-neutral-700 mb-1">Motivo do Bloqueio</label>
                <input
                  type="text"
                  placeholder="Ex: Disseminação de malware"
                  value={newDomainReason}
                  onChange={(e) => setNewDomainReason(e.target.value)}
                  className="w-full rounded-xl border-2 border-black bg-[#FAF6EE] px-4 py-2.5 text-sm font-bold text-neutral-900 focus:outline-none focus:ring-2 focus:ring-[#FFE600]"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={addingDomain}
                  className="w-full flex items-center justify-center gap-2 rounded-xl border-2 border-black bg-[#FFE600] px-4 py-2.5 text-xs font-black text-black shadow-[2px_2px_0px_#000000] hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all disabled:opacity-50"
                >
                  <Plus size={16} />
                  {addingDomain ? 'Bloqueando...' : 'Bloquear Domínio'}
                </button>
              </div>
            </form>
          </div>

          {/* Blacklist Table / List */}
          {blacklistLoading ? (
            <AdminLoadingState message="Carregando blacklist..." />
          ) : blacklistError ? (
            <AdminErrorState message={blacklistError} onRetry={loadBlacklist} />
          ) : blacklist.length === 0 ? (
            <AdminEmptyState
              icon={Ban}
              title="Nenhum domínio na blacklist"
              description="Nenhum domínio foi bloqueado administrativamente até o momento."
            />
          ) : (
            <div className="rounded-2xl border-2 border-black bg-white shadow-[4px_4px_0px_#000000] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b-2 border-black bg-[#FAF6EE]">
                      <th className="p-4 text-xs font-black text-neutral-900">Domínio Bloqueado</th>
                      <th className="p-4 text-xs font-black text-neutral-900">Motivo</th>
                      <th className="p-4 text-xs font-black text-neutral-900">Adicionado Por</th>
                      <th className="p-4 text-xs font-black text-neutral-900">Data</th>
                      <th className="p-4 text-xs font-black text-neutral-900 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y-2 divide-neutral-200">
                    {blacklist.map((item) => (
                      <tr key={item.id} className="hover:bg-neutral-50 transition-colors">
                        <td className="p-4 text-sm font-black text-neutral-900 flex items-center gap-2">
                          <Globe size={16} className="text-red-600" />
                          {item.domain}
                        </td>
                        <td className="p-4 text-xs font-bold text-neutral-700">{item.reason || '—'}</td>
                        <td className="p-4 text-xs font-semibold text-neutral-600">
                          {item.createdByName} <span className="text-[10px] text-neutral-400">({item.createdByEmail})</span>
                        </td>
                        <td className="p-4 text-xs font-semibold text-neutral-600">
                          {new Date(item.createdAt).toLocaleDateString('pt-BR')}
                        </td>
                        <td className="p-4 text-right">
                          <button
                            onClick={() => setRemoveBlacklistModal(item)}
                            className="inline-flex items-center gap-1 rounded-xl border-2 border-black bg-[#FEE4E2] px-3 py-1.5 text-xs font-black text-red-700 shadow-[2px_2px_0px_#000000] hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all"
                          >
                            Remover
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Flag / Unflag Modal */}
      {flagModalLink && (
        <ConfirmModal
          isOpen={true}
          title={flagModalLink.isFlagged ? 'Remover Sinalização do Link' : 'Sinalizar Link por Conteúdo Inadequado'}
          message={`Tem certeza que deseja ${flagModalLink.isFlagged ? 'remover a sinalização de' : 'sinalizar'} o link "${flagModalLink.title || flagModalLink.url}"?`}
          confirmText={flagModalLink.isFlagged ? 'Remover Sinalização' : 'Confirmar Sinalização'}
          isDestructive={!flagModalLink.isFlagged}
          isLoading={actionLoading}
          onClose={() => setFlagModalLink(null)}
          onConfirm={handleToggleFlagConfirm}
        >
          {!flagModalLink.isFlagged && (
            <div className="mt-4">
              <label className="block text-xs font-black text-neutral-700 mb-1">Motivo da Sinalização (Obrigatório / Recomendado)</label>
              <input
                type="text"
                placeholder="Ex: Violação de diretrizes ou phishing"
                value={flagReasonInput}
                onChange={(e) => setFlagReasonInput(e.target.value)}
                className="w-full rounded-xl border-2 border-black bg-[#FAF6EE] px-4 py-2.5 text-sm font-bold text-neutral-900 focus:outline-none"
              />
            </div>
          )}
        </ConfirmModal>
      )}

      {/* Soft Delete Modal */}
      {deleteModalLink && (
        <ConfirmModal
          isOpen={true}
          title="Exclusão Lógica (Soft Delete) de Link"
          message={`O link "${deleteModalLink.title || deleteModalLink.url}" será ocultado do usuário e da plataforma, mas preservado no banco para fins de auditoria.`}
          confirmText="Excluir Link"
          isDestructive={true}
          isLoading={actionLoading}
          onClose={() => setDeleteModalLink(null)}
          onConfirm={handleSoftDeleteConfirm}
        >
          <div className="mt-4">
            <label className="block text-xs font-black text-neutral-700 mb-1">Motivo da Exclusão</label>
            <input
              type="text"
              placeholder="Ex: Solicitação do proprietário ou conteúdo ilegal"
              value={deleteReasonInput}
              onChange={(e) => setDeleteReasonInput(e.target.value)}
              className="w-full rounded-xl border-2 border-black bg-[#FAF6EE] px-4 py-2.5 text-sm font-bold text-neutral-900 focus:outline-none"
            />
          </div>
        </ConfirmModal>
      )}

      {/* Restore Modal */}
      {restoreModalLink && (
        <ConfirmModal
          isOpen={true}
          title="Restaurar Link"
          message={`O link "${restoreModalLink.title || restoreModalLink.url}" voltará a ficar ativo e visível na biblioteca do usuário.`}
          confirmText="Restaurar Link"
          isLoading={actionLoading}
          onClose={() => setRestoreModalLink(null)}
          onConfirm={handleRestoreConfirm}
        />
      )}

      {/* Remove Blacklist Modal */}
      {removeBlacklistModal && (
        <ConfirmModal
          isOpen={true}
          title="Remover Domínio da Blacklist"
          message={`O domínio "${removeBlacklistModal.domain}" será desbloqueado e novos links poderão ser criados.`}
          confirmText="Desbloquear Domínio"
          isDestructive={true}
          isLoading={actionLoading}
          onClose={() => setRemoveBlacklistModal(null)}
          onConfirm={handleRemoveBlacklistConfirm}
        />
      )}
    </div>
  );
};
