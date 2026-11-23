import React, { useEffect, useRef, useState } from 'react';
import { NoteItem } from '../../types';
import { useNotesCatalog } from './notesCatalogStore';
import { PhysicalBookCoverContent } from './PhysicalBookCard';
import { NotePagePreview } from './NotePagePreview';
import { getSavedShelfThemeId, ShelfThemeId } from './shelfThemes';

export interface BookOriginRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface BookOpenOverlayProps {
  note: NoteItem | null;
  originRect: BookOriginRect | null;
  isBR: boolean;
  shelfThemeId?: ShelfThemeId;
  onComplete: () => void;
}

export const BookOpenOverlay: React.FC<BookOpenOverlayProps> = ({
  note,
  originRect,
  isBR,
  shelfThemeId,
  onComplete,
}) => {
  const [phase, setPhase] = useState<'origin' | 'lift' | 'open' | 'reveal'>('origin');
  const { getTheme } = useNotesCatalog();
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!note) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setPhase('open');
      const doneTimer = setTimeout(() => onCompleteRef.current(), 240);
      return () => clearTimeout(doneTimer);
    }

    // ~2.22s calm, contemplative 3D hardcover opening ritual
    setPhase('origin');
    const raf1 = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setPhase('lift');
      });
    });

    const openTimer = setTimeout(() => setPhase('open'), 620);
    const revealTimer = setTimeout(() => setPhase('reveal'), 1820);
    const completeTimer = setTimeout(() => onCompleteRef.current(), 2220);

    return () => {
      cancelAnimationFrame(raf1);
      clearTimeout(openTimer);
      clearTimeout(revealTimer);
      clearTimeout(completeTimer);
    };
  }, [note?.id]);

  if (!note) return null;

  const theme = getTheme(note.themeId);
  const activeShelfThemeId = shelfThemeId || getSavedShelfThemeId();
  const isPinkY2K = activeShelfThemeId === 'pink-ivy';

  // Responsive focal size of the lifted & opened book so real note content is comfortably legible
  const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 844;
  const maxByHeight = Math.round((vh * 0.76) / 1.38);
  const targetW = Math.max(250, Math.min(356, Math.round(vw * 0.84), maxByHeight));
  const targetH = Math.round(targetW * 1.38);

  // Render full NotePagePreview at natural reading width and scale crisply to fit open book page
  const renderWidth = 400;
  const pageScale = (targetW - 10) / renderWidth;

  let initialTransform = 'translate3d(0px, 28px, 0) scale(0.45)';
  if (originRect) {
    const dx = originRect.left + originRect.width / 2 - vw / 2;
    const dy = originRect.top + originRect.height / 2 - vh / 2;
    const scaleRatio = Math.max(0.28, Math.min(1, originRect.width / targetW));
    initialTransform = `translate3d(${Math.round(dx)}px, ${Math.round(dy)}px, 0) scale(${scaleRatio.toFixed(3)})`;
  }

  const isLifted = phase === 'lift' || phase === 'open' || phase === 'reveal';
  const isCoverOpen = phase === 'open' || phase === 'reveal';
  const isReveal = phase === 'reveal';

  const haloBackground = isPinkY2K
    ? 'radial-gradient(circle, rgba(255,214,236,0.46) 0%, rgba(255,176,218,0.22) 38%, rgba(255,152,208,0.06) 64%, transparent 76%)'
    : 'radial-gradient(circle, rgba(255,232,140,0.72) 0%, rgba(255,198,41,0.34) 38%, rgba(255,175,20,0.08) 64%, transparent 76%)';

  const openBookShadow = isPinkY2K
    ? '0 26px 64px rgba(0,0,0,0.58), 0 0 36px rgba(255,180,220,0.32)'
    : '0 26px 64px rgba(0,0,0,0.65), 0 0 48px rgba(255,212,92,0.48)';

  const pageLightSweep = isPinkY2K
    ? 'linear-gradient(95deg, rgba(255,194,228,0.26) 0%, rgba(255,232,245,0.12) 45%, transparent 85%)'
    : 'linear-gradient(95deg, rgba(255,218,108,0.44) 0%, rgba(255,244,205,0.16) 45%, transparent 85%)';

  const endpaperGlow = isPinkY2K
    ? 'radial-gradient(circle at 70% 35%, rgba(255,188,224,0.26), transparent 65%)'
    : 'radial-gradient(circle at 70% 35%, rgba(255,212,92,0.35), transparent 65%)';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden pointer-events-none select-none"
      aria-hidden="true"
    >
      {/* Dimmed shelf backdrop centering user attention on the book */}
      <div
        className="absolute inset-0 transition-all duration-700 ease-out"
        style={{
          backgroundColor: isLifted
            ? isPinkY2K
              ? 'rgba(26, 14, 21, 0.72)'
              : 'rgba(9, 7, 5, 0.80)'
            : 'rgba(9, 7, 5, 0)',
          backdropFilter: isLifted ? 'blur(7px)' : 'blur(0px)',
        }}
      />

      {/* Ambient halo radiating behind the book (weak Y2K pink glow on pink theme) */}
      <div
        className="absolute transition-all duration-1000 ease-out"
        style={{
          width: targetW * 2.1,
          height: targetW * 2.1,
          borderRadius: '9999px',
          background: haloBackground,
          transform: isReveal
            ? 'scale(1.32)'
            : isCoverOpen
            ? 'scale(1.16)'
            : isLifted
            ? 'scale(0.84)'
            : 'scale(0.25)',
          opacity: isPinkY2K
            ? isReveal
              ? 0.24
              : isCoverOpen
              ? 0.72
              : isLifted
              ? 0.45
              : 0
            : isReveal
            ? 0.35
            : isCoverOpen
            ? 1
            : isLifted
            ? 0.65
            : 0,
          filter: 'blur(11px)',
        }}
      />

      {/* Light rays blooming gently as the cover opens */}
      <div
        className={`${isPinkY2K ? 'tucky-book-rays-pink' : 'tucky-book-rays'} absolute`}
        style={{
          width: targetW * 1.95,
          height: targetW * 1.95,
          opacity: isPinkY2K
            ? isReveal
              ? 0.16
              : isCoverOpen
              ? 0.54
              : 0
            : isReveal
            ? 0.22
            : isCoverOpen
            ? 0.72
            : 0,
          transform: isCoverOpen ? 'scale(1.12) rotate(14deg)' : 'scale(0.45) rotate(0deg)',
          transition: 'transform 1250ms cubic-bezier(0.16, 1, 0.3, 1), opacity 900ms ease-out',
        }}
      />

      {/* 3D Physical Book Container gliding smoothly from shelf rect to focal center */}
      <div
        style={{
          width: targetW,
          height: targetH,
          perspective: '1800px',
          transform: isReveal
            ? 'translate3d(0px, 0px, 0) scale(1.06)'
            : isLifted
            ? 'translate3d(0px, 0px, 0) scale(1)'
            : initialTransform,
          transition: 'transform 860ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <div className="relative h-full w-full" style={{ transformStyle: 'preserve-3d' }}>
          {/* Layered Back Cover Board */}
          <div
            className="pointer-events-none absolute top-[4px] right-0 bottom-0 left-[4px] rounded-r-[14px] rounded-l-[5px] border"
            style={{
              backgroundColor: theme.elevatedSurface,
              borderColor: theme.border,
              boxShadow: isCoverOpen ? openBookShadow : '0 18px 40px rgba(0,0,0,0.52)',
            }}
          />

          {/* Realistic Right & Bottom Page Stack Edges */}
          <div
            className="tucky-book-paper-edge-right pointer-events-none absolute top-[6px] right-[3px] bottom-[6px] w-[7px] rounded-r-[4px]"
            aria-hidden="true"
          />
          <div
            className="tucky-book-paper-edge-bottom pointer-events-none absolute right-[6px] bottom-[3px] left-[10px] h-[6px] rounded-b-[4px]"
            aria-hidden="true"
          />

          {/* REAL NOTE PAGE CONTENT (Revealed crisply as the cover opens) */}
          <div
            className="absolute top-[2px] left-[2px] h-[calc(100%-7px)] w-[calc(100%-8px)] overflow-hidden rounded-r-[14px] rounded-l-[5px] border"
            style={{
              backgroundColor: theme.cardSurface,
              borderColor: theme.border,
            }}
          >
            {/* Left page gutter crease shading */}
            <div
              className="pointer-events-none absolute inset-y-0 left-0 z-20 w-5"
              style={{
                background: 'linear-gradient(90deg, rgba(0,0,0,0.22) 0%, rgba(0,0,0,0.05) 45%, transparent 100%)',
              }}
            />

            {/* Scaled Real Note Page (banner, title, subtitle, blocks, stickers, links) */}
            <div
              className="origin-top-left"
              style={{
                width: renderWidth,
                transform: `scale(${pageScale})`,
              }}
            >
              <NotePagePreview
                note={note}
                isBR={isBR}
                frameless
                disableInteractiveLinks
              />
            </div>

            {/* Soft opening light sweep clearing smoothly so text stays legible */}
            <div
              className="pointer-events-none absolute inset-0 z-30 transition-opacity duration-900 ease-out"
              style={{
                background: pageLightSweep,
                opacity: isReveal ? 0 : isCoverOpen ? 0.5 : 0.88,
              }}
            />
          </div>

          {/* 3D SWINGING FRONT HARDCOVER LEAF */}
          <div
            className="absolute top-0 left-0 h-[calc(100%-6px)] w-[calc(100%-7px)]"
            style={{
              transformOrigin: 'left center',
              transformStyle: 'preserve-3d',
              transform: isCoverOpen ? 'rotateY(-136deg)' : 'rotateY(0deg)',
              opacity: isReveal ? 0 : 1,
              transition:
                'transform 1180ms cubic-bezier(0.22, 1, 0.36, 1), opacity 420ms ease-out',
            }}
          >
            {/* Front Face of Hardcover (matches shelf book design) */}
            <div
              className="absolute inset-0 overflow-hidden rounded-r-[12px] rounded-l-[4px] border"
              style={{
                borderColor: theme.border,
                backfaceVisibility: 'hidden',
                boxShadow: isCoverOpen
                  ? '-10px 18px 34px rgba(0,0,0,0.45)'
                  : '6px 14px 30px rgba(0,0,0,0.42)',
              }}
            >
              <PhysicalBookCoverContent
                note={note}
                isBR={isBR}
                sizeVariant="hero"
              />
            </div>

            {/* Inside Cover Endpaper Face (visible briefly as cover swings past 90deg) */}
            <div
              className="absolute inset-0 overflow-hidden rounded-l-[12px] rounded-r-[4px] border"
              style={{
                backgroundColor: theme.elevatedSurface,
                borderColor: theme.border,
                backfaceVisibility: 'hidden',
                transform: 'rotateY(180deg)',
                boxShadow: 'inset 0 0 28px rgba(0,0,0,0.18)',
              }}
            >
              <div
                className="h-full w-full opacity-35"
                style={{ background: endpaperGlow }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
