import { useState, useEffect, useCallback } from 'react';
import { ShieldAlert, Shield, ArrowLeft, LogIn, Lock } from 'lucide-react';
import { AdminTab } from './types';
import { adminApi, AdminApiError } from './adminApi';
import { AuthUser } from '../types';
import { AdminSidebar } from './components/AdminSidebar';
import { AdminHeader } from './components/AdminHeader';
import { AdminLoadingState } from './components/AdminLoadingState';
import { DashboardView } from './views/DashboardView';
import { UsersView } from './views/UsersView';
import { ContentView } from './views/ContentView';
import { AuditView } from './views/AuditView';
import { SystemView } from './views/SystemView';
import { FeedbacksView } from './views/FeedbacksView';
import { BillingView } from './views/BillingView';
import { AnnouncementsView } from './views/AnnouncementsView';
import { ReviewsAdminView } from './views/ReviewsAdminView';
import { BlogAdminView } from './views/BlogAdminView';
import { TuckyNotesAdminView } from './views/TuckyNotesAdminView';
import { TuckyMusicAdminView } from './views/TuckyMusicAdminView';

interface AdminAppProps {
  onExitAdmin: () => void;
  onLogout: () => void;
  initialTab?: AdminTab;
}

export default function AdminApp({
  onExitAdmin,
  onLogout,
  initialTab,
}: AdminAppProps) {
  // Auth state
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [authStatus, setAuthStatus] = useState<'checking' | 'authorized' | 'unauthenticated' | 'forbidden' | 'error'>('checking');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Active tab state - synchronized with pathname
  const [currentTab, setCurrentTab] = useState<AdminTab>(() => {
    if (initialTab) return initialTab;
    const path = window.location.pathname;
    if (path.startsWith('/admin/users')) return 'users';
    if (path.startsWith('/admin/billing')) return 'billing';
    if (path.startsWith('/admin/announcements')) return 'announcements';
    if (path.startsWith('/admin/content')) return 'content';
    if (path.startsWith('/admin/audit')) return 'audit';
    if (path.startsWith('/admin/system')) return 'system';
    if (path.startsWith('/admin/feedbacks')) return 'feedbacks';
    if (path.startsWith('/admin/reviews')) return 'reviews';
    if (path.startsWith('/admin/blog')) return 'blog';
    if (path.startsWith('/admin/notes')) return 'notes';
    if (path.startsWith('/admin/music')) return 'music';
    return 'overview';
  });

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // Unread feedback count & pending Tucky Music count
  const [unreadFeedbacksCount, setUnreadFeedbacksCount] = useState<number>(0);
  const [pendingMusicCount, setPendingMusicCount] = useState<number>(0);

  const fetchUnreadCount = useCallback(async () => {
    try {
      const [fbRes, musicRes] = await Promise.all([
        adminApi.getFeedbacks({ limit: 1 }),
        adminApi.getMusicTracks({ status: 'pending' }).catch(() => null),
      ]);
      setUnreadFeedbacksCount(fbRes.unreadTotal || 0);
      if (musicRes?.counts) {
        setPendingMusicCount(musicRes.counts.pending || 0);
      }
    } catch (err) {
      console.error('Failed to fetch admin unread feedbacks count:', err);
    }
  }, []);

  useEffect(() => {
    if (authStatus === 'authorized') {
      fetchUnreadCount();
      const interval = setInterval(fetchUnreadCount, 15000);
      return () => clearInterval(interval);
    }
  }, [authStatus, fetchUnreadCount, refreshKey]);

  // Verify administrative rights directly against the authoritative API endpoint
  const verifyAccess = useCallback(async () => {
    setAuthStatus('checking');
    setErrorMessage(null);

    try {
      const res = await adminApi.verifyAdmin();
      if (res.authorized && res.user && (res.user.role === 'admin' || res.user.role === 'superadmin')) {
        setCurrentUser(res.user);
        setAuthStatus('authorized');
      } else {
        setAuthStatus('forbidden');
        setErrorMessage('Sua conta não possui privilégios de administrador.');
      }
    } catch (err: any) {
      if (err.status === 401) {
        setAuthStatus('unauthenticated');
        setErrorMessage('Você precisa estar autenticado para acessar o painel administrativo.');
      } else if (err.status === 403) {
        setAuthStatus('forbidden');
        setErrorMessage(err.message || 'Acesso restrito a administradores do sistema.');
      } else {
        setAuthStatus('error');
        setErrorMessage(err.message || 'Falha ao validar credenciais administrativas.');
      }
    }
  }, []);

  useEffect(() => {
    verifyAccess();
  }, [verifyAccess]);

  // Sync tab change with browser history
  const handleSelectTab = (tab: AdminTab) => {
    setCurrentTab(tab);
    const targetPath = tab === 'overview' ? '/admin' : `/admin/${tab}`;
    if (window.location.pathname !== targetPath) {
      window.history.pushState({ adminTab: tab }, '', targetPath);
    }
  };

  // Listen to popstate (browser back/forward)
  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      if (path.startsWith('/admin/users')) setCurrentTab('users');
      else if (path.startsWith('/admin/billing')) setCurrentTab('billing');
      else if (path.startsWith('/admin/announcements')) setCurrentTab('announcements');
      else if (path.startsWith('/admin/content')) setCurrentTab('content');
      else if (path.startsWith('/admin/audit')) setCurrentTab('audit');
      else if (path.startsWith('/admin/system')) setCurrentTab('system');
      else if (path.startsWith('/admin/feedbacks')) setCurrentTab('feedbacks');
      else if (path.startsWith('/admin/reviews')) setCurrentTab('reviews');
      else if (path.startsWith('/admin/blog')) setCurrentTab('blog');
      else if (path.startsWith('/admin/notes')) setCurrentTab('notes');
      else if (path.startsWith('/admin/music')) setCurrentTab('music');
      else if (path.startsWith('/admin')) setCurrentTab('overview');
      else {
        onExitAdmin();
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [onExitAdmin]);

  const handleRefresh = () => {
    setRefreshKey((k) => k + 1);
  };

  // 1. STATE: Checking authorization
  if (authStatus === 'checking') {
    return (
      <div className="min-h-screen w-full bg-[#FADCE8] flex items-center justify-center p-4">
        <div className="w-full max-w-sm rounded-3xl border-3 border-black bg-white p-8 shadow-[6px_6px_0px_#000000] text-center">
          <AdminLoadingState message="Validando credenciais administrativas no servidor..." />
        </div>
      </div>
    );
  }

  // 2. STATE: Unauthenticated (401)
  if (authStatus === 'unauthenticated') {
    return (
      <div className="min-h-screen w-full bg-[#FADCE8] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl border-3 border-black bg-white p-8 shadow-[6px_6px_0px_#000000] text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-black bg-pink-100 text-pink-800 shadow-[3px_3px_0px_#000000] mx-auto mb-4">
            <Lock size={28} />
          </div>
          <h2 className="text-lg font-black text-neutral-900">Autenticação Necessária</h2>
          <p className="text-xs text-neutral-600 mt-2 mb-6 font-medium leading-relaxed">
            {errorMessage || 'Você precisa fazer login com uma conta administrativa para acessar esta área.'}
          </p>
          <div className="flex flex-col gap-2.5">
            <button
              onClick={onExitAdmin}
              className="w-full rounded-2xl border-2 border-black bg-[#F26398] py-3 text-xs font-black text-white shadow-[3px_3px_0px_#000000] hover:bg-[#F26398] active:translate-x-0.5 active:translate-y-0.5 cursor-pointer"
            >
              Fazer Login no Tucky
            </button>
            <button
              onClick={onExitAdmin}
              className="w-full rounded-2xl border-2 border-neutral-300 bg-white py-2.5 text-xs font-bold text-neutral-700 hover:bg-neutral-50 cursor-pointer"
            >
              Voltar ao Início
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 3. STATE: Forbidden (403 - Role is 'user', not admin)
  if (authStatus === 'forbidden') {
    return (
      <div className="min-h-screen w-full bg-[#FADCE8] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl border-3 border-black bg-white p-8 shadow-[6px_6px_0px_#000000] text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-black bg-rose-100 text-rose-700 shadow-[3px_3px_0px_#000000] mx-auto mb-4">
            <ShieldAlert size={28} />
          </div>
          <h2 className="text-lg font-black text-neutral-900">Acesso Negado (403 Forbidden)</h2>
          <p className="text-xs text-neutral-600 mt-2 mb-6 font-medium leading-relaxed">
            {errorMessage ||
              'A sua conta autenticada possui permissões comuns de usuário e não tem autorização para gerenciar o sistema.'}
          </p>
          <button
            onClick={onExitAdmin}
            className="inline-flex items-center justify-center gap-2 w-full rounded-2xl border-2 border-black bg-white py-3 text-xs font-black text-neutral-900 shadow-[3px_3px_0px_#000000] hover:bg-neutral-50 active:translate-x-0.5 active:translate-y-0.5 cursor-pointer"
          >
            <ArrowLeft size={16} />
            Retornar à Aplicação Normal
          </button>
        </div>
      </div>
    );
  }

  // 4. STATE: General Error
  if (authStatus === 'error') {
    return (
      <div className="min-h-screen w-full bg-[#FADCE8] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl border-3 border-black bg-white p-8 shadow-[6px_6px_0px_#000000] text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-black bg-rose-100 text-rose-700 shadow-[3px_3px_0px_#000000] mx-auto mb-4">
            <ShieldAlert size={28} />
          </div>
          <h2 className="text-lg font-black text-neutral-900">Falha de Conexão</h2>
          <p className="text-xs text-neutral-600 mt-2 mb-6 font-medium leading-relaxed">
            {errorMessage || 'Não foi possível conectar com o servidor administrativo.'}
          </p>
          <div className="flex gap-2">
            <button
              onClick={verifyAccess}
              className="flex-1 rounded-2xl border-2 border-black bg-[#F26398] py-2.5 text-xs font-black text-white shadow-[2px_2px_0px_#000000] active:translate-x-0.5 active:translate-y-0.5 cursor-pointer"
            >
              Tentar Novamente
            </button>
            <button
              onClick={onExitAdmin}
              className="flex-1 rounded-2xl border-2 border-black bg-white py-2.5 text-xs font-bold text-neutral-800 shadow-[2px_2px_0px_#000000] active:translate-x-0.5 active:translate-y-0.5 cursor-pointer"
            >
              Voltar
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 5. STATE: Authorized Admin Shell
  return (
    <div className="min-h-screen flex bg-[#FADCE8] font-sans antialiased text-neutral-900">
      {/* Sidebar Navigation */}
      <AdminSidebar
        currentTab={currentTab}
        onSelectTab={handleSelectTab}
        currentUser={currentUser}
        onExitAdmin={onExitAdmin}
        onLogout={onLogout}
        isOpenMobile={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
        unreadFeedbackCount={unreadFeedbacksCount}
        pendingMusicCount={pendingMusicCount}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <AdminHeader
          currentTab={currentTab}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
          onRefresh={handleRefresh}
        />

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto" key={refreshKey}>
          {currentTab === 'overview' && (
            <DashboardView onNavigateToUsers={() => handleSelectTab('users')} />
          )}
          {currentTab === 'users' && <UsersView currentUser={currentUser} />}
          {currentTab === 'billing' && <BillingView />}
          {currentTab === 'announcements' && <AnnouncementsView />}
          {currentTab === 'content' && <ContentView />}
          {currentTab === 'audit' && <AuditView />}
          {currentTab === 'system' && <SystemView />}
          {currentTab === 'feedbacks' && <FeedbacksView onUpdateUnreadCount={setUnreadFeedbacksCount} />}
          {currentTab === 'reviews' && <ReviewsAdminView />}
          {currentTab === 'blog' && <BlogAdminView />}
          {currentTab === 'notes' && <TuckyNotesAdminView />}
          {currentTab === 'music' && (
            <TuckyMusicAdminView onPendingCountChange={setPendingMusicCount} />
          )}
        </main>
      </div>
    </div>
  );
}
