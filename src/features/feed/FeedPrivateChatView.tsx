import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  Disc3,
  ExternalLink,
  Flag,
  ImagePlus,
  Link2,
  Loader2,
  MoreHorizontal,
  Music2,
  Palette,
  Pause,
  Play,
  Plus,
  Search,
  Send,
  ShieldBan,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  ChatWallpaperId,
  PrivateChatAttachment,
  PrivateChatMessage,
  TuckyMusicTrack,
} from '../../types';
import { api } from '../../services/api';
import { compressImageFile } from '../../utils/shareUtils';
import { parseYouTubeUrl } from '../../utils/youtubeUtils';
import { YouTubePreviewCard } from './feedStyles';
import { ChatSoloMiniDisc, PROFILE_MUSIC_PRESETS } from '../../components/ProfileMiniDiscPlayer';
import {
  claimExclusiveAudio,
  releaseExclusiveAudio,
  stopAllTuckyAudio,
} from '../../utils/audioCoordinator';

interface FeedPrivateChatViewProps {
  friendId: string;
  currentUserId: string;
  isBR: boolean;
  onClose: () => void;
  onOpenProfile: (userId: string) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  incomingMessage?: { message: PrivateChatMessage; streakDays?: number } | null;
  incomingWallpaper?: { conversationId: string; wallpaperId: ChatWallpaperId } | null;
  onMessagesRead?: () => void;
}

interface WallpaperOption {
  id: ChatWallpaperId;
  labelPt: string;
  labelEn: string;
  style: React.CSSProperties;
}

const WALLPAPERS: WallpaperOption[] = [
  {
    id: 'hearts-cream',
    labelPt: 'Corações Creme',
    labelEn: 'Cream Hearts',
    style: {
      backgroundColor: '#FFF7F2',
      backgroundImage: `url("data:image/svg+xml,%3Csvg width='52' height='52' viewBox='0 0 52 52' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M16 14c-1.8-2.4-5.4-1.8-5.4 1.3 0 2.6 3.1 4.8 5.4 6.7 2.3-1.9 5.4-4.1 5.4-6.7 0-3.1-3.6-3.7-5.4-1.3z' fill='%23F7BED4' fill-opacity='0.48'/%3E%3Cpath d='M40 36c-1.2-1.6-3.6-1.2-3.6.9 0 1.7 2.1 3.2 3.6 4.5 1.5-1.3 3.6-2.8 3.6-4.5 0-2.1-2.4-2.5-3.6-.9z' fill='%23F26398' fill-opacity='0.24'/%3E%3C/svg%3E")`,
      backgroundSize: '52px 52px',
    },
  },
  {
    id: 'gingham-rose',
    labelPt: 'Xadrez Coquette',
    labelEn: 'Coquette Gingham',
    style: {
      backgroundColor: '#FFF6FA',
      backgroundImage:
        'linear-gradient(90deg, rgba(242,99,152,0.12) 50%, transparent 50%), linear-gradient(rgba(242,99,152,0.12) 50%, transparent 50%)',
      backgroundSize: '28px 28px',
    },
  },
  {
    id: 'petals-blush',
    labelPt: 'Pétalas Suaves',
    labelEn: 'Soft Petals',
    style: {
      backgroundColor: '#FFEBF3',
      backgroundImage: `radial-gradient(circle at 18px 18px, rgba(242,99,152,0.18) 4px, transparent 4.5px), radial-gradient(circle at 42px 42px, rgba(74,29,47,0.08) 2.5px, transparent 3px)`,
      backgroundSize: '56px 56px',
    },
  },
  {
    id: 'plaid-berry',
    labelPt: 'Linho Berry',
    labelEn: 'Berry Plaid',
    style: {
      backgroundColor: '#FFF2F7',
      backgroundImage:
        'repeating-linear-gradient(45deg, rgba(242,99,152,0.09) 0px, rgba(242,99,152,0.09) 2px, transparent 2px, transparent 18px), repeating-linear-gradient(-45deg, rgba(74,29,47,0.06) 0px, rgba(74,29,47,0.06) 2px, transparent 2px, transparent 18px)',
    },
  },
  {
    id: 'stars-milk',
    labelPt: 'Brilhos & Leite',
    labelEn: 'Milk Sparkles',
    style: {
      backgroundColor: '#FFFBF7',
      backgroundImage: `url("data:image/svg+xml,%3Csvg width='48' height='48' viewBox='0 0 48 48' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M24 10l1.8 4.2 4.2 1.8-4.2 1.8L24 22l-1.8-4.2L18 16l4.2-1.8z' fill='%23F26398' fill-opacity='0.28'/%3E%3C/svg%3E")`,
      backgroundSize: '48px 48px',
    },
  },
  {
    id: 'solid-rose',
    labelPt: 'Rosa Clássico',
    labelEn: 'Classic Rose',
    style: {
      backgroundColor: '#FADCE8',
    },
  },
];

