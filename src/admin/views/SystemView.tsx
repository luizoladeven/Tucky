import React, { useState, useEffect } from 'react';
import {
  Activity,
  Database,
  Server,
  Cpu,
  Layers,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Clock,
  HardDrive,
  Users,
  Link2,
  Folder,
  Tag,
  Monitor,
  ScrollText,
} from 'lucide-react';
import { AdminSystemHealth } from '../types';
import { adminApi } from '../adminApi';
import { AdminLoadingState } from '../components/AdminLoadingState';
import { AdminErrorState } from '../components/AdminErrorState';

export const SystemView: React.FC = () => {
  const [health, setHealth] = useState<AdminSystemHealth | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(false);

  const loadHealth = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminApi.getSystemHealth();
      setHealth(res);
    } catch (err: any) {
      setError(err.message || 'Falha ao verificar diagnóstico do sistema.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadHealth();
  }, []);

  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(loadHealth, 10000); // 10s auto-refresh
    return () => clearInterval(interval);
  }, [autoRefresh]);

  const formatUptime = (seconds: number) => {
    const days = Math.floor(seconds / (3600 * 24));
    const hours = Math.floor((seconds % (3600 * 24)) / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (days > 0) return `${days}d ${hours}h ${mins}m`;
    if (hours > 0) return `${hours}h ${mins}m ${secs}s`;
    return `${mins}m ${secs}s`;
  };

  if (isLoading && !health) {
    return <AdminLoadingState message="Medindo latência de ping ao PostgreSQL e recursos..." />;
  }

  if (error && !health) {
    return (
      <AdminErrorState
        title="Falha no diagnóstico do sistema"
        message={error}
        onRetry={loadHealth}
      />
    );
  }

  if (!health) return null;

  const isHealthy = health.postgres.status === 'healthy';
  const isDegraded = health.postgres.status === 'degraded';

  return (
    <div className="space-y-6 pb-12">
      {/* HEADER CONTROLS */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-3xl border-3 border-black bg-white p-4 sm:p-5 shadow-[4px_4px_0px_#000000]">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-black ${
              isHealthy ? 'bg-emerald-100 text-emerald-800' : isDegraded ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
            } shadow-[2px_2px_0px_#000000]`}
          >
            <Activity size={24} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-black text-neutral-900">Saúde da Infraestrutura Tucky</h2>
              <span
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-black uppercase border ${
                  isHealthy
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                    : isDegraded
                    ? 'border-amber-500 bg-amber-50 text-amber-700'
                    : 'border-rose-500 bg-rose-50 text-rose-700'
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
                {isHealthy ? '🟢 Operação Saudável' : isDegraded ? '🟡 Latência Elevada' : '🔴 Erro'}
              </span>
            </div>
            <p className="text-xs text-neutral-500 font-medium mt-0.5">
              Última medição: {new Date(health.timestamp).toLocaleTimeString('pt-BR')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-bold text-neutral-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="h-4 w-4 rounded border-2 border-black text-black focus:ring-0 cursor-pointer"
            />
            Auto-refresh (10s)
          </label>

          <button
            type="button"
            onClick={loadHealth}
            className="flex items-center gap-1.5 rounded-xl border-2 border-black bg-[#FFE600] px-3.5 py-2 text-xs font-black shadow-[2px_2px_0px_#000000] hover:bg-[#FDD835] active:translate-x-0.5 active:translate-y-0.5 cursor-pointer"
          >
            <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} />
            Testar Agora
          </button>
        </div>
      </div>

      {/* SECTION 1: POSTGRESQL & CONNECTION POOL */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Postgres Latency Card */}
        <div className="rounded-3xl border-3 border-black bg-white p-5 shadow-[4px_4px_0px_#000000]">
          <div className="flex items-center gap-2 mb-4 pb-3 border-b-2 border-neutral-100">
            <Database size={18} className="text-neutral-900 stroke-[2.3]" />
            <h3 className="text-sm font-black text-neutral-900">PostgreSQL (Neon Cloud DB)</h3>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between p-3.5 rounded-2xl border-2 border-black/10 bg-[#FAF6EE]">
              <div>
                <span className="text-xs font-bold text-neutral-600">Ping SQL (`SELECT 1`):</span>
                <div className="text-2xl font-black text-neutral-900 mt-0.5">
                  {health.postgres.pingLatencyMs} ms
                </div>
              </div>
              <span
                className={`rounded-xl border-2 border-black px-3 py-1 text-xs font-black ${
                  health.postgres.pingLatencyMs < 200
                    ? 'bg-emerald-100 text-emerald-900'
                    : health.postgres.pingLatencyMs < 600
                    ? 'bg-amber-100 text-amber-900'
                    : 'bg-rose-100 text-rose-900'
                }`}
              >
                {health.postgres.pingLatencyMs < 200
                  ? 'Excelente'
                  : health.postgres.pingLatencyMs < 600
                  ? 'Normal'
                  : 'Lento'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl border border-neutral-200 bg-neutral-50">
                <span className="text-neutral-500 font-bold block text-[10px] uppercase">Status de Conexão:</span>
                <span className="font-extrabold text-neutral-900 text-sm mt-0.5 block">
                  {health.postgres.status.toUpperCase()}
                </span>
              </div>

              <div className="p-3 rounded-xl border border-neutral-200 bg-neutral-50">
                <span className="text-neutral-500 font-bold block text-[10px] uppercase">Estratégia:</span>
                <span className="font-extrabold text-neutral-900 text-sm mt-0.5 block">
                  {health.postgres.pool.isPooled ? 'Neon Connection Pool' : 'Direto'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Connection Pool State */}
        <div className="rounded-3xl border-3 border-black bg-white p-5 shadow-[4px_4px_0px_#000000]">
          <div className="flex items-center gap-2 mb-4 pb-3 border-b-2 border-neutral-100">
            <Layers size={18} className="text-neutral-900 stroke-[2.3]" />
            <h3 className="text-sm font-black text-neutral-900">Estado do Pool de Conexões</h3>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-2xl border-2 border-black bg-neutral-50">
              <span className="text-[10px] font-bold text-neutral-500 uppercase">Total Conexões</span>
              <div className="text-2xl font-black text-neutral-900 mt-1">
                {health.postgres.pool.totalConnections}
              </div>
            </div>

            <div className="p-3 rounded-2xl border-2 border-black bg-emerald-50 text-emerald-900">
              <span className="text-[10px] font-bold text-emerald-700 uppercase">Conexões Idle</span>
              <div className="text-2xl font-black text-emerald-900 mt-1">
                {health.postgres.pool.idleConnections}
              </div>
            </div>

            <div className="p-3 rounded-2xl border-2 border-black bg-amber-50 text-amber-900">
              <span className="text-[10px] font-bold text-amber-700 uppercase">Em Espera</span>
              <div className="text-2xl font-black text-amber-900 mt-1">
                {health.postgres.pool.waitingRequests}
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-neutral-200 bg-neutral-50 p-2.5 text-xs text-neutral-600 font-medium">
            O pool gerencia a reutilização de conexões e previne vazamentos durante picos de sincronização.
          </div>
        </div>
      </div>

      {/* SECTION 2: DATABASE ROW COUNTS */}
      <div className="rounded-3xl border-3 border-black bg-white p-5 shadow-[4px_4px_0px_#000000]">
        <div className="flex items-center gap-2 mb-4 pb-3 border-b-2 border-neutral-100">
          <HardDrive size={18} className="text-neutral-900 stroke-[2.3]" />
          <h3 className="text-sm font-black text-neutral-900">
            Volume de Dados por Tabela (Contagem Real)
          </h3>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="p-3 rounded-2xl border-2 border-black bg-[#FAF6EE] text-center">
            <Users size={16} className="mx-auto text-neutral-600 mb-1" />
            <div className="text-xl font-black text-neutral-900">
              {health.postgres.tableRowCounts.users}
            </div>
            <div className="text-[10px] font-bold text-neutral-500 uppercase mt-0.5">users</div>
          </div>

          <div className="p-3 rounded-2xl border-2 border-black bg-[#FAF6EE] text-center">
            <Link2 size={16} className="mx-auto text-neutral-600 mb-1" />
            <div className="text-xl font-black text-neutral-900">
              {health.postgres.tableRowCounts.links}
            </div>
            <div className="text-[10px] font-bold text-neutral-500 uppercase mt-0.5">links</div>
          </div>

          <div className="p-3 rounded-2xl border-2 border-black bg-[#FAF6EE] text-center">
            <Folder size={16} className="mx-auto text-neutral-600 mb-1" />
            <div className="text-xl font-black text-neutral-900">
              {health.postgres.tableRowCounts.collections}
            </div>
            <div className="text-[10px] font-bold text-neutral-500 uppercase mt-0.5">collections</div>
          </div>

          <div className="p-3 rounded-2xl border-2 border-black bg-[#FAF6EE] text-center">
            <Tag size={16} className="mx-auto text-neutral-600 mb-1" />
            <div className="text-xl font-black text-neutral-900">
              {health.postgres.tableRowCounts.tags}
            </div>
            <div className="text-[10px] font-bold text-neutral-500 uppercase mt-0.5">tags</div>
          </div>

          <div className="p-3 rounded-2xl border-2 border-black bg-[#FAF6EE] text-center">
            <Monitor size={16} className="mx-auto text-neutral-600 mb-1" />
            <div className="text-xl font-black text-neutral-900">
              {health.postgres.tableRowCounts.userSessions}
            </div>
            <div className="text-[10px] font-bold text-neutral-500 uppercase mt-0.5">sessions</div>
          </div>

          <div className="p-3 rounded-2xl border-2 border-black bg-[#FAF6EE] text-center">
            <ScrollText size={16} className="mx-auto text-neutral-600 mb-1" />
            <div className="text-xl font-black text-neutral-900">
              {health.postgres.tableRowCounts.auditLogs}
            </div>
            <div className="text-[10px] font-bold text-neutral-500 uppercase mt-0.5">audit_logs</div>
          </div>
        </div>
      </div>

      {/* SECTION 3: NODE.JS RUNTIME & MEMORY */}
      <div className="rounded-3xl border-3 border-black bg-white p-5 shadow-[4px_4px_0px_#000000]">
        <div className="flex items-center gap-2 mb-4 pb-3 border-b-2 border-neutral-100">
          <Server size={18} className="text-neutral-900 stroke-[2.3]" />
          <h3 className="text-sm font-black text-neutral-900">Ambiente Node.js & Consumo de Memória</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-2xl border-2 border-black bg-neutral-50">
            <span className="text-[10px] font-bold text-neutral-500 uppercase">Tempo em Operação (Uptime)</span>
            <div className="text-base font-black text-neutral-900 mt-1">
              {formatUptime(health.node.uptimeSeconds)}
            </div>
          </div>

          <div className="p-3 rounded-2xl border-2 border-black bg-neutral-50">
            <span className="text-[10px] font-bold text-neutral-500 uppercase">Versão do Node</span>
            <div className="text-base font-black text-neutral-900 mt-1 font-mono">
              {health.node.nodeVersion} ({health.node.environment})
            </div>
          </div>

          <div className="p-3 rounded-2xl border-2 border-black bg-neutral-50">
            <span className="text-[10px] font-bold text-neutral-500 uppercase">Heap Memory (Used / Total)</span>
            <div className="text-base font-black text-neutral-900 mt-1 font-mono">
              {health.node.memory.heapUsedMb} MB / {health.node.memory.heapTotalMb} MB
            </div>
          </div>

          <div className="p-3 rounded-2xl border-2 border-black bg-neutral-50">
            <span className="text-[10px] font-bold text-neutral-500 uppercase">Memória Total RSS</span>
            <div className="text-base font-black text-neutral-900 mt-1 font-mono">
              {health.node.memory.rssMb} MB
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
