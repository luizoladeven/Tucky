import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Disc3,
  Edit3,
  ImagePlus,
  Link2,
  Loader2,
  Music2,
  Pause,
  Play,
  Search,
  Send,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { ProfileMusicState, TuckyMusicTrack } from '../types';
import { api } from '../services/api';
import { compressImageFile } from '../utils/shareUtils';
import {
  claimExclusiveAudio,
  isExclusiveAudioTokenActive,
  releaseExclusiveAudio,
} from '../utils/audioCoordinator';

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
  compactMargin?: boolean;
  stopClickPropagation?: boolean;
  onSaveMusic?: (next: ProfileMusicState | null) => Promise<void>;
  onShowToast?: (msg: string, type?: 'success' | 'error') => void;
}

export const ProfileMiniDiscPlayer: React.FC<ProfileMiniDiscPlayerProps> = ({
  music,
  isOwner,
  isBR,
  autoPlayOnMount = false,
  compactMargin = false,
  stopClickPropagation = false,
  onSaveMusic,
  onShowToast,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(false);

  // Source editor state: tucky_music | preset | upload | url
  const [sourceType, setSourceType] = useState<'tucky_music' | 'preset' | 'url' | 'upload'>(
    music?.sourceType || 'tucky_music'
  );
  const [trackId, setTrackId] = useState<string | null>(music?.trackId || null);
  const [presetId, setPresetId] = useState<string>(music?.presetId || PROFILE_MUSIC_PRESETS[0].id);
  const [title, setTitle] = useState(music?.title || PROFILE_MUSIC_PRESETS[0].title);
  const [artist, setArtist] = useState(music?.artist || PROFILE_MUSIC_PRESETS[0].artist);
  const [audioUrl, setAudioUrl] = useState(music?.audioUrl || '');
  const [coverUrl, setCoverUrl] = useState(music?.coverUrl || '');
  const [accentColor, setAccentColor] = useState(music?.accentColor || '#F26398');
  const [startSec, setStartSec] = useState(music?.startSec || 0);
  const [durationSec, setDurationSec] = useState(music?.durationSec || 120);
  const [pendingAudioFile, setPendingAudioFile] = useState<File | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Tucky Music DB catalog & inline submission state
  const [tuckyTracks, setTuckyTracks] = useState<TuckyMusicTrack[]>([]);
  const [loadingTuckyTracks, setLoadingTuckyTracks] = useState(false);
  const [tuckySearch, setTuckySearch] = useState('');
  const [previewTrackId, setPreviewTrackId] = useState<string | null>(null);
  const [isSubmittingToTucky, setIsSubmittingToTucky] = useState(false);
  const [submittedToTucky, setSubmittedToTucky] = useState(false);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const synthIntervalRef = useRef<number | null>(null);
  const progressTimerRef = useRef<number | null>(null);
  const fadeRafRef = useRef<number | null>(null);
  const startedAtRef = useRef<number>(0);
  const playTokenRef = useRef<number>(0);

  const audioInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const activePreset =
    PROFILE_MUSIC_PRESETS.find((p) => p.id === (music?.presetId || PROFILE_MUSIC_PRESETS[0].id)) ||
    PROFILE_MUSIC_PRESETS[0];

  const stopPlayback = useCallback(() => {
    const prevToken = playTokenRef.current;
    playTokenRef.current = 0;
    if (prevToken) {
      releaseExclusiveAudio(prevToken);
    }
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
        audioElRef.current.removeAttribute('src');
        audioElRef.current.load();
      } catch {}
      audioElRef.current = null;
    }
    if (previewAudioRef.current) {
      try {
        previewAudioRef.current.pause();
        previewAudioRef.current.removeAttribute('src');
      } catch {}
      previewAudioRef.current = null;
    }
    setPreviewTrackId(null);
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

  const startHtmlAudioPlayback = useCallback(
    async (
      srcUrl: string,
      startAt: number,
      withFade: boolean,
      silentFail: boolean,
      token: number
    ) => {
      const audio = new Audio();
      audio.crossOrigin = 'anonymous';
      audio.src = srcUrl;
      audio.volume = withFade ? 0.03 : MAX_VOLUME;
      audioElRef.current = audio;

      const cleanupAudio = () => {
        try {
          audio.pause();
          audio.removeAttribute('src');
          audio.load();
        } catch {}
        if (audioElRef.current === audio) {
          audioElRef.current = null;
        }
      };

      try {
        await new Promise<void>((resolve, reject) => {
          const onReady = () => {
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

        if (!isExclusiveAudioTokenActive(token) || playTokenRef.current !== token) {
          cleanupAudio();
          return false;
        }

        await audio.play();

        if (!isExclusiveAudioTokenActive(token) || playTokenRef.current !== token) {
          cleanupAudio();
          return false;
        }

        if (withFade) {
          const fadeStart = performance.now();
          const stepFade = (now: number) => {
            if (!isExclusiveAudioTokenActive(token) || playTokenRef.current !== token) return;
            const p = Math.min(1, (now - fadeStart) / FADE_IN_MS);
            if (audioElRef.current === audio) {
              audioElRef.current.volume = 0.03 + (MAX_VOLUME - 0.03) * (p * p);
            }
            if (p < 1) {
              fadeRafRef.current = requestAnimationFrame(stepFade);
            }
          };
          fadeRafRef.current = requestAnimationFrame(stepFade);
        }
        return true;
      } catch (err: any) {
        cleanupAudio();
        if (err?.name === 'NotAllowedError') {
          setAutoplayBlocked(true);
          return false;
        }
        if (!silentFail && isExclusiveAudioTokenActive(token)) {
          onShowToast?.(
            isBR ? 'Não foi possível reproduzir este áudio.' : 'Could not play this audio.',
            'error'
          );
        }
        return false;
      }
    },
    [isBR, onShowToast]
  );

  const startPlayback = useCallback(
    async (withFade: boolean, isAutoVisitorMount = false) => {
      if (!music) return;
      stopPlayback();
      const token = claimExclusiveAudio(stopPlayback);
      playTokenRef.current = token;
      setAutoplayBlocked(false);

      const startAt = Math.max(0, Number(music.startSec || 0));
      let started = false;

      if (music.audioUrl) {
        started = await startHtmlAudioPlayback(
          music.audioUrl,
          startAt,
          withFade,
          isAutoVisitorMount,
          token
        );
      } else {
        started = startSynthPlayback(music, withFade);
      }

      if (!started || !isExclusiveAudioTokenActive(token) || playTokenRef.current !== token) {
        if (!started) releaseExclusiveAudio(token);
        return;
      }

      startedAtRef.current = performance.now();
      setIsPlaying(true);
      setElapsed(0);
      progressTimerRef.current = window.setInterval(() => {
        if (!isExclusiveAudioTokenActive(token) || playTokenRef.current !== token) {
          stopPlayback();
          return;
        }
        const sec = (performance.now() - startedAtRef.current) / 1000;
        if (sec >= CLIP_DURATION_SEC) {
          stopPlayback();
        } else {
          setElapsed(sec);
        }
      }, 200);
    },
    [music, stopPlayback, startHtmlAudioPlayback, startSynthPlayback]
  );

  // Auto-play preview with slow fade-in when another user visits this profile
  useEffect(() => {
    if (!autoPlayOnMount || !music) return;
    const timer = window.setTimeout(() => {
      startPlayback(true, true);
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

  const stopEditorPreview = useCallback(() => {
    if (previewAudioRef.current) {
      try {
        previewAudioRef.current.pause();
      } catch {}
      previewAudioRef.current = null;
    }
    setPreviewTrackId(null);
  }, []);

  useEffect(() => {
    if (!isEditorOpen) {
      stopEditorPreview();
      return;
    }
    let cancelled = false;
    setLoadingTuckyTracks(true);
    api
      .getTuckyMusicTracks()
      .then((list) => {
        if (!cancelled) {
          setTuckyTracks(list);
        }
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
  }, [isEditorOpen, stopEditorPreview]);

  const toggleEditorPreview = (track: TuckyMusicTrack) => {
    if (previewTrackId === track.id) {
      stopEditorPreview();
      return;
    }
    stopEditorPreview();
    stopPlayback();
    const token = claimExclusiveAudio(stopEditorPreview);
    const audio = new Audio(track.audioUrl);
    audio.crossOrigin = 'anonymous';
    audio.volume = MAX_VOLUME;
    audio.onended = () => {
      releaseExclusiveAudio(token);
      setPreviewTrackId(null);
    };
    audio.onerror = () => {
      releaseExclusiveAudio(token);
      setPreviewTrackId(null);
    };
    previewAudioRef.current = audio;
    setPreviewTrackId(track.id);
    audio.play().catch(() => {
      if (isExclusiveAudioTokenActive(token)) {
        releaseExclusiveAudio(token);
      }
      setPreviewTrackId(null);
    });
  };

  const openEditor = () => {
    setSourceType(music?.sourceType || 'tucky_music');
    setTrackId(music?.trackId || null);
    setPresetId(music?.presetId || PROFILE_MUSIC_PRESETS[0].id);
    setTitle(music?.title || PROFILE_MUSIC_PRESETS[0].title);
    setArtist(music?.artist || PROFILE_MUSIC_PRESETS[0].artist);
    setAudioUrl(music?.audioUrl || '');
    setCoverUrl(music?.coverUrl || '');
    setAccentColor(music?.accentColor || '#F26398');
    setStartSec(music?.startSec || 0);
    setDurationSec(music?.durationSec || 120);
    setPendingAudioFile(null);
    setTuckySearch('');
    setSubmittedToTucky(false);
    setIsEditorOpen(true);
  };

  const handleAudioFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      onShowToast?.(isBR ? 'O áudio deve ter no máximo 15 MB.' : 'Audio must be under 15 MB.', 'error');
      return;
    }
    setPendingAudioFile(file);
    setSourceType('upload');
    setTrackId(null);
    setSubmittedToTucky(false);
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
      setSubmittedToTucky(false);
    } catch {
      onShowToast?.(isBR ? 'Erro ao carregar capa.' : 'Failed to load cover.', 'error');
    }
  };

  const handleSubmitToTuckyMusic = async () => {
    if (isSubmittingToTucky || submittedToTucky) return;
    const cleanTitle = title.trim();
    const cleanArtist = artist.trim();
    if (!cleanTitle || !cleanArtist) {
      onShowToast?.(
        isBR ? 'Preencha o nome da música e do artista.' : 'Enter track title and artist.',
        'error'
      );
      return;
    }

    setIsSubmittingToTucky(true);
    try {
      let finalUrl = audioUrl.trim();
      if (sourceType === 'upload' && pendingAudioFile) {
        const uploaded = await api.uploadFeedAudio(pendingAudioFile, durationSec);
        finalUrl = uploaded.url;
        setAudioUrl(uploaded.url);
        setPendingAudioFile(null);
      }

      if (!finalUrl) {
        onShowToast?.(
          isBR ? 'Selecione um arquivo ou link de áudio válido primeiro.' : 'Choose a valid audio file or URL first.',
          'error'
        );
        return;
      }

      if (sourceType === 'url' && !/^https?:\/\//i.test(finalUrl)) {
        onShowToast?.(isBR ? 'Informe um link http/https válido.' : 'Enter a valid http/https URL.', 'error');
        return;
      }

      await api.submitTuckyMusicTrack({
        title: cleanTitle,
        artist: cleanArtist,
        audioUrl: finalUrl,
        coverUrl: coverUrl.trim() || null,
        durationSec,
        defaultStartSec: Math.max(0, startSec),
        accentColor: accentColor || '#F26398',
      });

      setSubmittedToTucky(true);
      onShowToast?.(
        isBR
          ? 'Enviada! O administrador vai analisar para publicar no Tucky Music.'
          : 'Sent! The admin will review to publish on Tucky Music.'
      );
    } catch (err: any) {
      onShowToast?.(
        err?.message || (isBR ? 'Não foi possível enviar para o Tucky Music.' : 'Failed to submit track.'),
        'error'
      );
    } finally {
      setIsSubmittingToTucky(false);
    }
  };

  const handleSave = async () => {
    if (!onSaveMusic || isSaving) return;
    setIsSaving(true);
    try {
      let finalAudioUrl: string | null = null;

      if (sourceType === 'tucky_music') {
        const chosenTrack =
          tuckyTracks.find((t) => t.id === trackId) ||
          (audioUrl ? { id: trackId || '', title, artist, audioUrl, coverUrl, durationSec, accentColor } : null);
        if (!chosenTrack || !chosenTrack.audioUrl) {
          onShowToast?.(
            isBR ? 'Escolha uma música do catálogo Tucky Music.' : 'Select a track from Tucky Music.',
            'error'
          );
          setIsSaving(false);
          return;
        }
        await onSaveMusic({
          sourceType: 'tucky_music',
          trackId: chosenTrack.id || null,
          presetId: null,
          title: title.trim() || chosenTrack.title,
          artist: artist.trim() || chosenTrack.artist,
          audioUrl: chosenTrack.audioUrl,
          coverUrl: coverUrl.trim() || chosenTrack.coverUrl || null,
          startSec: Math.max(0, startSec),
          durationSec: durationSec || chosenTrack.durationSec || 120,
          accentColor: accentColor || chosenTrack.accentColor || '#F26398',
        });
      } else if (sourceType === 'preset') {
        const chosen =
          PROFILE_MUSIC_PRESETS.find((p) => p.id === presetId) || PROFILE_MUSIC_PRESETS[0];
        await onSaveMusic({
          sourceType: 'preset',
          trackId: null,
          presetId: chosen.id,
          title: title.trim() || chosen.title,
          artist: artist.trim() || chosen.artist,
          audioUrl: null,
          coverUrl: coverUrl.trim() || null,
          startSec: Math.max(0, startSec),
          durationSec: 120,
          accentColor: chosen.accentColor,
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
          trackId: null,
          presetId: null,
          title: title.trim() || 'Minha música',
          artist: artist.trim() || (isBR ? 'Perfil' : 'Profile'),
          audioUrl: finalAudioUrl,
          coverUrl: coverUrl.trim() || null,
          startSec: Math.max(0, startSec),
          durationSec,
          accentColor: accentColor || '#F26398',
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
          trackId: null,
          presetId: null,
          title: title.trim() || 'Faixa externa',
          artist: artist.trim() || 'Link',
          audioUrl: finalAudioUrl,
          coverUrl: coverUrl.trim() || null,
          startSec: Math.max(0, startSec),
          durationSec,
          accentColor: accentColor || '#F26398',
        });
      }

      stopEditorPreview();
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

  const normalizedSearch = tuckySearch.trim().toLowerCase();
  const filteredTuckyTracks = normalizedSearch
    ? tuckyTracks.filter(
        (t) =>
          t.title.toLowerCase().includes(normalizedSearch) ||
          t.artist.toLowerCase().includes(normalizedSearch)
      )
    : tuckyTracks;

  const isTuckyTab = sourceType === 'tucky_music' || sourceType === 'preset';
  const canOfferTuckySubmission =
    (sourceType === 'upload' || sourceType === 'url') &&
    Boolean(pendingAudioFile || audioUrl.trim());

  return (
    <div
      className={compactMargin ? '' : 'mt-2.5'}
      onClick={stopClickPropagation ? (e) => e.stopPropagation() : undefined}
    >
      {/* Sleek Instagram-Style Compact Transparent Y2K MiniDisc Player */}
      <div className="relative rounded-xl border-1.5 border-[#4A1D2F]/20 bg-gradient-to-r from-[#FFF7FB] via-white to-[#FFF0F6] px-2.5 py-1.5 shadow-[0_3px_10px_rgba(74,29,47,0.06)]">
        <div className="flex items-center gap-2.5">
          {/* Compact Jewel Case Outer Transparent Shell (~54px so cover + translucent MD stay crisp) */}
          <button
            type="button"
            onClick={(e) => {
              if (stopClickPropagation) e.stopPropagation();
              if (!music) {
                if (isOwner) openEditor();
                return;
              }
              if (isPlaying) stopPlayback();
              else startPlayback(true, false);
            }}
            className="tucky-minidisc-shell relative h-[54px] w-[54px] shrink-0 overflow-hidden rounded-[10px] cursor-pointer active:scale-95 transition-transform"
            aria-label={isPlaying ? (isBR ? 'Pausar música' : 'Pause track') : (isBR ? 'Tocar prévia de 30s' : 'Play 30s preview')}
          >
            {/* Underlying album cover clearly visible THROUGH the transparent acrylic case */}
            <div
              className="absolute inset-[3.5px] rounded-[6.5px] overflow-hidden"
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
                  <Disc3 size={22} className="text-white/85" />
                </div>
              )}
            </div>

            {/* Rotating transparent disc layer with rainbow foil iridescence */}
            <div
              className={`absolute inset-[6.5px] rounded-full border border-white/60 pointer-events-none ${
                isPlaying ? 'tucky-minidisc-spin' : ''
              }`}
              style={{
                background:
                  'conic-gradient(from 35deg, rgba(255,255,255,0.18), rgba(255,155,212,0.32), rgba(145,255,220,0.26), rgba(160,208,255,0.30), rgba(255,236,158,0.28), rgba(255,255,255,0.18))',
                boxShadow: 'inset 0 0 6px rgba(255,255,255,0.65)',
              }}
            >
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[15px] w-[15px] rounded-full border border-white/85 bg-gradient-to-br from-white/75 via-neutral-200/70 to-neutral-400/60 shadow-inner flex items-center justify-center">
                <div className="h-[5.5px] w-[5.5px] rounded-full border border-[#4A1D2F]/40 bg-[#4A1D2F]/25" />
              </div>
            </div>

            {/* Right-side brushed metallic MiniDisc shutter slider */}
            <div className="tucky-minidisc-shutter pointer-events-none absolute right-[1.5px] top-[17px] h-[20px] w-[16px] rounded-l-[3px] border border-white/75 border-r-0 shadow-xs flex items-center justify-center">
              <span className="h-2.5 w-[1.2px] rounded-full bg-[#4A1D2F]/22 mr-0.5" />
              <span className="h-2.5 w-[1.2px] rounded-full bg-[#4A1D2F]/16" />
            </div>

            <div className="tucky-minidisc-glare pointer-events-none absolute inset-0" />
          </button>

          {/* Compact Track Info + Slim 30s Bar + Inline Controls */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1 min-w-0">
                  <Music2 size={11} style={{ color: accent }} className="shrink-0" strokeWidth={2.5} />
                  <span className="truncate text-[11.5px] font-black text-[#4A1D2F] leading-tight">
                    {displayTitle}
                  </span>
                </div>
                <p className="truncate text-[10px] font-bold text-[#7C475C] leading-tight mt-0.5">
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
                    onClick={() => {
                      if (isPlaying) stopPlayback();
                      else startPlayback(true, false);
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-full border-1.5 border-[#4A1D2F] bg-[#F26398] text-white shadow-[1px_1px_0px_#4A1D2F] active:translate-y-[1px] cursor-pointer"
                    aria-label={isPlaying ? (isBR ? 'Pausar' : 'Pause') : (isBR ? 'Tocar' : 'Play')}
                    title={
                      autoplayBlocked
                        ? isBR ? 'Toque para ouvir' : 'Tap to listen'
                        : isPlaying
                        ? isBR ? 'Pausar música' : 'Pause music'
                        : isBR ? 'Ouvir 30s' : 'Play 30s'
                    }
                  >
                    {isPlaying ? (
                      <Pause size={12} fill="currentColor" />
                    ) : (
                      <Play size={12} fill="currentColor" className="ml-0.5" />
                    )}
                  </button>
                )}

                {isOwner && (
                  <button
                    type="button"
                    onClick={openEditor}
                    className="flex h-8 w-8 items-center justify-center rounded-full border-1.5 border-[#4A1D2F]/35 bg-white text-[#4A1D2F] hover:bg-[#FFE3EF] cursor-pointer"
                    aria-label={isBR ? 'Configurar MiniDisc' : 'Edit MiniDisc'}
                    title={isBR ? 'Escolher música de 30s' : 'Pick 30s track'}
                  >
                    <Edit3 size={12} strokeWidth={2.4} />
                  </button>
                )}
              </div>
            </div>

            {/* Ultra-slim 30s Progress Bar */}
            {music ? (
              <div className="mt-1.5 flex items-center gap-1.5">
                <div className="h-1 flex-1 overflow-hidden rounded-full bg-[#4A1D2F]/12">
                  <div
                    className="h-full rounded-full transition-[width] duration-200"
                    style={{ width: `${clipProgress}%`, backgroundColor: accent }}
                  />
                </div>
                <span className="text-[9px] font-black text-[#7C475C] tabular-nums shrink-0 leading-none">
                  {isPlaying ? `${formatSec(elapsed)} / 0:30` : '0:30'}
                </span>
              </div>
            ) : (
              isOwner && (
                <button
                  type="button"
                  onClick={openEditor}
                  className="mt-1 inline-flex items-center gap-1 rounded-full border border-[#4A1D2F]/25 bg-[#FFE3EF] px-2 py-0.5 text-[9.5px] font-black text-[#4A1D2F] cursor-pointer"
                >
                  <Volume2 size={10} />
                  <span>{isBR ? 'Escolher trecho de 30s' : 'Pick 30s clip'}</span>
                </button>
              )
            )}

            {autoplayBlocked && music && (
              <p className="mt-0.5 text-[9px] font-bold text-[#E04382]">
                {isBR ? 'Toque em play para ouvir.' : 'Tap play to listen.'}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Editor Sheet for Owner (Manual Sources Only: Tucky Presets | MP3 | Link) */}
      {isEditorOpen && isOwner && (
        <div
          className="fixed inset-0 z-[130] flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setIsEditorOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-3xl border-3 border-[#4A1D2F] bg-[#FFF8FB] shadow-[6px_6px_0px_#4A1D2F] overflow-hidden"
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
                className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#4A1D2F] bg-white text-[#4A1D2F] cursor-pointer"
                aria-label={isBR ? 'Fechar' : 'Close'}
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
              {/* Source Tabs: Tucky Music | MP3 | Link */}
              <div className="grid grid-cols-3 gap-1 rounded-2xl border-2 border-[#4A1D2F]/15 bg-white p-1">
                {(
                  [
                    { id: 'tucky_music', label: 'Tucky Music', icon: <Music2 size={13} /> },
                    { id: 'upload', label: 'MP3', icon: <Upload size={13} /> },
                    { id: 'url', label: 'Link', icon: <Link2 size={13} /> },
                  ] as const
                ).map((tab) => {
                  const active =
                    tab.id === 'tucky_music' ? isTuckyTab : sourceType === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setSourceType(tab.id);
                        setSubmittedToTucky(false);
                      }}
                      className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl text-[11px] font-black whitespace-nowrap shrink-0 transition-all cursor-pointer px-1.5 ${
                        active
                          ? 'bg-[#F26398] text-white shadow-xs'
                          : 'text-[#7C475C] hover:text-[#4A1D2F]'
                      }`}
                    >
                      {tab.icon}
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {isTuckyTab && (
                <div className="space-y-3">
                  {/* Tucky Music Search */}
                  <div className="relative">
                    <Search
                      size={14}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#7C475C]"
                    />
                    <input
                      type="text"
                      value={tuckySearch}
                      onChange={(e) => setTuckySearch(e.target.value)}
                      placeholder={
                        isBR
                          ? 'Buscar música ou artista no Tucky Music...'
                          : 'Search song or artist on Tucky Music...'
                      }
                      className="w-full min-h-[40px] rounded-xl border-2 border-[#4A1D2F]/20 bg-white pl-9 pr-3 py-1.5 text-xs font-bold text-[#4A1D2F] placeholder:text-[#7C475C]/60 focus:border-[#F26398] focus:outline-none"
                    />
                  </div>

                  {/* Tucky Music Database Catalog */}
                  {loadingTuckyTracks ? (
                    <div className="flex items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#4A1D2F]/20 bg-white py-5 text-xs font-bold text-[#7C475C]">
                      <Loader2 size={15} className="animate-spin text-[#F26398]" />
                      <span>{isBR ? 'Carregando Tucky Music...' : 'Loading Tucky Music...'}</span>
                    </div>
                  ) : filteredTuckyTracks.length > 0 ? (
                    <div className="max-h-52 overflow-y-auto space-y-1.5 pr-0.5">
                      {filteredTuckyTracks.map((t) => {
                        const selected = sourceType === 'tucky_music' && trackId === t.id;
                        const isPreviewing = previewTrackId === t.id;
                        return (
                          <div
                            key={t.id}
                            onClick={() => {
                              setSourceType('tucky_music');
                              setTrackId(t.id);
                              setTitle(t.title);
                              setArtist(t.artist);
                              setAudioUrl(t.audioUrl);
                              setCoverUrl(t.coverUrl || '');
                              setAccentColor(t.accentColor || '#F26398');
                              setStartSec(t.defaultStartSec || 0);
                              setDurationSec(t.durationSec || 120);
                            }}
                            className={`flex items-center gap-2.5 rounded-2xl border-2 p-2 transition-all cursor-pointer ${
                              selected
                                ? 'border-[#4A1D2F] bg-[#FFE3EF] shadow-[2px_2px_0px_#4A1D2F]'
                                : 'border-[#4A1D2F]/15 bg-white hover:bg-[#FFF5F9]'
                            }`}
                          >
                            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-[#4A1D2F]/20 bg-[#FFD6E8] flex items-center justify-center">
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
                              <div className="truncate text-xs font-black text-[#4A1D2F]">
                                {t.title}
                              </div>
                              <div className="truncate text-[10.5px] font-bold text-[#7C475C]">
                                {t.artist}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleEditorPreview(t);
                              }}
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#4A1D2F]/25 bg-white text-[#4A1D2F] hover:bg-[#F26398] hover:text-white cursor-pointer"
                              aria-label={isPreviewing ? 'Pausar prévia' : 'Ouvir prévia'}
                            >
                              {isPreviewing ? (
                                <Pause size={12} fill="currentColor" />
                              ) : (
                                <Play size={12} fill="currentColor" className="ml-0.5" />
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="rounded-2xl border-2 border-dashed border-[#4A1D2F]/20 bg-white px-3 py-4 text-center text-[11px] font-bold text-[#7C475C]">
                      {normalizedSearch
                        ? isBR
                          ? 'Nenhuma faixa encontrada para essa busca.'
                          : 'No tracks match your search.'
                        : isBR
                        ? 'Nenhuma música publicada no Tucky Music ainda. Use MP3/Link e envie para análise!'
                        : 'No tracks in Tucky Music yet. Upload MP3/Link and submit!'}
                    </div>
                  )}

                  {/* Built-in Tucky Tapes fallback */}
                  <div className="space-y-1.5 pt-1">
                    <span className="block text-[10px] font-black uppercase tracking-wider text-[#7C475C]">
                      {isBR ? 'Tucky Tapes (offline)' : 'Tucky Tapes (offline)'}
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {PROFILE_MUSIC_PRESETS.map((p) => {
                        const selected = sourceType === 'preset' && presetId === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              setSourceType('preset');
                              setTrackId(null);
                              setPresetId(p.id);
                              setTitle(p.title);
                              setArtist(p.artist);
                              setAudioUrl('');
                              setAccentColor(p.accentColor);
                            }}
                            className={`flex items-center gap-2 rounded-2xl border-2 p-2 text-left transition-all cursor-pointer ${
                              selected
                                ? 'border-[#4A1D2F] bg-[#FFE3EF] shadow-[2px_2px_0px_#4A1D2F]'
                                : 'border-[#4A1D2F]/15 bg-white'
                            }`}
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
                        );
                      })}
                    </div>
                  </div>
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
                        ? isBR
                          ? 'Trocar arquivo MP3/M4A/WAV'
                          : 'Replace audio file'
                        : isBR
                        ? 'Selecionar áudio (MP3/M4A/WAV · máx 15MB)'
                        : 'Select audio file (max 15MB)'}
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
                    {isBR ? 'Link direto do áudio (MP3/M4A)' : 'Direct audio URL'}
                  </label>
                  <input
                    type="url"
                    value={audioUrl}
                    onChange={(e) => {
                      setAudioUrl(e.target.value);
                      setSubmittedToTucky(false);
                    }}
                    placeholder="https://..."
                    className="w-full min-h-[44px] rounded-xl border-2 border-[#4A1D2F]/30 bg-white px-3 py-2 text-xs font-bold text-[#4A1D2F] focus:border-[#F26398] focus:outline-none"
                  />
                </div>
              )}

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
                    className="w-full min-h-[40px] rounded-xl border-2 border-[#4A1D2F]/30 bg-white px-3 py-2 text-xs font-bold text-[#4A1D2F] focus:border-[#F26398] focus:outline-none"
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
                    className="w-full min-h-[40px] rounded-xl border-2 border-[#4A1D2F]/30 bg-white px-3 py-2 text-xs font-bold text-[#4A1D2F] focus:border-[#F26398] focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[10px] font-black uppercase tracking-wider text-[#7C475C]">
                  {isBR ? 'Capa transparente do MiniDisc' : 'MiniDisc cover art'}
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => coverInputRef.current?.click()}
                    className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border-2 border-[#4A1D2F] bg-[#FFE3EF] px-3 text-[11px] font-black text-[#4A1D2F] cursor-pointer"
                  >
                    <ImagePlus size={14} />
                    <span>{isBR ? 'Galeria' : 'Upload'}</span>
                  </button>
                  <input
                    type="url"
                    value={coverUrl.startsWith('data:') ? '' : coverUrl}
                    onChange={(e) => setCoverUrl(e.target.value)}
                    placeholder={isBR ? 'Ou cole o link da imagem da capa' : 'Or paste cover image URL'}
                    className="flex-1 min-h-[44px] rounded-xl border-2 border-[#4A1D2F]/30 bg-white px-3 py-2 text-xs font-bold text-[#4A1D2F] focus:border-[#F26398] focus:outline-none"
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

              {/* Inline prompt to submit user's custom track to Tucky Music admin moderation */}
              {canOfferTuckySubmission && (
                <div className="rounded-2xl border-2 border-[#F26398]/45 bg-gradient-to-r from-[#FFF0F6] to-white p-3 space-y-2">
                  <div className="flex items-start gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#4A1D2F]/20 bg-[#FFE3EF] text-[#E04382]">
                      <Disc3 size={16} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-black text-[#4A1D2F] leading-snug">
                        {isBR
                          ? 'Deseja publicar no Tucky Music?'
                          : 'Publish to Tucky Music?'}
                      </p>
                      <p className="text-[10.5px] font-semibold text-[#7C475C] mt-0.5 leading-snug">
                        {submittedToTucky
                          ? isBR
                            ? 'Enviada para o painel administrativo! Assim que aprovada, fica disponível para todo o app.'
                            : 'Submitted to admin review! Once approved, everyone can pick it.'
                          : isBR
                          ? 'Envie esta faixa com capa, título e artista para o administrador aprovar no catálogo oficial.'
                          : 'Send this track with cover, title, and artist for admin approval.'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isSubmittingToTucky || submittedToTucky}
                    onClick={handleSubmitToTuckyMusic}
                    className={`flex w-full min-h-[38px] items-center justify-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-[11px] font-black transition-all cursor-pointer ${
                      submittedToTucky
                        ? 'border-emerald-600/30 bg-emerald-50 text-emerald-700 cursor-default'
                        : 'border-[#4A1D2F] bg-white text-[#4A1D2F] shadow-[2px_2px_0px_#4A1D2F] hover:bg-[#FFE3EF] disabled:opacity-60'
                    }`}
                  >
                    {isSubmittingToTucky ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : submittedToTucky ? (
                      <Check size={13} strokeWidth={2.8} />
                    ) : (
                      <Send size={13} />
                    )}
                    <span>
                      {submittedToTucky
                        ? isBR
                          ? 'Enviado para o Tucky Music'
                          : 'Submitted to Tucky Music'
                        : isSubmittingToTucky
                        ? isBR
                          ? 'Enviando...'
                          : 'Sending...'
                        : isBR
                        ? 'Enviar para o Tucky Music'
                        : 'Submit to Tucky Music'}
                    </span>
                  </button>
                </div>
              )}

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
                    ? 'Visitantes ouvem esse trecho automaticamente ao abrir seu perfil.'
                    : 'Visitors hear this clip automatically when visiting your profile.'}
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

interface ChatSoloMiniDiscProps {
  messageId: string;
  music: ProfileMusicState;
  isMine: boolean;
  isBR: boolean;
  activePlayId?: string | null;
  onActivePlayChange?: (id: string | null) => void;
  onShowToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const ChatSoloMiniDisc: React.FC<ChatSoloMiniDiscProps> = ({
  messageId,
  music,
  isMine,
  isBR,
  activePlayId,
  onActivePlayChange,
  onShowToast,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const synthIntervalRef = useRef<number | null>(null);
  const playTokenRef = useRef<number>(0);
  const isLoadingRef = useRef<boolean>(false);

  const activePlayIdRef = useRef(activePlayId);
  activePlayIdRef.current = activePlayId;
  const onActivePlayChangeRef = useRef(onActivePlayChange);
  onActivePlayChangeRef.current = onActivePlayChange;

  const activePreset =
    PROFILE_MUSIC_PRESETS.find((p) => p.id === music.presetId) || PROFILE_MUSIC_PRESETS[0];
  const accent = music.accentColor || activePreset.accentColor || '#F26398';
  const coverStyleBg = music.coverUrl
    ? undefined
    : activePreset.coverGradient || 'linear-gradient(135deg, #FFD6E8, #F26398)';

  const stopPlayback = useCallback(
    (notifyClear = true) => {
      const prevToken = playTokenRef.current;
      playTokenRef.current = 0;
      isLoadingRef.current = false;
      if (prevToken) {
        releaseExclusiveAudio(prevToken);
      }
      if (synthIntervalRef.current !== null) {
        window.clearInterval(synthIntervalRef.current);
        synthIntervalRef.current = null;
      }
      if (audioElRef.current) {
        try {
          audioElRef.current.onended = null;
          audioElRef.current.pause();
          audioElRef.current.removeAttribute('src');
          audioElRef.current.load();
        } catch {}
        audioElRef.current = null;
      }
      if (audioCtxRef.current) {
        try {
          audioCtxRef.current.close();
        } catch {}
        audioCtxRef.current = null;
      }
      setIsPlaying(false);
      if (notifyClear && activePlayIdRef.current === messageId) {
        onActivePlayChangeRef.current?.(null);
      }
    },
    [messageId]
  );

  useEffect(() => {
    if (activePlayId !== undefined && activePlayId !== messageId && (isPlaying || isLoadingRef.current)) {
      stopPlayback(false);
    }
  }, [activePlayId, messageId, isPlaying, stopPlayback]);

  useEffect(() => {
    return () => stopPlayback(false);
  }, [stopPlayback]);

  const togglePlay = async () => {
    if (isPlaying || isLoadingRef.current) {
      stopPlayback(true);
      return;
    }

    stopPlayback(false);
    const token = claimExclusiveAudio(() => stopPlayback(false));
    playTokenRef.current = token;
    isLoadingRef.current = true;
    onActivePlayChangeRef.current?.(messageId);

    let started = false;

    if (music.audioUrl) {
      const audio = new Audio();
      audio.crossOrigin = 'anonymous';
      audio.src = music.audioUrl;
      audio.volume = MAX_VOLUME;
      audioElRef.current = audio;

      const discardAudio = () => {
        try {
          audio.onended = null;
          audio.pause();
          audio.removeAttribute('src');
          audio.load();
        } catch {}
        if (audioElRef.current === audio) {
          audioElRef.current = null;
        }
      };

      audio.onended = () => {
        if (playTokenRef.current === token) {
          stopPlayback(true);
        }
      };

      try {
        await new Promise<void>((resolve, reject) => {
          const onReady = () => resolve();
          const onErr = () => reject(new Error('Audio failed'));
          audio.addEventListener('canplay', onReady, { once: true });
          audio.addEventListener('error', onErr, { once: true });
          audio.load();
        });

        if (!isExclusiveAudioTokenActive(token) || playTokenRef.current !== token) {
          discardAudio();
          return;
        }

        // Play the full track from the beginning inside private chat
        try {
          audio.currentTime = 0;
        } catch {}

        await audio.play();

        if (!isExclusiveAudioTokenActive(token) || playTokenRef.current !== token) {
          discardAudio();
          return;
        }

        started = true;
      } catch {
        discardAudio();
        if (isExclusiveAudioTokenActive(token) && playTokenRef.current === token) {
          onShowToast?.(
            isBR ? 'Não foi possível tocar esta faixa.' : 'Could not play this track.',
            'error'
          );
          stopPlayback(true);
        }
        return;
      }
    } else {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        try {
          const ctx = new AudioCtx();
          const master = ctx.createGain();
          master.gain.setValueAtTime(0.24, ctx.currentTime);
          master.connect(ctx.destination);
          audioCtxRef.current = ctx;

          const beatMs = Math.round((60 / activePreset.bpm) * 500);
          let step = 0;

          const playStep = () => {
            if (!audioCtxRef.current || !isExclusiveAudioTokenActive(token)) return;
            const now = audioCtxRef.current.currentTime;
            const osc = audioCtxRef.current.createOscillator();
            const gain = audioCtxRef.current.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(activePreset.notes[step % activePreset.notes.length], now);
            gain.gain.setValueAtTime(0.001, now);
            gain.gain.linearRampToValueAtTime(0.3, now + 0.04);
            gain.gain.exponentialRampToValueAtTime(0.001, now + beatMs / 1000 + 0.45);
            osc.connect(gain);
            gain.connect(master);
            osc.start(now);
            osc.stop(now + beatMs / 1000 + 0.5);
            step += 1;
          };

          playStep();
          synthIntervalRef.current = window.setInterval(playStep, beatMs);
          if (ctx.state === 'suspended') {
            ctx.resume().catch(() => {});
          }
          started = true;
        } catch {
          started = false;
        }
      }
    }

    isLoadingRef.current = false;
    if (!started || !isExclusiveAudioTokenActive(token) || playTokenRef.current !== token) {
      stopPlayback(false);
      return;
    }

    setIsPlaying(true);
  };

  return (
    <div className={`relative inline-flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
      {/* Floating track name + artist pill shown strictly while spinning/playing */}
      {isPlaying && (
        <div
          className={`pointer-events-none absolute bottom-full mb-2 z-20 inline-flex max-w-[215px] items-center gap-1.5 rounded-full border-2 border-[#4A1D2F] bg-[#FFF8FB]/95 px-2.5 py-1 shadow-[2px_2px_0px_#4A1D2F] ${
            isMine ? 'right-0' : 'left-0'
          }`}
        >
          <Music2 size={11} style={{ color: accent }} className="shrink-0 animate-pulse" strokeWidth={2.6} />
          <span className="truncate text-[10.5px] font-black text-[#4A1D2F]">
            {music.title}
            {music.artist ? ` · ${music.artist}` : ''}
          </span>
        </div>
      )}

      {/* Solo transparent acrylic MiniDisc jewel case with spinning CD inside */}
      <button
        type="button"
        onClick={togglePlay}
        className="tucky-minidisc-shell relative h-[78px] w-[78px] shrink-0 overflow-hidden rounded-[13px] cursor-pointer active:scale-95 transition-transform shadow-[3px_3px_0px_rgba(74,29,47,0.45)]"
        aria-label={
          isPlaying
            ? isBR
              ? `Pausar ${music.title}`
              : `Pause ${music.title}`
            : isBR
            ? `Tocar ${music.title}`
            : `Play ${music.title}`
        }
      >
        <div
          className="absolute inset-[4px] rounded-[9px] overflow-hidden"
          style={{ background: coverStyleBg }}
        >
          {music.coverUrl ? (
            <img
              src={music.coverUrl}
              alt={music.title}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center">
              <Disc3 size={28} className="text-white/85" />
            </div>
          )}
        </div>

        {/* Spinning translucent foil CD inside the jewel case */}
        <div
          className={`absolute inset-[8px] rounded-full border border-white/65 pointer-events-none ${
            isPlaying ? 'tucky-minidisc-spin' : ''
          }`}
          style={{
            background:
              'conic-gradient(from 35deg, rgba(255,255,255,0.20), rgba(255,155,212,0.36), rgba(145,255,220,0.30), rgba(160,208,255,0.34), rgba(255,236,158,0.30), rgba(255,255,255,0.20))',
            boxShadow: 'inset 0 0 8px rgba(255,255,255,0.7)',
          }}
        >
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[20px] w-[20px] rounded-full border border-white/90 bg-gradient-to-br from-white/80 via-neutral-200/75 to-neutral-400/65 shadow-inner flex items-center justify-center">
            <div className="h-[7px] w-[7px] rounded-full border border-[#4A1D2F]/45 bg-[#4A1D2F]/30" />
          </div>
        </div>

        {/* Metallic MiniDisc shutter slider */}
        <div className="tucky-minidisc-shutter pointer-events-none absolute right-[2px] top-[24px] h-[28px] w-[22px] rounded-l-[4px] border border-white/80 border-r-0 shadow-xs flex items-center justify-center">
          <span className="h-3.5 w-[1.5px] rounded-full bg-[#4A1D2F]/25 mr-0.5" />
          <span className="h-3.5 w-[1.5px] rounded-full bg-[#4A1D2F]/18" />
        </div>

        <div className="tucky-minidisc-glare pointer-events-none absolute inset-0" />
      </button>
    </div>
  );
};

