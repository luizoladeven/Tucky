import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Edit3,
  Feather,
  FolderOpen,
  Heart,
  ImagePlus,
  Loader2,
  MessageCircle,
  Pin,
  Play,
  Plus,
  Settings,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  Collection,
  FeedComment,
  FeedCommentSort,
  FeedPost,
  FriendUserSummary,
  LinkItem,
  NoteItem,
  ProfileMusicState,
  SocialLinkItem,
  SocialPlatform,
  StyledLinkAttachment,
  UserCommentActivity,
  UserProfile,
  UserSettings,
} from '../types';
import { api } from '../services/api';
import { useI18n } from '../context/I18nContext';
import { compressImageFile, isVideoLink } from '../utils/shareUtils';
import { extractFirstYouTubeFromText, parseYouTubeUrl } from '../utils/youtubeUtils';
import { Paper2DIcon, PROFILE_BANNER_PRESETS, isPaper2DIconId } from './Paper2DIcons';
import { IconRenderer } from './IconRenderer';
import { resolveNoteBannerUrl } from '../features/notes/notesBanners';
import { getNoteTheme } from '../features/notes/notesThemes';
import { StyledLinkCard, YouTubePreviewCard, formatRelativeTime } from '../features/feed/feedStyles';
import { FeedCommentsView } from '../features/feed/FeedCommentsView';
import {
  CoquetteBowAccent,
  DuotoneArrowLeftIcon,
  RareAnimatedSeal,
  SOCIAL_PLATFORM_VISUALS,
  StopMotionLockIcon,
  StopMotionSocialIcon,
} from './DuotoneIcons';
import { ProfileMiniDiscPlayer } from './ProfileMiniDiscPlayer';
import { TuckyVideoPlayer } from './TuckyVideoPlayer';
import {
  MoodMiniIllustration,
  PROFILE_MOOD_OPTIONS,
  ProfileCloudThoughtBubble,
  RareFriendsCounter,
  getMoodMeta,
} from './ProfileMoodWidgets';

interface ProfileViewProps {
  settings: UserSettings;
  collections: Collection[];
  links: LinkItem[];
  initialProfile?: Partial<UserProfile> | null;
  onBack: () => void;
  onOpenSettings: () => void;
  onOpenPremium: () => void;
  onOpenCollection?: (col: Collection) => void;
  onOpenLink?: (link: LinkItem) => void;
  onOpenNote?: (noteId: string) => void;
  onOpenNotesStudio?: () => void;
  onOpenFeedPost?: (postId: string) => void;
  onOpenPrivateChat?: (friendId: string) => void;
  onFriendsCountChange?: (pendingCount: number) => void;
  onProfileUpdated: (profile: UserProfile) => void;
  onShowToast: (msg: string, type?: 'success' | 'error') => void;
}

interface DailyMoodState {
  mood: string;
  thought: string;
  updatedAt: string;
}

const DAILY_MOOD_OPTIONS = PROFILE_MOOD_OPTIONS;

const SOCIAL_PLATFORMS: SocialPlatform[] = [
  'instagram',
  'tiktok',
  'youtube',
  'twitter',
  'pinterest',
  'threads',
  'spotify',
  'website',
];

const PROFILE_PRESET_PREFIX = 'profile-preset:';

