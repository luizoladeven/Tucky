import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RefreshCw,
  Volume2,
  VolumeX,
} from 'lucide-react';

function formatVideoTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const s = Math.floor(sec);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}

interface TuckyVideoPlayerProps {
  src: string;
  poster?: string;
  durationHintSec?: number;
  isBR?: boolean;
  autoPlay?: boolean;
  loop?: boolean;
  initialMuted?: boolean;
  objectFit?: 'contain' | 'cover';
  containerClassName?: string;
  videoClassName?: string;
  topBadge?: React.ReactNode;
  onFatalError?: () => void;
  externalVideoRef?: React.MutableRefObject<HTMLVideoElement | null>;
}

export const TuckyVideoPlayer: React.FC<TuckyVideoPlayerProps> = ({
  src,
  poster,
  durationHintSec,
  isBR = true,
  autoPlay = false,
  loop = false,
  initialMuted = false,
  objectFit = 'contain',
  containerClassName = '',
  videoClassName = '',
  topBadge,
  onFatalError,
  externalVideoRef,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const timelineRef = useRef<HTMLDivElement>(null);
  const hideTimerRef = useRef<number | null>(null);
  const isScrubbingRef = useRef(false);

  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const [isMuted, setIsMuted] = useState(initialMuted);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(durationHintSec && durationHintSec > 0 ? durationHintSec : 0);
  const [bufferedPct, setBufferedPct] = useState(0);
  const [isBuffering, setIsBuffering] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);

  const setVideoRefs = useCallback(
    (node: HTMLVideoElement | null) => {
      (videoRef as React.MutableRefObject<HTMLVideoElement | null>).current = node;
      if (externalVideoRef) {
        externalVideoRef.current = node;
      }
    },
    [externalVideoRef]
  );

  const scheduleHideControls = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    if (!isPlaying || isScrubbingRef.current) return;
    hideTimerRef.current = window.setTimeout(() => {
      setControlsVisible(false);
    }, 2600);
  }, [isPlaying]);

  useEffect(() => {
    setHasError(false);
    setCurrentTime(0);
    setBufferedPct(0);
    setIsBuffering(false);
    setControlsVisible(true);
    if (durationHintSec && durationHintSec > 0) {
      setDuration(durationHintSec);
    } else {
      setDuration(0);
    }
  }, [src, durationHintSec]);

  useEffect(() => {
    scheduleHideControls();
    return () => {
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
      }
    };
  }, [isPlaying, scheduleHideControls]);

  useEffect(() => {
    const onFsChange = () => {
      const fsEl =
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        null;
      setIsFullscreen(Boolean(fsEl && containerRef.current && fsEl === containerRef.current));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
    };
  }, []);

  const revealControls = useCallback(() => {
    setControlsVisible(true);
    scheduleHideControls();
  }, [scheduleHideControls]);

  const togglePlay = useCallback(
    (e?: React.SyntheticEvent) => {
      e?.stopPropagation();
      const v = videoRef.current;
      if (!v) return;
      revealControls();
      if (v.paused || v.ended) {
        v.play().catch(() => {
          setIsPlaying(false);
        });
      } else {
        v.pause();
      }
    },
    [revealControls]
  );

  const toggleMute = useCallback(
    (e: React.SyntheticEvent) => {
      e.stopPropagation();
      const v = videoRef.current;
      if (!v) return;
      revealControls();
      const next = !isMuted;
      v.muted = next;
      setIsMuted(next);
    },
    [isMuted, revealControls]
  );

  const toggleFullscreen = useCallback(
    async (e: React.SyntheticEvent) => {
      e.stopPropagation();
      revealControls();
      const el = containerRef.current;
      const v = videoRef.current as any;
      if (!el) return;

      try {
        const fsEl =
          document.fullscreenElement ||
          (document as any).webkitFullscreenElement ||
          null;
        if (fsEl) {
          if (document.exitFullscreen) await document.exitFullscreen();
          else if ((document as any).webkitExitFullscreen) (document as any).webkitExitFullscreen();
          return;
        }
        if (el.requestFullscreen) {
          await el.requestFullscreen();
        } else if ((el as any).webkitRequestFullscreen) {
          (el as any).webkitRequestFullscreen();
        } else if (v && typeof v.webkitEnterFullscreen === 'function') {
          v.webkitEnterFullscreen();
        }
      } catch {
        if (v && typeof v.webkitEnterFullscreen === 'function') {
          try {
            v.webkitEnterFullscreen();
          } catch {}
        }
      }
    },
    [revealControls]
  );

  const seekToClientX = useCallback((clientX: number) => {
    const bar = timelineRef.current;
    const v = videoRef.current;
    if (!bar || !v) return;
    const rect = bar.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const targetDuration = Number.isFinite(v.duration) && v.duration > 0 ? v.duration : duration;
    if (targetDuration > 0) {
      const nextTime = ratio * targetDuration;
      try {
        v.currentTime = nextTime;
      } catch {}
      setCurrentTime(nextTime);
    }
  }, [duration]);

  const handleTimelinePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    isScrubbingRef.current = true;
    setControlsVisible(true);
    seekToClientX(e.clientX);
  };

  const handleTimelinePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isScrubbingRef.current) return;
    e.stopPropagation();
    seekToClientX(e.clientX);
  };

  const handleTimelinePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isScrubbingRef.current) return;
    e.stopPropagation();
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
    isScrubbingRef.current = false;
    scheduleHideControls();
  };

  const handleRetry = (e: React.MouseEvent) => {
    e.stopPropagation();
    const v = videoRef.current;
    setHasError(false);
    setIsBuffering(true);
    if (v) {
      v.load();
      v.play().catch(() => {});
    }
  };

  const effectiveDuration = duration > 0 ? duration : durationHintSec || 0;
  const progressPct =
    effectiveDuration > 0
      ? Math.max(0, Math.min(100, (currentTime / effectiveDuration) * 100))
      : 0;

  if (hasError) {
    return (
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex min-h-[190px] flex-col items-center justify-center gap-2.5 bg-[#FFF0F6] p-6 text-center ${containerClassName}`}
      >
        <p className="text-xs font-black text-[#4A1D2F]">
          {isBR
            ? 'Não foi possível carregar este vídeo agora.'
            : 'Could not load this video right now.'}
        </p>
        <button
          type="button"
          onClick={handleRetry}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border-2 border-[#4A1D2F] bg-[#F26398] px-4 py-1.5 text-xs font-black text-white shadow-[2px_2px_0px_#4A1D2F] cursor-pointer"
        >
          <RefreshCw size={13} strokeWidth={2.5} />
          <span>{isBR ? 'Tentar novamente' : 'Retry'}</span>
        </button>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      onClick={(e) => {
        e.stopPropagation();
        if (!controlsVisible) {
          revealControls();
        } else {
          togglePlay(e);
        }
      }}
      onPointerMove={() => {
        if (isPlaying && !controlsVisible) revealControls();
      }}
      className={`group relative w-full overflow-hidden bg-[#190910] select-none ${
        isFullscreen ? 'flex items-center justify-center h-screen w-screen' : ''
      } ${containerClassName}`}
    >
      <video
        ref={setVideoRefs}
        src={src}
        poster={poster}
        autoPlay={autoPlay}
        loop={loop}
        muted={isMuted}
        playsInline
        preload="metadata"
        onLoadedMetadata={(e) => {
          const v = e.currentTarget;
          if (Number.isFinite(v.duration) && v.duration > 0) {
            setDuration(v.duration);
          }
          setIsBuffering(false);
        }}
        onCanPlay={() => {
          setIsBuffering(false);
          setHasError(false);
        }}
        onPlaying={() => {
          setIsPlaying(true);
          setIsBuffering(false);
          setHasError(false);
        }}
        onPause={() => {
          setIsPlaying(false);
          setControlsVisible(true);
        }}
        onEnded={() => {
          if (!loop) {
            setIsPlaying(false);
            setControlsVisible(true);
          }
        }}
        onWaiting={() => {
          setIsBuffering(true);
        }}
        onStalled={() => {
          if (!videoRef.current?.paused) {
            setIsBuffering(true);
          }
        }}
        onTimeUpdate={(e) => {
          if (isScrubbingRef.current) return;
          const v = e.currentTarget;
          setCurrentTime(v.currentTime || 0);
          if (Number.isFinite(v.duration) && v.duration > 0) {
            setDuration(v.duration);
          }
        }}
        onProgress={(e) => {
          const v = e.currentTarget;
          if (v.buffered && v.buffered.length > 0 && Number.isFinite(v.duration) && v.duration > 0) {
            const end = v.buffered.end(v.buffered.length - 1);
            setBufferedPct(Math.max(0, Math.min(100, (end / v.duration) * 100)));
          }
        }}
        onError={(e) => {
          const mediaErr = e.currentTarget.error;
          // Ignore transient abort codes during route transitions
          if (mediaErr && mediaErr.code === 1) return;
          setIsBuffering(false);
          setIsPlaying(false);
          setHasError(true);
          onFatalError?.();
        }}
        className={`w-full ${
          isFullscreen
            ? 'h-full max-h-screen object-contain'
            : objectFit === 'cover'
            ? 'h-full object-cover'
            : 'min-h-[200px] max-h-96 object-contain'
        } bg-[#190910] ${videoClassName}`}
      />

      {/* Optional Top-Right Badge */}
      {topBadge && (
        <div className="pointer-events-none absolute right-2.5 top-2.5 z-20">{topBadge}</div>
      )}

      {/* Smooth Buffering Pill (keeps current frame intact instead of tearing down player) */}
      {isBuffering && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-black/20">
          <div className="flex items-center gap-2 rounded-full border border-white/30 bg-[#2D101C]/90 px-3 py-1.5 text-[11px] font-black text-white shadow-md">
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#F26398] border-t-transparent" />
            <span>{isBR ? 'Carregando...' : 'Buffering...'}</span>
          </div>
        </div>
      )}

      {/* Center Play Overlay when Paused */}
      {!isPlaying && !isBuffering && (
        <button
          type="button"
          onClick={togglePlay}
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 flex h-14 w-14 items-center justify-center rounded-full border-2.5 border-[#4A1D2F] bg-[#F26398]/95 text-white shadow-[3px_3px_0px_#4A1D2F] hover:bg-[#E04B83] active:scale-95 transition-transform cursor-pointer"
          aria-label={isBR ? 'Reproduzir vídeo' : 'Play video'}
        >
          <Play size={24} fill="currentColor" className="ml-0.5" />
        </button>
      )}

      {/* Custom Tucky Control Bar: Play/Pause, Scrubbable Timeline, Mute & Fullscreen */}
      <div
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        className={`absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-[#190910]/95 via-[#190910]/70 to-transparent px-3 pb-2.5 pt-7 transition-opacity duration-200 ${
          controlsVisible || !isPlaying ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        {/* Scrubbable Seek Timeline */}
        <div
          ref={timelineRef}
          onPointerDown={handleTimelinePointerDown}
          onPointerMove={handleTimelinePointerMove}
          onPointerUp={handleTimelinePointerUp}
          onPointerCancel={handleTimelinePointerUp}
          role="slider"
          aria-label={isBR ? 'Linha do tempo do vídeo' : 'Video timeline'}
          aria-valuemin={0}
          aria-valuemax={Math.round(effectiveDuration)}
          aria-valuenow={Math.round(currentTime)}
          className="relative flex h-6 w-full items-center cursor-pointer touch-none"
        >
          <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/25">
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-white/35 transition-[width] duration-150"
              style={{ width: `${bufferedPct}%` }}
            />
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-[#F26398]"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div
            className="pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 h-3.5 w-3.5 rounded-full border-2 border-white bg-[#F26398] shadow-sm"
            style={{ left: `${progressPct}%` }}
          />
        </div>

        {/* Bottom Controls Row */}
        <div className="mt-0.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={togglePlay}
              className="flex h-10 w-10 items-center justify-center rounded-full text-white hover:bg-white/15 active:scale-95 cursor-pointer"
              aria-label={isPlaying ? (isBR ? 'Pausar' : 'Pause') : (isBR ? 'Reproduzir' : 'Play')}
            >
              {isPlaying ? (
                <Pause size={18} fill="currentColor" />
              ) : (
                <Play size={18} fill="currentColor" className="ml-0.5" />
              )}
            </button>

            <span className="text-[11px] font-black text-white/95 tabular-nums tracking-tight">
              {formatVideoTime(currentTime)} / {formatVideoTime(effectiveDuration)}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={toggleMute}
              className="flex h-10 w-10 items-center justify-center rounded-full text-white hover:bg-white/15 active:scale-95 cursor-pointer"
              aria-label={isMuted ? (isBR ? 'Ativar som' : 'Unmute') : (isBR ? 'Silenciar' : 'Mute')}
            >
              {isMuted ? <VolumeX size={17} strokeWidth={2.4} /> : <Volume2 size={17} strokeWidth={2.4} />}
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              className="flex h-10 w-10 items-center justify-center rounded-full text-white hover:bg-white/15 active:scale-95 cursor-pointer"
              aria-label={
                isFullscreen
                  ? isBR
                    ? 'Sair da tela cheia'
                    : 'Exit fullscreen'
                  : isBR
                  ? 'Tela cheia'
                  : 'Fullscreen'
              }
            >
              {isFullscreen ? (
                <Minimize2 size={17} strokeWidth={2.4} />
              ) : (
                <Maximize2 size={17} strokeWidth={2.4} />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
