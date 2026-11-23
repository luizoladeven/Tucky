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

interface FakeJournalPageSpec {
  dateLabelPt: string;
  dateLabelEn: string;
  headingWidth: string;
  lineWidths: string[];
  doodle: 'star' | 'leaf' | 'heart' | 'moon' | 'flower' | 'spark';
  hasChecklist?: boolean;
}

const FAKE_JOURNAL_PAGES: FakeJournalPageSpec[] = [
  {
    dateLabelPt: 'Capítulo I · Manhã',
    dateLabelEn: 'Chapter I · Morning',
    headingWidth: '58%',
    lineWidths: ['90%', '84%', '92%', '68%', '88%', '76%', '85%', '52%'],
    doodle: 'leaf',
    hasChecklist: true,
  },
  {
    dateLabelPt: 'Anotações de dia calmo',
    dateLabelEn: 'Quiet afternoon notes',
    headingWidth: '64%',
    lineWidths: ['86%', '94%', '78%', '90%', '62%', '84%', '72%'],
    doodle: 'flower',
  },
  {
    dateLabelPt: 'Ideias & rascunhos',
    dateLabelEn: 'Ideas & quick sketches',
    headingWidth: '52%',
    lineWidths: ['88%', '72%', '95%', '80%', '91%', '66%', '79%', '45%'],
    doodle: 'star',
    hasChecklist: true,
  },
  {
    dateLabelPt: 'Pequenos lembretes',
    dateLabelEn: 'Little reminders',
    headingWidth: '60%',
    lineWidths: ['92%', '82%', '74%', '89%', '77%', '85%', '58%'],
    doodle: 'heart',
  },
  {
    dateLabelPt: 'Memórias recentes',
    dateLabelEn: 'Recent memories',
    headingWidth: '55%',
    lineWidths: ['84%', '91%', '69%', '88%', '93%', '71%', '60%'],
    doodle: 'moon',
  },
  {
    dateLabelPt: 'Página de hoje',
    dateLabelEn: "Today's entry",
    headingWidth: '62%',
    lineWidths: ['90%', '78%', '86%', '94%', '65%', '82%', '48%'],
    doodle: 'spark',
    hasChecklist: true,
  },
];

// Cascading timings: crisp brisk start, progressively calmer deceleration to final reveal (~3.5s total)
const PAGE_FLIP_START_MS = [900, 1180, 1500, 1860, 2260, 2700];
const PAGE_FLIP_DURATION_MS = [660, 720, 780, 840, 910, 970];

const JournalDoodleSvg: React.FC<{ kind: FakeJournalPageSpec['doodle']; accent: string }> = ({
  kind,
  accent,
}) => {
  switch (kind) {
    case 'flower':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="7" r="3" stroke={accent} strokeWidth="1.4" opacity="0.65" />
          <circle cx="16.8" cy="10.5" r="3" stroke={accent} strokeWidth="1.4" opacity="0.65" />
          <circle cx="15" cy="16" r="3" stroke={accent} strokeWidth="1.4" opacity="0.65" />
          <circle cx="9" cy="16" r="3" stroke={accent} strokeWidth="1.4" opacity="0.65" />
          <circle cx="7.2" cy="10.5" r="3" stroke={accent} strokeWidth="1.4" opacity="0.65" />
          <circle cx="12" cy="12" r="2" fill={accent} opacity="0.45" />
        </svg>
      );
    case 'leaf':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M5 19C6 11 11 6 19 5C18 13 13 18 5 19Z"
            stroke={accent}
            strokeWidth="1.45"
            strokeLinejoin="round"
            opacity="0.65"
          />
          <path d="M5 19L15 9" stroke={accent} strokeWidth="1.2" strokeLinecap="round" opacity="0.55" />
        </svg>
      );
    case 'heart':
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 19.5C12 19.5 5 14.8 5 9.6C5 7.2 6.8 5.5 9 5.5C10.5 5.5 11.5 6.3 12 7.4C12.5 6.3 13.5 5.5 15 5.5C17.2 5.5 19 7.2 19 9.6C19 14.8 12 19.5 12 19.5Z"
            stroke={accent}
            strokeWidth="1.45"
            strokeLinejoin="round"
            opacity="0.68"
          />
        </svg>
      );
    case 'moon':
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M17.5 14.5C14.2 15.2 10.8 13.1 10.1 9.8C9.7 8.1 10.2 6.4 11.2 5.1C7.9 5.6 5.6 8.7 6.1 12.1C6.6 15.8 10.1 18.4 13.8 17.9C15.5 17.6 16.9 16.3 17.5 14.5Z"
            stroke={accent}
            strokeWidth="1.45"
            strokeLinejoin="round"
            opacity="0.65"
          />
        </svg>
      );
    case 'star':
    default:
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 4.5L14.1 9.4L19.4 10L15.4 13.6L16.6 18.8L12 16L7.4 18.8L8.6 13.6L4.6 10L9.9 9.4L12 4.5Z"
            stroke={accent}
            strokeWidth="1.4"
            strokeLinejoin="round"
            opacity="0.65"
          />
        </svg>
      );
  }
};

