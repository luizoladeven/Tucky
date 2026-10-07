import React, { useState, useEffect, useCallback } from 'react';
import {
  CreditCard,
  Search,
  Filter,
  RefreshCw,
  TrendingUp,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  Copy,
  Check,
  Calendar,
  User,
  ExternalLink,
  DollarSign,
  ShieldCheck,
} from 'lucide-react';
import { adminApi } from '../adminApi';
import { AdminBillingResult, AdminSubscriptionItem } from '../types';
import { AdminLoadingState } from '../components/AdminLoadingState';
import { AdminErrorState } from '../components/AdminErrorState';
import { AdminEmptyState } from '../components/AdminEmptyState';

export const BillingView: React.FC = () => {
  const [data, setData] = useState<AdminBillingResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedPlan, setSelectedPlan] = useState<string>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadBillingData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminApi.getBilling({
        q: searchQuery.trim() || undefined,
        status: selectedStatus !== 'all' ? selectedStatus : undefined,
        plan: selectedPlan !== 'all' ? selectedPlan : undefined,
        limit: 50,
      });
      setData(res);
    } catch (err: any) {
      console.error('Failed to load billing metrics:', err);
      setError(err.message || 'Erro ao carregar faturamento e assinaturas.');
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, selectedStatus, selectedPlan]);

  useEffect(() => {
    loadBillingData();
  }, [loadBillingData]);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => {
      setCopiedId(null);
    }, 2000);
  };

  const formatDate = (isoString?: string | null) => {
    if (!isoString) return '—';
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  const formatCurrency = (val: number, currency = 'BRL') => {
    if (currency === 'USD') {
      return `US$ ${val.toFixed(2)}`;
    }
    return `R$ ${val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const getStatusBadge = (status: string) => {
    const s = (status || '').toLowerCase();
    switch (s) {
      case 'active':
        return (
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-600 bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
            <CheckCircle2 size={12} className="stroke-[2.5]" />
            Ativo
          </span>
        );
      case 'trialing':
        return (
          <span className="inline-flex items-center gap-1 rounded-full border border-blue-600 bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-800">
            <Clock size={12} className="stroke-[2.5]" />
            Em Trial
          </span>
        );
      case 'past_due':
        return (
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-600 bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
            <AlertTriangle size={12} className="stroke-[2.5]" />
            Atrasado
          </span>
        );
      case 'canceled':
        return (
          <span className="inline-flex items-center gap-1 rounded-full border border-red-500 bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-800">
            <XCircle size={12} className="stroke-[2.5]" />
            Cancelado
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-full border border-neutral-400 bg-neutral-100 px-2.5 py-0.5 text-xs font-bold text-neutral-700">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-neutral-900 flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-black bg-[#FFE600] shadow-[2px_2px_0px_#000000]">
              <CreditCard className="text-black stroke-[2.5]" size={18} />
            </div>
            Assinaturas & Faturamento
          </h1>
          <p className="mt-1 text-sm font-semibold text-neutral-600">
            Monitoramento financeiro em tempo real sincronizado diretamente com PostgreSQL e Stripe.
          </p>
        </div>

        <button
          onClick={loadBillingData}
          disabled={isLoading}
          className="inline-flex items-center gap-2 rounded-2xl border-2 border-black bg-white px-4 py-2.5 text-xs font-black text-neutral-900 shadow-[2px_2px_0px_#000000] transition-all hover:bg-neutral-50 active:translate-x-0.5 active:translate-y-0.5 disabled:opacity-50"
        >
          <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
          Atualizar Dados
        </button>
      </div>

      {/* Metrics Cards Grid */}
      {data?.metrics && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* Card 1: Estimated MRR */}
          <div className="rounded-2xl border-3 border-black bg-white p-5 shadow-[3px_3px_0px_#000000]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-neutral-500">MRR Estimado</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-black bg-[#FFE600]">
                <TrendingUp size={16} className="text-black stroke-[2.5]" />
              </div>
            </div>
            <div className="mt-3 text-2xl font-black text-neutral-900">
              {formatCurrency(data.metrics.estimatedMrrBrl, 'BRL')}
            </div>
            <div className="mt-1 flex items-center justify-between text-[11px] font-semibold text-neutral-500">
              <span>{formatCurrency(data.metrics.estimatedMrrUsd, 'USD')} em USD</span>
              <span className="rounded bg-neutral-100 px-1.5 py-0.5 font-bold text-neutral-700">Mensal + Rateio Anual</span>
            </div>
          </div>

          {/* Card 2: Active Subscriptions */}
          <div className="rounded-2xl border-3 border-black bg-white p-5 shadow-[3px_3px_0px_#000000]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-neutral-500">Assinaturas Ativas</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-black bg-emerald-300">
                <CheckCircle2 size={16} className="text-emerald-950 stroke-[2.5]" />
              </div>
            </div>
            <div className="mt-3 text-2xl font-black text-neutral-900">
              {data.metrics.activeSubscriptions}
            </div>
            <div className="mt-1 text-[11px] font-semibold text-neutral-600 flex items-center gap-1.5">
              <span className="font-bold text-neutral-900">{data.metrics.monthlySubscriptions}</span> mensais ·{' '}
              <span className="font-bold text-neutral-900">{data.metrics.annualSubscriptions}</span> anuais
            </div>
          </div>

          {/* Card 3: Trialing */}
          <div className="rounded-2xl border-3 border-black bg-white p-5 shadow-[3px_3px_0px_#000000]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-neutral-500">Período de Teste</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-black bg-blue-300">
                <Clock size={16} className="text-blue-950 stroke-[2.5]" />
              </div>
            </div>
            <div className="mt-3 text-2xl font-black text-neutral-900">
              {data.metrics.trialingSubscriptions}
            </div>
            <div className="mt-1 text-[11px] font-semibold text-neutral-500">
              Usuários em teste gratuito ativo
            </div>
          </div>

          {/* Card 4: Past Due / Canceled */}
          <div className="rounded-2xl border-3 border-black bg-white p-5 shadow-[3px_3px_0px_#000000]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-neutral-500">Inadimplentes / Cancelados</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-black bg-amber-300">
                <AlertTriangle size={16} className="text-amber-950 stroke-[2.5]" />
              </div>
            </div>
            <div className="mt-3 text-2xl font-black text-neutral-900">
              {data.metrics.pastDueSubscriptions} <span className="text-sm text-neutral-500 font-bold">/ {data.metrics.canceledSubscriptions}</span>
            </div>
            <div className="mt-1 text-[11px] font-semibold text-neutral-500">
              {data.metrics.pastDueSubscriptions} atrasadas · {data.metrics.canceledSubscriptions} canceladas
            </div>
          </div>
        </div>
      )}

      {/* Filters and Search Bar */}
      <div className="rounded-2xl border-3 border-black bg-white p-4 shadow-[3px_3px_0px_#000000]">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" size={16} />
            <input
              type="text"
              placeholder="Buscar por e-mail, nome, ID do usuário ou ID Assinatura..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border-2 border-black bg-[#FAF6EE] pl-9 pr-4 py-2 text-xs font-bold text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#FFE600]"
            />
          </div>

          {/* Select Filters */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Status Filter */}
            <div className="flex items-center gap-1.5">
              <Filter size={14} className="text-neutral-500" />
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="rounded-xl border-2 border-black bg-white px-3 py-2 text-xs font-bold text-neutral-800 shadow-[1px_1px_0px_#000000] focus:outline-none"
              >
                <option value="all">Todos os Status</option>
                <option value="active">Ativas</option>
                <option value="trialing">Em Trial</option>
                <option value="past_due">Atrasadas (Past Due)</option>
                <option value="canceled">Canceladas</option>
              </select>
            </div>

            {/* Plan Filter */}
            <select
              value={selectedPlan}
              onChange={(e) => setSelectedPlan(e.target.value)}
              className="rounded-xl border-2 border-black bg-white px-3 py-2 text-xs font-bold text-neutral-800 shadow-[1px_1px_0px_#000000] focus:outline-none"
            >
              <option value="all">Todos os Planos</option>
              <option value="monthly">Mensal</option>
              <option value="annual">Anual</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      {isLoading ? (
        <AdminLoadingState message="Buscando registros na tabela de assinaturas..." />
      ) : error ? (
        <AdminErrorState
          title="Erro ao carregar assinaturas"
          message={error}
          onRetry={loadBillingData}
        />
      ) : !data || data.subscriptions.length === 0 ? (
        <AdminEmptyState
          title="Nenhuma assinatura encontrada"
          message={
            searchQuery || selectedStatus !== 'all' || selectedPlan !== 'all'
              ? 'Nenhum registro corresponde aos filtros selecionados. Tente ajustar os parâmetros de busca.'
              : 'Nenhuma assinatura registrada no banco de dados ainda. Quando os usuários completarem o checkout, as assinaturas aparecerão aqui em tempo real.'
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border-3 border-black bg-white shadow-[3px_3px_0px_#000000]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b-2 border-black bg-[#FAF6EE] text-[11px] font-black uppercase text-neutral-600">
                <tr>
                  <th className="px-4 py-3">Usuário</th>
                  <th className="px-4 py-3">Plano</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Período / Renovação</th>
                  <th className="px-4 py-3">Provedor / ID Assinatura</th>
                  <th className="px-4 py-3">Criada em</th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-black/10">
                {data.subscriptions.map((sub) => {
                  const isCopied = copiedId === sub.id;
                  const activeSubId = sub.stripeSubscriptionId || sub.polarSubscriptionId || '';
                  const activeCustId = sub.stripeCustomerId || sub.polarCustomerId || '';
                  const providerName = (sub.provider || (sub.stripeSubscriptionId ? 'stripe' : 'polar')).toUpperCase();

                  return (
                    <tr key={sub.id} className="transition-colors hover:bg-neutral-50/80">
                      {/* User Info */}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-black bg-[#FFE600] font-black text-neutral-900 shadow-[1px_1px_0px_#000000]">
                            {sub.userName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-extrabold text-neutral-900">{sub.userName}</div>
                            <div className="text-[11px] font-medium text-neutral-500">{sub.userEmail}</div>
                            <div className="text-[10px] font-mono text-neutral-400">ID: {sub.userId.substring(0, 12)}...</div>
                          </div>
                        </div>
                      </td>

                      {/* Plan */}
                      <td className="px-4 py-3.5">
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={`inline-flex items-center rounded-md border border-black px-2 py-0.5 text-[10px] font-black uppercase ${
                              sub.plan === 'annual' ? 'bg-[#FFE600] text-black' : 'bg-neutral-100 text-neutral-800'
                            }`}
                          >
                            {sub.plan === 'annual' ? '👑 Anual' : '⚡ Mensal'}
                          </span>
                          <span className="text-[11px] font-bold text-neutral-700">
                            {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: sub.currency || 'BRL' }).format(sub.amount / 100)}
                            {sub.recurring_interval === 'year' ? '/ano' : '/mês'}
                          </span>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3.5">
                        {getStatusBadge(sub.status)}
                        {sub.cancelAtPeriodEnd && (
                          <div className="mt-1 text-[10px] font-bold text-amber-700">
                            Cancela no fim do período
                          </div>
                        )}
                      </td>

                      {/* Current Period End */}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1.5 text-neutral-800 font-semibold">
                          <Calendar size={13} className="text-neutral-400" />
                          {formatDate(sub.currentPeriodEnd)}
                        </div>
                      </td>

                      {/* Provider & Subscription IDs */}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="inline-block px-1.5 py-0.5 rounded text-[9px] font-black border border-black bg-white">
                            {providerName}
                          </span>
                          <span className="font-mono text-[11px] text-neutral-600 bg-neutral-100 px-2 py-1 rounded border border-neutral-300">
                            {activeSubId ? `${activeSubId.substring(0, 16)}...` : '—'}
                          </span>
                          {activeSubId && (
                            <button
                              onClick={() => copyToClipboard(activeSubId, sub.id)}
                              title="Copiar Subscription ID"
                              className="rounded border border-black p-1 text-neutral-700 hover:bg-neutral-200 transition-colors"
                            >
                              {isCopied ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                            </button>
                          )}
                        </div>
                        {activeCustId && (
                          <div className="mt-0.5 text-[10px] font-mono text-neutral-400">
                            Cust: {activeCustId.substring(0, 14)}...
                          </div>
                        )}
                      </td>

                      {/* Created At */}
                      <td className="px-4 py-3.5 text-neutral-600 font-medium">
                        {formatDate(sub.createdAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Table Footer */}
          <div className="flex items-center justify-between border-t-2 border-black bg-[#FAF6EE] px-4 py-3 text-xs font-bold text-neutral-600">
            <span>
              Total de registros: <span className="font-black text-neutral-900">{data.total}</span>
            </span>
            <span className="text-[11px] text-neutral-500">
              Exibindo até {data.limit} assinaturas
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
