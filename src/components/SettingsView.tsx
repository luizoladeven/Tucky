import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  UserProfile,
  UserSettings,
  Collection,
  LinkItem,
  BlockedUserRecord,
  UserReportRecord,
} from '../types';
import { triggerHaptic } from '../utils/haptics';
import {
  Crown,
  ChevronRight,
  ArrowRight,
  Clock,
  CheckCircle2,
  ExternalLink,
  Loader2,
  ShieldBan,
  Flag,
  UserCheck,
  X,
} from 'lucide-react';
import {
  DuotoneArrowLeftIcon,
  DuotoneSmartphoneIcon,
  DuotoneBellIcon,
  DuotonePaletteIcon,
  DuotoneUploadCloudIcon,
  DuotoneShareIcon,
  DuotoneFileCodeIcon,
  DuotoneHelpCircleIcon,
  DuotoneMessageIcon,
  DuotoneShieldIcon,
  DuotoneFileTextIcon,
  DuotoneTrashIcon,
  DuotoneGlobeIcon,
  DuotoneFolderIcon,
  DuotoneLinkIcon,
  DuotoneHeartIcon,
  DuotoneLogInIcon,
  DuotoneDownloadIcon,
  StopMotionLockIcon,
} from './DuotoneIcons';
import { TuckyMascot } from './TuckyMascot';
import { SpotifyIconMark } from './SpotifyBrand';
import { GoProFeatureModal } from './GoProFeatureModal';
import { PWAInstallModal } from './PWAInstallModal';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useI18n } from '../context/I18nContext';
import { api, UserEntitlement } from '../services/api';

interface SettingsViewProps {
  settings: UserSettings;
  collections: Collection[];
  links: LinkItem[];
  onBack: () => void;
  onOpenProfile?: () => void;
  profileSummary?: Partial<UserProfile> | null;
  onUpdateSettings: (newSettings: Partial<UserSettings>) => void;
  onOpenPremium: () => void;
  onOpenHowTo: () => void;
  onExportBackup: () => void;
  onImportBackup: (data: any) => void;
  onClearAllData: () => void;
  onShowToast: (msg: string) => void;
  notifications: any[];
  onOpenFeedbackHistory: () => void;
  
  onOpenLogin?: () => void;
  onOpenAdmin?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  collections = [],
  links = [],
  onBack,
  onOpenProfile,
  profileSummary,
  onUpdateSettings,
  onOpenPremium,
  onOpenHowTo,
  onExportBackup,
  onImportBackup,
  onClearAllData,
  onShowToast,
  notifications = [],
  onOpenFeedbackHistory,
  
  onOpenLogin,
  onOpenAdmin,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bookmarkInputRef = useRef<HTMLInputElement>(null);

  const { t, locale, country, currency, userProfile, setLocale, updateUserId, config } = useI18n();

