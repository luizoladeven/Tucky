import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  Bookmark,
  ChevronDown,
  Flag,
  Heart,
  Loader2,
  MoreHorizontal,
  Plus,
  ShieldBan,
  Trash2,
  X,
} from 'lucide-react';
import {
  FeedComment,
  FeedCommentSort,
  FeedPost,
  StyledLinkAttachment,
} from '../../types';
import { RareAnimatedSeal } from '../../components/DuotoneIcons';
import { FeedPostCard } from './FeedPostCard';
import { formatRelativeTime } from './feedStyles';

interface FeedCommentsViewProps {
  post: FeedPost;
  comments: FeedComment[];
  isLoading: boolean;
  currentUserId?: string;
  isBR: boolean;
  sort: FeedCommentSort;
  onChangeSort: (sort: FeedCommentSort) => void;
  onBack: () => void;
  onTogglePostLike: (post: FeedPost) => void;
  onTogglePostSave: (post: FeedPost) => void;
  onVotePoll?: (post: FeedPost, optionId: string) => void;
  onReportPost: (post: FeedPost, reason: string) => void;
  onBlockUser: (userId: string, username?: string | null) => void;
  onDeletePost?: (post: FeedPost) => void;
  onOpenAuthor: (userId: string) => void;
  onOpenStyledLink: (link: StyledLinkAttachment) => void;
  onSaveCollectionFromPost?: (post: FeedPost) => void;
  onSubmitComment: (
    text: string,
    replyTo?: { parentCommentId: string; replyToUsername: string } | null
  ) => Promise<void>;
  onToggleCommentLike: (comment: FeedComment) => void;
  onToggleCommentSave: (comment: FeedComment) => void;
  onReportComment: (comment: FeedComment, reason: string) => void;
  onDeleteComment: (comment: FeedComment) => void;
}

const REPORT_REASONS_PT = [
  'Comentário ofensivo ou assédio',
  'Spam ou golpe',
  'Conteúdo impróprio',
];

const REPORT_REASONS_EN = [
  'Offensive comment or harassment',
  'Spam or scam',
  'Inappropriate content',
];

