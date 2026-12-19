import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Disc3, Edit3, ImagePlus, Link2, Loader2, Music2, Pause, Play, Trash2, Upload, Volume2, X } from 'lucide-react';
import { ProfileMusicState } from '../types';
import { api } from '../services/api';
import { compressImageFile } from '../utils/shareUtils';

interface PresetTrack {
  id: string;
  title: string;
  artist: string;
  bpm: number;
  notes: number[];
  bass: number[];
  accentColor: string;
  coverGradient: string;
}

export const PROFILE_MUSIC_PRESETS: PresetTrack[] = [
  {
    id: 'lofi-rosa',
    title: 'Lo-fi Rosa',
    artist: 'Tucky Tape 01',
    bpm: 78,
    notes: [523.25, 659.25, 783.99, 987.77, 880, 659.25, 587.33, 739.99],
    bass: [130.81, 164.81, 196.0, 146.83],
    accentColor: '#F26398',
    coverGradient: 'linear-gradient(135deg, #FFD1E6 0%, #F26398 55%, #831843 100%)',
  },
  {
    id: 'cafe-suave',
    title: 'Café da Manhã',
    artist: 'Tucky Tape 02',
    bpm: 72,
    notes: [440, 523.25, 659.25, 587.33, 493.88, 659.25, 523.25, 392.0],
    bass: [110, 146.83, 130.81, 196],
    accentColor: '#C87D55',
    coverGradient: 'linear-gradient(135deg, #FDE8D7 0%, #D99B72 52%, #5C3422 100%)',
  },
  {
    id: 'estrela-y2k',
    title: 'Estrela Y2K',
    artist: 'Tucky Tape 03',
    bpm: 92,
    notes: [587.33, 739.99, 880, 1174.66, 987.77, 880, 739.99, 659.25],
    bass: [146.83, 196, 220, 164.81],
    accentColor: '#9B72CF',
    coverGradient: 'linear-gradient(135deg, #E8DAFF 0%, #A98BFF 52%, #4C1D95 100%)',
  },
  {
    id: 'noite-calma',
    title: 'Noite Calma',
    artist: 'Tucky Tape 04',
    bpm: 64,
    notes: [392.0, 493.88, 587.33, 659.25, 587.33, 493.88, 440, 392.0],
    bass: [98, 123.47, 110, 130.81],
    accentColor: '#4BA3C7',
    coverGradient: 'linear-gradient(135deg, #D9F2FF 0%, #6CC4E8 52%, #1E3A5F 100%)',
  },
];

const CLIP_DURATION_SEC = 30;
const FADE_IN_MS = 4000;
const MAX_VOLUME = 0.65;

function formatSec(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}

interface ProfileMiniDiscPlayerProps {
  music: ProfileMusicState | null | undefined;
  isOwner: boolean;
  isBR: boolean;
  autoPlayOnMount?: boolean;
  onSaveMusic?: (next: ProfileMusicState | null) => Promise<void>;
  onShowToast?: (msg: string, type?: 'success' | 'error') => void;
}

