import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Disc3,
  Edit3,
  ImagePlus,
  Loader2,
  Music2,
  Pause,
  Play,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { adminApi } from '../adminApi';
import { TuckyMusicTrack } from '../../types';
import { AdminLoadingState } from '../components/AdminLoadingState';
import { ConfirmModal } from '../components/ConfirmModal';
import { compressImageFile } from '../../utils/shareUtils';

type StatusFilter = 'all' | 'pending' | 'approved' | 'rejected';

const ACCENT_OPTIONS = ['#F26398', '#C87D55', '#9B72CF', '#4BA3C7', '#E04382', '#10B981'];

function formatDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}

async function probeAudioDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const objUrl = URL.createObjectURL(file);
    const a = new Audio();
    a.preload = 'metadata';
    a.src = objUrl;
    a.onloadedmetadata = () => {
      const dur = Number.isFinite(a.duration) && a.duration > 0 ? Math.round(a.duration) : 120;
      URL.revokeObjectURL(objUrl);
      resolve(dur);
    };
    a.onerror = () => {
      URL.revokeObjectURL(objUrl);
      resolve(120);
    };
  });
}

interface TuckyMusicAdminViewProps {
  onPendingCountChange?: (count: number) => void;
}

export const TuckyMusicAdminView: React.FC<TuckyMusicAdminViewProps> = ({
  onPendingCountChange,
}) => {
  const [tracks, setTracks] = useState<TuckyMusicTrack[]>([]);
  const [counts, setCounts] = useState({ all: 0, pending: 0, approved: 0, rejected: 0 });
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Direct Admin Publish Form State
  const [showPublishForm, setShowPublishForm] = useState(false);
  const [pubTitle, setPubTitle] = useState('');
  const [pubArtist, setPubArtist] = useState('');
  const [pubAudioUrl, setPubAudioUrl] = useState('');
  const [pubCoverUrl, setPubCoverUrl] = useState('');
  const [pubDurationSec, setPubDurationSec] = useState(120);
  const [pubStartSec, setPubStartSec] = useState(0);
  const [pubAccent, setPubAccent] = useState('#F26398');
  const [pubAudioFile, setPubAudioFile] = useState<File | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);

  // Edit / Moderate Modal State
  const [editingTrack, setEditingTrack] = useState<TuckyMusicTrack | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editArtist, setEditArtist] = useState('');
  const [editCoverUrl, setEditCoverUrl] = useState('');
  const [editStartSec, setEditStartSec] = useState(0);
  const [editAccent, setEditAccent] = useState('#F26398');
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Delete confirmation
  const [trackToDelete, setTrackToDelete] = useState<TuckyMusicTrack | null>(null);

  // Preview audio player
  const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  const pubAudioInputRef = useRef<HTMLInputElement>(null);
  const pubCoverInputRef = useRef<HTMLInputElement>(null);
  const editCoverInputRef = useRef<HTMLInputElement>(null);

  const stopPreview = useCallback(() => {
    if (previewAudioRef.current) {
      try {
        previewAudioRef.current.pause();
      } catch {}
      previewAudioRef.current = null;
    }
    setPlayingTrackId(null);
  }, []);

  useEffect(() => {
    return () => stopPreview();
  }, [stopPreview]);

  const loadTracks = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await adminApi.getMusicTracks({
        status: statusFilter,
        q: searchQuery.trim() || undefined,
      });
      setTracks(res.tracks || []);
      setCounts(res.counts || { all: 0, pending: 0, approved: 0, rejected: 0 });
      onPendingCountChange?.(res.counts?.pending || 0);
    } catch (err: any) {
      setFeedbackBanner({
        type: 'error',
        text: err?.message || 'Não foi possível carregar o catálogo do Tucky Music.',
      });
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, searchQuery, onPendingCountChange]);

  useEffect(() => {
    loadTracks();
  }, [loadTracks]);

  const togglePreviewTrack = (track: TuckyMusicTrack) => {
    if (playingTrackId === track.id) {
      stopPreview();
      return;
    }
    stopPreview();
    const audio = new Audio(track.audioUrl);
    audio.volume = 0.7;
    previewAudioRef.current = audio;
    setPlayingTrackId(track.id);
    audio.onended = () => setPlayingTrackId(null);
    audio.onerror = () => {
      setPlayingTrackId(null);
      setFeedbackBanner({ type: 'error', text: 'Não foi possível reproduzir este áudio.' });
    };
    audio.oncanplay = () => {
      if (track.defaultStartSec > 0 && Number.isFinite(audio.duration)) {
        try {
          audio.currentTime = Math.min(track.defaultStartSec, Math.max(0, audio.duration - 2));
        } catch {}
      }
    };
    audio.play().catch(() => {
      setPlayingTrackId(null);
    });
  };

  const handlePublishAudioPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 16 * 1024 * 1024) {
      setFeedbackBanner({ type: 'error', text: 'O arquivo de áudio deve ter no máximo 16 MB.' });
      return;
    }
    setPubAudioFile(file);
    if (!pubTitle.trim()) {
      setPubTitle(file.name.replace(/\.[^.]+$/, '').slice(0, 70));
    }
    const dur = await probeAudioDuration(file);
    setPubDurationSec(dur);
  };

  const handleCoverFilePick = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string) => void
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const { dataUrl } = await compressImageFile(file, 520, 0.85);
      setter(dataUrl);
    } catch {
      setFeedbackBanner({ type: 'error', text: 'Erro ao processar imagem da capa.' });
    }
  };

  const handleDirectPublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isPublishing) return;
    if (!pubTitle.trim() || !pubArtist.trim()) {
      setFeedbackBanner({ type: 'error', text: 'Informe o nome da música e o artista.' });
      return;
    }
    if (!pubAudioFile && !/^(\/api\/|https?:\/\/)/i.test(pubAudioUrl.trim())) {
      setFeedbackBanner({
        type: 'error',
        text: 'Envie um arquivo de áudio (MP3/M4A/WAV/OGG) ou informe um link válido.',
      });
      return;
    }

    setIsPublishing(true);
    setFeedbackBanner(null);
    try {
      let finalAudioUrl = pubAudioUrl.trim();
      let finalDuration = pubDurationSec;
      if (pubAudioFile) {
        const uploaded = await adminApi.uploadMusicAudio(pubAudioFile, pubDurationSec);
        finalAudioUrl = uploaded.url;
        finalDuration = uploaded.durationSec || pubDurationSec;
      }

      await adminApi.publishMusicTrack({
        title: pubTitle.trim(),
        artist: pubArtist.trim(),
        audioUrl: finalAudioUrl,
        coverUrl: pubCoverUrl.trim() || null,
        durationSec: finalDuration,
        defaultStartSec: pubStartSec,
        accentColor: pubAccent,
      });

      setPubTitle('');
      setPubArtist('');
      setPubAudioUrl('');
      setPubCoverUrl('');
      setPubAudioFile(null);
      setPubDurationSec(120);
      setPubStartSec(0);
      setShowPublishForm(false);
      setFeedbackBanner({
        type: 'success',
        text: 'Música publicada no Tucky Music e já disponível para todo o app!',
      });
      await loadTracks();
    } catch (err: any) {
      setFeedbackBanner({
        type: 'error',
        text: err?.message || 'Erro ao publicar música no Tucky Music.',
      });
    } finally {
      setIsPublishing(false);
    }
  };

  const openEditModal = (track: TuckyMusicTrack) => {
    setEditingTrack(track);
    setEditTitle(track.title);
    setEditArtist(track.artist);
    setEditCoverUrl(track.coverUrl || '');
    setEditStartSec(track.defaultStartSec || 0);
    setEditAccent(track.accentColor || '#F26398');
  };

  const handleSaveEdit = async (nextStatus?: 'approved' | 'rejected') => {
    if (!editingTrack || isSavingEdit) return;
    if (!editTitle.trim() || !editArtist.trim()) {
      setFeedbackBanner({ type: 'error', text: 'Título e artista são obrigatórios.' });
      return;
    }
    setIsSavingEdit(true);
    try {
      await adminApi.updateMusicTrack(editingTrack.id, {
        title: editTitle.trim(),
        artist: editArtist.trim(),
        coverUrl: editCoverUrl.trim() || null,
        defaultStartSec: editStartSec,
        accentColor: editAccent,
        ...(nextStatus ? { status: nextStatus } : {}),
      });
      setEditingTrack(null);
      setFeedbackBanner({
        type: 'success',
        text:
          nextStatus === 'approved'
            ? 'Alterações salvas e música aprovada no Tucky Music!'
            : nextStatus === 'rejected'
            ? 'Música marcada como recusada.'
            : 'Metadados e capa atualizados com sucesso!',
      });
      await loadTracks();
    } catch (err: any) {
      setFeedbackBanner({ type: 'error', text: err?.message || 'Erro ao salvar alterações.' });
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleQuickStatus = async (track: TuckyMusicTrack, status: 'approved' | 'rejected') => {
    try {
      await adminApi.updateMusicTrack(track.id, { status });
      setFeedbackBanner({
        type: 'success',
        text:
          status === 'approved'
            ? `"${track.title}" aprovada e publicada no Tucky Music!`
            : `"${track.title}" recusada.`,
      });
      await loadTracks();
    } catch (err: any) {
      setFeedbackBanner({ type: 'error', text: err?.message || 'Falha ao atualizar status.' });
    }
  };

  const confirmDelete = async () => {
    if (!trackToDelete) return;
    const id = trackToDelete.id;
    setTrackToDelete(null);
    if (playingTrackId === id) stopPreview();
    try {
      await adminApi.deleteMusicTrack(id);
      setFeedbackBanner({ type: 'success', text: 'Música removida do banco de dados.' });
      await loadTracks();
    } catch (err: any) {
      setFeedbackBanner({ type: 'error', text: err?.message || 'Falha ao excluir música.' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action & Counts Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-3xl border-3 border-black bg-white p-5 shadow-[5px_5px_0px_#000000]">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-black bg-[#FFE1EE] text-[#4A1D2F] shadow-[2px_2px_0px_#000000]">
            <Disc3 size={24} strokeWidth={2.4} />
          </div>
          <div>
            <h2 className="text-base font-black text-neutral-900">Catálogo & Curadoria Tucky Music</h2>
            <p className="text-xs font-medium text-neutral-600">
              Publique músicas oficiais diretamente ou revise, edite e aprove músicas enviadas pelos usuários.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowPublishForm((v) => !v)}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl border-2 border-black bg-[#F26398] px-4 py-2 text-xs font-black text-white shadow-[3px_3px_0px_#000000] hover:bg-[#E04B83] active:translate-x-[1px] active:translate-y-[1px] cursor-pointer shrink-0"
        >
          {showPublishForm ? <X size={16} /> : <Plus size={16} strokeWidth={2.8} />}
          <span>{showPublishForm ? 'Fechar formulário' : 'Publicar Música'}</span>
        </button>
      </div>

      {feedbackBanner && (
        <div
          className={`flex items-center justify-between gap-3 rounded-2xl border-2 border-black px-4 py-3 text-xs font-bold shadow-[2px_2px_0px_#000000] ${
            feedbackBanner.type === 'success'
              ? 'bg-emerald-50 text-emerald-900'
              : 'bg-rose-50 text-rose-900'
          }`}
        >
          <span>{feedbackBanner.text}</span>
          <button
            type="button"
            onClick={() => setFeedbackBanner(null)}
            className="p-1 hover:opacity-70 cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Direct Admin Publish Form */}
      {showPublishForm && (
        <form
          onSubmit={handleDirectPublish}
          className="rounded-3xl border-3 border-black bg-white p-5 shadow-[5px_5px_0px_#000000] space-y-4"
        >
          <div className="flex items-center gap-2 border-b-2 border-black/10 pb-3">
            <Music2 size={18} className="text-[#F26398]" />
            <h3 className="text-sm font-black text-neutral-900">
              Publicar Nova Faixa no Tucky Music
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-black uppercase text-neutral-600 mb-1">
                  Nome da música
                </label>
                <input
                  type="text"
                  maxLength={80}
                  required
                  value={pubTitle}
                  onChange={(e) => setPubTitle(e.target.value)}
                  placeholder="Ex.: Dreamy Pink Tape"
                  className="w-full min-h-[42px] rounded-xl border-2 border-black px-3 py-2 text-xs font-bold text-neutral-900 focus:border-[#F26398] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-black uppercase text-neutral-600 mb-1">
                  Artista
                </label>
                <input
                  type="text"
                  maxLength={60}
                  required
                  value={pubArtist}
                  onChange={(e) => setPubArtist(e.target.value)}
                  placeholder="Ex.: Tucky Originals"
                  className="w-full min-h-[42px] rounded-xl border-2 border-black px-3 py-2 text-xs font-bold text-neutral-900 focus:border-[#F26398] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-black uppercase text-neutral-600 mb-1">
                  Arquivo de áudio (MP3, M4A, WAV, OGG · máx 16MB)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    onClick={() => pubAudioInputRef.current?.click()}
                    className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border-2 border-black bg-[#FFE1EE] px-3.5 text-xs font-black text-neutral-900 hover:bg-[#FFD0E4] cursor-pointer shrink-0"
                  >
                    <Upload size={14} />
                    <span>{pubAudioFile ? 'Trocar arquivo' : 'Enviar áudio'}</span>
                  </button>
                  <input
                    type="url"
                    value={pubAudioUrl}
                    onChange={(e) => {
                      setPubAudioUrl(e.target.value);
                      if (e.target.value.trim()) setPubAudioFile(null);
                    }}
                    placeholder={pubAudioFile ? pubAudioFile.name : 'Ou cole link direto https://...'}
                    className="flex-1 min-h-[42px] rounded-xl border-2 border-black/30 px-3 py-2 text-xs font-bold text-neutral-900 focus:border-[#F26398] focus:outline-none"
                  />
                  <input
                    ref={pubAudioInputRef}
                    type="file"
                    accept="audio/*,.mp3,.m4a,.wav,.ogg"
                    onChange={handlePublishAudioPick}
                    className="hidden"
                  />
                </div>
                {pubAudioFile && (
                  <p className="mt-1 text-[11px] font-bold text-emerald-700">
                    Selecionado: {pubAudioFile.name} ({formatDuration(pubDurationSec)})
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-black uppercase text-neutral-600 mb-1">
                  Capa do MiniDisc
                </label>
                <div className="flex items-center gap-3">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 border-black bg-[#FFE1EE] flex items-center justify-center">
                    {pubCoverUrl ? (
                      <img src={pubCoverUrl} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <Disc3 size={24} className="text-[#F26398]" />
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => pubCoverInputRef.current?.click()}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border-2 border-black bg-white px-3 text-xs font-black text-neutral-900 hover:bg-neutral-50 cursor-pointer"
                      >
                        <ImagePlus size={14} />
                        <span>Upload Capa</span>
                      </button>
                      {pubCoverUrl && (
                        <button
                          type="button"
                          onClick={() => setPubCoverUrl('')}
                          className="inline-flex min-h-[38px] items-center rounded-xl border border-rose-400 bg-rose-50 px-2.5 text-xs font-bold text-rose-700 cursor-pointer"
                        >
                          Limpar
                        </button>
                      )}
                    </div>
                    <input
                      type="url"
                      value={pubCoverUrl.startsWith('data:') ? '' : pubCoverUrl}
                      onChange={(e) => setPubCoverUrl(e.target.value)}
                      placeholder="Ou URL da imagem da capa"
                      className="w-full min-h-[38px] rounded-xl border-2 border-black/30 px-3 py-1.5 text-xs font-bold text-neutral-900 focus:border-[#F26398] focus:outline-none"
                    />
                    <input
                      ref={pubCoverInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleCoverFilePick(e, setPubCoverUrl)}
                      className="hidden"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-black uppercase text-neutral-600 mb-1">
                    Início padrão (seg)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={Math.max(0, pubDurationSec - 5)}
                    value={pubStartSec}
                    onChange={(e) => setPubStartSec(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full min-h-[40px] rounded-xl border-2 border-black/30 px-3 py-1.5 text-xs font-bold text-neutral-900 focus:border-[#F26398] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-black uppercase text-neutral-600 mb-1">
                    Cor do player
                  </label>
                  <div className="flex items-center gap-1.5 pt-1">
                    {ACCENT_OPTIONS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setPubAccent(hex)}
                        className={`h-7 w-7 rounded-full border-2 cursor-pointer transition-transform ${
                          pubAccent === hex ? 'border-black scale-110' : 'border-white shadow-xs'
                        }`}
                        style={{ backgroundColor: hex }}
                        aria-label={hex}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-neutral-100">
            <button
              type="button"
              onClick={() => setShowPublishForm(false)}
              className="min-h-[42px] rounded-xl border-2 border-black bg-white px-4 text-xs font-black text-neutral-800 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isPublishing}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border-2 border-black bg-[#F26398] px-5 text-xs font-black text-white shadow-[2px_2px_0px_#000000] hover:bg-[#E04B83] disabled:opacity-60 cursor-pointer"
            >
              {isPublishing && <Loader2 size={14} className="animate-spin" />}
              <span>Publicar no Tucky Music</span>
            </button>
          </div>
        </form>
      )}

      {/* Filter Tabs + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'all', label: `Todas (${counts.all})` },
              { id: 'pending', label: `Aguardando Aprovação (${counts.pending})` },
              { id: 'approved', label: `Publicadas (${counts.approved})` },
              { id: 'rejected', label: `Recusadas (${counts.rejected})` },
            ] as const
          ).map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`min-h-[40px] rounded-xl border-2 border-black px-3.5 py-1.5 text-xs font-black transition-all cursor-pointer ${
                  active
                    ? 'bg-[#F26398] text-white shadow-[2px_2px_0px_#000000]'
                    : 'bg-white text-neutral-800 hover:bg-[#FFF0F6]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar música ou artista..."
            className="w-full min-h-[40px] rounded-xl border-2 border-black bg-white pl-8 pr-3 text-xs font-bold text-neutral-900 focus:border-[#F26398] focus:outline-none"
          />
        </div>
      </div>

      {/* Tracks List */}
      {isLoading ? (
        <div className="rounded-3xl border-3 border-black bg-white p-10 shadow-[4px_4px_0px_#000000]">
          <AdminLoadingState message="Carregando músicas do Tucky Music..." />
        </div>
      ) : tracks.length === 0 ? (
        <div className="rounded-3xl border-3 border-black bg-white p-10 text-center shadow-[4px_4px_0px_#000000]">
          <Disc3 size={34} className="mx-auto mb-2 text-[#F26398]" />
          <p className="text-sm font-black text-neutral-900">Nenhuma música encontrada</p>
          <p className="mt-1 text-xs font-medium text-neutral-500">
            Publique novas músicas no botão acima ou aguarde envios dos usuários pelo MiniDisc.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {tracks.map((track) => {
            const isPlaying = playingTrackId === track.id;
            const statusBadge =
              track.status === 'approved'
                ? { label: 'Publicada', cls: 'bg-emerald-100 text-emerald-800 border-emerald-400' }
                : track.status === 'rejected'
                ? { label: 'Recusada', cls: 'bg-rose-100 text-rose-800 border-rose-400' }
                : { label: 'Aguardando Análise', cls: 'bg-amber-100 text-amber-900 border-amber-400' };

            return (
              <div
                key={track.id}
                className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border-2.5 border-black bg-white p-4 shadow-[3px_3px_0px_#000000]"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => togglePreviewTrack(track)}
                    className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 border-black bg-[#FFE1EE] cursor-pointer group"
                    aria-label={isPlaying ? 'Pausar prévia' : 'Ouvir prévia'}
                  >
                    {track.coverUrl ? (
                      <img
                        src={track.coverUrl}
                        alt={track.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div
                        className="h-full w-full flex items-center justify-center"
                        style={{
                          background: `linear-gradient(135deg, #FFD6E8, ${track.accentColor || '#F26398'})`,
                        }}
                      >
                        <Disc3 size={22} className="text-white" />
                      </div>
                    )}
                    <span className="absolute inset-0 flex items-center justify-center bg-black/35 text-white transition-opacity group-hover:bg-black/50">
                      {isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" className="ml-0.5" />}
                    </span>
                  </button>

                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="truncate text-sm font-black text-neutral-900">
                        {track.title}
                      </span>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[10px] font-black ${statusBadge.cls}`}
                      >
                        {statusBadge.label}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-bold text-neutral-600">
                      <span>{track.artist}</span>
                      <span>·</span>
                      <span className="tabular-nums">{formatDuration(track.durationSec)}</span>
                      {track.defaultStartSec > 0 && (
                        <>
                          <span>·</span>
                          <span className="tabular-nums">Início {formatDuration(track.defaultStartSec)}</span>
                        </>
                      )}
                    </div>

                    {track.submittedBy && (
                      <p className="text-[11px] font-semibold text-neutral-500">
                        Enviada por{' '}
                        <span className="font-black text-neutral-800">{track.submittedBy.name}</span>
                        {track.submittedBy.username ? ` (@${track.submittedBy.username})` : ''}
                      </p>
                    )}
                  </div>
                </div>

                {/* Moderation & Edit Actions */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditModal(track)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border-2 border-black bg-white px-3 text-xs font-black text-neutral-900 hover:bg-neutral-50 cursor-pointer"
                  >
                    <Edit3 size={13} />
                    <span>Editar</span>
                  </button>

                  {track.status !== 'approved' && (
                    <button
                      type="button"
                      onClick={() => handleQuickStatus(track, 'approved')}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border-2 border-black bg-emerald-400 px-3 text-xs font-black text-black shadow-[2px_2px_0px_#000000] hover:bg-emerald-300 cursor-pointer"
                    >
                      <Check size={14} strokeWidth={2.8} />
                      <span>Aprovar</span>
                    </button>
                  )}

                  {track.status !== 'rejected' && (
                    <button
                      type="button"
                      onClick={() => handleQuickStatus(track, 'rejected')}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border-2 border-black bg-rose-100 px-3 text-xs font-black text-rose-900 hover:bg-rose-200 cursor-pointer"
                    >
                      <XCircle size={14} />
                      <span>Recusar</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setTrackToDelete(track)}
                    className="flex h-[38px] w-[38px] items-center justify-center rounded-xl border-2 border-black bg-white text-rose-600 hover:bg-rose-50 cursor-pointer"
                    aria-label="Excluir música"
                    title="Excluir música"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Metadata & Cover Modal (also supports Approve after Edit) */}
      {editingTrack && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          onClick={() => setEditingTrack(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border-3 border-black bg-white p-5 shadow-[6px_6px_0px_#000000] space-y-4"
          >
            <div className="flex items-center justify-between border-b-2 border-black/10 pb-3">
              <h3 className="text-sm font-black text-neutral-900">
                Editar Capa, Título e Artista
              </h3>
              <button
                type="button"
                onClick={() => setEditingTrack(null)}
                className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-black bg-white cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-black uppercase text-neutral-600 mb-1">
                  Título da música
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border-2 border-black px-3 py-2 text-xs font-bold text-neutral-900 focus:border-[#F26398] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-black uppercase text-neutral-600 mb-1">
                  Artista
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={editArtist}
                  onChange={(e) => setEditArtist(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border-2 border-black px-3 py-2 text-xs font-bold text-neutral-900 focus:border-[#F26398] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-black uppercase text-neutral-600 mb-1">
                  Capa do MiniDisc
                </label>
                <div className="flex items-center gap-3">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 border-black bg-[#FFE1EE] flex items-center justify-center">
                    {editCoverUrl ? (
                      <img src={editCoverUrl} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <Disc3 size={20} className="text-[#F26398]" />
                    )}
                  </div>
                  <div className="flex-1 space-y-1.5">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => editCoverInputRef.current?.click()}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border-2 border-black bg-[#FFE1EE] px-3 text-xs font-black text-neutral-900 cursor-pointer"
                      >
                        <ImagePlus size={13} />
                        <span>Escolher capa</span>
                      </button>
                      {editCoverUrl && (
                        <button
                          type="button"
                          onClick={() => setEditCoverUrl('')}
                          className="min-h-[36px] rounded-xl border border-rose-300 bg-rose-50 px-2.5 text-xs font-bold text-rose-700 cursor-pointer"
                        >
                          Remover
                        </button>
                      )}
                    </div>
                    <input
                      type="url"
                      value={editCoverUrl.startsWith('data:') ? '' : editCoverUrl}
                      onChange={(e) => setEditCoverUrl(e.target.value)}
                      placeholder="Ou cole a URL da capa"
                      className="w-full min-h-[38px] rounded-xl border-2 border-black/30 px-3 py-1.5 text-xs font-bold text-neutral-900 focus:border-[#F26398] focus:outline-none"
                    />
                    <input
                      ref={editCoverInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleCoverFilePick(e, setEditCoverUrl)}
                      className="hidden"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-black uppercase text-neutral-600 mb-1">
                    Início padrão (seg)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={Math.max(0, (editingTrack.durationSec || 120) - 5)}
                    value={editStartSec}
                    onChange={(e) => setEditStartSec(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full min-h-[40px] rounded-xl border-2 border-black/30 px-3 py-1.5 text-xs font-bold text-neutral-900 focus:border-[#F26398] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-black uppercase text-neutral-600 mb-1">
                    Cor
                  </label>
                  <div className="flex items-center gap-1.5 pt-1">
                    {ACCENT_OPTIONS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setEditAccent(hex)}
                        className={`h-6 w-6 rounded-full border-2 cursor-pointer ${
                          editAccent === hex ? 'border-black scale-110' : 'border-white'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-3 border-t-2 border-black/10">
              <button
                type="button"
                disabled={isSavingEdit}
                onClick={() => handleSaveEdit()}
                className="min-h-[40px] rounded-xl border-2 border-black bg-white px-4 text-xs font-black text-neutral-900 hover:bg-neutral-50 cursor-pointer"
              >
                Salvar Edição
              </button>
              {editingTrack.status !== 'approved' && (
                <button
                  type="button"
                  disabled={isSavingEdit}
                  onClick={() => handleSaveEdit('approved')}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-black bg-emerald-400 px-4 text-xs font-black text-black shadow-[2px_2px_0px_#000000] cursor-pointer"
                >
                  {isSavingEdit ? <Loader2 size={13} className="animate-spin" /> : <Check size={14} />}
                  <span>Salvar e Aprovar</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(trackToDelete)}
        title="Excluir música"
        message={
          trackToDelete
            ? `Tem certeza que deseja excluir "${trackToDelete.title}" de ${trackToDelete.artist} do banco de dados do Tucky Music?`
            : ''
        }
        confirmText="Excluir"
        isDestructive
        onConfirm={confirmDelete}
        onClose={() => setTrackToDelete(null)}
      />
    </div>
  );
};
