import React, { useState } from 'react';
import { Plus, Clipboard, Hash, Loader2 } from 'lucide-react';
import { useI18n } from '../context/I18nContext';

interface QuickSaveBarProps {
  onSave: (url: string) => void;
  onEmptySubmit: () => void;
  isLoading?: boolean;
}

export const QuickSaveBar: React.FC<QuickSaveBarProps> = ({
  onSave,
  onEmptySubmit,
  isLoading = false,
}) => {
  const [urlInput, setUrlInput] = useState('');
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
    // If clipboard empty or denied, trigger empty check
    if (!urlInput.trim()) {
      onEmptySubmit();
    }
  };

  return (
    <div className="px-5 pt-3 pb-4 select-none">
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
            className="absolute right-3 p-1 text-neutral-500 hover:text-neutral-900 active:scale-95 transition-transform"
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
          className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl border-2.5 border-black bg-[#FDC835] text-black shadow-[3px_3px_0px_#000000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0px_#000000] hover:bg-[#ffcf3e] transition-all disabled:opacity-70"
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
    </div>
  );
};
