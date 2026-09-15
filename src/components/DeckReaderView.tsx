import React, { useState, useRef } from 'react';
import { motion, AnimatePresence, useMotionValue, useTransform, animate } from 'motion/react';
import { ArrowLeft, ArrowRight, ExternalLink, Info, Folder, Play } from 'lucide-react';
import { LinkItem, Collection } from '../types';
import { useI18n } from '../context/I18nContext';

interface DeckReaderViewProps {
  isOpen: boolean;
  links: LinkItem[];
  collection: Collection;
  initialIndex?: number;
  onClose: () => void;
  onOpenUrl: (url: string) => void;
  onOpenDetail: (link: LinkItem) => void;
}

export const DeckReaderView: React.FC<DeckReaderViewProps> = ({
  isOpen,
  links,
  collection,
  initialIndex = 0,
  onClose,
  onOpenUrl,
  onOpenDetail,
}) => {
  const { country } = useI18n();
  const isBR = country === 'BR';
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [isAnimating, setIsAnimating] = useState(false);
  const isDraggingRef = useRef(false);

  // Smooth 1:1 Motion values for touch & drag
  const dragX = useMotionValue(0);

  // Organic rotation: tilts proportionally with finger movement (max ±9 deg for realistic weight)
  const cardRotate = useTransform(dragX, [-320, 0, 320], [-9, 0, 9]);

  // Subtle opacity decrease as card flies far off screen
  const cardOpacity = useTransform(dragX, [-400, -220, 0, 220, 400], [0.6, 1, 1, 1, 0.6]);

  // Underlying card transforms: rises and straightens as top card is dragged away
  const nextCardScale = useTransform(dragX, [-280, 0, 280], [1, 0.95, 1]);
  const nextCardRotate = useTransform(dragX, [-280, 0, 280], [0, 2.8, 0]);
  const nextCardX = useTransform(dragX, [-280, 0, 280], [0, 6, 0]);
  const nextCardY = useTransform(dragX, [-280, 0, 280], [0, 6, 0]);
  const nextCardOpacity = useTransform(dragX, [-280, 0, 280], [1, 0.88, 1]);

  if (!isOpen || links.length === 0) return null;

  const total = links.length;
  const currentLink = links[currentIndex] || links[0];
  const nextLink = currentIndex < total - 1 ? links[currentIndex + 1] : null;

  // Smoothly advances to next card with exit animation
  const goToNext = async () => {
    if (currentIndex >= total - 1 || isAnimating) return;
    setIsAnimating(true);
    const exitTarget = typeof window !== 'undefined' ? -window.innerWidth * 0.95 : -400;
    await animate(dragX, exitTarget, {
      duration: 0.28,
      ease: [0.25, 1, 0.5, 1],
    });
    setCurrentIndex((prev) => Math.min(prev + 1, total - 1));
    dragX.set(0);
    setIsAnimating(false);
  };

  // Smoothly returns to previous card
  const goToPrev = async () => {
    if (currentIndex <= 0 || isAnimating) return;
    setIsAnimating(true);
    const enterFrom = typeof window !== 'undefined' ? -window.innerWidth * 0.8 : -350;
    setCurrentIndex((prev) => Math.max(prev - 1, 0));
    dragX.set(enterFrom);
    await animate(dragX, 0, {
      type: 'spring',
      stiffness: 340,
      damping: 28,
      mass: 0.85,
    });
    setIsAnimating(false);
  };

  const getPlatformInfo = (url: string, domain: string) => {
    const lower = url.toLowerCase();
    if (lower.includes('threads.net')) {
      return { name: 'Threads', icon: '🧵' };
    }
    if (lower.includes('twitter.com') || lower.includes('x.com')) {
      return { name: 'X', icon: '𝕏' };
    }
    if (lower.includes('instagram.com')) {
      return { name: 'Instagram', icon: '📸' };
    }
    if (lower.includes('tiktok.com')) {
      return { name: 'TikTok', icon: '🎵' };
    }
    if (lower.includes('youtube.com') || lower.includes('youtu.be')) {
      return { name: 'YouTube', icon: '▶️' };
    }
    if (lower.includes('linkedin.com')) {
      return { name: 'LinkedIn', icon: '💼' };
    }
    if (lower.includes('github.com')) {
      return { name: 'GitHub', icon: '🐙' };
    }
    if (lower.includes('whatsapp.com') || lower.includes('wa.me')) {
      return { name: 'WhatsApp', icon: '💬' };
    }
    return { name: domain.replace(/^www\./, ''), icon: '🔗' };
  };

  const renderCardContent = (link: LinkItem, isTopCard: boolean) => {
    const platform = getPlatformInfo(link.url, link.domain);

    return (
      <div className="w-full h-full flex flex-col justify-between select-none pointer-events-none">
        {/* Top Media / Thumbnail Area */}
        <div className="relative aspect-[4/3] w-full bg-neutral-900 border-b-2.5 border-black overflow-hidden shrink-0">
          {link.imageUrl ? (
            <img
              src={link.imageUrl}
              alt={link.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover select-none pointer-events-none"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-[#FFF7D6] text-neutral-800 p-6 text-center">
              <span className="text-4xl mb-2">{platform.icon}</span>
              <span className="text-sm font-black text-neutral-900 truncate max-w-[200px]">
                {link.domain}
              </span>
            </div>
          )}

          {/* Video Play badge if video */}
          {link.isVideo && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-black shadow-lg border-2 border-black">
                <Play size={22} className="fill-black text-black ml-0.5" />
              </div>
            </div>
          )}

          {/* Badges Bar (Bottom-Left: Platform & Collection, matching Screenshot_20260913-172848.png) */}
          <div className="absolute bottom-3 left-3 flex items-center gap-1.5 z-10 pointer-events-auto">
            {/* Platform pill */}
            <div className="flex items-center gap-1.5 rounded-xl border-2 border-black bg-white px-2.5 py-1 text-xs font-black text-neutral-900 shadow-[1.5px_1.5px_0px_#000000]">
              {link.favicon ? (
                <img
                  src={link.favicon}
                  alt=""
                  className="h-3.5 w-3.5 rounded-xs object-contain"
                  onError={(e) => (e.currentTarget.style.display = 'none')}
                />
              ) : (
                <span className="text-xs">{platform.icon}</span>
              )}
              <span>{platform.name}</span>
            </div>

            {/* Collection pill */}
            <div className="flex items-center gap-1.5 rounded-xl border-2 border-black bg-white px-2.5 py-1 text-xs font-black text-neutral-900 shadow-[1.5px_1.5px_0px_#000000]">
              <Folder size={13} strokeWidth={2.4} className="text-neutral-800" />
              <span className="truncate max-w-[120px]">{collection.name}</span>
            </div>
          </div>
        </div>

        {/* Middle Information Area */}
        <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between overflow-y-auto bg-white">
          <div>
            <h3 className="text-base sm:text-lg font-black text-neutral-900 leading-tight line-clamp-2">
              {link.title || link.url}
            </h3>

            {link.description && (
              <p className="mt-2 text-xs sm:text-sm font-medium text-neutral-700 line-clamp-4 leading-relaxed">
                {link.description}
              </p>
            )}

            {link.tags && link.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2.5">
                {link.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-lg border border-black/30 bg-neutral-100 px-2 py-0.5 text-[10px] font-bold text-neutral-700"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Bottom "View details" Action Button */}
          <div className="pt-3 pointer-events-auto">
            <div className="border-t border-black/10 mb-3" />
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (isTopCard && !isDraggingRef.current) {
                  onOpenDetail(link);
                }
              }}
              className="w-full flex items-center justify-center gap-2 rounded-xl border-2 border-black bg-white py-2.5 text-xs font-black text-neutral-900 shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none hover:bg-neutral-50 cursor-pointer transition-all"
            >
              <Info size={15} strokeWidth={2.4} />
              <span>{isBR ? 'Ver detalhes' : 'View details'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="fixed inset-0 z-50 flex flex-col justify-between bg-[#FAF6EE] select-none overflow-hidden touch-none"
      >
        {/* Top Header Bar */}
        <div className="w-full max-w-md mx-auto pt-4 px-5 pb-2">
          <div className="flex items-center justify-between">
            {/* Counter (1 of 2) centered optically */}
            <div className="w-12" />

            <span className="text-base font-black text-neutral-900 tracking-tight">
              {currentIndex + 1} {isBR ? 'de' : 'of'} {total}
            </span>

            {/* Exit Button */}
            <button
              onClick={onClose}
              className="flex items-center justify-center rounded-xl border-2.5 border-black bg-white px-3.5 py-1.5 text-xs font-black text-neutral-900 shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none hover:bg-neutral-50 cursor-pointer transition-all"
            >
              <span>{isBR ? 'Sair' : 'Exit'}</span>
            </button>
          </div>

          {/* Segmented Progress Bar (matching Screenshot_20260913-172848.png) */}
          <div className="mt-3.5 flex items-center gap-2 w-full">
            {links.map((_, idx) => (
              <div
                key={idx}
                className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                  idx <= currentIndex
                    ? 'bg-[#FDC835] border border-black/20'
                    : 'bg-neutral-200'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Main Swipable Card Area with Realistic Deck Stack */}
        <div className="flex-1 flex items-center justify-center px-5 py-2 w-full max-w-md mx-auto relative overflow-hidden">
          <div className="relative w-full h-[62vh] max-h-[580px] min-h-[460px] flex items-center justify-center">
            {/* UNDERLYING CARD (Revealed underneath while dragging, as in Screenshot_20260913-172854.png) */}
            {nextLink && (
              <motion.div
                key={`under-${nextLink.id}`}
                style={{
                  scale: nextCardScale,
                  rotate: nextCardRotate,
                  x: nextCardX,
                  y: nextCardY,
                  opacity: nextCardOpacity,
                }}
                className="absolute inset-0 z-10 w-full rounded-[28px] border-2.5 border-black bg-white shadow-[5px_5px_0px_#000000] overflow-hidden flex flex-col justify-between pointer-events-none"
              >
                {renderCardContent(nextLink, false)}
              </motion.div>
            )}

            {/* ACTIVE TOP CARD (Draggable with 1:1 finger tracking, physics momentum, and spring bounce) */}
            <motion.div
              key={`active-${currentLink.id}`}
              style={{
                x: dragX,
                rotate: cardRotate,
                opacity: cardOpacity,
                touchAction: 'none',
              }}
              drag={!isAnimating ? 'x' : false}
              dragConstraints={false}
              dragElastic={1}
              onDragStart={() => {
                isDraggingRef.current = true;
              }}
              onDragEnd={async (_, info) => {
                setTimeout(() => {
                  isDraggingRef.current = false;
                }, 50);

                if (isAnimating) return;

                const offset = info.offset.x;
                const velocity = info.velocity.x;
                const screenW = typeof window !== 'undefined' ? window.innerWidth : 380;
                const swipeDistanceThreshold = 100;
                const swipeVelocityThreshold = 420;

                // 1. Swiped LEFT past threshold -> smoothly advance to NEXT card
                if ((offset < -swipeDistanceThreshold || velocity < -swipeVelocityThreshold) && currentIndex < total - 1) {
                  setIsAnimating(true);
                  // Animate smoothly flying off to the left
                  await animate(dragX, -screenW * 1.1, {
                    type: 'spring',
                    stiffness: 280,
                    damping: 26,
                    velocity: velocity,
                  });
                  setCurrentIndex((prev) => Math.min(prev + 1, total - 1));
                  dragX.set(0);
                  setIsAnimating(false);
                }
                // 2. Swiped RIGHT past threshold -> smoothly go back to PREVIOUS card
                else if ((offset > swipeDistanceThreshold || velocity > swipeVelocityThreshold) && currentIndex > 0) {
                  setIsAnimating(true);
                  // Animate current card flying off to the right
                  await animate(dragX, screenW * 1.1, {
                    type: 'spring',
                    stiffness: 280,
                    damping: 26,
                    velocity: velocity,
                  });
                  setCurrentIndex((prev) => Math.max(prev - 1, 0));
                  dragX.set(0);
                  setIsAnimating(false);
                }
                // 3. Under threshold or at bounds -> smooth spring bounce back to center!
                else {
                  animate(dragX, 0, {
                    type: 'spring',
                    stiffness: 420,
                    damping: 26,
                    mass: 0.8,
                  });
                }
              }}
              whileTap={{ cursor: 'grabbing' }}
              className="absolute inset-0 z-20 w-full rounded-[28px] border-2.5 border-black bg-white shadow-[6px_6px_0px_#000000] overflow-hidden flex flex-col justify-between cursor-grab active:cursor-grabbing touch-none"
            >
              {renderCardContent(currentLink, true)}
            </motion.div>
          </div>
        </div>

        {/* Bottom Navigation Controls Bar (Previous, Open URL, Next) */}
        <div className="w-full max-w-md mx-auto px-6 pb-8 pt-2 flex items-center justify-center gap-7">
          {/* Previous Button */}
          <button
            onClick={goToPrev}
            disabled={currentIndex === 0 || isAnimating}
            className={`flex h-12 w-12 items-center justify-center rounded-full border-2.5 border-black bg-white shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all ${
              currentIndex === 0 || isAnimating
                ? 'opacity-30 cursor-not-allowed'
                : 'hover:bg-neutral-50 cursor-pointer'
            }`}
            aria-label="Previous link"
          >
            <ArrowLeft size={20} strokeWidth={2.6} className="text-neutral-900" />
          </button>

          {/* Open URL Button (Center prominent yellow button with external link arrow) */}
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => onOpenUrl(currentLink.url)}
            className="flex h-16 w-16 items-center justify-center rounded-full border-2.5 border-black bg-[#FDC835] shadow-[3px_3px_0px_#000000] active:shadow-none cursor-pointer transition-all hover:bg-[#fed34c]"
            aria-label="Open link in browser"
            title={isBR ? 'Abrir link no navegador' : 'Open link in browser'}
          >
            <ExternalLink size={26} strokeWidth={2.6} className="text-neutral-900" />
          </motion.button>

          {/* Next Button */}
          <button
            onClick={goToNext}
            disabled={currentIndex === total - 1 || isAnimating}
            className={`flex h-12 w-12 items-center justify-center rounded-full border-2.5 border-black bg-white shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all ${
              currentIndex === total - 1 || isAnimating
                ? 'opacity-30 cursor-not-allowed'
                : 'hover:bg-neutral-50 cursor-pointer'
            }`}
            aria-label="Next link"
          >
            <ArrowRight size={20} strokeWidth={2.6} className="text-neutral-900" />
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