export const BookOpenOverlay: React.FC<BookOpenOverlayProps> = ({
  note,
  originRect,
  isBR,
  shelfThemeId,
  onComplete,
}) => {
  const [isZoomed, setIsZoomed] = useState(false);
  const [isCoverOpen, setIsCoverOpen] = useState(false);
  const [isCoverPastHalf, setIsCoverPastHalf] = useState(false);
  const [flippedCount, setFlippedCount] = useState(0);
  const [isSettle, setIsSettle] = useState(false);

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
      setIsZoomed(true);
      setIsCoverOpen(true);
      setIsCoverPastHalf(true);
      setFlippedCount(FAKE_JOURNAL_PAGES.length);
      setIsSettle(true);
      const doneTimer = setTimeout(() => onCompleteRef.current(), 240);
      return () => clearTimeout(doneTimer);
    }

    setIsZoomed(false);
    setIsCoverOpen(false);
    setIsCoverPastHalf(false);
    setFlippedCount(0);
    setIsSettle(false);

    const timers: Array<ReturnType<typeof setTimeout>> = [];
    const raf1 = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setIsZoomed(true);
      });
    });

    // Hinged cover begins swinging open smoothly while zoom decelerates
    timers.push(setTimeout(() => setIsCoverOpen(true), 360));
    timers.push(setTimeout(() => setIsCoverPastHalf(true), 740));

    // Sequential 6 fake journal pages turning right -> left
    PAGE_FLIP_START_MS.forEach((ms, index) => {
      timers.push(
        setTimeout(() => {
          setFlippedCount(index + 1);
        }, ms)
      );
    });

    // Calm final settle once all 6 fake pages have turned aside, revealing real NotePagePreview underneath
    timers.push(setTimeout(() => setIsSettle(true), 3120));
    timers.push(setTimeout(() => onCompleteRef.current(), 3520));

    return () => {
      cancelAnimationFrame(raf1);
      timers.forEach((t) => clearTimeout(t));
    };
  }, [note?.id]);

  if (!note) return null;

  const theme = getTheme(note.themeId);
  const activeShelfThemeId = shelfThemeId || getSavedShelfThemeId();
  const isPinkY2K = activeShelfThemeId === 'pink-ivy';
  const accentColor = note.colorConfig?.accentColor || theme.accent || '#C7799B';

  const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 844;
  const maxByHeight = Math.round((vh * 0.74) / 1.38);
  const targetW = Math.max(248, Math.min(344, Math.round(vw * 0.8), maxByHeight));
  const targetH = Math.round(targetW * 1.38);

  const renderWidth = 400;
  const pageScale = (targetW - 12) / renderWidth;

  let initialTransform = 'translate3d(0px, 28px, 0) scale(0.42)';
  if (originRect) {
    const dx = originRect.left + originRect.width / 2 - vw / 2;
    const dy = originRect.top + originRect.height / 2 - vh / 2;
    const scaleRatio = Math.max(0.28, Math.min(1, originRect.width / targetW));
    initialTransform = `translate3d(${Math.round(dx)}px, ${Math.round(dy)}px, 0) scale(${scaleRatio.toFixed(3)})`;
  }

  // Slight rightward shift while open so the hinged left cover spine remains anchored cleanly in view
  const openShiftX = isCoverOpen ? Math.min(26, Math.round(vw * 0.06)) : 0;

  const currentTransform = isSettle
    ? `translate3d(${openShiftX}px, 0px, 0) scale(1.06)`
    : isZoomed
    ? `translate3d(${openShiftX}px, 0px, 0) scale(1)`
    : initialTransform;

  const haloBackground = isPinkY2K
    ? 'radial-gradient(circle, rgba(255,214,236,0.44) 0%, rgba(255,176,218,0.20) 38%, rgba(255,152,208,0.05) 64%, transparent 76%)'
    : 'radial-gradient(circle, rgba(255,232,140,0.68) 0%, rgba(255,198,41,0.32) 38%, rgba(255,175,20,0.08) 64%, transparent 76%)';

  const openBookShadow = isPinkY2K
    ? '0 26px 64px rgba(0,0,0,0.56), 0 0 36px rgba(255,180,220,0.32)'
    : '0 26px 64px rgba(0,0,0,0.62), 0 0 44px rgba(255,212,92,0.42)';

  const endpaperGlow = isPinkY2K
    ? 'radial-gradient(circle at 70% 35%, rgba(255,188,224,0.28), transparent 65%)'
    : 'radial-gradient(circle at 70% 35%, rgba(255,212,92,0.34), transparent 65%)';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden pointer-events-none select-none"
      aria-hidden="true"
    >
      {/* Dimmed shelf backdrop focusing attention smoothly onto the opening book */}
      <div
        className="absolute inset-0 transition-all duration-1000 ease-out"
        style={{
          backgroundColor: isZoomed
            ? isPinkY2K
              ? 'rgba(26, 14, 21, 0.72)'
              : 'rgba(9, 7, 5, 0.80)'
            : 'rgba(9, 7, 5, 0)',
          backdropFilter: isZoomed ? 'blur(7px)' : 'blur(0px)',
        }}
      />

      {/* Ambient halo radiating behind the book (soft Y2K pink glow in pink theme) */}
      <div
        className="absolute transition-all duration-1000 ease-out"
        style={{
          width: targetW * 2.15,
          height: targetW * 2.15,
          borderRadius: '9999px',
          background: haloBackground,
          transform: isSettle
            ? 'scale(1.28)'
            : isCoverOpen
            ? 'scale(1.16)'
            : isZoomed
            ? 'scale(0.84)'
            : 'scale(0.25)',
          opacity: isPinkY2K
            ? isSettle
              ? 0.28
              : isCoverOpen
              ? 0.68
              : isZoomed
              ? 0.44
              : 0
            : isSettle
            ? 0.36
            : isCoverOpen
            ? 0.94
            : isZoomed
            ? 0.6
            : 0,
          filter: 'blur(12px)',
        }}
      />

      {/* Soft radial rays blooming gently while pages flip */}
      <div
        className={`${isPinkY2K ? 'tucky-book-rays-pink' : 'tucky-book-rays'} absolute`}
        style={{
          width: targetW * 1.95,
          height: targetW * 1.95,
          opacity: isPinkY2K
            ? isSettle
              ? 0.2
              : isCoverOpen
              ? 0.52
              : 0
            : isSettle
            ? 0.24
            : isCoverOpen
            ? 0.68
            : 0,
          transform: isCoverOpen ? 'scale(1.12) rotate(16deg)' : 'scale(0.45) rotate(0deg)',
          transition: 'transform 1600ms cubic-bezier(0.08, 0.88, 0.22, 1), opacity 1000ms ease-out',
        }}
      />

      {/* 3D Physical Book Container: Fast-start / Slow-finish Deceleration Curve */}
      <div
        style={{
          width: targetW,
          height: targetH,
          perspective: '1850px',
          transform: currentTransform,
          transition: isSettle
            ? 'transform 620ms cubic-bezier(0.16, 1, 0.3, 1)'
            : 'transform 1150ms cubic-bezier(0.06, 0.9, 0.18, 1)',
        }}
      >
        <div className="relative h-full w-full" style={{ transformStyle: 'preserve-3d' }}>
          {/* Solid Back Hardcover Board */}
          <div
            className="pointer-events-none absolute top-[5px] right-0 bottom-0 left-[5px] rounded-r-[14px] rounded-l-[5px] border"
            style={{
              backgroundColor: theme.elevatedSurface,
              borderColor: theme.border,
              boxShadow: isCoverOpen ? openBookShadow : '0 18px 42px rgba(0,0,0,0.52)',
              transform: 'translateZ(-2px)',
            }}
          />

          {/* Thick Right & Bottom Stacked Paper Edges */}
          <div
            className="tucky-book-paper-edge-right pointer-events-none absolute top-[5px] right-[2px] bottom-[7px] w-[10px] rounded-r-[4px]"
            aria-hidden="true"
          />
          <div
            className="tucky-book-paper-edge-bottom pointer-events-none absolute right-[7px] bottom-[2px] left-[9px] h-[9px] rounded-b-[4px]"
            aria-hidden="true"
          />

          {/* REAL NOTE PAGE CONTENT (Resting beneath the 6 flipping journal sheets — revealed seamlessly on the 6th page turn) */}
          <div
            className="absolute top-[2px] left-[2px] h-[calc(100%-8px)] w-[calc(100%-10px)] overflow-hidden rounded-r-[13px] rounded-l-[4px] border"
            style={{
              backgroundColor: theme.cardSurface,
              borderColor: theme.border,
              transform: 'translateZ(0px)',
              zIndex: 1,
            }}
          >
            {/* Left page gutter crease shadow */}
            <div
              className="pointer-events-none absolute inset-y-0 left-0 z-20 w-5"
              style={{
                background:
                  'linear-gradient(90deg, rgba(0,0,0,0.22) 0%, rgba(0,0,0,0.06) 45%, transparent 100%)',
              }}
            />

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

            {/* Subtle warm shadow from turning pages that clears smoothly by the 6th page */}
            <div
              className="pointer-events-none absolute inset-0 z-30 transition-opacity duration-700 ease-out"
              style={{
                background: isPinkY2K
                  ? 'linear-gradient(95deg, rgba(45,16,32,0.24) 0%, rgba(255,214,236,0.12) 55%, transparent 90%)'
                  : 'linear-gradient(95deg, rgba(28,18,8,0.26) 0%, rgba(255,244,205,0.12) 55%, transparent 90%)',
                opacity: flippedCount >= FAKE_JOURNAL_PAGES.length ? 0 : 0.72,
              }}
            />
          </div>

          {/* 6 SEQUENTIAL FAKE JOURNAL PAGES FLIPPING RIGHT -> LEFT AROUND SPINE */}
          {FAKE_JOURNAL_PAGES.map((pageSpec, idx) => {
            const isFlipped = idx < flippedCount;
            const durationMs = PAGE_FLIP_DURATION_MS[idx] || 820;
            // Pages stack cleanly on the right before flipping, and in reverse order on the left after flipping
            const layerZ = isFlipped ? 10 + idx : 26 - idx;
            const zDepth = isFlipped ? 0.5 + idx * 0.4 : 1 + (FAKE_JOURNAL_PAGES.length - idx) * 0.5;

            return (
              <div
                key={`journal-page-${idx}`}
                className="pointer-events-none absolute top-[2px] left-[2px] h-[calc(100%-8px)] w-[calc(100%-10px)]"
                style={{
                  transformOrigin: 'left center',
                  transformStyle: 'preserve-3d',
                  zIndex: layerZ,
                  transform: isFlipped
                    ? `translateZ(${zDepth}px) rotateY(-163deg)`
                    : `translateZ(${zDepth}px) rotateY(0deg)`,
                  transition: `transform ${durationMs}ms cubic-bezier(0.14, 0.84, 0.28, 1)`,
                }}
              >
                {/* FRONT FACE OF FAKE JOURNAL SHEET */}
                <div
                  className="tucky-journal-fake-page absolute inset-0 overflow-hidden rounded-r-[12px] rounded-l-[3px] border border-[#D8C7A8]"
                  style={{
                    backfaceVisibility: 'hidden',
                    boxShadow: isFlipped
                      ? '-6px 8px 18px rgba(32, 20, 10, 0.24)'
                      : '2px 4px 12px rgba(32, 20, 10, 0.16)',
                  }}
                >
                  {/* Simulated Handwritten Journal Header, Margin, Lines & Doodle */}
                  <div className="flex h-full flex-col justify-between p-5 pl-10">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="text-[10px] font-bold tracking-wide"
                          style={{ color: '#8A6F56', fontFamily: 'Georgia, serif' }}
                        >
                          {isBR ? pageSpec.dateLabelPt : pageSpec.dateLabelEn}
                        </span>
                        <JournalDoodleSvg kind={pageSpec.doodle} accent={accentColor} />
                      </div>

                      {/* Simulated handwritten title stroke */}
                      <div
                        className="mt-2.5 h-[5px] rounded-full opacity-55"
                        style={{
                          width: pageSpec.headingWidth,
                          backgroundColor: '#5B4534',
                        }}
                      />

                      {/* Simulated handwritten journal paragraphs & checkboxes */}
                      <div className="mt-5 space-y-3.5">
                        {pageSpec.lineWidths.map((w, lineIdx) => (
                          <div key={lineIdx} className="flex items-center gap-2">
                            {pageSpec.hasChecklist && lineIdx % 3 === 1 && (
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-[3px] border"
                                style={{
                                  borderColor: accentColor,
                                  backgroundColor: lineIdx === 1 ? accentColor : 'transparent',
                                  opacity: 0.65,
                                }}
                              />
                            )}
                            <div
                              className="h-[2.5px] rounded-full"
                              style={{
                                width: w,
                                backgroundColor: lineIdx % 2 === 0 ? '#7E6957' : '#9C8774',
                                opacity: 0.42,
                              }}
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Bottom tiny page number */}
                    <div className="flex items-center justify-between text-[9px] font-semibold text-[#A18B75]">
                      <span>···</span>
                      <span className="tabular-nums">{idx + 1}</span>
                    </div>
                  </div>
                </div>

                {/* BACK FACE OF FAKE JOURNAL SHEET (Visible as page arches past 90deg onto the left stack) */}
                <div
                  className="tucky-journal-fake-page absolute inset-0 overflow-hidden rounded-l-[12px] rounded-r-[3px] border border-[#D4C3A3]"
                  style={{
                    backfaceVisibility: 'hidden',
                    transform: 'rotateY(180deg)',
                    boxShadow: 'inset -10px 0 22px rgba(48, 30, 12, 0.16)',
                  }}
                >
                  <div className="flex h-full flex-col justify-between p-5 pr-9 opacity-45">
                    <div className="space-y-3.5 pt-8">
                      {pageSpec.lineWidths.slice(0, 5).map((w, lineIdx) => (
                        <div
                          key={lineIdx}
                          className="ml-auto h-[2px] rounded-full bg-[#8D7763]"
                          style={{ width: w, opacity: 0.38 }}
                        />
                      ))}
                    </div>
                    <span className="text-[9px] font-semibold text-[#A18B75] tabular-nums">
                      {idx + 1}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}

          {/* 3D HINGED FRONT HARDCOVER (Always stays attached to spine — never disappears mid-animation) */}
          <div
            className="absolute top-0 left-0 h-[calc(100%-7px)] w-[calc(100%-9px)]"
            style={{
              transformOrigin: 'left center',
              transformStyle: 'preserve-3d',
              zIndex: isCoverPastHalf ? 5 : 40,
              transform: isCoverOpen
                ? 'translateZ(10px) rotateY(-162deg)'
                : 'translateZ(10px) rotateY(0deg)',
              transition: 'transform 1120ms cubic-bezier(0.12, 0.86, 0.26, 1)',
            }}
          >
            {/* Front Face of Hardcover (exact match to shelf book) */}
            <div
              className="absolute inset-0 overflow-hidden rounded-r-[12px] rounded-l-[4px] border"
              style={{
                borderColor: theme.border,
                backfaceVisibility: 'hidden',
                boxShadow: isCoverOpen
                  ? '-12px 18px 34px rgba(0,0,0,0.42)'
                  : '6px 14px 30px rgba(0,0,0,0.42)',
              }}
            >
              <PhysicalBookCoverContent
                note={note}
                isBR={isBR}
                sizeVariant="hero"
              />
            </div>

            {/* Inside Cover Endpaper Face (remains firmly attached on the left side after cover opens) */}
            <div
              className="absolute inset-0 overflow-hidden rounded-l-[12px] rounded-r-[4px] border"
              style={{
                backgroundColor: theme.elevatedSurface,
                borderColor: theme.border,
                backfaceVisibility: 'hidden',
                transform: 'rotateY(180deg)',
                boxShadow: 'inset -12px 0 28px rgba(0,0,0,0.22)',
              }}
            >
              <div
                className="h-full w-full opacity-45"
                style={{ background: endpaperGlow }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
