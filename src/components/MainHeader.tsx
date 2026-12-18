import React from 'react';
import {
  DuotoneSettingsIcon,
  DuotoneFolderPlusIcon,
  DuotoneSearchIcon,
  DuotoneGlobeIcon,
  DuotoneNotesPenIcon,
} from './DuotoneIcons';

interface MainHeaderProps {
  onOpenSettings: () => void;
  onOpenAddCollection: () => void;
  onOpenNotes?: () => void;
  onOpenSearch: () => void;
  onOpenLanding?: () => void;
}

export const MainHeader: React.FC<MainHeaderProps> = ({
  onOpenSettings,
  onOpenAddCollection,
  onOpenNotes,
  onOpenSearch,
  onOpenLanding,
}) => {
  return (
    <header className="flex items-center justify-between px-4 sm:px-5 pt-4 pb-2 select-none">
      {/* Left: Settings Button & Landing Page Link */}
      <div className="flex items-center gap-2">
        <button
          onClick={onOpenSettings}
          className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-2xl border-2.5 border-black bg-white shadow-[3px_3px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_#000000] transition-all hover:bg-neutral-50 cursor-pointer"
          aria-label="Settings"
          title="Settings"
        >
          <DuotoneSettingsIcon size={21} className="text-neutral-900" />
        </button>

        {onOpenLanding && (
          <button
            onClick={onOpenLanding}
            className="flex h-11 sm:h-12 items-center gap-1.5 rounded-2xl border-2.5 border-black bg-[#FDC835] px-3.5 text-xs font-black uppercase tracking-wider text-black shadow-[3px_3px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_#000000] transition-all hover:bg-[#ffcf40] cursor-pointer"
            title="Landing Page / Site Oficial"
          >
            <DuotoneGlobeIcon size={17} />
            <span className="hidden sm:inline">Landing Page</span>
          </button>
        )}
      </div>

      {/* Right Action Buttons */}
      <div className="flex items-center gap-2">
        <button
          onClick={onOpenAddCollection}
          className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-2xl border-2.5 border-black bg-white shadow-[3px_3px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_#000000] transition-all hover:bg-neutral-50 cursor-pointer"
          aria-label="New Collection"
          title="New Collection"
        >
          <DuotoneFolderPlusIcon size={21} className="text-neutral-900" />
        </button>

        {onOpenNotes && (
          <button
            onClick={onOpenNotes}
            className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-2xl border-2.5 border-black bg-white shadow-[3px_3px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_#000000] transition-all hover:bg-neutral-50 cursor-pointer"
            aria-label="Tucky Notes"
            title="Tucky Notes"
          >
            <DuotoneNotesPenIcon size={20} className="text-neutral-900" />
          </button>
        )}

        <button
          onClick={onOpenSearch}
          className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-2xl border-2.5 border-black bg-white shadow-[3px_3px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_#000000] transition-all hover:bg-neutral-50 cursor-pointer"
          aria-label="Search Library"
          title="Search Library"
        >
          <DuotoneSearchIcon size={21} className="text-neutral-900" />
        </button>
      </div>
    </header>
  );
};
