import React, { useState } from 'react';
import { Download, Printer, X, Check, Sparkles } from 'lucide-react';
import { NoteItem } from '../../types';
import { getNoteFont } from './notesThemes';
import { resolveNoteBannerUrl } from './notesBanners';
import { useNotesCatalog } from './notesCatalogStore';
import { findStickerById } from './notesStickers';
import { renderFormattedTextNodes, isSafeImageSrc } from './notesSanitize';
import { useI18n } from '../../context/I18nContext';

interface NoteExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  note: NoteItem;
  isBR?: boolean;
  onShowToast: (msg: string) => void;
}

export const NoteExportModal: React.FC<NoteExportModalProps> = ({
  isOpen,
  onClose,
  note,
  onShowToast,
}) => {
  const { locale } = useI18n();
  const isBR = locale === 'pt-BR';
  const [includeBranding, setIncludeBranding] = useState(true);
  const [isExportingPng, setIsExportingPng] = useState(false);
  const { getTheme, banners } = useNotesCatalog();

  if (!isOpen) return null;

  const theme = getTheme(note.themeId);
  const titleFont = getNoteFont(note.fontConfig?.titleFont || theme.defaultTitleFont);
  const bodyFont = getNoteFont(note.fontConfig?.bodyFont || theme.defaultBodyFont);
  const accentColor = note.colorConfig?.accentColor || theme.accent;
  const primaryText = note.colorConfig?.textColor || theme.textPrimary;
  const bannerUrl = resolveNoteBannerUrl(note.banner, banners);

  const handleExportPng = async () => {
    setIsExportingPng(true);
    try {
      await document.fonts?.ready;
      const scale = 2;
      const width = 760;
      const padding = 44;
      const innerWidth = width - padding * 2;

      // Measure required height cleanly on an offscreen canvas context
      const measureCanvas = document.createElement('canvas');
      const mCtx = measureCanvas.getContext('2d');
      if (!mCtx) throw new Error('Canvas unavailable');

      const wrapTextLines = (text: string, font: string, maxW: number): string[] => {
        mCtx.font = font;
        const paragraphs = (text || '').split('\n');
        const lines: string[] = [];
        for (const p of paragraphs) {
          const words = p.split(/\s+/);
          let current = '';
          for (const word of words) {
            const candidate = current ? `${current} ${word}` : word;
            if (mCtx.measureText(candidate).width > maxW && current) {
              lines.push(current);
              current = word;
            } else {
              current = candidate;
            }
          }
          lines.push(current);
        }
        return lines;
      };

      const titleLines = wrapTextLines(note.title || (isBR ? 'Nota sem título' : 'Untitled note'), `700 34px ${titleFont.canvasFamily}`, innerWidth);
      const subtitleLines = note.subtitle
        ? wrapTextLines(note.subtitle, `400 18px ${bodyFont.canvasFamily}`, innerWidth)
        : [];

      let estimatedHeight = padding;
      if (bannerUrl) estimatedHeight += 240;
      estimatedHeight += 28 + titleLines.length * 42;
      if (subtitleLines.length > 0) estimatedHeight += 10 + subtitleLines.length * 26;
      estimatedHeight += 28;

      for (const b of note.contentBlocks || []) {
        if (b.type === 'divider') {
          estimatedHeight += 28;
        } else if (b.type === 'link') {
          estimatedHeight += 96;
        } else if (b.type === 'image') {
          estimatedHeight += 210;
        } else if (b.type === 'sticker') {
          estimatedHeight += 72;
        } else {
          const textVal = b.text || '';
          const lines = wrapTextLines(textVal, `400 19px ${bodyFont.canvasFamily}`, innerWidth - 40);
          estimatedHeight += Math.max(1, lines.length) * 28 + 14;
        }
      }

      if (note.noteDate || note.mood) estimatedHeight += 48;
      if (includeBranding) estimatedHeight += 46;
      estimatedHeight += padding;

      const totalHeight = Math.max(540, Math.min(3600, estimatedHeight));
      const canvas = document.createElement('canvas');
      canvas.width = width * scale;
      canvas.height = totalHeight * scale;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas context failed');

      ctx.scale(scale, scale);

      // Background
      ctx.fillStyle = theme.canvasBg;
      ctx.fillRect(0, 0, width, totalHeight);

      // Card container
      const cardX = 20;
      const cardY = 20;
      const cardW = width - 40;
      const cardH = totalHeight - 40;

      ctx.fillStyle = theme.cardSurface;
      ctx.strokeStyle = theme.border;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardW, cardH, 28);
      ctx.fill();
      ctx.stroke();

      let cursorY = cardY;

      // Banner image
      if (bannerUrl) {
        try {
          const img = await new Promise<HTMLImageElement>((resolve, reject) => {
            const el = new Image();
            el.crossOrigin = 'anonymous';
            el.onload = () => resolve(el);
            el.onerror = () => reject(new Error('Image load error'));
            el.src = bannerUrl;
          });
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(cardX, cardY, cardW, 220, [28, 28, 0, 0]);
          ctx.clip();
          const scaleCover = Math.max(cardW / img.width, 220 / img.height);
          const dw = img.width * scaleCover;
          const dh = img.height * scaleCover;
          ctx.drawImage(img, cardX + (cardW - dw) / 2, cardY + (220 - dh) / 2, dw, dh);
          ctx.restore();
          cursorY += 220;
        } catch {
          cursorY += 24;
        }
      } else {
        cursorY += 24;
      }

      cursorY += 32;

      // Title
      ctx.fillStyle = primaryText;
      ctx.font = `700 34px ${titleFont.canvasFamily}`;
      for (const line of titleLines) {
        ctx.fillText(line, padding, cursorY);
        cursorY += 42;
      }

      // Subtitle
      if (subtitleLines.length > 0) {
        cursorY += 4;
        ctx.fillStyle = theme.textSecondary;
        ctx.font = `400 18px ${bodyFont.canvasFamily}`;
        for (const line of subtitleLines) {
          ctx.fillText(line, padding, cursorY);
          cursorY += 26;
        }
      }

      // Divider
      cursorY += 10;
      ctx.strokeStyle = theme.divider;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(padding, cursorY);
      ctx.lineTo(width - padding, cursorY);
      ctx.stroke();
      cursorY += 28;

      // Blocks
      let numberedIdx = 1;
      for (const b of note.contentBlocks || []) {
        if (b.type === 'divider') {
          ctx.strokeStyle = theme.divider;
          ctx.beginPath();
          ctx.moveTo(padding, cursorY);
          ctx.lineTo(width - padding, cursorY);
          ctx.stroke();
          cursorY += 26;
          continue;
        }

        if (b.type === 'link') {
          ctx.fillStyle = theme.elevatedSurface;
          ctx.strokeStyle = theme.border;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(padding, cursorY - 14, innerWidth, 74, 16);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = primaryText;
          ctx.font = `600 16px ${bodyFont.canvasFamily}`;
          ctx.fillText((b.linkTitle || b.linkUrl || '').slice(0, 56), padding + 18, cursorY + 14);
          ctx.fillStyle = theme.textSecondary;
          ctx.font = `400 13px ${bodyFont.canvasFamily}`;
          ctx.fillText((b.linkDomain || b.linkUrl || '').slice(0, 64), padding + 18, cursorY + 38);
          cursorY += 86;
          continue;
        }

        if (b.type === 'image') {
          ctx.fillStyle = theme.elevatedSurface;
          ctx.beginPath();
          ctx.roundRect(padding, cursorY - 12, innerWidth, 160, 16);
          ctx.fill();
          if (b.imageUrl) {
            try {
              const blockImg = await new Promise<HTMLImageElement>((resolve, reject) => {
                const el = new Image();
                el.crossOrigin = 'anonymous';
                el.onload = () => resolve(el);
                el.onerror = () => reject(new Error('Image error'));
                el.src = b.imageUrl!;
              });
              ctx.save();
              ctx.beginPath();
              ctx.roundRect(padding, cursorY - 12, innerWidth, 160, 16);
              ctx.clip();
              const r = Math.max(innerWidth / blockImg.width, 160 / blockImg.height);
              ctx.drawImage(blockImg, padding + (innerWidth - blockImg.width * r) / 2, cursorY - 12 + (160 - blockImg.height * r) / 2, blockImg.width * r, blockImg.height * r);
              ctx.restore();
            } catch {}
          }
          cursorY += 186;
          continue;
        }

        if (b.type === 'sticker') {
          if (b.stickerCaption) {
            ctx.fillStyle = accentColor;
            ctx.font = `700 22px 'Caveat', cursive`;
            ctx.fillText(`✦ ${b.stickerCaption}`, padding + 12, cursorY + 14);
          }
          cursorY += 54;
          continue;
        }

        let prefix = '';
        if (b.type === 'checklist') {
          prefix = b.checked ? '☑ ' : '☐ ';
        } else if (b.type === 'bullet_list') {
          prefix = '• ';
        } else if (b.type === 'numbered_list') {
          prefix = `${numberedIdx++}. `;
        }

        const isHeading = b.type === 'heading';
        const isQuote = b.type === 'quote' || b.type === 'callout';
        const fontSpec = isHeading ? `700 23px ${titleFont.canvasFamily}` : `400 19px ${bodyFont.canvasFamily}`;
        const textLines = wrapTextLines(`${prefix}${b.text || ''}`, fontSpec, innerWidth - (isQuote ? 32 : 8));

        if (isQuote) {
          ctx.fillStyle = accentColor;
          ctx.fillRect(padding, cursorY - 14, 4, textLines.length * 28 + 8);
        }

        ctx.fillStyle = b.textColor || (b.type === 'caption' ? theme.textSecondary : primaryText);
        ctx.font = fontSpec;
        for (const line of textLines) {
          ctx.fillText(line, padding + (isQuote ? 16 : 0), cursorY + 4);
          cursorY += 28;
        }
        cursorY += 10;
      }

      // Metadata footer
      if (note.noteDate || note.mood) {
        cursorY += 8;
        ctx.fillStyle = theme.textSecondary;
        ctx.font = `500 14px ${bodyFont.canvasFamily}`;
        const metaStr = [note.noteDate, note.mood].filter(Boolean).join('   •   ');
        ctx.fillText(metaStr, padding, cursorY);
      }

      // Optional Tucky subtle watermark
      if (includeBranding) {
        ctx.fillStyle = theme.textMuted;
        ctx.font = `600 12px 'Inter', sans-serif`;
        ctx.fillText(
          isBR ? 'Tucky Notes — Muito mais que notas. Seu cantinho.' : 'Tucky Notes — Not just notes. Your little space.',
          padding,
          cardY + cardH - 18
        );
      }

      const dataUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      const safeName = (note.title || 'tucky-note').toLowerCase().replace(/[^a-z0-9]+/gi, '-').slice(0, 40) || 'tucky-note';
      a.download = `${safeName}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      onShowToast(isBR ? 'Imagem PNG exportada com sucesso!' : 'PNG exported successfully!');
    } catch (err) {
      console.error('[Export PNG Error]:', err);
      onShowToast(isBR ? 'Não foi possível gerar o PNG.' : 'Unable to export PNG.');
    } finally {
      setIsExportingPng(false);
    }
  };

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="tucky-notes-surface relative flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border-2 border-neutral-800 bg-[#FAF6EE] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-black/10 px-5 py-3.5">
          <div>
            <h3 className="text-base font-black text-neutral-900">
              {isBR ? 'Compartilhar e Exportar' : 'Share & Export'}
            </h3>
            <p className="text-[11px] font-semibold text-neutral-500">
              {isBR ? 'Suas notas são sempre privadas até você exportar' : 'Your notes stay private until you export'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-black/15 bg-white text-neutral-800 hover:bg-neutral-100 cursor-pointer"
            aria-label={isBR ? 'Fechar' : 'Close'}
          >
            <X size={18} />
          </button>
        </div>

        {/* Preview Area (Also print target) */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          <div
            id="tucky-note-print-root"
            className="tucky-note-themed overflow-hidden rounded-3xl border shadow-lg transition-all"
            style={{
              backgroundColor: theme.cardSurface,
              borderColor: theme.border,
              color: primaryText,
              ['--note-text-primary' as any]: primaryText,
            }}
          >
            {bannerUrl && (
              <div className="relative h-40 w-full overflow-hidden">
                <img src={bannerUrl} alt={note.title || 'Banner'} className="h-full w-full object-cover" />
              </div>
            )}

            <div className="p-5 sm:p-6">
              <h2
                className="text-2xl font-bold leading-snug"
                style={{ fontFamily: titleFont.cssFamily, color: primaryText }}
              >
                {note.title || (isBR ? 'Nota sem título' : 'Untitled note')}
              </h2>
              {note.subtitle && (
                <p
                  className="mt-1.5 text-sm leading-relaxed"
                  style={{ fontFamily: bodyFont.cssFamily, color: theme.textSecondary }}
                >
                  {note.subtitle}
                </p>
              )}

              <div className="my-4 h-px w-full" style={{ backgroundColor: theme.divider }} />

              <div className="space-y-3" style={{ fontFamily: bodyFont.cssFamily }}>
                {(note.contentBlocks || []).map((block) => {
                  if (block.type === 'divider') {
                    return <div key={block.id} className="my-3 h-px w-full" style={{ backgroundColor: theme.divider }} />;
                  }
                  if (block.type === 'image' && isSafeImageSrc(block.imageUrl)) {
                    return (
                      <figure key={block.id} className="overflow-hidden rounded-2xl border" style={{ borderColor: theme.border }}>
                        <img src={block.imageUrl} alt={block.imageCaption || ''} className="max-h-60 w-full object-cover" />
                        {block.imageCaption && (
                          <figcaption className="px-3 py-1.5 text-xs" style={{ color: theme.textSecondary }}>
                            {block.imageCaption}
                          </figcaption>
                        )}
                      </figure>
                    );
                  }
                  if (block.type === 'link') {
                    return (
                      <div
                        key={block.id}
                        className="flex items-center gap-3 rounded-2xl border p-3"
                        style={{ backgroundColor: theme.elevatedSurface, borderColor: theme.border }}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold" style={{ color: primaryText }}>
                            {block.linkTitle || block.linkUrl}
                          </p>
                          <p className="truncate text-[11px]" style={{ color: theme.textSecondary }}>
                            {block.linkDomain || block.linkUrl}
                          </p>
                        </div>
                      </div>
                    );
                  }
                  if (block.type === 'sticker') {
                    const def = findStickerById(block.stickerId);
                    return (
                      <div key={block.id} className="flex items-center gap-3 py-1">
                        {def ? def.renderSvg(56) : null}
                        {block.stickerCaption && (
                          <span className="font-handwriting text-xl font-bold" style={{ color: accentColor }}>
                            {block.stickerCaption}
                          </span>
                        )}
                      </div>
                    );
                  }
                  if (block.type === 'checklist') {
                    return (
                      <div key={block.id} className="flex items-start gap-2.5 text-sm">
                        <span
                          className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px]"
                          style={{
                            borderColor: block.checked ? accentColor : theme.textSecondary,
                            backgroundColor: block.checked ? accentColor : 'transparent',
                            color: theme.accentContrast,
                          }}
                        >
                          {block.checked ? <Check size={11} strokeWidth={3} /> : null}
                        </span>
                        <span className={block.checked ? 'line-through opacity-70' : ''}>
                          {renderFormattedTextNodes(block.text, block.runs, block.textColor)}
                        </span>
                      </div>
                    );
                  }
                  return (
                    <p
                      key={block.id}
                      className={block.type === 'heading' ? 'text-lg font-bold' : block.type === 'quote' ? 'border-l-2 pl-3 italic' : 'text-sm leading-relaxed'}
                      style={{
                        fontFamily: block.type === 'heading' ? titleFont.cssFamily : bodyFont.cssFamily,
                        borderColor: block.type === 'quote' ? accentColor : undefined,
                        color: block.textColor || primaryText,
                      }}
                    >
                      {renderFormattedTextNodes(block.text, block.runs, block.textColor)}
                    </p>
                  );
                })}
              </div>

              {(note.noteDate || note.mood) && (
                <div className="mt-5 flex items-center justify-between pt-3 text-xs" style={{ borderTop: `1px solid ${theme.divider}`, color: theme.textSecondary }}>
                  <span>{[note.noteDate, note.mood].filter(Boolean).join(' • ')}</span>
                </div>
              )}

              {includeBranding && (
                <div className="mt-4 flex items-center gap-1.5 text-[10px] font-semibold tracking-wide" style={{ color: theme.textMuted }}>
                  <Sparkles size={11} />
                  <span>
                    Tucky Notes — {isBR ? 'Muito mais que notas. Seu cantinho.' : 'Not just notes. Your little space.'}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Controls */}
        <div className="border-t border-black/10 bg-white px-5 py-4 space-y-3">
          <label className="flex items-center justify-between text-xs font-bold text-neutral-700 cursor-pointer">
            <span>{isBR ? 'Incluir assinatura sutil do Tucky Notes' : 'Include subtle Tucky Notes branding'}</span>
            <input
              type="checkbox"
              checked={includeBranding}
              onChange={(e) => setIncludeBranding(e.target.checked)}
              className="h-4 w-4 accent-[#FFC629]"
            />
          </label>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleExportPng}
              disabled={isExportingPng}
              className="flex items-center justify-center gap-2 rounded-2xl border-2 border-black bg-[#FFC629] px-4 py-2.5 text-xs font-black text-black shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none hover:bg-[#FFD54A] disabled:opacity-60 cursor-pointer"
            >
              <Download size={16} strokeWidth={2.5} />
              <span>{isExportingPng ? (isBR ? 'Gerando...' : 'Rendering...') : (isBR ? 'Exportar PNG' : 'Export PNG')}</span>
            </button>
            <button
              type="button"
              onClick={handlePrintPdf}
              className="flex items-center justify-center gap-2 rounded-2xl border-2 border-black bg-white px-4 py-2.5 text-xs font-black text-neutral-900 shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none hover:bg-neutral-50 cursor-pointer"
            >
              <Printer size={16} strokeWidth={2.5} />
              <span>{isBR ? 'Salvar PDF' : 'Save as PDF'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
