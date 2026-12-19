import React, { useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { compressImageFile } from '../utils/shareUtils';
import {
  DuotoneClipboardIcon,
  DuotoneHashIcon,
  DuotonePlusIcon,
  StopMotionPhotoIcon,
} from './DuotoneIcons';

interface QuickSaveBarProps {
  onSave: (rawInput: string) => void;
  onEmptySubmit: () => void;
  onSelectImage?: (imageDataUrl: string, fileName?: string) => void;
  isLoading?: boolean;
}

export const QuickSaveBar: React.FC<QuickSaveBarProps> = ({
  onSave,
  onEmptySubmit,
  onSelectImage,
  isLoading = false,
}) => {
  const [urlInput, setUrlInput] = useState('');
  const [isCompressingImage, setIsCompressingImage] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const { t, country } = useI18n();
  const isBR = country === 'BR';

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) {
      onEmptySubmit();
      return;
    }
    onSave(trimmed);
    setUrlInput('');
  };

  const handlePasteClipboard = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const text = await navigator.clipboard.readText();
        if (text && text.trim()) {
          setUrlInput(text.trim());
          return;
        }
      }
    } catch (err) {
      console.warn('Clipboard read error:', err);
    }
    if (!urlInput.trim()) {
      onEmptySubmit();
    }
  };

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onSelectImage) return;
    setIsCompressingImage(true);
    try {
      const { dataUrl } = await compressImageFile(file);
      onSelectImage(dataUrl, file.name);
    } catch (err) {
      console.warn('Image compression error:', err);
    } finally {
      setIsCompressingImage(false);
    }
  };

  return (
    <div className="px-5 pt-3 pb-3 select-none">
      {/* Bold Headline */}
      <div className="mb-4">
        <h1 className="text-3xl sm:text-4xl font-black leading-[1.08] tracking-tight text-neutral-900">
          {t.headline1}
          <br />
          {t.headline2}
        </h1>
      </div>

      {/* Input + Stop-Motion Photo Icon Button + Yellow Plus Button */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1 flex items-center rounded-2xl border-2.5 border-black bg-white shadow-[3px_3px_0px_#000000] transition-all focus-within:ring-2 focus-within:ring-black">
          <div className="pl-3 pr-1.5 text-neutral-500 shrink-0">
            <DuotoneHashIcon size={18} />
          </div>

          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder={t.quickSavePlaceholder}
            className="min-w-0 w-full bg-transparent py-3.5 pr-10 text-sm font-semibold text-neutral-900 placeholder:text-neutral-400 focus:outline-none"
            disabled={isLoading}
          />

          {/* Paste from Clipboard Button */}
          <button
            type="button"
            onClick={handlePasteClipboard}
            className="absolute right-2 flex h-9 w-9 items-center justify-center rounded-xl text-neutral-500 hover:text-neutral-900 active:scale-95 transition-transform cursor-pointer"
            title={t.pasteFromClipboard}
            aria-label={t.pasteFromClipboard}
          >
            <DuotoneClipboardIcon size={18} />
          </button>
        </div>

        {/* Icon-Only Stop-Motion Photo Button (Inline next to +) */}
        {onSelectImage && (
          <>
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              onChange={handleImagePick}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              disabled={isCompressingImage || isLoading}
              className="flex h-[50px] w-[50px] sm:h-[52px] sm:w-[52px] shrink-0 items-center justify-center rounded-2xl border-2.5 border-black bg-white text-neutral-900 shadow-[3px_3px_0px_#000000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0px_#000000] hover:bg-neutral-50 transition-all disabled:opacity-70 cursor-pointer"
              aria-label={isBR ? 'Salvar foto ou print' : 'Save photo or screenshot'}
              title={isBR ? 'Salvar foto ou print' : 'Save photo or screenshot'}
            >
              {isCompressingImage ? (
                <Loader2 size={22} className="animate-spin" />
              ) : (
                <StopMotionPhotoIcon size={24} />
              )}
            </button>
          </>
        )}

        {/* Big Yellow Plus Button */}
        <button
          type="submit"
          disabled={isLoading}
          className="flex h-[50px] w-[50px] sm:h-[52px] sm:w-[52px] shrink-0 items-center justify-center rounded-2xl border-2.5 border-black bg-[#F26398] text-white shadow-[3px_3px_0px_#000000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0px_#000000] hover:bg-[#E04B83] transition-all disabled:opacity-70 cursor-pointer"
          aria-label={t.save}
          title={t.save}
        >
          {isLoading ? (
            <Loader2 size={24} className="animate-spin text-black" />
          ) : (
            <DuotonePlusIcon size={26} />
          )}
        </button>
      </form>
    </div>
  );
};