  const { isInstallable, isInstalled, isIOS, isInIframe, install } = usePWAInstall();
  const [isPWAInstallModalOpen, setIsPWAInstallModalOpen] = useState(false);
  const [isPWAInstalled, setIsPWAInstalled] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true ||
      localStorage.getItem('pwa-installed') === 'true' ||
      isInstalled
    );
  });

  useEffect(() => {
    const handleAppInstalled = () => {
      try {
        localStorage.setItem('pwa-installed', 'true');
        setIsPWAInstalled(true);
      } catch {}
    };
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => window.removeEventListener('appinstalled', handleAppInstalled);
  }, [isInstalled]);

  const [activeModal, setActiveModal] = useState<'feedback' | 'privacy' | 'terms' | 'moderation' | null>(null);
  const [moderationTab, setModerationTab] = useState<'blocked' | 'reports'>('blocked');
  const [blockedUsers, setBlockedUsers] = useState<BlockedUserRecord[]>([]);
  const [myReports, setMyReports] = useState<UserReportRecord[]>([]);
  const [isLoadingModeration, setIsLoadingModeration] = useState(false);
  const [unblockingUserId, setUnblockingUserId] = useState<string | null>(null);
  const [isGoProModalOpen, setIsGoProModalOpen] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');

  const openModerationModal = async (initialTab: 'blocked' | 'reports' = 'blocked') => {
    setModerationTab(initialTab);
    setActiveModal('moderation');
    setIsLoadingModeration(true);
    try {
      const res = await api.getModerationHistory();
      setBlockedUsers(Array.isArray(res?.blockedUsers) ? res.blockedUsers : []);
      setMyReports(Array.isArray(res?.reports) ? res.reports : []);
    } catch {
      onShowToast(
        isBR ? 'Não foi possível carregar bloqueios e denúncias.' : 'Could not load moderation history.'
      );
    } finally {
      setIsLoadingModeration(false);
    }
  };

  const handleUnblockUser = async (targetUser: BlockedUserRecord) => {
    if (unblockingUserId) return;
    setUnblockingUserId(targetUser.userId);
    try {
      await api.unblockUser(targetUser.userId);
      setBlockedUsers((prev) => prev.filter((u) => u.userId !== targetUser.userId));
      onShowToast(
        isBR ? `${targetUser.name} foi desbloqueado.` : `${targetUser.name} has been unblocked.`
      );
    } catch {
      onShowToast(
        isBR ? 'Falha ao desbloquear usuário.' : 'Failed to unblock user.'
      );
    } finally {
      setUnblockingUserId(null);
    }
  };

  const unreadFeedbackCount = useMemo(() => {
    const list = Array.isArray(notifications) ? notifications : [];
    return list.filter((n) => n && n.type === 'feedback_reply' && !n.readAt).length;
  }, [notifications]);

  const [entitlement, setEntitlement] = useState<UserEntitlement | null>(null);
  const [isPortalLoading, setIsPortalLoading] = useState(false);

  const authUser = useMemo(() => {
    try {
      const raw = localStorage.getItem('tucky_auth_user');
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed.user || parsed;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    if (authUser) {
      api.getBillingEntitlement()
        .then((ent) => {
          if (!isMounted || !ent) return;
          setEntitlement(ent);
          if (ent.isPro !== settings.isPro) {
            onUpdateSettings({ isPro: ent.isPro });
          }
        })
        .catch(() => {
          if (!isMounted) return;
          setEntitlement({
            isPro: !!settings.isPro,
            plan: null,
            status: settings.isPro ? 'active' : 'free',
            currentPeriodEnd: null,
            cancelAtPeriodEnd: false,
            subscriptionId: null,
          });
        });
    }
    return () => {
      isMounted = false;
    };
  }, [authUser]);

  const handleManageSubscription = async () => {
    setIsPortalLoading(true);
    try {
      const returnUrl = window.location.href;
      const session = await api.getCustomerPortalSession(returnUrl);
      if (session && session.url) {
        window.location.href = session.url;
      } else {
        throw new Error(
          isBR
            ? 'Portal de gerenciamento indisponível no momento.'
            : 'Subscription management portal currently unavailable.'
        );
      }
    } catch (err: any) {
      console.error('Customer portal error:', err);
      onShowToast(
        err.message ||
          (isBR
            ? 'Não foi possível acessar o portal de assinaturas.'
            : 'Unable to access subscription portal.')
      );
    } finally {
      setIsPortalLoading(false);
    }
  };

  const userEmail = authUser?.email || '';
  const isAdminOrSuper = authUser?.role === 'admin' || authUser?.role === 'superadmin';

  const handleInstallPwaClick = async () => {
    // If the app is already installed, notify the user and avoid repeat prompt
    if (isInstalled) {
      onShowToast(
        country === 'BR'
          ? 'Tucky já está instalado no seu aparelho! 🎉'
          : 'Tucky is already installed on your device! 🎉'
      );
      return;
    }

    // Direct installation on supported browsers (Android Chrome, Edge, etc.)
    if (isInstallable) {
      const outcome = await install();
      if (outcome === 'accepted') {
        onShowToast(
          country === 'BR'
            ? 'Tucky instalado com sucesso no seu aparelho! 🎉'
            : 'Tucky installed successfully on your device! 🎉'
        );
        return;
      }
      if (outcome === 'dismissed') {
        // Native prompt was presented directly and user dismissed/cancelled.
        // Do not interrupt the flow with the tutorial modal.
        return;
      }
      // If outcome was 'unavailable' (e.g. browser rejected prompt), fall back to modal
    }

    // Direct installation unavailable (e.g. iOS Safari or browser without native prompt): show instructional modal
    setIsPWAInstallModalOpen(true);
  };

  const handleExportClick = () => {
    if (!settings.isPro) {
      setIsGoProModalOpen(true);
    } else {
      onExportBackup();
    }
  };

  const handleRestoreClick = () => {
    if (!settings.isPro) {
      setIsGoProModalOpen(true);
    } else {
      fileInputRef.current?.click();
    }
  };

  const handleToggleHaptic = () => {
    const next = !settings.hapticFeedback;
    // Trigger immediately on direct user gesture before async update
    if (next) {
      triggerHaptic(true, [60, 40, 60]);
    } else {
      triggerHaptic(true, 30);
    }
    onUpdateSettings({ hapticFeedback: next });
    try {
      localStorage.setItem('tucky_haptic_enabled', next ? 'true' : 'false');
    } catch {}
  };

  const handleToggleReminders = () => {
    const next = !settings.reminders;
    if (next && typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
    onUpdateSettings({ reminders: next });
    onShowToast(
      next
        ? isBR
          ? 'Convites gentis para planos de Hoje e Fim de semana ativados!'
          : 'Gentle reminders enabled for Today & Weekend plans!'
        : t.remindersDisabled
    );
  };

  const displayProfileName = profileSummary?.name || authUser?.name || userProfile?.name || '';
  const displayProfileAvatar = profileSummary?.avatarUrl ?? authUser?.avatarUrl ?? userProfile?.avatarUrl ?? null;
  const displayProfileHandle = profileSummary?.username
    ? `@${profileSummary.username.replace(/^@+/, '')}`
    : '';
  const isPrivateAccount = Boolean(profileSummary?.isPrivate ?? authUser?.isPrivate);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [existingReview, setExistingReview] = useState<any | null>(null);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  useEffect(() => {
    api.getMyReview()
      .then((res) => {
        if (res && res.review) {
          setExistingReview(res.review);
          setReviewRating(res.review.rating || 5);
          setReviewText(res.review.review || '');
        }
      })
      .catch(() => {});
  }, []);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewText.trim() || isSubmittingReview) return;
    setIsSubmittingReview(true);
    try {
      const res = await api.submitReview({ rating: reviewRating, review: reviewText.trim() });
      setExistingReview(res.review);
      onShowToast(isBR ? 'Avaliação enviada com sucesso! 💛' : 'Review submitted successfully! 💛');
    } catch (err: any) {
      alert(err.message || 'Falha ao enviar avaliação');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const handleSelectTheme = (themeId: 'cozy' | 'light' | 'cozy-pink') => {
    onUpdateSettings({ theme: themeId });
    const name = themeId === 'cozy'
      ? t.cozyPaper
      : themeId === 'cozy-pink'
      ? (isBR ? 'Cozy Pink 🩷' : 'Cozy Pink 🩷')
      : t.cleanLight;
    onShowToast(t.themeSet(name));
  };

  const handleToggleTheme = () => {
    const next: 'cozy' | 'light' | 'cozy-pink' =
      settings.theme === 'cozy'
        ? 'light'
        : settings.theme === 'light'
        ? 'cozy-pink'
        : 'cozy';
    handleSelectTheme(next);
  };

  const handleBackupFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        onImportBackup(parsed);
        onShowToast(t.backupRestored);
      } catch (err) {
        alert('Invalid backup JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleBookmarkFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const linkMatches = [...text.matchAll(/<A\s+HREF=["']([^"']+)["'][^>]*>([^<]*)<\/A>/gi)];
        if (linkMatches.length > 0) {
          const importedLinks = linkMatches.slice(0, 50).map((m, idx) => {
            const rawUrl = m[1];
            const rawTitle = m[2];
            let domain = 'link';
            try {
              domain = new URL(rawUrl).hostname.replace(/^www\./, '');
            } catch {}
            return {
              id: `imported-${Date.now()}-${idx}`,
              url: rawUrl,
              title: rawTitle || domain,
              description: `Imported bookmark from ${domain}`,
              domain,
              collectionId: collections[0]?.id || '',
              tags: ['imported'],
              isPinned: false,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            };
          });

          onImportBackup({
            collections,
            links: [...importedLinks, ...links],
          });
          onShowToast(t.importedBookmarksCount(importedLinks.length));
        } else {
          alert('Could not parse any bookmarks from file.');
        }
      } catch (err) {
        alert('Failed to read bookmark file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSendFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackText.trim()) return;
    try {
      await api.sendFeedback(feedbackText.trim());
      onShowToast(t.feedbackThanks);
      setFeedbackText('');
      setActiveModal(null);
    } catch (err: any) {
      alert(err.message || 'Falha ao enviar feedback.');
    }
  };

  const isBR = country === 'BR';

  const [timeLeft, setTimeLeft] = useState('00:00:00');

  useEffect(() => {
    const updateCountdown = () => {
      const now = new Date();
      // Resets at next midnight
      const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
      const diff = Math.max(0, tomorrow.getTime() - now.getTime());
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);
      const pad = (n: number) => n.toString().padStart(2, '0');
      setTimeLeft(`${pad(hours)}:${pad(minutes)}:${pad(seconds)}`);
    };
    updateCountdown();
    const timer = setInterval(updateCountdown, 1000);
    return () => clearInterval(timer);
  }, []);

  const linksToday = (Array.isArray(links) ? links : []).filter((l) => {
    if (!l?.createdAt) return false;
    const d = new Date(l.createdAt);
    const now = new Date();
    return (
      d.getDate() === now.getDate() &&
      d.getMonth() === now.getMonth() &&
      d.getFullYear() === now.getFullYear()
    );
  }).length;

  return (
    <div className="flex-1 flex flex-col pb-20 select-none">
      {/* Sticky Header */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b-2.5 border-black bg-[#FADCE8] px-5 py-3.5">
        <button
          onClick={onBack}
          className="flex h-11 w-11 items-center justify-center rounded-2xl border-2.5 border-black bg-white text-neutral-900 shadow-[2.5px_2.5px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer"
          aria-label={t.back}
        >
          <DuotoneArrowLeftIcon size={20} />
        </button>

        <h2 className="text-base font-black tracking-tight text-neutral-900">{t.settingsTitle}</h2>

        <div className="w-11" />
      </div>

      <div className="px-5 py-4 space-y-6">
        {/* TOP MEMBERSHIP CARD matching Screenshot 1 */}
        <div className="tucky-membership-card rounded-3xl border-3 border-black bg-[#F26398] p-5 shadow-[4px_4px_0px_#000000]">
          {/* Top Row: Mascot + Plan Name + Badge */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="tucky-membership-avatar flex h-14 w-14 items-center justify-center rounded-full border-2.5 border-black bg-white shadow-[2px_2px_0px_#000000] shrink-0 p-1">
                <TuckyMascot size={46} />
              </div>
              <div>
                <h3 className="text-lg font-black text-neutral-900 leading-tight">
                  {settings.isPro ? t.tuckyPro : t.tuckyFree}
                </h3>
                {settings.isPro && entitlement?.plan && (
                  <p className="text-xs font-bold text-neutral-800 mt-0.5">
                    {entitlement.plan === 'annual' ? (isBR ? 'Plano Anual' : 'Annual Plan') : (isBR ? 'Plano Mensal' : 'Monthly Plan')}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col items-end gap-1">
              <div className={`rounded-lg border-2 border-black bg-white px-3 py-1 text-[11px] font-black uppercase tracking-wider text-neutral-900 shadow-[1.5px_1.5px_0px_#000000] ${settings.isPro ? 'tucky-membership-badge-pro' : 'tucky-membership-badge-free'}`}>
                {settings.isPro ? t.proActive : t.freePlan}
              </div>
              {settings.isPro && entitlement?.cancelAtPeriodEnd && (
                <span className="tucky-membership-cancel-tag text-[10px] font-bold text-pink-900 bg-pink-200/90 px-2 py-0.5 rounded border border-black">
                  {isBR ? 'Cancela no fim do ciclo' : 'Cancels at period end'}
                </span>
              )}
            </div>
          </div>

          {/* If Pro and active, show renewal info */}
          {settings.isPro && entitlement?.currentPeriodEnd && (
            <div className="tucky-membership-period mt-3 rounded-xl border border-black/20 bg-white/70 px-3 py-2 text-xs font-medium text-neutral-800 flex items-center justify-between">
              <span>{entitlement.cancelAtPeriodEnd ? (isBR ? 'Acesso Pro ativo até:' : 'Pro access active until:') : (isBR ? 'Próxima renovação:' : 'Next renewal:')}</span>
              <span className="font-bold text-neutral-900">
                {new Date(entitlement.currentPeriodEnd).toLocaleDateString(isBR ? 'pt-BR' : 'en-US', {
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric',
                })}
              </span>
            </div>
          )}

          {/* Divider */}
          <div className="my-4 border-b border-black" />

          {/* DAILY USAGE Card matching Screenshot_20260914-235203.png */}
          <div className="tucky-usage-card rounded-2xl border-2.5 border-black bg-white p-4 shadow-[2px_2px_0px_#000000] mb-3.5">
            {/* Header: Title + Subtitle and Resets in Timer Pill */}
            <div className="flex items-start justify-between gap-2 mb-3.5">
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-black">
                  DAILY USAGE
                </h4>
                <p className="text-[11px] font-bold text-neutral-600 mt-0.5">
                  {settings.isPro
                    ? (isBR ? 'Salvamentos ilimitados' : 'Unlimited saves')
                    : (isBR ? '4 salvamentos grátis/dia' : '4 free saves/day')}
                </p>
              </div>

              {/* Countdown Pill matching Screenshot_20260914-235203.png */}
              <div className="tucky-usage-pill flex items-center gap-1.5 rounded-full border-2 border-black bg-white px-3 py-1 shadow-[1px_1px_0px_#000000] shrink-0">
                <Clock size={13} strokeWidth={2.6} className="text-black" />
                <span className="text-xs font-black text-black tracking-tight">
                  ⏳ Resets in {timeLeft}
                </span>
              </div>
            </div>

            {/* Links Today Row */}
            <div className="mb-3">
              <div className="flex items-center justify-between text-xs font-bold text-neutral-900 mb-1.5">
                <div className="flex items-center gap-2.5">
                  <div className="tucky-usage-icon flex h-9 w-9 items-center justify-center rounded-xl border-1.5 border-black/15 bg-neutral-100 text-neutral-900 shadow-xs">
                    <DuotoneLinkIcon size={17} />
                  </div>
                  <span className="font-black text-xs text-neutral-900">
                    {isBR ? 'Links hoje' : 'Links today'}
                  </span>
                </div>
                <span className="font-black text-xs text-neutral-900">
                  {settings.isPro ? `${linksToday}` : `${linksToday}/4`}
                </span>
              </div>
              <div className="tucky-usage-track h-2.5 w-full rounded-full border border-black bg-neutral-100 overflow-hidden">
                <div
                  className="tucky-usage-fill-links h-full bg-neutral-900 transition-all duration-300"
                  style={{
                    width: settings.isPro
                      ? '100%'
                      : `${Math.min(100, (linksToday / 4) * 100)}%`,
                  }}
                />
              </div>
            </div>

            {/* Collections Row */}
            <div>
              <div className="flex items-center justify-between text-xs font-bold text-neutral-900 mb-1.5">
                <div className="flex items-center gap-2.5">
                  <div className="tucky-usage-icon flex h-9 w-9 items-center justify-center rounded-xl border-1.5 border-black/15 bg-neutral-100 text-neutral-900 shadow-xs">
                    <DuotoneFolderIcon size={17} />
                  </div>
                  <span className="font-black text-xs text-neutral-900">
                    {isBR ? 'Coleções' : 'Collections'}
                  </span>
                </div>
                <span className="font-black text-xs text-neutral-900">
                  {settings.isPro ? `${collections.length}` : `${collections.length}/3`}
                </span>
              </div>
              <div className="tucky-usage-track h-2.5 w-full rounded-full border border-black bg-neutral-100 overflow-hidden">
                <div
                  className="tucky-usage-fill-collections h-full bg-[#F26398] transition-all duration-300"
                  style={{
                    width: settings.isPro
                      ? '100%'
                      : `${Math.min(100, (collections.length / 3) * 100)}%`,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Action Button: Manage Subscription if Pro, or Upgrade if Free */}
          {settings.isPro ? (
            <button
              onClick={handleManageSubscription}
              disabled={isPortalLoading}
              className="tucky-membership-cta-secondary flex w-full items-center justify-center gap-2 rounded-2xl border-2.5 border-black bg-white py-3 text-xs font-black text-neutral-900 shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] hover:bg-neutral-50 transition-all cursor-pointer disabled:opacity-60"
            >
              {isPortalLoading ? (
                <>
                  <Loader2 size={16} className="animate-spin text-black" />
                  <span>{isBR ? 'Acessando Portal do Cliente...' : 'Opening Customer Portal...'}</span>
                </>
              ) : (
                <>
                  <ExternalLink size={16} strokeWidth={2.5} />
                  <span>{t.manageSubscription}</span>
                </>
              )}
            </button>
          ) : (
            <button
              onClick={onOpenPremium}
              className="tucky-membership-cta-upgrade flex w-full items-center justify-center gap-2 rounded-2xl border-2.5 border-black bg-[#FEF1C9] py-3 text-xs font-black text-neutral-900 shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] hover:bg-[#ffefa8] transition-all cursor-pointer"
            >
              <span>{t.upgradeForMoreArrow}</span>
              <ArrowRight size={16} strokeWidth={2.5} />
            </button>
          )}
        </div>

        {/* DEDICATED PROFILE TAB LINK CARD */}
        {onOpenProfile && (
          <div>
            <div className="mb-2 text-[11px] font-black uppercase tracking-wider text-neutral-600">
              {isBR ? 'Seu Espaço Pessoal' : 'Personal Space'}
            </div>
            <button
              type="button"
              onClick={onOpenProfile}
              className="flex w-full items-center justify-between gap-3 rounded-2xl border-2.5 border-black bg-white p-3.5 shadow-[3px_3px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] hover:bg-neutral-50 transition-all text-left cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-12 w-12 shrink-0 rounded-full border-2 border-black bg-[#FFE1EE] overflow-hidden flex items-center justify-center font-black text-base text-[#4A1D2F]">
                  {displayProfileAvatar ? (
                    <img
                      src={displayProfileAvatar}
                      alt={displayProfileName || 'Avatar'}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    (displayProfileName || 'T').charAt(0).toUpperCase()
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-black text-neutral-900 truncate">
                      {displayProfileName || (isBR ? 'Abrir Meu Perfil' : 'Open My Profile')}
                    </span>
                    {isPrivateAccount && (
                      <StopMotionLockIcon size={14} className="text-[#6B1237] shrink-0" />
                    )}
                  </div>
                  <div className="text-[11px] font-semibold text-neutral-500 truncate">
                    {displayProfileHandle
                      ? `${displayProfileHandle} · ${isBR ? 'Banner, redes, selos e privacidade' : 'Banner, socials, badges & privacy'}`
                      : isBR
                      ? 'Editar banner, bio, redes sociais, selos e privacidade'
                      : 'Edit banner, bio, socials, badges & privacy'}
                  </div>
                </div>
              </div>
              <ChevronRight size={18} className="text-neutral-500 shrink-0" />
            </button>
          </div>
        )}

        {/* SPOTIFY INFORMATIONAL BADGE (APP-MANAGED, NO USER LOGIN REQUIRED) */}
        <div>
          <div className="mb-2 text-[11px] font-black uppercase tracking-wider text-neutral-600">
            {isBR ? 'Música no Perfil' : 'Profile Music'}
          </div>
          <div className="flex items-center gap-3 rounded-2xl border-2.5 border-black bg-white p-3.5 shadow-[3px_3px_0px_#000000]">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-black bg-[#191414]">
              <SpotifyIconMark size={22} variant="brand" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-black text-neutral-900">
                {isBR ? 'Catálogo Spotify integrado' : 'Spotify catalog built in'}
              </div>
              <div className="text-[10.5px] font-semibold text-neutral-500 leading-snug">
                {isBR
                  ? 'Busque músicas e capas oficiais direto no MiniDisc do seu perfil sem precisar conectar sua conta.'
                  : 'Search official songs and album covers right inside your profile MiniDisc with no account login needed.'}
              </div>
            </div>
          </div>
        </div>

        {/* DOWNLOAD / INSTALL SECTION - Friendly wording, no visible technical PWA jargon */}
        {!isPWAInstalled && (
          <div>
            <div className="mb-2 text-[11px] font-black uppercase tracking-wider text-neutral-600">
              {isBR ? 'Aplicativo no Celular' : 'Mobile App'}
            </div>
            <div className="rounded-2xl border-3 border-black bg-white p-4 shadow-[4px_4px_0px_#000000]">
              <div className="flex items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-black bg-[#F26398] shadow-[2px_2px_0px_#000000] shrink-0">
                    <DuotoneDownloadIcon size={22} className="text-black" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-black text-neutral-900">
                        {isBR ? 'Baixar App no Celular' : 'Download App to Phone'}
                      </span>
                    </div>
                    <div className="text-[11px] text-neutral-500 font-semibold mt-0.5 leading-tight">
                      {isBR
                        ? 'Instale na sua tela inicial: 100% offline, rápido e sem precisar de loja de aplicativos.'
                        : 'Install on your home screen: 100% offline, fast, and no app store needed.'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Button / Installed Badge */}
              {isInstalled ? (
                <div className="tucky-installed-box flex items-center justify-center gap-2 rounded-xl border-2 border-emerald-600 bg-emerald-50 py-2.5 text-xs font-black text-emerald-800">
                  <CheckCircle2 size={16} />
                  <span>{isBR ? 'App Já Instalado no Celular' : 'App Already Installed on Device'}</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleInstallPwaClick}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border-2.5 border-black bg-[#F26398] py-3 text-xs font-black text-white shadow-[3px_3px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] hover:bg-[#E04B83] transition-all cursor-pointer"
                >
                  <DuotoneDownloadIcon size={18} />
                  <span>
                    {isInstallable
                      ? isBR
                        ? 'Baixar e Instalar Agora'
                        : 'Download & Install Now'
                      : isBR
                      ? 'Instalar Aplicativo no Celular'
                      : 'Install Mobile Application'}
                  </span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* REVIEW SECTION - COMPACT */}
        <div>
          <div className="mb-1.5 text-[10px] font-black uppercase tracking-wider text-neutral-600">
            {isBR ? 'Sua Avaliação do Tucky' : 'Your Tucky Review'}
          </div>
          <div className="rounded-2xl border-2.5 border-black bg-white p-3.5 shadow-[3px_3px_0px_#000000]">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-black bg-[#F26398] shadow-[1px_1px_0px_#000000] shrink-0">
                  <DuotoneHeartIcon size={15} className="text-black" />
                </div>
                <h4 className="text-xs font-black text-neutral-900">
                  {isBR ? 'O que você achou do Tucky?' : 'What do you think of Tucky?'}
                </h4>
              </div>

              <div className="flex items-center gap-0.5">
                {Array.from({ length: 5 }).map((_, i) => {
                  const val = i + 1;
                  const isActive = val <= reviewRating;
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setReviewRating(val)}
                      className={`text-base leading-none transition-transform active:scale-125 cursor-pointer ${
                        isActive ? 'text-pink-500 scale-105' : 'text-neutral-300'
                      }`}
                    >
                      ♥
                    </button>
                  );
                })}
              </div>
            </div>

            {existingReview && (
              <div className="mb-2 px-2 py-1 rounded-lg border border-black bg-pink-50 flex items-center justify-between text-[9px] font-bold text-pink-900">
                <span>
                  Status: {existingReview.status === 'APPROVED' ? (isBR ? 'Aprovada 💛' : 'Approved 💛') : existingReview.status === 'REJECTED' ? (isBR ? 'Rejeitada' : 'Rejected') : (isBR ? 'Pendente ⏳' : 'Pending ⏳')}
                </span>
                <span className="font-medium text-neutral-600">
                  {existingReview.status === 'APPROVED' ? (isBR ? 'Ativa na exibição' : 'Active') : (isBR ? 'Em análise' : 'In review')}
                </span>
              </div>
            )}

            <form onSubmit={handleReviewSubmit} className="flex gap-2 items-center">
              <input
                type="text"
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder={isBR ? 'Escreva sua avaliação...' : 'Write your review...'}
                className="flex-1 px-2.5 py-1.5 text-[11px] font-medium rounded-xl border-1.5 border-black outline-none bg-neutral-50 focus:bg-white transition-colors"
              />

              <button
                type="submit"
                disabled={isSubmittingReview || !reviewText.trim()}
                className="flex items-center justify-center gap-1 shrink-0 rounded-xl border-1.5 border-black bg-[#F26398] px-3 py-1.5 text-[11px] font-black text-white shadow-[1.5px_1.5px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] hover:bg-[#E04B83] transition-all cursor-pointer disabled:opacity-60"
              >
                {isSubmittingReview && <Loader2 size={12} className="animate-spin" />}
                <span>{existingReview ? (isBR ? 'Atualizar' : 'Update') : (isBR ? 'Enviar' : 'Submit')}</span>
              </button>
            </form>
          </div>
        </div>

        {/* PREFERENCES SECTION */}
        <div>
          <div className="mb-2 text-[11px] font-black uppercase tracking-wider text-neutral-600">
            {t.preferencesTitle}
          </div>
          <div className="space-y-2.5">
            {/* USER LOGIN & SESSION CARD */}
            <div className="rounded-2xl border-2.5 border-black bg-white p-3.5 shadow-[3px_3px_0px_#000000]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0 pr-2">
                  <div className="tucky-icon-chip tucky-icon-rose flex h-10 w-10 items-center justify-center rounded-xl border border-black bg-rose-100 shrink-0">
                    <DuotoneLogInIcon size={18} className="text-rose-800" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-black text-neutral-900">
                      {isBR ? 'Sair da Conta' : 'Sign Out'}
                    </div>
                    {userEmail ? (
                      <div className="text-[11px] font-bold text-neutral-600 truncate max-w-[190px] sm:max-w-[240px]">
                        {userEmail}
                      </div>
                    ) : (
                      <div className="text-[10px] text-neutral-500 font-semibold">
                        {isBR ? 'Desconectar deste dispositivo' : 'Disconnect from this device'}
                      </div>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await api.logout();
                    window.location.reload();
                  }}
                  className="flex items-center gap-1.5 rounded-xl border-2 border-black bg-rose-500 px-3 py-1.5 text-xs font-black text-white shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none hover:bg-rose-600 cursor-pointer shrink-0"
                >
                  <span>{isBR ? 'Sair' : 'Logout'}</span>
                </button>
              </div>
            </div>

            {/* ADMIN ACCESS CARD (ONLY VISIBLE TO VERIFIED ADMIN / SUPERADMIN) */}
            {isAdminOrSuper && (
              <div className="tucky-admin-card rounded-2xl border-2.5 border-black bg-[#F26398] p-3.5 shadow-[3px_3px_0px_#000000]">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0 pr-2">
                    <div className="tucky-admin-icon flex h-10 w-10 items-center justify-center rounded-xl border border-black bg-black text-[#F26398] shrink-0">
                      <DuotoneShieldIcon size={18} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-black text-black flex items-center gap-1.5">
                        Tucky Admin
                        <span className="tucky-admin-badge rounded-md bg-black px-1.5 py-0.5 text-[9px] font-extrabold text-[#F26398] uppercase">
                          {authUser?.role}
                        </span>
                      </div>
                      <div className="text-[10px] text-neutral-800 font-semibold truncate">
                        Painel de métricas, usuários e integridade
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenAdmin) {
                        onOpenAdmin();
                      } else {
                        window.history.pushState({}, '', '/admin');
                        window.location.href = '/admin';
                      }
                    }}
                    className="tucky-admin-btn flex items-center gap-1.5 rounded-xl border-2 border-black bg-white px-3 py-1.5 text-xs font-black text-black shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none hover:bg-neutral-50 cursor-pointer shrink-0"
                  >
                    <span>Acessar</span>
                    <ArrowRight size={13} />
                  </button>
                </div>
              </div>
            )}

            {/* USER LOCATION & LANGUAGE IDENTIFIER */}
            <div className="rounded-2xl border-2.5 border-black bg-white p-3 shadow-[3px_3px_0px_#000000]">
              <div className="flex items-center gap-3.5 mb-2.5">
                <div className="tucky-icon-chip tucky-icon-emerald flex h-8 w-8 items-center justify-center rounded-lg border border-black bg-emerald-100 shrink-0">
                  <DuotoneGlobeIcon size={17} className="text-emerald-700" />
                </div>
                <div className="text-xs font-black text-neutral-900">{t.languageRegion}</div>
              </div>

              {/* Language Switch Buttons */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setLocale('pt-BR');
                    onUpdateSettings({ locale: 'pt-BR', country: 'BR' });
                    onShowToast('Idioma alterado para Português');
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border-2 border-black py-2 text-xs font-black transition-all cursor-pointer ${
                    locale === 'pt-BR'
                      ? 'bg-[#F26398] text-white shadow-[1.5px_1.5px_0px_#000000]'
                      : 'bg-neutral-100 text-neutral-700 hover:bg-white'
                  }`}
                >
                  <span>Português</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setLocale('en-US');
                    onUpdateSettings({ locale: 'en-US', country: 'US' });
                    onShowToast('Language set to English');
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border-2 border-black py-2 text-xs font-black transition-all cursor-pointer ${
                    locale === 'en-US'
                      ? 'bg-[#F26398] text-white shadow-[1.5px_1.5px_0px_#000000]'
                      : 'bg-neutral-100 text-neutral-700 hover:bg-white'
                  }`}
                >
                  <span>English</span>
                </button>
              </div>
            </div>

            {/* Haptic Feedback */}
            <div className="flex items-center justify-between rounded-2xl border-2.5 border-black bg-white p-3.5 shadow-[3px_3px_0px_#000000]">
              <div className="flex items-center gap-3">
                <div className="tucky-icon-chip tucky-icon-amber flex h-10 w-10 items-center justify-center rounded-xl border border-black bg-pink-100 text-neutral-900">
                  <DuotoneSmartphoneIcon size={18} />
                </div>
                <div>
                  <div className="text-xs font-black text-neutral-900">{t.hapticFeedback}</div>
                  <div className="text-[10px] text-neutral-500 font-semibold">{t.hapticDesc}</div>
                </div>
              </div>
              <button
                onClick={handleToggleHaptic}
                className={`tucky-toggle-track relative h-7 w-12 rounded-full border-2 border-black transition-colors ${
                  settings.hapticFeedback ? 'bg-[#F26398] is-on' : 'bg-neutral-200'
                }`}
              >
                <span
                  className={`tucky-toggle-thumb absolute top-0.5 h-5 w-5 rounded-full border-2 border-black bg-white transition-transform ${
                    settings.hapticFeedback ? 'left-5' : 'left-0.5'
                  }`}
                />
              </button>
            </div>

            {/* New Link Reminders */}
            <div className="flex items-center justify-between rounded-2xl border-2.5 border-black bg-white p-3.5 shadow-[3px_3px_0px_#000000]">
              <div className="flex items-center gap-3">
                <div className="tucky-icon-chip tucky-icon-sky flex h-10 w-10 items-center justify-center rounded-xl border border-black bg-sky-100 text-neutral-900">
                  <DuotoneBellIcon size={18} />
                </div>
                <div>
                  <div className="text-xs font-black text-neutral-900">{t.reminders}</div>
                  <div className="text-[10px] text-neutral-500 font-semibold">
                    {isBR ? 'Convites gentis para planos de Hoje e Fim de semana' : 'Gentle invitations for Today & Weekend plans'}
                  </div>
                </div>
              </div>
              <button
                onClick={handleToggleReminders}
                className={`tucky-toggle-track relative h-7 w-12 rounded-full border-2 border-black transition-colors ${
                  settings.reminders ? 'bg-[#F26398] is-on' : 'bg-neutral-200'
                }`}
              >
                <span
                  className={`tucky-toggle-thumb absolute top-0.5 h-5 w-5 rounded-full border-2 border-black bg-white transition-transform ${
                    settings.reminders ? 'left-5' : 'left-0.5'
                  }`}
                />
              </button>
            </div>

            {/* Theme Toggle & Selector (Modo de Aparência) */}
            <div className="flex items-center justify-between rounded-2xl border-2.5 border-black bg-white p-3.5 shadow-[3px_3px_0px_#000000]">
              <div className="flex items-center gap-3">
                <div className="tucky-icon-chip tucky-icon-purple flex h-10 w-10 items-center justify-center rounded-xl border border-black bg-purple-100 text-neutral-900 shrink-0">
                  <DuotonePaletteIcon size={18} />
                </div>
                <div>
                  <div className="text-xs font-black text-neutral-900">{t.appearanceMode}</div>
                  <div className="text-[10px] text-neutral-500 font-semibold">
                    {settings.theme === 'cozy'
                      ? t.cozyPaper
                      : settings.theme === 'cozy-pink'
                      ? t.cozyPink
                      : (isBR ? 'White (Claro Moderno)' : 'White (Clean Light)')}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleToggleTheme}
                className="rounded-xl border-2 border-black bg-[#FADCE8] px-3 py-1.5 text-xs font-black text-neutral-900 shadow-[1.5px_1.5px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] hover:bg-neutral-100 cursor-pointer shrink-0"
                title={isBR ? 'Alternar tema' : 'Toggle theme'}
              >
                {settings.theme === 'cozy' ? 'Cozy' : settings.theme === 'cozy-pink' ? 'Pink 🩷' : 'White'}
              </button>
            </div>
          </div>
        </div>

        {/* YOUR TUCKY DATA SECTION matching Screenshot 1 */}
        <div>
          <div className="mb-2 text-[11px] font-black uppercase tracking-wider text-neutral-600">
            {t.yourTuckyDataTitle}
          </div>
          <div className="space-y-3">
            {/* Export Backup */}
            <button
              onClick={handleExportClick}
              className="flex w-full items-center justify-between rounded-2xl border-3 border-black bg-white p-4 shadow-[4px_4px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] hover:bg-neutral-50 transition-all text-left"
            >
              <div className="flex items-center gap-4">
                <DuotoneShareIcon size={24} className="text-neutral-900 shrink-0" />
                <div>
                  <div className="text-sm font-black text-neutral-900">{t.exportBackup}</div>
                  <div className="text-xs text-neutral-500 font-semibold mt-0.5">{t.exportBackupDesc}</div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {!settings.isPro && (
                  <Crown size={20} className="text-[#F26398] fill-[#F26398]" />
                )}
                <ChevronRight size={20} className="text-neutral-500 stroke-[2.5]" />
              </div>
            </button>

            {/* Restore from Backup */}
            <button
              onClick={handleRestoreClick}
              className="flex w-full items-center justify-between rounded-2xl border-3 border-black bg-white p-4 shadow-[4px_4px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] hover:bg-neutral-50 transition-all text-left"
            >
              <div className="flex items-center gap-4">
                <DuotoneUploadCloudIcon size={24} className="text-neutral-900 shrink-0" />
                <div>
                  <div className="text-sm font-black text-neutral-900">{t.restoreBackup}</div>
                  <div className="text-xs text-neutral-500 font-semibold mt-0.5">{t.restoreBackupDesc}</div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {!settings.isPro && (
                  <Crown size={20} className="text-[#F26398] fill-[#F26398]" />
                )}
                <ChevronRight size={20} className="text-neutral-500 stroke-[2.5]" />
              </div>
            </button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleBackupFileChange}
              accept=".json"
              className="hidden"
            />
          </div>
        </div>

        {/* IMPORT FROM OTHER APPS */}
        <div>
          <div className="mb-2 text-[11px] font-black uppercase tracking-wider text-neutral-600">
            {t.importOtherAppsTitle}
          </div>
          <div className="space-y-2.5">
            <button
              onClick={() => bookmarkInputRef.current?.click()}
              className="flex w-full items-center justify-between rounded-2xl border-2.5 border-black bg-white p-3.5 shadow-[3px_3px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] hover:bg-neutral-50"
            >
              <div className="flex items-center gap-3">
                <div className="tucky-icon-chip tucky-icon-orange flex h-10 w-10 items-center justify-center rounded-xl border border-black bg-orange-100 text-neutral-900">
                  <DuotoneFileCodeIcon size={18} />
                </div>
                <div className="text-left">
                  <div className="text-xs font-black text-neutral-900">{t.importBookmarks}</div>
                  <div className="text-[10px] text-neutral-500 font-semibold">{t.importBookmarksDesc}</div>
                </div>
              </div>
              <ChevronRight size={16} className="text-neutral-400" />
            </button>
            <input
              type="file"
              ref={bookmarkInputRef}
              onChange={handleBookmarkFileChange}
              accept=".html,.htm"
              className="hidden"
            />
          </div>
        </div>

        {/* SUPPORT */}
        <div>
          <div className="mb-2 text-[11px] font-black uppercase tracking-wider text-neutral-600">
            {t.supportTitle}
          </div>
          <div className="space-y-2.5">
            

            <button
              onClick={onOpenHowTo}
              className="flex w-full items-center justify-between rounded-2xl border-2.5 border-black bg-white p-3.5 shadow-[3px_3px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] hover:bg-neutral-50"
            >
              <div className="flex items-center gap-3">
                <div className="tucky-icon-chip tucky-icon-amber flex h-10 w-10 items-center justify-center rounded-xl border border-black bg-pink-100 text-neutral-900">
                  <DuotoneHelpCircleIcon size={18} />
                </div>
                <div className="text-left">
                  <div className="text-xs font-black text-neutral-900">{t.howTo}</div>
                  <div className="text-[10px] text-neutral-500 font-semibold">{t.howToDesc}</div>
                </div>
              </div>
              <ChevronRight size={16} className="text-neutral-400" />
            </button>

            <button
              onClick={onOpenFeedbackHistory}
              className="flex w-full items-center justify-between rounded-2xl border-2.5 border-black bg-white p-3.5 shadow-[3px_3px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] hover:bg-neutral-50"
            >
              <div className="flex items-center gap-3">
                <div className="tucky-icon-chip tucky-icon-teal flex h-10 w-10 items-center justify-center rounded-xl border border-black bg-teal-100 text-neutral-900">
                  <DuotoneMessageIcon size={18} />
                </div>
                <div className="text-left">
                  <div className="text-xs font-black text-neutral-900 flex items-center gap-2 flex-wrap">
                    {t.sendFeedback}
                    {unreadFeedbackCount > 0 && (
                      <span className="tucky-feedback-badge inline-flex items-center px-1.5 py-0.5 rounded-lg text-[9px] font-black bg-[#FFECCC] text-[#7A4B00] border border-pink-400 uppercase tracking-wider">
                        {unreadFeedbackCount} {locale === 'pt-BR' ? (unreadFeedbackCount === 1 ? 'resposta nova' : 'respostas novas') : (unreadFeedbackCount === 1 ? 'new reply' : 'new replies')}
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-neutral-500 font-semibold">{t.sendFeedbackDesc}</div>
                </div>
              </div>
              <ChevronRight size={16} className="text-neutral-400" />
            </button>

            <button
              type="button"
              onClick={() => openModerationModal('blocked')}
              className="flex w-full items-center justify-between rounded-2xl border-2.5 border-black bg-white p-3.5 shadow-[3px_3px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] hover:bg-neutral-50 cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="tucky-icon-chip tucky-icon-rose flex h-10 w-10 items-center justify-center rounded-xl border border-black bg-rose-100 text-rose-700 shrink-0">
                  <ShieldBan size={18} strokeWidth={2.3} />
                </div>
                <div className="text-left">
                  <div className="text-xs font-black text-neutral-900">
                    {isBR ? 'Bloqueados e denúncias' : 'Blocked & reports'}
                  </div>
                  <div className="text-[10px] text-neutral-500 font-semibold">
                    {isBR ? 'Gerencie usuários bloqueados e acompanhe denúncias' : 'Manage blocked users and view submitted reports'}
                  </div>
                </div>
              </div>
              <ChevronRight size={16} className="text-neutral-400" />
            </button>

            <button
              onClick={() => setActiveModal('privacy')}
              className="flex w-full items-center justify-between rounded-2xl border-2.5 border-black bg-white p-3.5 shadow-[3px_3px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] hover:bg-neutral-50"
            >
              <div className="flex items-center gap-3">
                <div className="tucky-icon-chip flex h-10 w-10 items-center justify-center rounded-xl border border-black bg-neutral-100 text-neutral-900">
                  <DuotoneShieldIcon size={18} />
                </div>
                <div className="text-left">
                  <div className="text-xs font-black text-neutral-900">{t.privacyPolicy}</div>
                  <div className="text-[10px] text-neutral-500 font-semibold">{t.privacyDesc}</div>
                </div>
              </div>
              <ChevronRight size={16} className="text-neutral-400" />
            </button>

            <button
              onClick={() => setActiveModal('terms')}
              className="flex w-full items-center justify-between rounded-2xl border-2.5 border-black bg-white p-3.5 shadow-[3px_3px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] hover:bg-neutral-50"
            >
              <div className="flex items-center gap-3">
                <div className="tucky-icon-chip flex h-10 w-10 items-center justify-center rounded-xl border border-black bg-neutral-100 text-neutral-900">
                  <DuotoneFileTextIcon size={18} />
                </div>
                <div className="text-left">
                  <div className="text-xs font-black text-neutral-900">{t.termsOfService}</div>
                  <div className="text-[10px] text-neutral-500 font-semibold">{t.termsDesc}</div>
                </div>
              </div>
              <ChevronRight size={16} className="text-neutral-400" />
            </button>
          </div>
        </div>

        {/* ACCOUNT */}
        <div>
          <div className="mb-2 text-[11px] font-black uppercase tracking-wider text-neutral-600">
            {t.accountTitle}
          </div>
          <button
            onClick={() => {
              if (window.confirm(t.confirmDeleteAll)) {
                onClearAllData();
              }
            }}
            className="tucky-danger-card flex w-full items-center justify-between rounded-2xl border-2.5 border-rose-500 bg-rose-50 p-3.5 shadow-[3px_3px_0px_#f43f5e] active:translate-x-[1px] active:translate-y-[1px] hover:bg-rose-100"
          >
            <div className="flex items-center gap-3">
              <div className="tucky-danger-icon flex h-10 w-10 items-center justify-center rounded-xl border border-rose-500 bg-white text-rose-600">
                <DuotoneTrashIcon size={18} />
              </div>
              <div className="text-left">
                <div className="text-xs font-black text-rose-700">{t.deleteAllData}</div>
                <div className="text-[10px] text-rose-500 font-semibold">{t.deleteAllDataDesc}</div>
              </div>
            </div>
          </button>
        </div>

        {/* Mascot & Version */}
        <div className="pt-4 text-center">
          <TuckyMascot size={64} className="mx-auto mb-2.5" withShadow />
          <p className="text-xs font-black text-neutral-800">{t.appName} - {t.appSubtitle}</p>
          <p className="text-[10px] font-semibold text-neutral-400 mt-0.5">{t.version}</p>
        </div>
      </div>

      {/* MODALS */}
      {/* Feedback modal */}
      {activeModal === 'feedback' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-3xl border-3 border-black bg-white p-5 shadow-[6px_6px_0px_#000000]">
            <h3 className="text-base font-black text-neutral-900 mb-2">{t.sendFeedback}</h3>
            <p className="text-xs text-neutral-600 mb-3">
              {isBR
                ? 'Ajude-nos a tornar o Tucky ainda melhor! Conte-nos o que você achou:'
                : 'Help us make Tucky even better! Tell us what you love or what we should add:'}
            </p>
            <textarea
              rows={4}
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              placeholder={t.feedbackPlaceholder}
              className="w-full rounded-xl border-2 border-black p-3 text-xs font-bold text-neutral-900 focus:outline-none focus:ring-2 focus:ring-black mb-3"
            />
            <div className="flex gap-2">
              <button
                onClick={() => setActiveModal(null)}
                className="flex-1 rounded-xl border-2 border-black py-2.5 text-xs font-bold text-neutral-700"
              >
                {t.cancel}
              </button>
              <button
                onClick={handleSendFeedback}
                className="flex-1 rounded-xl border-2 border-black bg-[#F26398] py-2.5 text-xs font-black text-white shadow-[2px_2px_0px_#000000]"
              >
                {isBR ? 'Enviar' : 'Send'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Privacy modal */}
      {activeModal === 'privacy' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="w-full max-w-md max-h-[80vh] overflow-y-auto rounded-3xl border-3 border-black bg-white p-5 shadow-[6px_6px_0px_#000000]">
            <h3 className="text-base font-black text-neutral-900 mb-2">{t.privacyPolicy}</h3>
            <div className="space-y-2 text-xs text-neutral-700 leading-relaxed font-medium">
              <p>
                {isBR
                  ? 'Sua privacidade é prioridade. O Tucky funciona com arquitetura local e segura.'
                  : 'Your privacy is paramount. Tucky is built with an offline-first, local-priority architecture.'}
              </p>
              <p>
                1. <strong>{isBR ? 'Propriedade dos Dados:' : 'Data Ownership:'}</strong>{' '}
                {isBR
                  ? 'Todos os links, coleções, tags e notas salvos pertencem unicamente a você.'
                  : 'All links, collections, tags, and notes you save belong exclusively to you.'}
              </p>
              <p>
                2. <strong>{isBR ? 'Sem Rastreamento:' : 'No Tracking:'}</strong>{' '}
                {isBR
                  ? 'Nunca vendemos seus dados ou exibimos anúncios invasivos.'
                  : 'We never sell your personal data or sell advertising profiles.'}
              </p>
              <p>
                3. <strong>{isBR ? 'Exportação Total:' : 'Full Export:'}</strong>{' '}
                {isBR
                  ? 'Exporte seus dados quando quiser em formato JSON padronizado.'
                  : 'You can export your data at any time in standard open JSON format.'}
              </p>
            </div>
            <button
              onClick={() => setActiveModal(null)}
              className="mt-4 w-full rounded-xl border-2 border-black bg-[#F26398] py-2.5 text-xs font-bold text-white"
            >
              {t.close}
            </button>
          </div>
        </div>
      )}

      {/* Terms modal */}
      {activeModal === 'terms' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="w-full max-w-md max-h-[80vh] overflow-y-auto rounded-3xl border-3 border-black bg-white p-5 shadow-[6px_6px_0px_#000000]">
            <h3 className="text-base font-black text-neutral-900 mb-2">{t.termsOfService}</h3>
            <div className="space-y-2 text-xs text-neutral-700 leading-relaxed font-medium">
              <p>
                {isBR
                  ? 'Ao usar o Tucky, você concorda em organizar e salvar favoritos de forma responsável.'
                  : 'By using Tucky, you agree to organize and bookmark links responsibly.'}
              </p>
              <p>
                {isBR
                  ? 'As ferramentas de pré-visualização são destinadas ao gerenciamento e referência pessoal.'
                  : 'Tucky provides link scraping and preview tools solely for personal indexing and reference.'}
              </p>
            </div>
            <button
              onClick={() => setActiveModal(null)}
              className="mt-4 w-full rounded-xl border-2 border-black bg-[#F26398] py-2.5 text-xs font-bold text-white"
            >
              {t.close}
            </button>
          </div>
        </div>
      )}

      {/* Moderation Mini-Tab Modal: Blocked Users & My Reports */}
      {activeModal === 'moderation' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs"
          onClick={() => setActiveModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[84vh] flex flex-col rounded-3xl border-3 border-[#4A1D2F] bg-[#FFF8FB] shadow-[6px_6px_0px_#4A1D2F] overflow-hidden"
          >
            <div className="flex items-center justify-between border-b-2 border-[#4A1D2F]/15 bg-[#FFE3EF] px-4 py-3.5">
              <div className="flex items-center gap-2">
                <ShieldBan size={18} className="text-[#4A1D2F]" strokeWidth={2.5} />
                <h3 className="text-sm font-black text-[#4A1D2F]">
                  {isBR ? 'Bloqueados e denúncias' : 'Blocked & reports'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#4A1D2F] bg-white text-[#4A1D2F] cursor-pointer"
                aria-label={t.close}
              >
                <X size={16} strokeWidth={2.6} />
              </button>
            </div>

            {/* Sub-Tabs */}
            <div className="grid grid-cols-2 gap-1.5 p-3 pb-2">
              <button
                type="button"
                onClick={() => setModerationTab('blocked')}
                className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-2xl border-2 text-xs font-black transition-all cursor-pointer ${
                  moderationTab === 'blocked'
                    ? 'border-[#4A1D2F] bg-[#F26398] text-white shadow-[2px_2px_0px_#4A1D2F]'
                    : 'border-[#4A1D2F]/20 bg-white text-[#7C475C]'
                }`}
              >
                <ShieldBan size={14} />
                <span>
                  {isBR ? `Bloqueados (${blockedUsers.length})` : `Blocked (${blockedUsers.length})`}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setModerationTab('reports')}
                className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-2xl border-2 text-xs font-black transition-all cursor-pointer ${
                  moderationTab === 'reports'
                    ? 'border-[#4A1D2F] bg-[#F26398] text-white shadow-[2px_2px_0px_#4A1D2F]'
                    : 'border-[#4A1D2F]/20 bg-white text-[#7C475C]'
                }`}
              >
                <Flag size={14} />
                <span>
                  {isBR ? `Denúncias (${myReports.length})` : `Reports (${myReports.length})`}
                </span>
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-3 pb-4 pt-1 space-y-2.5">
              {isLoadingModeration ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 size={22} className="animate-spin text-[#F26398]" />
                </div>
              ) : moderationTab === 'blocked' ? (
                blockedUsers.length === 0 ? (
                  <div className="rounded-2xl border-2 border-dashed border-[#4A1D2F]/20 bg-white p-6 text-center space-y-1">
                    <UserCheck size={24} className="mx-auto text-[#F26398]" />
                    <p className="text-xs font-black text-[#4A1D2F]">
                      {isBR ? 'Nenhum usuário bloqueado' : 'No blocked users'}
                    </p>
                    <p className="text-[11px] font-semibold text-[#7C475C]">
                      {isBR
                        ? 'Quando você bloquear alguém, ele aparecerá aqui para desbloquear se mudar de ideia.'
                        : 'Anyone you block will appear here so you can unblock them anytime.'}
                    </p>
                  </div>
                ) : (
                  blockedUsers.map((u) => (
                    <div
                      key={u.userId}
                      className="flex items-center justify-between gap-2.5 rounded-2xl border-2 border-[#4A1D2F] bg-white p-3 shadow-[2px_2px_0px_#4A1D2F]"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="h-10 w-10 rounded-full border-2 border-[#4A1D2F] bg-[#FFE3EF] overflow-hidden flex items-center justify-center shrink-0">
                          {u.avatarUrl ? (
                            <img
                              src={u.avatarUrl}
                              alt={u.name}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span className="text-sm font-black text-[#4A1D2F]">
                              {(u.name || 'U').charAt(0).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-xs font-black text-[#4A1D2F]">{u.name}</div>
                          <div className="truncate text-[10.5px] font-bold text-[#7C475C]">
                            {u.username ? `@${u.username.replace(/^@+/, '')}` : ''}
                            {u.username ? ' · ' : ''}
                            {new Date(u.blockedAt).toLocaleDateString(isBR ? 'pt-BR' : 'en-US')}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={unblockingUserId === u.userId}
                        onClick={() => handleUnblockUser(u)}
                        className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-xl border-2 border-[#4A1D2F] bg-[#FFE3EF] px-3 py-1.5 text-[11px] font-black text-[#4A1D2F] hover:bg-[#F26398] hover:text-white transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {unblockingUserId === u.userId ? (
                          <Loader2 size={13} className="animate-spin" />
                        ) : (
                          <UserCheck size={13} />
                        )}
                        <span>{isBR ? 'Desbloquear' : 'Unblock'}</span>
                      </button>
                    </div>
                  ))
                )
              ) : myReports.length === 0 ? (
                <div className="rounded-2xl border-2 border-dashed border-[#4A1D2F]/20 bg-white p-6 text-center space-y-1">
                  <Flag size={24} className="mx-auto text-[#F26398]" />
                  <p className="text-xs font-black text-[#4A1D2F]">
                    {isBR ? 'Nenhuma denúncia enviada' : 'No reports submitted'}
                  </p>
                  <p className="text-[11px] font-semibold text-[#7C475C]">
                    {isBR
                      ? 'Suas denúncias de segurança no Feed ficarão registradas aqui.'
                      : 'Safety reports you submit on the Feed will appear here.'}
                  </p>
                </div>
              ) : (
                myReports.map((rpt) => {
                  const typeLabel =
                    rpt.targetType === 'post'
                      ? isBR ? 'Publicação' : 'Post'
                      : rpt.targetType === 'comment'
                      ? isBR ? 'Comentário' : 'Comment'
                      : isBR ? 'Usuário' : 'User';
                  const statusLabel =
                    rpt.status === 'resolved'
                      ? isBR ? 'Revisada' : 'Reviewed'
                      : rpt.status === 'dismissed'
                      ? isBR ? 'Arquivada' : 'Closed'
                      : isBR ? 'Em análise' : 'Pending';
                  return (
                    <div
                      key={rpt.id}
                      className="rounded-2xl border-2 border-[#4A1D2F] bg-white p-3 shadow-[2px_2px_0px_#4A1D2F] space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-md border border-[#4A1D2F]/30 bg-[#FFE3EF] px-2 py-0.5 text-[10px] font-black text-[#4A1D2F] uppercase">
                          {typeLabel}
                        </span>
                        <span className="text-[10px] font-black text-[#E04382] uppercase">
                          {statusLabel}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-[#4A1D2F] leading-snug">{rpt.reason}</p>
                      <div className="text-[10px] font-semibold text-[#7C475C]">
                        {new Date(rpt.createdAt).toLocaleDateString(isBR ? 'pt-BR' : 'en-US')}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Moderation Mini-Tab Modal: Blocked Users & My Reports */}
      {activeModal === 'moderation' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs"
          onClick={() => setActiveModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[84vh] flex flex-col rounded-3xl border-3 border-[#4A1D2F] bg-[#FFF8FB] shadow-[6px_6px_0px_#4A1D2F] overflow-hidden"
          >
            <div className="flex items-center justify-between border-b-2 border-[#4A1D2F]/15 bg-[#FFE3EF] px-4 py-3.5">
              <div className="flex items-center gap-2">
                <ShieldBan size={18} className="text-[#4A1D2F]" strokeWidth={2.5} />
                <h3 className="text-sm font-black text-[#4A1D2F]">
                  {isBR ? 'Bloqueados e denúncias' : 'Blocked & reports'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#4A1D2F] bg-white text-[#4A1D2F] cursor-pointer"
                aria-label={t.close}
              >
                <X size={16} strokeWidth={2.6} />
              </button>
            </div>

            {/* Sub-Tabs */}
            <div className="grid grid-cols-2 gap-1.5 p-3 pb-2">
              <button
                type="button"
                onClick={() => setModerationTab('blocked')}
                className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-2xl border-2 text-xs font-black transition-all cursor-pointer ${
                  moderationTab === 'blocked'
                    ? 'border-[#4A1D2F] bg-[#F26398] text-white shadow-[2px_2px_0px_#4A1D2F]'
                    : 'border-[#4A1D2F]/20 bg-white text-[#7C475C]'
                }`}
              >
                <ShieldBan size={14} />
                <span>
                  {isBR ? `Bloqueados (${blockedUsers.length})` : `Blocked (${blockedUsers.length})`}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setModerationTab('reports')}
                className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-2xl border-2 text-xs font-black transition-all cursor-pointer ${
                  moderationTab === 'reports'
                    ? 'border-[#4A1D2F] bg-[#F26398] text-white shadow-[2px_2px_0px_#4A1D2F]'
                    : 'border-[#4A1D2F]/20 bg-white text-[#7C475C]'
                }`}
              >
                <Flag size={14} />
                <span>
                  {isBR ? `Denúncias (${myReports.length})` : `Reports (${myReports.length})`}
                </span>
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-3 pb-4 pt-1 space-y-2.5">
              {isLoadingModeration ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 size={22} className="animate-spin text-[#F26398]" />
                </div>
              ) : moderationTab === 'blocked' ? (
                blockedUsers.length === 0 ? (
                  <div className="rounded-2xl border-2 border-dashed border-[#4A1D2F]/20 bg-white p-6 text-center space-y-1">
                    <UserCheck size={24} className="mx-auto text-[#F26398]" />
                    <p className="text-xs font-black text-[#4A1D2F]">
                      {isBR ? 'Nenhum usuário bloqueado' : 'No blocked users'}
                    </p>
                    <p className="text-[11px] font-semibold text-[#7C475C]">
                      {isBR
                        ? 'Quando você bloquear alguém, ele aparecerá aqui para desbloquear se mudar de ideia.'
                        : 'Anyone you block will appear here so you can unblock them anytime.'}
                    </p>
                  </div>
                ) : (
                  blockedUsers.map((u) => (
                    <div
                      key={u.userId}
                      className="flex items-center justify-between gap-2.5 rounded-2xl border-2 border-[#4A1D2F] bg-white p-3 shadow-[2px_2px_0px_#4A1D2F]"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="h-10 w-10 rounded-full border-2 border-[#4A1D2F] bg-[#FFE3EF] overflow-hidden flex items-center justify-center shrink-0">
                          {u.avatarUrl ? (
                            <img
                              src={u.avatarUrl}
                              alt={u.name}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span className="text-sm font-black text-[#4A1D2F]">
                              {(u.name || 'U').charAt(0).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-xs font-black text-[#4A1D2F]">{u.name}</div>
                          <div className="truncate text-[10.5px] font-bold text-[#7C475C]">
                            {u.username ? `@${u.username.replace(/^@+/, '')}` : ''}
                            {u.username ? ' · ' : ''}
                            {new Date(u.blockedAt).toLocaleDateString(isBR ? 'pt-BR' : 'en-US')}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={unblockingUserId === u.userId}
                        onClick={() => handleUnblockUser(u)}
                        className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-xl border-2 border-[#4A1D2F] bg-[#FFE3EF] px-3 py-1.5 text-[11px] font-black text-[#4A1D2F] hover:bg-[#F26398] hover:text-white transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {unblockingUserId === u.userId ? (
                          <Loader2 size={13} className="animate-spin" />
                        ) : (
                          <UserCheck size={13} />
                        )}
                        <span>{isBR ? 'Desbloquear' : 'Unblock'}</span>
                      </button>
                    </div>
                  ))
                )
              ) : myReports.length === 0 ? (
                <div className="rounded-2xl border-2 border-dashed border-[#4A1D2F]/20 bg-white p-6 text-center space-y-1">
                  <Flag size={24} className="mx-auto text-[#F26398]" />
                  <p className="text-xs font-black text-[#4A1D2F]">
                    {isBR ? 'Nenhuma denúncia enviada' : 'No reports submitted'}
                  </p>
                  <p className="text-[11px] font-semibold text-[#7C475C]">
                    {isBR
                      ? 'Suas denúncias de segurança no Feed ficarão registradas aqui.'
                      : 'Safety reports you submit on the Feed will appear here.'}
                  </p>
                </div>
              ) : (
                myReports.map((rpt) => {
                  const typeLabel =
                    rpt.targetType === 'post'
                      ? isBR ? 'Publicação' : 'Post'
                      : rpt.targetType === 'comment'
                      ? isBR ? 'Comentário' : 'Comment'
                      : isBR ? 'Usuário' : 'User';
                  const statusLabel =
                    rpt.status === 'resolved'
                      ? isBR ? 'Revisada' : 'Reviewed'
                      : rpt.status === 'dismissed'
                      ? isBR ? 'Arquivada' : 'Closed'
                      : isBR ? 'Em análise' : 'Pending';
                  return (
                    <div
                      key={rpt.id}
                      className="rounded-2xl border-2 border-[#4A1D2F] bg-white p-3 shadow-[2px_2px_0px_#4A1D2F] space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-md border border-[#4A1D2F]/30 bg-[#FFE3EF] px-2 py-0.5 text-[10px] font-black text-[#4A1D2F] uppercase">
                          {typeLabel}
                        </span>
                        <span className="text-[10px] font-black text-[#E04382] uppercase">
                          {statusLabel}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-[#4A1D2F] leading-snug">{rpt.reason}</p>
                      <div className="text-[10px] font-semibold text-[#7C475C]">
                        {new Date(rpt.createdAt).toLocaleDateString(isBR ? 'pt-BR' : 'en-US')}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* GO PRO Feature Paywall Modal matching Screenshot 2 */}
      <GoProFeatureModal
        isOpen={isGoProModalOpen}
        onClose={() => setIsGoProModalOpen(false)}
        onShowPlans={() => {
          setIsGoProModalOpen(false);
          onOpenPremium();
        }}
      />

      {/* PWA Install & Download Modal */}
      <PWAInstallModal
        isOpen={isPWAInstallModalOpen}
        onClose={() => setIsPWAInstallModalOpen(false)}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        isIOS={isIOS}
        isInIframe={isInIframe}
        onInstall={install}
        isBR={isBR}
      />
    </div>
  );
};
