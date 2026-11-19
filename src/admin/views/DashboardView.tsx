import React, { useState, useEffect } from 'react';
import {
  Users,
  UserCheck,
  Crown,
  Link2,
  Folder,
  Layers,
  TrendingUp,
  Globe,
  Clock,
  PieChart,
  Calendar,
  Sparkles,
} from 'lucide-react';
import { AdminOverview } from '../types';
import { adminApi, AdminApiError } from '../adminApi';
import { AdminLoadingState } from '../components/AdminLoadingState';
import { AdminErrorState } from '../components/AdminErrorState';
import { AdminEmptyState } from '../components/AdminEmptyState';

interface DashboardViewProps {
  onNavigateToUsers?: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigateToUsers }) => {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeChartMetric, setActiveChartMetric] = useState<'users' | 'links' | 'collections'>('users');

  const loadData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminApi.getOverview();
      setData(res);
    } catch (err: any) {
      setError(err.message || 'Erro ao carregar métricas gerais.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (isLoading) {
    return <AdminLoadingState message="Calculando agregações e métricas analíticas..." />;
  }

  if (error || !data) {
    return (
      <AdminErrorState
        title="Falha ao carregar métricas"
        message={error || 'Não foi possível carregar a visão geral do sistema.'}
        onRetry={loadData}
      />
    );
  }

  // Activity series for real data
  const chartSeries =
    activeChartMetric === 'users'
      ? data.activity.newUsersByDay
      : activeChartMetric === 'links'
      ? data.activity.linksCreatedByDay
      : data.activity.collectionsCreatedByDay;

  const maxCount = Math.max(...chartSeries.map((s) => s.count), 1);
  const totalChartSum = chartSeries.reduce((acc, curr) => acc + curr.count, 0);

  // Top domains total for percentage calculation
  const totalDomainLinks = data.domains.topDomains.reduce((acc, curr) => acc + curr.count, 0) || 1;

  const proPercent = Math.round(data.plans.proRatio * 100);

  return (
    <div className="space-y-6 pb-12">
      {/* SECTION 1: PRIMARY METRICS */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-black uppercase tracking-wider text-neutral-600">
            Métricas Principais da Base
          </h2>
          <span className="text-[11px] font-semibold text-neutral-500">Agregações exatas</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {/* Total Users */}
          <div
            onClick={onNavigateToUsers}
            className="rounded-2xl border-2 border-black bg-white p-3.5 shadow-[3px_3px_0px_#000000] hover:-translate-y-0.5 transition-all cursor-pointer"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-extrabold text-neutral-600">Usuários</span>
              <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-black bg-neutral-100">
                <Users size={14} className="text-neutral-900" />
              </div>
            </div>
            <div className="text-2xl font-black text-neutral-900">{data.users.total}</div>
            <div className="text-[10px] text-neutral-500 font-semibold mt-1">Registrados</div>
          </div>

          {/* Active Users */}
          <div className="rounded-2xl border-2 border-black bg-white p-3.5 shadow-[3px_3px_0px_#000000]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-extrabold text-emerald-700">Ativos</span>
              <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-800 bg-emerald-100">
                <UserCheck size={14} className="text-emerald-800" />
              </div>
            </div>
            <div className="text-2xl font-black text-emerald-800">{data.users.active}</div>
            <div className="text-[10px] text-emerald-600 font-semibold mt-1">Status regular</div>
          </div>

          {/* Pro Users */}
          <div className="tucky-admin-kpi-pro rounded-2xl border-2 border-black bg-[#FFE600] p-3.5 shadow-[3px_3px_0px_#000000]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-black text-black">Usuários Pro</span>
              <div className="tucky-admin-kpi-pro-icon flex h-7 w-7 items-center justify-center rounded-lg border border-black bg-white">
                <Crown size={14} className="text-black fill-black" />
              </div>
            </div>
            <div className="text-2xl font-black text-black">{data.plans.pro}</div>
            <div className="text-[10px] text-black/80 font-bold mt-1">{proPercent}% da base</div>
          </div>

          {/* Links Saved */}
          <div className="rounded-2xl border-2 border-black bg-white p-3.5 shadow-[3px_3px_0px_#000000]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-extrabold text-neutral-600">Links Salvos</span>
              <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-black bg-blue-100">
                <Link2 size={14} className="text-blue-800" />
              </div>
            </div>
            <div className="text-2xl font-black text-neutral-900">{data.content.totalLinks}</div>
            <div className="text-[10px] text-neutral-500 font-semibold mt-1">Total no banco</div>
          </div>

          {/* Collections */}
          <div className="rounded-2xl border-2 border-black bg-white p-3.5 shadow-[3px_3px_0px_#000000]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-extrabold text-neutral-600">Coleções</span>
              <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-black bg-amber-100">
                <Folder size={14} className="text-amber-800" />
              </div>
            </div>
            <div className="text-2xl font-black text-neutral-900">{data.content.totalCollections}</div>
            <div className="text-[10px] text-neutral-500 font-semibold mt-1">Pastas raiz</div>
          </div>

          {/* Subcollections */}
          <div className="rounded-2xl border-2 border-black bg-white p-3.5 shadow-[3px_3px_0px_#000000]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-extrabold text-neutral-600">Subcoleções</span>
              <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-black bg-purple-100">
                <Layers size={14} className="text-purple-800" />
              </div>
            </div>
            <div className="text-2xl font-black text-neutral-900">{data.content.totalSubcollections}</div>
            <div className="text-[10px] text-neutral-500 font-semibold mt-1">Níveis aninhados</div>
          </div>
        </div>
      </div>

      {/* SECTION 2: SECONDARY STATS & ACTIVITY BREAKDOWN */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Growth Windows Card */}
        <div className="rounded-3xl border-3 border-black bg-white p-5 shadow-[4px_4px_0px_#000000]">
          <div className="flex items-center gap-2 mb-4 pb-3 border-b-2 border-neutral-100">
            <TrendingUp size={18} className="text-neutral-900 stroke-[2.5]" />
            <h3 className="text-sm font-black text-neutral-900">Novos Cadastros Recentes</h3>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-2xl border-2 border-black/10 bg-[#FAF6EE]">
              <div>
                <div className="text-xs font-black text-neutral-900">Últimas 24 Horas</div>
                <div className="text-[10px] text-neutral-500 font-medium">Novas contas criadas hoje</div>
              </div>
              <span className="rounded-xl border-2 border-black bg-[#FFE600] px-3 py-1 text-sm font-black text-black shadow-[1px_1px_0px_#000000]">
                +{data.users.new24h}
              </span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-2xl border-2 border-black/10 bg-[#FAF6EE]">
              <div>
                <div className="text-xs font-black text-neutral-900">Últimos 7 Dias</div>
                <div className="text-[10px] text-neutral-500 font-medium">Cadastros nesta semana</div>
              </div>
              <span className="rounded-xl border-2 border-black bg-white px-3 py-1 text-sm font-black text-neutral-900 shadow-[1px_1px_0px_#000000]">
                +{data.users.new7d}
              </span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-2xl border-2 border-black/10 bg-[#FAF6EE]">
              <div>
                <div className="text-xs font-black text-neutral-900">Últimos 30 Dias</div>
                <div className="text-[10px] text-neutral-500 font-medium">Crescimento mensal</div>
              </div>
              <span className="rounded-xl border-2 border-black bg-white px-3 py-1 text-sm font-black text-neutral-900 shadow-[1px_1px_0px_#000000]">
                +{data.users.new30d}
              </span>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-neutral-100 flex items-center justify-between text-xs font-semibold text-neutral-600">
            <span>Contas Bloqueadas:</span>
            <div className="flex gap-2">
              <span className="text-amber-700 font-bold">{data.users.suspended} suspensas</span>
              <span>•</span>
              <span className="text-rose-700 font-bold">{data.users.banned} banidas</span>
            </div>
          </div>
        </div>

        {/* Plan Distribution Card */}
        <div className="rounded-3xl border-3 border-black bg-white p-5 shadow-[4px_4px_0px_#000000]">
          <div className="flex items-center gap-2 mb-4 pb-3 border-b-2 border-neutral-100">
            <PieChart size={18} className="text-neutral-900 stroke-[2.5]" />
            <h3 className="text-sm font-black text-neutral-900">Distribuição de Planos</h3>
          </div>

          <div className="space-y-4">
            {/* Visual ratio bar */}
            <div>
              <div className="flex justify-between text-xs font-extrabold mb-1.5">
                <span>Free: {data.plans.free} ({100 - proPercent}%)</span>
                <span>Pro: {data.plans.pro} ({proPercent}%)</span>
              </div>
              <div className="h-5 w-full rounded-xl border-2 border-black bg-neutral-100 overflow-hidden flex shadow-[1px_1px_0px_#000000]">
                <div
                  style={{ width: `${Math.max(2, 100 - proPercent)}%` }}
                  className="tucky-admin-bar-free bg-neutral-300 transition-all duration-500"
                />
                <div
                  style={{ width: `${Math.max(2, proPercent)}%` }}
                  className="bg-[#FFE600] border-l-2 border-black transition-all duration-500"
                />
              </div>
            </div>

            {/* Plan metrics cards */}
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <div className="p-3 rounded-2xl border-2 border-black bg-neutral-50 text-left">
                <div className="text-[10px] font-bold text-neutral-500 uppercase">Plano Free</div>
                <div className="text-xl font-black text-neutral-900 mt-0.5">{data.plans.free}</div>
                <div className="text-[10px] text-neutral-600 font-medium">Uso pessoal</div>
              </div>

              <div className="tucky-admin-pro-mini p-3 rounded-2xl border-2 border-black bg-[#FFE600]/30 text-left">
                <div className="text-[10px] font-black text-amber-900 uppercase flex items-center gap-1">
                  <Crown size={12} className="fill-amber-900" /> Pro
                </div>
                <div className="text-xl font-black text-neutral-900 mt-0.5">{data.plans.pro}</div>
                <div className="text-[10px] text-amber-900 font-medium">Recursos ilimitados</div>
              </div>
            </div>

            <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-2.5 text-[11px] text-neutral-600 font-medium text-center">
              Administradores no sistema: <strong className="text-black">{data.users.admins} admin(s)</strong> e{' '}
              <strong className="text-black">{data.users.superadmins} superadmin(s)</strong>.
            </div>
          </div>
        </div>

        {/* Content Summary Card */}
        <div className="rounded-3xl border-3 border-black bg-white p-5 shadow-[4px_4px_0px_#000000]">
          <div className="flex items-center gap-2 mb-4 pb-3 border-b-2 border-neutral-100">
            <Sparkles size={18} className="text-neutral-900 stroke-[2.5]" />
            <h3 className="text-sm font-black text-neutral-900">Métricas de Conteúdo</h3>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between py-2 border-b border-neutral-100">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-blue-500" />
                <span className="text-xs font-bold text-neutral-800">Total de Links Salvos</span>
              </div>
              <span className="text-xs font-black text-neutral-900">{data.content.totalLinks}</span>
            </div>

            <div className="flex items-center justify-between py-2 border-b border-neutral-100">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-amber-500" />
                <span className="text-xs font-bold text-neutral-800">Pastas de Coleções</span>
              </div>
              <span className="text-xs font-black text-neutral-900">{data.content.totalCollections}</span>
            </div>

            <div className="flex items-center justify-between py-2 border-b border-neutral-100">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-purple-500" />
                <span className="text-xs font-bold text-neutral-800">Subcoleções Aninhadas</span>
              </div>
              <span className="text-xs font-black text-neutral-900">{data.content.totalSubcollections}</span>
            </div>

            <div className="flex items-center justify-between py-2">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-emerald-500" />
                <span className="text-xs font-bold text-neutral-800">Tags Registradas</span>
              </div>
              <span className="text-xs font-black text-neutral-900">{data.content.totalTags}</span>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 3: 14-DAY ACTIVITY HISTOGRAM & TOP DOMAINS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Real Activity Histogram (Last 14 Days) */}
        <div className="lg:col-span-2 rounded-3xl border-3 border-black bg-white p-5 shadow-[4px_4px_0px_#000000]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 pb-3 border-b-2 border-neutral-100">
            <div>
              <h3 className="text-sm font-black text-neutral-900">Atividade Diária (Últimos 14 Dias)</h3>
              <p className="text-xs text-neutral-500 font-medium">Série histórica gerada pelo banco</p>
            </div>

            {/* Metric Switcher */}
            <div className="inline-flex rounded-xl border-2 border-black bg-neutral-100 p-1 shadow-[1px_1px_0px_#000000]">
              <button
                onClick={() => setActiveChartMetric('users')}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-black transition-all cursor-pointer ${
                  activeChartMetric === 'users'
                    ? 'tucky-admin-seg-active bg-black text-white shadow-xs'
                    : 'text-neutral-700 hover:text-black'
                }`}
              >
                Usuários
              </button>
              <button
                onClick={() => setActiveChartMetric('links')}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-black transition-all cursor-pointer ${
                  activeChartMetric === 'links'
                    ? 'tucky-admin-seg-active bg-black text-white shadow-xs'
                    : 'text-neutral-700 hover:text-black'
                }`}
              >
                Links
              </button>
              <button
                onClick={() => setActiveChartMetric('collections')}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-black transition-all cursor-pointer ${
                  activeChartMetric === 'collections'
                    ? 'tucky-admin-seg-active bg-black text-white shadow-xs'
                    : 'text-neutral-700 hover:text-black'
                }`}
              >
                Coleções
              </button>
            </div>
          </div>

          {/* Histogram Bars */}
          <div className="pt-2">
            <div className="h-44 flex items-end justify-between gap-1.5 sm:gap-2 px-1 pb-2 border-b-2 border-black">
              {chartSeries.map((item, idx) => {
                const heightPercent = maxCount > 0 ? (item.count / maxCount) * 100 : 0;
                const dayLabel = item.date.slice(5); // MM-DD
                const isPositive = item.count > 0;

                return (
                  <div key={idx} className="flex-1 flex flex-col items-center group relative h-full justify-end">
                    {/* Tooltip */}
                    <div className="tucky-admin-tooltip absolute -top-9 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10 whitespace-nowrap rounded-md bg-black px-2 py-1 text-[10px] font-bold text-white shadow-md">
                      {item.date}: <strong>{item.count}</strong>
                    </div>

                    <div
                      style={{ height: `${Math.max(heightPercent, 4)}%` }}
                      className={`w-full max-w-[28px] rounded-t-md border-t-2 border-x-2 border-black transition-all ${
                        isPositive
                          ? activeChartMetric === 'users'
                            ? 'bg-[#FFE600] group-hover:bg-[#FDD835]'
                            : activeChartMetric === 'links'
                            ? 'bg-blue-400 group-hover:bg-blue-500'
                            : 'bg-amber-400 group-hover:bg-amber-500'
                          : 'bg-neutral-200'
                      }`}
                    />
                    <span className="mt-2 text-[9px] font-bold text-neutral-500 truncate w-full text-center">
                      {dayLabel}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="mt-3 flex items-center justify-between text-xs font-semibold text-neutral-500">
              <span>Total registrado no período: <strong>{totalChartSum}</strong></span>
              <span className="text-[11px]">Pico: {maxCount} / dia</span>
            </div>
          </div>
        </div>

        {/* Real Top Domains Card */}
        <div className="rounded-3xl border-3 border-black bg-white p-5 shadow-[4px_4px_0px_#000000]">
          <div className="flex items-center gap-2 mb-4 pb-3 border-b-2 border-neutral-100">
            <Globe size={18} className="text-neutral-900 stroke-[2.5]" />
            <div>
              <h3 className="text-sm font-black text-neutral-900">Domínios Mais Salvos</h3>
              <p className="text-[10px] text-neutral-500 font-medium">Origem real dos links salvos</p>
            </div>
          </div>

          {data.domains.topDomains.length === 0 ? (
            <AdminEmptyState
              title="Sem domínios registrados"
              message="Nenhum link foi indexado ainda no banco."
            />
          ) : (
            <div className="space-y-3.5">
              {data.domains.topDomains.map((dom, index) => {
                const percent = Math.round((dom.count / totalDomainLinks) * 100);
                return (
                  <div key={dom.domain} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <div className="flex items-center gap-2 truncate pr-2">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-black bg-neutral-100 text-[10px] font-black">
                          {index + 1}
                        </span>
                        <span className="text-neutral-900 truncate">{dom.domain}</span>
                      </div>
                      <span className="text-neutral-700 font-extrabold shrink-0">
                        {dom.count} ({percent}%)
                      </span>
                    </div>

                    <div className="h-2.5 w-full rounded-full border border-black bg-neutral-100 overflow-hidden">
                      <div
                        style={{ width: `${Math.max(percent, 5)}%` }}
                        className="h-full rounded-full bg-[#FFE600] border-r border-black"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
