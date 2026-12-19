import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, Link2, Loader2 } from 'lucide-react';
import {
  LinkItem,
  RareLinkEffectId,
  StyledLinkAttachment,
  StyledLinkColorId,
} from '../../types';
import { api } from '../../services/api';
import { isVideoLink } from '../../utils/shareUtils';
import {
  RARE_LINK_EFFECTS,
  STYLED_LINK_COLORS,
  StyledLinkCard,
} from './feedStyles';

interface StyledLinkComposerSheetProps {
  isOpen: boolean;
  initialLink?: StyledLinkAttachment | null;
  isBR: boolean;
  onBack: () => void;
  onConfirm: (link: StyledLinkAttachment) => void;
}

function extractDomain(rawUrl: string): string {
  try {
    const normalized = /^https?:\/\//i.test(rawUrl.trim())
      ? rawUrl.trim()
      : `https://${rawUrl.trim()}`;
    return new URL(normalized).hostname.replace(/^www\./, '');
  } catch {
    return 'link';
  }
}

function normalizeHttpUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withProto);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    return parsed.toString();
  } catch {
    return '';
  }
}

export const StyledLinkComposerSheet: React.FC<StyledLinkComposerSheetProps> = ({
  isOpen,
  initialLink,
  isBR,
  onBack,
  onConfirm,
}) => {
  const [urlInput, setUrlInput] = useState(initialLink?.url || '');
  const [caption, setCaption] = useState(initialLink?.caption || '');
  const [title, setTitle] = useState(initialLink?.title || '');
  const [imageUrl, setImageUrl] = useState(initialLink?.imageUrl || '');
  const [favicon, setFavicon] = useState(initialLink?.favicon || '');
  const [isVideo, setIsVideo] = useState(Boolean(initialLink?.isVideo));
  const [videoUrl, setVideoUrl] = useState(initialLink?.videoUrl || '');
  const [colorId, setColorId] = useState<StyledLinkColorId>(initialLink?.colorId || 'rose');
  const [rareEffectId, setRareEffectId] = useState<RareLinkEffectId>(
    initialLink?.rareEffectId || 'holo'
  );
  const [isFetchingMeta, setIsFetchingMeta] = useState(false);
  const [urlError, setUrlError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setUrlInput(initialLink?.url || '');
    setCaption(initialLink?.caption || '');
    setTitle(initialLink?.title || '');
    setImageUrl(initialLink?.imageUrl || '');
    setFavicon(initialLink?.favicon || '');
    setIsVideo(Boolean(initialLink?.isVideo));
    setVideoUrl(initialLink?.videoUrl || '');
    setColorId(initialLink?.colorId || 'rose');
    setRareEffectId(initialLink?.rareEffectId || 'holo');
    setUrlError('');
  }, [isOpen, initialLink]);

  if (!isOpen) return null;

  const normalizedUrl = normalizeHttpUrl(urlInput);
  const domain = normalizedUrl ? extractDomain(normalizedUrl) : 'tucky.online';

  const handleFetchMetadata = async () => {
    const clean = normalizeHttpUrl(urlInput);
    if (!clean) {
      setUrlError(isBR ? 'Digite uma URL válida.' : 'Enter a valid URL.');
      return;
    }
    setUrlError('');
    setIsFetchingMeta(true);
    try {
      const meta = await api.fetchMetadata(clean);
      setTitle(meta.title || extractDomain(clean));
      if (meta.imageUrl) setImageUrl(meta.imageUrl);
      if (meta.favicon) setFavicon(meta.favicon);
      const vid = Boolean(
        meta.isVideo ||
          meta.videoUrl ||
          isVideoLink({
            url: clean,
            domain: meta.domain || extractDomain(clean),
            isVideo: meta.isVideo,
            videoUrl: meta.videoUrl,
          } as Partial<LinkItem> as LinkItem)
      );
      setIsVideo(vid);
      if (meta.videoUrl) setVideoUrl(meta.videoUrl);
    } catch {
      if (!title) setTitle(extractDomain(clean));
    } finally {
      setIsFetchingMeta(false);
    }
  };

  const previewLink: StyledLinkAttachment = {
    url: normalizedUrl || 'https://tucky.online',
    title: title.trim() || (normalizedUrl ? domain : isBR ? 'Seu link incrível' : 'Your curated link'),
    domain,
    imageUrl: imageUrl || undefined,
    favicon: favicon || undefined,
    isVideo,
    videoUrl: videoUrl || undefined,
    caption: caption.trim() || undefined,
    colorId,
    rareEffectId,
  };

  const handleConfirm = () => {
    const clean = normalizeHttpUrl(urlInput);
    if (!clean) {
      setUrlError(isBR ? 'Cole um link válido antes de confirmar.' : 'Paste a valid URL first.');
      return;
    }
    onConfirm({
      url: clean,
      title: title.trim() || extractDomain(clean),
      domain: extractDomain(clean),
      imageUrl: imageUrl || undefined,
      favicon:
        favicon ||
        `https://www.google.com/s2/favicons?domain=${encodeURIComponent(extractDomain(clean))}&sz=128`,
      isVideo:
        isVideo ||
        isVideoLink({
          url: clean,
          domain: extractDomain(clean),
          videoUrl,
        } as Partial<LinkItem> as LinkItem),
      videoUrl: videoUrl || undefined,
      caption: caption.trim() || undefined,
      colorId,
      rareEffectId,
    });
  };

  return (
    <div className="fixed inset-0 z-[130] flex flex-col bg-[#FADCE8] tucky-composer-expand">
      {/* Header */}
      <div className="flex items-center justify-between border-b-2 border-[#4A1D2F]/15 px-4 py-3.5 bg-[#FFF0F6]/90 backdrop-blur-md">
        <button
          type="button"
          onClick={onBack}
          className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-black bg-white text-neutral-900 shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-pointer"
          aria-label={isBR ? 'Voltar' : 'Back'}
        >
          <ArrowLeft size={19} strokeWidth={2.5} />
        </button>

        <div className="text-center">
          <h3 className="text-sm font-black tracking-tight text-neutral-900">
            {isBR ? 'Link Estilizado' : 'Styled Link'}
          </h3>
          <p className="text-[11px] font-semibold text-neutral-500">
            {isBR ? 'Escolha a cor e o efeito raro' : 'Pick a color and rare effect'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleConfirm}
          disabled={!normalizedUrl}
          className="min-h-[42px] rounded-full border-2 border-[#4A1D2F] bg-[#F26398] px-4 py-1.5 text-xs font-black text-white shadow-[2px_2px_0px_#4A1D2F] disabled:opacity-45 cursor-pointer"
        >
          {isBR ? 'Usar link' : 'Attach'}
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-5 max-w-xl w-full mx-auto">
        {/* Live Preview */}
        <div>
          <div className="text-[11px] font-bold text-neutral-500 mb-2">
            {isBR ? 'Prévia no Feed' : 'Live Feed Preview'}
          </div>
          <StyledLinkCard link={previewLink} isBR={isBR} />
        </div>

        {/* URL & Title */}
        <div className="rounded-3xl border-2 border-black bg-white p-4 shadow-[3px_3px_0px_#000000] space-y-3">
          <div>
            <label className="block text-xs font-black text-neutral-900 mb-1.5">
              {isBR ? 'URL do link' : 'Link URL'}
            </label>
            <div className="flex gap-2">
              <div className="flex flex-1 items-center gap-2 rounded-2xl border-2 border-black bg-neutral-50 px-3 py-2 focus-within:bg-white">
                <Link2 size={15} className="text-neutral-500 shrink-0" />
                <input
                  type="url"
                  value={urlInput}
                  onChange={(e) => {
                    setUrlInput(e.target.value);
                    if (urlError) setUrlError('');
                  }}
                  onBlur={() => {
                    if (normalizeHttpUrl(urlInput) && !title) {
                      handleFetchMetadata();
                    }
                  }}
                  placeholder="https://instagram.com/reel/..."
                  className="w-full bg-transparent text-xs font-bold text-neutral-900 placeholder:text-neutral-400 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={handleFetchMetadata}
                disabled={isFetchingMeta || !urlInput.trim()}
                className="min-h-[42px] shrink-0 rounded-2xl border-2 border-black bg-white px-3 text-xs font-black text-neutral-900 shadow-[1.5px_1.5px_0px_#000000] hover:bg-neutral-50 disabled:opacity-45 cursor-pointer"
              >
                {isFetchingMeta ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : isBR ? (
                  'Buscar'
                ) : (
                  'Fetch'
                )}
              </button>
            </div>
            {urlError && (
              <p className="mt-1.5 text-[11px] font-bold text-rose-600">{urlError}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-black text-neutral-900 mb-1.5">
              {isBR ? 'Texto ou comentário no cartão do link' : 'Caption inside link card'}
            </label>
            <textarea
              rows={2}
              maxLength={140}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder={
                isBR
                  ? 'Ex.: Salvei esse achado e ficou incrível no meu cantinho!'
                  : 'Add a short note for this link...'
              }
              className="w-full rounded-2xl border-2 border-black bg-neutral-50 px-3 py-2 text-xs font-semibold text-neutral-900 focus:bg-white focus:outline-none resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-black text-neutral-900 mb-1.5">
              {isBR ? 'Título do link' : 'Link title'}
            </label>
            <input
              type="text"
              maxLength={100}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={isBR ? 'Título automático ou personalizado' : 'Auto or custom title'}
              className="w-full rounded-2xl border-2 border-black bg-neutral-50 px-3 py-2 text-xs font-bold text-neutral-900 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {/* Color Picker */}
        <div className="rounded-3xl border-2 border-black bg-white p-4 shadow-[3px_3px_0px_#000000] space-y-2.5">
          <div className="text-xs font-black text-neutral-900">
            {isBR ? 'Cor do cartão do link' : 'Link card color'}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {STYLED_LINK_COLORS.map((col) => {
              const selected = colorId === col.id;
              return (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => setColorId(col.id)}
                  style={{ background: col.surfaceBg }}
                  className={`flex min-h-[44px] items-center justify-between gap-1.5 rounded-2xl border-2 border-black px-2.5 py-2 text-left transition-transform cursor-pointer ${
                    selected ? 'ring-2 ring-[#F26398] scale-[1.02]' : 'opacity-85 hover:opacity-100'
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full border border-black"
                      style={{ backgroundColor: col.swatchColor }}
                    />
                    <span className="truncate text-[11px] font-black text-neutral-900">
                      {isBR ? col.labelPt.split(' ')[0] : col.labelEn.split(' ')[0]}
                    </span>
                  </div>
                  {selected && <Check size={13} strokeWidth={3} className="shrink-0 text-neutral-900" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Rare Effect Picker */}
        <div className="rounded-3xl border-2 border-black bg-white p-4 shadow-[3px_3px_0px_#000000] space-y-2.5">
          <div className="text-xs font-black text-neutral-900">
            {isBR ? 'Efeito raro do link' : 'Rare link effect'}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {RARE_LINK_EFFECTS.map((eff) => {
              const selected = rareEffectId === eff.id;
              return (
                <button
                  key={eff.id}
                  type="button"
                  onClick={() => setRareEffectId(eff.id)}
                  className={`flex min-h-[54px] flex-col justify-center rounded-2xl border-2 border-[#4A1D2F] px-3 py-2 text-left transition-all cursor-pointer ${
                    selected
                      ? 'bg-[#F26398] text-white shadow-[2px_2px_0px_#4A1D2F]'
                      : 'bg-[#FFF8FB] text-[#4A1D2F] hover:bg-[#FFEAF2]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-black">
                      {isBR ? eff.labelPt : eff.labelEn}
                    </span>
                    {selected && <Check size={13} strokeWidth={3} />}
                  </div>
                  <span className="text-[10px] font-semibold opacity-75 leading-tight mt-0.5">
                    {isBR ? eff.descPt : eff.descEn}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
