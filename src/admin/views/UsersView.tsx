import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Crown,
  User,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Eye,
  RotateCcw,
} from 'lucide-react';
import { AdminUserListItem, AdminUsersListResult } from '../types';
import { adminApi } from '../adminApi';
import { AuthUser, UserRole, UserAccountStatus } from '../../types';
import { AdminLoadingState } from '../components/AdminLoadingState';
import { AdminErrorState } from '../components/AdminErrorState';
import { AdminEmptyState } from '../components/AdminEmptyState';
import { UserDetailsModal } from './UserDetailsModal';

interface UsersViewProps {
  currentUser: AuthUser | null;
}

export const UsersView: React.FC<UsersViewProps> = ({ currentUser }) => {
  const [result, setResult] = useState<AdminUsersListResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & Pagination state
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | ''>('');
  const [statusFilter, setStatusFilter] = useState<UserAccountStatus | ''>('');
  const [planFilter, setPlanFilter] = useState<'all' | 'free' | 'pro'>('all');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;

  // Selected user for details drawer
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
      setPage(1); // Reset to page 1 on new search
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const loadUsers = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const isProParam = planFilter === 'pro' ? true : planFilter === 'free' ? false : undefined;
      const offset = (page - 1) * PAGE_SIZE;

      const data = await adminApi.getUsers({
        q: debouncedQuery || undefined,
        role: roleFilter || undefined,
        status: statusFilter || undefined,
        isPro: isProParam,
        limit: PAGE_SIZE,
        offset,
      });

      setResult(data);
    } catch (err: any) {
      setError(err.message || 'Falha ao buscar lista de usuários.');
    } finally {
      setIsLoading(false);
    }
  }, [debouncedQuery, roleFilter, statusFilter, planFilter, page]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const totalPages = result ? Math.ceil(result.total / PAGE_SIZE) : 1;

  const handleResetFilters = () => {
    setSearchQuery('');
    setDebouncedQuery('');
    setRoleFilter('');
    setStatusFilter('');
    setPlanFilter('all');
    setPage(1);
  };

  return (
    <div className="space-y-4 pb-12">
      {/* FILTER & SEARCH BAR */}
      <div className="rounded-3xl border-3 border-black bg-white p-4 sm:p-5 shadow-[4px_4px_0px_#000000] space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search input */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" size={16} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por nome ou e-mail real..."
              className="w-full rounded-2xl border-2 border-black bg-[#FAF6EE] pl-10 pr-4 py-2.5 text-xs font-bold text-neutral-900 placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-black transition-all"
            />
          </div>

          {/* Reset Filters */}
          {(searchQuery || roleFilter || statusFilter || planFilter !== 'all') && (
            <button
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-black bg-neutral-100 px-3 py-2 text-xs font-bold text-neutral-700 hover:bg-neutral-200 cursor-pointer transition-colors shrink-0"
            >
              <RotateCcw size={13} />
              Limpar Filtros
            </button>
          )}
        </div>

        {/* Filter Dropdowns */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
          {/* Role Filter */}
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-black uppercase tracking-wider text-neutral-500 shrink-0">Função:</span>
            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value as UserRole | '');
                setPage(1);
              }}
              className="w-full rounded-xl border-2 border-black bg-white p-2 text-xs font-bold text-neutral-900 focus:outline-none"
            >
              <option value="">Todas as Funções</option>
              <option value="user">Usuário Comum</option>
              <option value="admin">Administrador</option>
              <option value="superadmin">Super Administrador</option>
            </select>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-black uppercase tracking-wider text-neutral-500 shrink-0">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as UserAccountStatus | '');
                setPage(1);
              }}
              className="w-full rounded-xl border-2 border-black bg-white p-2 text-xs font-bold text-neutral-900 focus:outline-none"
            >
              <option value="">Todos os Status</option>
              <option value="active">Ativo</option>
              <option value="suspended">Suspenso</option>
              <option value="banned">Banido</option>
            </select>
          </div>

          {/* Plan Filter */}
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-black uppercase tracking-wider text-neutral-500 shrink-0">Plano:</span>
            <select
              value={planFilter}
              onChange={(e) => {
                setPlanFilter(e.target.value as 'all' | 'free' | 'pro');
                setPage(1);
              }}
              className="w-full rounded-xl border-2 border-black bg-white p-2 text-xs font-bold text-neutral-900 focus:outline-none"
            >
              <option value="all">Todos os Planos</option>
              <option value="free">Apenas Free</option>
              <option value="pro">Apenas Pro</option>
            </select>
          </div>
        </div>
      </div>

      {/* USERS TABLE OR STATES */}
      {isLoading ? (
        <AdminLoadingState message="Consultando catálogo paginado de usuários..." />
      ) : error ? (
        <AdminErrorState
          title="Erro ao listar usuários"
          message={error}
          onRetry={loadUsers}
        />
      ) : !result || result.users.length === 0 ? (
        <AdminEmptyState
          title="Nenhum usuário encontrado"
          message="Nenhum registro corresponde aos filtros ou à busca digitada."
          actionLabel="Redefinir Filtros"
          onAction={handleResetFilters}
        />
      ) : (
        <div className="rounded-3xl border-3 border-black bg-white shadow-[4px_4px_0px_#000000] overflow-hidden">
          {/* Table Container */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b-2 border-black bg-[#FAF6EE] text-[11px] font-black uppercase tracking-wider text-neutral-600">
                  <th className="py-3 px-4">Usuário</th>
                  <th className="py-3 px-4">Plano</th>
                  <th className="py-3 px-4">Função</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-center">Links</th>
                  <th className="py-3 px-4 text-center">Coleções</th>
                  <th className="py-3 px-4">Cadastro</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-xs font-medium">
                {result.users.map((user) => (
                  <tr
                    key={user.id}
                    onClick={() => setSelectedUserId(user.id)}
                    className="hover:bg-neutral-50/80 transition-colors cursor-pointer group"
                  >
                    {/* User name & email */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-black bg-neutral-100 font-black text-neutral-800 text-xs">
                          {user.name ? user.name[0].toUpperCase() : 'U'}
                        </div>
                        <div className="min-w-0">
                          <div className="font-black text-neutral-900 truncate group-hover:text-black">
                            {user.name}
                          </div>
                          <div className="text-[11px] text-neutral-500 truncate font-mono">
                            {user.email}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Plan Badge */}
                    <td className="py-3.5 px-4">
                      {user.isPro ? (
                        <span className="inline-flex items-center gap-1 rounded-md border border-black bg-[#FFE600] px-2 py-0.5 text-[10px] font-black text-black shadow-[1px_1px_0px_#000000]">
                          <Crown size={11} className="fill-black" /> PRO
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-md border border-neutral-300 bg-neutral-100 px-2 py-0.5 text-[10px] font-bold text-neutral-600">
                          FREE
                        </span>
                      )}
                    </td>

                    {/* Role */}
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-black uppercase border ${
                          user.role === 'superadmin'
                            ? 'border-purple-600 bg-purple-50 text-purple-700'
                            : user.role === 'admin'
                            ? 'border-amber-600 bg-amber-50 text-amber-800'
                            : 'border-neutral-300 bg-neutral-50 text-neutral-700'
                        }`}
                      >
                        {user.role}
                      </span>
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase border ${
                          user.status === 'active'
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                            : user.status === 'suspended'
                            ? 'border-amber-500 bg-amber-50 text-amber-800'
                            : 'border-rose-500 bg-rose-50 text-rose-700'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            user.status === 'active'
                              ? 'bg-emerald-500'
                              : user.status === 'suspended'
                              ? 'bg-amber-500'
                              : 'bg-rose-500'
                          }`}
                        />
                        {user.status === 'active'
                          ? 'Ativo'
                          : user.status === 'suspended'
                          ? 'Suspenso'
                          : 'Banido'}
                      </span>
                    </td>

                    {/* Links Count */}
                    <td className="py-3.5 px-4 text-center font-bold text-neutral-800">
                      {user.linksCount}
                    </td>

                    {/* Collections Count */}
                    <td className="py-3.5 px-4 text-center font-bold text-neutral-800">
                      {user.collectionsCount}
                      {user.subcollectionsCount > 0 && (
                        <span className="text-[10px] text-neutral-400 font-normal">
                          {' '}(+{user.subcollectionsCount})
                        </span>
                      )}
                    </td>

                    {/* Joined Date */}
                    <td className="py-3.5 px-4 text-[11px] text-neutral-600 whitespace-nowrap">
                      {new Date(user.createdAt).toLocaleDateString('pt-BR')}
                    </td>

                    {/* Actions Trigger */}
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedUserId(user.id);
                        }}
                        className="tucky-admin-manage-btn inline-flex items-center gap-1 rounded-xl border border-black bg-white px-2.5 py-1 text-xs font-bold text-neutral-900 shadow-[1px_1px_0px_#000000] hover:bg-[#FFE600] active:translate-x-0.5 active:translate-y-0.5 transition-all cursor-pointer"
                      >
                        <Eye size={12} />
                        Gerenciar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* REAL PAGINATION CONTROLS */}
          <div className="flex flex-col sm:flex-row items-center justify-between border-t-2 border-black bg-[#FAF6EE] px-4 py-3 gap-3">
            <div className="text-xs font-bold text-neutral-600">
              Mostrando <strong className="text-neutral-900">{result.users.length}</strong> de{' '}
              <strong className="text-neutral-900">{result.total}</strong> usuários registrados (Página{' '}
              <strong>{page}</strong> de <strong>{totalPages || 1}</strong>)
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="inline-flex items-center gap-1 rounded-xl border-2 border-black bg-white px-3 py-1.5 text-xs font-black shadow-[1px_1px_0px_#000000] hover:bg-neutral-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer active:translate-x-0.5 active:translate-y-0.5"
              >
                <ChevronLeft size={14} />
                Anterior
              </button>

              <button
                type="button"
                onClick={() => setPage((p) => (result.hasMore ? p + 1 : p))}
                disabled={!result.hasMore}
                className="inline-flex items-center gap-1 rounded-xl border-2 border-black bg-white px-3 py-1.5 text-xs font-black shadow-[1px_1px_0px_#000000] hover:bg-neutral-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer active:translate-x-0.5 active:translate-y-0.5"
              >
                Próxima
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DETAILED USER MODAL */}
      {selectedUserId && (
        <UserDetailsModal
          userId={selectedUserId}
          currentUser={currentUser}
          onClose={() => setSelectedUserId(null)}
          onUserUpdated={loadUsers}
        />
      )}
    </div>
  );
};
