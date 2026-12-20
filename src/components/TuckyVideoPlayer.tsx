import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Maximize2,
  Minimize2,
  Music2,
  Pause,
  Play,
  RefreshCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { FeedMediaAspectRatio, ProfileMusicState } from '../types';
import { PROFILE_MUSIC_PRESETS } from './ProfileMiniDiscPlayer';
import { claimExclusiveAudio, releaseExclusiveAudio } from '../utils/audioCoordinator';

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
  aspectRatio?: FeedMediaAspectRatio;
  isActiveInScroll?: boolean;
  shouldPreload?: boolean;
  syncedMusic?: ProfileMusicState | null;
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
  aspectRatio,
  isActiveInScroll,
  shouldPreload = true,
  syncedMusic,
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
  const retryTimerRef = useRef<number | null>(null);
  const retryCountRef = useRef(0);
  const lastTimeRef = useRef(0);
  const playPromiseRef = useRef<Promise<void> | null>(null);
  const isScrubbingRef = useRef(false);
  const userPausedRef = useRef(false);
  const userMutedExplicitlyRef = useRef(initialMuted);
  const policyAutoMutedRef = useRef(false);

  // Synced Tucky Music refs
  const syncedAudioRef = useRef<HTMLAudioElement | null>(null);
  const syncedCtxRef = useRef<AudioContext | null>(null);
  const syncedGainRef = useRef<GainNode | null>(null);
  const syncedSynthTimerRef = useRef<number | null>(null);
  const syncedAudioTokenRef = useRef<number>(0);

  const hasSyncedMusic = Boolean(syncedMusic && syncedMusic.replaceVideoAudio);
  const scrollControlled = isActiveInScroll !== undefined;

  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const [isMuted, setIsMuted] = useState(initialMuted);
  const [policyMutedNotice, setPolicyMutedNotice] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(durationHintSec && durationHintSec > 0 ? durationHintSec : 0);
  const [bufferedPct, setBufferedPct] = useState(0);
  const [isBuffering, setIsBuffering] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);

  const isMutedRef = useRef(isMuted);
  isMutedRef.current = isMuted;

  const setVideoRefs = useCallback(
    (node: HTMLVideoElement | null) => {
      (videoRef as React.MutableRefObject<HTMLVideoElement | null>).current = node;
      if (externalVideoRef) {
        externalVideoRef.current = node;
      }
    },
    [externalVideoRef]
  );

  const stopSyncedMusic = useCallback(() => {
    const prevTok = syncedAudioTokenRef.current;
    syncedAudioTokenRef.current = 0;
    if (prevTok) {
      releaseExclusiveAudio(prevTok);
    }
    if (syncedSynthTimerRef.current !== null) {
      window.clearInterval(syncedSynthTimerRef.current);
      syncedSynthTimerRef.current = null;
    }
    if (syncedAudioRef.current) {
      try {
        syncedAudioRef.current.pause();
      } catch {}
    }
    if (syncedCtxRef.current) {
      try {
        syncedCtxRef.current.close();
      } catch {}
      syncedCtxRef.current = null;
      syncedGainRef.current = null;
    }
  }, []);

  const syncMusicMuteState = useCallback((muted: boolean) => {
    if (syncedAudioRef.current) {
      syncedAudioRef.current.muted = muted;
    }
    if (syncedGainRef.current && syncedCtxRef.current) {
      try {
        syncedGainRef.current.gain.setValueAtTime(
          muted ? 0 : 0.24,
          syncedCtxRef.current.currentTime
        );
      } catch {}
    }
  }, []);

  const startSyncedMusic = useCallback(
    async (videoOffsetSec = 0) => {
      if (!hasSyncedMusic || !syncedMusic) return;
      stopSyncedMusic();

      const mutedNow = isMutedRef.current;
      const token = mutedNow ? 0 : claimExclusiveAudio(stopSyncedMusic);
      syncedAudioTokenRef.current = token;
      const offsetAt = Math.max(0, Number(syncedMusic.startSec || 0)) + (videoOffsetSec % 30);

      if (syncedMusic.audioUrl) {
        try {
          let audio = syncedAudioRef.current;
          if (!audio || audio.src !== syncedMusic.audioUrl) {
            audio = new Audio(syncedMusic.audioUrl);
            audio.crossOrigin = 'anonymous';
            audio.loop = true;
            syncedAudioRef.current = audio;
          }
          audio.volume = 0.65;
          audio.muted = mutedNow;
          if (Number.isFinite(audio.duration) && audio.duration > 1) {
            audio.currentTime = Math.min(offsetAt, Math.max(0, audio.duration - 0.5));
          } else {
            audio.addEventListener(
              'loadedmetadata',
              () => {
                try {
                  if (Number.isFinite(audio!.duration) && audio!.duration > 1) {
                    audio!.currentTime = Math.min(offsetAt, Math.max(0, audio!.duration - 0.5));
                  }
                } catch {}
              },
              { once: true }
            );
          }
          await audio.play();
        } catch {}
        return;
      }

      // Built-in Tucky Tape synth fallback synced to video
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      try {
        const preset =
          PROFILE_MUSIC_PRESETS.find((p) => p.id === syncedMusic.presetId) ||
          PROFILE_MUSIC_PRESETS[0];
        const ctx = new AudioCtx();
        const master = ctx.createGain();
        master.gain.setValueAtTime(mutedNow ? 0 : 0.24, ctx.currentTime);
        master.connect(ctx.destination);
        syncedCtxRef.current = ctx;
        syncedGainRef.current = master;

        const beatMs = Math.round((60 / preset.bpm) * 500);
        let step = Math.floor(offsetAt * 2) % preset.notes.length;

        const playStep = () => {
          if (!syncedCtxRef.current || !syncedGainRef.current) return;
          const now = syncedCtxRef.current.currentTime;
          const osc = syncedCtxRef.current.createOscillator();
          const gain = syncedCtxRef.current.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(preset.notes[step % preset.notes.length], now);
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.3, now + 0.04);
          gain.gain.exponentialRampToValueAtTime(0.001, now + beatMs / 1000 + 0.45);
          osc.connect(gain);
          gain.connect(syncedGainRef.current);
          osc.start(now);
          osc.stop(now + beatMs / 1000 + 0.5);
          step += 1;
        };

        playStep();
        syncedSynthTimerRef.current = window.setInterval(playStep, beatMs);
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
      } catch {}
    },
    [hasSyncedMusic, syncedMusic, stopSyncedMusic]
  );

  useEffect(() => {
    return () => {
      stopSyncedMusic();
      if (syncedAudioRef.current) {
        try {
          syncedAudioRef.current.pause();
        } catch {}
        syncedAudioRef.current = null;
      }
    };
  }, [stopSyncedMusic]);

  useEffect(() => {
    if (!hasSyncedMusic) {
      stopSyncedMusic();
    } else if (isPlaying) {
      startSyncedMusic(videoRef.current?.currentTime || 0);
    }
  }, [hasSyncedMusic, syncedMusic?.trackId, syncedMusic?.presetId, syncedMusic?.audioUrl, syncedMusic?.startSec]);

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
    if (retryTimerRef.current !== null) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    retryCountRef.current = 0;
    lastTimeRef.current = 0;
    setHasError(false);
    setCurrentTime(0);
    setBufferedPct(0);
    setIsBuffering(false);
    setControlsVisible(true);
    userPausedRef.current = false;
    if (durationHintSec && durationHintSec > 0) {
      setDuration(durationHintSec);
    } else {
      setDuration(0);
    }
    return () => {
      if (retryTimerRef.current !== null) {
        window.clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }
    };
  }, [src, durationHintSec]);

  // Unlock sound automatically on first user gesture anywhere if browser policy forced muted start
  useEffect(() => {
    if (!policyMutedNotice) return;
    const unlockSound = () => {
      const v = videoRef.current;
      policyAutoMutedRef.current = false;
      setPolicyMutedNotice(false);
      if (!v || userMutedExplicitlyRef.current) return;
      if (hasSyncedMusic) {
        v.muted = true;
        setIsMuted(false);
        isMutedRef.current = false;
        syncMusicMuteState(false);
        if (!v.paused) startSyncedMusic(v.currentTime || 0);
      } else {
        v.muted = false;
        setIsMuted(false);
        isMutedRef.current = false;
      }
    };
    window.addEventListener('pointerdown', unlockSound, { capture: true, once: true });
    window.addEventListener('keydown', unlockSound, { capture: true, once: true });
    return () => {
      window.removeEventListener('pointerdown', unlockSound, { capture: true });
      window.removeEventListener('keydown', unlockSound, { capture: true });
    };
  }, [policyMutedNotice, hasSyncedMusic, syncMusicMuteState, startSyncedMusic]);

  // Scroll-aware unmuted autoplay coordinator (with browser-policy fallback + first-tap unlock)
  useEffect(() => {
    if (isActiveInScroll === undefined) return;
    const v = videoRef.current;
    if (!v) return;

    let cancelled = false;

    if (isActiveInScroll) {
      if (!userPausedRef.current) {
        const wantMuted = userMutedExplicitlyRef.current;
        if (hasSyncedMusic) {
          v.muted = true;
          setIsMuted(wantMuted);
          isMutedRef.current = wantMuted;
          syncMusicMuteState(wantMuted);
        } else {
          v.muted = wantMuted;
          setIsMuted(wantMuted);
          isMutedRef.current = wantMuted;
        }

        const attemptPlay = async () => {
          try {
            const p = v.play();
            playPromiseRef.current = p;
            await p;
            if (!cancelled) {
              policyAutoMutedRef.current = false;
              setPolicyMutedNotice(false);
            }
          } catch (err: any) {
            if (cancelled || err?.name === 'AbortError') return;
            if (err?.name === 'NotAllowedError' && !wantMuted) {
              policyAutoMutedRef.current = true;
              setPolicyMutedNotice(true);
              v.muted = true;
              setIsMuted(true);
              isMutedRef.current = true;
              syncMusicMuteState(true);
              try {
                const mutedPlay = v.play();
                playPromiseRef.current = mutedPlay;
                await mutedPlay;
              } catch {}
            }
          } finally {
            playPromiseRef.current = null;
          }
        };

        void attemptPlay();
      }
    } else {
      userPausedRef.current = false;
      policyAutoMutedRef.current = false;
      setPolicyMutedNotice(false);
      const pending = playPromiseRef.current;
      if (pending) {
        pending
          .then(() => {
            if (!v.paused) v.pause();
          })
          .catch(() => {});
      } else if (!v.paused) {
        v.pause();
      }
      stopSyncedMusic();
    }

    return () => {
      cancelled = true;
    };
  }, [isActiveInScroll, hasSyncedMusic, syncMusicMuteState, stopSyncedMusic]);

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
        userPausedRef.current = false;
        if (!userMutedExplicitlyRef.current) {
          policyAutoMutedRef.current = false;
          setPolicyMutedNotice(false);
          if (hasSyncedMusic) {
            v.muted = true;
            setIsMuted(false);
            isMutedRef.current = false;
            syncMusicMuteState(false);
          } else {
            v.muted = false;
            setIsMuted(false);
            isMutedRef.current = false;
          }
        }
        const p = v.play();
        playPromiseRef.current = p;
        p.catch(() => {
          setIsPlaying(false);
        }).finally(() => {
          playPromiseRef.current = null;
        });
      } else {
        userPausedRef.current = true;
        v.pause();
      }
    },
    [revealControls, hasSyncedMusic, syncMusicMuteState]
  );

  const toggleMute = useCallback(
    (e: React.SyntheticEvent) => {
      e.stopPropagation();
      const v = videoRef.current;
      if (!v) return;
      revealControls();
      const next = !isMuted;
      userMutedExplicitlyRef.current = next;
      policyAutoMutedRef.current = false;
      setPolicyMutedNotice(false);
      isMutedRef.current = next;
      if (hasSyncedMusic) {
        v.muted = true;
        syncMusicMuteState(next);
        if (!next && !v.paused) {
          startSyncedMusic(v.currentTime || 0);
        }
      } else {
        v.muted = next;
      }
      setIsMuted(next);
    },
    [isMuted, hasSyncedMusic, revealControls, syncMusicMuteState, startSyncedMusic]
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

  const seekToClientX = useCallback(
    (clientX: number) => {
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
        if (hasSyncedMusic && syncedAudioRef.current && syncedMusic) {
          try {
            const offsetAt =
              Math.max(0, Number(syncedMusic.startSec || 0)) + (nextTime % 30);
            if (Number.isFinite(syncedAudioRef.current.duration) && syncedAudioRef.current.duration > 1) {
              syncedAudioRef.current.currentTime = Math.min(
                offsetAt,
                Math.max(0, syncedAudioRef.current.duration - 0.5)
              );
            }
          } catch {}
        }
        setCurrentTime(nextTime);
      }
    },
    [duration, hasSyncedMusic, syncedMusic]
  );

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

  const aspectFrameClass = isFullscreen
    ? 'flex items-center justify-center h-screen w-screen'
    : aspectRatio === '16:9'
    ? 'aspect-video w-full'
    : aspectRatio === '9:16'
    ? 'aspect-[9/16] max-h-[66vh] w-auto max-w-full mx-auto'
    : aspectRatio === '1:1'
    ? 'aspect-square max-h-[500px] w-full mx-auto'
    : 'w-full';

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
      className={`group relative overflow-hidden bg-[#190910] select-none ${aspectFrameClass} ${containerClassName}`}
    >
      <video
        ref={setVideoRefs}
        src={src}
        poster={poster}
        autoPlay={autoPlay}
        loop={loop || scrollControlled}
        muted={hasSyncedMusic ? true : isMuted}
        playsInline
        preload={scrollControlled ? (isActiveInScroll ? 'auto' : shouldPreload ? 'metadata' : 'none') : 'metadata'}
        onLoadedMetadata={(e) => {
          const v = e.currentTarget;
          if (Number.isFinite(v.duration) && v.duration > 0) {
            setDuration(v.duration);
          }
          setIsBuffering(false);
        }}
        onLoadedData={() => {
          setIsBuffering(false);
          setHasError(false);
        }}
        onCanPlay={() => {
          retryCountRef.current = 0;
          setIsBuffering(false);
          setHasError(false);
        }}
        onCanPlayThrough={() => {
          retryCountRef.current = 0;
          setIsBuffering(false);
        }}
        onSeeked={() => {
          setIsBuffering(false);
        }}
        onPlaying={() => {
          retryCountRef.current = 0;
          setIsPlaying(true);
          setIsBuffering(false);
          setHasError(false);
          if (hasSyncedMusic) {
            startSyncedMusic(videoRef.current?.currentTime || 0);
          }
        }}
        onPause={() => {
          setIsPlaying(false);
          setIsBuffering(false);
          setControlsVisible(true);
          stopSyncedMusic();
        }}
        onEnded={() => {
          if (!loop && !scrollControlled) {
            setIsPlaying(false);
            setIsBuffering(false);
            setControlsVisible(true);
            stopSyncedMusic();
          }
        }}
        onWaiting={() => {
          if (!videoRef.current?.paused) {
            setIsBuffering(true);
          }
        }}
        onStalled={() => {
          const v = videoRef.current;
          if (v && !v.paused && v.readyState < 3) {
            setIsBuffering(true);
          }
        }}
        onTimeUpdate={(e) => {
          if (isScrubbingRef.current) return;
          const v = e.currentTarget;
          const nowT = v.currentTime || 0;
          if (nowT !== lastTimeRef.current) {
            lastTimeRef.current = nowT;
            setIsBuffering(false);
          }
          setCurrentTime(nowT);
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
          const v = e.currentTarget;
          const mediaErr = v.error;
          if (mediaErr && mediaErr.code === 1) return;

          if (retryCountRef.current < 2) {
            retryCountRef.current += 1;
            const attempt = retryCountRef.current;
            setIsBuffering(true);
            if (retryTimerRef.current !== null) {
              window.clearTimeout(retryTimerRef.current);
            }
            retryTimerRef.current = window.setTimeout(() => {
              const cur = videoRef.current;
              if (!cur) return;
              const resumeAt = cur.currentTime || 0;
              try {
                cur.load();
                if (resumeAt > 0.2) cur.currentTime = resumeAt;
                if (isActiveInScroll !== false && !userPausedRef.current) {
                  cur.play().catch(() => {});
                }
              } catch {}
            }, attempt * 500);
            return;
          }

          setIsBuffering(false);
          setIsPlaying(false);
          stopSyncedMusic();
          setHasError(true);
          onFatalError?.();
        }}
        className={`w-full ${
          isFullscreen
            ? 'h-full max-h-screen object-contain'
            : aspectRatio
            ? 'h-full object-cover'
            : objectFit === 'cover'
            ? 'h-full object-cover'
            : 'min-h-[200px] max-h-96 object-contain'
        } bg-[#190910] ${videoClassName}`}
      />

      {/* Synced Tucky Music Pill (top-left) */}
      {hasSyncedMusic && syncedMusic && (
        <div className="pointer-events-none absolute left-2.5 top-2.5 z-20 inline-flex max-w-[68%] items-center gap-1.5 rounded-full border border-white/35 bg-[#4A1D2F]/85 px-2.5 py-1 text-[10.5px] font-black text-white shadow-sm backdrop-blur-xs">
          <Music2 size={11} className="shrink-0 text-[#FF9BC1]" />
          <span className="truncate">
            {syncedMusic.title}
            {syncedMusic.artist ? ` · ${syncedMusic.artist}` : ''}
          </span>
        </div>
      )}

      {/* Optional Top-Right Badge */}
      {topBadge && (
        <div className="pointer-events-none absolute right-2.5 top-2.5 z-20">{topBadge}</div>
      )}

      {/* Quick Sound Pill when controls are hidden or browser forced muted autoplay */}
      {((isPlaying && !controlsVisible) || policyMutedNotice) && (
        <button
          type="button"
          onClick={toggleMute}
          onPointerDown={(e) => e.stopPropagation()}
          className={`absolute right-2.5 bottom-2.5 z-25 flex items-center justify-center rounded-full border border-white/35 bg-[#2D101C]/85 text-white shadow-md backdrop-blur-xs cursor-pointer ${
            policyMutedNotice ? 'h-9 gap-1.5 px-3 text-[10.5px] font-black' : 'h-9 w-9'
          }`}
          aria-label={isMuted ? (isBR ? 'Ativar som' : 'Unmute') : (isBR ? 'Silenciar' : 'Mute')}
        >
          {isMuted ? <VolumeX size={15} strokeWidth={2.4} /> : <Volume2 size={15} strokeWidth={2.4} />}
          {policyMutedNotice && <span>{isBR ? 'Toque p/ som' : 'Tap for sound'}</span>}
        </button>
      )}

      {/* Smooth Buffering Pill */}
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
