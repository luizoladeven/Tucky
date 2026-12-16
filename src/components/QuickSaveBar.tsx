import React, { useRef, useState } from 'react';
import { Plus, Clipboard, Hash, Loader2, Image as ImageIcon, Share2 } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { compressImageFile } from '../utils/shareUtils';

interface QuickSaveBarProps {
  onSave: (rawInput: string) => void;
  onEmptySubmit: () => void;
  onSelectImage?: (imageDataUrl: string, fileName?: string) => void;
  onOpenShareSimulator?: () => void;
  isLoading?: boolean;
}

export const QuickSaveBar: React.FC<QuickSaveBarProps> = ({
  onSave,
  onEmptySubmit,
  onSelectImage,
  onOpenShareSimulator,
  isLoading = false,
}) => {
  const [urlInput, setUrlInput] = useState('');
  const [isCompressingImage, setIsCompressingImage] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const { t } = useI18n();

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

      {/* Input + Action Button Form */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2.5">
        <div className="relative flex-1 flex items-center rounded-2xl border-2.5 border-black bg-white shadow-[3px_3px_0px_#000000] transition-all focus-within:ring-2 focus-within:ring-black">
          <div className="pl-3.5 pr-1.5 text-neutral-400">
            <Hash size={18} strokeWidth={2.5} />
          </div>

          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder={t.quickSavePlaceholder}
            className="w-full bg-transparent py-3.5 pr-10 text-sm font-semibold text-neutral-900 placeholder:text-neutral-400 focus:outline-none"
            disabled={isLoading}
          />

          {/* Paste from Clipboard Button */}
          <button
            type="button"
            onClick={handlePasteClipboard}
            className="absolute right-2.5 flex h-9 w-9 items-center justify-center rounded-xl text-neutral-500 hover:text-neutral-900 active:scale-95 transition-transform cursor-pointer"
            title={t.pasteFromClipboard}
            aria-label={t.pasteFromClipboard}
          >
            <Clipboard size={18} strokeWidth={2.2} />
          </button>
        </div>

        {/* Big Yellow Plus Button */}
        <button
          type="submit"
          disabled={isLoading}
          className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl border-2.5 border-black bg-[#FDC835] text-black shadow-[3px_3px_0px_#000000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0px_#000000] hover:bg-[#ffcf3e] transition-all disabled:opacity-70 cursor-pointer"
          aria-label={t.save}
          title={t.save}
        >
          {isLoading ? (
            <Loader2 size={24} className="animate-spin text-black" />
          ) : (
            <Plus size={26} strokeWidth={2.8} />
          )}
        </button>
      </form>

      {/* Compact secondary quick triggers: Print/Foto & Share Simulator */}
      {(onSelectImage || onOpenShareSimulator) && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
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
                disabled={isCompressingImage}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border-2 border-black bg-white px-3 py-1.5 text-xs font-black text-neutral-900 shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none hover:bg-neutral-50 transition-all cursor-pointer whitespace-nowrap"
              >
                {isCompressingImage ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <ImageIcon size={14} strokeWidth={2.4} />
                )}
                <span>Print / Foto</span>
              </button>
            </>
          )}

          {onOpenShareSimulator && (
            <button
              type="button"
              onClick={onOpenShareSimulator}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border-2 border-black bg-white px-3 py-1.5 text-xs font-black text-neutral-900 shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none hover:bg-neutral-50 transition-all cursor-pointer whitespace-nowrap"
            >
              <Share2 size={14} strokeWidth={2.4} />
              <span>Simular app</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
