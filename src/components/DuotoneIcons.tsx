import React from 'react';

export interface DuotoneIconProps {
  size?: number;
  className?: string;
  strokeWidth?: number;
}

const baseProps = (size: number, className: string) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  className,
  'aria-hidden': true as const,
});

/* ============================================================================
   HEADER & QUICKSAVE v2.4.0 DUOTONE ICONS
   ============================================================================ */

export const DuotoneSettingsIcon: React.FC<DuotoneIconProps> = ({ size = 22, className = '' }) => (
  <svg {...baseProps(size, className)}>
    <path
      d="M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Z"
      fill="currentColor"
      fillOpacity="0.22"
    />
    <path
      d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.66 0-1.25.4-1.51 1Z"
      fill="currentColor"
      fillOpacity="0.14"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2.1" />
  </svg>
);

export const DuotoneFolderPlusIcon: React.FC<DuotoneIconProps> = ({ size = 22, className = '' }) => (
  <svg {...baseProps(size, className)}>
    <path
      d="M3 7a2 2 0 0 1 2-2h4.2l1.8 2H19a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"
      fill="currentColor"
      fillOpacity="0.2"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M12 10.5v5M9.5 13h5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

export const DuotoneNotesPenIcon: React.FC<DuotoneIconProps> = ({ size = 22, className = '' }) => (
  <svg {...baseProps(size, className)}>
    <path
      d="M15.8 3.8a2.1 2.1 0 0 1 3 0l1.4 1.4a2.1 2.1 0 0 1 0 3L8.8 19.6 4 20.5l.9-4.8L15.8 3.8Z"
      fill="currentColor"
      fillOpacity="0.2"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M13.5 6.2l4.3 4.3" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
  </svg>
);

export const DuotoneSearchIcon: React.FC<DuotoneIconProps> = ({ size = 22, className = '' }) => (
  <svg {...baseProps(size, className)}>
    <circle
      cx="10.8"
      cy="10.8"
      r="6.8"
      fill="currentColor"
      fillOpacity="0.2"
      stroke="currentColor"
      strokeWidth="2.2"
    />
    <path d="m16 16 4.5 4.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

export const DuotoneHashIcon: React.FC<DuotoneIconProps> = ({ size = 18, className = '' }) => (
  <svg {...baseProps(size, className)}>
    <rect x="3" y="3" width="18" height="18" rx="5" fill="currentColor" fillOpacity="0.16" />
    <path
      d="M5.5 9.5h13M5.5 14.5h13M10 5l-1.5 14M15.5 5L14 19"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
  </svg>
);

export const DuotoneClipboardIcon: React.FC<DuotoneIconProps> = ({ size = 18, className = '' }) => (
  <svg {...baseProps(size, className)}>
    <rect
      x="5"
      y="5"
      width="14"
      height="16"
      rx="3"
      fill="currentColor"
      fillOpacity="0.18"
      stroke="currentColor"
      strokeWidth="2.1"
    />
    <rect x="9" y="2.8" width="6" height="3.6" rx="1.2" fill="currentColor" fillOpacity="0.3" stroke="currentColor" strokeWidth="1.9" />
    <path d="M8.5 11.5h7M8.5 15h4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const DuotonePlusIcon: React.FC<DuotoneIconProps> = ({ size = 24, className = '' }) => (
  <svg {...baseProps(size, className)}>
    <circle cx="12" cy="12" r="9" fill="currentColor" fillOpacity="0.14" />
    <path d="M12 6.5v11M6.5 12h11" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
  </svg>
);

/**
 * Icon-only 4-frame stop-motion animated Photo / Print trigger.
 * Uses discrete CSS steps() frames with a tactile handmade camera -> shutter -> flash -> polaroid loop.
 */
export const StopMotionPhotoIcon: React.FC<{ size?: number; className?: string; isBusy?: boolean }> = ({
  size = 24,
  className = '',
  isBusy = false,
}) => (
  <span className={`relative inline-flex items-center justify-center ${className}`} style={{ width: size, height: size }}>
    {/* Frame 1: Photo Frame with Mountain & Sun */}
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={`tucky-sm-frame tucky-sm-f1 absolute inset-0 ${isBusy ? 'tucky-sm-paused' : ''}`}
      aria-hidden="true"
    >
      <rect x="3" y="4.5" width="18" height="15" rx="3.5" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="2.1" />
      <circle cx="8.5" cy="9.5" r="1.7" fill="currentColor" />
      <path d="M4.5 17.5 10 12.2l3.4 3.1 2.4-2.1 3.7 4.3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>

    {/* Frame 2: Camera Viewfinder Framing */}
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={`tucky-sm-frame tucky-sm-f2 absolute inset-0 ${isBusy ? 'tucky-sm-paused' : ''}`}
      aria-hidden="true"
    >
      <rect x="3.5" y="6" width="17" height="13.5" rx="3.2" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="2.1" />
      <path d="M8.5 6 10 4h4l1.5 2" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="12" cy="12.8" r="3.4" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth="2.1" />
      <circle cx="17" cy="9.5" r="0.9" fill="currentColor" />
    </svg>

    {/* Frame 3: Shutter Click + Flash Pop */}
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={`tucky-sm-frame tucky-sm-f3 absolute inset-0 ${isBusy ? 'tucky-sm-paused' : ''}`}
      aria-hidden="true"
    >
      <rect x="3.5" y="7" width="17" height="12.5" rx="3.2" fill="currentColor" fillOpacity="0.26" stroke="currentColor" strokeWidth="2.1" />
      <circle cx="12" cy="13.2" r="2.7" fill="currentColor" />
      <path d="M18.5 3v3M17 4.5h3M5.5 3.5l1.2 1.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>

    {/* Frame 4: Tilted Developed Polaroid */}
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={`tucky-sm-frame tucky-sm-f4 absolute inset-0 ${isBusy ? 'tucky-sm-paused' : ''}`}
      aria-hidden="true"
    >
      <g transform="rotate(-5 12 12)">
        <rect x="4" y="3.5" width="16" height="17" rx="2.8" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="2.1" />
        <rect x="6.5" y="6" width="11" height="8.5" rx="1.4" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth="1.7" />
        <path d="M7.5 13.5 10.5 10.2l2.6 2.2 2-1.8 2 2.9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  </span>
);

/* ============================================================================
   SETTINGS & SECTION v2.4.0 DUOTONE ICONS
   ============================================================================ */

export const DuotoneArrowLeftIcon: React.FC<DuotoneIconProps> = ({ size = 20, className = '' }) => (
  <svg {...baseProps(size, className)}>
    <circle cx="12" cy="12" r="9" fill="currentColor" fillOpacity="0.14" />
    <path d="M16.5 12H7.5M11.5 7.5 7 12l4.5 4.5" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const DuotoneGlobeIcon: React.FC<DuotoneIconProps> = ({ size = 18, className = '' }) => (
  <svg {...baseProps(size, className)}>
    <circle cx="12" cy="12" r="9" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="2.1" />
    <ellipse cx="12" cy="12" rx="3.8" ry="9" stroke="currentColor" strokeWidth="1.9" />
    <path d="M3.5 12h17" stroke="currentColor" strokeWidth="1.9" />
  </svg>
);

export const DuotoneSmartphoneIcon: React.FC<DuotoneIconProps> = ({ size = 18, className = '' }) => (
  <svg {...baseProps(size, className)}>
    <rect x="6.5" y="2.5" width="11" height="19" rx="2.8" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="2.1" />
    <path d="M10.5 18h3" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M3.5 9c-.6 1.8-.6 4.2 0 6M20.5 9c.6 1.8.6 4.2 0 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const DuotoneBellIcon: React.FC<DuotoneIconProps> = ({ size = 18, className = '' }) => (
  <svg {...baseProps(size, className)}>
    <path
      d="M6.2 10.2a5.8 5.8 0 0 1 11.6 0c0 4.6 1.8 6.3 2.4 7H3.8c.6-.7 2.4-2.4 2.4-7Z"
      fill="currentColor"
      fillOpacity="0.22"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinejoin="round"
    />
    <path d="M9.8 19.5a2.4 2.4 0 0 0 4.4 0" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
  </svg>
);

export const DuotonePaletteIcon: React.FC<DuotoneIconProps> = ({ size = 18, className = '' }) => (
  <svg {...baseProps(size, className)}>
    <path
      d="M12 3a9 9 0 1 0 0 18c1.4 0 2.3-1 2.3-2.2 0-.6-.2-1.1-.6-1.5-.4-.4-.6-.9-.6-1.5 0-1.1.9-2 2-2h2.3A4.6 4.6 0 0 0 21 9.2 9 9 0 0 0 12 3Z"
      fill="currentColor"
      fillOpacity="0.2"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinejoin="round"
    />
    <circle cx="8" cy="10" r="1.1" fill="currentColor" />
    <circle cx="11.8" cy="7.5" r="1.1" fill="currentColor" />
    <circle cx="16" cy="9.5" r="1.1" fill="currentColor" />
    <circle cx="8.5" cy="14.5" r="1.1" fill="currentColor" />
  </svg>
);

export const DuotoneShareIcon: React.FC<DuotoneIconProps> = ({ size = 22, className = '' }) => (
  <svg {...baseProps(size, className)}>
    <circle cx="17.5" cy="5.5" r="2.8" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="2.1" />
    <circle cx="6.5" cy="12" r="2.8" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="2.1" />
    <circle cx="17.5" cy="18.5" r="2.8" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="2.1" />
    <path d="m9 10.6 6-3.7M9 13.4l6 3.7" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
  </svg>
);

export const DuotoneUploadCloudIcon: React.FC<DuotoneIconProps> = ({ size = 22, className = '' }) => (
  <svg {...baseProps(size, className)}>
    <path
      d="M7 18.5h10.2a4.2 4.2 0 0 0 .8-8.3A5.8 5.8 0 0 0 6.5 9.2 4 4 0 0 0 7 18.5Z"
      fill="currentColor"
      fillOpacity="0.2"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinejoin="round"
    />
    <path d="M12 16v-6M9.5 12.2 12 9.7l2.5 2.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const DuotoneFileCodeIcon: React.FC<DuotoneIconProps> = ({ size = 18, className = '' }) => (
  <svg {...baseProps(size, className)}>
    <path
      d="M6.5 3h7.8L18.5 7.2V19a2 2 0 0 1-2 2h-10a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"
      fill="currentColor"
      fillOpacity="0.2"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinejoin="round"
    />
    <path d="m10 12.5-1.8 1.8L10 16M14 12.5l1.8 1.8L14 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const DuotoneHelpCircleIcon: React.FC<DuotoneIconProps> = ({ size = 18, className = '' }) => (
  <svg {...baseProps(size, className)}>
    <circle cx="12" cy="12" r="9" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="2.1" />
    <path d="M9.6 9.3a2.6 2.6 0 0 1 4.9.9c0 1.6-2.5 2.1-2.5 3.6" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
    <circle cx="12" cy="17.2" r="1.1" fill="currentColor" />
  </svg>
);

export const DuotoneMessageIcon: React.FC<DuotoneIconProps> = ({ size = 18, className = '' }) => (
  <svg {...baseProps(size, className)}>
    <path
      d="M4.5 5.5A2.5 2.5 0 0 1 7 3h10a2.5 2.5 0 0 1 2.5 2.5v9A2.5 2.5 0 0 1 17 17H9l-4.5 3.5v-15Z"
      fill="currentColor"
      fillOpacity="0.22"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinejoin="round"
    />
    <path d="M8.5 9h7M8.5 12.2h4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const DuotoneShieldIcon: React.FC<DuotoneIconProps> = ({ size = 18, className = '' }) => (
  <svg {...baseProps(size, className)}>
    <path
      d="M12 2.8 19.2 6v5.7c0 4.6-3 8.4-7.2 9.7-4.2-1.3-7.2-5.1-7.2-9.7V6L12 2.8Z"
      fill="currentColor"
      fillOpacity="0.22"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinejoin="round"
    />
    <path d="m9.5 12 1.8 1.8 3.5-3.6" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const DuotoneFileTextIcon: React.FC<DuotoneIconProps> = ({ size = 18, className = '' }) => (
  <svg {...baseProps(size, className)}>
    <path
      d="M6.5 3h7.8L18.5 7.2V19a2 2 0 0 1-2 2h-10a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"
      fill="currentColor"
      fillOpacity="0.2"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinejoin="round"
    />
    <path d="M8.5 11.5h7M8.5 15.2h5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const DuotoneTrashIcon: React.FC<DuotoneIconProps> = ({ size = 18, className = '' }) => (
  <svg {...baseProps(size, className)}>
    <path
      d="M5.5 7h13l-1 12.2a2 2 0 0 1-2 1.8h-7a2 2 0 0 1-2-1.8L5.5 7Z"
      fill="currentColor"
      fillOpacity="0.2"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinejoin="round"
    />
    <path d="M4 7h16M9.5 7V4.5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1V7M10 11.2v5.5M14 11.2v5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const DuotoneLogInIcon: React.FC<DuotoneIconProps> = ({ size = 18, className = '' }) => (
  <svg {...baseProps(size, className)}>
    <path
      d="M14 4h3.5A2.5 2.5 0 0 1 20 6.5v11a2.5 2.5 0 0 1-2.5 2.5H14"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
    />
    <rect x="3.5" y="7" width="11" height="10" rx="3" fill="currentColor" fillOpacity="0.18" />
    <path d="M11 8.5 14.5 12 11 15.5M14 12H4.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const DuotoneDownloadIcon: React.FC<DuotoneIconProps> = ({ size = 20, className = '' }) => (
  <svg {...baseProps(size, className)}>
    <rect x="4" y="15.5" width="16" height="4.5" rx="2" fill="currentColor" fillOpacity="0.22" />
    <path d="M12 4v10.5M8.5 11.5 12 15l3.5-3.5M4.5 17v1.5a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V17" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const DuotoneHeartIcon: React.FC<DuotoneIconProps> = ({ size = 16, className = '' }) => (
  <svg {...baseProps(size, className)}>
    <path
      d="M12 20.2s-7.5-4.8-7.5-10.3A4.3 4.3 0 0 1 8.8 5.5c1.5 0 2.6.7 3.2 1.8.6-1.1 1.7-1.8 3.2-1.8a4.3 4.3 0 0 1 4.3 4.4c0 5.5-7.5 10.3-7.5 10.3Z"
      fill="currentColor"
      fillOpacity="0.28"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinejoin="round"
    />
  </svg>
);

export const DuotoneLinkIcon: React.FC<DuotoneIconProps> = ({ size = 16, className = '' }) => (
  <svg {...baseProps(size, className)}>
    <rect x="3" y="7" width="10" height="10" rx="5" fill="currentColor" fillOpacity="0.18" />
    <path
      d="M10.2 13.8 13.8 10.2M9.5 16.5l-1.3 1.3a3.6 3.6 0 0 1-5-5l2.3-2.3a3.6 3.6 0 0 1 5 0M14.5 7.5l1.3-1.3a3.6 3.6 0 0 1 5 5l-2.3 2.3a3.6 3.6 0 0 1-5 0"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
    />
  </svg>
);

export const DuotoneFolderIcon: React.FC<DuotoneIconProps> = ({ size = 18, className = '' }) => (
  <svg {...baseProps(size, className)}>
    <path
      d="M3.2 7.2A2.2 2.2 0 0 1 5.4 5h4l1.9 2.1h7.3a2.2 2.2 0 0 1 2.2 2.2v7.5a2.2 2.2 0 0 1-2.2 2.2H5.4a2.2 2.2 0 0 1-2.2-2.2V7.2Z"
      fill="currentColor"
      fillOpacity="0.22"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinejoin="round"
    />
    <path d="M3.5 10h17" stroke="currentColor" strokeWidth="1.7" strokeOpacity="0.45" />
  </svg>
);

/* ============================================================================
   COLLECTION ICON SYSTEM v2.4.0 (27 DUOTONE ICONS)
   ============================================================================ */

export const renderDuotoneCollectionIcon = (id: string, size = 20, className = ''): React.ReactNode => {
  const props = baseProps(size, className);
  switch (id) {
    case 'star':
      return (
        <svg {...props}>
          <path
            d="m12 3.2 2.7 5.5 6.1.9-4.4 4.3 1 6-5.4-2.9-5.4 2.9 1-6-4.4-4.3 6.1-.9L12 3.2Z"
            fill="currentColor"
            fillOpacity="0.25"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'heart':
      return <DuotoneHeartIcon size={size} className={className} />;
    case 'bookmark':
      return (
        <svg {...props}>
          <path
            d="M6.5 4.5A2 2 0 0 1 8.5 2.5h7a2 2 0 0 1 2 2v16l-5.5-3.6L6.5 20.5v-16Z"
            fill="currentColor"
            fillOpacity="0.24"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'music':
      return (
        <svg {...props}>
          <circle cx="7.5" cy="17.5" r="2.6" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="2.1" />
          <circle cx="17.5" cy="15.5" r="2.6" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="2.1" />
          <path d="M10.1 17.5V6.2l10-2v11.3M10.1 9.5l10-2" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'camera':
      return (
        <svg {...props}>
          <path
            d="M4 8.5A2.5 2.5 0 0 1 6.5 6H8l1.4-2h5.2L16 6h1.5A2.5 2.5 0 0 1 20 8.5v9A2.5 2.5 0 0 1 17.5 20h-11A2.5 2.5 0 0 1 4 17.5v-9Z"
            fill="currentColor"
            fillOpacity="0.2"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="12.8" r="3.2" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="2.1" />
        </svg>
      );
    case 'flag':
      return (
        <svg {...props}>
          <path
            d="M5.5 4.2c2.8-1.4 4.8.4 7 .4 2.2 0 4-1.2 5.8-.4v9.6c-1.8-.8-3.6.4-5.8.4-2.2 0-4.2-1.8-7-.4V4.2Z"
            fill="currentColor"
            fillOpacity="0.24"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M5.5 3.5v17" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'moon':
      return (
        <svg {...props}>
          <path
            d="M19.5 14.2A7.8 7.8 0 0 1 9.8 4.5a8 8 0 1 0 9.7 9.7Z"
            fill="currentColor"
            fillOpacity="0.24"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'sun':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="4.3" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="2.1" />
          <path d="M12 2.8v2.2M12 19v2.2M4.8 4.8l1.6 1.6M17.6 17.6l1.6 1.6M2.8 12H5M19 12h2.2M4.8 19.2l1.6-1.6M17.6 6.4l1.6-1.6" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );
    case 'cloud':
      return (
        <svg {...props}>
          <path
            d="M7 18.5h10.2a4.3 4.3 0 0 0 .7-8.5 5.8 5.8 0 0 0-11.3-.9A4.1 4.1 0 0 0 7 18.5Z"
            fill="currentColor"
            fillOpacity="0.24"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'map-pin':
      return (
        <svg {...props}>
          <path
            d="M12 20.8s6.5-5.8 6.5-10.8a6.5 6.5 0 1 0-13 0c0 5 6.5 10.8 6.5 10.8Z"
            fill="currentColor"
            fillOpacity="0.22"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="10" r="2.3" fill="currentColor" />
        </svg>
      );
    case 'calendar':
      return (
        <svg {...props}>
          <rect x="3.5" y="5" width="17" height="15.5" rx="3" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="2.1" />
          <path d="M3.5 9.8h17M8 3v3.2M16 3v3.2" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
          <circle cx="9" cy="14" r="1.2" fill="currentColor" />
          <circle cx="14.5" cy="14" r="1.2" fill="currentColor" />
        </svg>
      );
    case 'globe':
      return <DuotoneGlobeIcon size={size} className={className} />;
    case 'gift':
      return (
        <svg {...props}>
          <rect x="4" y="9" width="16" height="11.5" rx="2.4" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="2.1" />
          <path d="M3 9h18M12 9v11.5M12 9c-1.8 0-4.2-1-4.2-3a2.2 2.2 0 0 1 4.2 1c0-2 2.4-3 4.2-1s-2.4 3-4.2 3Z" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'leaf':
      return (
        <svg {...props}>
          <path
            d="M5 19C5.8 10.6 10.8 5.2 19.2 4.5 18.6 13.2 13.5 18.2 5 19Z"
            fill="currentColor"
            fillOpacity="0.24"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M4.5 19.5 14 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'briefcase':
      return (
        <svg {...props}>
          <rect x="3.5" y="7" width="17" height="13" rx="2.8" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="2.1" />
          <path d="M9 7V5.2A1.7 1.7 0 0 1 10.7 3.5h2.6A1.7 1.7 0 0 1 15 5.2V7M3.5 12h17" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );
    case 'shopping-cart':
      return (
        <svg {...props}>
          <path
            d="M6.2 7h14l-1.7 8.2a2 2 0 0 1-2 1.6H8.6a2 2 0 0 1-2-1.6L5 4.2H2.8"
            fill="currentColor"
            fillOpacity="0.2"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="9.2" cy="19.8" r="1.4" fill="currentColor" />
          <circle cx="16.5" cy="19.8" r="1.4" fill="currentColor" />
        </svg>
      );
    case 'plane':
      return (
        <svg {...props}>
          <path
            d="M20.5 3.8 13.8 10.5l4 8.5-2.3 1.5-5-6.8-3.8 3.6.7 2.8-1.7 1-1.9-3.6-3.6-1.9 1-1.7 2.8.7 3.6-3.8-6.8-5L6.3 3.7l8.5 4 5.7-3.9Z"
            fill="currentColor"
            fillOpacity="0.22"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'car':
      return (
        <svg {...props}>
          <path
            d="M4.5 12.5 6.4 7a2 2 0 0 1 1.9-1.3h7.4A2 2 0 0 1 17.6 7l1.9 5.5v4.8a1.2 1.2 0 0 1-1.2 1.2h-1.1a1.2 1.2 0 0 1-1.2-1.2v-1H8v1a1.2 1.2 0 0 1-1.2 1.2H5.7a1.2 1.2 0 0 1-1.2-1.2v-4.8Z"
            fill="currentColor"
            fillOpacity="0.2"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <circle cx="7.5" cy="13.5" r="1.2" fill="currentColor" />
          <circle cx="16.5" cy="13.5" r="1.2" fill="currentColor" />
        </svg>
      );
    case 'coffee':
      return (
        <svg {...props}>
          <path
            d="M4.5 9h11.5v5.8a4.2 4.2 0 0 1-4.2 4.2H8.7a4.2 4.2 0 0 1-4.2-4.2V9Z"
            fill="currentColor"
            fillOpacity="0.22"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M16 10h2.2a2.3 2.3 0 0 1 0 4.6H16M8 4.2v2M12 3.8v2.4" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );
    case 'film':
      return (
        <svg {...props}>
          <rect x="3.5" y="4.5" width="17" height="15" rx="2.6" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="2.1" />
          <path d="M7.5 4.5v15M16.5 4.5v15M3.5 12h17M3.5 8.5h4M3.5 15.5h4M16.5 8.5h4M16.5 15.5h4" stroke="currentColor" strokeWidth="1.9" />
        </svg>
      );
    case 'headphones':
      return (
        <svg {...props}>
          <path d="M4.5 14v-2a7.5 7.5 0 0 1 15 0v2" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
          <rect x="3.5" y="13" width="4" height="6.5" rx="1.8" fill="currentColor" fillOpacity="0.26" stroke="currentColor" strokeWidth="2.1" />
          <rect x="16.5" y="13" width="4" height="6.5" rx="1.8" fill="currentColor" fillOpacity="0.26" stroke="currentColor" strokeWidth="2.1" />
        </svg>
      );
    case 'palette':
      return <DuotonePaletteIcon size={size} className={className} />;
    case 'more':
      return (
        <svg {...props}>
          <circle cx="6.2" cy="12" r="2" fill="currentColor" fillOpacity="0.3" stroke="currentColor" strokeWidth="1.9" />
          <circle cx="12" cy="12" r="2" fill="currentColor" fillOpacity="0.3" stroke="currentColor" strokeWidth="1.9" />
          <circle cx="17.8" cy="12" r="2" fill="currentColor" fillOpacity="0.3" stroke="currentColor" strokeWidth="1.9" />
        </svg>
      );
    case 'zap':
      return (
        <svg {...props}>
          <path
            d="M13.2 2.8 4.8 13.2h6.3l-1 8 8.9-10.4h-6.3l.5-8Z"
            fill="currentColor"
            fillOpacity="0.26"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'book-open':
      return (
        <svg {...props}>
          <path
            d="M3.5 5.5c2.8-.8 5.8-.3 8.5 1.4 2.7-1.7 5.7-2.2 8.5-1.4v12.8c-2.8-.8-5.8-.3-8.5 1.4-2.7-1.7-5.7-2.2-8.5-1.4V5.5Z"
            fill="currentColor"
            fillOpacity="0.2"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M12 7v12.5" stroke="currentColor" strokeWidth="2" />
        </svg>
      );
    case 'code':
      return (
        <svg {...props}>
          <rect x="3" y="4.5" width="18" height="15" rx="3" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="2.1" />
          <path d="m9.2 9.5-2.7 2.5 2.7 2.5M14.8 9.5l2.7 2.5-2.7 2.5M13 8.5l-2 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    /* ---- Social Media Collection Icons ---- */
    case 'social-instagram':
      return (
        <svg {...props}>
          <rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="2.1" />
          <circle cx="12" cy="12" r="3.8" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="2" />
          <circle cx="17" cy="7" r="1.15" fill="currentColor" />
        </svg>
      );
    case 'social-tiktok':
      return (
        <svg {...props}>
          <path
            d="M14.5 3.5v10.8a3.6 3.6 0 1 1-2.8-3.5"
            fill="currentColor"
            fillOpacity="0.18"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M14.5 5.2c1.1 2 2.8 3.2 5 3.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'social-youtube':
      return (
        <svg {...props}>
          <rect x="2.8" y="5.5" width="18.4" height="13" rx="4" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="2.1" />
          <path d="m10.3 9.4 5 2.6-5 2.6V9.4Z" fill="currentColor" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
      );
    case 'social-x':
      return (
        <svg {...props}>
          <rect x="3" y="3" width="18" height="18" rx="4.5" fill="currentColor" fillOpacity="0.16" />
          <path d="M5.5 5h3.8l9.2 14h-3.8L5.5 5Z" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M18 5 6 19" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );
    case 'social-pinterest':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="2.1" />
          <path d="M9.6 19.5 11 13m-.5-3.2c0-2 1.4-3.3 3.3-3.3 1.8 0 3 1.2 3 3 0 2.2-1.2 4.2-3 4.2-.8 0-1.5-.4-1.8-1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'social-threads':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="8.8" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="2" />
          <path d="M14.8 11.7c0-2-1.2-3.2-3-3.2-1.6 0-2.7 1.1-2.7 2.5 0 1.4 1.1 2.4 2.6 2.4 1.7 0 3-1 3.1-2.8.2 3.2-1 5.1-3.3 5.1-2.1 0-3.6-1.5-3.6-3.9 0-2.6 1.7-4.6 4.4-4.6 2.6 0 4.4 1.8 4.4 4.4" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      );
    case 'social-spotify':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="2.1" />
          <path d="M7.2 9.5c3.2-.9 6.7-.6 9.6.8M8 12.6c2.6-.7 5.5-.5 7.9.7M8.8 15.5c2-.5 4.2-.3 6 .6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    /* ---- Coquette & Vintage Editorial Collection Icons ---- */
    case 'coquette-bow':
      return (
        <svg {...props}>
          <path
            d="M11 11.4C8.2 7.5 3.8 6.8 3.5 9.6C3.2 12 6.8 12.8 11 11.9M13 11.4C15.8 7.5 20.2 6.8 20.5 9.6C20.8 12 17.2 12.8 13 11.9"
            fill="currentColor"
            fillOpacity="0.18"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M5.5 9.6C7 9.4 8.6 10.2 10 11.2M18.5 9.6C17 9.4 15.4 10.2 14 11.2" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.2" strokeLinecap="round" />
          <rect x="10.4" y="10.3" width="3.2" height="2.8" rx="1.2" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="1.7" />
          <path d="M11 13.1L7.8 19.2L9.8 18.4L11.7 13.4M13 13.1L16.2 19.2L14.2 18.4L12.3 13.4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'cherry':
      return (
        <svg {...props}>
          <path d="M14.2 4.2C11.4 6.4 9.2 10.2 7.8 14.2M14.2 4.2C15.4 7.4 15.9 10.8 16.2 14.4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
          <path d="M14.2 4.2C16 3.5 18 4 19 5.5C17.4 6.2 15.6 5.8 14.2 4.2Z" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="7.4" cy="16.8" r="3.4" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.85" />
          <circle cx="16.4" cy="17.1" r="3.4" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.85" />
          <path d="M6.1 15.5C6.5 14.9 7.2 14.7 7.8 14.9M15.1 15.8C15.5 15.2 16.2 15 16.8 15.2" stroke="currentColor" strokeOpacity="0.65" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    case 'butterfly':
      return (
        <svg {...props}>
          <path
            d="M11.6 11.2C9 5.8 3.4 5 3.8 9.8C4 12 6.2 13.2 8.2 13.5C5.8 14.4 4.8 16.4 6.1 18.2C7.4 20.1 10.6 18.8 11.6 15.2M12.4 11.2C15 5.8 20.6 5 20.2 9.8C20 12 17.8 13.2 15.8 13.5C18.2 14.4 19.2 16.4 17.9 18.2C16.6 20.1 13.4 18.8 12.4 15.2"
            fill="currentColor"
            fillOpacity="0.18"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path d="M9.6 11.2L6.2 9.5M14.4 11.2L17.8 9.5" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M12 7.5V18.2M12 7.5C11.1 5.8 10.2 5 9.2 4.8M12 7.5C12.9 5.8 13.8 5 14.8 4.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case 'shell':
      return (
        <svg {...props}>
          <path
            d="M4.2 14.4C3.5 9 7.3 4.8 12 4.8C16.7 4.8 20.5 9 19.8 14.4L15.4 18.6H8.6L4.2 14.4Z"
            fill="currentColor"
            fillOpacity="0.18"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M12 5V18.2M8.2 6.4L10.4 18.2M15.8 6.4L13.6 18.2" stroke="currentColor" strokeOpacity="0.65" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M7.5 18.6H16.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'wax-letter':
      return (
        <svg {...props}>
          <rect x="3.2" y="5.5" width="17.6" height="13" rx="2.2" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.85" />
          <path d="M4 6.5L12 12.8L20 6.5M4.5 18L9.5 13.5M19.5 18L14.5 13.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="12" cy="13.2" r="2.2" fill="currentColor" fillOpacity="0.88" />
          <circle cx="12" cy="13.2" r="1.1" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="0.8" />
        </svg>
      );
    case 'tulip':
      return (
        <svg {...props}>
          <path
            d="M7.2 5.4C7.2 10 9.1 12.8 12 12.8C14.9 12.8 16.8 10 16.8 5.4L14.3 7.8L12 4.2L9.7 7.8L7.2 5.4Z"
            fill="currentColor"
            fillOpacity="0.2"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M12 6.8V12.4M12 12.8V20.2M12 17.5C9.6 17.5 8 16.3 7.2 14.5M12 17.5C14.4 17.5 16 16.3 16.8 14.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      );

    /* ---- Stop-Motion Animated Collection Icons ---- */
    case 'sm-heart':
      return (
        <span className={`relative inline-flex items-center justify-center ${className}`} style={{ width: size, height: size }}>
          <svg viewBox="0 0 24 24" fill="none" className="tucky-sm3-frame tucky-sm3-f1 absolute inset-0" aria-hidden="true">
            <path d="M12 19.6s-7-4.5-7-9.6a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.1-7 9.6-7 9.6Z" fill="currentColor" fillOpacity="0.26" stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round" />
          </svg>
          <svg viewBox="0 0 24 24" fill="none" className="tucky-sm3-frame tucky-sm3-f2 absolute inset-0" aria-hidden="true">
            <path d="M12 20.6s-8-5.1-8-10.6a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.5-8 10.6-8 10.6Z" fill="currentColor" fillOpacity="0.34" stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round" />
            <path d="M18.5 3.5v2.4M17.3 4.7h2.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          <svg viewBox="0 0 24 24" fill="none" className="tucky-sm3-frame tucky-sm3-f3 absolute inset-0" aria-hidden="true">
            <g transform="rotate(-6 12 12)">
              <path d="M12 19.6s-7-4.5-7-9.6a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.1-7 9.6-7 9.6Z" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round" />
            </g>
            <path d="M5.5 4.5v2.2M4.4 5.6h2.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </span>
      );
    case 'sm-bow':
      return (
        <span className={`relative inline-flex items-center justify-center ${className}`} style={{ width: size, height: size }}>
          <svg viewBox="0 0 24 24" fill="none" className="tucky-sm3-frame tucky-sm3-f1 absolute inset-0" aria-hidden="true">
            <path d="M11 11C8.3 7.3 4 6.5 3.6 9.4c-.3 2.3 3.2 3.3 7.4 2.3m2-.7c2.7-3.7 7-4.5 7.4-1.6.3 2.3-3.2 3.3-7.4 2.3" fill="currentColor" fillOpacity="0.26" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="12" cy="11.5" r="1.8" fill="currentColor" />
            <path d="M11 13.3 8.2 19M13 13.3l2.8 5.7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <svg viewBox="0 0 24 24" fill="none" className="tucky-sm3-frame tucky-sm3-f2 absolute inset-0" aria-hidden="true">
            <g transform="rotate(5 12 12)">
              <path d="M11 10.6C8.1 6.8 3.8 6.4 3.6 9.5c-.2 2.4 3.3 3.1 7.4 2.1m2-1c2.9-3.8 7.2-4.2 7.4-1.1.2 2.4-3.3 3.1-7.4 2.1" fill="currentColor" fillOpacity="0.3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="12" cy="11.4" r="1.8" fill="currentColor" />
              <path d="M11 13.2 7.5 19.2M13 13.2l3.5 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </g>
          </svg>
          <svg viewBox="0 0 24 24" fill="none" className="tucky-sm3-frame tucky-sm3-f3 absolute inset-0" aria-hidden="true">
            <g transform="rotate(-5 12 12)">
              <path d="M11 11.2C8.4 7.8 4.2 7 3.8 9.7c-.2 2 3.1 2.9 7.2 2.1m2-.6c2.6-3.4 6.8-4.2 7.2-1.5.2 2-3.1 2.9-7.2 2.1" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="12" cy="11.7" r="1.8" fill="currentColor" />
              <path d="M11 13.4 8.8 18.8M13 13.4l2.2 5.4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </g>
            <path d="M18.5 4v2M17.5 5h2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          </svg>
        </span>
      );
    case 'sm-star':
      return (
        <span className={`relative inline-flex items-center justify-center ${className}`} style={{ width: size, height: size }}>
          <svg viewBox="0 0 24 24" fill="none" className="tucky-sm3-frame tucky-sm3-f1 absolute inset-0" aria-hidden="true">
            <path d="m12 3.5 2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8L12 3.5Z" fill="currentColor" fillOpacity="0.26" stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round" />
          </svg>
          <svg viewBox="0 0 24 24" fill="none" className="tucky-sm3-frame tucky-sm3-f2 absolute inset-0" aria-hidden="true">
            <g transform="scale(1.06) rotate(8 12 12)" style={{ transformOrigin: 'center' }}>
              <path d="m12 3.5 2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8L12 3.5Z" fill="currentColor" fillOpacity="0.34" stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round" />
            </g>
            <circle cx="4.5" cy="5.5" r="1.2" fill="currentColor" />
          </svg>
          <svg viewBox="0 0 24 24" fill="none" className="tucky-sm3-frame tucky-sm3-f3 absolute inset-0" aria-hidden="true">
            <g transform="rotate(-7 12 12)">
              <path d="m12 4.2 2.2 4.6 5.1.7-3.7 3.6.9 5.1-4.5-2.4-4.5 2.4.9-5.1-3.7-3.6 5.1-.7L12 4.2Z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round" />
            </g>
            <circle cx="19" cy="18.5" r="1.2" fill="currentColor" />
          </svg>
        </span>
      );
    case 'sm-butterfly':
      return (
        <span className={`relative inline-flex items-center justify-center ${className}`} style={{ width: size, height: size }}>
          <svg viewBox="0 0 24 24" fill="none" className="tucky-sm3-frame tucky-sm3-f1 absolute inset-0" aria-hidden="true">
            <path d="M12 11C9.5 5.6 3.5 4.8 3.8 9.6c.2 2.2 2.4 3.4 4.4 3.7-2.4.8-3.4 2.8-2.2 4.7 1.3 2 4.7.8 6-3m0-4c2.5-5.4 8.5-6.2 8.2-1.4-.2 2.2-2.4 3.4-4.4 3.7 2.4.8 3.4 2.8 2.2 4.7-1.3 2-4.7.8-6-3" fill="currentColor" fillOpacity="0.26" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
            <path d="M12 7v11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <svg viewBox="0 0 24 24" fill="none" className="tucky-sm3-frame tucky-sm3-f2 absolute inset-0" aria-hidden="true">
            <path d="M12 11.2c-1.8-4.8-5.4-5.4-5.2-1 .2 2 1.8 3 3.2 3.3-1.8.8-2.4 2.4-1.5 4.1 1 1.7 2.8.6 3.5-2.6m0-3.8c1.8-4.8 5.4-5.4 5.2-1-.2 2-1.8 3-3.2 3.3 1.8.8 2.4 2.4 1.5 4.1-1 1.7-2.8.6-3.5-2.6" fill="currentColor" fillOpacity="0.32" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
            <path d="M12 6.5v11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <svg viewBox="0 0 24 24" fill="none" className="tucky-sm3-frame tucky-sm3-f3 absolute inset-0" aria-hidden="true">
            <g transform="translate(0 -1)">
              <path d="M12 11C9.5 5.6 3.5 4.8 3.8 9.6c.2 2.2 2.4 3.4 4.4 3.7-2.4.8-3.4 2.8-2.2 4.7 1.3 2 4.7.8 6-3m0-4c2.5-5.4 8.5-6.2 8.2-1.4-.2 2.2-2.4 3.4-4.4 3.7 2.4.8 3.4 2.8 2.2 4.7-1.3 2-4.7.8-6-3" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
              <path d="M12 7v11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </g>
          </svg>
        </span>
      );
    case 'sm-camera':
      return <StopMotionPhotoIcon size={size} className={className} />;

    case 'folder':
    default:
      return <DuotoneFolderIcon size={size} className={className} />;
  }
};

/* ============================================================================
   PROFILE STOP-MOTION SOCIAL MEDIA ICONS (Brand Palette Harmonized with Tucky)
   ============================================================================ */

export interface SocialPlatformVisual {
  label: string;
  brandBg: string;
  brandAccent: string;
  brandInk: string;
  placeholder: string;
}

export const SOCIAL_PLATFORM_VISUALS: Record<string, SocialPlatformVisual> = {
  instagram: {
    label: 'Instagram',
    brandBg: 'linear-gradient(135deg, #FFE0EE 0%, #FFD4BA 100%)',
    brandAccent: '#E1306C',
    brandInk: '#6B1237',
    placeholder: 'https://instagram.com/seuuser',
  },
  tiktok: {
    label: 'TikTok',
    brandBg: 'linear-gradient(135deg, #F6EAF2 0%, #E3F7F6 100%)',
    brandAccent: '#FE2C55',
    brandInk: '#1A1420',
    placeholder: 'https://tiktok.com/@seuuser',
  },
  youtube: {
    label: 'YouTube',
    brandBg: 'linear-gradient(135deg, #FFE3E6 0%, #FFD4DA 100%)',
    brandAccent: '#E6213A',
    brandInk: '#5E111B',
    placeholder: 'https://youtube.com/@seucanal',
  },
  twitter: {
    label: 'X / Twitter',
    brandBg: 'linear-gradient(135deg, #F2E8EE 0%, #E6DCE4 100%)',
    brandAccent: '#2B1B24',
    brandInk: '#2B1B24',
    placeholder: 'https://x.com/seuuser',
  },
  pinterest: {
    label: 'Pinterest',
    brandBg: 'linear-gradient(135deg, #FFE0E6 0%, #FFC7D2 100%)',
    brandAccent: '#D91B3A',
    brandInk: '#5D0E1F',
    placeholder: 'https://pinterest.com/seuuser',
  },
  threads: {
    label: 'Threads',
    brandBg: 'linear-gradient(135deg, #F5EAF0 0%, #EADCE6 100%)',
    brandAccent: '#3A1F2E',
    brandInk: '#3A1F2E',
    placeholder: 'https://threads.net/@seuuser',
  },
  spotify: {
    label: 'Spotify',
    brandBg: 'linear-gradient(135deg, #DFF8E9 0%, #C8F2DA 100%)',
    brandAccent: '#1AA64B',
    brandInk: '#0D4D25',
    placeholder: 'https://open.spotify.com/user/...',
  },
  website: {
    label: 'Site / Blog',
    brandBg: 'linear-gradient(135deg, #FFE7F2 0%, #F9D2E4 100%)',
    brandAccent: '#DB4B84',
    brandInk: '#4A1D2F',
    placeholder: 'https://seusite.com',
  },
};

export const StopMotionSocialIcon: React.FC<{
  platform: string;
  size?: number;
  className?: string;
}> = ({ platform, size = 22, className = '' }) => {
  const vis = SOCIAL_PLATFORM_VISUALS[platform] || SOCIAL_PLATFORM_VISUALS.website;
  const accent = vis.brandAccent;

  const renderInnerFrame = (frameIndex: 1 | 2 | 3) => {
    const scale = frameIndex === 2 ? 'scale(1.07)' : frameIndex === 3 ? 'scale(0.95) rotate(-4deg)' : 'scale(1)';
    const transformStyle = { transform: scale, transformOrigin: 'center' };
    switch (platform) {
      case 'instagram':
        return (
          <g style={transformStyle}>
            <rect x="3.5" y="3.5" width="17" height="17" rx="5" fill={accent} fillOpacity={frameIndex === 2 ? '0.26' : '0.16'} stroke={accent} strokeWidth="2.1" />
            <circle cx="12" cy="12" r={frameIndex === 2 ? '4.1' : '3.6'} stroke={accent} strokeWidth="2" />
            <circle cx="17" cy="7" r="1.2" fill={accent} />
            {frameIndex === 3 && <path d="M19.5 3.5v2M18.5 4.5h2" stroke={accent} strokeWidth="1.6" strokeLinecap="round" />}
          </g>
        );
      case 'tiktok':
        return (
          <g style={transformStyle}>
            <path d="M14.2 3.8v10.5a3.5 3.5 0 1 1-2.6-3.4" stroke="#25F4EE" strokeWidth="2.2" strokeLinecap="round" transform="translate(-0.8 -0.4)" />
            <path d="M14.2 3.8v10.5a3.5 3.5 0 1 1-2.6-3.4" stroke="#FE2C55" strokeWidth="2.2" strokeLinecap="round" transform="translate(0.7 0.4)" />
            <path d="M14.2 3.8v10.5a3.5 3.5 0 1 1-2.6-3.4" stroke={vis.brandInk} strokeWidth="2" strokeLinecap="round" />
            <path d="M14.2 5.4c1.2 2 2.9 3.1 5 3.4" stroke={accent} strokeWidth="2.1" strokeLinecap="round" />
          </g>
        );
      case 'youtube':
        return (
          <g style={transformStyle}>
            <rect x="2.8" y="5.5" width="18.4" height="13" rx="4" fill={accent} fillOpacity={frameIndex === 2 ? '0.28' : '0.18'} stroke={accent} strokeWidth="2.1" />
            <path d="m10.3 9.2 5.2 2.8-5.2 2.8V9.2Z" fill={accent} />
          </g>
        );
      case 'twitter':
        return (
          <g style={transformStyle}>
            <path d="M5 4.8h3.9l10.1 14.4h-3.9L5 4.8Z" fill={accent} fillOpacity="0.2" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
            <path d="M18.5 4.8 5.5 19.2" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
          </g>
        );
      case 'pinterest':
        return (
          <g style={transformStyle}>
            <circle cx="12" cy="12" r="9" fill={accent} fillOpacity={frameIndex === 2 ? '0.26' : '0.18'} stroke={accent} strokeWidth="2.1" />
            <path d="M9.6 19.2 11 13m-.4-3c0-2 1.4-3.3 3.2-3.3 1.8 0 3 1.2 3 3 0 2.1-1.2 4-3 4-.8 0-1.5-.4-1.8-1" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );
      case 'threads':
        return (
          <g style={transformStyle}>
            <circle cx="12" cy="12" r="8.8" fill={accent} fillOpacity="0.18" stroke={accent} strokeWidth="2" />
            <path d="M14.7 11.7c0-1.9-1.2-3.1-2.9-3.1-1.5 0-2.6 1-2.6 2.4s1 2.3 2.5 2.3c1.6 0 2.9-1 3-2.7.2 3.1-1 5-3.2 5-2 0-3.5-1.5-3.5-3.8 0-2.5 1.6-4.5 4.3-4.5 2.5 0 4.3 1.8 4.3 4.3" stroke={accent} strokeWidth="1.9" strokeLinecap="round" />
          </g>
        );
      case 'spotify':
        return (
          <g style={transformStyle}>
            <circle cx="12" cy="12" r="9" fill={accent} fillOpacity={frameIndex === 2 ? '0.28' : '0.18'} stroke={accent} strokeWidth="2.1" />
            <path d="M7.3 9.6c3.2-.9 6.6-.6 9.5.8M8.1 12.6c2.6-.7 5.4-.5 7.8.7M8.9 15.5c2-.5 4.1-.3 5.9.6" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          </g>
        );
      default:
        return (
          <g style={transformStyle}>
            <circle cx="12" cy="12" r="8.8" fill={accent} fillOpacity="0.18" stroke={accent} strokeWidth="2.1" />
            <ellipse cx="12" cy="12" rx="3.7" ry="8.8" stroke={accent} strokeWidth="1.8" />
            <path d="M3.5 12h17" stroke={accent} strokeWidth="1.8" />
          </g>
        );
    }
  };

  return (
    <span className={`relative inline-flex items-center justify-center ${className}`} style={{ width: size, height: size }}>
      <svg viewBox="0 0 24 24" fill="none" className="tucky-sm3-frame tucky-sm3-f1 absolute inset-0" aria-hidden="true">
        {renderInnerFrame(1)}
      </svg>
      <svg viewBox="0 0 24 24" fill="none" className="tucky-sm3-frame tucky-sm3-f2 absolute inset-0" aria-hidden="true">
        {renderInnerFrame(2)}
      </svg>
      <svg viewBox="0 0 24 24" fill="none" className="tucky-sm3-frame tucky-sm3-f3 absolute inset-0" aria-hidden="true">
        {renderInnerFrame(3)}
      </svg>
    </span>
  );
};

export const CoquetteBowAccent: React.FC<{ size?: number; className?: string }> = ({ size = 20, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M11 11.2C8.3 7.4 4 6.5 3.6 9.5c-.3 2.3 3.2 3.3 7.4 2.3m2-.6c2.7-3.8 7-4.7 7.4-1.7.3 2.3-3.2 3.3-7.4 2.3"
      fill="currentColor"
      fillOpacity="0.34"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="12" cy="11.6" r="1.8" fill="currentColor" />
    <path d="M11 13.3 8.2 19M13 13.3l2.8 5.7" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
  </svg>
);

/* ============================================================================
   STOP-MOTION PADLOCK ICON (Twitter/X Style — Icon Only, No Text)
   ============================================================================ */
export const StopMotionLockIcon: React.FC<{ size?: number; className?: string }> = ({
  size = 16,
  className = '',
}) => (
  <span
    className={`tucky-lock-sm relative inline-flex items-center justify-center shrink-0 ${className}`}
    style={{ width: size, height: size }}
    aria-label="Conta privada"
  >
    {/* Frame 1: Locked steady */}
    <svg viewBox="0 0 24 24" fill="none" className="tucky-sm3-frame tucky-sm3-f1 absolute inset-0" aria-hidden="true">
      <path d="M7.5 10.5V7.8a4.5 4.5 0 0 1 9 0v2.7" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
      <rect x="5" y="10.5" width="14" height="10" rx="3" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="2.2" />
      <circle cx="12" cy="15.3" r="1.4" fill="currentColor" />
    </svg>
    {/* Frame 2: Slight shackle lift & tilt */}
    <svg viewBox="0 0 24 24" fill="none" className="tucky-sm3-frame tucky-sm3-f2 absolute inset-0" aria-hidden="true">
      <g transform="rotate(-5 12 12)">
        <path d="M7.5 10V7.2a4.5 4.5 0 0 1 9 0V10" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
        <rect x="5" y="10.5" width="14" height="10" rx="3" fill="currentColor" fillOpacity="0.34" stroke="currentColor" strokeWidth="2.2" />
        <path d="M12 14.3v2.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
      </g>
    </svg>
    {/* Frame 3: Snap lock click */}
    <svg viewBox="0 0 24 24" fill="none" className="tucky-sm3-frame tucky-sm3-f3 absolute inset-0" aria-hidden="true">
      <g transform="scale(1.06)" style={{ transformOrigin: 'center' }}>
        <path d="M7.5 10.5V7.8a4.5 4.5 0 0 1 9 0v2.7" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
        <rect x="5" y="10.5" width="14" height="10" rx="3" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="2.2" />
        <circle cx="12" cy="15.3" r="1.5" fill="currentColor" />
      </g>
    </svg>
  </span>
);

/* ============================================================================
   RARE ICON-ONLY ANIMATED SEALS (No Text, Rare Holographic / Prism Effects)
   ============================================================================ */
export type RareSealId = 'pro-rose' | 'coquette-club' | 'collector' | 'achiever';

export const RareAnimatedSeal: React.FC<{
  sealId: RareSealId;
  unlocked?: boolean;
  size?: number;
  title?: string;
  onClick?: () => void;
}> = ({ sealId, unlocked = true, size = 28, title, onClick }) => {
  const uid = React.useId().replace(/:/g, '');

  if (sealId === 'pro-rose') {
    const diamondW = Math.max(18, Math.round(size * 1.05));
    const diamondH = Math.max(18, Math.round(size * 0.98));
    const diamondBody = (
      <svg
        width={diamondW}
        height={diamondH}
        viewBox="0 0 28 26"
        fill="none"
        aria-hidden="true"
        className={`block ${unlocked ? 'tucky-pro-diamond' : 'opacity-65 grayscale-[35%]'}`}
      >
        <defs>
          <linearGradient id={`tucky-dia-top-${uid}`} x1="4" y1="3" x2="24" y2="11" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFF5FA" />
            <stop offset="48%" stopColor="#FF9ECA" />
            <stop offset="100%" stopColor="#F26398" />
          </linearGradient>
          <linearGradient id={`tucky-dia-bot-${uid}`} x1="3" y1="10" x2="23" y2="24" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFB8D8" />
            <stop offset="50%" stopColor="#F26398" />
            <stop offset="100%" stopColor="#BE185D" />
          </linearGradient>
        </defs>

        {/* Outer faceted diamond silhouette */}
        <path
          d="M7.2 4.2h13.6L25.5 10.4 14 23.8 2.5 10.4 7.2 4.2Z"
          fill={`url(#tucky-dia-bot-${uid})`}
          stroke="#4A1D2F"
          strokeWidth="1.65"
          strokeLinejoin="round"
        />
        {/* Crown upper facets */}
        <path
          d="M7.2 4.2h13.6L25.5 10.4H2.5L7.2 4.2Z"
          fill={`url(#tucky-dia-top-${uid})`}
        />
        {/* Table center facet */}
        <path
          d="M10.3 4.2h7.4l2.1 6.2H8.2l2.1-6.2Z"
          fill="#FFF0F7"
          fillOpacity="0.88"
        />
        {/* Left & right prism facet highlights */}
        <path
          d="M2.5 10.4h5.7L14 23.8 2.5 10.4Z"
          fill="#FFD1E6"
          fillOpacity="0.45"
        />
        <path
          d="M19.8 10.4h5.7L14 23.8l5.8-13.4Z"
          fill="#9D174D"
          fillOpacity="0.28"
        />
        {/* Facet cut lines */}
        <path
          d="M2.5 10.4h23M10.3 4.2 8.2 10.4 14 23.8 19.8 10.4 17.7 4.2"
          stroke="#4A1D2F"
          strokeOpacity="0.65"
          strokeWidth="1"
          strokeLinejoin="round"
        />
        {/* Specular prism sparkle */}
        <path
          d="M22.2 1.2l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2Z"
          fill="#FFFFFF"
          stroke="#F26398"
          strokeWidth="0.65"
        />
      </svg>
    );

    if (!onClick) {
      return (
        <span
          role="img"
          title={title}
          aria-label={title}
          className="relative inline-flex items-center justify-center shrink-0 cursor-default"
        >
          {diamondBody}
        </span>
      );
    }

    return (
      <button
        type="button"
        onClick={onClick}
        title={title}
        aria-label={title}
        className="relative inline-flex items-center justify-center shrink-0 cursor-pointer hover:scale-110 active:scale-95 transition-transform"
      >
        {diamondBody}
      </button>
    );
  }

  const sealConfig: Record<
    RareSealId,
    { rarityClass: string; bg: string; color: string; border: string }
  > = {
    'pro-rose': {
      rarityClass: unlocked ? 'tucky-seal-rare tucky-seal-rare-holo' : '',
      bg: unlocked
        ? 'linear-gradient(135deg, #FF75AB 0%, #F26398 52%, #FFC86B 100%)'
        : '#F4ECEF',
      color: unlocked ? '#FFFFFF' : '#9C838E',
      border: unlocked ? '#4A1D2F' : '#B59AA6',
    },
    'coquette-club': {
      rarityClass: unlocked ? 'tucky-seal-rare tucky-seal-rare-rose' : '',
      bg: unlocked
        ? 'linear-gradient(135deg, #FFE1EE 0%, #FF9AC4 55%, #F26398 100%)'
        : '#F4ECEF',
      color: unlocked ? '#6B1237' : '#9C838E',
      border: unlocked ? '#4A1D2F' : '#B59AA6',
    },
    collector: {
      rarityClass: unlocked ? 'tucky-seal-rare tucky-seal-rare-prism' : '',
      bg: unlocked
        ? 'linear-gradient(135deg, #D9F7EA 0%, #8AE5BE 55%, #6AC8FF 100%)'
        : '#F4ECEF',
      color: unlocked ? '#134A34' : '#9C838E',
      border: unlocked ? '#1F4D39' : '#B59AA6',
    },
    achiever: {
      rarityClass: unlocked ? 'tucky-seal-rare tucky-seal-rare-prism' : '',
      bg: unlocked
        ? 'linear-gradient(135deg, #FFF1B8 0%, #F26398 55%, #FF9EBB 100%)'
        : '#F4ECEF',
      color: unlocked ? '#4A1D2F' : '#9C838E',
      border: unlocked ? '#4A1D2F' : '#B59AA6',
    },
  };

  const cfg = sealConfig[sealId];

  const renderGlyph = () => {
    switch (sealId) {
      case 'coquette-club':
        return <CoquetteBowAccent size={Math.round(size * 0.6)} />;
      case 'collector':
        return (
          <svg width={size * 0.54} height={size * 0.54} viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M3.5 7.5a2 2 0 0 1 2-2h4.2l2 2.2H18.5a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-10.2Z"
              fill="currentColor"
              fillOpacity="0.28"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path d="M9.5 14a2.2 2.2 0 0 1 2.5-1.6A2.2 2.2 0 0 1 14.5 14c0 1.8-2.5 3.2-2.5 3.2S9.5 15.8 9.5 14Z" fill="currentColor" />
          </svg>
        );
      case 'achiever':
      default:
        return (
          <svg width={size * 0.54} height={size * 0.54} viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M7 5h10v4.5a5 5 0 0 1-10 0V5Zm0 1.5H4.5a1.5 1.5 0 0 0-1.5 1.5c0 1.8 1.5 3 4 3m10-4.5h2.5a1.5 1.5 0 0 1 1.5 1.5c0 1.8-1.5 3-4 3m-5 3.5v4m-3.5 0h7"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        );
    }
  };

  const sharedClassName = `relative inline-flex items-center justify-center rounded-full border-1.5 shadow-[1.5px_1.5px_0px_rgba(74,29,47,0.8)] overflow-hidden shrink-0 ${
    unlocked ? '' : 'opacity-55 grayscale'
  } ${onClick ? 'cursor-pointer hover:scale-110 transition-transform' : 'cursor-default'} ${cfg.rarityClass}`;

  const sharedStyle = {
    width: size,
    height: size,
    background: cfg.bg,
    color: cfg.color,
    borderColor: cfg.border,
  };

  if (!onClick) {
    return (
      <span
        role="img"
        title={title}
        aria-label={title}
        style={sharedStyle}
        className={sharedClassName}
      >
        <span className="relative z-10 inline-flex items-center justify-center">{renderGlyph()}</span>
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      style={sharedStyle}
      className={sharedClassName}
    >
      <span className="relative z-10 inline-flex items-center justify-center">{renderGlyph()}</span>
    </button>
  );
};

/* ============================================================================
   GLOBAL FEED EARTH ICONS (Hand-Drawn Top Icon & Stop-Motion Bottom Nav Icon)
   ============================================================================ */

export const HandDrawnEarthIcon: React.FC<{ size?: number; className?: string; filledBorder?: boolean }> = ({
  size = 24,
  className = '',
  filledBorder = true,
}) => {
  const uid = React.useId().replace(/:/g, '');
  const glowId = `tucky-earth-glow-${uid}`;
  const clipId = `tucky-earth-clip-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      style={{ filter: 'drop-shadow(0 0 3px rgba(242, 99, 152, 0.42))' }}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={glowId} cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#FFF6FA" stopOpacity="0.95" />
          <stop offset="62%" stopColor="#FFE1EE" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#F9B8D2" stopOpacity="0.48" />
        </radialGradient>
        <clipPath id={clipId}>
          <circle cx="14" cy="14" r="9.6" />
        </clipPath>
      </defs>

      {/* Soft rosy glow halo behind pencil sketch */}
      <circle cx="14" cy="14" r="11.2" fill="#F26398" fillOpacity="0.16" />

      {/* Tinted paper sphere */}
      <circle cx="14" cy="14" r="9.6" fill={`url(#${glowId})`} />

      {/* Hand-drawn pencil continents & subtle shading lines (no green/blue) */}
      <g clipPath={`url(#${clipId})`} strokeLinecap="round" strokeLinejoin="round">
        {/* Soft upper-left light reflection */}
        <ellipse cx="10.4" cy="9.6" rx="3.4" ry="2.2" transform="rotate(-24 10.4 9.6)" fill="#FFFFFF" fillOpacity="0.6" />

        {/* Americas-like sketchy contour */}
        <path
          d="M7.2 7.8C8.3 8.1 9.6 8.3 10.1 9.3C10.5 10.1 9.6 10.8 9.2 11.4C8.9 11.9 9.5 12.6 10.2 12.9C11 13.3 11.6 14 11.3 14.9C11 15.8 10.1 16.3 9.9 17.3C9.8 18 10.4 18.8 10 19.6C9.6 20.4 8.7 20.9 8.2 21.5"
          stroke="#4A1D2F"
          strokeWidth="1.35"
        />
        {/* Delicate pencil cross-hatch inside left continent */}
        <path
          d="M6.4 9.5L8.2 8.7M6.3 11.2L8.9 10M8.2 15.1L10.3 14.2M8.1 17.2L9.7 16.5"
          stroke="#D85B8E"
          strokeOpacity="0.58"
          strokeWidth="0.9"
        />

        {/* Europe/Africa/Asia-like sketchy contour */}
        <path
          d="M17.2 6.4C16.2 7.1 15.4 7.9 15.7 8.9C16 9.7 16.9 9.9 17.2 10.7C17.4 11.3 16.3 11.9 15.7 12.5C14.8 13.4 15.2 14.8 16.1 15.3C16.8 15.7 17.5 16.4 17.4 17.4C17.3 18.4 18 19.1 18.8 19.6"
          stroke="#4A1D2F"
          strokeWidth="1.35"
        />
        <path
          d="M19.8 9.2C18.9 9.5 18.5 10.3 19.1 11.1C19.6 11.8 20.8 11.7 21.6 12.4C22.2 12.9 22.3 13.9 21.9 14.7"
          stroke="#4A1D2F"
          strokeWidth="1.25"
        />
        {/* Light pencil shading ticks */}
        <path
          d="M16.5 8.1L18.4 7.3M16.2 13.6L18.2 12.7M17.1 16.4L19.1 15.5M19.3 11.1L21 10.4"
          stroke="#D85B8E"
          strokeOpacity="0.55"
          strokeWidth="0.9"
        />

        {/* Subtle hand-drawn equator curve */}
        <path
          d="M4.8 13.8C8.6 15.1 18.9 15 23.2 13.6"
          stroke="#F26398"
          strokeOpacity="0.52"
          strokeWidth="0.95"
          strokeDasharray="1.8 1.6"
        />
        {/* Light graphite meridian sketch */}
        <path
          d="M14.1 4.6C12.2 8.9 12.1 18.7 14 23.4"
          stroke="#4A1D2F"
          strokeOpacity="0.32"
          strokeWidth="0.85"
          strokeDasharray="2 1.8"
        />
      </g>

      {/* Primary pencil outer ring (slightly organic hand-drawn feel) */}
      <path
        d="M14 4.35C19.25 4.2 23.65 8.45 23.62 13.95C23.58 19.38 19.32 23.62 13.96 23.65C8.52 23.68 4.32 19.28 4.38 13.92C4.44 8.58 8.78 4.5 14 4.35Z"
        stroke="#4A1D2F"
        strokeWidth={filledBorder ? '1.95' : '1.75'}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Second faint pencil over-stroke for true sketchbook texture */}
      <path
        d="M13.6 4.75C18.95 4.65 23.25 8.85 23.18 14.2C23.1 19.25 18.95 23.2 13.85 23.25C8.85 23.3 4.82 19.15 4.88 14.12"
        stroke="#4A1D2F"
        strokeOpacity="0.28"
        strokeWidth="0.85"
        strokeLinecap="round"
      />

      {/* Soft pink 4-point pencil sparkle */}
      <path
        d="M22.2 3.2L22.7 4.6L24.1 5.1L22.7 5.6L22.2 7L21.7 5.6L20.3 5.1L21.7 4.6L22.2 3.2Z"
        fill="#F26398"
        stroke="#4A1D2F"
        strokeWidth="0.7"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const StopMotionEarthIcon: React.FC<{
  size?: number;
  className?: string;
  paused?: boolean;
  filledBorder?: boolean;
}> = ({ size = 44, className = '', filledBorder = false }) => (
  <HandDrawnEarthIcon size={size} className={className} filledBorder={filledBorder} />
);

export const HomeDockIcon: React.FC<{ size?: number; className?: string }> = ({
  size = 20,
  className = '',
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M4.2 10.6 12 4l7.8 6.6v8.2a1.7 1.7 0 0 1-1.7 1.7H5.9a1.7 1.7 0 0 1-1.7-1.7v-8.2Z"
      fill="currentColor"
      fillOpacity="0.2"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinejoin="round"
    />
    <path
      d="M9.5 20.5v-5.6a1.4 1.4 0 0 1 1.4-1.4h2.2a1.4 1.4 0 0 1 1.4 1.4v5.6"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);


