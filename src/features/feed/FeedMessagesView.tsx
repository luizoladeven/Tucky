import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Hand,
  Loader2,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { PrivateConversationSummary } from '../../types';
import { api } from '../../services/api';
import { HandDrawnEarthIcon } from '../../components/DuotoneIcons';
import { formatRelativeTime } from './feedStyles';

interface FeedMessagesViewProps {
  isOpen: boolean;
  isBR: boolean;
  onClose: () => void;
  onOpenChat: (friendId: string) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  refreshTrigger?: number;
}

export const FeedMessagesView: React.FC<FeedMessagesViewProps> = ({
  isOpen,
  isBR,
  onClose,
  onOpenChat,
  onShowToast,
  refreshTrigger = 0,
}) => {
  const [conversations, setConversations] = useState<PrivateConversationSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const onShowToastRef = React.useRef(onShowToast);
  onShowToastRef.current = onShowToast;

  const loadConversations = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await api.getPrivateConversations();
      const raw = Array.isArray(res.conversations) ? res.conversations : [];
      const seenFriends = new Set<string>();
      setConversations(
        raw.filter((c) => {
          const fid = c?.friend?.id;
          if (!fid || seenFriends.has(fid)) return false;
          seenFriends.add(fid);
          return true;
        })
      );
    } catch (err: any) {
      onShowToastRef.current(
        err?.message || (isBR ? 'Erro ao carregar mensagens.' : 'Failed to load messages.'),
        'error'
      );
    } finally {
      setIsLoading(false);
    }
  }, [isBR]);

  useEffect(() => {
    if (isOpen) {
      loadConversations();
    }
  }, [isOpen, refreshTrigger, loadConversations]);

  if (!isOpen) return null;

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
            {isBR ? 'Mensagens' : 'Messages'}
          </h1>
        </div>

        <button
          type="button"
          onClick={onClose}
          title={isBR ? 'Encontrar amigos no Feed' : 'Find friends in Feed'}
          className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#4A1D2F] bg-[#F26398] text-white shadow-[2px_2px_0px_#4A1D2F] hover:bg-[#E04B83] active:translate-x-[1px] active:translate-y-[1px] cursor-pointer"
          aria-label={isBR ? 'Encontrar amigos' : 'Find friends'}
        >
          <UserPlus size={18} strokeWidth={2.4} />
        </button>
      </header>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-4 pb-10 max-w-2xl w-full mx-auto space-y-4">
        {/* Privacy Security Banner */}
        <div className="flex items-center gap-3 rounded-2xl border-2.5 border-[#4A1D2F] bg-[#FFF8FB] px-3.5 py-2.5 shadow-[3px_3px_0px_#4A1D2F]">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-1.5 border-[#4A1D2F] bg-[#FFE4EF] text-[#4A1D2F]">
            <ShieldCheck size={17} strokeWidth={2.3} />
          </span>
          <div className="min-w-0">
            <div className="text-xs font-black text-[#4A1D2F]">
              {isBR
                ? 'Só seus amigos podem te mandar mensagem'
                : 'Only your friends can message you'}
            </div>
            <div className="text-[11px] font-bold text-[#E03A76]">
              {isBR ? 'sem pedidos, sem estranhos' : 'no requests, no strangers'}
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-16 gap-2 text-xs font-bold text-[#7C475C]">
            <Loader2 size={22} className="animate-spin text-[#F26398]" />
            <span>{isBR ? 'Carregando conversas...' : 'Loading conversations...'}</span>
          </div>
        ) : conversations.length === 0 ? (
          <div className="rounded-3xl border-2.5 border-[#4A1D2F] bg-[#FFF8FB] p-8 text-center shadow-[3px_3px_0px_#4A1D2F]">
            <div className="mx-auto mb-3 flex justify-center">
              <HandDrawnEarthIcon size={54} />
            </div>
            <h2 className="text-sm font-black text-[#4A1D2F]">
              {isBR ? 'Nenhum amigo por aqui ainda' : 'No friends to chat with yet'}
            </h2>
            <p className="mt-1 text-xs font-semibold text-[#7C475C] max-w-xs mx-auto">
              {isBR
                ? 'Toque no perfil de alguém no Feed Global e envie uma solicitação de amizade. Assim que aceitar, o chat privado abre aqui.'
                : 'Open someone’s profile in the Global Feed and send a friend request. Once accepted, your private chat opens here.'}
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-3xl border-2.5 border-[#4A1D2F] bg-[#FFF8FB] shadow-[3px_3px_0px_#4A1D2F] divide-y divide-[#4A1D2F]/12">
            {conversations.map((conv) => {
              const handleStr = conv.friend.username
                ? `@${conv.friend.username.replace(/^@+/, '')}`
                : null;
              const timeSource = conv.lastMessageAt || conv.friendshipSince;

              return (
                <button
                  key={conv.friend.id}
                  type="button"
                  onClick={() => onOpenChat(conv.friend.id)}
                  className="flex w-full min-h-[68px] items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[#FFF0F6] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-12 w-12 shrink-0 rounded-full border-2 border-[#4A1D2F] bg-[#FFE4EF] overflow-hidden flex items-center justify-center">
                      {conv.friend.avatarUrl ? (
                        <img
                          src={conv.friend.avatarUrl}
                          alt={conv.friend.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="text-sm font-black text-[#4A1D2F]">
                          {(conv.friend.name || 'A').charAt(0).toUpperCase()}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-black text-[#4A1D2F]">
                          {conv.friend.name}
                        </span>
                        {handleStr && (
                          <span className="truncate text-[11px] font-bold text-[#9C667C]">
                            {handleStr}
                          </span>
                        )}
                      </div>
                      <p
                        className={`mt-0.5 truncate text-xs ${
                          conv.unreadCount > 0
                            ? 'font-black text-[#4A1D2F]'
                            : 'font-semibold text-[#7C475C]'
                        }`}
                      >
                        {conv.lastMessagePreview || (isBR ? 'diga oi' : 'say hi')}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    {timeSource && (
                      <span className="text-[11px] font-bold text-[#9C667C] tabular-nums">
                        {formatRelativeTime(timeSource, isBR)}
                      </span>
                    )}
                    {conv.unreadCount > 0 ? (
                      <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full border border-[#4A1D2F] bg-[#F26398] px-1 text-[10px] font-black text-white tabular-nums">
                        {conv.unreadCount}
                      </span>
                    ) : !conv.lastMessagePreview ? (
                      <Hand size={15} className="text-[#9C667C]" />
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </motion.div>
  );
};
