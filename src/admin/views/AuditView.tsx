import React, { useState, useEffect, useCallback } from 'react';
import {
  ScrollText,
  Filter,
  Calendar,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Shield,
  Clock,
  User,
  ExternalLink,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { AdminAuditLogItem, AdminAuditLogsResult } from '../types';
import { adminApi } from '../adminApi';
import { AdminLoadingState } from '../components/AdminLoadingState';
import { AdminErrorState } from '../components/AdminErrorState';
import { AdminEmptyState } from '../components/AdminEmptyState';

export const AuditView: React.FC = () => {
  const [result, setResult] = useState<AdminAuditLogsResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [actionFilter, setActionFilter] = useState('');
  const [targetTypeFilter, setTargetTypeFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 12;

  // Expandable details row
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const offset = (page - 1) * PAGE_SIZE;
      const data = await adminApi.getAuditLogs({
        action: actionFilter || undefined,
        targetType: targetTypeFilter || undefined,
        startDate: startDate ? new Date(startDate).toISOString() : undefined,
        endDate: endDate ? new Date(endDate + 'T23:59:59').toISOString() : undefined,
        limit: PAGE_SIZE,
        offset,
      });
      setResult(data);
    } catch (err: any) {
      setError(err.message || 'Falha ao buscar registros de auditoria.');
    } finally {
      setIsLoading(false);
    }
  }, [actionFilter, targetTypeFilter, startDate, endDate, page]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const handleResetFilters = () => {
    setActionFilter('');
    setTargetTypeFilter('');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  const getActionBadgeStyle = (action: string) => {
    if (action.includes('ROLE')) {
      return 'border-purple-500 bg-purple-50 text-purple-800';
    }
    if (action.includes('STATUS')) {
      return 'border-rose-500 bg-rose-50 text-rose-800';
    }
    if (action.includes('PLAN')) {
      return 'border-amber-500 bg-amber-50 text-amber-800';
    }
    return 'border-neutral-500 bg-neutral-100 text-neutral-800';
  };

  const totalPages = result ? Math.ceil(result.total / PAGE_SIZE) : 1;

  return (
    <div className="space-y-4 pb-12">
      {/* FILTERS */}
      <div className="rounded-3xl border-3 border-black bg-white p-4 sm:p-5 shadow-[4px_4px_0px_#000000] space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ScrollText size={18} className="text-neutral-900 stroke-[2.3]" />
            <h2 className="text-xs font-black uppercase tracking-wider text-neutral-800">
              Filtros de Trilha e Compliance
            </h2>
          </div>

          {(actionFilter || targetTypeFilter || startDate || endDate) && (
            <button
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 rounded-xl border-2 border-black bg-neutral-100 px-2.5 py-1 text-xs font-bold text-neutral-700 hover:bg-neutral-200 cursor-pointer"
            >
              <RotateCcw size={12} />
              Limpar
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {/* Action Filter */}
          <div>
            <label className="block text-[10px] font-black uppercase text-neutral-500 mb-1">Ação:</label>
            <select
              value={actionFilter}
              onChange={(e) => {
                setActionFilter(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border-2 border-black bg-white p-2 text-xs font-bold text-neutral-900 focus:outline-none"
            >
              <option value="">Todas as Ações</option>
              <option value="UPDATE_USER_PLAN">UPDATE_USER_PLAN</option>
              <option value="UPDATE_USER_STATUS">UPDATE_USER_STATUS</option>
              <option value="UPDATE_USER_ROLE">UPDATE_USER_ROLE</option>
              <option value="CLI_PROMOTE_SUPERADMIN">CLI_PROMOTE_SUPERADMIN</option>
            </select>
          </div>

          {/* Target Type Filter */}
          <div>
            <label className="block text-[10px] font-black uppercase text-neutral-500 mb-1">Alvo:</label>
            <select
              value={targetTypeFilter}
              onChange={(e) => {
                setTargetTypeFilter(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border-2 border-black bg-white p-2 text-xs font-bold text-neutral-900 focus:outline-none"
            >
              <option value="">Todos os Tipos</option>
              <option value="user">Usuário (user)</option>
              <option value="system">Sistema (system)</option>
            </select>
          </div>

          {/* Start Date */}
          <div>
            <label className="block text-[10px] font-black uppercase text-neutral-500 mb-1">Data Início:</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border-2 border-black bg-white p-1.5 text-xs font-bold text-neutral-900 focus:outline-none"
            />
          </div>

          {/* End Date */}
          <div>
            <label className="block text-[10px] font-black uppercase text-neutral-500 mb-1">Data Fim:</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border-2 border-black bg-white p-1.5 text-xs font-bold text-neutral-900 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* AUDIT LOG TABLE OR STATES */}
      {isLoading ? (
        <AdminLoadingState message="Buscando trilha de auditoria e conformidade..." />
      ) : error ? (
        <AdminErrorState
          title="Falha ao listar logs"
          message={error}
          onRetry={loadLogs}
        />
      ) : !result || result.logs.length === 0 ? (
        <AdminEmptyState
          title="Nenhum registro de auditoria"
          message="Nenhuma ação corresponde aos filtros especificados."
          actionLabel="Redefinir Filtros"
          onAction={handleResetFilters}
        />
      ) : (
        <div className="rounded-3xl border-3 border-black bg-white shadow-[4px_4px_0px_#000000] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b-2 border-black bg-[#FAF6EE] text-[11px] font-black uppercase tracking-wider text-neutral-600">
                  <th className="py-3 px-4">Data & Horário</th>
                  <th className="py-3 px-4">Administrador</th>
                  <th className="py-3 px-4">Ação Executada</th>
                  <th className="py-3 px-4">Alvo</th>
                  <th className="py-3 px-4">IP & Agente</th>
                  <th className="py-3 px-4 text-right">Detalhes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-xs">
                {result.logs.map((log) => {
                  const isExpanded = expandedLogId === log.id;
                  return (
                    <React.Fragment key={log.id}>
                      <tr
                        onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                        className="hover:bg-neutral-50 transition-colors cursor-pointer"
                      >
                        {/* Date */}
                        <td className="py-3 px-4 font-mono text-[11px] text-neutral-700 whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleString('pt-BR')}
                        </td>

                        {/* Admin */}
                        <td className="py-3 px-4">
                          <div className="font-bold text-neutral-900">{log.adminName || 'CLI / Sistema'}</div>
                          <div className="text-[10px] text-neutral-500 font-mono truncate">
                            {log.adminEmail || 'Interno'}
                          </div>
                        </td>

                        {/* Action */}
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-black font-mono tracking-wide ${getActionBadgeStyle(
                              log.action
                            )}`}
                          >
                            {log.action}
                          </span>
                        </td>

                        {/* Target */}
                        <td className="py-3 px-4 font-mono text-[11px] text-neutral-800">
                          {log.targetType}:{log.targetId ? log.targetId.slice(0, 14) + '...' : 'global'}
                        </td>

                        {/* IP */}
                        <td className="py-3 px-4 text-[10px] font-mono text-neutral-500">
                          <div>{log.ipAddress || '127.0.0.1'}</div>
                          <div className="truncate max-w-[120px] text-neutral-400">
                            {log.userAgent || 'API/CLI'}
                          </div>
                        </td>

                        {/* Expand Trigger */}
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            className="p-1 rounded-lg border border-neutral-300 hover:bg-neutral-100 text-neutral-600"
                          >
                            {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                          </button>
                        </td>
                      </tr>

                      {/* Expandable JSON details row */}
                      {isExpanded && (
                        <tr className="bg-[#FAF6EE] border-b-2 border-neutral-200">
                          <td colSpan={6} className="p-4">
                            <div className="rounded-2xl border-2 border-black/20 bg-white p-4 text-xs">
                              <div className="font-black text-neutral-900 mb-2 flex items-center gap-2">
                                <ScrollText size={14} />
                                Carga de Dados (Payload Registrado na Transação):
                              </div>
                              <pre className="overflow-x-auto rounded-xl bg-neutral-900 p-3 text-[11px] font-mono text-neutral-100">
                                {JSON.stringify(log.details, null, 2)}
                              </pre>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* PAGINATION */}
          <div className="flex flex-col sm:flex-row items-center justify-between border-t-2 border-black bg-[#FAF6EE] px-4 py-3 gap-3">
            <div className="text-xs font-bold text-neutral-600">
              Mostrando <strong className="text-neutral-900">{result.logs.length}</strong> de{' '}
              <strong className="text-neutral-900">{result.total}</strong> eventos auditados (Página{' '}
              <strong>{page}</strong> de <strong>{totalPages || 1}</strong>)
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="inline-flex items-center gap-1 rounded-xl border-2 border-black bg-white px-3 py-1.5 text-xs font-black shadow-[1px_1px_0px_#000000] hover:bg-neutral-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronLeft size={14} />
                Anterior
              </button>

              <button
                type="button"
                onClick={() => setPage((p) => (result.hasMore ? p + 1 : p))}
                disabled={!result.hasMore}
                className="inline-flex items-center gap-1 rounded-xl border-2 border-black bg-white px-3 py-1.5 text-xs font-black shadow-[1px_1px_0px_#000000] hover:bg-neutral-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                Próxima
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
