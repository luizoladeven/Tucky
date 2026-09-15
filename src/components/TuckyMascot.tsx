import React from 'react';

interface TuckyMascotProps {
  size?: number;
  className?: string;
  expression?: 'happy' | 'winking' | 'excited';
  withShadow?: boolean;
}

export const TuckyMascot: React.FC<TuckyMascotProps> = ({
  size = 64,
  className = '',
  expression = 'happy',
  withShadow = false,
}) => {
  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      style={{ width: size, height: size * 1.15 }}
    >
      <svg
        viewBox="0 0 100 115"
        width={size}
        height={size * 1.15}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="overflow-visible filter drop-shadow-sm"
      >
        {/* Soft shadow if requested */}
        {withShadow && (
          <ellipse cx="50" cy="112" rx="36" ry="6" fill="#000000" fillOpacity="0.15" />
        )}

        {/* Outer offset hard shadow border */}
        <path
          d="M26 14C26 8.47715 30.4772 4 36 4H76C81.5228 4 86 8.47715 86 14V102L56 86L26 102V14Z"
          fill="#000000"
          transform="translate(3, 3)"
        />

        {/* Bookmark Body base (Warm Yellow #FDC835) */}
        <path
          d="M26 14C26 8.47715 30.4772 4 36 4H76C81.5228 4 86 8.47715 86 14V102L56 86L26 102V14Z"
          fill="#FDC835"
          stroke="#000000"
          strokeWidth="6"
          strokeLinejoin="round"
        />

        {/* Bottom Ribbon Notches Detail (Blue/Indigo lining inside bottom tails) */}
        <path
          d="M26 90L56 74L86 90V102L56 86L26 102V90Z"
          fill="#3B82F6"
          stroke="#000000"
          strokeWidth="3"
        />

        {/* Face Elements */}
        {/* Eyes */}
        {expression === 'winking' ? (
          <>
            <circle cx="46" cy="46" r="4.5" fill="#18181B" />
            <path
              d="M62 46C64 43 68 43 70 46"
              stroke="#18181B"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          </>
        ) : (
          <>
            <circle cx="47" cy="45" r="4.5" fill="#18181B" />
            <circle cx="67" cy="45" r="4.5" fill="#18181B" />
            {/* Eye twinkles */}
            <circle cx="48.5" cy="43.5" r="1.5" fill="#FFFFFF" />
            <circle cx="68.5" cy="43.5" r="1.5" fill="#FFFFFF" />
          </>
        )}

        {/* Smile */}
        <path
          d="M51 54C54 58 60 58 63 54"
          stroke="#18181B"
          strokeWidth="3.5"
          strokeLinecap="round"
        />

        {/* Cute blush cheeks */}
        <ellipse cx="40" cy="53" rx="3.5" ry="2" fill="#F43F5E" fillOpacity="0.4" />
        <ellipse cx="74" cy="53" rx="3.5" ry="2" fill="#F43F5E" fillOpacity="0.4" />

        {/* Chain Link Accessory on top-left ear */}
        <g transform="translate(10, 8) rotate(-22)">
          {/* Back link */}
          <rect
            x="4"
            y="4"
            width="22"
            height="14"
            rx="7"
            fill="#FFFFFF"
            stroke="#000000"
            strokeWidth="3.5"
          />
          {/* Interlocking Red Link */}
          <rect
            x="14"
            y="10"
            width="22"
            height="14"
            rx="7"
            fill="#FF4B4B"
            stroke="#000000"
            strokeWidth="3.5"
          />
          {/* Cutout center */}
          <rect x="19" y="14" width="12" height="6" rx="3" fill="#FDC835" />
        </g>
      </svg>
    </div>
  );
};
