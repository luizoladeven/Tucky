import React, { useState, useEffect } from 'react';
import {
  X,
  User,
  Mail,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Crown,
  Calendar,
  Clock,
  Folder,
  Link2,
  Video,
  Pin,
  Bookmark,
  Layers,
  Tag,
  Monitor,
  ScrollText,
  AlertTriangle,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import { AdminUserDetails } from '../types';
import { adminApi, AdminApiError } from '../adminApi';
import { AuthUser, UserRole, UserAccountStatus } from '../../types';
import { AdminLoadingState } from '../components/AdminLoadingState';
import { AdminErrorState } from '../components/AdminErrorState';
import { ConfirmModal } from '../components/ConfirmModal';

interface UserDetailsModalProps {
  userId: string;
  currentUser: AuthUser | null;
  onClose: () => void;
  onUserUpdated: () => void;
}

export const UserDetailsModal: React.FC<UserDetailsModalProps> = ({
  userId,
  currentUser,
  onClose,
  onUserUpdated,
}) => {
  const [data, setData] = useState<AdminUserDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Modals for confirmations
  const [confirmConfig, setConfirmConfig] = useState<{
    isOpen: boolean;
    type: 'plan' | 'status' | 'role';
    title: string;
    description: string;
    warningNote?: string;
    confirmLabel?: string;
    variant?: 'danger' | 'warning' | 'primary';
    requiresReason?: boolean;
    targetValue: any;
  }>({
    isOpen: false,
    type: 'plan',
    title: '',
    description: '',
    targetValue: null,
  });

  const isSuperAdmin = currentUser?.role === 'superadmin';
  const isSelf = currentUser?.id === userId;

  const loadUserDetails = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminApi.getUserDetails(userId);
      setData(res);
    } catch (err: any) {
      setError(err.message || 'Falha ao carregar detalhes do usuário.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUserDetails();
  }, [userId]);

  const handleOpenPlanConfirm = (newIsPro: boolean) => {
    setConfirmConfig({
      isOpen: true,
      type: 'plan',
      title: newIsPro ? 'Ativar Plano Tucky PRO' : 'Rebaixar para Plano Free',
      description: newIsPro
        ? `O usuário "${data?.user.name}" terá acesso a coleções ilimitadas e recursos avançados.`
        : `O usuário "${data?.user.name}" voltará às cotas do plano gratuito.`,
      confirmLabel: newIsPro ? 'Ativar Pro' : 'Rebaixar para Free',
      variant: newIsPro ? 'warning' : 'danger',
      targetValue: newIsPro,
      requiresReason: false,
    });
  };

  const handleOpenStatusConfirm = (newStatus: UserAccountStatus) => {
    const isDestructive = newStatus === 'suspended' || newStatus === 'banned';
    setConfirmConfig({
      isOpen: true,
      type: 'status',
      title:
        newStatus === 'active'
          ? 'Reativar conta do usuário'
          : newStatus === 'suspended'
          ? 'Suspender conta do usuário'
          : 'Banir permanentemente a conta',
      description:
        newStatus === 'active'
          ? `A conta de "${data?.user.name}" voltará ao estado regular de acesso.`
          : `A conta de "${data?.user.name}" será bloqueada imediatamente para login e sincronização.`,
      warningNote: isDestructive
        ? 'Atenção: todas as sessões ativas deste usuário serão revogadas imediatamente no banco de dados.'
        : undefined,
      confirmLabel:
        newStatus === 'active'
          ? 'Reativar Conta'
          : newStatus === 'suspended'
          ? 'Confirmar Suspensão'
          : 'Confirmar Banimento',
      variant: isDestructive ? 'danger' : 'primary',
      requiresReason: isDestructive,
      targetValue: newStatus,
    });
  };

  const handleOpenRoleConfirm = (newRole: UserRole) => {
    if (!isSuperAdmin) return;
    setConfirmConfig({
      isOpen: true,
      type: 'role',
      title: `Alterar função para "${newRole.toUpperCase()}"`,
      description: `Esta ação modificará o nível de privilégio de "${data?.user.name}" no sistema.`,
      warningNote:
        newRole === 'superadmin'
          ? 'Atenção extrema: Superadministradores têm permissão irrestrita para gerenciar administradores e auditorias.'
          : newRole === 'admin'
          ? 'O usuário terá acesso a consultas e ações administrativas.'
          : 'O usuário perderá qualquer acesso às ferramentas administrativas.',
      confirmLabel: 'Alterar Função',
      variant: newRole === 'user' ? 'warning' : 'danger',
      requiresReason: true,
      targetValue: newRole,
    });
  };

  const handleExecuteAction = async (reason?: string) => {
    setIsSubmitting(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      if (confirmConfig.type === 'plan') {
        const res = await adminApi.updateUserPlan(userId, confirmConfig.targetValue);
        setActionSuccess(res.message);
      } else if (confirmConfig.type === 'status') {
        const res = await adminApi.updateUserStatus(userId, confirmConfig.targetValue, reason);
        setActionSuccess(res.message);
      } else if (confirmConfig.type === 'role') {
        const res = await adminApi.updateUserRole(userId, confirmConfig.targetValue, reason);
        setActionSuccess(res.message);
      }

      setConfirmConfig((prev) => ({ ...prev, isOpen: false }));
      await loadUserDetails();
      onUserUpdated();
    } catch (err: any) {
      setActionError(err.message || 'Falha ao executar ação administrativa.');
      setConfirmConfig((prev) => ({ ...prev, isOpen: false }));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
        <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-3xl border-3 border-black bg-[#FAF6EE] shadow-[8px_8px_0px_#000000] overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between border-b-3 border-black bg-white px-6 py-4 shrink-0">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl border-2 border-black bg-[#FFE600] shadow-[2px_2px_0px_#000000]">
                <User size={20} className="text-black" />
              </div>
              <div>
                <h2 className="text-base font-black text-neutral-900">Detalhes do Usuário</h2>
                <span className="text-[11px] font-mono text-neutral-500">{userId}</span>
              </div>
            </div>

            <button
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-black bg-white hover:bg-neutral-100 cursor-pointer shadow-[1px_1px_0px_#000000] active:translate-x-0.5 active:translate-y-0.5"
            >
              <X size={18} />
            </button>
          </div>

          {/* Feedback Banners */}
          {actionSuccess && (
            <div className="mx-6 mt-4 flex items-center gap-2 rounded-2xl border-2 border-emerald-600 bg-emerald-50 p-3 text-xs font-bold text-emerald-900">
              <CheckCircle2 size={16} className="text-emerald-700 shrink-0" />
              <span>{actionSuccess}</span>
            </div>
          )}

          {actionError && (
            <div className="mx-6 mt-4 flex items-center gap-2 rounded-2xl border-2 border-rose-600 bg-rose-50 p-3 text-xs font-bold text-rose-900">
              <AlertTriangle size={16} className="text-rose-700 shrink-0" />
              <span>{actionError}</span>
            </div>
          )}

          {/* Body Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {isLoading ? (
              <AdminLoadingState message="Carregando estatísticas detalhadas e histórico do usuário..." />
            ) : error || !data ? (
              <AdminErrorState
                title="Erro ao carregar usuário"
                message={error || 'Não foi possível carregar os dados completos.'}
                onRetry={loadUserDetails}
              />
            ) : (
              <>
                {/* 1. Profile Identity & Real-Time Status Card */}
                <div className="rounded-3xl border-3 border-black bg-white p-5 shadow-[4px_4px_0px_#000000]">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b-2 border-neutral-100">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-black text-neutral-900">{data.user.name}</h3>
                        {data.plan.isPro && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-black bg-[#FFE600] px-2 py-0.5 text-[10px] font-black text-black">
                            <Crown size={11} className="fill-black" /> PRO
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-neutral-600 font-semibold mt-0.5">
                        <Mail size={13} />
                        <span>{data.user.email}</span>
                      </div>
                    </div>

                    {/* Current Badges */}
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Role Badge */}
                      <span
                        className={`rounded-xl border-2 border-black px-3 py-1 text-xs font-black uppercase tracking-wider ${
                          data.user.role === 'superadmin'
                            ? 'bg-purple-100 text-purple-900'
                            : data.user.role === 'admin'
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-neutral-100 text-neutral-800'
                        }`}
                      >
                        {data.user.role}
                      </span>

                      {/* Status Badge */}
                      <span
                        className={`rounded-xl border-2 border-black px-3 py-1 text-xs font-black uppercase tracking-wider ${
                          data.user.status === 'active'
                            ? 'bg-emerald-100 text-emerald-900'
                            : data.user.status === 'suspended'
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-rose-100 text-rose-900'
                        }`}
                      >
                        {data.user.status === 'active'
                          ? 'Ativo'
                          : data.user.status === 'suspended'
                          ? 'Suspenso'
                          : 'Banido'}
                      </span>
                    </div>
                  </div>

                  {/* Account Dates */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 text-xs font-medium text-neutral-600">
                    <div className="flex items-center gap-2">
                      <Calendar size={15} className="text-neutral-500" />
                      <span>
                        Cadastrado em:{' '}
                        <strong className="text-neutral-900">
                          {new Date(data.user.createdAt).toLocaleString('pt-BR')}
                        </strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock size={15} className="text-neutral-500" />
                      <span>
                        Último login:{' '}
                        <strong className="text-neutral-900">
                          {data.user.lastLoginAt
                            ? new Date(data.user.lastLoginAt).toLocaleString('pt-BR')
                            : 'Nunca logou'}
                        </strong>
                      </span>
                    </div>
                  </div>
                </div>

                {/* 2. Administrative Action Panel */}
                <div className="rounded-3xl border-3 border-black bg-white p-5 shadow-[4px_4px_0px_#000000]">
                  <h3 className="text-xs font-black uppercase tracking-wider text-neutral-600 mb-3">
                    Ações Administrativas Diretas
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {/* Action A: Plan Upgrade / Downgrade */}
                    <div className="rounded-2xl border-2 border-black bg-[#FAF6EE] p-3.5 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-black text-neutral-900">Plano de Acesso</span>
                          <Crown size={16} className="text-amber-600" />
                        </div>
                        <p className="text-[11px] text-neutral-500 font-medium mb-1">
                          Status: <strong className="text-neutral-900">{data.plan.isPro ? 'PRO' : 'FREE'}</strong>
                        </p>
                        <p className="text-[10px] font-bold text-neutral-700 bg-amber-100/80 px-2 py-0.5 rounded border border-black/20 inline-block">
                          Origem: {Boolean(data.plan.isManualPro) && data.plan.isPro ? 'Pro manual + Assinatura' : Boolean(data.plan.isManualPro) ? 'Pro manual' : data.plan.isPro ? 'Assinatura' : 'Gratuito'}
                        </p>
                      </div>

                      <div className="mt-3 flex flex-col gap-1.5">
                        <button
                          onClick={() => handleOpenPlanConfirm(!data.plan.isPro)}
                          className={`w-full rounded-xl border-2 border-black py-2 text-xs font-black shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] cursor-pointer transition-all ${
                            data.plan.isPro
                              ? 'bg-white hover:bg-neutral-100 text-neutral-900'
                              : 'bg-[#FFE600] hover:bg-[#FDD835] text-black'
                          }`}
                        >
                          {data.plan.isPro ? 'Mudar para Free' : 'Promover a Pro 👑'}
                        </button>
                        {Boolean(data.plan.isManualPro) && (
                          <button
                            onClick={() => handleOpenPlanConfirm(false)}
                            className="tucky-admin-danger-soft-btn w-full rounded-xl border-2 border-black bg-rose-100 hover:bg-rose-200 text-rose-900 py-1.5 text-[11px] font-black shadow-[1.5px_1.5px_0px_#000000] cursor-pointer"
                          >
                            Revogar Pro manual
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Action B: Account Status */}
                    <div className="rounded-2xl border-2 border-black bg-[#FAF6EE] p-3.5 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-black text-neutral-900">Status da Conta</span>
                          <ShieldAlert size={16} className="text-neutral-700" />
                        </div>
                        <p className="text-[11px] text-neutral-500 font-medium">
                          {isSelf
                            ? 'Você não pode alterar seu próprio status.'
                            : 'Revoga tokens ao suspender/banir.'}
                        </p>
                      </div>

                      <div className="mt-3 flex gap-1.5">
                        {data.user.status !== 'active' && (
                          <button
                            onClick={() => handleOpenStatusConfirm('active')}
                            disabled={isSelf}
                            className="flex-1 rounded-xl border-2 border-black bg-emerald-500 py-1.5 text-[11px] font-black text-white shadow-[1px_1px_0px_#000000] cursor-pointer hover:bg-emerald-600 disabled:opacity-40"
                          >
                            Ativar
                          </button>
                        )}
                        {data.user.status !== 'suspended' && (
                          <button
                            onClick={() => handleOpenStatusConfirm('suspended')}
                            disabled={isSelf}
                            className="flex-1 rounded-xl border-2 border-black bg-amber-400 py-1.5 text-[11px] font-black text-black shadow-[1px_1px_0px_#000000] cursor-pointer hover:bg-amber-500 disabled:opacity-40"
                          >
                            Suspender
                          </button>
                        )}
                        {data.user.status !== 'banned' && (
                          <button
                            onClick={() => handleOpenStatusConfirm('banned')}
                            disabled={isSelf}
                            className="flex-1 rounded-xl border-2 border-black bg-rose-600 py-1.5 text-[11px] font-black text-white shadow-[1px_1px_0px_#000000] cursor-pointer hover:bg-rose-700 disabled:opacity-40"
                          >
                            Banir
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Action C: Role Change (Superadmin only!) */}
                    <div className="rounded-2xl border-2 border-black bg-[#FAF6EE] p-3.5 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-black text-neutral-900">Função (Role)</span>
                          {isSuperAdmin ? (
                            <ShieldCheck size={16} className="text-purple-700" />
                          ) : (
                            <Lock size={15} className="text-neutral-400" />
                          )}
                        </div>
                        <p className="text-[11px] text-neutral-500 font-medium">
                          {isSuperAdmin
                            ? 'Privilégio exclusivo de Superadministrador.'
                            : 'Apenas Superadministradores podem alterar.'}
                        </p>
                      </div>

                      {isSuperAdmin ? (
                        <div className="mt-3 flex gap-1">
                          <button
                            onClick={() => handleOpenRoleConfirm('user')}
                            disabled={data.user.role === 'user'}
                            className={`tucky-admin-role-btn flex-1 rounded-xl border-2 border-black py-1.5 text-[10px] font-black shadow-[1px_1px_0px_#000000] cursor-pointer ${
                              data.user.role === 'user' ? 'bg-neutral-200 opacity-50' : 'bg-white hover:bg-neutral-100'
                            }`}
                          >
                            User
                          </button>
                          <button
                            onClick={() => handleOpenRoleConfirm('admin')}
                            disabled={data.user.role === 'admin'}
                            className={`tucky-admin-role-btn flex-1 rounded-xl border-2 border-black py-1.5 text-[10px] font-black shadow-[1px_1px_0px_#000000] cursor-pointer ${
                              data.user.role === 'admin' ? 'bg-neutral-200 opacity-50' : 'tucky-admin-btn-amber bg-amber-300 hover:bg-amber-400'
                            }`}
                          >
                            Admin
                          </button>
                          <button
                            onClick={() => handleOpenRoleConfirm('superadmin')}
                            disabled={data.user.role === 'superadmin'}
                            className={`tucky-admin-role-btn flex-1 rounded-xl border-2 border-black py-1.5 text-[10px] font-black shadow-[1px_1px_0px_#000000] cursor-pointer ${
                              data.user.role === 'superadmin' ? 'bg-neutral-200 opacity-50' : 'bg-purple-600 text-white hover:bg-purple-700'
                            }`}
                          >
                            Super
                          </button>
                        </div>
                      ) : (
                        <div className="mt-3 rounded-xl border border-neutral-300 bg-neutral-100 py-1.5 text-center text-[10px] font-bold text-neutral-500">
                          Requer Super Admin
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* 3. Real Usage Statistics */}
                <div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-neutral-600 mb-3">
                    Estatísticas de Armazenamento
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="rounded-2xl border-2 border-black bg-white p-3 shadow-[2px_2px_0px_#000000]">
                      <div className="flex items-center justify-between text-neutral-600 mb-1">
                        <span className="text-[11px] font-bold">Links Totais</span>
                        <Link2 size={14} />
                      </div>
                      <div className="text-xl font-black text-neutral-900">{data.stats.linksCount}</div>
                    </div>

                    <div className="rounded-2xl border-2 border-black bg-white p-3 shadow-[2px_2px_0px_#000000]">
                      <div className="flex items-center justify-between text-neutral-600 mb-1">
                        <span className="text-[11px] font-bold">Coleções</span>
                        <Folder size={14} />
                      </div>
                      <div className="text-xl font-black text-neutral-900">{data.stats.collectionsCount}</div>
                    </div>

                    <div className="rounded-2xl border-2 border-black bg-white p-3 shadow-[2px_2px_0px_#000000]">
                      <div className="flex items-center justify-between text-neutral-600 mb-1">
                        <span className="text-[11px] font-bold">Subcoleções</span>
                        <Layers size={14} />
                      </div>
                      <div className="text-xl font-black text-neutral-900">{data.stats.subcollectionsCount}</div>
                    </div>

                    <div className="rounded-2xl border-2 border-black bg-white p-3 shadow-[2px_2px_0px_#000000]">
                      <div className="flex items-center justify-between text-neutral-600 mb-1">
                        <span className="text-[11px] font-bold">Tags Criadas</span>
                        <Tag size={14} />
                      </div>
                      <div className="text-xl font-black text-neutral-900">{data.stats.tagsCount}</div>
                    </div>

                    <div className="rounded-2xl border-2 border-black bg-white p-3 shadow-[2px_2px_0px_#000000]">
                      <div className="flex items-center justify-between text-neutral-600 mb-1">
                        <span className="text-[11px] font-bold">Fixados (Pin)</span>
                        <Pin size={14} />
                      </div>
                      <div className="text-xl font-black text-neutral-900">{data.stats.pinnedLinksCount}</div>
                    </div>

                    <div className="rounded-2xl border-2 border-black bg-white p-3 shadow-[2px_2px_0px_#000000]">
                      <div className="flex items-center justify-between text-neutral-600 mb-1">
                        <span className="text-[11px] font-bold">Vídeos</span>
                        <Video size={14} />
                      </div>
                      <div className="text-xl font-black text-neutral-900">{data.stats.videoLinksCount}</div>
                    </div>

                    <div className="rounded-2xl border-2 border-black bg-white p-3 shadow-[2px_2px_0px_#000000]">
                      <div className="flex items-center justify-between text-neutral-600 mb-1">
                        <span className="text-[11px] font-bold">Para Salvar</span>
                        <Bookmark size={14} />
                      </div>
                      <div className="text-xl font-black text-neutral-900">{data.stats.savingLinksCount}</div>
                    </div>

                    <div className="rounded-2xl border-2 border-black bg-white p-3 shadow-[2px_2px_0px_#000000]">
                      <div className="flex items-center justify-between text-neutral-600 mb-1">
                        <span className="text-[11px] font-bold">Novos Links</span>
                        <Calendar size={14} />
                      </div>
                      <div className="text-xl font-black text-neutral-900">{data.stats.newLinksCount}</div>
                    </div>
                  </div>
                </div>

                {/* 4. Active Sessions and Collections Summary */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Sessions Summary (No credentials or hashes exposed!) */}
                  <div className="rounded-3xl border-3 border-black bg-white p-5 shadow-[4px_4px_0px_#000000]">
                    <div className="flex items-center gap-2 mb-3 pb-2 border-b-2 border-neutral-100">
                      <Monitor size={18} className="text-neutral-900 stroke-[2.2]" />
                      <h4 className="text-sm font-black text-neutral-900">Sessões Ativas</h4>
                    </div>

                    <div className="space-y-3 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-neutral-600 font-semibold">Total de sessões ativas:</span>
                        <span className="rounded-md border border-black bg-neutral-100 px-2 py-0.5 font-black text-black">
                          {data.sessions.activeSessionsCount}
                        </span>
                      </div>

                      {data.sessions.latestSession ? (
                        <div className="rounded-2xl border-2 border-black/10 bg-[#FAF6EE] p-3 space-y-1.5">
                          <div className="font-bold text-neutral-800 text-[11px]">Última sessão registrada:</div>
                          <div className="text-[10px] text-neutral-600 font-mono">
                            IP: {data.sessions.latestSession.ipAddress || 'Não registrado'}
                          </div>
                          <div className="text-[10px] text-neutral-600 truncate font-mono">
                            Agente: {data.sessions.latestSession.userAgent || 'Desconhecido'}
                          </div>
                          {data.sessions.latestSession.lastUsedAt && (
                            <div className="text-[10px] text-neutral-500 font-medium">
                              Atividade: {new Date(data.sessions.latestSession.lastUsedAt).toLocaleString('pt-BR')}
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="text-neutral-500 text-[11px] font-medium">Nenhuma sessão ativa no momento.</p>
                      )}
                    </div>
                  </div>

                  {/* Collections List */}
                  <div className="rounded-3xl border-3 border-black bg-white p-5 shadow-[4px_4px_0px_#000000]">
                    <div className="flex items-center gap-2 mb-3 pb-2 border-b-2 border-neutral-100">
                      <Folder size={18} className="text-neutral-900 stroke-[2.2]" />
                      <h4 className="text-sm font-black text-neutral-900">Coleções do Usuário</h4>
                    </div>

                    {data.collections.length === 0 ? (
                      <p className="text-xs text-neutral-500 font-medium py-3">O usuário ainda não criou coleções.</p>
                    ) : (
                      <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                        {data.collections.map((col) => (
                          <div
                            key={col.id}
                            className="flex items-center justify-between rounded-xl border border-neutral-200 bg-neutral-50 p-2 text-xs"
                          >
                            <div className="flex items-center gap-2 truncate pr-2">
                              <span className="text-base">{col.icon || '📁'}</span>
                              <span className="font-bold text-neutral-900 truncate">{col.name}</span>
                              {col.parentId && (
                                <span className="rounded-sm bg-neutral-200 px-1 text-[9px] font-bold text-neutral-600">
                                  sub
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] font-extrabold text-neutral-500 shrink-0">
                              {col.linkCount} links
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* 5. Recent Audit Logs Targeted to this User */}
                <div className="rounded-3xl border-3 border-black bg-white p-5 shadow-[4px_4px_0px_#000000]">
                  <div className="flex items-center gap-2 mb-3 pb-2 border-b-2 border-neutral-100">
                    <ScrollText size={18} className="text-neutral-900 stroke-[2.2]" />
                    <h4 className="text-sm font-black text-neutral-900">Últimas Ações de Auditoria Neste Usuário</h4>
                  </div>

                  {data.recentAuditLogs.length === 0 ? (
                    <p className="text-xs text-neutral-500 font-medium py-2">
                      Nenhuma ação administrativa registrada para este usuário até o momento.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {data.recentAuditLogs.map((log) => (
                        <div
                          key={log.id}
                          className="rounded-xl border border-neutral-200 bg-[#FAF6EE] p-2.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="rounded-md border border-black bg-white px-1.5 py-0.5 font-mono text-[10px] font-black text-black">
                                {log.action}
                              </span>
                              <span className="font-medium text-neutral-700 text-[11px]">
                                por {log.adminName || 'Admin'}
                              </span>
                            </div>
                            {log.details?.reason && (
                              <p className="text-[10px] text-neutral-600 mt-1 italic">
                                Motivo: "{log.details.reason}"
                              </p>
                            )}
                          </div>
                          <span className="text-[10px] text-neutral-500 font-semibold shrink-0">
                            {new Date(log.createdAt).toLocaleString('pt-BR')}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Confirmation Modal for critical changes */}
      <ConfirmModal
        isOpen={confirmConfig.isOpen}
        title={confirmConfig.title}
        description={confirmConfig.description}
        warningNote={confirmConfig.warningNote}
        confirmLabel={confirmConfig.confirmLabel}
        variant={confirmConfig.variant}
        requiresReason={confirmConfig.requiresReason}
        isLoading={isSubmitting}
        onConfirm={handleExecuteAction}
        onClose={() => setConfirmConfig((prev) => ({ ...prev, isOpen: false }))}
      />
    </>
  );
};