export const FeedCommentsView: React.FC<FeedCommentsViewProps> = ({
  post,
  comments,
  isLoading,
  currentUserId,
  isBR,
  sort,
  onChangeSort,
  onBack,
  onTogglePostLike,
  onTogglePostSave,
  onVotePoll,
  onReportPost,
  onBlockUser,
  onDeletePost,
  onOpenAuthor,
  onOpenStyledLink,
  onSaveCollectionFromPost,
  onSubmitComment,
  onToggleCommentLike,
  onToggleCommentSave,
  onReportComment,
  onDeleteComment,
}) => {
  const [commentText, setCommentText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [replyTarget, setReplyTarget] = useState<{
    parentCommentId: string;
    replyToUsername: string;
  } | null>(null);
  const [showSortMenu, setShowSortMenu] = useState(false);
  const [showTopPostMenu, setShowTopPostMenu] = useState(false);
  const [showTopReportReasons, setShowTopReportReasons] = useState(false);
  const [openCommentMenuId, setOpenCommentMenuId] = useState<string | null>(null);
  const [reportCommentId, setReportCommentId] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const topMenuRef = useRef<HTMLDivElement>(null);
  const sortMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (topMenuRef.current && !topMenuRef.current.contains(e.target as Node)) {
        setShowTopPostMenu(false);
        setShowTopReportReasons(false);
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

  const sortedTopLevelAndReplies = useMemo(() => {
    const seen = new Set<string>();
    const uniqueComments = comments.filter((c) => {
      if (!c?.id || seen.has(c.id)) return false;
      seen.add(c.id);
      return true;
    });
    const topLevel = uniqueComments.filter((c) => !c.parentCommentId);
    const byParent = new Map<string, FeedComment[]>();
    uniqueComments.forEach((c) => {
      if (!c.parentCommentId) return;
      const list = byParent.get(c.parentCommentId) || [];
      list.push(c);
      byParent.set(c.parentCommentId, list);
    });

    const sortFn = (a: FeedComment, b: FeedComment) => {
      if (sort === 'newest') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (sort === 'top') {
        return (b.likesCount || 0) - (a.likesCount || 0);
      }
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    };

    const orderedRoots = [...topLevel].sort(sortFn);
    // Any orphan replies whose root isn't present are surfaced cleanly
    const rootIds = new Set(orderedRoots.map((r) => r.id));
    uniqueComments.forEach((c) => {
      if (c.parentCommentId && !rootIds.has(c.parentCommentId) && !orderedRoots.some((r) => r.id === c.id)) {
        orderedRoots.push(c);
      }
    });

    return orderedRoots.map((root) => ({
      root,
      replies: (byParent.get(root.id) || []).sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      ),
    }));
  }, [comments, sort]);

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed || isSending) return;
    setIsSending(true);
    try {
      await onSubmitComment(trimmed, replyTarget);
      setCommentText('');
      setReplyTarget(null);
    } finally {
      setIsSending(false);
    }
  };

  const sortLabel =
    sort === 'oldest'
      ? isBR
        ? 'Mais antigos primeiro'
        : 'Oldest first'
      : sort === 'newest'
      ? isBR
        ? 'Mais novos primeiro'
        : 'Newest first'
      : isBR
      ? 'Mais curtidos'
      : 'Most liked';

  const isOwnPost = Boolean(currentUserId && post.userId === currentUserId);
  const postHandle = post.author.username
    ? `@${post.author.username.replace(/^@+/, '')}`
    : `@${(post.author.name || 'tucky').toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 14)}`;

  const renderCommentBubble = (comment: FeedComment, isReply = false, rootId?: string) => {
    const isOwnComment = Boolean(currentUserId && comment.userId === currentUserId);
    const isOp = comment.isOp || comment.userId === post.userId;
    const handle = comment.author.username
      ? `@${comment.author.username.replace(/^@+/, '')}`
      : `@${(comment.author.name || 'tucky').toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 14)}`;
    const menuOpen = openCommentMenuId === comment.id;

    return (
      <div
        key={comment.id}
        className={`relative rounded-2xl border-2 border-black bg-white p-3.5 shadow-[2.5px_2.5px_0px_#000000] ${
          isReply ? 'ml-6' : ''
        }`}
      >
        {isReply && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-4 top-2 bottom-2 w-0.5 rounded-full bg-[#F26398]/55"
          />
        )}

        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => onOpenAuthor(comment.userId)}
            className="flex items-center gap-2 text-left min-w-0 cursor-pointer group"
          >
            <div className="h-8 w-8 shrink-0 rounded-full border-1.5 border-black bg-[#FFE1EE] overflow-hidden flex items-center justify-center">
              {comment.author.avatarUrl ? (
                <img
                  src={comment.author.avatarUrl}
                  alt={comment.author.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-xs font-black text-[#4A1D2F]">
                  {(comment.author.name || 'T').charAt(0).toUpperCase()}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap min-w-0">
              <span className="truncate text-xs font-black text-neutral-900 group-hover:underline">
                {comment.author.name}
              </span>
              {comment.author.isPro && (
                <RareAnimatedSeal sealId="pro-rose" unlocked size={15} title="Tucky Pro" />
              )}
              <span className="truncate text-[11px] font-bold text-neutral-400">
                {handle}
              </span>
              {isOp && (
                <span className="rounded-full border border-black bg-[#FFE1EE] px-1.5 py-0 text-[9.5px] font-black text-[#6B1237]">
                  OP
                </span>
              )}
            </div>
          </button>

          <div className="relative flex items-center gap-1 shrink-0">
            <span className="text-[10.5px] font-semibold text-neutral-400">
              {formatRelativeTime(comment.createdAt, isBR)}
            </span>
            <button
              type="button"
              onClick={() => {
                setOpenCommentMenuId(menuOpen ? null : comment.id);
                setReportCommentId(null);
              }}
              className="flex h-8 w-8 items-center justify-center rounded-full text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 cursor-pointer"
              aria-label={isBR ? 'Opções do comentário' : 'Comment options'}
            >
              <MoreHorizontal size={15} />
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-8 z-30 w-52 rounded-2xl border-2 border-black bg-white p-1.5 shadow-[3px_3px_0px_#000000]">
                {reportCommentId !== comment.id ? (
                  <div className="space-y-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        onToggleCommentSave(comment);
                        setOpenCommentMenuId(null);
                      }}
                      className="flex w-full min-h-[38px] items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs font-black text-neutral-900 hover:bg-neutral-100 cursor-pointer"
                    >
                      <Bookmark
                        size={14}
                        className={comment.isSaved ? 'fill-[#F26398] text-[#F26398]' : ''}
                      />
                      <span>
                        {comment.isSaved
                          ? isBR
                            ? 'Remover salvo'
                            : 'Unsave'
                          : isBR
                          ? 'Salvar comentário'
                          : 'Save comment'}
                      </span>
                    </button>

                    {!isOwnComment && (
                      <>
                        <button
                          type="button"
                          onClick={() => setReportCommentId(comment.id)}
                          className="flex w-full min-h-[38px] items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs font-black text-neutral-900 hover:bg-neutral-100 cursor-pointer"
                        >
                          <Flag size={14} className="text-[#E04B83]" />
                          <span>{isBR ? 'Denunciar' : 'Report'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenCommentMenuId(null);
                            onBlockUser(comment.userId, comment.author.username);
                          }}
                          className="flex w-full min-h-[38px] items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs font-black text-rose-700 hover:bg-rose-50 cursor-pointer"
                        >
                          <ShieldBan size={14} />
                          <span>
                            {isBR ? `Bloquear ${handle}` : `Block ${handle}`}
                          </span>
                        </button>
                      </>
                    )}

                    {isOwnComment && (
                      <button
                        type="button"
                        onClick={() => {
                          setOpenCommentMenuId(null);
                          onDeleteComment(comment);
                        }}
                        className="flex w-full min-h-[38px] items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs font-black text-rose-700 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 size={14} />
                        <span>{isBR ? 'Excluir' : 'Delete'}</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="p-1 space-y-1">
                    <div className="px-2 py-0.5 text-[10.5px] font-black text-neutral-500">
                      {isBR ? 'Motivo' : 'Reason'}
                    </div>
                    {(isBR ? REPORT_REASONS_PT : REPORT_REASONS_EN).map((reason) => (
                      <button
                        key={reason}
                        type="button"
                        onClick={() => {
                          onReportComment(comment, reason);
                          setOpenCommentMenuId(null);
                          setReportCommentId(null);
                        }}
                        className="w-full rounded-xl px-2 py-1.5 text-left text-[11px] font-bold text-neutral-900 hover:bg-rose-50 cursor-pointer"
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

        {comment.replyToUsername && (
          <div className="mt-1 pl-10 text-[11px] font-semibold text-neutral-500">
            {isBR ? 'Respondendo a' : 'Replying to'} @{comment.replyToUsername.replace(/^@+/, '')}
          </div>
        )}

        <p className="mt-1.5 pl-10 text-xs sm:text-sm font-medium leading-relaxed text-neutral-900 whitespace-pre-line break-words">
          {comment.content}
        </p>

        <div className="mt-2 pl-10 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              setReplyTarget({
                parentCommentId: rootId || comment.id,
                replyToUsername: handle.replace(/^@+/, ''),
              });
              setTimeout(() => inputRef.current?.focus(), 60);
            }}
            className="text-[11px] font-black text-[#E03A76] hover:underline cursor-pointer"
          >
            {isBR ? 'Responder' : 'Reply'}
          </button>

          <button
            type="button"
            onClick={() => onToggleCommentLike(comment)}
            className={`inline-flex min-h-[30px] items-center gap-1 text-[11px] font-black tabular-nums cursor-pointer ${
              comment.isLiked ? 'text-[#E03A76]' : 'text-neutral-500 hover:text-neutral-900'
            }`}
            aria-label={isBR ? 'Curtir comentário' : 'Like comment'}
          >
            <Heart
              size={14}
              strokeWidth={2.2}
              className={comment.isLiked ? 'fill-[#E03A76] text-[#E03A76]' : ''}
            />
            {comment.likesCount > 0 && <span>{comment.likesCount}</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="flex-1 flex flex-col min-h-screen pb-24 bg-[#FADCE8]">
      {/* Sticky Top Header */}
      <div className="sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-[#FADCE8]/90 backdrop-blur-md">
        <button
          type="button"
          onClick={onBack}
          className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-black bg-white text-neutral-900 shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-pointer"
          aria-label={isBR ? 'Voltar ao feed' : 'Back to feed'}
        >
          <ArrowLeft size={19} strokeWidth={2.5} />
        </button>

        <div className="relative" ref={topMenuRef}>
          <button
            type="button"
            onClick={() => {
              setShowTopPostMenu((v) => !v);
              setShowTopReportReasons(false);
            }}
            className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-black bg-white text-neutral-900 shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-pointer"
            aria-label={isBR ? 'Opções do post' : 'Post options'}
          >
            <MoreHorizontal size={19} strokeWidth={2.5} />
          </button>

          {showTopPostMenu && (
            <div className="absolute right-0 top-12 z-40 w-56 rounded-2xl border-2.5 border-black bg-white p-1.5 shadow-[4px_4px_0px_#000000]">
              {!showTopReportReasons ? (
                <div className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      onTogglePostSave(post);
                      setShowTopPostMenu(false);
                    }}
                    className="flex w-full min-h-[40px] items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-black text-neutral-900 hover:bg-neutral-100 cursor-pointer"
                  >
                    <Bookmark
                      size={15}
                      className={post.isSaved ? 'fill-[#F26398] text-[#F26398]' : ''}
                    />
                    <span>
                      {post.isSaved
                        ? isBR
                          ? 'Remover dos salvos'
                          : 'Unsave post'
                        : isBR
                        ? 'Salvar post'
                        : 'Save post'}
                    </span>
                  </button>
                  {!isOwnPost && (
                    <>
                      <button
                        type="button"
                        onClick={() => setShowTopReportReasons(true)}
                        className="flex w-full min-h-[40px] items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-black text-neutral-900 hover:bg-neutral-100 cursor-pointer"
                      >
                        <Flag size={15} className="text-[#E04B83]" />
                        <span>{isBR ? 'Denunciar' : 'Report'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowTopPostMenu(false);
                          onBlockUser(post.userId, post.author.username);
                        }}
                        className="flex w-full min-h-[40px] items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-black text-rose-700 hover:bg-rose-50 cursor-pointer"
                      >
                        <ShieldBan size={15} />
                        <span>
                          {isBR ? `Bloquear ${postHandle}` : `Block ${postHandle}`}
                        </span>
                      </button>
                    </>
                  )}
                  {isOwnPost && onDeletePost && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowTopPostMenu(false);
                        onDeletePost(post);
                      }}
                      className="flex w-full min-h-[40px] items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-black text-rose-700 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 size={15} />
                      <span>{isBR ? 'Excluir publicação' : 'Delete post'}</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="p-1 space-y-1">
                  {(isBR ? REPORT_REASONS_PT : REPORT_REASONS_EN).map((reason) => (
                    <button
                      key={reason}
                      type="button"
                      onClick={() => {
                        onReportPost(post, reason);
                        setShowTopPostMenu(false);
                        setShowTopReportReasons(false);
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

      {/* Main Content */}
      <div className="flex-1 px-4 sm:px-6 space-y-4 max-w-2xl w-full mx-auto">
        <FeedPostCard
          post={post}
          currentUserId={currentUserId}
          isBR={isBR}
          isHighlighted
          hideCommentTrigger
          onOpenComments={() => {}}
          onToggleLike={onTogglePostLike}
          onToggleSave={onTogglePostSave}
          onVotePoll={onVotePoll}
          onOpenAuthor={onOpenAuthor}
          onOpenStyledLink={onOpenStyledLink}
          onSaveCollectionFromPost={onSaveCollectionFromPost}
          onReportPost={onReportPost}
          onBlockUser={onBlockUser}
          onDeletePost={onDeletePost}
        />

        {/* Comments Header & Sort Order */}
        <div className="space-y-2.5 pt-1">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-black text-neutral-900">
              {isBR ? 'Comentários' : 'Comments'}
            </h3>
            <span className="text-xs font-bold text-neutral-500 tabular-nums">
              {comments.length}{' '}
              {comments.length === 1
                ? isBR
                  ? 'comentário'
                  : 'comment'
                : isBR
                ? 'comentários'
                : 'comments'}
            </span>
          </div>

          <div className="flex justify-end" ref={sortMenuRef}>
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowSortMenu((v) => !v)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border-2 border-black bg-white px-3.5 py-1 text-xs font-black text-neutral-900 shadow-[1.5px_1.5px_0px_#000000] cursor-pointer"
              >
                <span>
                  {isBR ? 'Ordem' : 'Order'}: {sortLabel}
                </span>
                <ChevronDown size={14} />
              </button>

              {showSortMenu && (
                <div className="absolute right-0 top-10 z-30 w-52 rounded-2xl border-2 border-black bg-white p-1.5 shadow-[3px_3px_0px_#000000]">
                  {(
                    [
                      { id: 'oldest', pt: 'Mais antigos primeiro', en: 'Oldest first' },
                      { id: 'newest', pt: 'Mais novos primeiro', en: 'Newest first' },
                      { id: 'top', pt: 'Mais curtidos', en: 'Most liked' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        onChangeSort(opt.id);
                        setShowSortMenu(false);
                      }}
                      className={`w-full rounded-xl px-3 py-2 text-left text-xs font-black cursor-pointer ${
                        sort === opt.id
                          ? 'bg-[#FFE1EE] text-neutral-900'
                          : 'text-neutral-700 hover:bg-neutral-100'
                      }`}
                    >
                      {isBR ? opt.pt : opt.en}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Comments Thread List */}
        {isLoading ? (
          <div className="flex items-center justify-center py-10">
            <Loader2 size={22} className="animate-spin text-neutral-500" />
          </div>
        ) : sortedTopLevelAndReplies.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-black/20 bg-white/80 p-6 text-center text-xs font-bold text-neutral-500">
            {isBR
              ? 'Ainda não há comentários. Seja a primeira pessoa a dizer algo!'
              : 'No comments yet. Be the first to say something!'}
          </div>
        ) : (
          <div className="space-y-3">
            {sortedTopLevelAndReplies.map(({ root, replies }) => (
              <div key={root.id} className="space-y-2.5">
                {renderCommentBubble(root, false, root.id)}
                {replies.map((reply) => renderCommentBubble(reply, true, root.id))}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Fixed Bottom Comment Composer */}
      <form
        onSubmit={handleSend}
        className="fixed bottom-0 left-0 right-0 z-40 border-t-2 border-[#4A1D2F]/15 bg-[#FFEAF2]/95 backdrop-blur-md px-3.5 py-2.5"
      >
        <div className="max-w-2xl mx-auto space-y-1.5">
          {replyTarget && (
            <div className="flex items-center justify-between px-2 text-[11px] font-bold text-neutral-600">
              <span>
                {isBR ? 'Respondendo a' : 'Replying to'} @{replyTarget.replyToUsername}
              </span>
              <button
                type="button"
                onClick={() => setReplyTarget(null)}
                className="inline-flex items-center gap-0.5 text-rose-600 cursor-pointer"
              >
                <X size={12} />
                <span>{isBR ? 'Cancelar' : 'Cancel'}</span>
              </button>
            </div>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (post.author.username) {
                  setCommentText((prev) =>
                    prev.includes('@') ? prev : `@${post.author.username} ${prev}`
                  );
                }
                inputRef.current?.focus();
              }}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-black bg-[#F26398] text-white shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] cursor-pointer"
              aria-label={isBR ? 'Mencionar autor' : 'Mention author'}
            >
              <Plus size={19} strokeWidth={2.6} />
            </button>

            <input
              ref={inputRef}
              type="text"
              maxLength={600}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder={isBR ? 'Diga algo...' : 'Say something...'}
              className="flex-1 min-h-[44px] rounded-full border-2 border-black bg-white px-4 text-xs sm:text-sm font-semibold text-neutral-900 placeholder:text-neutral-400 focus:outline-none"
            />

            <button
              type="submit"
              disabled={!commentText.trim() || isSending}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-[#4A1D2F] bg-[#F26398] text-white shadow-[2px_2px_0px_#4A1D2F] active:translate-x-[1px] active:translate-y-[1px] disabled:opacity-45 cursor-pointer"
              aria-label={isBR ? 'Enviar comentário' : 'Send comment'}
            >
              {isSending ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <ArrowUp size={18} strokeWidth={2.8} />
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
