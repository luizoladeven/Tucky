import React from 'react';
import {
  LayoutDashboard,
  Users,
  ScrollText,
  Activity,
  ArrowLeft,
  Shield,
  ShieldCheck,
  ShieldAlert,
  LogOut,
  X,
  ExternalLink,
  MessageSquare,
  CreditCard,
  Megaphone,
  Star,
  FileText,
  Pencil,
  Music2,
} from 'lucide-react';
import { AdminTab } from '../types';
import { AuthUser } from '../../types';

interface AdminSidebarProps {
  currentTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  currentUser: AuthUser | null;
  onExitAdmin: () => void;
  onLogout: () => void;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
  unreadFeedbackCount?: number;
  pendingMusicCount?: number;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  currentTab,
  onSelectTab,
  currentUser,
  onExitAdmin,
  onLogout,
  isOpenMobile = false,
  onCloseMobile,
  unreadFeedbackCount,
  pendingMusicCount,
}) => {
  const isSuperAdmin = currentUser?.role === 'superadmin';

  const navItems: Array<{
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ size?: number; className?: string }>;
    badge?: string;
  }> = [
    {
      id: 'overview',
      label: 'Visão Geral',
      icon: LayoutDashboard,
    },
    {
      id: 'users',
      label: 'Usuários',
      icon: Users,
    },
    {
      id: 'billing',
      label: 'Assinaturas & Billing',
      icon: CreditCard,
    },
    {
      id: 'announcements',
      label: 'Comunicados',
      icon: Megaphone,
    },
    {
      id: 'content',
      label: 'Moderação & Links',
      icon: ShieldAlert,
    },
    {
      id: 'audit',
      label: 'Auditoria',
      icon: ScrollText,
    },
    {
      id: 'system',
      label: 'Integridade & Sistema',
      icon: Activity,
    },
    {
      id: 'feedbacks',
      label: 'Feedbacks & Suporte',
      icon: MessageSquare,
      badge: unreadFeedbackCount && unreadFeedbackCount > 0 ? String(unreadFeedbackCount) : undefined,
    },
    {
      id: 'reviews',
      label: 'Avaliações',
      icon: Star,
    },
    {
      id: 'blog',
      label: 'Blog',
      icon: FileText,
    },
    {
      id: 'notes',
      label: 'Tucky Notes',
      icon: Pencil,
    },
    {
      id: 'music',
      label: 'Tucky Music',
      icon: Music2,
      badge: pendingMusicCount && pendingMusicCount > 0 ? String(pendingMusicCount) : undefined,
    },
  ];

  const content = (
    <div className="tucky-admin-sidebar flex h-full flex-col justify-between p-4 bg-[#FADCE8] border-r-3 border-black select-none">
      {/* Top Brand & Header */}
      <div>
        <div className="flex items-center justify-between pb-5 border-b-2 border-black/10">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border-2 border-black bg-[#F26398] shadow-[2px_2px_0px_#000000]">
              <Shield className="text-black stroke-[2.5]" size={20} />
            </div>
            <div>
              <div className="text-sm font-black tracking-tight text-neutral-900 flex items-center gap-1.5">
                TUCKY <span className="tucky-admin-brand-pill rounded-md bg-black px-1.5 py-0.5 text-[9px] font-extrabold text-[#F26398]">ADMIN</span>
              </div>
              <div className="text-[10px] font-semibold text-neutral-500">Painel Operacional v2.0</div>
            </div>
          </div>

          {onCloseMobile && (
            <button
              onClick={onCloseMobile}
              className="lg:hidden p-1 rounded-xl border-2 border-black bg-white hover:bg-neutral-100"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Navigation Items */}
        <nav className="mt-5 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile?.();
                }}
                className={`flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-xs font-black transition-all cursor-pointer ${
                  isActive
                    ? 'border-2 border-black bg-[#F26398] text-white shadow-[2px_2px_0px_#000000] translate-x-0.5'
                    : 'border-2 border-transparent text-neutral-700 hover:border-black/20 hover:bg-black/5'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon size={18} className={isActive ? 'text-black stroke-[2.4]' : 'text-neutral-600'} />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span className={`tucky-admin-nav-badge rounded-md bg-black px-1.5 py-0.5 text-[9px] font-black text-white ${isActive ? 'is-active' : ''}`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom User Profile & Actions */}
      <div className="pt-4 border-t-2 border-black/10 space-y-3">
        {/* Current Admin Identity Card */}
        <div className="rounded-2xl border-2 border-black bg-white p-3 shadow-[2px_2px_0px_#000000]">
          <div className="flex items-center gap-2.5">
            <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-black ${
              isSuperAdmin ? 'bg-purple-100 text-purple-700' : 'bg-pink-100 text-pink-700'
            }`}>
              {isSuperAdmin ? <ShieldCheck size={18} /> : <Shield size={18} />}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-black text-neutral-900 truncate">
                {currentUser?.name || 'Administrador'}
              </div>
              <div className="text-[10px] text-neutral-500 truncate">{currentUser?.email}</div>
            </div>
          </div>
          <div className="mt-2 flex items-center justify-between border-t border-neutral-100 pt-1.5">
            <span className="text-[10px] font-bold text-neutral-500">Credencial:</span>
            <span
              className={`rounded-md px-2 py-0.5 text-[9px] font-black uppercase tracking-wider border ${
                isSuperAdmin
                  ? 'border-purple-600 bg-purple-50 text-purple-700'
                  : 'border-pink-600 bg-pink-50 text-pink-800'
              }`}
            >
              {isSuperAdmin ? 'Super Admin' : 'Admin'}
            </span>
          </div>
        </div>

        {/* Quick Back to Normal App */}
        <button
          onClick={onExitAdmin}
          className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-black bg-white py-2 text-xs font-bold text-neutral-800 shadow-[2px_2px_0px_#000000] hover:bg-neutral-50 active:translate-x-[1px] active:translate-y-[1px] transition-all cursor-pointer"
        >
          <ArrowLeft size={14} />
          Voltar ao Tucky
        </button>

        {/* Logout */}
        <button
          onClick={onLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-transparent py-1.5 text-xs font-semibold text-neutral-600 hover:bg-neutral-100 transition-colors cursor-pointer"
        >
          <LogOut size={13} />
          Encerrar sessão
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:block w-64 h-screen sticky top-0 shrink-0">
        {content}
      </aside>

      {/* Mobile Drawer */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobile}
          />
          <div className="relative w-72 max-w-[80vw] h-full z-10 animate-in slide-in-from-left duration-200">
            {content}
          </div>
        </div>
      )}
    </>
  );
};
