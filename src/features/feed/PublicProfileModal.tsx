import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  FolderOpen,
  Loader2,
  MessageCircle,
  ShieldBan,
  UserCheck,
  UserMinus,
  UserPlus,
  X,
} from 'lucide-react';
import {
  FeedPost,
  PublicUserProfile,
  StyledLinkAttachment,
} from '../../types';
import {
  RareAnimatedSeal,
  SOCIAL_PLATFORM_VISUALS,
  StopMotionLockIcon,
  StopMotionSocialIcon,
} from '../../components/DuotoneIcons';
import { IconRenderer } from '../../components/IconRenderer';
import { PROFILE_BANNER_PRESETS, Paper2DIcon, isPaper2DIconId } from '../../components/Paper2DIcons';
import { FeedPostCard } from './FeedPostCard';
import { formatRelativeTime } from './feedStyles';
import { ProfileMiniDiscPlayer } from '../../components/ProfileMiniDiscPlayer';
import { ProfileCloudThoughtBubble, RareFriendsCounter } from '../../components/ProfileMoodWidgets';

interface PublicProfileModalProps {
  isOpen: boolean;
  userId: string | null;
  currentUserId?: string;
  isBR: boolean;
  profile: PublicUserProfile | null;
  isLoading: boolean;
  onClose: () => void;
  onSendFriendRequest: (userId: string) => Promise<void>;
  onAcceptFriendRequest: (userId: string) => Promise<void>;
  onRemoveFriend: (userId: string) => Promise<void>;
  onBlockUser: (userId: string, username?: string | null) => Promise<void>;
  onOpenPostComments: (post: FeedPost) => void;
  onOpenPostById: (postId: string) => void;
  onTogglePostLike: (post: FeedPost) => void;
  onTogglePostSave: (post: FeedPost) => void;
  onOpenStyledLink: (link: StyledLinkAttachment) => void;
  onReportPost: (post: FeedPost, reason: string) => void;
  onOpenChat?: (userId: string) => void;
}

const PROFILE_PRESET_PREFIX = 'profile-preset:';

