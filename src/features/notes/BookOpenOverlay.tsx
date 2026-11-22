import React, { useEffect, useRef, useState } from 'react';
import { NoteItem } from '../../types';
import { useNotesCatalog } from './notesCatalogStore';
import { PhysicalBookCoverContent } from './PhysicalBookCard';
import { NotePagePreview } from './NotePagePreview';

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
  onComplete: () => void;
}

export const BookOpenOverlay: React.FC<BookOpenOverlayProps> = ({
  note,
  originRect,
  isBR,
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
      const doneTimer = setTimeout(() => onCompleteRef.current(), 200);
      return () => clearTimeout(doneTimer);
    }

    // ~1.22s calm, immersive golden hardcover opening ritual
    setPhase('origin');
    const raf1 = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setPhase('lift');
      });
    });

    const openTimer = setTimeout(() => setPhase('open'), 320);
    const revealTimer = setTimeout(() => setPhase('reveal'), 960);
    const completeTimer = setTimeout(() => onCompleteRef.current(), 1240);

    return () => {
      cancelAnimationFrame(raf1);
      clearTimeout(openTimer);
      clearTimeout(revealTimer);
      clearTimeout(completeTimer);
    };
  }, [note?.id]);

  if (!note) return null;

  const theme = getTheme(note.themeId);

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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden pointer-events-none select-none"
      aria-hidden="true"
    >
      {/* Dimmed shelf backdrop centering user attention on the book */}
      <div
        className="absolute inset-0 transition-all duration-500 ease-out"
        style={{
          backgroundColor: isLifted ? 'rgba(9, 7, 5, 0.80)' : 'rgba(9, 7, 5, 0)',
          backdropFilter: isLifted ? 'blur(7px)' : 'blur(0px)',
        }}
      />

      {/* Ambient warm golden halo radiating behind the book */}
      <div
        className="absolute transition-all duration-700 ease-out"
        style={{
          width: targetW * 2.1,
          height: targetW * 2.1,
          borderRadius: '9999px',
          background:
            'radial-gradient(circle, rgba(255,232,140,0.72) 0%, rgba(255,198,41,0.34) 38%, rgba(255,175,20,0.08) 64%, transparent 76%)',
          transform: isReveal
            ? 'scale(1.32)'
            : isCoverOpen
            ? 'scale(1.16)'
            : isLifted
            ? 'scale(0.84)'
            : 'scale(0.25)',
          opacity: isReveal ? 0.35 : isCoverOpen ? 1 : isLifted ? 0.65 : 0,
          filter: 'blur(10px)',
        }}
      />

      {/* Golden light rays blooming softly as the cover opens */}
      <div
        className="tucky-book-rays absolute"
        style={{
          width: targetW * 1.95,
          height: targetW * 1.95,
          opacity: isReveal ? 0.22 : isCoverOpen ? 0.72 : 0,
          transform: isCoverOpen ? 'scale(1.12) rotate(14deg)' : 'scale(0.45) rotate(0deg)',
          transition: 'transform 760ms cubic-bezier(0.16, 1, 0.3, 1), opacity 520ms ease-out',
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
          transition: 'transform 560ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <div className="relative h-full w-full" style={{ transformStyle: 'preserve-3d' }}>
          {/* Layered Back Cover Board */}
          <div
            className="pointer-events-none absolute top-[4px] right-0 bottom-0 left-[4px] rounded-r-[14px] rounded-l-[5px] border"
            style={{
              backgroundColor: theme.elevatedSurface,
              borderColor: theme.border,
              boxShadow: isCoverOpen
                ? '0 26px 64px rgba(0,0,0,0.65), 0 0 48px rgba(255,212,92,0.48)'
                : '0 18px 40px rgba(0,0,0,0.52)',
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

            {/* Warm golden opening light sweep that softly clears so text is 100% legible */}
            <div
              className="pointer-events-none absolute inset-0 z-30 transition-opacity duration-500 ease-out"
              style={{
                background:
                  'linear-gradient(95deg, rgba(255,218,108,0.44) 0%, rgba(255,244,205,0.16) 45%, transparent 85%)',
                opacity: isReveal ? 0 : isCoverOpen ? 0.55 : 0.9,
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
                'transform 680ms cubic-bezier(0.22, 1, 0.36, 1), opacity 280ms ease-out',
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
                style={{
                  background: `radial-gradient(circle at 70% 35%, rgba(255,212,92,0.35), transparent 65%)`,
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