const REPORT_REASONS_PT = [
  'Mensagens ofensivas ou assédio',
  'Spam ou link suspeito',
  'Conteúdo impróprio',
];

const REPORT_REASONS_EN = [
  'Harassment or offensive messages',
  'Spam or suspicious link',
  'Inappropriate content',
];

export const FeedPrivateChatView: React.FC<FeedPrivateChatViewProps> = ({
  friendId,
  currentUserId,
  isBR,
  onClose,
  onOpenProfile,
  onShowToast,
  incomingMessage,
  incomingWallpaper,
  onMessagesRead,
}) => {
  const [conversationId, setConversationId] = useState<string>('');
  const [wallpaperId, setWallpaperId] = useState<ChatWallpaperId>('hearts-cream');
  const [streakDays, setStreakDays] = useState<number>(0);
  const [friend, setFriend] = useState<{
    id: string;
    name: string;
    username?: string | null;
    avatarUrl?: string | null;
    isPro?: boolean;
  } | null>(null);
  const [messages, setMessages] = useState<PrivateChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [pendingAttachment, setPendingAttachment] = useState<PrivateChatAttachment | null>(null);
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkUrlInput, setLinkUrlInput] = useState('');

  const [menuOpen, setMenuOpen] = useState(false);
  const [showReportReasons, setShowReportReasons] = useState(false);
  const [showWallpaperPicker, setShowWallpaperPicker] = useState(false);

  const [showMusicPicker, setShowMusicPicker] = useState(false);
  const [tuckyTracks, setTuckyTracks] = useState<TuckyMusicTrack[]>([]);
  const [loadingTuckyTracks, setLoadingTuckyTracks] = useState(false);
  const [musicSearch, setMusicSearch] = useState('');
  const [previewTrackId, setPreviewTrackId] = useState<string | null>(null);
  const [activeChatDiscId, setActiveChatDiscId] = useState<string | null>(null);

  const menuRef = useRef<HTMLDivElement>(null);
  const listEndRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  const onCloseRef = useRef(onClose);
  const onShowToastRef = useRef(onShowToast);
  const onMessagesReadRef = useRef(onMessagesRead);
  onCloseRef.current = onClose;
  onShowToastRef.current = onShowToast;
  onMessagesReadRef.current = onMessagesRead;

  const loadChat = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await api.getPrivateMessages(friendId);
      setConversationId(data.conversation.id);
      setWallpaperId(data.conversation.wallpaperId || 'hearts-cream');
      setStreakDays(data.conversation.streakDays || 0);
      setFriend(data.friend);
      const rawMsgs = Array.isArray(data.messages) ? data.messages : [];
      const seenMsgIds = new Set<string>();
      setMessages(
        rawMsgs.filter((m) => {
          if (!m?.id || seenMsgIds.has(m.id)) return false;
          seenMsgIds.add(m.id);
          return true;
        })
      );
      onMessagesReadRef.current?.();
    } catch (err: any) {
      onShowToastRef.current(
        err?.message || (isBR ? 'Não foi possível abrir o chat.' : 'Could not open chat.'),
        'error'
      );
      onCloseRef.current();
    } finally {
      setIsLoading(false);
    }
  }, [friendId, isBR]);

  useEffect(() => {
    loadChat();
  }, [loadChat]);

  useEffect(() => {
    if (!incomingMessage?.message) return;
    const msg = incomingMessage.message;
    const belongsHere =
      (msg.senderId === friendId && msg.recipientId === currentUserId) ||
      (msg.senderId === currentUserId && msg.recipientId === friendId);
    if (!belongsHere) return;

    setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
    if (typeof incomingMessage.streakDays === 'number') {
      setStreakDays(incomingMessage.streakDays);
    }
    if (msg.senderId === friendId) {
      // Refresh read status quietly
      api
        .getPrivateMessages(friendId)
        .then(() => onMessagesReadRef.current?.())
        .catch(() => {});
    }
  }, [incomingMessage, friendId, currentUserId]);

  useEffect(() => {
    if (!incomingWallpaper || !conversationId) return;
    if (incomingWallpaper.conversationId === conversationId) {
      setWallpaperId(incomingWallpaper.wallpaperId);
    }
  }, [incomingWallpaper, conversationId]);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isLoading]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
        setShowReportReasons(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [menuOpen]);

  const activeWallpaper = useMemo(
    () => WALLPAPERS.find((w) => w.id === wallpaperId) || WALLPAPERS[0],
    [wallpaperId]
  );

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (isSending) return;
    const text = draft.trim();
    if (!text && !pendingAttachment) return;

    setIsSending(true);
    try {
      const res = await api.sendPrivateMessage(friendId, {
        content: text,
        attachment: pendingAttachment,
      });
      setMessages((prev) =>
        prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message]
      );
      setStreakDays(res.streakDays);
      setDraft('');
      setPendingAttachment(null);
      setShowAttachMenu(false);
      setShowLinkInput(false);
    } catch (err: any) {
      onShowToast(
        err?.message || (isBR ? 'Falha ao enviar mensagem.' : 'Failed to send message.'),
        'error'
      );
    } finally {
      setIsSending(false);
    }
  };

  const handlePickImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const { dataUrl } = await compressImageFile(file, 960, 0.82);
      setPendingAttachment({ type: 'image', url: dataUrl, title: 'Foto' });
      setShowAttachMenu(false);
      setShowLinkInput(false);
    } catch {
      onShowToast(isBR ? 'Erro ao carregar foto.' : 'Failed to load photo.', 'error');
    }
  };

  const handleConfirmLinkAttachment = () => {
    const raw = linkUrlInput.trim();
    if (!raw) return;
    const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    try {
      new URL(normalized);
      const yt = parseYouTubeUrl(normalized);
      setPendingAttachment({
        type: 'link',
        url: normalized,
        title: yt ? (isBR ? 'Vídeo no YouTube' : 'YouTube video') : normalized,
        imageUrl: yt ? yt.thumbnailUrl : undefined,
        isVideo: Boolean(yt),
      });
      setLinkUrlInput('');
      setShowLinkInput(false);
      setShowAttachMenu(false);
    } catch {
      onShowToast(isBR ? 'Link inválido.' : 'Invalid URL.', 'error');
    }
  };

  const previewTokenRef = useRef<number>(0);

  const stopPreviewAudio = useCallback(() => {
    const prevTok = previewTokenRef.current;
    previewTokenRef.current = 0;
    if (prevTok) releaseExclusiveAudio(prevTok);
    if (previewAudioRef.current) {
      try {
        previewAudioRef.current.onended = null;
        previewAudioRef.current.pause();
        previewAudioRef.current.removeAttribute('src');
      } catch {}
      previewAudioRef.current = null;
    }
    setPreviewTrackId(null);
  }, []);

  useEffect(() => {
    if (!showMusicPicker) {
      stopPreviewAudio();
      return;
    }
    let cancelled = false;
    setLoadingTuckyTracks(true);
    api
      .getTuckyMusicTracks()
      .then((list) => {
        if (!cancelled) setTuckyTracks(list);
      })
      .catch(() => {
        if (!cancelled) setTuckyTracks([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingTuckyTracks(false);
      });
    return () => {
      cancelled = true;
    };
  }, [showMusicPicker, stopPreviewAudio]);

  useEffect(() => {
    return () => {
      stopPreviewAudio();
      stopAllTuckyAudio();
    };
  }, [stopPreviewAudio]);

  const togglePreviewTrack = (track: TuckyMusicTrack) => {
    if (previewTrackId === track.id) {
      stopPreviewAudio();
      return;
    }
    stopPreviewAudio();
    const token = claimExclusiveAudio(stopPreviewAudio);
    previewTokenRef.current = token;
    const audio = new Audio(track.audioUrl);
    audio.crossOrigin = 'anonymous';
    audio.volume = 0.65;
    audio.onended = () => {
      if (previewTokenRef.current === token) {
        stopPreviewAudio();
      }
    };
    audio.onerror = () => {
      if (previewTokenRef.current === token) {
        stopPreviewAudio();
      }
    };
    previewAudioRef.current = audio;
    setPreviewTrackId(track.id);
    audio.play().catch(() => {
      if (previewTokenRef.current === token) {
        stopPreviewAudio();
      }
    });
  };

  const filteredTuckyTracks = useMemo(() => {
    const q = musicSearch.trim().toLowerCase();
    if (!q) return tuckyTracks;
    return tuckyTracks.filter(
      (t) => t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q)
    );
  }, [tuckyTracks, musicSearch]);

  const handleSelectWallpaper = async (id: ChatWallpaperId) => {
    setWallpaperId(id);
    setShowWallpaperPicker(false);
    try {
      await api.updatePrivateChatWallpaper(friendId, id);
      onShowToast(
        isBR ? 'Papel de parede atualizado!' : 'Wallpaper updated!',
        'success'
      );
    } catch {
      onShowToast(isBR ? 'Erro ao salvar papel de parede.' : 'Failed to save wallpaper.', 'error');
    }
  };

  const handleReportUser = async (reason: string) => {
    setMenuOpen(false);
    setShowReportReasons(false);
    try {
      await api.reportFeedContent({
        targetType: 'user',
        targetId: friendId,
        reason,
      });
      onShowToast(isBR ? 'Denúncia enviada com segurança.' : 'Report submitted.', 'success');
    } catch {
      onShowToast(isBR ? 'Erro ao enviar denúncia.' : 'Failed to submit report.', 'error');
    }
  };

  const handleBlockUser = async () => {
    setMenuOpen(false);
    try {
      await api.blockFeedUser(friendId);
      onShowToast(isBR ? 'Usuário bloqueado.' : 'User blocked.', 'info');
      onClose();
    } catch {
      onShowToast(isBR ? 'Erro ao bloquear usuário.' : 'Failed to block user.', 'error');
    }
  };

  const handleDisplay = friend?.username
    ? `@${friend.username.replace(/^@+/, '')}`
    : `@${(friend?.name || 'tucky').toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 14)}`;

  const groupedMessages = useMemo(() => {
    const groups: Array<{ dateLabel: string; items: PrivateChatMessage[] }> = [];
    for (const m of messages) {
      const d = new Date(m.createdAt);
      const label = Number.isFinite(d.getTime())
        ? d.toLocaleDateString(isBR ? 'pt-BR' : 'en-US', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })
        : '';
      const last = groups[groups.length - 1];
      if (!last || last.dateLabel !== label) {
        groups.push({ dateLabel: label, items: [m] });
      } else {
        last.items.push(m);
      }
    }
    return groups;
  }, [messages, isBR]);

  const formatTimeHM = (iso: string) => {
    try {
      return new Date(iso).toLocaleTimeString(isBR ? 'pt-BR' : 'en-US', {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 24 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-[108] flex flex-col bg-[#FADCE8]"
    >
      {/* Top Bar */}
      <header className="relative z-20 flex items-center justify-between gap-2 border-b-2 border-[#4A1D2F]/20 bg-[#FFF0F6] px-3 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-[#4A1D2F] bg-[#FFF8FB] text-[#4A1D2F] shadow-[2px_2px_0px_#4A1D2F] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-pointer"
            aria-label={isBR ? 'Voltar' : 'Back'}
          >
            <ArrowLeft size={20} strokeWidth={2.5} />
          </button>

          <button
            type="button"
            onClick={() => onOpenProfile(friendId)}
            className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
          >
            <div className="h-10 w-10 shrink-0 rounded-full border-2 border-[#4A1D2F] bg-[#FFE4EF] overflow-hidden flex items-center justify-center">
              {friend?.avatarUrl ? (
                <img
                  src={friend.avatarUrl}
                  alt={friend.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-xs font-black text-[#4A1D2F]">
                  {(friend?.name || 'A').charAt(0).toUpperCase()}
                </span>
              )}
            </div>

            <div className="min-w-0">
              <div className="truncate text-sm font-black text-[#4A1D2F] group-hover:underline">
                {friend?.name || '...'}
              </div>
              <div className="truncate text-[11px] font-extrabold text-[#E03A76] tabular-nums">
                {isBR
                  ? `Sequência de ${streakDays} ${streakDays === 1 ? 'dia' : 'dias'} · amizade`
                  : `${streakDays}-day streak · friendship`}
              </div>
            </div>
          </button>
        </div>

        {/* 3-Dots Dropdown Menu */}
        <div className="relative shrink-0" ref={menuRef}>
          <button
            type="button"
            onClick={() => {
              setMenuOpen((v) => !v);
              setShowReportReasons(false);
            }}
            className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#4A1D2F] bg-[#FFF8FB] text-[#4A1D2F] shadow-[2px_2px_0px_#4A1D2F] cursor-pointer"
            aria-label={isBR ? 'Opções da conversa' : 'Chat options'}
          >
            <MoreHorizontal size={19} strokeWidth={2.5} />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-12 z-40 w-60 rounded-2xl border-2.5 border-[#4A1D2F] bg-[#FFF8FB] p-1.5 shadow-[4px_4px_0px_#4A1D2F]">
              {!showReportReasons ? (
                <div className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setShowWallpaperPicker(true);
                    }}
                    className="flex w-full min-h-[42px] items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-black text-[#4A1D2F] hover:bg-[#FFEAF2] cursor-pointer"
                  >
                    <Palette size={15} className="text-[#F26398]" />
                    <span>{isBR ? 'Trocar papel de parede' : 'Change wallpaper'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowReportReasons(true)}
                    className="flex w-full min-h-[42px] items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-black text-[#4A1D2F] hover:bg-[#FFEAF2] cursor-pointer"
                  >
                    <Flag size={15} className="text-[#E04B83]" />
                    <span>{isBR ? 'Denunciar' : 'Report'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleBlockUser}
                    className="flex w-full min-h-[42px] items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-black text-rose-700 hover:bg-rose-50 cursor-pointer"
                  >
                    <ShieldBan size={15} />
                    <span>
                      {isBR ? `Bloquear ${handleDisplay}` : `Block ${handleDisplay}`}
                    </span>
                  </button>
                </div>
              ) : (
                <div className="p-1 space-y-1">
                  <div className="px-2 py-1 text-[11px] font-black text-[#7C475C]">
                    {isBR ? 'Motivo da denúncia' : 'Report reason'}
                  </div>
                  {(isBR ? REPORT_REASONS_PT : REPORT_REASONS_EN).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => handleReportUser(r)}
                      className="w-full rounded-xl px-2.5 py-2 text-left text-[11px] font-bold text-[#4A1D2F] hover:bg-rose-50 cursor-pointer"
                    >
                      {r}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Wallpaper Chat Canvas */}
      <div
        className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3"
        style={activeWallpaper.style}
      >
        {/* Top Privacy Pill */}
        <div className="flex justify-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#4A1D2F] bg-[#FFF8FB]/95 px-3.5 py-1 text-[11px] font-bold text-[#4A1D2F] shadow-[2px_2px_0px_#4A1D2F]">
            <ShieldCheck size={13} className="text-[#4A1D2F] shrink-0" />
            <span>
              {isBR
                ? 'Privado. Denuncie ou bloqueie pelo menu •••.'
                : 'Private. Report or block via ••• menu.'}
            </span>
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 size={24} className="animate-spin text-[#F26398]" />
          </div>
        ) : messages.length === 0 ? (
          <div className="mx-auto mt-8 max-w-xs rounded-3xl border-2 border-[#4A1D2F] bg-[#FFF8FB]/95 p-5 text-center shadow-[3px_3px_0px_#4A1D2F]">
            <p className="text-xs font-black text-[#4A1D2F]">
              {isBR
                ? `Mande um oi para ${friend?.name || 'seu amigo'}!`
                : `Say hi to ${friend?.name || 'your friend'}!`}
            </p>
            <p className="mt-1 text-[11px] font-semibold text-[#7C475C]">
              {isBR
                ? 'Conversas aqui são privadas entre amigos aceitos.'
                : 'Chats here are private between accepted friends.'}
            </p>
          </div>
        ) : (
          groupedMessages.map((group, groupIdx) => (
            <div key={`${group.dateLabel || 'day'}-${groupIdx}`} className="space-y-2.5">
              {group.dateLabel && (
                <div className="flex justify-center py-1">
                  <span className="rounded-full border-1.5 border-[#4A1D2F] bg-[#FFF8FB]/95 px-3 py-0.5 text-[10.5px] font-black text-[#7C475C] shadow-[1.5px_1.5px_0px_#4A1D2F]">
                    {group.dateLabel}
                  </span>
                </div>
              )}

              {group.items.map((m) => {
                const isMine = m.senderId === currentUserId;
                const ytAttachment =
                  m.attachment?.type === 'link' ? parseYouTubeUrl(m.attachment.url) : null;
                const inlineYt = !m.attachment ? parseYouTubeUrl(m.content) : null;
                const ytToRender = ytAttachment || inlineYt;

                const isSoloMusicOnly =
                  m.attachment?.type === 'music' && Boolean(m.attachment.music) && !m.content;

                return (
                  <div
                    key={m.id}
                    className={`flex items-end gap-2 ${isMine ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isMine && (
                      <div className="h-7 w-7 shrink-0 rounded-full border-1.5 border-[#4A1D2F] bg-[#FFE4EF] overflow-hidden flex items-center justify-center">
                        {friend?.avatarUrl ? (
                          <img
                            src={friend.avatarUrl}
                            alt={friend.name}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="text-[10px] font-black text-[#4A1D2F]">
                            {(friend?.name || 'A').charAt(0).toUpperCase()}
                          </span>
                        )}
                      </div>
                    )}

                    {isSoloMusicOnly && m.attachment?.music ? (
                      <div className={`flex flex-col ${isMine ? 'items-end' : 'items-start'} gap-1 py-1`}>
                        <ChatSoloMiniDisc
                          messageId={m.id}
                          music={m.attachment.music}
                          isMine={isMine}
                          isBR={isBR}
                          activePlayId={activeChatDiscId}
                          onActivePlayChange={setActiveChatDiscId}
                          onShowToast={onShowToast}
                        />
                        <span className="rounded-full bg-[#FFF8FB]/85 px-2 py-0.5 text-[9.5px] font-bold text-[#7C475C] tabular-nums shadow-2xs">
                          {formatTimeHM(m.createdAt)}
                        </span>
                      </div>
                    ) : (
                      <div
                        className={`max-w-[78%] space-y-1.5 rounded-2xl border-2 border-[#4A1D2F] px-3.5 py-2 shadow-[2px_2px_0px_#4A1D2F] ${
                          isMine
                            ? 'bg-[#FADCE8] text-[#4A1D2F] rounded-br-sm'
                            : 'bg-[#FFF8FB] text-[#4A1D2F] rounded-bl-sm'
                        }`}
                      >
                        {m.attachment?.type === 'music' && m.attachment.music && (
                          <div className="pt-0.5 pb-1">
                            <ChatSoloMiniDisc
                              messageId={m.id}
                              music={m.attachment.music}
                              isMine={isMine}
                              isBR={isBR}
                              activePlayId={activeChatDiscId}
                              onActivePlayChange={setActiveChatDiscId}
                              onShowToast={onShowToast}
                            />
                          </div>
                        )}

                        {m.attachment?.type === 'image' && (
                          <img
                            src={m.attachment.url}
                            alt={m.attachment.title || 'Foto'}
                            referrerPolicy="no-referrer"
                            className="max-h-56 w-full rounded-xl border border-[#4A1D2F]/40 object-cover"
                          />
                        )}

                        {ytToRender && (
                          <div className="w-60 sm:w-72 max-w-full">
                            <YouTubePreviewCard video={ytToRender} isBR={isBR} compact />
                          </div>
                        )}

                        {m.attachment?.type === 'link' && !ytToRender && (
                          <a
                            href={m.attachment.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 rounded-xl border border-[#4A1D2F]/40 bg-white/80 px-2.5 py-1.5 text-xs font-black text-[#4A1D2F] hover:underline"
                          >
                            <ExternalLink size={13} className="shrink-0" />
                            <span className="truncate">{m.attachment.title || m.attachment.url}</span>
                          </a>
                        )}

                        <div className="flex items-end gap-2">
                          {m.content && (
                            <p className="text-[13px] font-bold leading-snug break-words whitespace-pre-wrap">
                              {m.content}
                            </p>
                          )}
                          <span className="shrink-0 text-[10px] font-bold text-[#7C475C] tabular-nums">
                            {formatTimeHM(m.createdAt)}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))
        )}
        <div ref={listEndRef} />
      </div>

      {/* Attachment Tray or Pending Preview */}
      {(pendingAttachment || showAttachMenu || showLinkInput) && (
        <div className="border-t border-[#4A1D2F]/15 bg-[#FFF8FB] px-3.5 py-2.5 space-y-2">
          {pendingAttachment && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border-1.5 border-[#4A1D2F] bg-[#FFEAF2] px-3 py-2">
              <span className="truncate text-xs font-black text-[#4A1D2F]">
                {pendingAttachment.type === 'image'
                  ? isBR
                    ? 'Foto pronta para enviar'
                    : 'Photo ready to send'
                  : pendingAttachment.type === 'music' && pendingAttachment.music
                  ? `💽 MiniDisc: ${pendingAttachment.music.title}${
                      pendingAttachment.music.artist ? ` · ${pendingAttachment.music.artist}` : ''
                    }`
                  : pendingAttachment.title || pendingAttachment.url}
              </span>
              <button
                type="button"
                onClick={() => setPendingAttachment(null)}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white border border-[#4A1D2F] text-rose-600 cursor-pointer"
                aria-label={isBR ? 'Remover anexo' : 'Remove attachment'}
              >
                <X size={13} />
              </button>
            </div>
          )}

          {showAttachMenu && !showLinkInput && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                className="flex min-h-[40px] items-center gap-1.5 rounded-full border-2 border-[#4A1D2F] bg-[#FFF0F6] px-3.5 py-1.5 text-xs font-black text-[#4A1D2F] cursor-pointer"
              >
                <ImagePlus size={15} className="text-[#F26398]" />
                <span>{isBR ? 'Foto' : 'Photo'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowLinkInput(true)}
                className="flex min-h-[40px] items-center gap-1.5 rounded-full border-2 border-[#4A1D2F] bg-[#FFF0F6] px-3.5 py-1.5 text-xs font-black text-[#4A1D2F] cursor-pointer"
              >
                <Link2 size={15} className="text-[#F26398]" />
                <span>{isBR ? 'Link ou YouTube' : 'Link or YouTube'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMusicSearch('');
                  setShowMusicPicker(true);
                  setShowAttachMenu(false);
                }}
                className="flex min-h-[40px] items-center gap-1.5 rounded-full border-2 border-[#4A1D2F] bg-[#FFF0F6] px-3.5 py-1.5 text-xs font-black text-[#4A1D2F] cursor-pointer"
              >
                <Music2 size={15} className="text-[#F26398]" />
                <span>Tucky Music</span>
              </button>
            </div>
          )}

          {showLinkInput && (
            <div className="flex items-center gap-2">
              <input
                type="url"
                value={linkUrlInput}
                onChange={(e) => setLinkUrlInput(e.target.value)}
                placeholder="https://youtube.com/watch?v=..."
                className="flex-1 min-h-[40px] rounded-full border-2 border-[#4A1D2F] bg-white px-3.5 text-xs font-bold text-[#4A1D2F] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleConfirmLinkAttachment}
                className="min-h-[40px] rounded-full border-2 border-[#4A1D2F] bg-[#F26398] px-3.5 text-xs font-black text-white cursor-pointer"
              >
                {isBR ? 'Anexar' : 'Attach'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Bottom Input Bar */}
      <form
        onSubmit={handleSend}
        className="flex items-center gap-2 border-t-2 border-[#4A1D2F]/15 bg-[#FFF0F6] px-3 py-2.5"
      >
        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          onChange={handlePickImage}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => {
            setShowAttachMenu((v) => !v);
            setShowLinkInput(false);
          }}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-[#4A1D2F] bg-[#FFF8FB] text-[#4A1D2F] shadow-[2px_2px_0px_#4A1D2F] active:translate-x-[1px] active:translate-y-[1px] cursor-pointer"
          aria-label={isBR ? 'Anexar' : 'Attach'}
        >
          <Plus size={20} strokeWidth={2.5} />
        </button>

        <input
          type="text"
          maxLength={1000}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={isBR ? 'diga algo...' : 'say something...'}
          className="flex-1 min-h-[44px] rounded-full border-2 border-[#4A1D2F] bg-[#FFF8FB] px-4 text-sm font-medium text-[#4A1D2F] placeholder:text-[#A36D83] focus:outline-none"
        />

        <button
          type="submit"
          disabled={isSending || (!draft.trim() && !pendingAttachment)}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-[#4A1D2F] bg-[#F26398] text-white shadow-[2px_2px_0px_#4A1D2F] hover:bg-[#E04B83] active:translate-x-[1px] active:translate-y-[1px] disabled:opacity-45 cursor-pointer"
          aria-label={isBR ? 'Enviar mensagem' : 'Send message'}
        >
          {isSending ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
        </button>
      </form>

      {/* Wallpaper Picker Modal */}
      {showWallpaperPicker && (
        <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            onClick={() => setShowWallpaperPicker(false)}
            className="absolute inset-0 bg-black/45 backdrop-blur-xs"
          />
          <div className="relative w-full max-w-md rounded-t-3xl sm:rounded-3xl border-3 border-[#4A1D2F] bg-[#FFF8FB] p-5 shadow-[6px_6px_0px_#4A1D2F]">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-black text-[#4A1D2F]">
                {isBR ? 'Papel de parede da conversa' : 'Chat wallpaper'}
              </h2>
              <button
                type="button"
                onClick={() => setShowWallpaperPicker(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#4A1D2F] bg-white text-[#4A1D2F] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {WALLPAPERS.map((wp) => {
                const selected = wp.id === wallpaperId;
                return (
                  <button
                    key={wp.id}
                    type="button"
                    onClick={() => handleSelectWallpaper(wp.id)}
                    className={`group relative overflow-hidden rounded-2xl border-2 border-[#4A1D2F] text-left transition-transform active:scale-95 cursor-pointer ${
                      selected ? 'ring-2 ring-[#F26398] ring-offset-2 shadow-[2px_2px_0px_#4A1D2F]' : ''
                    }`}
                  >
                    <div className="h-20 w-full" style={wp.style} />
                    <div className="flex items-center justify-between bg-[#FFF8FB] px-2 py-1.5 border-t border-[#4A1D2F]/20">
                      <span className="truncate text-[10.5px] font-black text-[#4A1D2F]">
                        {isBR ? wp.labelPt : wp.labelEn}
                      </span>
                      {selected && <Check size={12} className="shrink-0 text-[#F26398]" strokeWidth={3} />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tucky Music Picker Modal */}
      {showMusicPicker && (
        <div className="fixed inset-0 z-[122] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            onClick={() => setShowMusicPicker(false)}
            className="absolute inset-0 bg-black/45 backdrop-blur-xs"
          />
          <div className="relative flex w-full max-w-md max-h-[85vh] flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl border-3 border-[#4A1D2F] bg-[#FFF8FB] shadow-[6px_6px_0px_#4A1D2F]">
            <div className="flex items-center justify-between border-b-2 border-[#4A1D2F]/15 bg-[#FFE3EF] px-4 py-3">
              <div className="flex items-center gap-2">
                <Disc3 size={18} className="text-[#4A1D2F]" />
                <h2 className="text-sm font-black text-[#4A1D2F]">
                  {isBR ? 'Enviar MiniDisc do Tucky Music' : 'Send Tucky Music MiniDisc'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowMusicPicker(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#4A1D2F] bg-white text-[#4A1D2F] cursor-pointer"
                aria-label={isBR ? 'Fechar' : 'Close'}
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              <div className="relative">
                <Search
                  size={14}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#7C475C]"
                />
                <input
                  type="text"
                  value={musicSearch}
                  onChange={(e) => setMusicSearch(e.target.value)}
                  placeholder={isBR ? 'Buscar música ou artista...' : 'Search song or artist...'}
                  className="w-full min-h-[42px] rounded-xl border-2 border-[#4A1D2F]/25 bg-white pl-9 pr-3 text-xs font-bold text-[#4A1D2F] placeholder:text-[#7C475C]/60 focus:border-[#F26398] focus:outline-none"
                />
              </div>

              {loadingTuckyTracks ? (
                <div className="flex items-center justify-center gap-2 py-8 text-xs font-bold text-[#7C475C]">
                  <Loader2 size={16} className="animate-spin text-[#F26398]" />
                  <span>{isBR ? 'Carregando Tucky Music...' : 'Loading Tucky Music...'}</span>
                </div>
              ) : filteredTuckyTracks.length > 0 ? (
                <div className="space-y-2">
                  {filteredTuckyTracks.map((t) => {
                    const isPrev = previewTrackId === t.id;
                    return (
                      <div
                        key={t.id}
                        onClick={() => {
                          stopPreviewAudio();
                          setPendingAttachment({
                            type: 'music',
                            title: t.title,
                            url: t.audioUrl,
                            music: {
                              sourceType: 'tucky_music',
                              trackId: t.id,
                              presetId: null,
                              title: t.title,
                              artist: t.artist,
                              audioUrl: t.audioUrl,
                              coverUrl: t.coverUrl || null,
                              startSec: t.defaultStartSec || 0,
                              durationSec: t.durationSec || 120,
                              accentColor: t.accentColor || '#F26398',
                            },
                          });
                          setShowMusicPicker(false);
                        }}
                        className="flex items-center gap-2.5 rounded-2xl border-2 border-[#4A1D2F]/15 bg-white p-2.5 hover:border-[#4A1D2F] hover:bg-[#FFE3EF]/60 transition-all cursor-pointer"
                      >
                        <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-[#4A1D2F]/20 bg-[#FFD6E8] flex items-center justify-center">
                          {t.coverUrl ? (
                            <img
                              src={t.coverUrl}
                              alt={t.title}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <Disc3 size={18} className="text-[#4A1D2F]/70" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="truncate text-xs font-black text-[#4A1D2F]">{t.title}</div>
                          <div className="truncate text-[10.5px] font-bold text-[#7C475C]">{t.artist}</div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            togglePreviewTrack(t);
                          }}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#4A1D2F]/30 bg-white text-[#4A1D2F] hover:bg-[#F26398] hover:text-white cursor-pointer"
                          aria-label={isPrev ? 'Pausar prévia' : 'Ouvir prévia'}
                        >
                          {isPrev ? (
                            <Pause size={13} fill="currentColor" />
                          ) : (
                            <Play size={13} fill="currentColor" className="ml-0.5" />
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-2xl border-2 border-dashed border-[#4A1D2F]/20 bg-white px-3 py-4 text-center text-[11px] font-bold text-[#7C475C]">
                  {isBR
                    ? 'Nenhuma música encontrada. Você também pode enviar um Tucky Tape abaixo!'
                    : 'No tracks found. You can also send a Tucky Tape below!'}
                </div>
              )}

              <div className="pt-1 space-y-1.5">
                <span className="block text-[10px] font-black uppercase tracking-wider text-[#7C475C]">
                  Tucky Tapes
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {PROFILE_MUSIC_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        stopPreviewAudio();
                        setPendingAttachment({
                          type: 'music',
                          title: p.title,
                          music: {
                            sourceType: 'preset',
                            trackId: null,
                            presetId: p.id,
                            title: p.title,
                            artist: p.artist,
                            audioUrl: null,
                            coverUrl: null,
                            startSec: 0,
                            durationSec: 120,
                            accentColor: p.accentColor,
                          },
                        });
                        setShowMusicPicker(false);
                      }}
                      className="flex items-center gap-2 rounded-2xl border-2 border-[#4A1D2F]/15 bg-white p-2 text-left hover:border-[#4A1D2F] hover:bg-[#FFE3EF]/60 cursor-pointer"
                    >
                      <span
                        className="h-8 w-8 rounded-lg border border-white shrink-0"
                        style={{ background: p.coverGradient }}
                      />
                      <div className="min-w-0">
                        <div className="truncate text-[11px] font-black text-[#4A1D2F]">{p.title}</div>
                        <div className="truncate text-[9.5px] font-bold text-[#7C475C]">{p.artist}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
};
