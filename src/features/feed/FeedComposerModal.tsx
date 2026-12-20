import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  BarChart3,
  Check,
  Disc3,
  Film,
  FolderOpen,
  ImagePlus,
  Link2,
  Loader2,
  Music2,
  Pause,
  Play,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  Collection,
  FeedAudience,
  FeedLinkedCollection,
  FeedMediaAspectRatio,
  LinkItem,
  ProfileMusicState,
  StyledLinkAttachment,
  TuckyMusicTrack,
  UserProfile,
} from '../../types';
import { api } from '../../services/api';
import { compressImageFile } from '../../utils/shareUtils';
import { IconRenderer } from '../../components/IconRenderer';
import { HandDrawnEarthIcon } from '../../components/DuotoneIcons';
import { PAPER_2D_ICONS, Paper2DIcon, isPaper2DIconId } from '../../components/Paper2DIcons';
import {
  PROFILE_MUSIC_PRESETS,
  ProfileMiniDiscPlayer,
} from '../../components/ProfileMiniDiscPlayer';
import { TuckyVideoPlayer } from '../../components/TuckyVideoPlayer';
import { extractFirstYouTubeFromText } from '../../utils/youtubeUtils';
import { StyledLinkCard, YouTubePreviewCard } from './feedStyles';
import { StyledLinkComposerSheet } from './StyledLinkComposerSheet';

export interface FeedPostCreatePayload {
  content: string;
  audience: FeedAudience;
  styledLink?: StyledLinkAttachment | null;
  linkedCollection?: FeedLinkedCollection | null;
  mediaUrls?: Array<{
    url: string;
    type?: 'image' | 'video';
    durationSec?: number;
    sticker?: string | null;
    aspectRatio?: FeedMediaAspectRatio;
  }>;
  musicAttachment?: ProfileMusicState | null;
  poll?: { question: string; options: string[] } | null;
}

export interface ComposerOriginRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface PendingVideo {
  file: File;
  previewUrl: string;
  durationSec: number;
}

interface FeedComposerModalProps {
  isOpen: boolean;
  originRect?: ComposerOriginRect | null;
  isBR: boolean;
  currentUser: Partial<UserProfile> | null;
  collections: Collection[];
  links: LinkItem[];
  onClose: () => void;
  onPublish: (payload: FeedPostCreatePayload) => Promise<void>;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const MAX_VIDEO_DURATION_SEC = 30.5;
const MAX_VIDEO_BYTES = 25 * 1024 * 1024;
const ALLOWED_VIDEO_MIMES = new Set(['video/mp4', 'video/webm', 'video/quicktime', 'video/x-m4v', 'video/m4v']);

function probeVideoDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    const cleanup = () => {
      video.onloadedmetadata = null;
      video.onerror = null;
      URL.revokeObjectURL(objectUrl);
    };
    video.onloadedmetadata = () => {
      const dur = video.duration;
      cleanup();
      if (!Number.isFinite(dur) || dur <= 0) {
        reject(new Error('invalid_duration'));
      } else {
        resolve(dur);
      }
    };
    video.onerror = () => {
      cleanup();
      reject(new Error('load_error'));
    };
    video.src = objectUrl;
  });
}

