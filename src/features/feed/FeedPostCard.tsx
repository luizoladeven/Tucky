import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Flag,
  FolderOpen,
  Heart,
  MessageSquare,
  MoreHorizontal,
  Pin,
  ShieldBan,
  Trash2,
  Users,
} from 'lucide-react';
import {
  FeedMediaAspectRatio,
  FeedPost,
  ProfileMusicState,
  StyledLinkAttachment,
} from '../../types';
import { RareAnimatedSeal, StopMotionLockIcon } from '../../components/DuotoneIcons';
import { IconRenderer } from '../../components/IconRenderer';
import { Paper2DIcon, isPaper2DIconId } from '../../components/Paper2DIcons';
import { ProfileMiniDiscPlayer } from '../../components/ProfileMiniDiscPlayer';
import { TuckyVideoPlayer } from '../../components/TuckyVideoPlayer';
import { extractFirstYouTubeFromText, parseYouTubeUrl } from '../../utils/youtubeUtils';
import { StyledLinkCard, YouTubePreviewCard, formatRelativeTime } from './feedStyles';

const FeedVideoPlayer: React.FC<{
  url: string;
  durationSec?: number;
  aspectRatio?: FeedMediaAspectRatio;
  isActiveInScroll?: boolean;
  shouldPreload?: boolean;
  syncedMusic?: ProfileMusicState | null;
  isBR: boolean;
}> = ({ url, durationSec, aspectRatio, isActiveInScroll, shouldPreload = true, syncedMusic, isBR }) => (
  <div className="mt-3 relative overflow-hidden rounded-2xl border-2 border-[#4A1D2F] bg-[#190910]">
    <TuckyVideoPlayer
      src={url}
      durationHintSec={durationSec}
      aspectRatio={aspectRatio}
      isActiveInScroll={isActiveInScroll}
      shouldPreload={shouldPreload}
      syncedMusic={syncedMusic}
      isBR={isBR}
      topBadge={
        typeof durationSec === 'number' && durationSec > 0 ? (
          <span className="rounded-full border border-white/30 bg-[#4A1D2F]/80 px-2 py-0.5 text-[10px] font-black text-white tabular-nums">
            {Math.round(durationSec)}s
          </span>
        ) : undefined
      }
    />
  </div>
);

interface FeedPostCardProps {
  post: FeedPost;
  currentUserId?: string;
  isBR: boolean;
  isHighlighted?: boolean;
  hideCommentTrigger?: boolean;
  isVideoAutoplayActive?: boolean;
  isVideoNearViewport?: boolean;
  onVideoPostRef?: (postId: string, el: HTMLElement | null) => void;
  onTogglePin?: (post: FeedPost) => void;
  onOpenComments: (post: FeedPost) => void;
  onToggleLike: (post: FeedPost) => void;
  onToggleSave: (post: FeedPost) => void;
  onVotePoll?: (post: FeedPost, optionId: string) => void;
  onOpenAuthor: (userId: string) => void;
  onOpenStyledLink: (link: StyledLinkAttachment) => void;
  onSaveCollectionFromPost?: (post: FeedPost) => void;
  onReportPost: (post: FeedPost, reason: string) => void;
  onBlockUser: (userId: string, username?: string | null) => void;
  onDeletePost?: (post: FeedPost) => void;
}

const REPORT_REASONS_PT = [
  'Conteúdo impróprio ou ofensivo',
  'Spam ou link suspeito',
  'Assédio ou desrespeito',
];

const REPORT_REASONS_EN = [
  'Inappropriate or offensive content',
  'Spam or suspicious link',
  'Harassment or abuse',
];

