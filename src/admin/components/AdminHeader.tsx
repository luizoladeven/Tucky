import React from 'react';
import { Menu, RefreshCw, Database, Shield, Moon, Sun } from 'lucide-react';
import { AdminTab } from '../types';

interface AdminHeaderProps {
  currentTab: AdminTab;
  onOpenMobileMenu: () => void;
  onRefresh: () => void;
  isRefreshing?: boolean;
  isDarkMode?: boolean;
  onToggleDarkMode?: () => void;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({
  currentTab,
  onOpenMobileMenu,
  onRefresh,
  isRefreshing = false,
  isDarkMode = false,
  onToggleDarkMode,
}) => {
  const getTabTitle = (tab: AdminTab) => {
    switch (tab) {
      case 'overview':
        return {
          title: 'Visão Geral',
          subtitle: 'Métricas consolidadas em tempo real do banco de dados',
        };
      case 'users':
        return {
          title: 'Gerenciamento de Usuários',
          subtitle: 'Controle de contas, planos, permissões e status',
        };
      case 'content':
        return {
          title: 'Moderação & Links',
          subtitle: 'Moderação de conteúdo, sinalizações e blacklist de domínios',
        };
      case 'audit':
        return {
          title: 'Trilha de Auditoria',
          subtitle: 'Histórico de ações administrativas e alterações de segurança',
        };
      case 'system':
        return {
          title: 'Integridade do Sistema',
          subtitle: 'Latência do PostgreSQL, pool de conexões e recursos do servidor',
        };
      case 'announcements':
        return {
          title: 'Central de Comunicados',
          subtitle: 'Criação, disparo e acompanhamento de comunicados oficiais aos usuários',
        };
      case 'feedbacks':
        return {
          title: 'Feedbacks & Suporte',
          subtitle: 'Mensagens e solicitações enviadas pelos usuários da plataforma',
        };
      case 'billing':
        return {
          title: 'Assinaturas & Faturamento',
          subtitle: 'Métricas financeiras, MRR estimado e histórico de assinaturas Pro',
        };
      case 'reviews':
        return {
          title: 'Moderação de Avaliações',
          subtitle: 'Análise, moderação e controle de exibição de avaliações na Landing Page e Planos',
        };
      case 'blog':
        return {
          title: 'Gerenciamento do Blog',
          subtitle: 'Criação e publicação de artigos oficiais na Landing Page',
        };
      case 'notes':
        return {
          title: 'Tucky Notes Studio',
          subtitle: 'Livros criados, banners por categoria e editor de temas multicoloridos',
        };
      default:
        return {
          title: 'Painel Administrativo',
          subtitle: 'Gestão da plataforma Tucky',
        };
    }
  };

  const tabInfo = getTabTitle(currentTab) || {
    title: 'Painel Administrativo',
    subtitle: 'Gestão da plataforma Tucky',
  };
  const title = tabInfo.title;
  const subtitle = tabInfo.subtitle;

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between border-b-2 border-black/10 bg-[#FAF6EE]/90 backdrop-blur-md px-4 sm:px-8 py-3.5 select-none">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden flex h-10 w-10 items-center justify-center rounded-xl border-2 border-black bg-white shadow-[2px_2px_0px_#000000] active:translate-x-0.5 active:translate-y-0.5 text-black cursor-pointer"
          aria-label="Abrir menu lateral"
        >
          <Menu size={18} />
        </button>

        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-base sm:text-lg font-black tracking-tight text-neutral-900">{title}</h1>
            <span className="tucky-admin-live-pill hidden sm:inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 border border-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Live DB
            </span>
          </div>
          <p className="text-[11px] text-neutral-500 font-medium hidden sm:block">{subtitle}</p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {onToggleDarkMode && (
          <button
            type="button"
            onClick={onToggleDarkMode}
            className="flex h-8 w-8 sm:h-auto sm:w-auto items-center justify-center gap-1.5 rounded-xl border-2 border-black bg-white sm:px-3 sm:py-1.5 text-xs font-black text-neutral-800 shadow-[2px_2px_0px_#000000] hover:bg-neutral-50 active:translate-x-[1px] active:translate-y-[1px] transition-all cursor-pointer whitespace-nowrap shrink-0"
            title={isDarkMode ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
            aria-label={isDarkMode ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
          >
            {isDarkMode ? <Sun size={13} /> : <Moon size={13} />}
            <span className="hidden sm:inline">{isDarkMode ? 'Claro' : 'Escuro'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="flex items-center gap-1.5 rounded-xl border-2 border-black bg-white px-3 py-1.5 text-xs font-black text-neutral-800 shadow-[2px_2px_0px_#000000] hover:bg-neutral-50 active:translate-x-[1px] active:translate-y-[1px] transition-all cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
          title="Recarregar dados"
        >
          <RefreshCw size={13} className={isRefreshing ? 'animate-spin' : ''} />
          <span className="hidden sm:inline">Atualizar</span>
        </button>
      </div>
    </header>
  );
};