export const FeedComposerModal: React.FC<FeedComposerModalProps> = ({
  isOpen,
  originRect,
  isBR,
  currentUser,
  collections,
  links,
  onClose,
  onPublish,
  onShowToast,
}) => {
  const prefersReducedMotion = useReducedMotion();

  const [content, setContent] = useState('');
  const [audience, setAudience] = useState<FeedAudience>('everyone');
  const [styledLink, setStyledLink] = useState<StyledLinkAttachment | null>(null);
  const [linkedCollection, setLinkedCollection] = useState<FeedLinkedCollection | null>(null);
  const [mediaUrls, setMediaUrls] = useState<Array<{ url: string; sticker?: string | null }>>([]);
  const [pendingVideo, setPendingVideo] = useState<PendingVideo | null>(null);
  const [mediaAspectRatio, setMediaAspectRatio] = useState<FeedMediaAspectRatio>('16:9');

  const [showPollBuilder, setShowPollBuilder] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);

  const [showCollectionPicker, setShowCollectionPicker] = useState(false);
  const [showLinkComposer, setShowLinkComposer] = useState(false);
  const [musicAttachment, setMusicAttachment] = useState<ProfileMusicState | null>(null);
  const [showMusicPicker, setShowMusicPicker] = useState(false);
  const [tuckyTracks, setTuckyTracks] = useState<TuckyMusicTrack[]>([]);
  const [loadingTuckyTracks, setLoadingTuckyTracks] = useState(false);
  const [musicSearch, setMusicSearch] = useState('');
  const [previewTrackId, setPreviewTrackId] = useState<string | null>(null);
  const musicPreviewRef = useRef<HTMLAudioElement | null>(null);

  const [stickerTargetIdx, setStickerTargetIdx] = useState<number | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishStep, setPublishStep] = useState<'idle' | 'uploading_video' | 'saving'>('idle');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const stopMusicPreview = () => {
    if (musicPreviewRef.current) {
      try {
        musicPreviewRef.current.pause();
      } catch {}
      musicPreviewRef.current = null;
    }
    setPreviewTrackId(null);
  };

  useEffect(() => {
    if (!isOpen) {
      stopMusicPreview();
      return;
    }
    setContent('');
    setAudience('everyone');
    setStyledLink(null);
    setLinkedCollection(null);
    setMediaUrls([]);
    setMediaAspectRatio('16:9');
    setPendingVideo((prev) => {
      if (prev) URL.revokeObjectURL(prev.previewUrl);
      return null;
    });
    setShowPollBuilder(false);
    setPollQuestion('');
    setPollOptions(['', '']);
    setShowCollectionPicker(false);
    setShowLinkComposer(false);
    setMusicAttachment(null);
    setShowMusicPicker(false);
    setMusicSearch('');
    stopMusicPreview();
    setStickerTargetIdx(null);
    setPublishStep('idle');
    const timer = setTimeout(() => textareaRef.current?.focus(), 320);
    return () => clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    if (!showMusicPicker) {
      stopMusicPreview();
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
  }, [showMusicPicker]);

  useEffect(() => {
    return () => {
      stopMusicPreview();
      if (pendingVideo) {
        URL.revokeObjectURL(pendingVideo.previewUrl);
      }
    };
  }, [pendingVideo]);

  const cleanPollOptions = pollOptions.map((o) => o.trim()).filter(Boolean);
  const hasValidPoll = showPollBuilder && pollQuestion.trim().length > 0 && cleanPollOptions.length >= 2;
  const canPublish =
    content.trim().length > 0 ||
    Boolean(styledLink) ||
    Boolean(linkedCollection) ||
    Boolean(musicAttachment) ||
    mediaUrls.length > 0 ||
    Boolean(pendingVideo) ||
    hasValidPoll;

  const displayHandle = currentUser?.username
    ? `@${currentUser.username.replace(/^@+/, '')}`
    : `@${(currentUser?.name || 'tucky').toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 14) || 'tucky'}`;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    if (pendingVideo) {
      URL.revokeObjectURL(pendingVideo.previewUrl);
      setPendingVideo(null);
    }

    const remaining = Math.max(0, 4 - mediaUrls.length);
    const chosen = files.slice(0, remaining);
    try {
      const uploaded: Array<{ url: string; sticker?: string | null }> = [];
      for (const file of chosen) {
        const { dataUrl } = await compressImageFile(file, 960, 0.82);
        uploaded.push({ url: dataUrl, sticker: null });
      }
      setMediaUrls((prev) => [...prev, ...uploaded].slice(0, 4));
    } catch {
      onShowToast(
        isBR ? 'Não foi possível carregar a imagem.' : 'Could not load image.',
        'error'
      );
    }
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const mime = (file.type || '').toLowerCase().split(';')[0].trim();
    const validExt = /\.(mp4|webm|mov|m4v)$/i.test(file.name);
    if (!ALLOWED_VIDEO_MIMES.has(mime) && !validExt) {
      onShowToast(
        isBR
          ? 'Formato não suportado. Escolha um vídeo MP4, WebM, MOV ou M4V.'
          : 'Unsupported format. Please choose MP4, WebM, MOV, or M4V.',
        'error'
      );
      return;
    }

    if (file.size > MAX_VIDEO_BYTES) {
      onShowToast(
        isBR
          ? 'O vídeo precisa ter no máximo 25 MB.'
          : 'Video must be 25 MB or smaller.',
        'error'
      );
      return;
    }

    try {
      const durationSec = await probeVideoDuration(file);
      if (durationSec > MAX_VIDEO_DURATION_SEC) {
        onShowToast(
          isBR
            ? `Esse vídeo tem ${Math.round(durationSec)}s. O limite é de até 30 segundos.`
            : `This video is ${Math.round(durationSec)}s. Maximum allowed is 30 seconds.`,
          'error'
        );
        return;
      }

      if (mediaUrls.length > 0) {
        setMediaUrls([]);
        setStickerTargetIdx(null);
      }

      setPendingVideo((prev) => {
        if (prev) URL.revokeObjectURL(prev.previewUrl);
        return {
          file,
          previewUrl: URL.createObjectURL(file),
          durationSec: Math.min(30, durationSec),
        };
      });
    } catch {
      onShowToast(
        isBR
          ? 'Não foi possível ler a duração do vídeo.'
          : 'Could not read video duration.',
        'error'
      );
    }
  };

  const handleAttachCollection = (col: Collection) => {
    const colLinks = links.filter((l) => !l.deletedAt && l.collectionId === col.id);
    setLinkedCollection({
      id: col.id,
      name: col.name,
      color: col.color,
      icon: col.icon,
      paperSticker: col.paperSticker || null,
      linkCount: typeof col.linkCount === 'number' ? Math.max(col.linkCount, colLinks.length) : colLinks.length,
      previewLinks: colLinks.slice(0, 3).map((l) => ({
        id: l.id,
        title: l.title,
        domain: l.domain,
        url: l.url,
        imageUrl: l.imageUrl,
        isVideo: l.isVideo,
        videoUrl: l.videoUrl,
      })),
    });
    setShowCollectionPicker(false);
  };

  const handleSubmit = async () => {
    if (!canPublish || isPublishing) return;
    setIsPublishing(true);
    try {
      let finalMedia: FeedPostCreatePayload['mediaUrls'] = mediaUrls.map((m) => ({
        url: m.url,
        type: 'image' as const,
        sticker: m.sticker || null,
        aspectRatio: mediaAspectRatio,
      }));

      if (pendingVideo) {
        setPublishStep('uploading_video');
        const uploaded = await api.uploadFeedVideo(pendingVideo.file, pendingVideo.durationSec);
        finalMedia = [
          {
            url: uploaded.url,
            type: 'video',
            durationSec: uploaded.durationSec,
            sticker: null,
            aspectRatio: mediaAspectRatio,
          },
        ];
      }

      setPublishStep('saving');
      await onPublish({
        content: content.trim(),
        audience,
        styledLink,
        linkedCollection,
        mediaUrls: finalMedia,
        musicAttachment,
        poll: hasValidPoll
          ? {
              question: pollQuestion.trim(),
              options: cleanPollOptions.slice(0, 4),
            }
          : null,
      });
      onClose();
    } catch (err: any) {
      onShowToast(
        err?.message || (isBR ? 'Erro ao publicar post.' : 'Failed to publish post.'),
        'error'
      );
    } finally {
      setIsPublishing(false);
      setPublishStep('idle');
    }
  };

  const rootCollections = collections.filter((c) => !c.parentId);

  // Calculate exact clip-path inset matching the clicked Publish bar for true expanding overlay over Feed
  const vh = typeof window !== 'undefined' ? window.innerHeight : 844;
  const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
  const collapsedClip = originRect
    ? `inset(${Math.max(0, Math.round(originRect.top))}px ${Math.max(
        0,
        Math.round(vw - (originRect.left + originRect.width))
      )}px ${Math.max(0, Math.round(vh - (originRect.top + originRect.height)))}px ${Math.max(
        0,
        Math.round(originRect.left)
      )}px round 32px)`
    : 'inset(78% 12% 10% 12% round 32px)';
  const expandedClip = 'inset(0px 0px 0px 0px round 0px)';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="feed-composer-overlay"
          initial={
            prefersReducedMotion
              ? { opacity: 0 }
              : { clipPath: collapsedClip, opacity: 0.72 }
          }
          animate={
            prefersReducedMotion
              ? { opacity: 1 }
              : { clipPath: expandedClip, opacity: 1 }
          }
          exit={
            prefersReducedMotion
              ? { opacity: 0 }
              : { clipPath: collapsedClip, opacity: 0.55 }
          }
          transition={{ duration: prefersReducedMotion ? 0.14 : 0.36, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[110] flex flex-col bg-[#FADCE8] will-change-[clip-path,opacity]"
        >
          {/* Top Bar */}
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, delay: prefersReducedMotion ? 0 : 0.08 }}
            className="flex items-center justify-between border-b-2 border-[#4A1D2F]/15 px-4 py-3.5 bg-[#FFF0F6]/90 backdrop-blur-md"
          >
            <button
              type="button"
              onClick={onClose}
              className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#4A1D2F] bg-[#FFF8FB] text-[#4A1D2F] shadow-[2px_2px_0px_#4A1D2F] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-pointer"
              aria-label={isBR ? 'Fechar' : 'Close'}
            >
              <X size={20} strokeWidth={2.5} />
            </button>

            <h2 className="text-base font-black tracking-tight text-[#4A1D2F]">
              {isBR ? 'Novo post' : 'New post'}
            </h2>

            <button
              type="button"
              disabled={!canPublish || isPublishing}
              onClick={handleSubmit}
              className="min-h-[42px] inline-flex items-center gap-1.5 rounded-full border-2 border-[#4A1D2F] bg-[#F26398] px-5 py-1.5 text-xs font-black text-white shadow-[2px_2px_0px_#4A1D2F] hover:bg-[#E04B83] active:translate-x-[1px] active:translate-y-[1px] disabled:opacity-45 cursor-pointer"
            >
              {isPublishing && <Loader2 size={14} className="animate-spin" />}
              <span>
                {publishStep === 'uploading_video'
                  ? isBR
                    ? 'Enviando vídeo...'
                    : 'Uploading...'
                  : isBR
                  ? 'Publicar'
                  : 'Post'}
              </span>
            </button>
          </motion.div>

          {/* Scrollable Composer Body */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.24, delay: prefersReducedMotion ? 0 : 0.1 }}
            className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-5 max-w-2xl w-full mx-auto pb-12"
          >
            {/* Author + Text Area */}
            <div className="rounded-3xl border-2.5 border-[#4A1D2F] bg-[#FFF8FB] p-4 shadow-[4px_4px_0px_#4A1D2F] space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 shrink-0 rounded-full border-2 border-[#4A1D2F] bg-[#FFE1EE] overflow-hidden flex items-center justify-center">
                  {currentUser?.avatarUrl ? (
                    <img
                      src={currentUser.avatarUrl}
                      alt={currentUser.name || 'Perfil'}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-xs font-black text-[#4A1D2F]">
                      {(currentUser?.name || 'T').charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                <span className="text-xs font-black text-[#7C475C]">{displayHandle}</span>
              </div>

              <textarea
                ref={textareaRef}
                rows={4}
                maxLength={1200}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={isBR ? 'Escreva algo ou cole um link do YouTube...' : 'Write something or paste a YouTube link...'}
                className="w-full bg-transparent text-sm font-medium leading-relaxed text-[#4A1D2F] placeholder:text-[#A36D83] focus:outline-none resize-none"
              />

              {(() => {
                const detectedYt = !styledLink ? extractFirstYouTubeFromText(content) : null;
                if (!detectedYt) return null;
                return (
                  <div className="pt-1 space-y-1.5">
                    <div className="text-[11px] font-black text-[#7C475C]">
                      {isBR ? 'Pré-visualização do YouTube detectada' : 'YouTube preview detected'}
                    </div>
                    <YouTubePreviewCard video={detectedYt} isBR={isBR} />
                  </div>
                );
              })()}
            </div>

            {/* Audience Selector: Quem vê */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-black text-[#4A1D2F]">
                  {isBR ? 'Quem vê' : 'Who can see'}
                </span>
                <span className="flex-1 border-b border-dotted border-[#4A1D2F]/25" />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setAudience('everyone')}
                  className={`flex min-h-[46px] items-center justify-center gap-2 rounded-full border-2 border-[#4A1D2F] px-4 py-2 text-xs font-black transition-all cursor-pointer ${
                    audience === 'everyone'
                      ? 'bg-[#F26398] text-white shadow-[2.5px_2.5px_0px_#4A1D2F]'
                      : 'bg-[#FFF8FB] text-[#4A1D2F] hover:bg-[#FFEAF2]'
                  }`}
                >
                  <HandDrawnEarthIcon size={18} />
                  <span>{isBR ? 'Todo mundo' : 'Everyone'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAudience('friends')}
                  className={`flex min-h-[46px] items-center justify-center gap-2 rounded-full border-2 border-[#4A1D2F] px-4 py-2 text-xs font-black transition-all cursor-pointer ${
                    audience === 'friends'
                      ? 'bg-[#F26398] text-white shadow-[2.5px_2.5px_0px_#4A1D2F]'
                      : 'bg-[#FFF8FB] text-[#4A1D2F] hover:bg-[#FFEAF2]'
                  }`}
                >
                  <Users size={16} strokeWidth={2.4} />
                  <span>{isBR ? 'Amigos' : 'Friends'}</span>
                </button>
              </div>

              <p className="text-center text-[11px] font-semibold text-[#7C475C]">
                {audience === 'everyone'
                  ? isBR
                    ? 'Todo mundo no Feed Global do Tucky pode ver este post.'
                    : 'Everyone on Tucky Global Feed can see this post.'
                  : isBR
                  ? 'Apenas amigos mútuos aceitos podem ver este post.'
                  : 'Only mutually accepted friends can see this post.'}
              </p>
            </div>

            {/* Coleções e Links */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
                <span className="text-sm font-black text-[#4A1D2F]">
                  {isBR ? 'Coleções e Links' : 'Collections & Links'}
                </span>
                <span className="flex-1 border-b border-dotted border-[#4A1D2F]/25" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowCollectionPicker(true)}
                  className="flex min-h-[46px] items-center justify-center gap-2 rounded-full border-2 border-[#4A1D2F] bg-[#FFF8FB] px-4 py-2 text-xs font-black text-[#4A1D2F] shadow-[2px_2px_0px_#4A1D2F] active:translate-x-[1px] active:translate-y-[1px] hover:bg-[#FFEAF2] cursor-pointer"
                >
                  <FolderOpen size={16} strokeWidth={2.3} />
                  <span>
                    {linkedCollection
                      ? isBR
                        ? 'Trocar coleção'
                        : 'Change collection'
                      : isBR
                      ? 'Vincular coleção'
                      : 'Link collection'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowLinkComposer(true)}
                  className="flex min-h-[46px] items-center justify-center gap-2 rounded-full border-2 border-[#4A1D2F] bg-[#FFF8FB] px-4 py-2 text-xs font-black text-[#4A1D2F] shadow-[2px_2px_0px_#4A1D2F] active:translate-x-[1px] active:translate-y-[1px] hover:bg-[#FFEAF2] cursor-pointer"
                >
                  <Link2 size={16} strokeWidth={2.3} />
                  <span>
                    {styledLink
                      ? isBR
                        ? 'Editar link estilizado'
                        : 'Edit styled link'
                      : isBR
                      ? 'Publicar link estilizado'
                      : 'Add styled link'}
                  </span>
                </button>
              </div>

              {linkedCollection && (
                <div className="flex items-center justify-between gap-2 rounded-2xl border-2 border-[#4A1D2F] bg-[#FFF8FB] p-3 shadow-[2px_2px_0px_#4A1D2F]">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#4A1D2F]"
                      style={{ backgroundColor: linkedCollection.color }}
                    >
                      <IconRenderer icon={linkedCollection.icon} size={17} />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-black text-[#4A1D2F]">
                        {linkedCollection.name}
                      </div>
                      <div className="text-[10.5px] font-semibold text-[#7C475C] tabular-nums">
                        {linkedCollection.linkCount}{' '}
                        {linkedCollection.linkCount === 1 ? 'link' : 'links'}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLinkedCollection(null)}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-rose-600 hover:bg-rose-50 cursor-pointer"
                    aria-label={isBR ? 'Remover coleção' : 'Remove collection'}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              )}

              {styledLink && (
                <div className="relative">
                  <StyledLinkCard
                    link={styledLink}
                    isBR={isBR}
                    onOpen={() => setShowLinkComposer(true)}
                  />
                  <button
                    type="button"
                    onClick={() => setStyledLink(null)}
                    className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#4A1D2F] bg-[#FFF8FB] text-rose-600 shadow-sm cursor-pointer"
                    aria-label={isBR ? 'Remover link' : 'Remove link'}
                  >
                    <X size={13} strokeWidth={2.8} />
                  </button>
                </div>
              )}
            </div>

            {/* Fotos ou Vídeo de até 30 segundos (mutuamente exclusivos) */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
                <span className="text-sm font-black text-[#4A1D2F]">
                  {isBR ? 'Fotos ou Vídeo' : 'Photos or Video'}
                </span>
                <span className="flex-1 border-b border-dotted border-[#4A1D2F]/25" />
                <span className="text-xs font-bold text-[#7C475C] tabular-nums">
                  {pendingVideo
                    ? `${isBR ? '1 vídeo' : '1 video'} · ${Math.round(pendingVideo.durationSec)}s`
                    : `${mediaUrls.length}/4`}
                </span>
              </div>

              <p className="text-xs font-semibold text-[#7C475C]">
                {isBR
                  ? 'Adicione até 4 fotos (com adesivos de papel) OU um vídeo de até 30 segundos.'
                  : 'Add up to 4 photos (with paper stickers) OR one video up to 30 seconds.'}
              </p>

              {/* Aspect Ratio Selector (16:9 | 9:16 | 1:1) when photo or video is attached */}
              {(pendingVideo || mediaUrls.length > 0) && (
                <div className="flex items-center justify-between gap-2 rounded-2xl border-2 border-[#4A1D2F]/20 bg-[#FFF8FB] px-3 py-2">
                  <span className="text-[11px] font-black text-[#4A1D2F]">
                    {isBR ? 'Formato' : 'Aspect ratio'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {(
                      [
                        { id: '16:9', label: '16:9' },
                        { id: '9:16', label: '9:16' },
                        { id: '1:1', label: '1:1' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setMediaAspectRatio(opt.id)}
                        className={`min-h-[32px] rounded-full border-1.5 px-3 text-[11px] font-black transition-all cursor-pointer ${
                          mediaAspectRatio === opt.id
                            ? 'border-[#4A1D2F] bg-[#F26398] text-white shadow-[1.5px_1.5px_0px_#4A1D2F]'
                            : 'border-[#4A1D2F]/25 bg-white text-[#4A1D2F] hover:bg-[#FFEAF2]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Video Preview with Custom Tucky Video Player + Synced Tucky Music */}
              {pendingVideo && (
                <div className="space-y-2">
                  <div className="relative overflow-hidden rounded-2xl border-2 border-[#4A1D2F] bg-[#190910] shadow-[2.5px_2.5px_0px_#4A1D2F]">
                    <TuckyVideoPlayer
                      src={pendingVideo.previewUrl}
                      durationHintSec={pendingVideo.durationSec}
                      aspectRatio={mediaAspectRatio}
                      syncedMusic={musicAttachment?.replaceVideoAudio ? musicAttachment : null}
                      isBR={isBR}
                    />
                    <div className="absolute right-2.5 top-2.5 z-30 flex items-center gap-1.5">
                      <span className="rounded-full border border-white/30 bg-[#4A1D2F]/85 px-2.5 py-0.5 text-[10px] font-black text-white tabular-nums">
                        {Math.round(pendingVideo.durationSec)}s / 30s
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          URL.revokeObjectURL(pendingVideo.previewUrl);
                          setPendingVideo(null);
                          setMusicAttachment((prev) =>
                            prev ? { ...prev, replaceVideoAudio: false } : prev
                          );
                        }}
                        className="flex h-7 w-7 items-center justify-center rounded-full border border-[#4A1D2F] bg-[#FFF8FB] text-rose-600 cursor-pointer"
                        aria-label={isBR ? 'Remover vídeo' : 'Remove video'}
                      >
                        <X size={13} strokeWidth={2.6} />
                      </button>
                    </div>
                  </div>

                  {/* Swap video audio for Tucky Music */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#4A1D2F]/25 bg-[#FFF8FB] px-3 py-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Music2 size={14} className="shrink-0 text-[#F26398]" />
                      <span className="truncate text-[11px] font-black text-[#4A1D2F]">
                        {musicAttachment
                          ? `${musicAttachment.title}${
                              musicAttachment.artist ? ` · ${musicAttachment.artist}` : ''
                            }`
                          : isBR
                          ? 'Trocar áudio do vídeo pelo Tucky Music'
                          : 'Replace video audio with Tucky Music'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {musicAttachment && (
                        <button
                          type="button"
                          onClick={() =>
                            setMusicAttachment((prev) =>
                              prev
                                ? { ...prev, replaceVideoAudio: !prev.replaceVideoAudio }
                                : prev
                            )
                          }
                          className={`rounded-full border-1.5 px-2.5 py-1 text-[10px] font-black cursor-pointer ${
                            musicAttachment.replaceVideoAudio
                              ? 'border-[#4A1D2F] bg-[#F26398] text-white'
                              : 'border-[#4A1D2F]/30 bg-white text-[#4A1D2F]'
                          }`}
                        >
                          {musicAttachment.replaceVideoAudio
                            ? isBR
                              ? 'Substituindo áudio'
                              : 'Audio swapped'
                            : isBR
                            ? 'Usar no vídeo'
                            : 'Use on video'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowMusicPicker(true)}
                        className="rounded-full border-1.5 border-[#4A1D2F] bg-[#FFE3EF] px-2.5 py-1 text-[10.5px] font-black text-[#4A1D2F] cursor-pointer"
                      >
                        {musicAttachment
                          ? isBR
                            ? 'Trocar música'
                            : 'Change song'
                          : isBR
                          ? 'Escolher música'
                          : 'Pick song'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Photo Previews */}
              {mediaUrls.length > 0 && (
                <div
                  className={`grid gap-2.5 ${
                    mediaUrls.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
                  }`}
                >
                  {mediaUrls.map((item, idx) => {
                    const aspectClass =
                      mediaUrls.length === 1
                        ? mediaAspectRatio === '16:9'
                          ? 'aspect-video w-full'
                          : mediaAspectRatio === '9:16'
                          ? 'aspect-[9/16] max-h-80 w-auto max-w-full mx-auto'
                          : 'aspect-square max-h-72 w-full mx-auto'
                        : mediaAspectRatio === '16:9'
                        ? 'aspect-video'
                        : mediaAspectRatio === '9:16'
                        ? 'aspect-[9/16]'
                        : 'aspect-square';
                    return (
                    <div
                      key={`${item.url.slice(0, 20)}-${idx}`}
                      className={`relative overflow-hidden rounded-2xl border-2 border-[#4A1D2F] bg-[#FFF8FB] ${aspectClass}`}
                    >
                      <img
                        src={item.url}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                      {item.sticker && isPaper2DIconId(item.sticker) && (
                        <div className="pointer-events-none absolute right-2 bottom-2">
                          <Paper2DIcon id={item.sticker} size={30} />
                        </div>
                      )}
                      <div className="absolute left-2 top-2 flex gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setStickerTargetIdx(stickerTargetIdx === idx ? null : idx)
                          }
                          className="rounded-full border border-[#4A1D2F] bg-[#FFF8FB]/95 px-2 py-0.5 text-[10px] font-black text-[#4A1D2F] cursor-pointer"
                        >
                          {isBR ? 'Enfeite' : 'Sticker'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setMediaUrls((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="flex h-6 w-6 items-center justify-center rounded-full border border-[#4A1D2F] bg-[#FFF8FB]/95 text-rose-600 cursor-pointer"
                          aria-label={isBR ? 'Remover foto' : 'Remove photo'}
                        >
                          <X size={12} />
                        </button>
                      </div>
                    </div>
                    );
                  })}
                </div>
              )}

              {stickerTargetIdx !== null && mediaUrls[stickerTargetIdx] && (
                <div className="rounded-2xl border-2 border-[#4A1D2F] bg-[#FFF8FB] p-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black text-[#4A1D2F]">
                      {isBR ? 'Escolher adesivo de papel' : 'Pick paper sticker'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setMediaUrls((prev) =>
                          prev.map((m, i) =>
                            i === stickerTargetIdx ? { ...m, sticker: null } : m
                          )
                        );
                        setStickerTargetIdx(null);
                      }}
                      className="text-[11px] font-bold text-[#7C475C] hover:text-[#4A1D2F] cursor-pointer"
                    >
                      {isBR ? 'Remover' : 'Clear'}
                    </button>
                  </div>
                  <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                    {PAPER_2D_ICONS.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => {
                          setMediaUrls((prev) =>
                            prev.map((m, i) =>
                              i === stickerTargetIdx ? { ...m, sticker: st.id } : m
                            )
                          );
                          setStickerTargetIdx(null);
                        }}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#4A1D2F]/20 bg-[#FFEAF2] hover:bg-[#FFF8FB] cursor-pointer"
                      >
                        <Paper2DIcon id={st.id} size={28} />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Media Upload Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {mediaUrls.length < 4 && !pendingVideo && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex w-full min-h-[48px] items-center justify-center gap-2 rounded-full border-2 border-[#4A1D2F] bg-[#F26398] px-4 py-2.5 text-xs font-black text-white shadow-[2.5px_2.5px_0px_#4A1D2F] hover:bg-[#E04B83] active:translate-x-[1px] active:translate-y-[1px] cursor-pointer"
                  >
                    <ImagePlus size={16} strokeWidth={2.4} />
                    <span>{isBR ? 'Adicionar foto' : 'Add photo'}</span>
                  </button>
                )}

                {!pendingVideo && mediaUrls.length === 0 && (
                  <button
                    type="button"
                    onClick={() => videoInputRef.current?.click()}
                    className="flex w-full min-h-[48px] items-center justify-center gap-2 rounded-full border-2 border-[#4A1D2F] bg-[#FFF8FB] px-4 py-2.5 text-xs font-black text-[#4A1D2F] shadow-[2.5px_2.5px_0px_#4A1D2F] hover:bg-[#FFEAF2] active:translate-x-[1px] active:translate-y-[1px] cursor-pointer"
                  >
                    <Film size={16} strokeWidth={2.4} />
                    <span>{isBR ? 'Vídeo até 30s' : 'Video up to 30s'}</span>
                  </button>
                )}

                {pendingVideo && (
                  <button
                    type="button"
                    onClick={() => videoInputRef.current?.click()}
                    className="sm:col-span-2 flex w-full min-h-[44px] items-center justify-center gap-2 rounded-full border-2 border-[#4A1D2F] bg-[#FFF8FB] px-4 py-2 text-xs font-black text-[#4A1D2F] shadow-[2px_2px_0px_#4A1D2F] hover:bg-[#FFEAF2] cursor-pointer"
                  >
                    <Film size={15} strokeWidth={2.4} />
                    <span>{isBR ? 'Trocar vídeo' : 'Replace video'}</span>
                  </button>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handlePhotoUpload}
                className="hidden"
              />
              <input
                ref={videoInputRef}
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                onChange={handleVideoUpload}
                className="hidden"
              />
            </div>

            {/* Tucky Music MiniDisc Section (Same compact MiniDisc as Profile Bio) */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
                <span className="text-sm font-black text-[#4A1D2F]">
                  Tucky Music
                </span>
                <span className="flex-1 border-b border-dotted border-[#4A1D2F]/25" />
                {musicAttachment && (
                  <span className="text-[11px] font-black text-[#E04382]">
                    MiniDisc 30s
                  </span>
                )}
              </div>

              {!musicAttachment ? (
                <button
                  type="button"
                  onClick={() => setShowMusicPicker(true)}
                  className="flex w-full min-h-[46px] items-center justify-center gap-2 rounded-full border-2 border-[#4A1D2F] bg-[#FFF8FB] px-4 py-2 text-xs font-black text-[#4A1D2F] shadow-[2px_2px_0px_#4A1D2F] hover:bg-[#FFEAF2] cursor-pointer"
                >
                  <Disc3 size={16} strokeWidth={2.3} className="text-[#F26398]" />
                  <span>
                    {isBR ? 'Adicionar música do Tucky Music' : 'Add song from Tucky Music'}
                  </span>
                </button>
              ) : (
                <div className="space-y-2">
                  <ProfileMiniDiscPlayer
                    music={musicAttachment}
                    isOwner={false}
                    isBR={isBR}
                    compactMargin
                  />
                  <div className="flex items-center justify-between gap-2 px-1">
                    <div className="flex-1 flex items-center gap-2">
                      <span className="text-[10px] font-black text-[#7C475C] shrink-0">
                        {isBR ? 'Trecho:' : 'Clip:'} {Math.floor(musicAttachment.startSec / 60)}:
                        {(musicAttachment.startSec % 60).toString().padStart(2, '0')}
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={Math.max(30, (musicAttachment.durationSec || 120) - 30)}
                        step={1}
                        value={musicAttachment.startSec}
                        onChange={(e) =>
                          setMusicAttachment((prev) =>
                            prev ? { ...prev, startSec: Number(e.target.value) } : prev
                          )
                        }
                        className="flex-1 accent-[#F26398]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowMusicPicker(true)}
                      className="rounded-full border border-[#4A1D2F]/30 bg-white px-2.5 py-1 text-[10.5px] font-black text-[#4A1D2F] hover:bg-[#FFEAF2] cursor-pointer"
                    >
                      {isBR ? 'Trocar' : 'Change'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setMusicAttachment(null)}
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-rose-300 bg-rose-50 text-rose-600 cursor-pointer"
                      aria-label={isBR ? 'Remover música' : 'Remove music'}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Extras: Enquete ou Pergunta */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
                <span className="text-sm font-black text-[#4A1D2F]">Extras</span>
                <span className="flex-1 border-b border-dotted border-[#4A1D2F]/25" />
              </div>

              {!showPollBuilder ? (
                <button
                  type="button"
                  onClick={() => setShowPollBuilder(true)}
                  className="flex w-full min-h-[46px] items-center justify-center gap-2 rounded-full border-2 border-[#4A1D2F] bg-[#FFF8FB] px-4 py-2 text-xs font-black text-[#4A1D2F] shadow-[2px_2px_0px_#4A1D2F] hover:bg-[#FFEAF2] cursor-pointer"
                >
                  <BarChart3 size={16} strokeWidth={2.3} />
                  <span>
                    {isBR ? 'Adicionar enquete ou pergunta' : 'Add poll or question'}
                  </span>
                </button>
              ) : (
                <div className="rounded-3xl border-2 border-[#4A1D2F] bg-[#FFF8FB] p-4 shadow-[3px_3px_0px_#4A1D2F] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-[#4A1D2F]">
                      {isBR ? 'Enquete interativa' : 'Interactive poll'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setShowPollBuilder(false);
                        setPollQuestion('');
                        setPollOptions(['', '']);
                      }}
                      className="text-xs font-bold text-rose-600 cursor-pointer"
                    >
                      {isBR ? 'Remover' : 'Remove'}
                    </button>
                  </div>

                  <input
                    type="text"
                    maxLength={120}
                    value={pollQuestion}
                    onChange={(e) => setPollQuestion(e.target.value)}
                    placeholder={isBR ? 'Faça uma pergunta...' : 'Ask a question...'}
                    className="w-full rounded-xl border-2 border-[#4A1D2F] bg-[#FFEAF2]/55 px-3 py-2 text-xs font-bold text-[#4A1D2F] focus:bg-[#FFF8FB] focus:outline-none"
                  />

                  {pollOptions.map((opt, idx) => (
                    <div key={idx} className="flex gap-2">
                      <input
                        type="text"
                        maxLength={60}
                        value={opt}
                        onChange={(e) =>
                          setPollOptions((prev) =>
                            prev.map((val, i) => (i === idx ? e.target.value : val))
                          )
                        }
                        placeholder={`${isBR ? 'Opção' : 'Option'} ${idx + 1}`}
                        className="flex-1 rounded-xl border border-[#4A1D2F] bg-[#FFEAF2]/55 px-3 py-1.5 text-xs font-semibold text-[#4A1D2F] focus:bg-[#FFF8FB] focus:outline-none"
                      />
                      {pollOptions.length > 2 && (
                        <button
                          type="button"
                          onClick={() =>
                            setPollOptions((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="flex h-8 w-8 items-center justify-center rounded-xl text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <X size={14} />
                        </button>
                      )}
                    </div>
                  ))}

                  {pollOptions.length < 4 && (
                    <button
                      type="button"
                      onClick={() => setPollOptions((prev) => [...prev, ''])}
                      className="inline-flex items-center gap-1 text-xs font-black text-[#4A1D2F] hover:underline cursor-pointer"
                    >
                      <Plus size={13} strokeWidth={2.5} />
                      <span>{isBR ? 'Adicionar opção' : 'Add option'}</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </motion.div>

          {/* Collection Picker Drawer */}
          {showCollectionPicker && (
            <div
              className="fixed inset-0 z-[125] flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
              onClick={() => setShowCollectionPicker(false)}
            >
              <div
                className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border-3 border-[#4A1D2F] bg-[#FADCE8] p-5 shadow-xl max-h-[75vh] flex flex-col"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-black text-[#4A1D2F]">
                    {isBR ? 'Vincular coleção do Tucky' : 'Link Tucky Collection'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowCollectionPicker(false)}
                    className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#4A1D2F] bg-[#FFF8FB] text-[#4A1D2F] cursor-pointer"
                  >
                    <X size={16} />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto space-y-2">
                  {rootCollections.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#4A1D2F]/25 bg-[#FFF8FB] p-6 text-center text-xs font-bold text-[#7C475C]">
                      {isBR
                        ? 'Você ainda não tem coleções para vincular.'
                        : 'No collections yet to link.'}
                    </div>
                  ) : (
                    rootCollections.map((col) => {
                      const selected = linkedCollection?.id === col.id;
                      const count = links.filter(
                        (l) => !l.deletedAt && l.collectionId === col.id
                      ).length;
                      return (
                        <button
                          key={col.id}
                          type="button"
                          onClick={() => handleAttachCollection(col)}
                          className="flex w-full items-center justify-between gap-3 rounded-2xl border-2 border-[#4A1D2F] bg-[#FFF8FB] p-3 text-left shadow-[2px_2px_0px_#4A1D2F] hover:bg-[#FFEAF2] cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#4A1D2F]"
                              style={{ backgroundColor: col.color }}
                            >
                              <IconRenderer icon={col.icon} size={18} />
                            </span>
                            <div className="min-w-0">
                              <div className="truncate text-xs font-black text-[#4A1D2F]">
                                {col.name}
                              </div>
                              <div className="text-[11px] font-semibold text-[#7C475C] tabular-nums">
                                {count} {count === 1 ? 'link' : 'links'}
                              </div>
                            </div>
                          </div>
                          {selected && (
                            <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[#4A1D2F] bg-[#F26398] text-white">
                              <Check size={13} strokeWidth={3} />
                            </span>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Tucky Music Picker Drawer */}
          {showMusicPicker && (
            <div
              className="fixed inset-0 z-[125] flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
              onClick={() => setShowMusicPicker(false)}
            >
              <div
                className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border-3 border-[#4A1D2F] bg-[#FADCE8] p-5 shadow-xl max-h-[82vh] flex flex-col"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Music2 size={17} className="text-[#E04382]" />
                    <h3 className="text-sm font-black text-[#4A1D2F]">
                      {isBR ? 'Escolher no Tucky Music' : 'Pick from Tucky Music'}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowMusicPicker(false)}
                    className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#4A1D2F] bg-[#FFF8FB] text-[#4A1D2F] cursor-pointer"
                  >
                    <X size={16} />
                  </button>
                </div>

                <div className="relative mb-3">
                  <Search
                    size={14}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#7C475C]"
                  />
                  <input
                    type="text"
                    value={musicSearch}
                    onChange={(e) => setMusicSearch(e.target.value)}
                    placeholder={
                      isBR ? 'Buscar música ou artista...' : 'Search song or artist...'
                    }
                    className="w-full min-h-[40px] rounded-xl border-2 border-[#4A1D2F]/25 bg-[#FFF8FB] pl-9 pr-3 py-1.5 text-xs font-bold text-[#4A1D2F] placeholder:text-[#7C475C]/60 focus:border-[#F26398] focus:outline-none"
                  />
                </div>

                <div className="flex-1 overflow-y-auto space-y-2 pr-0.5">
                  {loadingTuckyTracks ? (
                    <div className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-[#4A1D2F]/25 bg-[#FFF8FB] py-8 text-xs font-bold text-[#7C475C]">
                      <Loader2 size={16} className="animate-spin text-[#F26398]" />
                      <span>{isBR ? 'Carregando Tucky Music...' : 'Loading Tucky Music...'}</span>
                    </div>
                  ) : (() => {
                    const q = musicSearch.trim().toLowerCase();
                    const filtered = q
                      ? tuckyTracks.filter(
                          (t) =>
                            t.title.toLowerCase().includes(q) ||
                            t.artist.toLowerCase().includes(q)
                        )
                      : tuckyTracks;

                    return (
                      <>
                        {filtered.length > 0 ? (
                          filtered.map((track) => {
                            const selected =
                              musicAttachment?.sourceType === 'tucky_music' &&
                              musicAttachment.trackId === track.id;
                            const isPreviewing = previewTrackId === track.id;
                            return (
                              <div
                                key={track.id}
                                onClick={() => {
                                  stopMusicPreview();
                                  setMusicAttachment({
                                    sourceType: 'tucky_music',
                                    trackId: track.id,
                                    presetId: null,
                                    title: track.title,
                                    artist: track.artist,
                                    audioUrl: track.audioUrl,
                                    coverUrl: track.coverUrl || null,
                                    startSec: track.defaultStartSec || 0,
                                    durationSec: track.durationSec || 120,
                                    accentColor: track.accentColor || '#F26398',
                                    replaceVideoAudio: Boolean(pendingVideo),
                                  });
                                  setShowMusicPicker(false);
                                }}
                                className={`flex items-center gap-2.5 rounded-2xl border-2 p-2.5 text-left transition-all cursor-pointer ${
                                  selected
                                    ? 'border-[#4A1D2F] bg-[#FFE3EF] shadow-[2px_2px_0px_#4A1D2F]'
                                    : 'border-[#4A1D2F]/25 bg-[#FFF8FB] hover:bg-[#FFEAF2]'
                                }`}
                              >
                                <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-[#4A1D2F]/25 bg-[#FFD6E8] flex items-center justify-center">
                                  {track.coverUrl ? (
                                    <img
                                      src={track.coverUrl}
                                      alt={track.title}
                                      referrerPolicy="no-referrer"
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    <Disc3 size={20} className="text-[#4A1D2F]/70" />
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="truncate text-xs font-black text-[#4A1D2F]">
                                    {track.title}
                                  </div>
                                  <div className="truncate text-[10.5px] font-bold text-[#7C475C]">
                                    {track.artist}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (isPreviewing) {
                                      stopMusicPreview();
                                      return;
                                    }
                                    stopMusicPreview();
                                    const audio = new Audio(track.audioUrl);
                                    audio.crossOrigin = 'anonymous';
                                    audio.volume = 0.65;
                                    audio.onended = () => setPreviewTrackId(null);
                                    audio.onerror = () => setPreviewTrackId(null);
                                    musicPreviewRef.current = audio;
                                    setPreviewTrackId(track.id);
                                    audio.play().catch(() => setPreviewTrackId(null));
                                  }}
                                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#4A1D2F]/30 bg-white text-[#4A1D2F] hover:bg-[#F26398] hover:text-white cursor-pointer"
                                  aria-label={isPreviewing ? 'Pausar' : 'Ouvir'}
                                >
                                  {isPreviewing ? (
                                    <Pause size={12} fill="currentColor" />
                                  ) : (
                                    <Play size={12} fill="currentColor" className="ml-0.5" />
                                  )}
                                </button>
                              </div>
                            );
                          })
                        ) : (
                          <div className="rounded-2xl border border-dashed border-[#4A1D2F]/25 bg-[#FFF8FB] p-4 text-center text-xs font-bold text-[#7C475C]">
                            {q
                              ? isBR
                                ? 'Nenhuma música encontrada.'
                                : 'No songs found.'
                              : isBR
                              ? 'Nenhuma música publicada no Tucky Music ainda.'
                              : 'No tracks published in Tucky Music yet.'}
                          </div>
                        )}

                        <div className="pt-2 space-y-1.5">
                          <span className="block text-[10px] font-black uppercase tracking-wider text-[#7C475C]">
                            Tucky Tapes (offline)
                          </span>
                          <div className="grid grid-cols-2 gap-2">
                            {PROFILE_MUSIC_PRESETS.map((p) => (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => {
                                  stopMusicPreview();
                                  setMusicAttachment({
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
                                    replaceVideoAudio: Boolean(pendingVideo),
                                  });
                                  setShowMusicPicker(false);
                                }}
                                className="flex items-center gap-2 rounded-2xl border-2 border-[#4A1D2F]/25 bg-[#FFF8FB] p-2 text-left hover:bg-[#FFEAF2] cursor-pointer"
                              >
                                <span
                                  className="h-7 w-7 rounded-lg border border-white shrink-0"
                                  style={{ background: p.coverGradient }}
                                />
                                <div className="min-w-0">
                                  <div className="truncate text-[11px] font-black text-[#4A1D2F]">
                                    {p.title}
                                  </div>
                                  <div className="truncate text-[9.5px] font-bold text-[#7C475C]">
                                    {p.artist}
                                  </div>
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>
            </div>
          )}

          {/* Mini-Screen: Styled Link Composer */}
          <StyledLinkComposerSheet
            isOpen={showLinkComposer}
            initialLink={styledLink}
            isBR={isBR}
            onBack={() => setShowLinkComposer(false)}
            onConfirm={(nextLink) => {
              setStyledLink(nextLink);
              setShowLinkComposer(false);
            }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
};