export const FeedPostCard: React.FC<FeedPostCardProps> = ({
  post,
  currentUserId,
  isBR,
  isHighlighted = false,
  hideCommentTrigger = false,
  isVideoAutoplayActive,
  isVideoNearViewport = true,
  onVideoPostRef,
  onTogglePin,
  onOpenComments,
  onToggleLike,
  onToggleSave,
  onVotePoll,
  onOpenAuthor,
  onOpenStyledLink,
  onSaveCollectionFromPost,
  onReportPost,
  onBlockUser,
  onDeletePost,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [showReportReasons, setShowReportReasons] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const hasDirectVideo = Boolean(
    post.mediaUrls?.some(
      (m) => m.type === 'video' || /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(m.url)
    )
  );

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

  const isOwnPost = Boolean(currentUserId && post.userId === currentUserId);
  const handleDisplay = post.author.username
    ? `@${post.author.username.replace(/^@+/, '')}`
    : `@${(post.author.name || 'tucky').toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 14)}`;

  const totalPollVotes = post.poll
    ? post.poll.options.reduce((sum, opt) => sum + (opt.votes || 0), 0)
    : 0;

  const styledLinkYt = post.styledLink ? parseYouTubeUrl(post.styledLink.url) : null;
  const textYt = !styledLinkYt ? extractFirstYouTubeFromText(post.content) : null;
  const isHighTrending =
    typeof post.recommendationScore === 'number' && post.recommendationScore >= 98;

  return (
    <article
      ref={(el) => onVideoPostRef?.(post.id, el)}
      data-video-post-id={hasDirectVideo ? post.id : undefined}
      className={`relative rounded-3xl border-2.5 border-[#4A1D2F] p-4 transition-colors ${
        isHighlighted
          ? 'bg-[#FFF5F9] shadow-[4px_4px_0px_#4A1D2F]'
          : 'bg-[#FFF8FB] shadow-[3px_3px_0px_#4A1D2F]'
      }`}
    >
      {post.isPinned && (
        <div className="mb-2 inline-flex items-center gap-1 rounded-full border border-[#4A1D2F]/25 bg-[#FFE3EF] px-2.5 py-0.5 text-[10px] font-black text-[#4A1D2F]">
          <Pin size={10} className="fill-[#F26398] text-[#4A1D2F]" />
          <span>{isBR ? 'Fixado no perfil' : 'Pinned on profile'}</span>
        </div>
      )}
      {/* Author Row + 3-Dots Menu */}
      <div className="flex items-start justify-between gap-2.5">
        <button
          type="button"
          onClick={() => onOpenAuthor(post.userId)}
          className="flex items-center gap-2.5 text-left min-w-0 cursor-pointer group"
        >
          <div className="h-10 w-10 shrink-0 rounded-full border-2 border-black bg-[#FFE1EE] overflow-hidden flex items-center justify-center">
            {post.author.avatarUrl ? (
              <img
                src={post.author.avatarUrl}
                alt={post.author.name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="text-sm font-black text-[#4A1D2F]">
                {(post.author.name || 'T').charAt(0).toUpperCase()}
              </span>
            )}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="truncate text-sm font-black text-neutral-900 group-hover:underline">
                {post.author.name}
              </span>
              {post.author.isPrivate && (
                <StopMotionLockIcon size={13} className="text-[#6B1237]" />
              )}
              {post.author.isPro && (
                <RareAnimatedSeal sealId="pro-rose" unlocked size={18} title="Tucky Pro" />
              )}
              {post.author.hasCoquetteSeal && (
                <RareAnimatedSeal sealId="coquette-club" unlocked size={18} title="Clube Coquette" />
              )}
              <span className="truncate text-xs font-bold text-neutral-400">
                {handleDisplay}
              </span>
            </div>

            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-neutral-500">
              <span>{formatRelativeTime(post.createdAt, isBR)}</span>
              {post.audience === 'friends' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-neutral-600">
                    <Users size={11} />
                    {isBR ? 'Amigos' : 'Friends'}
                  </span>
                </>
              )}
              {isHighTrending && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-black text-[#E03A76]">
                    {isBR ? 'Em alta' : 'Trending'}
                  </span>
                </>
              )}
            </div>
          </div>
        </button>

        {/* 3-Dots Action Menu */}
        <div className="relative shrink-0" ref={menuRef}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen((v) => !v);
              setShowReportReasons(false);
            }}
            className="flex h-10 w-10 items-center justify-center rounded-full text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 transition-colors cursor-pointer"
            aria-label={isBR ? 'Opções da publicação' : 'Post options'}
          >
            <MoreHorizontal size={18} strokeWidth={2.4} />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-10 z-30 w-56 rounded-2xl border-2.5 border-black bg-white p-1.5 shadow-[4px_4px_0px_#000000]">
              {!showReportReasons ? (
                <div className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      onToggleSave(post);
                      setMenuOpen(false);
                    }}
                    className="flex w-full min-h-[40px] items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-black text-neutral-900 hover:bg-neutral-100 cursor-pointer"
                  >
                    <Bookmark
                      size={15}
                      className={post.isSaved ? 'fill-[#F26398] text-[#F26398]' : ''}
                    />
                    <span>
                      {post.isSaved
                        ? isBR
                          ? 'Remover dos salvos'
                          : 'Remove saved post'
                        : isBR
                        ? 'Salvar post'
                        : 'Save post'}
                    </span>
                  </button>

                  {!isOwnPost && (
                    <>
                      <button
                        type="button"
                        onClick={() => setShowReportReasons(true)}
                        className="flex w-full min-h-[40px] items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-black text-neutral-900 hover:bg-neutral-100 cursor-pointer"
                      >
                        <Flag size={15} className="text-[#E04B83]" />
                        <span>{isBR ? 'Denunciar' : 'Report'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onBlockUser(post.userId, post.author.username);
                        }}
                        className="flex w-full min-h-[40px] items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-black text-rose-700 hover:bg-rose-50 cursor-pointer"
                      >
                        <ShieldBan size={15} />
                        <span>
                          {isBR ? `Bloquear ${handleDisplay}` : `Block ${handleDisplay}`}
                        </span>
                      </button>
                    </>
                  )}

                  {isOwnPost && onTogglePin && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onTogglePin(post);
                      }}
                      className="flex w-full min-h-[40px] items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-black text-neutral-900 hover:bg-[#FFEAF2] cursor-pointer"
                    >
                      <Pin
                        size={15}
                        className={post.isPinned ? 'fill-[#F26398] text-[#F26398]' : ''}
                      />
                      <span>
                        {post.isPinned
                          ? isBR
                            ? 'Desafixar do perfil'
                            : 'Unpin from profile'
                          : isBR
                          ? 'Fixar no perfil'
                          : 'Pin to profile'}
                      </span>
                    </button>
                  )}

                  {isOwnPost && onDeletePost && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onDeletePost(post);
                      }}
                      className="flex w-full min-h-[40px] items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-black text-rose-700 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 size={15} />
                      <span>{isBR ? 'Excluir publicação' : 'Delete post'}</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="p-1 space-y-1">
                  <div className="px-2 py-1 text-[11px] font-black text-neutral-600">
                    {isBR ? 'Motivo da denúncia' : 'Report reason'}
                  </div>
                  {(isBR ? REPORT_REASONS_PT : REPORT_REASONS_EN).map((reason) => (
                    <button
                      key={reason}
                      type="button"
                      onClick={() => {
                        onReportPost(post, reason);
                        setMenuOpen(false);
                        setShowReportReasons(false);
                      }}
                      className="w-full rounded-xl px-2.5 py-2 text-left text-[11px] font-bold text-neutral-900 hover:bg-rose-50 cursor-pointer"
                    >
                      {reason}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Main Text Content */}
      {post.content && (
        <div
          onClick={() => !hideCommentTrigger && onOpenComments(post)}
          className={`mt-2.5 text-sm font-medium leading-relaxed text-neutral-900 whitespace-pre-line break-words ${
            !hideCommentTrigger ? 'cursor-pointer' : ''
          }`}
        >
          {post.content}
        </div>
      )}

      {/* Styled Link Attachment OR Auto-Detected 16:9 YouTube Player */}
      {post.styledLink && styledLinkYt ? (
        <div className="mt-3">
          <YouTubePreviewCard
            video={styledLinkYt}
            title={post.styledLink.title}
            caption={post.styledLink.caption}
            isBR={isBR}
          />
        </div>
      ) : post.styledLink ? (
        <div className="mt-3">
          <StyledLinkCard
            link={post.styledLink}
            isBR={isBR}
            onOpen={onOpenStyledLink}
          />
        </div>
      ) : textYt ? (
        <div className="mt-3">
          <YouTubePreviewCard video={textYt} isBR={isBR} />
        </div>
      ) : null}

      {/* Linked Tucky Collection Card */}
      {post.linkedCollection && (
        <div className="mt-3 rounded-2xl border-2 border-[#4A1D2F] bg-[#FFF0F6] p-3 shadow-[2px_2px_0px_#4A1D2F]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-1.5 border-black text-neutral-900"
                style={{ backgroundColor: post.linkedCollection.color || '#FFE1EE' }}
              >
                <IconRenderer icon={post.linkedCollection.icon || 'folder'} size={18} />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-xs font-black text-neutral-900">
                    {post.linkedCollection.name}
                  </span>
                  {post.linkedCollection.paperSticker &&
                    isPaper2DIconId(post.linkedCollection.paperSticker) && (
                      <Paper2DIcon id={post.linkedCollection.paperSticker} size={20} />
                    )}
                </div>
                <span className="block text-[10.5px] font-semibold text-neutral-500 tabular-nums">
                  {isBR ? 'Coleção no Tucky' : 'Tucky Collection'} · {post.linkedCollection.linkCount}{' '}
                  {post.linkedCollection.linkCount === 1 ? 'link' : 'links'}
                </span>
              </div>
            </div>

            {onSaveCollectionFromPost && !isOwnPost && (
              <button
                type="button"
                onClick={() => onSaveCollectionFromPost(post)}
                className="min-h-[36px] shrink-0 rounded-xl border-1.5 border-[#4A1D2F] bg-[#F26398] px-2.5 py-1 text-[11px] font-black text-white shadow-[1.5px_1.5px_0px_#4A1D2F] active:translate-x-[1px] active:translate-y-[1px] cursor-pointer"
              >
                {isBR ? 'Salvar' : 'Save'}
              </button>
            )}
            {isOwnPost && (
              <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-neutral-500">
                <FolderOpen size={13} />
              </span>
            )}
          </div>
        </div>
      )}

      {/* Attached Media: 1 Video (up to 30s) OR 1–4 Photos */}
      {post.mediaUrls && post.mediaUrls.length > 0 && (() => {
        const videoMedia = post.mediaUrls.find(
          (m) => m.type === 'video' || /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(m.url)
        );
        if (videoMedia) {
          return (
            <FeedVideoPlayer
              url={videoMedia.url}
              durationSec={videoMedia.durationSec}
              aspectRatio={videoMedia.aspectRatio}
              isActiveInScroll={isVideoAutoplayActive}
              shouldPreload={isVideoNearViewport}
              syncedMusic={post.musicAttachment?.replaceVideoAudio ? post.musicAttachment : null}
              isBR={isBR}
            />
          );
        }
        return (
          <div
            className={`mt-3 grid gap-2 ${
              post.mediaUrls.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
            }`}
          >
            {post.mediaUrls.slice(0, 4).map((media, idx) => {
              const aspectClass =
                post.mediaUrls!.length === 1
                  ? media.aspectRatio === '16:9'
                    ? 'aspect-video w-full'
                    : media.aspectRatio === '9:16'
                    ? 'aspect-[9/16] max-h-[62vh] w-auto max-w-full mx-auto'
                    : media.aspectRatio === '1:1'
                    ? 'aspect-square max-h-[480px] w-full mx-auto'
                    : 'max-h-72'
                  : media.aspectRatio === '16:9'
                  ? 'aspect-video'
                  : media.aspectRatio === '9:16'
                  ? 'aspect-[9/16]'
                  : media.aspectRatio === '1:1'
                  ? 'aspect-square'
                  : 'h-36';
              return (
              <div
                key={`${media.url.slice(0, 24)}-${idx}`}
                className={`relative overflow-hidden rounded-2xl border-2 border-[#4A1D2F] bg-[#FFEAF2] ${aspectClass}`}
              >
                <img
                  src={media.url}
                  alt={isBR ? 'Foto da publicação' : 'Post photo'}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                {media.sticker && isPaper2DIconId(media.sticker) && (
                  <div className="pointer-events-none absolute right-2 bottom-2 drop-shadow-md">
                    <Paper2DIcon id={media.sticker} size={32} />
                  </div>
                )}
              </div>
              );
            })}
          </div>
        );
      })()}

      {/* Tucky Music MiniDisc Attachment (hidden when synced directly into video audio) */}
      {post.musicAttachment && !(hasDirectVideo && post.musicAttachment.replaceVideoAudio) && (
        <div className="mt-3" onClick={(e) => e.stopPropagation()}>
          <ProfileMiniDiscPlayer
            music={post.musicAttachment}
            isOwner={false}
            isBR={isBR}
            compactMargin
            stopClickPropagation
          />
        </div>
      )}

      {/* Interactive Poll */}
      {post.poll && post.poll.options && post.poll.options.length > 0 && (
        <div className="mt-3 rounded-2xl border-2 border-black bg-neutral-50/90 p-3 space-y-2">
          <div className="text-xs font-black text-neutral-900">
            {post.poll.question}
          </div>
          <div className="space-y-1.5">
            {post.poll.options.map((opt, idx) => {
              const hasVoted = Boolean(post.poll?.userVotedOptionId);
              const isSelected = post.poll?.userVotedOptionId === opt.id;
              const pct =
                totalPollVotes > 0
                  ? Math.round(((opt.votes || 0) / totalPollVotes) * 100)
                  : 0;

              return (
                <button
                  key={`${opt.id}-${idx}`}
                  type="button"
                  onClick={() => onVotePoll?.(post, opt.id)}
                  className={`relative flex w-full min-h-[38px] items-center justify-between overflow-hidden rounded-xl border-1.5 border-black px-3 py-1.5 text-left text-xs font-bold transition-all cursor-pointer ${
                    isSelected ? 'bg-[#FFE1EE] text-neutral-900' : 'bg-white text-neutral-800 hover:bg-neutral-50'
                  }`}
                >
                  {hasVoted && (
                    <span
                      className="absolute inset-y-0 left-0 bg-[#F26398]/20 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  )}
                  <span className="relative z-10 truncate pr-2">{opt.label}</span>
                  {hasVoted && (
                    <span className="relative z-10 shrink-0 text-[11px] font-black tabular-nums text-neutral-700">
                      {pct}%
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="text-[10.5px] font-semibold text-neutral-500 tabular-nums">
            {totalPollVotes} {totalPollVotes === 1 ? (isBR ? 'voto' : 'vote') : (isBR ? 'votos' : 'votes')}
          </div>
        </div>
      )}

      {/* Footer Engagement Row: Mini Heart + Mini Comments */}
      <div className="mt-3 flex items-center justify-end gap-3 pt-1">
        <button
          type="button"
          onClick={() => onToggleLike(post)}
          className={`inline-flex min-h-[36px] min-w-[44px] items-center justify-end gap-1.5 px-1.5 text-xs font-black tabular-nums transition-transform active:scale-90 cursor-pointer ${
            post.isLiked ? 'text-[#E03A76]' : 'text-neutral-500 hover:text-neutral-900'
          }`}
          aria-label={isBR ? 'Curtir publicação' : 'Like post'}
        >
          <Heart
            size={16}
            strokeWidth={2.2}
            className={post.isLiked ? 'fill-[#E03A76] text-[#E03A76]' : ''}
          />
          <span>{post.likesCount}</span>
        </button>

        {!hideCommentTrigger && (
          <button
            type="button"
            onClick={() => onOpenComments(post)}
            className="inline-flex min-h-[36px] min-w-[44px] items-center justify-end gap-1.5 px-1.5 text-xs font-black tabular-nums text-[#7C475C] hover:text-[#4A1D2F] transition-transform active:scale-90 cursor-pointer"
            aria-label={isBR ? 'Abrir comentários' : 'Open comments'}
          >
            <MessageSquare size={16} strokeWidth={2.2} />
            <span>{post.commentsCount}</span>
          </button>
        )}
      </div>
    </article>
  );
};