export const PublicProfileModal: React.FC<PublicProfileModalProps> = ({
  isOpen,
  userId,
  currentUserId,
  isBR,
  profile,
  isLoading,
  onClose,
  onSendFriendRequest,
  onAcceptFriendRequest,
  onRemoveFriend,
  onBlockUser,
  onOpenPostComments,
  onOpenPostById,
  onTogglePostLike,
  onTogglePostSave,
  onOpenStyledLink,
  onReportPost,
  onOpenChat,
}) => {
  const [activeTab, setActiveTab] = useState<'posts' | 'comments' | 'collections'>('posts');
  const [isMutatingFriend, setIsMutatingFriend] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setActiveTab('posts');
    }
  }, [isOpen, userId]);

  if (!isOpen || !userId) return null;

  const isOwnProfile = Boolean(currentUserId && currentUserId === userId);
  const bannerVal = profile?.bannerUrl || `${PROFILE_PRESET_PREFIX}${PROFILE_BANNER_PRESETS[0].id}`;
  const activePreset = bannerVal.startsWith(PROFILE_PRESET_PREFIX)
    ? PROFILE_BANNER_PRESETS.find((b) => b.id === bannerVal.slice(PROFILE_PRESET_PREFIX.length)) ||
      PROFILE_BANNER_PRESETS[0]
    : null;
  const isCustomImage =
    !bannerVal.startsWith(PROFILE_PRESET_PREFIX) &&
    (bannerVal.startsWith('http') || bannerVal.startsWith('data:image/') || bannerVal.startsWith('/'));

  const handleDisplay = profile?.username
    ? `@${profile.username.replace(/^@+/, '')}`
    : `@${(profile?.name || 'tucky').toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 14)}`;

  const runFriendAction = async (fn: (id: string) => Promise<void>) => {
    if (!profile || isMutatingFriend) return;
    setIsMutatingFriend(true);
    try {
      await fn(profile.id);
    } finally {
      setIsMutatingFriend(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[110] flex flex-col bg-[#FADCE8] tucky-composer-expand">
      {/* Top Bar */}
      <div className="sticky top-0 z-20 flex items-center justify-between border-b-2 border-[#4A1D2F]/15 bg-[#FADCE8]/90 backdrop-blur-md px-4 py-3">
        <button
          type="button"
          onClick={onClose}
          className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-black bg-white text-neutral-900 shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] cursor-pointer"
          aria-label={isBR ? 'Voltar' : 'Back'}
        >
          <ArrowLeft size={19} strokeWidth={2.5} />
        </button>

        <h2 className="text-sm font-black text-neutral-900 truncate px-2">
          {profile?.name || (isBR ? 'Perfil' : 'Profile')}
        </h2>

        {!isOwnProfile && profile ? (
          <button
            type="button"
            onClick={() => onBlockUser(profile.id, profile.username)}
            className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-black bg-white text-rose-700 shadow-[2px_2px_0px_#000000] cursor-pointer"
            title={isBR ? `Bloquear ${handleDisplay}` : `Block ${handleDisplay}`}
            aria-label={isBR ? 'Bloquear usuário' : 'Block user'}
          >
            <ShieldBan size={17} />
          </button>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-black bg-white text-neutral-900 shadow-[2px_2px_0px_#000000] cursor-pointer"
            aria-label={isBR ? 'Fechar' : 'Close'}
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 pb-12 max-w-2xl w-full mx-auto space-y-4">
        {isLoading || !profile ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 size={24} className="animate-spin text-neutral-500" />
          </div>
        ) : (
          <>
            {/* Profile Hero Card */}
            <div className="rounded-3xl border-3 border-black bg-white shadow-[5px_5px_0px_#000000] overflow-hidden">
              <div className="relative h-32 sm:h-36 w-full overflow-hidden bg-white">
                <div
                  className="absolute inset-0"
                  style={{
                    background: activePreset ? activePreset.cssBackground : undefined,
                    WebkitMaskImage:
                      'linear-gradient(to bottom, black 50%, rgba(0,0,0,0.45) 78%, transparent 100%)',
                    maskImage:
                      'linear-gradient(to bottom, black 50%, rgba(0,0,0,0.45) 78%, transparent 100%)',
                  }}
                >
                  {isCustomImage && (
                    <img
                      src={bannerVal}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
              </div>

              <div className="px-4 sm:px-5 pb-5 relative z-10">
                <div className="flex items-end justify-between -mt-10 mb-3 gap-2">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="h-20 w-20 rounded-full border-3 border-black bg-[#FFE3EF] shadow-[3px_3px_0px_#000000] overflow-hidden shrink-0 ring-4 ring-white">
                      {profile.avatarUrl ? (
                        <img
                          src={profile.avatarUrl}
                          alt={profile.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center text-2xl font-black text-[#4A1D2F] bg-gradient-to-br from-[#FFD6E7] to-[#FF9BC2]">
                          {(profile.name || 'T').charAt(0).toUpperCase()}
                        </div>
                      )}
                    </div>

                    {profile.dailyMood && (
                      <div className="mb-2 hidden sm:block">
                        <ProfileCloudThoughtBubble mood={profile.dailyMood} isBR={isBR} />
                      </div>
                    )}
                  </div>

                  {/* Mutual Friendship Button */}
                  {!isOwnProfile && (
                    <div className="flex items-center gap-1.5">
                      {profile.friendshipStatus === 'none' && (
                        <button
                          type="button"
                          disabled={isMutatingFriend}
                          onClick={() => runFriendAction(onSendFriendRequest)}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border-2 border-black bg-[#F26398] px-4 py-1.5 text-xs font-black text-white shadow-[2px_2px_0px_#000000] cursor-pointer"
                        >
                          <UserPlus size={14} />
                          <span>{isBR ? 'Adicionar amigo' : 'Add friend'}</span>
                        </button>
                      )}

                      {profile.friendshipStatus === 'pending_sent' && (
                        <button
                          type="button"
                          disabled={isMutatingFriend}
                          onClick={() => runFriendAction(onRemoveFriend)}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border-2 border-black bg-neutral-100 px-3.5 py-1.5 text-xs font-black text-neutral-800 shadow-[2px_2px_0px_#000000] cursor-pointer"
                        >
                          <Clock size={14} />
                          <span>{isBR ? 'Solicitado' : 'Requested'}</span>
                        </button>
                      )}

                      {profile.friendshipStatus === 'pending_received' && (
                        <>
                          <button
                            type="button"
                            disabled={isMutatingFriend}
                            onClick={() => runFriendAction(onAcceptFriendRequest)}
                            className="inline-flex min-h-[40px] items-center gap-1 rounded-full border-2 border-[#4A1D2F] bg-[#F26398] px-3.5 py-1.5 text-xs font-black text-white shadow-[2px_2px_0px_#4A1D2F] cursor-pointer"
                          >
                            <Check size={14} strokeWidth={2.8} />
                            <span>{isBR ? 'Aceitar' : 'Accept'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={isMutatingFriend}
                            onClick={() => runFriendAction(onRemoveFriend)}
                            className="inline-flex min-h-[40px] items-center justify-center rounded-full border-2 border-black bg-white px-2.5 text-xs font-black text-neutral-700 cursor-pointer"
                            aria-label={isBR ? 'Recusar' : 'Decline'}
                          >
                            <X size={14} />
                          </button>
                        </>
                      )}

                      {profile.friendshipStatus === 'accepted' && (
                        <>
                          <button
                            type="button"
                            disabled={isMutatingFriend}
                            onClick={() => runFriendAction(onRemoveFriend)}
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border-2 border-[#4A1D2F] bg-[#FFE1EE] px-3.5 py-1.5 text-xs font-black text-[#4A1D2F] shadow-[2px_2px_0px_#4A1D2F] cursor-pointer group"
                            title={isBR ? 'Toque para desfazer amizade' : 'Tap to unfriend'}
                          >
                            <span aria-hidden="true" className="text-sm leading-none group-hover:hidden">
                              🫂
                            </span>
                            <UserMinus size={14} className="hidden group-hover:block text-rose-700" />
                            <span>{isBR ? 'Amigo' : 'Friend'}</span>
                          </button>

                          {onOpenChat && (
                            <button
                              type="button"
                              onClick={() => onOpenChat(profile.id)}
                              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border-2 border-[#4A1D2F] bg-[#F26398] px-3.5 py-1.5 text-xs font-black text-white shadow-[2px_2px_0px_#4A1D2F] hover:bg-[#E04B83] active:translate-x-[1px] active:translate-y-[1px] cursor-pointer"
                              aria-label={isBR ? 'Enviar mensagem' : 'Send message'}
                              title={isBR ? 'Abrir chat privado' : 'Open private chat'}
                            >
                              <MessageCircle size={15} strokeWidth={2.4} />
                              <span>{isBR ? 'Chat' : 'Chat'}</span>
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>

                {/* Name, Lock, Social Icons */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <h1 className="text-xl font-black text-neutral-900 truncate">
                      {profile.name}
                    </h1>
                    {profile.isPrivate && (
                      <StopMotionLockIcon size={16} className="text-[#6B1237]" />
                    )}
                  </div>

                  {profile.socialLinks && profile.socialLinks.length > 0 && (
                    <div className="flex items-center gap-1.5">
                      {profile.socialLinks.map((item, idx) => {
                        const vis =
                          SOCIAL_PLATFORM_VISUALS[item.platform] || SOCIAL_PLATFORM_VISUALS.website;
                        return (
                          <a
                            key={`${item.id}-${idx}`}
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ background: vis.brandBg }}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border-1.5 border-black shadow-[1.5px_1.5px_0px_#000000]"
                            aria-label={vis.label}
                          >
                            <StopMotionSocialIcon platform={item.platform} size={17} />
                          </a>
                        );
                      })}
                    </div>
                  )}
                </div>

                {profile.dailyMood && (
                  <div className="mb-2 pl-4 sm:hidden">
                    <ProfileCloudThoughtBubble mood={profile.dailyMood} isBR={isBR} />
                  </div>
                )}

                <div className="mt-1 flex items-center gap-2">
                  <span className="text-xs font-bold text-neutral-500">{handleDisplay}</span>
                  {profile.isPro && (
                    <RareAnimatedSeal sealId="pro-rose" unlocked size={20} title="Tucky Pro" />
                  )}
                </div>

                {/* Rare Pink & Gold Prism Friends Counter */}
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <RareFriendsCounter count={Number(profile.friendsCount || 0)} isBR={isBR} />
                </div>

                {profile.bio && (
                  <p className="mt-2.5 text-xs sm:text-sm font-semibold text-neutral-700 whitespace-pre-line">
                    {profile.bio}
                  </p>
                )}

                {/* Auto-playing 30s MiniDisc Music Widget with slow Spotify-Wrapped fade-in */}
                {profile.profileMusic && (
                  <ProfileMiniDiscPlayer
                    music={profile.profileMusic}
                    isOwner={false}
                    isBR={isBR}
                    autoPlayOnMount={!isOwnProfile}
                  />
                )}

                <div className="mt-3 flex items-center gap-3 text-[11px] font-bold text-neutral-500 tabular-nums">
                  <span>
                    {profile.postsCount} {profile.postsCount === 1 ? 'post' : 'posts'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {profile.commentsCount}{' '}
                    {profile.commentsCount === 1
                      ? isBR
                        ? 'comentário'
                        : 'comment'
                      : isBR
                      ? 'comentários'
                      : 'comments'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {profile.collectionsCount}{' '}
                    {profile.collectionsCount === 1
                      ? isBR
                        ? 'coleção'
                        : 'collection'
                      : isBR
                      ? 'coleções'
                      : 'collections'}
                  </span>
                </div>
              </div>
            </div>

            {/* Privacy Gate if Private and not Own Profile & not Mutual Friend */}
            {profile.isPrivate &&
            !isOwnProfile &&
            profile.friendshipStatus !== 'accepted' ? (
              <div className="rounded-3xl border-2.5 border-black bg-white p-8 text-center shadow-[4px_4px_0px_#000000] space-y-2">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border-2 border-black bg-[#FFE1EE]">
                  <StopMotionLockIcon size={20} className="text-[#6B1237]" />
                </div>
                <h3 className="text-sm font-black text-neutral-900">
                  {isBR ? 'Esta conta é privada' : 'This account is private'}
                </h3>
                <p className="text-xs font-semibold text-neutral-500 max-w-xs mx-auto">
                  {isBR
                    ? 'Envie uma solicitação de amizade mútua para ver publicações, comentários e coleções.'
                    : 'Become mutual friends to view posts, comments, and collections.'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Tabs: Posts | Comentários | Coleções */}
                <div className="flex items-center gap-1 rounded-2xl border-2 border-black bg-white p-1 shadow-[2px_2px_0px_#000000]">
                  {(
                    [
                      { id: 'posts', label: `Posts (${profile.posts.length})` },
                      {
                        id: 'comments',
                        label: `${isBR ? 'Comentários' : 'Comments'} (${profile.comments.length})`,
                      },
                      {
                        id: 'collections',
                        label: `${isBR ? 'Coleções' : 'Collections'} (${profile.collections.length})`,
                      },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex-1 min-h-[38px] rounded-xl px-2 py-1 text-xs font-black transition-colors cursor-pointer whitespace-nowrap ${
                        activeTab === tab.id
                          ? 'bg-[#F26398] text-white shadow-xs'
                          : 'text-[#7C475C] hover:text-[#4A1D2F]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {activeTab === 'posts' && (
                  <div className="space-y-3">
                    {profile.posts.length === 0 ? (
                      <div className="rounded-2xl border-2 border-dashed border-black/20 bg-white p-6 text-center text-xs font-bold text-neutral-500">
                        {isBR ? 'Nenhuma publicação ainda.' : 'No posts yet.'}
                      </div>
                    ) : (
                      profile.posts.map((post, idx) => (
                        <FeedPostCard
                          key={`${post.id}-${idx}`}
                          post={post}
                          currentUserId={currentUserId}
                          isBR={isBR}
                          onOpenComments={onOpenPostComments}
                          onToggleLike={onTogglePostLike}
                          onToggleSave={onTogglePostSave}
                          onOpenAuthor={() => {}}
                          onOpenStyledLink={onOpenStyledLink}
                          onReportPost={onReportPost}
                          onBlockUser={(uid, uname) => onBlockUser(uid, uname)}
                        />
                      ))
                    )}
                  </div>
                )}

                {activeTab === 'comments' && (
                  <div className="space-y-2.5">
                    {profile.comments.length === 0 ? (
                      <div className="rounded-2xl border-2 border-dashed border-black/20 bg-white p-6 text-center text-xs font-bold text-neutral-500">
                        {isBR ? 'Nenhum comentário recente.' : 'No comments yet.'}
                      </div>
                    ) : (
                      profile.comments.map((cmt, idx) => (
                        <button
                          key={`${cmt.id}-${idx}`}
                          type="button"
                          onClick={() => onOpenPostById(cmt.postId)}
                          className="w-full rounded-2xl border-2 border-black bg-white p-3.5 text-left shadow-[2px_2px_0px_#000000] hover:bg-neutral-50 cursor-pointer space-y-1.5"
                        >
                          <div className="flex items-center justify-between text-[11px] font-semibold text-neutral-500">
                            <span className="inline-flex items-center gap-1">
                              <MessageCircle size={12} />
                              {isBR ? 'Comentou em um post' : 'Commented on a post'}
                            </span>
                            <span>{formatRelativeTime(cmt.createdAt, isBR)}</span>
                          </div>
                          {cmt.postPreview && (
                            <div className="truncate text-[11px] font-bold text-neutral-500">
                              “{cmt.postPreview}”
                            </div>
                          )}
                          <p className="text-xs font-black text-neutral-900 line-clamp-2">
                            {cmt.content}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                )}

                {activeTab === 'collections' && (
                  <div className="grid grid-cols-2 gap-2.5">
                    {profile.collections.length === 0 ? (
                      <div className="col-span-2 rounded-2xl border-2 border-dashed border-black/20 bg-white p-6 text-center text-xs font-bold text-neutral-500">
                        <FolderOpen size={20} className="mx-auto mb-1 text-neutral-400" />
                        {isBR ? 'Nenhuma coleção pública.' : 'No public collections.'}
                      </div>
                    ) : (
                      profile.collections.map((col, idx) => (
                        <div
                          key={`${col.id}-${idx}`}
                          className="rounded-2xl border-2 border-black bg-white p-3 shadow-[2px_2px_0px_#000000]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="flex h-9 w-9 items-center justify-center rounded-xl border border-black"
                              style={{ backgroundColor: col.color }}
                            >
                              <IconRenderer icon={col.icon} size={17} />
                            </span>
                            {col.paperSticker && isPaper2DIconId(col.paperSticker) && (
                              <Paper2DIcon id={col.paperSticker} size={22} />
                            )}
                          </div>
                          <div className="mt-2 truncate text-xs font-black text-neutral-900">
                            {col.name}
                          </div>
                          <div className="text-[10.5px] font-semibold text-neutral-500 tabular-nums">
                            {col.linkCount || 0} {col.linkCount === 1 ? 'link' : 'links'}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
