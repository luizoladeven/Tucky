import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  Heart,
  Loader2,
  MessageSquare,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { FeedNotification } from '../../types';
import { api } from '../../services/api';
import { formatRelativeTime } from './feedStyles';

interface FeedNotificationsViewProps {
  isOpen: boolean;
  isBR: boolean;
  onClose: () => void;
  onOpenProfile: (userId: string) => void;
  onOpenPost: (postId: string) => void;
  onOpenChat: (userId: string) => void;
  onUnreadCountChange: (count: number) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  refreshTrigger?: number;
}

type NotificationTab = 'all' | 'comments' | 'likes';

export const FeedNotificationsView: React.FC<FeedNotificationsViewProps> = ({
  isOpen,
  isBR,
  onClose,
  onOpenProfile,
  onOpenPost,
  onOpenChat,
  onUnreadCountChange,
  onShowToast,
  refreshTrigger = 0,
}) => {
  const [activeTab, setActiveTab] = useState<NotificationTab>('all');
  const [notifications, setNotifications] = useState<FeedNotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  const onUnreadCountChangeRef = React.useRef(onUnreadCountChange);
  const onShowToastRef = React.useRef(onShowToast);
  onUnreadCountChangeRef.current = onUnreadCountChange;
  onShowToastRef.current = onShowToast;

  const loadNotifications = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await api.getFeedNotifications(activeTab);
      const raw = Array.isArray(res.notifications) ? res.notifications : [];
      const seen = new Set<string>();
      setNotifications(
        raw.filter((n) => {
          if (!n?.id || seen.has(n.id)) return false;
          seen.add(n.id);
          return true;
        })
      );
      onUnreadCountChangeRef.current(res.unreadCount || 0);
    } catch (err: any) {
      onShowToastRef.current(
        err?.message || (isBR ? 'Erro ao carregar notificações.' : 'Failed to load notifications.'),
        'error'
      );
    } finally {
      setIsLoading(false);
    }
  }, [activeTab, isBR]);

  useEffect(() => {
    if (isOpen) {
      loadNotifications();
    }
  }, [isOpen, activeTab, refreshTrigger, loadNotifications]);

  const handleMarkAllRead = async () => {
    if (markingAll) return;
    setMarkingAll(true);
    try {
      await api.markAllFeedNotificationsRead();
      setNotifications((prev) =>
        prev.map((n) => (n.readAt ? n : { ...n, readAt: new Date().toISOString() }))
      );
      onUnreadCountChange(0);
      onShowToast(
        isBR ? 'Notificações marcadas como lidas.' : 'All notifications marked as read.',
        'success'
      );
    } catch {
      onShowToast(isBR ? 'Falha ao atualizar.' : 'Failed to update.', 'error');
    } finally {
      setMarkingAll(false);
    }
  };

  const handleAcceptRequest = async (n: FeedNotification, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!n.actor?.id || busyId) return;
    setBusyId(n.id);
    try {
      await api.acceptFriendRequest(n.actor.id);
      if (!n.readAt) {
        api.markFeedNotificationRead(n.id).catch(() => {});
      }
      setNotifications((prev) =>
        prev.map((item) =>
          item.id === n.id
            ? {
                ...item,
                friendshipStatus: 'accepted',
                readAt: item.readAt || new Date().toISOString(),
              }
            : item
        )
      );
      onShowToast(
        isBR
          ? `🫂 Agora você e ${n.actor.name} são amigos!`
          : `🫂 You and ${n.actor.name} are now friends!`,
        'success'
      );
    } catch (err: any) {
      onShowToast(err?.message || (isBR ? 'Erro ao aceitar.' : 'Failed to accept.'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeclineRequest = async (n: FeedNotification, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!n.actor?.id || busyId) return;
    setBusyId(n.id);
    try {
      await api.removeFriendship(n.actor.id);
      if (!n.readAt) {
        api.markFeedNotificationRead(n.id).catch(() => {});
      }
      setNotifications((prev) =>
        prev.map((item) =>
          item.id === n.id
            ? { ...item, friendshipStatus: 'none', readAt: item.readAt || new Date().toISOString() }
            : item
        )
      );
    } catch {
      onShowToast(isBR ? 'Erro ao recusar pedido.' : 'Failed to decline.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleNotificationTap = async (n: FeedNotification) => {
    if (!n.readAt) {
      api.markFeedNotificationRead(n.id).catch(() => {});
      setNotifications((prev) =>
        prev.map((item) => (item.id === n.id ? { ...item, readAt: new Date().toISOString() } : item))
      );
      onUnreadCountChange(Math.max(0, notifications.filter((x) => !x.readAt && x.id !== n.id).length));
    }

    if ((n.category === 'comment' || n.category === 'like') && n.postId) {
      onOpenPost(n.postId);
      return;
    }
    if (n.actor?.id) {
      onOpenProfile(n.actor.id);
    }
  };

  const { thisWeek, earlier } = useMemo(() => {
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    const now = Date.now();
    const w: FeedNotification[] = [];
    const e: FeedNotification[] = [];
    for (const item of notifications) {
      const ts = new Date(item.createdAt).getTime();
      if (Number.isFinite(ts) && now - ts <= sevenDaysMs) {
        w.push(item);
      } else {
        e.push(item);
      }
    }
    return { thisWeek: w, earlier: e };
  }, [notifications]);

  if (!isOpen) return null;

  const renderBadgeIcon = (n: FeedNotification) => {
    if (n.type === 'friend_accepted') {
      return (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-1.5 border-[#4A1D2F] bg-[#FFE4EF] text-[#4A1D2F]">
          <UserCheck size={16} strokeWidth={2.3} />
        </span>
      );
    }
    if (n.type === 'friend_request') {
      return (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-1.5 border-[#4A1D2F] bg-[#FFE4EF] text-[#4A1D2F]">
          <UserPlus size={16} strokeWidth={2.3} />
        </span>
      );
    }
    if (n.category === 'comment') {
      return (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-1.5 border-[#4A1D2F] bg-[#FFF0F6] text-[#4A1D2F]">
          <MessageSquare size={15} strokeWidth={2.3} />
        </span>
      );
    }
    return (
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-1.5 border-[#4A1D2F] bg-[#FFE4EF] text-[#E03A76]">
        <Heart size={15} className="fill-[#E03A76]" strokeWidth={2.3} />
      </span>
    );
  };

  const renderRow = (n: FeedNotification) => {
    const actorName = n.actor?.name || (isBR ? 'Alguém' : 'Someone');
    let bodyText = n.message;
    if (n.type === 'friend_accepted') {
      bodyText = isBR ? 'aceitou seu pedido de amizade' : 'accepted your friend request';
    } else if (n.type === 'friend_request') {
      bodyText = isBR ? 'enviou um pedido de amizade' : 'sent you a friend request';
    } else if (n.type === 'post_like') {
      bodyText = isBR ? 'curtiu sua publicação' : 'liked your post';
    } else if (n.type === 'comment_like') {
      bodyText = isBR ? 'curtiu seu comentário' : 'liked your comment';
    } else if (n.type === 'post_comment') {
      bodyText = n.message.startsWith(actorName)
        ? n.message.slice(actorName.length).trim()
        : isBR
        ? 'comentou na sua publicação'
        : 'commented on your post';
    }

    return (
      <div
        key={n.id}
        onClick={() => handleNotificationTap(n)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleNotificationTap(n);
          }
        }}
        className={`flex items-start gap-3 px-3.5 py-3 transition-colors cursor-pointer ${
          !n.readAt ? 'bg-[#FFEAF3]/65 hover:bg-[#FFE0EE]' : 'hover:bg-[#FFF0F6]'
        }`}
      >
        {renderBadgeIcon(n)}

        <div className="h-10 w-10 shrink-0 rounded-full border-1.5 border-[#4A1D2F] bg-[#FFE4EF] overflow-hidden flex items-center justify-center">
          {n.actor?.avatarUrl ? (
            <img
              src={n.actor.avatarUrl}
              alt={actorName}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="text-xs font-black text-[#4A1D2F]">
              {actorName.charAt(0).toUpperCase()}
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs sm:text-[13px] leading-snug text-[#4A1D2F]">
              <span className="font-black">{actorName}</span>{' '}
              <span className="font-semibold text-[#7C475C]">{bodyText}</span>
            </p>
            <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
              <span className="text-[11px] font-bold text-[#9C667C] tabular-nums">
                {formatRelativeTime(n.createdAt, isBR)}
              </span>
              {!n.readAt && (
                <span className="h-2.5 w-2.5 rounded-full bg-[#F26398] border border-[#4A1D2F]" />
              )}
            </div>
          </div>

          {n.type === 'friend_accepted' && n.actor?.id && (
            <div className="mt-2 flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-[#4A1D2F]/35 bg-[#FFE4EF] px-2.5 py-0.5 text-[11px] font-black text-[#4A1D2F]">
                <span aria-hidden="true">🫂</span>
                {isBR ? 'Amigo' : 'Friend'}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenChat(n.actor!.id);
                }}
                className="min-h-[30px] rounded-full border-1.5 border-[#4A1D2F] bg-[#F26398] px-3 py-0.5 text-[11px] font-black text-white shadow-[1.5px_1.5px_0px_#4A1D2F] cursor-pointer"
              >
                {isBR ? 'Enviar mensagem' : 'Message'}
              </button>
            </div>
          )}

          {n.type === 'friend_request' && n.friendshipStatus === 'pending_received' && (
            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                disabled={busyId === n.id}
                onClick={(e) => handleAcceptRequest(n, e)}
                className="min-h-[32px] rounded-full border-1.5 border-[#4A1D2F] bg-[#F26398] px-3.5 py-1 text-[11px] font-black text-white shadow-[1.5px_1.5px_0px_#4A1D2F] disabled:opacity-50 cursor-pointer"
              >
                {busyId === n.id ? '...' : isBR ? 'Aceitar' : 'Accept'}
              </button>
              <button
                type="button"
                disabled={busyId === n.id}
                onClick={(e) => handleDeclineRequest(n, e)}
                className="min-h-[32px] rounded-full border-1.5 border-[#4A1D2F] bg-white px-3 py-1 text-[11px] font-black text-[#4A1D2F] disabled:opacity-50 cursor-pointer"
              >
                {isBR ? 'Recusar' : 'Decline'}
              </button>
            </div>
          )}

          {n.type === 'friend_request' && n.friendshipStatus === 'accepted' && (
            <div className="mt-1.5">
              <span className="inline-flex items-center gap-1 rounded-full border border-[#4A1D2F]/30 bg-[#FFE4EF] px-2.5 py-0.5 text-[10.5px] font-black text-[#4A1D2F]">
                <span aria-hidden="true">🫂</span>
                {isBR ? 'Agora são amigos' : 'Friends now'}
              </span>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 24 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-[105] flex flex-col bg-[#FADCE8]"
    >
      {/* Top Header */}
      <header className="flex items-center justify-between gap-3 px-4 py-3.5 max-w-2xl w-full mx-auto">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#4A1D2F] bg-[#FFF8FB] text-[#4A1D2F] shadow-[2px_2px_0px_#4A1D2F] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-pointer"
            aria-label={isBR ? 'Voltar' : 'Back'}
          >
            <ArrowLeft size={20} strokeWidth={2.5} />
          </button>
          <h1 className="text-xl font-black tracking-tight text-[#4A1D2F]">
            {isBR ? 'Notificações' : 'Notifications'}
          </h1>
        </div>

        <button
          type="button"
          disabled={markingAll || notifications.every((n) => Boolean(n.readAt))}
          onClick={handleMarkAllRead}
          className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#4A1D2F] bg-[#FFF8FB] text-[#4A1D2F] shadow-[2px_2px_0px_#4A1D2F] hover:bg-[#FFEAF2] disabled:opacity-45 cursor-pointer"
          title={isBR ? 'Marcar tudo como lido' : 'Mark all as read'}
          aria-label={isBR ? 'Marcar tudo como lido' : 'Mark all as read'}
        >
          {markingAll ? <Loader2 size={18} className="animate-spin" /> : <Check size={19} strokeWidth={2.6} />}
        </button>
      </header>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-4 pb-10 max-w-2xl w-full mx-auto space-y-4">
        {/* Segmented Filter Tabs: Tudo | Comentários | Curtidas */}
        <div className="grid grid-cols-3 items-center rounded-full border-2.5 border-[#4A1D2F] bg-[#FFF8FB] p-1 shadow-[3px_3px_0px_#4A1D2F]">
          {(
            [
              { id: 'all', label: isBR ? 'Tudo' : 'All' },
              { id: 'comments', label: isBR ? 'Comentários' : 'Comments' },
              { id: 'likes', label: isBR ? 'Curtidas' : 'Likes' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[38px] rounded-full px-3 py-1.5 text-xs font-black transition-all cursor-pointer ${
                  active
                    ? 'bg-[#F26398] text-white shadow-[1.5px_1.5px_0px_#4A1D2F]'
                    : 'text-[#7C475C] hover:text-[#4A1D2F]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-16 gap-2 text-xs font-bold text-[#7C475C]">
            <Loader2 size={22} className="animate-spin text-[#F26398]" />
            <span>{isBR ? 'Carregando notificações...' : 'Loading notifications...'}</span>
          </div>
        ) : notifications.length === 0 ? (
          <div className="rounded-3xl border-2.5 border-[#4A1D2F] bg-[#FFF8FB] p-8 text-center shadow-[3px_3px_0px_#4A1D2F]">
            <p className="text-sm font-black text-[#4A1D2F]">
              {isBR ? 'Nenhuma notificação por aqui ainda' : 'No notifications here yet'}
            </p>
            <p className="mt-1 text-xs font-semibold text-[#7C475C]">
              {isBR
                ? 'Pedidos de amizade, curtidas e comentários aparecerão aqui em tempo real.'
                : 'Friend requests, likes, and comments will appear here in real time.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {thisWeek.length > 0 && (
              <section className="space-y-2">
                <div className="flex items-center gap-2.5 px-1">
                  <span className="inline-block rounded-full bg-[#FFF0F6] px-2.5 py-0.5 text-xs font-black text-[#4A1D2F] border border-[#4A1D2F]/20">
                    {isBR ? 'Esta semana' : 'This week'}
                  </span>
                  <span className="flex-1 border-b-2 border-dotted border-[#4A1D2F]/25" />
                </div>
                <div className="overflow-hidden rounded-3xl border-2.5 border-[#4A1D2F] bg-[#FFF8FB] shadow-[3px_3px_0px_#4A1D2F] divide-y divide-[#4A1D2F]/12">
                  {thisWeek.map(renderRow)}
                </div>
              </section>
            )}

            {earlier.length > 0 && (
              <section className="space-y-2">
                <div className="flex items-center gap-2.5 px-1">
                  <span className="inline-block rounded-full bg-[#FFF0F6] px-2.5 py-0.5 text-xs font-black text-[#4A1D2F] border border-[#4A1D2F]/20">
                    {isBR ? 'Antes' : 'Earlier'}
                  </span>
                  <span className="flex-1 border-b-2 border-dotted border-[#4A1D2F]/25" />
                </div>
                <div className="overflow-hidden rounded-3xl border-2.5 border-[#4A1D2F] bg-[#FFF8FB] shadow-[3px_3px_0px_#4A1D2F] divide-y divide-[#4A1D2F]/12">
                  {earlier.map(renderRow)}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
};
