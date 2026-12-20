import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Bell,
  ChevronDown,
  MessageCircle,
  Plus,
  RefreshCw,
  Users,
} from 'lucide-react';
import { AnimatePresence } from 'framer-motion';
import {
  ChatWallpaperId,
  Collection,
  FeedAudience,
  FeedComment,
  FeedCommentSort,
  FeedDiscoveryTab,
  FeedPost,
  LinkItem,
  PrivateChatMessage,
  PublicUserProfile,
  StyledLinkAttachment,
  UserProfile,
} from '../../types';
import { api } from '../../services/api';
import { HandDrawnEarthIcon } from '../../components/DuotoneIcons';
import { FeedPostCard } from './FeedPostCard';
import {
  ComposerOriginRect,
  FeedComposerModal,
  FeedPostCreatePayload,
} from './FeedComposerModal';
import { FeedCommentsView } from './FeedCommentsView';
import { PublicProfileModal } from './PublicProfileModal';
import { FeedNotificationsView } from './FeedNotificationsView';
import { FeedMessagesView } from './FeedMessagesView';
import { FeedPrivateChatView } from './FeedPrivateChatView';

interface FeedModuleProps {
  isBR: boolean;
  currentUser: Partial<UserProfile> | null;
  collections: Collection[];
  links: LinkItem[];
  pendingFriendRequestsCount?: number;
  unreadNotificationsCount?: number;
  unreadMessagesCount?: number;
  onUnreadNotificationsChange?: (count: number) => void;
  onUnreadMessagesChange?: () => void;
  initialPostId?: string | null;
  onInitialPostConsumed?: () => void;
  initialNotificationsOpen?: boolean;
  onInitialNotificationsConsumed?: () => void;
  initialChatFriendId?: string | null;
  onInitialChatConsumed?: () => void;
  onActiveChatChange?: (friendId: string | null) => void;
  wsNotificationTick?: number;
  wsFriendshipTick?: number;
  wsIncomingChatMessage?: { message: PrivateChatMessage; streakDays?: number } | null;
  wsIncomingWallpaper?: { conversationId: string; wallpaperId: ChatWallpaperId } | null;
  onSubViewChange?: (isSubViewOpen: boolean) => void;
  onOpenStyledLink: (link: StyledLinkAttachment) => void;
  onSaveCollectionToMine?: (col: NonNullable<FeedPost['linkedCollection']>) => Promise<void>;
  onSavePostLinkToMine?: (link: StyledLinkAttachment) => Promise<void>;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const DISCOVERY_TABS: Array<{ id: FeedDiscoveryTab; labelPt: string; labelEn: string }> = [
  { id: 'for_you', labelPt: 'Para você', labelEn: 'For you' },
  { id: 'newest', labelPt: 'Mais Novos', labelEn: 'Newest' },
  { id: 'oldest', labelPt: 'Mais Antigos', labelEn: 'Oldest' },
  { id: 'trending', labelPt: 'Em Alta no Tucky', labelEn: 'Trending' },
];

export const FeedModule: React.FC<FeedModuleProps> = ({
  isBR,
  currentUser,
  collections,
  links,
  pendingFriendRequestsCount = 0,
  unreadNotificationsCount = 0,
  unreadMessagesCount = 0,
  onUnreadNotificationsChange,
  onUnreadMessagesChange,
  initialPostId,
  onInitialPostConsumed,
  initialNotificationsOpen = false,
  onInitialNotificationsConsumed,
  initialChatFriendId = null,
  onInitialChatConsumed,
  onActiveChatChange,
  wsNotificationTick = 0,
  wsFriendshipTick = 0,
  wsIncomingChatMessage = null,
  wsIncomingWallpaper = null,
  onSubViewChange,
  onOpenStyledLink,
  onSaveCollectionToMine,
  onSavePostLinkToMine,
  onShowToast,
}) => {
  const [discoveryTab, setDiscoveryTab] = useState<FeedDiscoveryTab>('for_you');
  const [audience, setAudience] = useState<FeedAudience>('everyone');
  const [showAudienceMenu, setShowAudienceMenu] = useState(false);
  const [showSortMenu, setShowSortMenu] = useState(false);

  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [composerOrigin, setComposerOrigin] = useState<ComposerOriginRect | null>(null);

  // Dedicated Comments Thread Screen
  const [activeCommentPost, setActiveCommentPost] = useState<FeedPost | null>(null);
  const [commentsList, setCommentsList] = useState<FeedComment[]>([]);
  const [isLoadingComments, setIsLoadingComments] = useState(false);
  const [commentSort, setCommentSort] = useState<FeedCommentSort>('oldest');

  // Notifications, Messages List & Private Chat Screens
  const [showNotifications, setShowNotifications] = useState(false);
  const [showMessages, setShowMessages] = useState(false);
  const [activeChatFriendId, setActiveChatFriendId] = useState<string | null>(null);

  // Public Profile Modal
  const [profileUserId, setProfileUserId] = useState<string | null>(null);
  const [publicProfile, setPublicProfile] = useState<PublicUserProfile | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);

