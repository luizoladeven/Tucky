import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Collection } from '../types';
import { IconRenderer, isDarkSwatch } from './IconRenderer';
import { Paper2DIcon, isPaper2DIconId } from './Paper2DIcons';
import { useI18n } from '../context/I18nContext';

interface CollectionCardProps {
  collection: Collection;
  linkCount: number;
  hasNewLinks?: boolean;
  isNewlyCreated?: boolean;
  onClick: () => void;
  onHold?: (collection: Collection, rect: DOMRect) => void;
  onEdit?: (collection: Collection) => void;
  onDelete?: (collection: Collection) => void;
}

export const CollectionCard: React.FC<CollectionCardProps> = ({
  collection,
  linkCount,
  hasNewLinks = false,
  isNewlyCreated = false,
  onClick,
  onHold,
}) => {
  const { t } = useI18n();
  const cardRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);
  const isHeldRef = useRef(false);
  const [isPressing, setIsPressing] = useState(false);

  const startHoldTimer = (clientX: number, clientY: number) => {
    isHeldRef.current = false;
    setIsPressing(true);
    startPosRef.current = { x: clientX, y: clientY };
    timerRef.current = setTimeout(() => {
      isHeldRef.current = true;
      setIsPressing(false);
      if (cardRef.current && onHold) {
        if (navigator.vibrate) {
          try {
            navigator.vibrate([30]);
          } catch {}
        }
        const rect = cardRef.current.getBoundingClientRect();
        onHold(collection, rect);
      }
    }, 270);
  };

  const cancelHoldTimer = () => {
    setIsPressing(false);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    startHoldTimer(touch.clientX, touch.clientY);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (isHeldRef.current) {
      if (e.cancelable) {
        e.preventDefault();
      }
      return;
    }
    if (!startPosRef.current) return;
    const touch = e.touches[0];
    const dx = Math.abs(touch.clientX - startPosRef.current.x);
    const dy = Math.abs(touch.clientY - startPosRef.current.y);
    if (dx > 12 || dy > 12) {
      cancelHoldTimer();
    }
  };

  const handleTouchEnd = () => {
    cancelHoldTimer();
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    startHoldTimer(e.clientX, e.clientY);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isHeldRef.current) return;
    if (!startPosRef.current) return;
    const dx = Math.abs(e.clientX - startPosRef.current.x);
    const dy = Math.abs(e.clientY - startPosRef.current.y);
    if (dx > 12 || dy > 12) {
      cancelHoldTimer();
    }
  };

  const handleMouseUp = () => {
    cancelHoldTimer();
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    cancelHoldTimer();
    if (cardRef.current && onHold) {
      const rect = cardRef.current.getBoundingClientRect();
      onHold(collection, rect);
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    if (isHeldRef.current) {
      e.stopPropagation();
      e.preventDefault();
      isHeldRef.current = false;
      return;
    }
    onClick();
  };

  return (
    <motion.div
      ref={cardRef}
      initial={isNewlyCreated ? { scale: 0.5, y: 35, opacity: 0 } : false}
      animate={
        isNewlyCreated
          ? {
              scale: [0.5, 1.15, 0.94, 1.04, 1],
              y: [35, -12, 3, -1, 0],
              opacity: 1,
            }
          : { scale: 1, y: 0, opacity: 1 }
      }
      transition={
        isNewlyCreated
          ? {
              duration: 0.22,
              times: [0, 0.45, 0.7, 0.85, 1],
              ease: 'easeOut',
            }
          : undefined
      }
      onClick={handleClick}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onContextMenu={handleContextMenu}
      className={`group relative cursor-pointer select-none transition-all touch-manipulation ${
        isPressing ? 'scale-[0.97] brightness-95' : ''
      }`}
    >
      {/* Tab shape at top left */}
      <div className="relative flex items-end">
        <div
          className="h-5 w-24 rounded-t-xl border-t-2.5 border-l-2.5 border-r-2.5 border-black text-[9px] font-black uppercase tracking-wider px-2 pt-0.5"
          style={{ backgroundColor: collection.color }}
        />
        {/* Fill gap between tab and body */}
        <div className="h-2 flex-1 border-b-2.5 border-black" />
      </div>

      {/* Main Folder Body */}
      <div className="relative -mt-[2.5px] flex flex-col justify-between rounded-b-2xl rounded-tr-2xl border-2.5 border-black bg-white p-4 shadow-[3.5px_3.5px_0px_#000000] group-hover:translate-x-[-1px] group-hover:translate-y-[-1px] group-hover:shadow-[5px_5px_0px_#000000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1.5px_1.5px_0px_#000000] transition-all min-h-[125px]">
        {/* Top row: Icon container + count */}
        <div className="flex items-start justify-between">
          <div
            className={`tucky-swatch flex h-11 w-11 items-center justify-center rounded-xl border-2 border-black shadow-[2px_2px_0px_#000000] ${
              isDarkSwatch(collection.color) ? 'text-white' : 'text-black'
            }`}
            style={{ backgroundColor: collection.color }}
          >
            <IconRenderer icon={collection.icon} size={22} />
          </div>

          <div className="flex items-center gap-1.5">
            <span className="rounded-full border border-black/30 bg-neutral-100 px-2 py-0.5 text-[10px] font-bold text-neutral-600">
              {linkCount} {linkCount === 1 ? t.link : t.links}
            </span>
            {hasNewLinks && (
              <span className="rounded-md border border-black bg-[#F26398] px-1.5 py-0.5 text-[9px] font-black uppercase text-white shadow-[1px_1px_0px_#000000]">
                NEW
              </span>
            )}
          </div>
        </div>

        {/* Bottom row: Collection Name & optional 2D Paper Sticker */}
        <div className="mt-3 flex items-end justify-between gap-2">
          <h3 className="text-base font-black leading-snug tracking-tight text-neutral-900 group-hover:text-black line-clamp-2">
            {collection.name}
          </h3>
          {collection.paperSticker && isPaper2DIconId(collection.paperSticker) && (
            <div className="shrink-0 -mb-1 -mr-1 pointer-events-none select-none">
              <Paper2DIcon id={collection.paperSticker} size={28} />
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};
