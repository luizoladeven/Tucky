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
    case 'folder':
    default:
      return <DuotoneFolderIcon size={size} className={className} />;
  }
};