  const audienceMenuRef = useRef<HTMLDivElement>(null);
  const sortMenuRef = useRef<HTMLDivElement>(null);
  const quickShareBarRef = useRef<HTMLDivElement>(null);

  // Scroll-aware video autoplay & near-viewport preload coordinator
  const [activeVideoPostId, setActiveVideoPostId] = useState<string | null>(null);
  const [nearVideoPostIds, setNearVideoPostIds] = useState<Set<string>>(() => new Set());
  const videoElementsRef = useRef<Map<string, HTMLElement>>(new Map());
  const videoRatiosRef = useRef<Map<string, number>>(new Map());
  const videoObserverRef = useRef<IntersectionObserver | null>(null);
  const preloadObserverRef = useRef<IntersectionObserver | null>(null);

  const anyOverlayOpen =
    isComposerOpen ||
    Boolean(activeCommentPost) ||
    showNotifications ||
    showMessages ||
    Boolean(activeChatFriendId) ||
    Boolean(profileUserId);

  const recomputeActiveVideo = useCallback(() => {
    let bestId: string | null = null;
    let bestRatio = 0.5;
    for (const [postId, ratio] of videoRatiosRef.current.entries()) {
      if (ratio >= bestRatio) {
        bestRatio = ratio;
        bestId = postId;
      }
    }
    setActiveVideoPostId(bestId);
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = (entry.target as HTMLElement).dataset.videoPostId;
          if (!id) continue;
          if (entry.isIntersecting) {
            videoRatiosRef.current.set(id, entry.intersectionRatio);
          } else {
            videoRatiosRef.current.set(id, 0);
          }
        }
        recomputeActiveVideo();
      },
      { threshold: [0, 0.25, 0.5, 0.65, 0.85, 1] }
    );
    videoObserverRef.current = observer;

    const preloadObs = new IntersectionObserver(
      (entries) => {
        setNearVideoPostIds((prev) => {
          let changed = false;
          const next = new Set(prev);
          for (const entry of entries) {
            const id = (entry.target as HTMLElement).dataset.videoPostId;
            if (!id) continue;
            if (entry.isIntersecting && !next.has(id)) {
              next.add(id);
              changed = true;
            } else if (!entry.isIntersecting && next.has(id)) {
              next.delete(id);
              changed = true;
            }
          }
          return changed ? next : prev;
        });
      },
      { rootMargin: '450px 0px', threshold: 0 }
    );
    preloadObserverRef.current = preloadObs;

    for (const [, el] of videoElementsRef.current.entries()) {
      if (el.dataset.videoPostId) {
        observer.observe(el);
        preloadObs.observe(el);
      }
    }

    return () => {
      observer.disconnect();
      preloadObs.disconnect();
      videoObserverRef.current = null;
      preloadObserverRef.current = null;
    };
  }, [posts, recomputeActiveVideo]);

  const registerVideoPostRef = useCallback((postId: string, el: HTMLElement | null) => {
    const prev = videoElementsRef.current.get(postId);
    if (prev && prev !== el) {
      videoObserverRef.current?.unobserve(prev);
      preloadObserverRef.current?.unobserve(prev);
    }
    if (el && el.dataset.videoPostId) {
      videoElementsRef.current.set(postId, el);
      videoObserverRef.current?.observe(el);
      preloadObserverRef.current?.observe(el);
    } else {
      videoElementsRef.current.delete(postId);
      videoRatiosRef.current.delete(postId);
    }
  }, []);

  const openComposerFromTrigger = (target?: HTMLElement | null) => {
    const el = quickShareBarRef.current || target || null;
    if (el) {
      const rect = el.getBoundingClientRect();
      setComposerOrigin({
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      });
    } else {
      setComposerOrigin(null);
    }
    setIsComposerOpen(true);
  };

  useEffect(() => {
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (audienceMenuRef.current && !audienceMenuRef.current.contains(e.target as Node)) {
        setShowAudienceMenu(false);
      }
      if (sortMenuRef.current && !sortMenuRef.current.contains(e.target as Node)) {
        setShowSortMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, []);

  const loadFeed = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const res = await api.getFeedPosts({
        tab: discoveryTab,
        audience,
      });
      const list = Array.isArray(res.posts) ? res.posts : [];
      const seen = new Set<string>();
      setPosts(
        list.filter((p) => {
          if (!p?.id || seen.has(p.id)) return false;
          seen.add(p.id);
          return true;
        })
      );
    } catch (err: any) {
      setLoadError(err?.message || (isBR ? 'Erro ao carregar o Feed.' : 'Failed to load Feed.'));
    } finally {
      setIsLoading(false);
    }
  }, [discoveryTab, audience, isBR]);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  const onActiveChatChangeRef = useRef(onActiveChatChange);
  const onInitialNotificationsConsumedRef = useRef(onInitialNotificationsConsumed);
  const onInitialChatConsumedRef = useRef(onInitialChatConsumed);
  onActiveChatChangeRef.current = onActiveChatChange;
  onInitialNotificationsConsumedRef.current = onInitialNotificationsConsumed;
  onInitialChatConsumedRef.current = onInitialChatConsumed;

  useEffect(() => {
    onSubViewChange?.(
      Boolean(activeCommentPost || showNotifications || showMessages || activeChatFriendId)
    );
    return () => onSubViewChange?.(false);
  }, [activeCommentPost, showNotifications, showMessages, activeChatFriendId, onSubViewChange]);

  useEffect(() => {
    onActiveChatChangeRef.current?.(activeChatFriendId);
    return () => onActiveChatChangeRef.current?.(null);
  }, [activeChatFriendId]);

  useEffect(() => {
    if (!initialNotificationsOpen) return;
    setShowNotifications(true);
    setShowMessages(false);
    setActiveChatFriendId(null);
    onInitialNotificationsConsumedRef.current?.();
  }, [initialNotificationsOpen]);

  useEffect(() => {
    if (!initialChatFriendId) return;
    setActiveChatFriendId(initialChatFriendId);
    setShowNotifications(false);
    setShowMessages(false);
    setProfileUserId(null);
    onInitialChatConsumedRef.current?.();
  }, [initialChatFriendId]);

  useEffect(() => {
    if (!wsFriendshipTick) return;
    if (audience === 'friends') {
      loadFeed();
    }
    if (profileUserId) {
      api
        .getPublicUserProfile(profileUserId)
        .then((p) => setPublicProfile(p))
        .catch(() => {});
    }
  }, [wsFriendshipTick]);

  useEffect(() => {
    if (!initialPostId) return;
    let active = true;
    const targetId = initialPostId;
    onInitialPostConsumed?.();
    api
      .getFeedPostById(targetId)
      .then((fetched) => {
        if (!active || !fetched) return;
        setShowNotifications(false);
        setShowMessages(false);
        setActiveChatFriendId(null);
        setActiveCommentPost(fetched);
        loadComments(fetched.id, commentSort);
      })
      .catch(() => {
        if (active) {
          onShowToast(isBR ? 'Post não encontrado.' : 'Post not found.', 'error');
        }
      });
    return () => {
      active = false;
    };
  }, [initialPostId]);

  const loadComments = useCallback(
    async (postId: string, sort: FeedCommentSort) => {
      setIsLoadingComments(true);
      try {
        const list = await api.getFeedComments(postId, sort);
        const safe = Array.isArray(list) ? list : [];
        const seen = new Set<string>();
        setCommentsList(
          safe.filter((c) => {
            if (!c?.id || seen.has(c.id)) return false;
            seen.add(c.id);
            return true;
          })
        );
      } catch {
        setCommentsList([]);
      } finally {
        setIsLoadingComments(false);
      }
    },
    []
  );

  const handleOpenComments = (post: FeedPost) => {
    setActiveCommentPost(post);
    loadComments(post.id, commentSort);
  };

  const handleChangeCommentSort = (nextSort: FeedCommentSort) => {
    setCommentSort(nextSort);
    if (activeCommentPost) {
      loadComments(activeCommentPost.id, nextSort);
    }
  };

  const handlePublishPost = async (payload: FeedPostCreatePayload) => {
    const created = await api.createFeedPost(payload);
    setPosts((prev) => [created, ...prev.filter((p) => p.id !== created.id)]);
    onShowToast(
      isBR ? 'Publicação enviada para o Feed Global!' : 'Published to Global Feed!'
    );
  };

  const handleTogglePostLike = async (post: FeedPost) => {
    const optimisticLiked = !post.isLiked;
    const delta = optimisticLiked ? 1 : -1;
    const applyUpdate = (p: FeedPost) =>
      p.id === post.id
        ? {
            ...p,
            isLiked: optimisticLiked,
            likesCount: Math.max(0, p.likesCount + delta),
          }
        : p;

    setPosts((prev) => prev.map(applyUpdate));
    if (activeCommentPost?.id === post.id) {
      setActiveCommentPost((prev) => (prev ? applyUpdate(prev) : prev));
    }
    if (publicProfile) {
      setPublicProfile((prev) =>
        prev ? { ...prev, posts: prev.posts.map(applyUpdate) } : prev
      );
    }

    try {
      const res = await api.toggleFeedPostLike(post.id);
      const syncServer = (p: FeedPost) =>
        p.id === post.id
          ? { ...p, isLiked: res.liked, likesCount: res.likesCount }
          : p;
      setPosts((prev) => prev.map(syncServer));
      if (activeCommentPost?.id === post.id) {
        setActiveCommentPost((prev) => (prev ? syncServer(prev) : prev));
      }
    } catch {
      // Revert on failure
      setPosts((prev) => prev.map((p) => (p.id === post.id ? post : p)));
    }
  };

  const handleTogglePostSave = async (post: FeedPost) => {
    const nextSaved = !post.isSaved;
    setPosts((prev) =>
      prev.map((p) => (p.id === post.id ? { ...p, isSaved: nextSaved } : p))
    );
    if (activeCommentPost?.id === post.id) {
      setActiveCommentPost((prev) => (prev ? { ...prev, isSaved: nextSaved } : prev));
    }
    try {
      await api.toggleFeedPostSave(post.id);
      if (nextSaved && post.styledLink && onSavePostLinkToMine) {
        await onSavePostLinkToMine(post.styledLink).catch(() => {});
      }
      onShowToast(
        nextSaved
          ? isBR
            ? 'Post salvo no seu Tucky!'
            : 'Post saved!'
          : isBR
          ? 'Removido dos salvos.'
          : 'Removed from saved.'
      );
    } catch {
      setPosts((prev) =>
        prev.map((p) => (p.id === post.id ? { ...p, isSaved: !nextSaved } : p))
      );
    }
  };

  const handleVotePoll = async (post: FeedPost, optionId: string) => {
    try {
      const updatedPoll = await api.voteFeedPoll(post.id, optionId);
      setPosts((prev) =>
        prev.map((p) => (p.id === post.id ? { ...p, poll: updatedPoll } : p))
      );
      if (activeCommentPost?.id === post.id) {
        setActiveCommentPost((prev) => (prev ? { ...prev, poll: updatedPoll } : prev));
      }
    } catch {
      onShowToast(isBR ? 'Erro ao registrar voto.' : 'Failed to vote.', 'error');
    }
  };

  const handleReportPost = async (post: FeedPost, reason: string) => {
    try {
      await api.reportFeedContent({
        targetType: 'post',
        targetId: post.id,
        reason,
      });
      onShowToast(
        isBR
          ? 'Denúncia enviada. Obrigado por ajudar a manter o Tucky seguro.'
          : 'Report submitted.'
      );
    } catch {
      onShowToast(isBR ? 'Erro ao enviar denúncia.' : 'Failed to report.', 'error');
    }
  };

  const handleBlockUser = async (userId: string, username?: string | null) => {
    try {
      await api.blockFeedUser(userId);
      setPosts((prev) => prev.filter((p) => p.userId !== userId));
      setCommentsList((prev) => prev.filter((c) => c.userId !== userId));
      if (activeCommentPost?.userId === userId) {
        setActiveCommentPost(null);
      }
      if (profileUserId === userId) {
        setProfileUserId(null);
        setPublicProfile(null);
      }
      onShowToast(
        isBR
          ? `Usuário ${username ? `@${username.replace(/^@+/, '')}` : ''} bloqueado.`
          : 'User blocked.'
      );
    } catch {
      onShowToast(isBR ? 'Erro ao bloquear usuário.' : 'Failed to block user.', 'error');
    }
  };

  const handleDeletePost = async (post: FeedPost) => {
    try {
      await api.deleteFeedPost(post.id);
      setPosts((prev) => prev.filter((p) => p.id !== post.id));
      if (activeCommentPost?.id === post.id) {
        setActiveCommentPost(null);
      }
      onShowToast(isBR ? 'Publicação removida.' : 'Post deleted.');
    } catch {
      onShowToast(isBR ? 'Erro ao remover publicação.' : 'Failed to delete post.', 'error');
    }
  };

  const handleTogglePinPost = async (post: FeedPost) => {
    try {
      const res = await api.togglePinFeedPost(post.id);
      setPosts((prev) =>
        prev.map((p) => {
          if (p.id === post.id) return { ...p, isPinned: res.isPinned };
          return res.isPinned ? { ...p, isPinned: false } : p;
        })
      );
      onShowToast(
        res.isPinned
          ? isBR
            ? 'Publicação fixada no seu perfil!'
            : 'Pinned to your profile!'
          : isBR
          ? 'Publicação desafixada.'
          : 'Unpinned from profile.'
      );
    } catch {
      onShowToast(isBR ? 'Erro ao fixar publicação.' : 'Failed to pin post.', 'error');
    }
  };

  const handleSubmitComment = async (
    text: string,
    replyTo?: { parentCommentId: string; replyToUsername: string } | null
  ) => {
    if (!activeCommentPost) return;
    const created = await api.createFeedComment(activeCommentPost.id, {
      content: text,
      parentCommentId: replyTo?.parentCommentId || null,
      replyToUsername: replyTo?.replyToUsername || null,
    });
    setCommentsList((prev) =>
      prev.some((c) => c.id === created.id) ? prev : [...prev, created]
    );
    setPosts((prev) =>
      prev.map((p) =>
        p.id === activeCommentPost.id
          ? { ...p, commentsCount: p.commentsCount + 1 }
          : p
      )
    );
    setActiveCommentPost((prev) =>
      prev ? { ...prev, commentsCount: prev.commentsCount + 1 } : prev
    );
  };

  const handleToggleCommentLike = async (comment: FeedComment) => {
    const nextLiked = !comment.isLiked;
    const delta = nextLiked ? 1 : -1;
    setCommentsList((prev) =>
      prev.map((c) =>
        c.id === comment.id
          ? { ...c, isLiked: nextLiked, likesCount: Math.max(0, c.likesCount + delta) }
          : c
      )
    );
    try {
      const res = await api.toggleFeedCommentLike(comment.id);
      setCommentsList((prev) =>
        prev.map((c) =>
          c.id === comment.id
            ? { ...c, isLiked: res.liked, likesCount: res.likesCount }
            : c
        )
      );
    } catch {
      setCommentsList((prev) =>
        prev.map((c) => (c.id === comment.id ? comment : c))
      );
    }
  };

  const handleToggleCommentSave = async (comment: FeedComment) => {
    const nextSaved = !comment.isSaved;
    setCommentsList((prev) =>
      prev.map((c) => (c.id === comment.id ? { ...c, isSaved: nextSaved } : c))
    );
    try {
      await api.toggleFeedCommentSave(comment.id);
      onShowToast(
        nextSaved
          ? isBR
            ? 'Comentário salvo!'
            : 'Comment saved!'
          : isBR
          ? 'Comentário removido dos salvos.'
          : 'Unsaved.'
      );
    } catch {
      setCommentsList((prev) =>
        prev.map((c) => (c.id === comment.id ? { ...c, isSaved: !nextSaved } : c))
      );
    }
  };

  const handleReportComment = async (comment: FeedComment, reason: string) => {
    try {
      await api.reportFeedContent({
        targetType: 'comment',
        targetId: comment.id,
        reason,
      });
      onShowToast(isBR ? 'Comentário denunciado.' : 'Comment reported.');
    } catch {
      onShowToast(isBR ? 'Erro ao denunciar comentário.' : 'Failed to report.', 'error');
    }
  };

  const handleDeleteComment = async (comment: FeedComment) => {
    try {
      await api.deleteFeedComment(comment.id);
      setCommentsList((prev) =>
        prev.filter((c) => c.id !== comment.id && c.parentCommentId !== comment.id)
      );
      if (activeCommentPost) {
        setPosts((prev) =>
          prev.map((p) =>
            p.id === activeCommentPost.id
              ? { ...p, commentsCount: Math.max(0, p.commentsCount - 1) }
              : p
          )
        );
        setActiveCommentPost((prev) =>
          prev
            ? { ...prev, commentsCount: Math.max(0, prev.commentsCount - 1) }
            : prev
        );
      }
      onShowToast(isBR ? 'Comentário removido.' : 'Comment deleted.');
    } catch {
      onShowToast(isBR ? 'Erro ao remover comentário.' : 'Failed to delete comment.', 'error');
    }
  };

  const handleOpenAuthorProfile = async (userId: string) => {
    setProfileUserId(userId);
    setIsLoadingProfile(true);
    try {
      const profile = await api.getPublicUserProfile(userId);
      setPublicProfile(profile);
    } catch {
      setPublicProfile(null);
      onShowToast(isBR ? 'Perfil não disponível.' : 'Profile unavailable.', 'error');
      setProfileUserId(null);
    } finally {
      setIsLoadingProfile(false);
    }
  };

  const handleOpenPostById = async (postId: string) => {
    const existing = posts.find((p) => p.id === postId);
    setProfileUserId(null);
    if (existing) {
      handleOpenComments(existing);
      return;
    }
    try {
      const fetched = await api.getFeedPostById(postId);
      handleOpenComments(fetched);
    } catch {
      onShowToast(isBR ? 'Post não encontrado.' : 'Post not found.', 'error');
    }
  };

  const activeSortTabLabel = useMemo(() => {
    const found = DISCOVERY_TABS.find((t) => t.id === discoveryTab) || DISCOVERY_TABS[0];
    return isBR ? found.labelPt : found.labelEn;
  }, [discoveryTab, isBR]);

  const handleOpenChatForUser = useCallback((uid: string) => {
    setProfileUserId(null);
    setShowNotifications(false);
    setActiveChatFriendId(uid);
  }, []);

  const sharedOverlays = (
    <>
      <AnimatePresence>
        {showNotifications && (
          <FeedNotificationsView
            key="feed-notifications"
            isOpen={showNotifications}
            isBR={isBR}
            onClose={() => setShowNotifications(false)}
            onOpenProfile={(uid) => handleOpenAuthorProfile(uid)}
            onOpenPost={(postId) => {
              setShowNotifications(false);
              handleOpenPostById(postId);
            }}
            onOpenChat={handleOpenChatForUser}
            onUnreadCountChange={(count) => onUnreadNotificationsChange?.(count)}
            onShowToast={onShowToast}
            refreshTrigger={wsNotificationTick + wsFriendshipTick}
          />
        )}

        {showMessages && (
          <FeedMessagesView
            key="feed-messages"
            isOpen={showMessages}
            isBR={isBR}
            onClose={() => setShowMessages(false)}
            onOpenChat={(fid) => setActiveChatFriendId(fid)}
            onShowToast={onShowToast}
            refreshTrigger={
              wsFriendshipTick + (wsIncomingChatMessage ? 1 : 0) + (unreadMessagesCount || 0)
            }
          />
        )}

        {activeChatFriendId && currentUser?.id && (
          <FeedPrivateChatView
            key={`feed-chat-${activeChatFriendId}`}
            friendId={activeChatFriendId}
            currentUserId={currentUser.id}
            isBR={isBR}
            onClose={() => setActiveChatFriendId(null)}
            onOpenProfile={(uid) => handleOpenAuthorProfile(uid)}
            onShowToast={onShowToast}
            incomingMessage={wsIncomingChatMessage}
            incomingWallpaper={wsIncomingWallpaper}
            onMessagesRead={onUnreadMessagesChange}
          />
        )}
      </AnimatePresence>

      <PublicProfileModal
        isOpen={Boolean(profileUserId)}
        userId={profileUserId}
        currentUserId={currentUser?.id}
        isBR={isBR}
        profile={publicProfile}
        isLoading={isLoadingProfile}
        onClose={() => setProfileUserId(null)}
        onSendFriendRequest={async (uid) => {
          const res = await api.sendFriendRequest(uid);
          setPublicProfile((prev) =>
            prev ? { ...prev, friendshipStatus: res.status } : prev
          );
          onShowToast(isBR ? 'Pedido de amizade enviado!' : 'Friend request sent!');
        }}
        onAcceptFriendRequest={async (uid) => {
          const res = await api.acceptFriendRequest(uid);
          setPublicProfile((prev) =>
            prev ? { ...prev, friendshipStatus: res.status } : prev
          );
          onShowToast(isBR ? '🫂 Agora vocês são amigos!' : '🫂 You are now friends!');
        }}
        onRemoveFriend={async (uid) => {
          await api.removeFriendship(uid);
          setPublicProfile((prev) =>
            prev ? { ...prev, friendshipStatus: 'none' } : prev
          );
          onShowToast(isBR ? 'Amizade atualizada.' : 'Friendship updated.');
        }}
        onBlockUser={handleBlockUser}
        onOpenPostComments={(p) => {
          setProfileUserId(null);
          handleOpenComments(p);
        }}
        onOpenPostById={handleOpenPostById}
        onTogglePostLike={handleTogglePostLike}
        onTogglePostSave={handleTogglePostSave}
        onOpenStyledLink={onOpenStyledLink}
        onReportPost={handleReportPost}
        onOpenChat={handleOpenChatForUser}
      />
    </>
  );

  // If user opened a post's Comments Thread Screen
  if (activeCommentPost) {
    return (
      <>
        <FeedCommentsView
          post={activeCommentPost}
          comments={commentsList}
          isLoading={isLoadingComments}
          currentUserId={currentUser?.id}
          isBR={isBR}
          sort={commentSort}
          onChangeSort={handleChangeCommentSort}
          onBack={() => setActiveCommentPost(null)}
          onTogglePostLike={handleTogglePostLike}
          onTogglePostSave={handleTogglePostSave}
          onVotePoll={handleVotePoll}
          onReportPost={handleReportPost}
          onBlockUser={handleBlockUser}
          onDeletePost={handleDeletePost}
          onOpenAuthor={handleOpenAuthorProfile}
          onOpenStyledLink={onOpenStyledLink}
          onSaveCollectionFromPost={(p) => {
            if (p.linkedCollection && onSaveCollectionToMine) {
              onSaveCollectionToMine(p.linkedCollection);
            }
          }}
          onSubmitComment={handleSubmitComment}
          onToggleCommentLike={handleToggleCommentLike}
          onToggleCommentSave={handleToggleCommentSave}
          onReportComment={handleReportComment}
          onDeleteComment={handleDeleteComment}
        />

        {sharedOverlays}
      </>
    );
  }

  const totalNotifBadge = Math.max(unreadNotificationsCount, pendingFriendRequestsCount);

  return (
    <div className="flex-1 flex flex-col min-h-screen pb-40">
      {/* Top Header: Minimalist Pink Earth + Title on left; Notification Bell & Chat Bubble icons on right */}
      <header className="px-4 sm:px-5 pt-4 pb-2 space-y-3 max-w-3xl w-full mx-auto">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <HandDrawnEarthIcon size={28} />
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-neutral-900 truncate">
              {isBR ? 'Feed global' : 'Global feed'}
            </h1>
          </div>

          {/* Notifications & Private Messages Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowNotifications(true)}
              className="relative flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#4A1D2F] bg-[#FFF8FB] text-[#4A1D2F] shadow-[2px_2px_0px_#4A1D2F] active:translate-x-[1px] active:translate-y-[1px] cursor-pointer"
              aria-label={isBR ? 'Notificações' : 'Notifications'}
              title={isBR ? 'Notificações' : 'Notifications'}
            >
              <Bell size={18} strokeWidth={2.3} />
              {totalNotifBadge > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full border-1.5 border-[#4A1D2F] bg-[#F26398] px-1 text-[10px] font-black text-white tabular-nums">
                  {totalNotifBadge > 99 ? '99+' : totalNotifBadge}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowMessages(true)}
              className="relative flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#4A1D2F] bg-[#FFF8FB] text-[#4A1D2F] shadow-[2px_2px_0px_#4A1D2F] active:translate-x-[1px] active:translate-y-[1px] cursor-pointer"
              aria-label={isBR ? 'Mensagens' : 'Messages'}
              title={isBR ? 'Mensagens' : 'Messages'}
            >
              <MessageCircle size={18} strokeWidth={2.3} />
              {unreadMessagesCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full border-1.5 border-[#4A1D2F] bg-[#F26398] px-1 text-[10px] font-black text-white tabular-nums">
                  {unreadMessagesCount > 99 ? '99+' : unreadMessagesCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Audience Switch (Todo Mundo vs Amigos) & Quick Sort Row */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          {/* Left: Todo Mundo / Amigos */}
          <div className="relative" ref={audienceMenuRef}>
            <button
              type="button"
              onClick={() => setShowAudienceMenu((v) => !v)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border-2 border-black bg-white px-3.5 py-1 text-xs font-black text-neutral-900 shadow-[1.5px_1.5px_0px_#000000] cursor-pointer whitespace-nowrap"
            >
              {audience === 'friends' && <Users size={13} />}
              <span>
                {audience === 'everyone'
                  ? isBR
                    ? 'Todo Mundo'
                    : 'Everyone'
                  : isBR
                  ? 'Amigos'
                  : 'Friends'}
              </span>
              <ChevronDown size={14} />
            </button>

            {showAudienceMenu && (
              <div className="absolute left-0 top-10 z-30 w-52 rounded-2xl border-2.5 border-black bg-white p-1.5 shadow-[4px_4px_0px_#000000] space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setAudience('everyone');
                    setShowAudienceMenu(false);
                  }}
                  className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-black cursor-pointer ${
                    audience === 'everyone'
                      ? 'bg-[#FFE1EE] text-neutral-900'
                      : 'text-neutral-700 hover:bg-neutral-100'
                  }`}
                >
                  <HandDrawnEarthIcon size={16} />
                  <span>{isBR ? 'Todo Mundo' : 'Everyone'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAudience('friends');
                    setShowAudienceMenu(false);
                  }}
                  className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-black cursor-pointer ${
                    audience === 'friends'
                      ? 'bg-[#FFE1EE] text-neutral-900'
                      : 'text-neutral-700 hover:bg-neutral-100'
                  }`}
                >
                  <Users size={15} />
                  <span>{isBR ? 'Amigos' : 'Friends'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Right: Micro Earth + Sort Selector */}
          <div className="flex items-center gap-2 relative" ref={sortMenuRef}>
            <HandDrawnEarthIcon size={22} />
            <button
              type="button"
              onClick={() => setShowSortMenu((v) => !v)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border-2 border-black bg-white px-3 py-1 text-xs font-black text-neutral-900 shadow-[1.5px_1.5px_0px_#000000] cursor-pointer whitespace-nowrap"
            >
              <ArrowUpDown size={13} />
              <span>{activeSortTabLabel}</span>
              <ChevronDown size={14} />
            </button>

            {showSortMenu && (
              <div className="absolute right-0 top-10 z-30 w-48 rounded-2xl border-2.5 border-black bg-white p-1.5 shadow-[4px_4px_0px_#000000] space-y-0.5">
                {DISCOVERY_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setDiscoveryTab(tab.id);
                      setShowSortMenu(false);
                    }}
                    className={`w-full rounded-xl px-3 py-2 text-left text-xs font-black cursor-pointer ${
                      discoveryTab === tab.id
                        ? 'bg-[#F26398] text-white'
                        : 'text-[#4A1D2F] hover:bg-[#FFEAF2]'
                    }`}
                  >
                    {isBR ? tab.labelPt : tab.labelEn}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Feed Content */}
      <main className="flex-1 px-4 sm:px-5 pt-2 space-y-3.5 max-w-3xl w-full mx-auto">
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-36 rounded-3xl border-2 border-black/15 bg-white/70 animate-pulse"
              />
            ))}
          </div>
        ) : loadError ? (
          <div className="rounded-3xl border-2.5 border-black bg-white p-6 text-center shadow-[3px_3px_0px_#000000] space-y-3">
            <p className="text-xs font-bold text-neutral-700">{loadError}</p>
            <button
              type="button"
              onClick={loadFeed}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border-2 border-[#4A1D2F] bg-[#F26398] px-4 py-1.5 text-xs font-black text-white cursor-pointer"
            >
              <RefreshCw size={14} />
              <span>{isBR ? 'Tentar novamente' : 'Try again'}</span>
            </button>
          </div>
        ) : posts.length === 0 ? (
          <div className="rounded-3xl border-2.5 border-black bg-white p-8 text-center shadow-[4px_4px_0px_#000000] space-y-3">
            <HandDrawnEarthIcon size={40} className="mx-auto" />
            <h3 className="text-sm font-black text-neutral-900">
              {audience === 'friends'
                ? isBR
                  ? 'Nenhuma publicação de amigos ainda'
                  : 'No friends posts yet'
                : isBR
                ? 'O Feed Global está esperando o primeiro post'
                : 'Global Feed is waiting for the first post'}
            </h3>
            <p className="text-xs font-semibold text-neutral-500 max-w-xs mx-auto">
              {audience === 'friends'
                ? isBR
                  ? 'Adicione amigos pelos perfis do Feed Global para acompanhar as publicações mútuas aqui.'
                  : 'Add friends from Global Feed profiles to see their posts here.'
                : isBR
                ? 'Compartilhe um pensamento, uma coleção ou um link colorido com efeito raro.'
                : 'Share a thought, collection, or styled link with a rare effect.'}
            </p>
            <button
              type="button"
              onClick={(e) => openComposerFromTrigger(e.currentTarget)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border-2 border-[#4A1D2F] bg-[#F26398] px-5 py-2 text-xs font-black text-white shadow-[2px_2px_0px_#4A1D2F] hover:bg-[#E04B83] cursor-pointer"
            >
              <Plus size={15} strokeWidth={2.6} />
              <span>{isBR ? 'Publicar agora' : 'Post now'}</span>
            </button>
          </div>
        ) : (
          posts.map((post) => (
            <FeedPostCard
              key={post.id}
              post={post}
              currentUserId={currentUser?.id}
              isBR={isBR}
              isVideoAutoplayActive={!anyOverlayOpen && activeVideoPostId === post.id}
              isVideoNearViewport={nearVideoPostIds.has(post.id) || activeVideoPostId === post.id}
              onVideoPostRef={registerVideoPostRef}
              onTogglePin={handleTogglePinPost}
              onOpenComments={handleOpenComments}
              onToggleLike={handleTogglePostLike}
              onToggleSave={handleTogglePostSave}
              onVotePoll={handleVotePoll}
              onOpenAuthor={handleOpenAuthorProfile}
              onOpenStyledLink={onOpenStyledLink}
              onSaveCollectionFromPost={(p) => {
                if (p.linkedCollection && onSaveCollectionToMine) {
                  onSaveCollectionToMine(p.linkedCollection);
                }
              }}
              onReportPost={handleReportPost}
              onBlockUser={handleBlockUser}
              onDeletePost={handleDeletePost}
            />
          ))
        )}
      </main>

      {/* Floating Quick Share Bar above Navigation Dock ("+" + "compartilhe algo...") */}
      <div className="fixed bottom-[86px] left-1/2 -translate-x-1/2 z-30 w-full max-w-md px-4 pointer-events-none">
        <div
          ref={quickShareBarRef}
          className="pointer-events-auto flex items-center gap-2 rounded-full border-2.5 border-[#4A1D2F] bg-[#FFF8FB]/92 backdrop-blur-md p-1.5 shadow-[0_8px_24px_rgba(74,29,47,0.16),2.5px_2.5px_0px_#4A1D2F]"
        >
          <button
            type="button"
            onClick={(e) => openComposerFromTrigger(e.currentTarget)}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[#4A1D2F] bg-[#F26398] text-white shadow-[1.5px_1.5px_0px_#4A1D2F] active:scale-95 transition-transform cursor-pointer"
            aria-label={isBR ? 'Publicar novo post' : 'Create new post'}
          >
            <Plus size={19} strokeWidth={2.7} />
          </button>

          <button
            type="button"
            onClick={(e) => openComposerFromTrigger(e.currentTarget)}
            className="flex-1 min-h-[40px] rounded-full px-3 text-left text-xs sm:text-sm font-semibold text-[#7C475C] hover:text-[#4A1D2F] cursor-pointer truncate"
          >
            {isBR ? 'compartilhe algo...' : 'share something...'}
          </button>
        </div>
      </div>

      {/* Fullscreen Smoothly Expanding Post Composer */}
      <FeedComposerModal
        isOpen={isComposerOpen}
        originRect={composerOrigin}
        isBR={isBR}
        currentUser={currentUser}
        collections={collections}
        links={links}
        onClose={() => setIsComposerOpen(false)}
        onPublish={handlePublishPost}
        onShowToast={onShowToast}
      />

      {/* Notifications, Messages, Private Chat & Public Profile Overlays */}
      {sharedOverlays}
    </div>
  );
};