function normalizeSocialUrl(platform: SocialPlatform, raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const handle = trimmed.replace(/^@/, '').replace(/^\//, '');
  switch (platform) {
    case 'instagram':
      return `https://instagram.com/${handle}`;
    case 'tiktok':
      return `https://tiktok.com/@${handle}`;
    case 'youtube':
      return trimmed.startsWith('@') ? `https://youtube.com/${trimmed}` : `https://youtube.com/@${handle}`;
    case 'twitter':
      return `https://x.com/${handle}`;
    case 'pinterest':
      return `https://pinterest.com/${handle}`;
    case 'threads':
      return `https://threads.net/@${handle}`;
    case 'spotify':
      return `https://open.spotify.com/search/${encodeURIComponent(trimmed)}`;
    case 'website':
    default:
      return `https://${trimmed}`;
  }
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  settings,
  collections,
  links,
  initialProfile,
  onBack,
  onOpenSettings,
  onOpenPremium,
  onOpenCollection,
  onOpenLink,
  onOpenNote,
  onOpenNotesStudio,
  onOpenFeedPost,
  onOpenPrivateChat,
  onFriendsCountChange,
  onProfileUpdated,
  onShowToast,
}) => {
  const { country } = useI18n();
  const isBR = country === 'BR';

  const authFallback = useMemo(() => {
    try {
      const raw = localStorage.getItem('tucky_auth_user');
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed.user || parsed;
    } catch {
      return null;
    }
  }, []);

  const defaultPresetValue = `${PROFILE_PRESET_PREFIX}${PROFILE_BANNER_PRESETS[0].id}`;

  const [name, setName] = useState(initialProfile?.name || authFallback?.name || '');
  const [username, setUsername] = useState(initialProfile?.username || authFallback?.username || '');
  const [bio, setBio] = useState(initialProfile?.bio || authFallback?.bio || '');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    initialProfile?.avatarUrl ?? authFallback?.avatarUrl ?? null
  );
  const [bannerUrl, setBannerUrl] = useState<string | null>(
    initialProfile?.bannerUrl ?? authFallback?.bannerUrl ?? defaultPresetValue
  );
  const [isPrivate, setIsPrivate] = useState<boolean>(
    Boolean(initialProfile?.isPrivate ?? authFallback?.isPrivate ?? false)
  );
  const [socialLinks, setSocialLinks] = useState<SocialLinkItem[]>(
    Array.isArray(initialProfile?.socialLinks)
      ? initialProfile!.socialLinks!
      : Array.isArray(authFallback?.socialLinks)
      ? authFallback.socialLinks
      : []
  );

  const [serverStats, setServerStats] = useState<{
    completedFizCount?: number;
  }>({});
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUpdatingPrivacy, setIsUpdatingPrivacy] = useState(false);
  const [newPlatform, setNewPlatform] = useState<SocialPlatform>('instagram');
  const [newUrlInput, setNewUrlInput] = useState('');

  const moodStorageKey = useMemo(() => {
    const uid = initialProfile?.id || authFallback?.id || 'default';
    return `tucky_daily_mood_${uid}`;
  }, [initialProfile?.id, authFallback?.id]);

  const [dailyMood, setDailyMood] = useState<DailyMoodState>(() => {
    try {
      const uid = initialProfile?.id || authFallback?.id || 'default';
      const raw = localStorage.getItem(`tucky_daily_mood_${uid}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.mood === 'string') {
          return {
            mood: parsed.mood,
            thought: typeof parsed.thought === 'string' ? parsed.thought : '',
            updatedAt: parsed.updatedAt || new Date().toISOString(),
          };
        }
      }
    } catch {}
    return { mood: 'Inspirada', thought: '', updatedAt: new Date().toISOString() };
  });
  const [isEditingMood, setIsEditingMood] = useState(false);
  const [moodThoughtDraft, setMoodThoughtDraft] = useState(dailyMood.thought);
  const [profileMusic, setProfileMusic] = useState<ProfileMusicState | null>(
    initialProfile?.profileMusic ?? null
  );
  const [friendsCountServer, setFriendsCountServer] = useState<number>(
    Number(initialProfile?.friendsCount ?? 0)
  );
  const [showcaseTab, setShowcaseTab] = useState<'collections' | 'favorites' | 'posts' | 'comments' | 'saved'>('posts');
  const [notesList, setNotesList] = useState<NoteItem[]>([]);
  const [myPosts, setMyPosts] = useState<FeedPost[]>([]);
  const [myComments, setMyComments] = useState<UserCommentActivity[]>([]);
  const [savedPosts, setSavedPosts] = useState<FeedPost[]>([]);
  const [mutualFriends, setMutualFriends] = useState<FriendUserSummary[]>([]);
  const [incomingFriendRequests, setIncomingFriendRequests] = useState<FriendUserSummary[]>([]);
  const [isLoadingFeedActivity, setIsLoadingFeedActivity] = useState(false);

  // In-profile post comments overlay & engagement state
  const [activeCommentPost, setActiveCommentPost] = useState<FeedPost | null>(null);
  const [commentsList, setCommentsList] = useState<FeedComment[]>([]);
  const [isLoadingComments, setIsLoadingComments] = useState(false);
  const [commentSort, setCommentSort] = useState<FeedCommentSort>('oldest');
  const currentUserId = initialProfile?.id || authFallback?.id || undefined;

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);
  const moodSectionRef = useRef<HTMLElement>(null);
  const friendsSectionRef = useRef<HTMLElement>(null);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const hasLoadedActivityRef = useRef(false);
  const onFriendsCountChangeRef = useRef(onFriendsCountChange);
  onFriendsCountChangeRef.current = onFriendsCountChange;

  useEffect(() => {
    if (!hasLoadedActivityRef.current) return;
    onFriendsCountChangeRef.current?.(incomingFriendRequests.length);
  }, [incomingFriendRequests.length]);

  // Sync latest profile, notes, and Global Feed activity from server on open
  useEffect(() => {
    let active = true;
    api
      .getUserProfile()
      .then((p) => {
        if (!active || !p) return;
        setName(p.name || '');
        setUsername(p.username || '');
        setBio(p.bio || '');
        setAvatarUrl(p.avatarUrl || null);
        if (p.bannerUrl) setBannerUrl(p.bannerUrl);
        setIsPrivate(Boolean(p.isPrivate));
        setSocialLinks(Array.isArray(p.socialLinks) ? p.socialLinks : []);
        setServerStats({ completedFizCount: p.completedFizCount });
        if (p.friendsCount !== undefined) {
          setFriendsCountServer(Number(p.friendsCount || 0));
        }
        if (p.profileMusic !== undefined) {
          setProfileMusic(p.profileMusic || null);
        }
        if (p.dailyMood && typeof p.dailyMood.mood === 'string') {
          setDailyMood(p.dailyMood);
          setMoodThoughtDraft(p.dailyMood.thought || '');
          try {
            localStorage.setItem(moodStorageKey, JSON.stringify(p.dailyMood));
          } catch {}
        }
        onProfileUpdated(p);
      })
      .catch(() => {});

    api
      .getNotes({ sort: 'updated' })
      .then((list) => {
        if (!active || !Array.isArray(list)) return;
        setNotesList(list);
      })
      .catch(() => {});

    setIsLoadingFeedActivity(true);
    api
      .getMyFeedActivity()
      .then((activity) => {
        if (!active || !activity) return;
        const dedupeBy = <T,>(arr: T[] | undefined, getKey: (item: T) => string | undefined) => {
          const list = Array.isArray(arr) ? arr : [];
          const seen = new Set<string>();
          return list.filter((item) => {
            const k = getKey(item);
            if (!k || seen.has(k)) return false;
            seen.add(k);
            return true;
          });
        };
        setMyPosts(dedupeBy(activity.posts, (p) => p?.id));
        setMyComments(dedupeBy(activity.comments, (c) => c?.id));
        setSavedPosts(dedupeBy(activity.savedPosts, (p) => p?.id));
        setMutualFriends(dedupeBy(activity.friends, (f) => f?.userId));
        const reqs = dedupeBy(activity.incomingRequests, (r) => r?.userId);
        hasLoadedActivityRef.current = true;
        setIncomingFriendRequests(reqs);
        onFriendsCountChangeRef.current?.(reqs.length);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setIsLoadingFeedActivity(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const syncPostPatch = (postId: string, updater: (p: FeedPost) => FeedPost) => {
    setMyPosts((prev) => prev.map((p) => (p.id === postId ? updater(p) : p)));
    setSavedPosts((prev) => prev.map((p) => (p.id === postId ? updater(p) : p)));
    setActiveCommentPost((prev) => (prev && prev.id === postId ? updater(prev) : prev));
  };

  const handleTogglePostLike = async (post: FeedPost, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const nextLiked = !post.isLiked;
    const nextCount = Math.max(0, post.likesCount + (nextLiked ? 1 : -1));
    syncPostPatch(post.id, (p) => ({ ...p, isLiked: nextLiked, likesCount: nextCount }));
    try {
      const res = await api.toggleFeedPostLike(post.id);
      syncPostPatch(post.id, (p) => ({
        ...p,
        isLiked: res.liked,
        likesCount: res.likesCount,
      }));
    } catch {
      syncPostPatch(post.id, (p) => ({
        ...p,
        isLiked: post.isLiked,
        likesCount: post.likesCount,
      }));
      onShowToast?.(isBR ? 'Erro ao curtir publicação.' : 'Failed to like post.', 'error');
    }
  };

  const handleTogglePostSave = async (post: FeedPost) => {
    const nextSaved = !post.isSaved;
    syncPostPatch(post.id, (p) => ({ ...p, isSaved: nextSaved }));
    try {
      const res = await api.toggleFeedPostSave(post.id);
      syncPostPatch(post.id, (p) => ({ ...p, isSaved: res.saved }));
      onShowToast?.(
        res.saved
          ? isBR
            ? 'Post salvo no seu perfil!'
            : 'Post saved to your profile!'
          : isBR
          ? 'Removido dos salvos.'
          : 'Removed from saved.'
      );
    } catch {
      syncPostPatch(post.id, (p) => ({ ...p, isSaved: !nextSaved }));
    }
  };

  const handleOpenPostComments = async (post: FeedPost, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setActiveCommentPost(post);
    setIsLoadingComments(true);
    try {
      const list = await api.getFeedComments(post.id, commentSort);
      setCommentsList(list);
    } catch {
      setCommentsList([]);
      onShowToast?.(
        isBR ? 'Não foi possível carregar comentários.' : 'Could not load comments.',
        'error'
      );
    } finally {
      setIsLoadingComments(false);
    }
  };

  const handleOpenCommentActivityPost = async (postId: string) => {
    const local = myPosts.find((p) => p.id === postId) || savedPosts.find((p) => p.id === postId);
    if (local) {
      await handleOpenPostComments(local);
      return;
    }
    try {
      const fetched = await api.getFeedPostById(postId);
      await handleOpenPostComments(fetched);
    } catch {
      onOpenFeedPost?.(postId);
    }
  };

  const handleChangeCommentSort = async (sort: FeedCommentSort) => {
    setCommentSort(sort);
    if (!activeCommentPost) return;
    setIsLoadingComments(true);
    try {
      const list = await api.getFeedComments(activeCommentPost.id, sort);
      setCommentsList(list);
    } catch {
      // Keep current list
    } finally {
      setIsLoadingComments(false);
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
    setCommentsList((prev) => [...prev, created]);
    syncPostPatch(activeCommentPost.id, (p) => ({
      ...p,
      commentsCount: p.commentsCount + 1,
    }));
  };

  const handleToggleCommentLike = async (comment: FeedComment) => {
    const nextLiked = !comment.isLiked;
    const nextCount = Math.max(0, comment.likesCount + (nextLiked ? 1 : -1));
    setCommentsList((prev) =>
      prev.map((c) => (c.id === comment.id ? { ...c, isLiked: nextLiked, likesCount: nextCount } : c))
    );
    try {
      const res = await api.toggleFeedCommentLike(comment.id);
      setCommentsList((prev) =>
        prev.map((c) =>
          c.id === comment.id ? { ...c, isLiked: res.liked, likesCount: res.likesCount } : c
        )
      );
    } catch {
      setCommentsList((prev) =>
        prev.map((c) =>
          c.id === comment.id
            ? { ...c, isLiked: comment.isLiked, likesCount: comment.likesCount }
            : c
        )
      );
    }
  };

  const handleToggleCommentSave = async (comment: FeedComment) => {
    const nextSaved = !comment.isSaved;
    setCommentsList((prev) =>
      prev.map((c) => (c.id === comment.id ? { ...c, isSaved: nextSaved } : c))
    );
    try {
      const res = await api.toggleFeedCommentSave(comment.id);
      setCommentsList((prev) =>
        prev.map((c) => (c.id === comment.id ? { ...c, isSaved: res.saved } : c))
      );
    } catch {
      setCommentsList((prev) =>
        prev.map((c) => (c.id === comment.id ? { ...c, isSaved: !nextSaved } : c))
      );
    }
  };

  const handleDeleteComment = async (comment: FeedComment) => {
    try {
      await api.deleteFeedComment(comment.id);
      setCommentsList((prev) =>
        prev.filter((c) => c.id !== comment.id && c.parentCommentId !== comment.id)
      );
      if (activeCommentPost) {
        syncPostPatch(activeCommentPost.id, (p) => ({
          ...p,
          commentsCount: Math.max(0, p.commentsCount - 1),
        }));
      }
      onShowToast?.(isBR ? 'Comentário removido.' : 'Comment deleted.');
    } catch {
      onShowToast?.(isBR ? 'Erro ao remover comentário.' : 'Failed to delete comment.', 'error');
    }
  };

  const handleDeleteProfilePost = async (post: FeedPost) => {
    try {
      await api.deleteFeedPost(post.id);
      setMyPosts((prev) => prev.filter((p) => p.id !== post.id));
      setSavedPosts((prev) => prev.filter((p) => p.id !== post.id));
      if (activeCommentPost?.id === post.id) setActiveCommentPost(null);
      onShowToast?.(isBR ? 'Publicação excluída.' : 'Post deleted.');
    } catch {
      onShowToast?.(isBR ? 'Erro ao excluir publicação.' : 'Failed to delete post.', 'error');
    }
  };

  const handleTogglePinMyPost = async (post: FeedPost, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const res = await api.togglePinFeedPost(post.id);
      setMyPosts((prev) => {
        const updated = prev.map((p) => {
          if (p.id === post.id) {
            return {
              ...p,
              isPinned: res.isPinned,
              pinnedAt: res.isPinned ? new Date().toISOString() : null,
            };
          }
          return res.isPinned ? { ...p, isPinned: false, pinnedAt: null } : p;
        });
        return [...updated].sort((a, b) => {
          if (Boolean(a.isPinned) !== Boolean(b.isPinned)) {
            return a.isPinned ? -1 : 1;
          }
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });
      });
      onShowToast?.(
        res.isPinned
          ? isBR
            ? 'Publicação fixada no topo do seu perfil!'
            : 'Pinned to the top of your profile!'
          : isBR
          ? 'Publicação desafixada.'
          : 'Unpinned from profile.'
      );
    } catch {
      onShowToast?.(isBR ? 'Erro ao fixar publicação.' : 'Failed to pin post.', 'error');
    }
  };

  const completedFizCount = useMemo(() => {
    const activeLinks = links.filter((l) => !l.deletedAt);
    const liveFiz = activeLinks.filter((l) => l.status === 'fiz').length;
    return activeLinks.length > 0 ? liveFiz : (serverStats.completedFizCount ?? 0);
  }, [links, serverStats.completedFizCount]);

  const activePreset = useMemo(() => {
    if (!bannerUrl) return PROFILE_BANNER_PRESETS[0];
    if (bannerUrl.startsWith(PROFILE_PRESET_PREFIX)) {
      const id = bannerUrl.slice(PROFILE_PRESET_PREFIX.length);
      return PROFILE_BANNER_PRESETS.find((b) => b.id === id) || PROFILE_BANNER_PRESETS[0];
    }
    return null;
  }, [bannerUrl]);

  const isCustomImageBanner = useMemo(() => {
    if (!bannerUrl || bannerUrl.startsWith(PROFILE_PRESET_PREFIX)) return false;
    return (
      bannerUrl.startsWith('data:image/') ||
      bannerUrl.startsWith('http://') ||
      bannerUrl.startsWith('https://') ||
      bannerUrl.startsWith('/')
    );
  }, [bannerUrl]);

  const persistProfile = async (patch: {
    name?: string;
    username?: string;
    bio?: string;
    avatarUrl?: string | null;
    bannerUrl?: string | null;
    isPrivate?: boolean;
    socialLinks?: SocialLinkItem[];
  }) => {
    const updated = await api.updateUserProfile(patch);
    onProfileUpdated(updated);
    return updated;
  };

  const handleUploadAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const { dataUrl } = await compressImageFile(file, 520, 0.85);
      setAvatarUrl(dataUrl);
      await persistProfile({ avatarUrl: dataUrl });
      onShowToast(isBR ? 'Foto de perfil atualizada!' : 'Profile photo updated!');
    } catch {
      onShowToast(isBR ? 'Não foi possível enviar a foto.' : 'Could not upload photo.', 'error');
    }
  };

  const handleUploadBanner = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const { dataUrl } = await compressImageFile(file, 1280, 0.82);
      setBannerUrl(dataUrl);
      await persistProfile({ bannerUrl: dataUrl });
      onShowToast(isBR ? 'Banner atualizado!' : 'Banner updated!');
    } catch {
      onShowToast(isBR ? 'Não foi possível enviar o banner.' : 'Could not upload banner.', 'error');
    }
  };

  const handleTogglePrivacy = async () => {
    if (isUpdatingPrivacy) return;
    const nextPrivate = !isPrivate;
    setIsPrivate(nextPrivate);
    setIsUpdatingPrivacy(true);
    try {
      await persistProfile({ isPrivate: nextPrivate });
      onShowToast(
        nextPrivate
          ? isBR
            ? 'Perfil privado ativado'
            : 'Private profile enabled'
          : isBR
          ? 'Perfil público ativado'
          : 'Public profile enabled'
      );
    } catch {
      setIsPrivate(!nextPrivate);
      onShowToast(isBR ? 'Erro ao atualizar privacidade.' : 'Failed to update privacy.', 'error');
    } finally {
      setIsUpdatingPrivacy(false);
    }
  };

  const handleAddSocialLink = () => {
    const normalized = normalizeSocialUrl(newPlatform, newUrlInput);
    if (!normalized) return;
    const nextItem: SocialLinkItem = {
      id: `soc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      platform: newPlatform,
      url: normalized,
    };
    setSocialLinks((prev) => [...prev.slice(0, 9), nextItem]);
    setNewUrlInput('');
  };

  const handleRemoveSocialLink = (id: string) => {
    setSocialLinks((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSaveAll = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsSaving(true);
    try {
      const cleanUsername = username.trim().replace(/^@+/, '').toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 32);
      setUsername(cleanUsername);
      await persistProfile({
        name: name.trim() || (isBR ? 'Usuário Tucky' : 'Tucky User'),
        username: cleanUsername,
        bio: bio.trim(),
        avatarUrl,
        bannerUrl,
        isPrivate,
        socialLinks,
      });
      setIsEditing(false);
      onShowToast(isBR ? 'Perfil salvo com sucesso!' : 'Profile saved!');
    } catch {
      onShowToast(isBR ? 'Erro ao salvar perfil.' : 'Failed to save profile.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const displayHandle = username
    ? `@${username.replace(/^@+/, '')}`
    : `@${(name || 'tucky').toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 16) || 'tucky'}`;

  const proSealTitle = settings.isPro
    ? isBR
      ? 'Tucky Pro'
      : 'Tucky Pro'
    : isBR
    ? 'Tucky Pro (toque para desbloquear)'
    : 'Tucky Pro (tap to unlock)';

  // Swipe right from Profile returns smoothly to Home
  const handleTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    swipeStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!swipeStartRef.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - swipeStartRef.current.x;
    const dy = t.clientY - swipeStartRef.current.y;
    swipeStartRef.current = null;
    if (dx > 85 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      onBack();
    }
  };

  return (
    <div
      className="flex-1 flex flex-col pb-20 select-none overflow-x-hidden"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Top Navigation Bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b-2.5 border-black bg-[#FADCE8] px-5 py-3">
        <button
          type="button"
          onClick={onBack}
          className="flex h-11 w-11 items-center justify-center rounded-2xl border-2.5 border-black bg-white text-neutral-900 shadow-[2.5px_2.5px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer"
          aria-label={isBR ? 'Voltar para início' : 'Back home'}
        >
          <DuotoneArrowLeftIcon size={20} />
        </button>

        <div className="flex items-center gap-1.5 min-w-0">
          <CoquetteBowAccent size={17} className="text-[#E04382] shrink-0" />
          <h2 className="text-base font-black tracking-tight text-neutral-900 truncate">
            {isBR ? 'Perfil' : 'Profile'}
          </h2>
          {isPrivate && <StopMotionLockIcon size={15} className="text-[#6B1237]" />}
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          className="flex h-11 w-11 items-center justify-center rounded-2xl border-2.5 border-black bg-white text-neutral-900 shadow-[2.5px_2.5px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer"
          aria-label={isBR ? 'Configurações' : 'Settings'}
          title={isBR ? 'Configurações' : 'Settings'}
        >
          <Settings size={19} strokeWidth={2.3} />
        </button>
      </div>

      <div className="px-4 sm:px-5 pt-4 space-y-4">
        {/* MAIN PROFILE HERO CARD (Structure inspired by reference, honors active Tucky theme) */}
        <div className="rounded-3xl border-3 border-black bg-white shadow-[5px_5px_0px_#000000] overflow-hidden">
          {/* Cover Banner with TikTok-style Bottom Transparency Fade & Floating Edit Action */}
          <div className="relative h-32 sm:h-38 w-full overflow-hidden bg-white">
            <div
              className="absolute inset-0"
              style={{
                background: activePreset ? activePreset.cssBackground : undefined,
                WebkitMaskImage: 'linear-gradient(to bottom, black 50%, rgba(0,0,0,0.45) 78%, transparent 100%)',
                maskImage: 'linear-gradient(to bottom, black 50%, rgba(0,0,0,0.45) 78%, transparent 100%)',
              }}
            >
              {isCustomImageBanner && bannerUrl && (
                <img
                  src={bannerUrl}
                  alt={isBR ? 'Banner do perfil' : 'Profile banner'}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsEditing((v) => !v)}
              className="absolute right-3 top-3 z-20 flex min-h-[36px] items-center gap-1.5 rounded-full border-2 border-black bg-white/95 px-3.5 py-1 text-xs font-black text-neutral-900 shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none hover:bg-neutral-50 transition-all cursor-pointer"
            >
              <Edit3 size={12.5} strokeWidth={2.5} />
              <span>{isEditing ? (isBR ? 'Fechar' : 'Done') : (isBR ? 'Editar perfil' : 'Edit profile')}</span>
            </button>
          </div>

          {/* Avatar + Sculpted Thought Cloud Side-by-Side on ALL Screen Sizes */}
          <div className="px-4 sm:px-5 pb-4 relative z-10">
            <div className="flex items-center gap-5 -mt-11 mb-2.5">
              <div className="h-20 w-20 sm:h-22 sm:w-22 rounded-full border-3 border-black bg-[#FFE3EF] shadow-[3px_3px_0px_#000000] overflow-hidden shrink-0 ring-4 ring-white">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={name || 'Avatar'}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover pointer-events-none"
                  />
                ) : (
                  <div className="h-full w-full flex items-center justify-center text-2xl font-black text-[#4A1D2F] bg-gradient-to-br from-[#FFD6E7] to-[#FF9BC2]">
                    {(name || 'T').charAt(0).toUpperCase()}
                  </div>
                )}
              </div>

              {/* Fluffy Realistic Sculpted Cloud Thought Bubble RIGHT BESIDE Avatar */}
              <div className="min-w-0 pt-2">
                <ProfileCloudThoughtBubble
                  mood={dailyMood}
                  isBR={isBR}
                  onClick={() => {
                    setMoodThoughtDraft(dailyMood.thought);
                    setIsEditingMood(true);
                    moodSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}
                />
              </div>
            </div>

            {/* Name + Lock + Social Icons */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <h1 className="text-xl font-black tracking-tight text-neutral-900 leading-tight truncate">
                  {name || (isBR ? 'Sua Conta Tucky' : 'Your Tucky Profile')}
                </h1>
                {isPrivate && <StopMotionLockIcon size={17} className="text-[#6B1237]" />}
              </div>

              {socialLinks.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {socialLinks.map((item, idx) => {
                    const vis = SOCIAL_PLATFORM_VISUALS[item.platform] || SOCIAL_PLATFORM_VISUALS.website;
                    return (
                      <a
                        key={`${item.id}-${idx}`}
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={vis.label}
                        aria-label={vis.label}
                        style={{ background: vis.brandBg }}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-xl border-1.5 border-black shadow-[1.5px_1.5px_0px_#000000] hover:scale-110 active:translate-y-[1px] transition-transform"
                      >
                        <StopMotionSocialIcon platform={item.platform} size={18} />
                      </a>
                    );
                  })}
                </div>
              )}
            </div>

            {/* @username + Faceted Pro Diamond Seal + Mini Crystal Friends Badge (ALL Inline) */}
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <p className="text-xs font-bold text-neutral-500">{displayHandle}</p>
              <RareAnimatedSeal
                sealId="pro-rose"
                unlocked={Boolean(settings.isPro)}
                size={20}
                title={proSealTitle}
                onClick={!settings.isPro ? onOpenPremium : undefined}
              />
              <RareFriendsCounter
                count={Math.max(mutualFriends.length, friendsCountServer)}
                isBR={isBR}
                onClick={() => {
                  if (mutualFriends.length > 0 || incomingFriendRequests.length > 0) {
                    friendsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }
                }}
              />
            </div>

            {/* Bio Directly Beneath @username */}
            {bio ? (
              <p className="mt-2 text-xs sm:text-sm font-semibold leading-relaxed text-neutral-700 whitespace-pre-line">
                {bio}
              </p>
            ) : (
              <p className="mt-2 text-xs font-medium text-neutral-400">
                {isBR
                  ? 'Toque em Editar perfil para contar um pouco sobre você.'
                  : 'Tap Edit profile to share a short bio.'}
              </p>
            )}

            {/* Compact Transparent MiniDisc 30s Music Widget Directly Beneath Bio */}
            <ProfileMiniDiscPlayer
              music={profileMusic}
              isOwner
              isBR={isBR}
              autoPlayOnMount={false}
              onSaveMusic={async (next) => {
                setProfileMusic(next);
                await persistProfile({ profileMusic: next } as any);
              }}
              onShowToast={onShowToast}
            />
          </div>
        </div>

        {/* EDIT PROFILE DRAWER CARD */}
        {isEditing && (
          <form
            onSubmit={handleSaveAll}
            className="rounded-3xl border-3 border-black bg-white p-4 shadow-[4px_4px_0px_#000000] space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-neutral-900">
                {isBR ? 'Editar Perfil' : 'Edit Profile'}
              </h3>
              <CoquetteBowAccent size={17} className="text-[#E04382]" />
            </div>

            {/* Photo & Banner Upload Inside Edit Drawer */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-2xl border-2 border-black bg-neutral-50 px-3 py-2 text-xs font-black text-neutral-900 shadow-[1.5px_1.5px_0px_#000000] hover:bg-neutral-100 cursor-pointer"
              >
                <ImagePlus size={15} strokeWidth={2.3} />
                <span>{isBR ? 'Foto do perfil' : 'Profile photo'}</span>
              </button>
              <button
                type="button"
                onClick={() => bannerInputRef.current?.click()}
                className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-2xl border-2 border-black bg-neutral-50 px-3 py-2 text-xs font-black text-neutral-900 shadow-[1.5px_1.5px_0px_#000000] hover:bg-neutral-100 cursor-pointer"
              >
                <ImagePlus size={15} strokeWidth={2.3} />
                <span>{isBR ? 'Galeria (Banner)' : 'Gallery Banner'}</span>
              </button>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                onChange={handleUploadAvatar}
                className="hidden"
              />
              <input
                ref={bannerInputRef}
                type="file"
                accept="image/*"
                onChange={handleUploadBanner}
                className="hidden"
              />
            </div>

            {/* Exclusive Profile-Only Banner Presets */}
            <div>
              <div className="text-[10px] font-black uppercase tracking-wider text-neutral-600 mb-1.5">
                {isBR ? 'Cores & Padrões Exclusivos do Perfil' : 'Exclusive Profile Banners'}
              </div>
              <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                {PROFILE_BANNER_PRESETS.map((preset) => {
                  const presetVal = `${PROFILE_PRESET_PREFIX}${preset.id}`;
                  const selected = bannerUrl === presetVal;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={async () => {
                        setBannerUrl(presetVal);
                        try {
                          await persistProfile({ bannerUrl: presetVal });
                        } catch {}
                      }}
                      title={isBR ? preset.label : preset.labelEn}
                      style={{ background: preset.cssBackground }}
                      className={`relative h-11 w-16 shrink-0 rounded-xl border-2 border-black cursor-pointer transition-transform ${
                        selected ? 'ring-2 ring-[#F26398] scale-105' : 'opacity-90 hover:opacity-100'
                      }`}
                    >
                      {selected && (
                        <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full border border-black bg-[#F26398] text-white">
                          <Check size={10} strokeWidth={3} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Fields */}
            <div className="space-y-3">
              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-neutral-600 mb-1">
                  {isBR ? 'Nome de exibição' : 'Display name'}
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={isBR ? 'Seu nome' : 'Your name'}
                  className="w-full rounded-xl border-2 border-black bg-neutral-50 px-3 py-2 text-xs font-bold text-neutral-900 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-neutral-600 mb-1">
                  {isBR ? 'Nome de usuário (@)' : 'Username (@)'}
                </label>
                <input
                  type="text"
                  maxLength={32}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="suaconta"
                  className="w-full rounded-xl border-2 border-black bg-neutral-50 px-3 py-2 text-xs font-bold text-neutral-900 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-neutral-600 mb-1">
                  {isBR ? 'Biografia' : 'Bio'}
                </label>
                <textarea
                  rows={2}
                  maxLength={220}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder={isBR ? 'Conte um pouco sobre você...' : 'Tell something about you...'}
                  className="w-full rounded-xl border-2 border-black bg-neutral-50 px-3 py-2 text-xs font-semibold text-neutral-900 focus:bg-white focus:outline-none resize-none"
                />
              </div>

              {/* Compact Private Profile Toggle (ONLY inside Edit Profile) */}
              <div className="flex items-center justify-between gap-2 rounded-xl border-1.5 border-black bg-neutral-50 px-3 py-2">
                <div className="flex items-center gap-2 min-w-0">
                  <StopMotionLockIcon size={15} className="text-[#6B1237]" />
                  <span className="text-xs font-black text-neutral-900 truncate">
                    {isBR ? 'Conta privada' : 'Private account'}
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isPrivate}
                  disabled={isUpdatingPrivacy}
                  onClick={handleTogglePrivacy}
                  className={`tucky-toggle-track relative h-6 w-11 shrink-0 rounded-full border-2 border-black transition-colors cursor-pointer ${
                    isPrivate ? 'bg-[#F26398] is-on' : 'bg-neutral-200'
                  }`}
                  aria-label={isBR ? 'Alternar conta privada' : 'Toggle private account'}
                >
                  <span
                    className={`tucky-toggle-thumb absolute top-0.5 h-4 w-4 rounded-full border-1.5 border-black bg-white transition-transform ${
                      isPrivate ? 'left-5' : 'left-0.5'
                    }`}
                  />
                </button>
              </div>

              {/* Social Links Manager */}
              <div className="rounded-2xl border-2 border-black/15 bg-neutral-50 p-3 space-y-2.5">
                <div className="text-[10px] font-black uppercase tracking-wider text-neutral-700">
                  {isBR ? 'Redes sociais no topo do perfil' : 'Profile social icons'}
                </div>

                <div className="grid grid-cols-4 gap-1.5">
                  {SOCIAL_PLATFORMS.map((plat) => {
                    const vis = SOCIAL_PLATFORM_VISUALS[plat];
                    const selected = newPlatform === plat;
                    return (
                      <button
                        key={plat}
                        type="button"
                        onClick={() => setNewPlatform(plat)}
                        style={{ background: selected ? vis.brandBg : '#FFFFFF' }}
                        className={`flex flex-col items-center justify-center gap-1 rounded-xl border-2 border-black py-1.5 px-1 text-[10px] font-black cursor-pointer transition-all ${
                          selected ? 'ring-2 ring-[#F26398] scale-[1.02]' : 'opacity-80 hover:opacity-100'
                        }`}
                      >
                        <StopMotionSocialIcon platform={plat} size={17} />
                        <span className="truncate max-w-full">{vis.label.split(' ')[0]}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={newUrlInput}
                    onChange={(e) => setNewUrlInput(e.target.value)}
                    placeholder={SOCIAL_PLATFORM_VISUALS[newPlatform]?.placeholder || 'https://...'}
                    className="flex-1 rounded-xl border-2 border-black bg-white px-3 py-2 text-xs font-bold text-neutral-900 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddSocialLink}
                    disabled={!newUrlInput.trim()}
                    className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-xl border-2 border-black bg-[#F26398] px-3 py-2 text-xs font-black text-white shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    <Plus size={14} strokeWidth={2.8} />
                    <span>{isBR ? 'Adicionar' : 'Add'}</span>
                  </button>
                </div>

                {socialLinks.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {socialLinks.map((item, idx) => {
                      const vis = SOCIAL_PLATFORM_VISUALS[item.platform] || SOCIAL_PLATFORM_VISUALS.website;
                      return (
                        <div
                          key={`${item.id}-${idx}`}
                          style={{ background: vis.brandBg }}
                          className="inline-flex items-center gap-1.5 rounded-xl border-1.5 border-black px-2 py-1"
                        >
                          <StopMotionSocialIcon platform={item.platform} size={16} />
                          <button
                            type="button"
                            onClick={() => handleRemoveSocialLink(item.id)}
                            className="inline-flex h-5 w-5 items-center justify-center rounded-md text-rose-700 hover:bg-white/60 cursor-pointer"
                            aria-label={isBR ? 'Remover rede social' : 'Remove social link'}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="flex-1 min-h-[42px] rounded-2xl border-2 border-black bg-neutral-100 text-xs font-black text-neutral-800 cursor-pointer"
              >
                {isBR ? 'Cancelar' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-2xl border-2.5 border-black bg-[#F26398] text-xs font-black text-white shadow-[2.5px_2.5px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] cursor-pointer disabled:opacity-70"
              >
                {isSaving && <Loader2 size={14} className="animate-spin" />}
                <span>{isBR ? 'Salvar Perfil' : 'Save Profile'}</span>
              </button>
            </div>
          </form>
        )}

        {/* DAILY MOOD CARD ("Meu Momento") */}
        {(() => {
          const activeMoodMeta = getMoodMeta(dailyMood.mood);
          const saveMood = (nextMood: string, nextThought: string) => {
            const payload = {
              mood: nextMood,
              thought: nextThought.trim(),
              updatedAt: new Date().toISOString(),
            };
            setDailyMood(payload);
            try {
              localStorage.setItem(moodStorageKey, JSON.stringify(payload));
            } catch {}
            persistProfile({ dailyMood: payload } as any).catch(() => {});
          };

          return (
            <section
              ref={moodSectionRef}
              className="rounded-3xl border-2.5 border-black bg-white p-4 shadow-[4px_4px_0px_#000000]"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border-1.5 border-black"
                    style={{ backgroundColor: activeMoodMeta.bg }}
                    aria-hidden="true"
                  >
                    <MoodMiniIllustration moodId={dailyMood.mood} size={23} />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[10.5px] font-bold text-neutral-500">
                      {isBR ? 'Meu momento de hoje' : 'My mood today'}
                    </div>
                    <div className="truncate text-sm font-black text-neutral-900">
                      {isBR ? activeMoodMeta.labelPt : activeMoodMeta.labelEn}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setMoodThoughtDraft(dailyMood.thought);
                    setIsEditingMood((v) => !v);
                  }}
                  className="min-h-[36px] shrink-0 rounded-xl border-1.5 border-black bg-neutral-50 px-3 py-1 text-[11px] font-black text-neutral-900 hover:bg-neutral-100 cursor-pointer"
                >
                  {isEditingMood ? (isBR ? 'Fechar' : 'Done') : (isBR ? 'Mudar' : 'Update')}
                </button>
              </div>

              {dailyMood.thought && !isEditingMood && (
                <p className="mt-2.5 text-xs font-semibold leading-relaxed text-neutral-700">
                  “{dailyMood.thought}”
                </p>
              )}

              {!dailyMood.thought && !isEditingMood && (
                <p className="mt-2 text-[11.5px] font-medium text-neutral-400">
                  {isBR
                    ? 'Registre em 1 frase seu pensamento — aparece como nuvem fofa ao lado da sua foto.'
                    : 'Add a quick thought — it floats as a cute cloud beside your avatar.'}
                </p>
              )}

              {isEditingMood && (
                <div className="mt-3 pt-3 border-t border-black/10 space-y-2.5">
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                    {DAILY_MOOD_OPTIONS.map((opt) => {
                      const active = dailyMood.mood === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => saveMood(opt.id, moodThoughtDraft)}
                          style={{ backgroundColor: active ? opt.bg : '#FFFFFF' }}
                          className={`flex flex-col items-center justify-center gap-1 rounded-2xl border-1.5 border-black px-2 py-2 text-[10.5px] font-black text-neutral-900 cursor-pointer transition-all ${
                            active ? 'ring-2 ring-[#F26398] scale-[1.02]' : 'opacity-85 hover:opacity-100'
                          }`}
                        >
                          <MoodMiniIllustration moodId={opt.id} size={22} />
                          <span className="truncate max-w-full">{isBR ? opt.labelPt : opt.labelEn}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={90}
                      value={moodThoughtDraft}
                      onChange={(e) => setMoodThoughtDraft(e.target.value)}
                      placeholder={
                        isBR ? 'Pensamento rápido do dia...' : 'Short thought for today...'
                      }
                      className="flex-1 rounded-xl border-2 border-black bg-neutral-50 px-3 py-2 text-xs font-semibold text-neutral-900 focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        saveMood(dailyMood.mood, moodThoughtDraft);
                        setIsEditingMood(false);
                        onShowToast(isBR ? 'Momento atualizado!' : 'Mood updated!');
                      }}
                      className="min-h-[38px] shrink-0 rounded-xl border-2 border-black bg-[#F26398] px-3.5 text-xs font-black text-white shadow-[1.5px_1.5px_0px_#000000] cursor-pointer"
                    >
                      {isBR ? 'Salvar' : 'Save'}
                    </button>
                  </div>
                </div>
              )}
            </section>
          );
        })()}

        {/* FRIENDS & INCOMING MUTUAL FRIEND REQUESTS */}
        {(incomingFriendRequests.length > 0 || mutualFriends.length > 0) && (
          <section
            ref={friendsSectionRef}
            className="rounded-3xl border-2.5 border-black bg-white p-4 shadow-[4px_4px_0px_#000000] space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users size={16} className="text-neutral-900" />
                <h3 className="text-sm font-black tracking-tight text-neutral-900">
                  {isBR ? 'Amigos no Tucky' : 'Tucky Friends'}
                </h3>
              </div>
              <span className="rounded-full border border-black/25 bg-neutral-100 px-2.5 py-0.5 text-[11px] font-black text-neutral-700 tabular-nums">
                {mutualFriends.length}
              </span>
            </div>

            {incomingFriendRequests.length > 0 && (
              <div className="space-y-2 rounded-2xl border-2 border-black/15 bg-[#FFF5F9] p-3">
                <span className="block text-[11px] font-black text-[#6B1237]">
                  {isBR
                    ? `Pedidos de amizade (${incomingFriendRequests.length})`
                    : `Friend requests (${incomingFriendRequests.length})`}
                </span>
                {incomingFriendRequests.map((reqUser) => (
                  <div
                    key={reqUser.userId}
                    className="flex items-center justify-between gap-2 rounded-xl border border-black/15 bg-white px-2.5 py-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="h-8 w-8 rounded-full border border-black bg-[#FFE1EE] overflow-hidden flex items-center justify-center shrink-0">
                        {reqUser.avatarUrl ? (
                          <img
                            src={reqUser.avatarUrl}
                            alt={reqUser.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="text-xs font-black text-[#4A1D2F]">
                            {(reqUser.name || 'T').charAt(0).toUpperCase()}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <span className="block truncate text-xs font-black text-neutral-900">
                          {reqUser.name}
                        </span>
                        {reqUser.username && (
                          <span className="block truncate text-[10.5px] font-bold text-neutral-400">
                            @{reqUser.username.replace(/^@+/, '')}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await api.acceptFriendRequest(reqUser.userId);
                            setIncomingFriendRequests((prev) =>
                              prev.filter((u) => u.userId !== reqUser.userId)
                            );
                            setMutualFriends((prev) =>
                              prev.some((f) => f.userId === reqUser.userId)
                                ? prev
                                : [{ ...reqUser, status: 'accepted' }, ...prev]
                            );
                            onShowToast(isBR ? 'Amizade aceita!' : 'Friend added!');
                          } catch {
                            onShowToast(isBR ? 'Erro ao aceitar pedido.' : 'Failed to accept.', 'error');
                          }
                        }}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border-1.5 border-black bg-[#72D67B] px-2.5 text-[11px] font-black text-neutral-900 cursor-pointer"
                      >
                        <Check size={12} strokeWidth={2.8} />
                        <span>{isBR ? 'Aceitar' : 'Accept'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await api.removeFriendship(reqUser.userId);
                            setIncomingFriendRequests((prev) =>
                              prev.filter((u) => u.userId !== reqUser.userId)
                            );
                          } catch {}
                        }}
                        className="inline-flex min-h-[34px] items-center justify-center rounded-xl border-1.5 border-black bg-white px-2 text-neutral-600 cursor-pointer"
                        aria-label={isBR ? 'Recusar' : 'Decline'}
                      >
                        <X size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {mutualFriends.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {mutualFriends.map((friend) => (
                  <div
                    key={friend.userId}
                    className="inline-flex items-center gap-2 rounded-full border-1.5 border-[#4A1D2F] bg-[#FFFDF9] pl-1.5 pr-2 py-1"
                  >
                    <div className="h-6 w-6 rounded-full border border-[#4A1D2F] bg-[#FFE1EE] overflow-hidden flex items-center justify-center shrink-0">
                      {friend.avatarUrl ? (
                        <img
                          src={friend.avatarUrl}
                          alt={friend.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="text-[10px] font-black text-[#4A1D2F]">
                          {(friend.name || 'T').charAt(0).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-black text-[#4A1D2F] max-w-[110px] truncate">
                      {friend.name}
                    </span>
                    <span aria-hidden="true" className="text-xs leading-none">
                      🫂
                    </span>
                    {onOpenPrivateChat && (
                      <button
                        type="button"
                        onClick={() => onOpenPrivateChat(friend.userId)}
                        className="flex h-6 w-6 items-center justify-center rounded-full border border-[#4A1D2F] bg-[#F26398] text-white hover:bg-[#E04B83] cursor-pointer"
                        aria-label={isBR ? `Conversar com ${friend.name}` : `Chat with ${friend.name}`}
                        title={isBR ? 'Abrir chat privado' : 'Open private chat'}
                      >
                        <MessageCircle size={12} strokeWidth={2.5} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* PROFILE SHOWCASE ("Minha Vitrine": Coleções, Posts, Comentários, Salvos & Favoritos) */}
        {(() => {
          const rootCollections = collections.filter((c) => !c.parentId);
          const publishedCollectionIds = new Set(
            myPosts
              .map((p) => p.linkedCollection?.id)
              .filter(Boolean) as string[]
          );
          const publicShowcaseCollections = rootCollections.filter(
            (c) => Boolean(c.isPublic) || publishedCollectionIds.has(c.id)
          );
          const pinnedLinks = links.filter((l) => !l.deletedAt && l.isPinned);
          const pinnedNotes = notesList.filter((n) => n.isPinned);
          const favoritesCount = pinnedLinks.length + pinnedNotes.length;

          const renderFeedPostCompact = (post: FeedPost, allowPin = false) => {
            const styledLinkYt = post.styledLink ? parseYouTubeUrl(post.styledLink.url) : null;
            const textYt = !styledLinkYt ? extractFirstYouTubeFromText(post.content) : null;
            const videoMedia = post.mediaUrls?.find(
              (m) => m.type === 'video' || /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(m.url)
            );
            const photoList = !videoMedia && post.mediaUrls ? post.mediaUrls.slice(0, 4) : [];

            return (
              <div
                key={post.id}
                onClick={() => onOpenFeedPost?.(post.id)}
                className="rounded-2xl border-2 border-black bg-[#FFFDF9] p-3.5 shadow-[2px_2px_0px_#000000] hover:bg-white transition-colors cursor-pointer space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-neutral-500">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {post.isPinned && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#4A1D2F]/25 bg-[#FFE3EF] px-2 py-0.5 text-[9.5px] font-black text-[#4A1D2F]">
                        <Pin size={9} className="fill-[#F26398] text-[#4A1D2F]" />
                        <span>{isBR ? 'Fixado' : 'Pinned'}</span>
                      </span>
                    )}
                    <span className="truncate font-black text-neutral-800">
                      {post.author?.name || name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span>{formatRelativeTime(post.createdAt, isBR)}</span>
                    {allowPin && (
                      <button
                        type="button"
                        onClick={(e) => handleTogglePinMyPost(post, e)}
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-black transition-colors cursor-pointer ${
                          post.isPinned
                            ? 'border-[#4A1D2F] bg-[#F26398] text-white'
                            : 'border-[#4A1D2F]/25 bg-[#FFF0F6] text-[#4A1D2F] hover:bg-[#FFE3EF]'
                        }`}
                        title={
                          post.isPinned
                            ? isBR
                              ? 'Desafixar publicação'
                              : 'Unpin post'
                            : isBR
                            ? 'Fixar no topo do perfil'
                            : 'Pin to profile top'
                        }
                      >
                        <Pin size={10} className={post.isPinned ? 'fill-white' : ''} />
                        <span>{post.isPinned ? (isBR ? 'Fixado' : 'Pinned') : isBR ? 'Fixar' : 'Pin'}</span>
                      </button>
                    )}
                  </div>
                </div>

                {post.content && (
                  <p className="text-xs font-medium text-neutral-900 leading-relaxed whitespace-pre-line line-clamp-4">
                    {post.content}
                  </p>
                )}

                {post.styledLink && styledLinkYt ? (
                  <div onClick={(e) => e.stopPropagation()}>
                    <YouTubePreviewCard
                      video={styledLinkYt}
                      title={post.styledLink.title}
                      caption={post.styledLink.caption}
                      isBR={isBR}
                    />
                  </div>
                ) : post.styledLink ? (
                  <div onClick={(e) => e.stopPropagation()}>
                    <StyledLinkCard
                      link={post.styledLink}
                      onOpen={() => onOpenFeedPost?.(post.id)}
                      isBR={isBR}
                    />
                  </div>
                ) : textYt ? (
                  <div onClick={(e) => e.stopPropagation()}>
                    <YouTubePreviewCard video={textYt} isBR={isBR} />
                  </div>
                ) : null}

                {videoMedia && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="overflow-hidden rounded-2xl border-2 border-[#4A1D2F] bg-[#190910]"
                  >
                    <TuckyVideoPlayer
                      src={videoMedia.url}
                      durationHintSec={videoMedia.durationSec}
                      aspectRatio={videoMedia.aspectRatio}
                      syncedMusic={
                        post.musicAttachment?.replaceVideoAudio ? post.musicAttachment : null
                      }
                      isBR={isBR}
                    />
                  </div>
                )}

                {photoList.length > 0 && (
                  <div
                    className={`grid gap-2 ${
                      photoList.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
                    }`}
                  >
                    {photoList.map((media, idx) => {
                      const aspectClass =
                        photoList.length === 1
                          ? media.aspectRatio === '16:9'
                            ? 'aspect-video w-full'
                            : media.aspectRatio === '9:16'
                            ? 'aspect-[9/16] max-h-[55vh] w-auto max-w-full mx-auto'
                            : media.aspectRatio === '1:1'
                            ? 'aspect-square max-h-96 w-full mx-auto'
                            : 'max-h-60'
                          : media.aspectRatio === '16:9'
                          ? 'aspect-video'
                          : media.aspectRatio === '9:16'
                          ? 'aspect-[9/16]'
                          : media.aspectRatio === '1:1'
                          ? 'aspect-square'
                          : 'h-32';
                      return (
                        <div
                          key={`${media.url.slice(0, 20)}-${idx}`}
                          className={`relative overflow-hidden rounded-xl border border-black/25 bg-[#FFEAF2] ${aspectClass}`}
                        >
                          <img
                            src={media.url}
                            alt=""
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        </div>
                      );
                    })}
                  </div>
                )}

                {post.musicAttachment &&
                  !(videoMedia && post.musicAttachment.replaceVideoAudio) && (
                    <div onClick={(e) => e.stopPropagation()}>
                      <ProfileMiniDiscPlayer
                        music={post.musicAttachment}
                        isOwner={false}
                        isBR={isBR}
                        compactMargin
                        stopClickPropagation
                      />
                    </div>
                  )}

                {post.linkedCollection && (
                  <div className="flex items-center gap-2 rounded-xl border border-black/20 bg-white px-2.5 py-2">
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-black"
                      style={{ backgroundColor: post.linkedCollection.color }}
                    >
                      <IconRenderer icon={post.linkedCollection.icon} size={14} />
                    </span>
                    <span className="truncate text-xs font-black text-neutral-900">
                      {post.linkedCollection.name}
                    </span>
                  </div>
                )}

                <div className="flex items-center gap-2 pt-0.5 text-[11px] font-black text-neutral-500 tabular-nums">
                  <button
                    type="button"
                    onClick={(e) => handleTogglePostLike(post, e)}
                    className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-2 py-1 transition-transform active:scale-90 cursor-pointer ${
                      post.isLiked
                        ? 'bg-[#FFE3EF]/75 text-[#E03A76]'
                        : 'hover:bg-neutral-100 text-neutral-600'
                    }`}
                    aria-label={isBR ? 'Curtir publicação' : 'Like post'}
                  >
                    <Heart
                      size={14}
                      strokeWidth={2.3}
                      className={post.isLiked ? 'fill-[#F26398] text-[#F26398]' : ''}
                    />
                    <span>{post.likesCount}</span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleOpenPostComments(post, e)}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-2 py-1 text-neutral-600 hover:bg-[#FFF0F6] hover:text-[#4A1D2F] transition-transform active:scale-90 cursor-pointer"
                    aria-label={isBR ? 'Ver comentários' : 'View comments'}
                  >
                    <MessageCircle size={14} strokeWidth={2.3} />
                    <span>{post.commentsCount}</span>
                  </button>
                </div>
              </div>
            );
          };

          return (
            <section className="rounded-3xl border-2.5 border-black bg-white p-4 shadow-[4px_4px_0px_#000000] space-y-3.5">
              <div className="flex flex-col gap-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-black tracking-tight text-neutral-900">
                      {isBR ? 'Minha Vitrine' : 'My Showcase'}
                    </h3>
                    {isPrivate && (
                      <div className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-neutral-500">
                        <StopMotionLockIcon size={12} className="text-[#6B1237]" />
                        <span>
                          {isBR
                            ? 'Conta privada · visível somente para você'
                            : 'Private account · visible only to you'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Scrollable Segmented Tabs: Posts | Coleções | Comentários | Salvos | Favoritos */}
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar rounded-xl border-1.5 border-black bg-neutral-100 p-1">
                  {(
                    [
                      {
                        id: 'posts',
                        label: `Posts (${myPosts.length})`,
                      },
                      {
                        id: 'collections',
                        label: `${isBR ? 'Coleções' : 'Collections'} (${publicShowcaseCollections.length})`,
                      },
                      {
                        id: 'comments',
                        label: `${isBR ? 'Comentários' : 'Comments'} (${myComments.length})`,
                      },
                      {
                        id: 'saved',
                        label: `${isBR ? 'Salvos' : 'Saved'} (${savedPosts.length})`,
                      },
                      {
                        id: 'favorites',
                        label: `${isBR ? 'Favoritos' : 'Favorites'} (${favoritesCount})`,
                      },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setShowcaseTab(tab.id)}
                      className={`min-h-[34px] shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-black transition-colors cursor-pointer whitespace-nowrap ${
                        showcaseTab === tab.id
                          ? 'bg-white text-neutral-900 shadow-xs'
                          : 'text-neutral-600 hover:text-neutral-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {showcaseTab === 'collections' ? (
                publicShowcaseCollections.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-black/20 bg-neutral-50/80 p-5 text-center">
                    <FolderOpen size={22} className="mx-auto text-neutral-400" />
                    <p className="mt-2 text-xs font-bold text-neutral-600">
                      {isBR
                        ? 'Apenas coleções marcadas como públicas ou publicadas no Feed Global aparecem aqui.'
                        : 'Only public collections or collections shared to the Global Feed appear here.'}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    {publicShowcaseCollections.map((col) => {
                      const colLinksCount = links.filter(
                        (l) => !l.deletedAt && l.collectionId === col.id
                      ).length;
                      const subCount = collections.filter((c) => c.parentId === col.id).length;

                      return (
                        <button
                          key={col.id}
                          type="button"
                          onClick={() => onOpenCollection?.(col)}
                          className="group relative flex flex-col items-start rounded-2xl border-2 border-black bg-[#FFFDF9] p-3 text-left shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none hover:bg-white transition-all cursor-pointer"
                        >
                          <div className="flex w-full items-center justify-between gap-2">
                            <span
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-1.5 border-black text-neutral-900 shadow-xs"
                              style={{ backgroundColor: col.color }}
                            >
                              <IconRenderer icon={col.icon} size={17} />
                            </span>
                            {col.paperSticker && isPaper2DIconId(col.paperSticker) && (
                              <Paper2DIcon id={col.paperSticker} size={22} />
                            )}
                          </div>
                          <span className="mt-2.5 w-full truncate text-xs font-black text-neutral-900">
                            {col.name}
                          </span>
                          <span className="mt-0.5 text-[10.5px] font-semibold text-neutral-500 tabular-nums">
                            {colLinksCount} {colLinksCount === 1 ? 'link' : 'links'}
                            {subCount > 0 ? ` · ${subCount} sub` : ''}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )
              ) : showcaseTab === 'posts' ? (
                isLoadingFeedActivity ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 size={20} className="animate-spin text-neutral-400" />
                  </div>
                ) : myPosts.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-black/20 bg-neutral-50/80 p-5 text-center space-y-1.5">
                    <MessageCircle size={20} className="mx-auto text-neutral-400" />
                    <p className="text-xs font-bold text-neutral-600">
                      {isBR
                        ? 'Você ainda não publicou no Feed Global.'
                        : 'You have not posted on the Global Feed yet.'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {myPosts.map((post) => renderFeedPostCompact(post, true))}
                  </div>
                )
              ) : showcaseTab === 'comments' ? (
                isLoadingFeedActivity ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 size={20} className="animate-spin text-neutral-400" />
                  </div>
                ) : myComments.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-black/20 bg-neutral-50/80 p-5 text-center space-y-1.5">
                    <MessageCircle size={20} className="mx-auto text-neutral-400" />
                    <p className="text-xs font-bold text-neutral-600">
                      {isBR
                        ? 'Seus comentários no Feed Global aparecerão aqui.'
                        : 'Your Global Feed comments will appear here.'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {myComments.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleOpenCommentActivityPost(item.postId)}
                        className="w-full rounded-2xl border-2 border-black bg-[#FFFDF9] p-3 text-left shadow-[2px_2px_0px_#000000] hover:bg-white transition-colors cursor-pointer space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-[10.5px] font-bold text-neutral-500">
                          <span className="truncate">
                            {isBR ? 'Comentado em' : 'Commented on'}{' '}
                            {item.postAuthorName || 'Tucky'}
                          </span>
                          <span className="shrink-0">
                            {formatRelativeTime(item.createdAt, isBR)}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-neutral-900 leading-relaxed">
                          {item.content}
                        </p>
                        {item.postPreview && (
                          <p className="truncate rounded-xl border border-black/10 bg-white px-2.5 py-1.5 text-[11px] font-medium text-neutral-500">
                            “{item.postPreview}”
                          </p>
                        )}
                      </button>
                    ))}
                  </div>
                )
              ) : showcaseTab === 'saved' ? (
                isLoadingFeedActivity ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 size={20} className="animate-spin text-neutral-400" />
                  </div>
                ) : savedPosts.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-black/20 bg-neutral-50/80 p-5 text-center space-y-1.5">
                    <Bookmark size={20} className="mx-auto text-neutral-400" />
                    <p className="text-xs font-bold text-neutral-600">
                      {isBR
                        ? 'Posts salvos pelo menu ··· no Feed aparecerão aqui.'
                        : 'Posts saved via ··· in the Feed will appear here.'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">{savedPosts.map((post) => renderFeedPostCompact(post, false))}</div>
                )
              ) : favoritesCount === 0 ? (
                <div className="rounded-2xl border border-dashed border-black/20 bg-neutral-50/80 p-5 text-center space-y-2">
                  <Pin size={20} className="mx-auto text-neutral-400" />
                  <p className="text-xs font-bold text-neutral-600">
                    {isBR
                      ? 'Fixe links ou páginas do Tucky Diário para exibi-los nos seus favoritos.'
                      : 'Pin links or Tucky Journal pages to showcase them here.'}
                  </p>
                  {onOpenNotesStudio && (
                    <button
                      type="button"
                      onClick={onOpenNotesStudio}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border-1.5 border-black bg-white px-3 py-1.5 text-[11px] font-black text-neutral-900 hover:bg-neutral-100 cursor-pointer"
                    >
                      <Feather size={13} />
                      <span>{isBR ? 'Abrir Tucky Diário' : 'Open Tucky Journal'}</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Pinned Diary Pages with Mini Banner */}
                  {pinnedNotes.length > 0 && (
                    <div className="grid grid-cols-2 gap-2.5">
                      {pinnedNotes.map((note) => {
                        const banner = resolveNoteBannerUrl(note.banner);
                        const noteTheme = getNoteTheme(note.themeId);
                        return (
                          <button
                            key={note.id}
                            type="button"
                            onClick={() => onOpenNote?.(note.id)}
                            className="flex flex-col overflow-hidden rounded-2xl border-2 border-black bg-white text-left shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-pointer"
                          >
                            <div
                              className="h-11 w-full overflow-hidden border-b border-black/10"
                              style={{
                                background: banner
                                  ? noteTheme.cardSurface
                                  : `linear-gradient(135deg, ${noteTheme.cardSurface} 0%, ${noteTheme.accent}44 100%)`,
                              }}
                            >
                              {banner && (
                                <img
                                  src={banner}
                                  alt={note.title || 'Diário'}
                                  referrerPolicy="no-referrer"
                                  className="h-full w-full object-cover"
                                />
                              )}
                            </div>
                            <div className="p-2.5">
                              <span className="block truncate text-xs font-black text-neutral-900">
                                {note.title?.trim() || (isBR ? 'Página fixada' : 'Pinned page')}
                              </span>
                              <span className="mt-0.5 block truncate text-[10px] font-semibold text-neutral-500">
                                {isBR ? 'Diário' : 'Journal'}
                                {note.mood ? ` · ${note.mood}` : ''}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Pinned Links */}
                  {pinnedLinks.length > 0 && (
                    <div className="space-y-2">
                      {pinnedLinks.slice(0, 6).map((link) => {
                        const video = isVideoLink(link);
                        return (
                          <button
                            key={link.id}
                            type="button"
                            onClick={() => onOpenLink?.(link)}
                            className="flex w-full items-center gap-3 rounded-2xl border-2 border-black bg-[#FFFDF9] p-2.5 text-left shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none hover:bg-white transition-all cursor-pointer"
                          >
                            <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-black/15 bg-neutral-100 flex items-center justify-center">
                              {link.imageUrl ? (
                                <img
                                  src={link.imageUrl}
                                  alt={link.title}
                                  referrerPolicy="no-referrer"
                                  className="h-full w-full object-cover"
                                />
                              ) : link.favicon ? (
                                <img
                                  src={link.favicon}
                                  alt=""
                                  referrerPolicy="no-referrer"
                                  className="h-5 w-5 object-contain"
                                />
                              ) : (
                                <Pin size={15} className="text-neutral-400" />
                              )}
                              {video && (
                                <span className="absolute inset-0 flex items-center justify-center bg-black/35 text-white">
                                  <Play size={13} className="fill-white" />
                                </span>
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <span className="block truncate text-xs font-black text-neutral-900">
                                {link.title || link.domain}
                              </span>
                              <span className="mt-0.5 block truncate text-[10.5px] font-semibold text-neutral-500">
                                {link.domain}
                              </span>
                            </div>

                            {link.paperSticker && isPaper2DIconId(link.paperSticker) && (
                              <Paper2DIcon id={link.paperSticker} size={22} />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </section>
          );
        })()}
      </div>

      {/* Overlaid Post Comments Thread directly above Profile */}
      {activeCommentPost && (
        <div className="fixed inset-0 z-[120] overflow-y-auto bg-[#FADCE8] flex flex-col">
          <FeedCommentsView
            post={activeCommentPost}
            comments={commentsList}
            isLoading={isLoadingComments}
            currentUserId={currentUserId}
            isBR={isBR}
            sort={commentSort}
            onChangeSort={handleChangeCommentSort}
            onBack={() => setActiveCommentPost(null)}
            onTogglePostLike={(p) => handleTogglePostLike(p)}
            onTogglePostSave={handleTogglePostSave}
            onVotePoll={async (p, optionId) => {
              try {
                const poll = await api.voteFeedPoll(p.id, optionId);
                syncPostPatch(p.id, (prev) => ({ ...prev, poll }));
              } catch {
                onShowToast?.(isBR ? 'Não foi possível votar.' : 'Could not vote.', 'error');
              }
            }}
            onReportPost={async (p, reason) => {
              try {
                await api.reportFeedContent({ targetType: 'post', targetId: p.id, reason });
                onShowToast?.(isBR ? 'Denúncia enviada.' : 'Report submitted.');
              } catch {
                onShowToast?.(isBR ? 'Erro ao denunciar.' : 'Failed to report.', 'error');
              }
            }}
            onBlockUser={async (uid) => {
              try {
                await api.blockFeedUser(uid);
                setActiveCommentPost(null);
                onShowToast?.(isBR ? 'Usuário bloqueado.' : 'User blocked.');
              } catch {}
            }}
            onDeletePost={handleDeleteProfilePost}
            onOpenAuthor={() => setActiveCommentPost(null)}
            onOpenStyledLink={(link: StyledLinkAttachment) => {
              if (link?.url) {
                try {
                  const u = new URL(link.url);
                  if (u.protocol === 'http:' || u.protocol === 'https:') {
                    const nowIso = new Date().toISOString();
                    onOpenLink?.({
                      id: link.url,
                      url: link.url,
                      title: link.title || link.domain || link.url,
                      description: link.caption || '',
                      domain: link.domain || u.hostname,
                      collectionId: '',
                      intention: 'guardar',
                      when: 'sem_pressa',
                      status: 'pendente',
                      tags: [],
                      isPinned: false,
                      createdAt: nowIso,
                      updatedAt: nowIso,
                      imageUrl: link.imageUrl,
                      favicon: link.favicon,
                      isVideo: link.isVideo,
                      videoUrl: link.videoUrl,
                    });
                  }
                } catch {}
              }
            }}
            onSubmitComment={handleSubmitComment}
            onToggleCommentLike={handleToggleCommentLike}
            onToggleCommentSave={handleToggleCommentSave}
            onReportComment={async (c, reason) => {
              try {
                await api.reportFeedContent({ targetType: 'comment', targetId: c.id, reason });
                onShowToast?.(isBR ? 'Comentário denunciado.' : 'Comment reported.');
              } catch {}
            }}
            onDeleteComment={handleDeleteComment}
          />
        </div>
      )}
    </div>
  );
};