export const ProfileMiniDiscPlayer: React.FC<ProfileMiniDiscPlayerProps> = ({
  music,
  isOwner,
  isBR,
  autoPlayOnMount = false,
  onSaveMusic,
  onShowToast,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(false);

  // Editor state
  const [sourceType, setSourceType] = useState<'preset' | 'url' | 'upload'>(music?.sourceType || 'preset');
  const [presetId, setPresetId] = useState<string>(music?.presetId || PROFILE_MUSIC_PRESETS[0].id);
  const [title, setTitle] = useState(music?.title || PROFILE_MUSIC_PRESETS[0].title);
  const [artist, setArtist] = useState(music?.artist || PROFILE_MUSIC_PRESETS[0].artist);
  const [audioUrl, setAudioUrl] = useState(music?.audioUrl || '');
  const [coverUrl, setCoverUrl] = useState(music?.coverUrl || '');
  const [startSec, setStartSec] = useState(music?.startSec || 0);
  const [durationSec, setDurationSec] = useState(music?.durationSec || 120);
  const [pendingAudioFile, setPendingAudioFile] = useState<File | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const synthIntervalRef = useRef<number | null>(null);
  const progressTimerRef = useRef<number | null>(null);
  const fadeRafRef = useRef<number | null>(null);
  const startedAtRef = useRef<number>(0);

  const audioInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const activePreset =
    PROFILE_MUSIC_PRESETS.find((p) => p.id === (music?.presetId || PROFILE_MUSIC_PRESETS[0].id)) ||
    PROFILE_MUSIC_PRESETS[0];

  const stopPlayback = useCallback(() => {
    if (progressTimerRef.current !== null) {
      window.clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
    }
    if (synthIntervalRef.current !== null) {
      window.clearInterval(synthIntervalRef.current);
      synthIntervalRef.current = null;
    }
    if (fadeRafRef.current !== null) {
      cancelAnimationFrame(fadeRafRef.current);
      fadeRafRef.current = null;
    }
    if (audioElRef.current) {
      try {
        audioElRef.current.pause();
      } catch {}
    }
    if (audioCtxRef.current) {
      try {
        audioCtxRef.current.close();
      } catch {}
      audioCtxRef.current = null;
      masterGainRef.current = null;
    }
    setIsPlaying(false);
    setElapsed(0);
  }, []);

  const startSynthPlayback = useCallback(
    (track: ProfileMusicState, withFade: boolean) => {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return false;
      try {
        const ctx = new AudioCtx();
        const master = ctx.createGain();
        master.gain.setValueAtTime(withFade ? 0.015 : 0.24, ctx.currentTime);
        master.connect(ctx.destination);
        audioCtxRef.current = ctx;
        masterGainRef.current = master;

        if (withFade) {
          master.gain.linearRampToValueAtTime(0.24, ctx.currentTime + FADE_IN_MS / 1000);
        }

        const preset =
          PROFILE_MUSIC_PRESETS.find((p) => p.id === track.presetId) || PROFILE_MUSIC_PRESETS[0];
        const beatMs = Math.round((60 / preset.bpm) * 500);
        let step = Math.floor((track.startSec || 0) * 2) % preset.notes.length;

        const playStep = () => {
          if (!audioCtxRef.current || !masterGainRef.current) return;
          const now = audioCtxRef.current.currentTime;
          // Soft Rhodes-like bell melody
          const osc = audioCtxRef.current.createOscillator();
          const gain = audioCtxRef.current.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(preset.notes[step % preset.notes.length], now);
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.32, now + 0.04);
          gain.gain.exponentialRampToValueAtTime(0.001, now + beatMs / 1000 + 0.45);
          osc.connect(gain);
          gain.connect(masterGainRef.current);
          osc.start(now);
          osc.stop(now + beatMs / 1000 + 0.5);

          // Warm bass every 2 beats
          if (step % 2 === 0) {
            const bassOsc = audioCtxRef.current.createOscillator();
            const bassGain = audioCtxRef.current.createGain();
            bassOsc.type = 'sine';
            bassOsc.frequency.setValueAtTime(
              preset.bass[Math.floor(step / 2) % preset.bass.length],
              now
            );
            bassGain.gain.setValueAtTime(0.001, now);
            bassGain.gain.linearRampToValueAtTime(0.28, now + 0.06);
            bassGain.gain.exponentialRampToValueAtTime(0.001, now + (beatMs * 2) / 1000 + 0.25);
            bassOsc.connect(bassGain);
            bassGain.connect(masterGainRef.current);
            bassOsc.start(now);
            bassOsc.stop(now + (beatMs * 2) / 1000 + 0.3);
          }

          step += 1;
        };

        playStep();
        synthIntervalRef.current = window.setInterval(playStep, beatMs);
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {
            setAutoplayBlocked(true);
          });
        }
        return true;
      } catch {
        return false;
      }
    },
    []
  );

  const startPlayback = useCallback(
    async (withFade: boolean) => {
      if (!music) return;
      stopPlayback();
      setAutoplayBlocked(false);

      const startAt = Math.max(0, Number(music.startSec || 0));
      let started = false;

      if ((music.sourceType === 'url' || music.sourceType === 'upload') && music.audioUrl) {
        const audio = new Audio();
        audio.crossOrigin = 'anonymous';
        audio.src = music.audioUrl;
        audio.volume = withFade ? 0.03 : MAX_VOLUME;
        audioElRef.current = audio;

        try {
          await new Promise<void>((resolve, reject) => {
            const onReady = () => {
              audio.removeEventListener('canplay', onReady);
              try {
                if (Number.isFinite(audio.duration) && audio.duration > 1) {
                  audio.currentTime = Math.min(startAt, Math.max(0, audio.duration - 1));
                }
              } catch {}
              resolve();
            };
            const onErr = () => reject(new Error('Audio failed'));
            audio.addEventListener('canplay', onReady, { once: true });
            audio.addEventListener('error', onErr, { once: true });
            audio.load();
          });
          await audio.play();
          started = true;

          if (withFade) {
            const fadeStart = performance.now();
            const stepFade = (now: number) => {
              const p = Math.min(1, (now - fadeStart) / FADE_IN_MS);
              if (audioElRef.current) {
                audioElRef.current.volume = 0.03 + (MAX_VOLUME - 0.03) * (p * p);
              }
              if (p < 1) {
                fadeRafRef.current = requestAnimationFrame(stepFade);
              }
            };
            fadeRafRef.current = requestAnimationFrame(stepFade);
          }
        } catch (err: any) {
          if (err?.name === 'NotAllowedError') {
            setAutoplayBlocked(true);
            return;
          }
          // Fall back gracefully if remote URL fails
          setAutoplayBlocked(false);
          onShowToast?.(
            isBR ? 'Não foi possível reproduzir este áudio.' : 'Could not play this audio.',
            'error'
          );
          return;
        }
      } else {
        started = startSynthPlayback(music, withFade);
      }

      if (!started) return;

      startedAtRef.current = performance.now();
      setIsPlaying(true);
      setElapsed(0);
      progressTimerRef.current = window.setInterval(() => {
        const sec = (performance.now() - startedAtRef.current) / 1000;
        if (sec >= CLIP_DURATION_SEC) {
          stopPlayback();
        } else {
          setElapsed(sec);
        }
      }, 200);
    },
    [music, stopPlayback, startSynthPlayback, isBR, onShowToast]
  );

  // Auto-play with slow fade-in when another user visits this profile
  useEffect(() => {
    if (!autoPlayOnMount || !music) return;
    const timer = window.setTimeout(() => {
      startPlayback(true);
    }, 350);
    return () => {
      window.clearTimeout(timer);
      stopPlayback();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPlayOnMount, music?.title, music?.audioUrl, music?.presetId, music?.startSec]);

  useEffect(() => {
    return () => stopPlayback();
  }, [stopPlayback]);

  const openEditor = () => {
    setSourceType(music?.sourceType || 'preset');
    setPresetId(music?.presetId || PROFILE_MUSIC_PRESETS[0].id);
    setTitle(music?.title || PROFILE_MUSIC_PRESETS[0].title);
    setArtist(music?.artist || PROFILE_MUSIC_PRESETS[0].artist);
    setAudioUrl(music?.audioUrl || '');
    setCoverUrl(music?.coverUrl || '');
    setStartSec(music?.startSec || 0);
    setDurationSec(music?.durationSec || 120);
    setPendingAudioFile(null);
    setIsEditorOpen(true);
  };

  const handleAudioFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      onShowToast?.(isBR ? 'O áudio deve ter no máximo 8 MB.' : 'Audio must be under 8 MB.', 'error');
      return;
    }
    setPendingAudioFile(file);
    setSourceType('upload');
    if (!title.trim() || PROFILE_MUSIC_PRESETS.some((p) => p.title === title)) {
      setTitle(file.name.replace(/\.[^.]+$/, '').slice(0, 60));
    }
    try {
      const objUrl = URL.createObjectURL(file);
      const a = new Audio();
      a.preload = 'metadata';
      a.src = objUrl;
      await new Promise<void>((resolve) => {
        a.onloadedmetadata = () => {
          if (Number.isFinite(a.duration) && a.duration > 0) {
            setDurationSec(Math.round(a.duration));
            setStartSec((prev) => Math.min(prev, Math.max(0, Math.floor(a.duration - 30))));
          }
          URL.revokeObjectURL(objUrl);
          resolve();
        };
        a.onerror = () => {
          URL.revokeObjectURL(objUrl);
          resolve();
        };
      });
    } catch {}
  };

  const handleCoverPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const { dataUrl } = await compressImageFile(file, 480, 0.84);
      setCoverUrl(dataUrl);
    } catch {
      onShowToast?.(isBR ? 'Erro ao carregar capa.' : 'Failed to load cover.', 'error');
    }
  };

  const handleSave = async () => {
    if (!onSaveMusic || isSaving) return;
    setIsSaving(true);
    try {
      let finalAudioUrl: string | null = null;
      let finalAccent = '#F26398';

      if (sourceType === 'preset') {
        const chosen =
          PROFILE_MUSIC_PRESETS.find((p) => p.id === presetId) || PROFILE_MUSIC_PRESETS[0];
        finalAccent = chosen.accentColor;
        await onSaveMusic({
          sourceType: 'preset',
          presetId: chosen.id,
          title: title.trim() || chosen.title,
          artist: artist.trim() || chosen.artist,
          audioUrl: null,
          coverUrl: coverUrl.trim() || null,
          startSec: Math.max(0, startSec),
          durationSec: 120,
          accentColor: finalAccent,
        });
      } else if (sourceType === 'upload') {
        finalAudioUrl = audioUrl || null;
        if (pendingAudioFile) {
          const uploaded = await api.uploadFeedAudio(pendingAudioFile, durationSec);
          finalAudioUrl = uploaded.url;
        }
        if (!finalAudioUrl) {
          onShowToast?.(isBR ? 'Escolha um arquivo MP3, M4A, WAV ou OGG.' : 'Choose an audio file.', 'error');
          setIsSaving(false);
          return;
        }
        await onSaveMusic({
          sourceType: 'upload',
          presetId: null,
          title: title.trim() || 'Minha música',
          artist: artist.trim() || (isBR ? 'Perfil' : 'Profile'),
          audioUrl: finalAudioUrl,
          coverUrl: coverUrl.trim() || null,
          startSec: Math.max(0, startSec),
          durationSec,
          accentColor: '#F26398',
        });
      } else {
        finalAudioUrl = audioUrl.trim();
        if (!/^https?:\/\//i.test(finalAudioUrl)) {
          onShowToast?.(isBR ? 'Informe um link http/https válido.' : 'Enter a valid http/https URL.', 'error');
          setIsSaving(false);
          return;
        }
        await onSaveMusic({
          sourceType: 'url',
          presetId: null,
          title: title.trim() || 'Faixa externa',
          artist: artist.trim() || 'Link',
          audioUrl: finalAudioUrl,
          coverUrl: coverUrl.trim() || null,
          startSec: Math.max(0, startSec),
          durationSec,
          accentColor: '#F26398',
        });
      }

      setIsEditorOpen(false);
      onShowToast?.(isBR ? 'MiniDisc salvo no seu perfil!' : 'MiniDisc saved to your profile!');
    } catch (err: any) {
      onShowToast?.(err?.message || (isBR ? 'Erro ao salvar música.' : 'Failed to save track.'), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  if (!music && !isOwner) return null;

  const displayTitle = music?.title || (isBR ? 'Adicionar som do perfil' : 'Add profile track');
  const displayArtist = music?.artist || (isBR ? 'MiniDisc retrô · 30s' : 'Retro MiniDisc · 30s');
  const accent = music?.accentColor || activePreset.accentColor || '#F26398';
  const coverStyleBg = music?.coverUrl
    ? undefined
    : activePreset?.coverGradient || 'linear-gradient(135deg, #FFD6E8, #F26398)';
  const clipProgress = Math.min(100, (elapsed / CLIP_DURATION_SEC) * 100);
  const clipStart = Math.max(0, music?.startSec || 0);

  return (
    <div className="mt-3">
      {/* Compact Transparent Y2K MiniDisc / DVD Jewel Case Widget */}
      <div className="relative flex items-center gap-3 rounded-2xl border-2 border-[#4A1D2F]/20 bg-gradient-to-r from-[#FFF7FB] via-white to-[#FFF0F6] p-2.5 shadow-[0_6px_16px_rgba(74,29,47,0.08)]">
        {/* Jewel Case Outer Transparent Shell */}
        <button
          type="button"
          onClick={() => {
            if (!music) {
              if (isOwner) openEditor();
              return;
            }
            if (isPlaying) stopPlayback();
            else startPlayback(true);
          }}
          className="tucky-minidisc-shell relative h-[76px] w-[76px] shrink-0 overflow-hidden rounded-[12px] cursor-pointer active:scale-95 transition-transform"
          aria-label={isPlaying ? (isBR ? 'Pausar música' : 'Pause track') : (isBR ? 'Tocar prévia de 30s' : 'Play 30s preview')}
        >
          {/* Underlying album cover visible THROUGH the transparent acrylic case */}
          <div
            className="absolute inset-[5px] rounded-[7px] overflow-hidden"
            style={{ background: coverStyleBg }}
          >
            {music?.coverUrl ? (
              <img
                src={music.coverUrl}
                alt={displayTitle}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="h-full w-full flex items-center justify-center">
                <Disc3 size={28} className="text-white/80" />
              </div>
            )}
          </div>

          {/* Rotating transparent disc layer with rainbow foil iridescence */}
          <div
            className={`absolute inset-[9px] rounded-full border border-white/55 pointer-events-none ${
              isPlaying ? 'tucky-minidisc-spin' : ''
            }`}
            style={{
              background:
                'conic-gradient(from 35deg, rgba(255,255,255,0.22), rgba(255,155,212,0.34), rgba(145,255,220,0.28), rgba(160,208,255,0.32), rgba(255,236,158,0.30), rgba(255,255,255,0.22))',
              boxShadow: 'inset 0 0 8px rgba(255,255,255,0.65)',
            }}
          >
            {/* Central metallic disc hub */}
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[22px] w-[22px] rounded-full border border-white/85 bg-gradient-to-br from-white/75 via-neutral-200/70 to-neutral-400/60 shadow-inner flex items-center justify-center">
              <div className="h-[8px] w-[8px] rounded-full border border-[#4A1D2F]/40 bg-[#4A1D2F]/25" />
            </div>
          </div>

          {/* Right-side brushed metallic MiniDisc shutter slider */}
          <div className="tucky-minidisc-shutter pointer-events-none absolute right-[2px] top-[24px] h-[28px] w-[24px] rounded-l-[4px] border border-white/70 border-r-0 shadow-sm flex items-center justify-center">
            <span className="h-3.5 w-[1.5px] rounded-full bg-[#4A1D2F]/20 mr-1" />
            <span className="h-3.5 w-[1.5px] rounded-full bg-[#4A1D2F]/15" />
          </div>

          {/* Top-left molded jewel case hinge markings & grip notches */}
          <div className="pointer-events-none absolute left-[3px] top-[5px] flex flex-col gap-[3px]">
            <span className="h-[1.5px] w-[6px] rounded-full bg-white/75" />
            <span className="h-[1.5px] w-[4px] rounded-full bg-white/55" />
          </div>
          <span className="pointer-events-none absolute left-[7px] top-[6px] text-[6.5px] font-black tracking-tight text-white/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
            MD·30s
          </span>

          {/* Diagonal glass specular reflection */}
          <div className="tucky-minidisc-glare pointer-events-none absolute inset-0" />
        </button>

        {/* Track info + 30s timeline + Mini Controls */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <Music2 size={12} style={{ color: accent }} className="shrink-0" strokeWidth={2.5} />
                <span className="truncate text-xs font-black text-[#4A1D2F]">
                  {displayTitle}
                </span>
              </div>
              <p className="truncate text-[10.5px] font-bold text-[#7C475C] mt-0.5">
                {displayArtist}
                {music && (
                  <span className="text-[#7C475C]/70">
                    {' '}
                    · {formatSec(clipStart)}–{formatSec(clipStart + CLIP_DURATION_SEC)}
                  </span>
                )}
              </p>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {music && (
                <button
                  type="button"
                  onClick={() => (isPlaying ? stopPlayback() : startPlayback(true))}
                  className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#4A1D2F] bg-[#F26398] text-white shadow-[1.5px_1.5px_0px_#4A1D2F] active:translate-y-[1px] cursor-pointer"
                  aria-label={isPlaying ? (isBR ? 'Pausar' : 'Pause') : (isBR ? 'Tocar' : 'Play')}
                  title={
                    autoplayBlocked
                      ? isBR ? 'Toque para ouvir' : 'Tap to listen'
                      : isPlaying
                      ? isBR ? 'Pausar música' : 'Pause music'
                      : isBR ? 'Ouvir 30s' : 'Play 30s'
                  }
                >
                  {isPlaying ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" className="ml-0.5" />}
                </button>
              )}

              {isOwner && (
                <button
                  type="button"
                  onClick={openEditor}
                  className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#4A1D2F]/40 bg-white text-[#4A1D2F] hover:bg-[#FFE3EF] cursor-pointer"
                  aria-label={isBR ? 'Configurar MiniDisc' : 'Edit MiniDisc'}
                  title={isBR ? 'Escolher música de 30s' : 'Pick 30s track'}
                >
                  <Edit3 size={13} strokeWidth={2.4} />
                </button>
              )}
            </div>
          </div>

          {/* Slim 30s Progress Bar */}
          {music ? (
            <div className="mt-2 flex items-center gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#4A1D2F]/12">
                <div
                  className="h-full rounded-full transition-[width] duration-200"
                  style={{ width: `${clipProgress}%`, backgroundColor: accent }}
                />
              </div>
              <span className="text-[9.5px] font-black text-[#7C475C] tabular-nums shrink-0">
                {isPlaying ? `${formatSec(elapsed)} / 0:30` : '0:30'}
              </span>
            </div>
          ) : (
            isOwner && (
              <button
                type="button"
                onClick={openEditor}
                className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-[#4A1D2F]/30 bg-[#FFE3EF] px-2.5 py-0.5 text-[10px] font-black text-[#4A1D2F] cursor-pointer"
              >
                <Volume2 size={11} />
                <span>{isBR ? 'Escolher trecho de 30s' : 'Pick 30s clip'}</span>
              </button>
            )
          )}

          {autoplayBlocked && music && (
            <p className="mt-1 text-[9.5px] font-bold text-[#E04382]">
              {isBR ? 'Toque em play para ouvir o som do perfil.' : 'Tap play to listen.'}
            </p>
          )}
        </div>
      </div>

      {/* Editor Sheet for Owner */}
      {isEditorOpen && isOwner && (
        <div
          className="fixed inset-0 z-[130] flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setIsEditorOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-3xl border-3 border-[#4A1D2F] bg-[#FFF8FB] shadow-[6px_6px_0px_#4A1D2F] overflow-hidden"
          >
            <div className="flex items-center justify-between border-b-2 border-[#4A1D2F]/15 bg-[#FFE3EF] px-4 py-3.5">
              <div className="flex items-center gap-2">
                <Disc3 size={18} className="text-[#4A1D2F]" />
                <h3 className="text-sm font-black text-[#4A1D2F]">
                  {isBR ? 'MiniDisc do Perfil (30s)' : 'Profile MiniDisc (30s)'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsEditorOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#4A1D2F] bg-white text-[#4A1D2F] cursor-pointer"
                aria-label={isBR ? 'Fechar' : 'Close'}
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
              {/* Source Tabs */}
              <div className="grid grid-cols-3 gap-1.5 rounded-2xl border-2 border-[#4A1D2F]/15 bg-white p-1">
                {(
                  [
                    { id: 'preset', label: isBR ? 'Tucky' : 'Built-in', icon: <Music2 size={13} /> },
                    { id: 'upload', label: 'MP3', icon: <Upload size={13} /> },
                    { id: 'url', label: 'Link', icon: <Link2 size={13} /> },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSourceType(tab.id)}
                    className={`flex min-h-[38px] items-center justify-center gap-1 rounded-xl text-[11px] font-black transition-all cursor-pointer ${
                      sourceType === tab.id
                        ? 'bg-[#F26398] text-white shadow-xs'
                        : 'text-[#7C475C] hover:text-[#4A1D2F]'
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                  </button>
                ))}
              </div>

              {sourceType === 'preset' && (
                <div className="grid grid-cols-2 gap-2">
                  {PROFILE_MUSIC_PRESETS.map((p) => {
                    const selected = presetId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setPresetId(p.id);
                          setTitle(p.title);
                          setArtist(p.artist);
                        }}
                        className={`flex items-center gap-2 rounded-2xl border-2 p-2.5 text-left transition-all cursor-pointer ${
                          selected
                            ? 'border-[#4A1D2F] bg-[#FFE3EF] shadow-[2px_2px_0px_#4A1D2F]'
                            : 'border-[#4A1D2F]/15 bg-white'
                        }`}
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
                    );
                  })}
                </div>
              )}

              {sourceType === 'upload' && (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => audioInputRef.current?.click()}
                    className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#4A1D2F]/40 bg-white px-3 py-3 text-xs font-black text-[#4A1D2F] hover:bg-[#FFE3EF]/40 cursor-pointer"
                  >
                    <Upload size={15} />
                    <span className="truncate">
                      {pendingAudioFile
                        ? pendingAudioFile.name
                        : audioUrl
                        ? isBR ? 'Trocar arquivo MP3/M4A/WAV' : 'Replace audio file'
                        : isBR ? 'Selecionar áudio (MP3/M4A/WAV · máx 8MB)' : 'Select audio file (max 8MB)'}
                    </span>
                  </button>
                  <input
                    ref={audioInputRef}
                    type="file"
                    accept="audio/*,.mp3,.m4a,.wav,.ogg"
                    onChange={handleAudioFilePick}
                    className="hidden"
                  />
                </div>
              )}

              {sourceType === 'url' && (
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-[#7C475C] mb-1">
                    {isBR ? 'Link direto do áudio (MP3/M4A/preview)' : 'Direct audio URL'}
                  </label>
                  <input
                    type="url"
                    value={audioUrl}
                    onChange={(e) => setAudioUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-xl border-2 border-[#4A1D2F]/30 bg-white px-3 py-2 text-xs font-bold text-[#4A1D2F] focus:border-[#F26398] focus:outline-none"
                  />
                </div>
              )}

              {/* Title & Artist */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-[#7C475C] mb-1">
                    {isBR ? 'Música' : 'Title'}
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full rounded-xl border-2 border-[#4A1D2F]/30 bg-white px-3 py-2 text-xs font-bold text-[#4A1D2F] focus:border-[#F26398] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-[#7C475C] mb-1">
                    {isBR ? 'Artista' : 'Artist'}
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    value={artist}
                    onChange={(e) => setArtist(e.target.value)}
                    className="w-full rounded-xl border-2 border-[#4A1D2F]/30 bg-white px-3 py-2 text-xs font-bold text-[#4A1D2F] focus:border-[#F26398] focus:outline-none"
                  />
                </div>
              </div>

              {/* Cover Art (URL or Upload) — appears behind the transparent MiniDisc shell */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-black uppercase tracking-wider text-[#7C475C]">
                  {isBR ? 'Capa transparente do MiniDisc' : 'MiniDisc cover art'}
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => coverInputRef.current?.click()}
                    className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border-2 border-[#4A1D2F] bg-[#FFE3EF] px-3 text-[11px] font-black text-[#4A1D2F] cursor-pointer"
                  >
                    <ImagePlus size={14} />
                    <span>{isBR ? 'Galeria' : 'Upload'}</span>
                  </button>
                  <input
                    type="url"
                    value={coverUrl.startsWith('data:') ? '' : coverUrl}
                    onChange={(e) => setCoverUrl(e.target.value)}
                    placeholder={isBR ? 'Ou cole o link da capa (Spotify/img)' : 'Or paste cover URL'}
                    className="flex-1 rounded-xl border-2 border-[#4A1D2F]/30 bg-white px-3 py-2 text-xs font-bold text-[#4A1D2F] focus:border-[#F26398] focus:outline-none"
                  />
                  <input
                    ref={coverInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleCoverPick}
                    className="hidden"
                  />
                </div>
              </div>

              {/* 30s Window Start Selector */}
              <div className="rounded-2xl border-2 border-[#4A1D2F]/15 bg-white p-3 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-black text-[#4A1D2F]">
                  <span>{isBR ? 'Escolher os 30 segundos' : 'Choose 30s window'}</span>
                  <span className="tabular-nums text-[#E04382]">
                    {formatSec(startSec)} → {formatSec(startSec + CLIP_DURATION_SEC)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.max(30, durationSec - CLIP_DURATION_SEC)}
                  step={1}
                  value={startSec}
                  onChange={(e) => setStartSec(Number(e.target.value))}
                  className="w-full accent-[#F26398]"
                />
                <p className="text-[10px] font-semibold text-[#7C475C]">
                  {isBR
                    ? 'Visitantes ouvem esse trecho automaticamente com fade-in suave ao abrir seu perfil.'
                    : 'Visitors hear this 30s clip fade in smoothly when visiting your profile.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 border-t-2 border-[#4A1D2F]/15 bg-white px-4 py-3">
              {music && onSaveMusic && (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={async () => {
                    setIsSaving(true);
                    try {
                      stopPlayback();
                      await onSaveMusic(null);
                      setIsEditorOpen(false);
                      onShowToast?.(isBR ? 'MiniDisc removido.' : 'MiniDisc removed.');
                    } finally {
                      setIsSaving(false);
                    }
                  }}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-rose-500/50 bg-rose-50 text-rose-600 cursor-pointer"
                  aria-label={isBR ? 'Remover música' : 'Remove track'}
                >
                  <Trash2 size={16} />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsEditorOpen(false)}
                className="flex-1 min-h-[44px] rounded-2xl border-2 border-[#4A1D2F] bg-white text-xs font-black text-[#4A1D2F] cursor-pointer"
              >
                {isBR ? 'Cancelar' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={handleSave}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-2xl border-2 border-[#4A1D2F] bg-[#F26398] text-xs font-black text-white shadow-[2px_2px_0px_#4A1D2F] cursor-pointer disabled:opacity-60"
              >
                {isSaving && <Loader2 size={14} className="animate-spin" />}
                <span>{isBR ? 'Salvar MiniDisc' : 'Save MiniDisc'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
