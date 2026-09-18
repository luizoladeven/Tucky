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
  const height = Math.round(size * 1.18);

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none shrink-0 ${className}`}
      style={{ width: size, height }}
    >
      <svg
        viewBox="0 0 100 118"
        width={size}
        height={height}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="overflow-visible"
      >
        <defs>
          <linearGradient id="tuckyGoldGrad" x1="20" y1="10" x2="80" y2="105" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFE066" />
            <stop offset="0.45" stopColor="#FDC835" />
            <stop offset="1" stopColor="#F5B318" />
          </linearGradient>
          <linearGradient id="chainGold" x1="12" y1="8" x2="28" y2="28" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFF1B8" />
            <stop offset="0.6" stopColor="#E5A610" />
            <stop offset="1" stopColor="#A86F00" />
          </linearGradient>
        </defs>

        {/* Soft ground shadow */}
        {withShadow && (
          <ellipse cx="50" cy="115" rx="34" ry="4" fill="#000000" fillOpacity="0.14" />
        )}

        {/* Hard offset border shadow (neo-brutalist style consistent with Tucky cards) */}
        <path
          d="M20 18C20 10.268 26.268 4 34 4H66C73.732 4 80 10.268 80 18V106L50 90L20 106V18Z"
          fill="#000000"
          transform="translate(2.5, 3)"
        />

        {/* Bookmark Body (Yellow Gold #FDC835) */}
        <path
          d="M20 18C20 10.268 26.268 4 34 4H66C73.732 4 80 10.268 80 18V106L50 90L20 106V18Z"
          fill="url(#tuckyGoldGrad)"
          stroke="#000000"
          strokeWidth="4"
          strokeLinejoin="round"
        />

        {/* Inner V-cut shadow lining at bottom */}
        <path
          d="M20 98L50 82L80 98V106L50 90L20 106V98Z"
          fill="#D99B0F"
          fillOpacity="0.4"
        />

        {/* Metallic Chain Charm on top-left ear */}
        <g transform="translate(14, 10)">
          {/* Back link */}
          <ellipse
            cx="6"
            cy="6"
            rx="5.5"
            ry="4"
            transform="rotate(-30 6 6)"
            fill="none"
            stroke="#000000"
            strokeWidth="3"
          />
          <ellipse
            cx="6"
            cy="6"
            rx="5.5"
            ry="4"
            transform="rotate(-30 6 6)"
            fill="none"
            stroke="url(#chainGold)"
            strokeWidth="2"
          />
          {/* Front connecting link */}
          <ellipse
            cx="14"
            cy="11"
            rx="6.5"
            ry="4.5"
            transform="rotate(25 14 11)"
            fill="none"
            stroke="#000000"
            strokeWidth="3.2"
          />
          <ellipse
            cx="14"
            cy="11"
            rx="6.5"
            ry="4.5"
            transform="rotate(25 14 11)"
            fill="none"
            stroke="url(#chainGold)"
            strokeWidth="2.2"
          />
        </g>

        {/* Cute Face Expressions */}
        {expression === 'winking' ? (
          <>
            {/* Left eye open */}
            <circle cx="39" cy="42" r="4.5" fill="#18181B" />
            <circle cx="40.5" cy="40.5" r="1.5" fill="#FFFFFF" />
            {/* Right eye winking arch */}
            <path
              d="M57 43C59 39 63 39 65 43"
              stroke="#18181B"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          </>
        ) : expression === 'excited' ? (
          <>
            {/* Happy squint arches */}
            <path
              d="M34 44C36 38 42 38 44 44"
              stroke="#18181B"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <path
              d="M56 44C58 38 64 38 66 44"
              stroke="#18181B"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          </>
        ) : (
          <>
            {/* Friendly Big Eyes */}
            <circle cx="39" cy="42" r="4.8" fill="#18181B" />
            <circle cx="61" cy="42" r="4.8" fill="#18181B" />
            {/* Eye Sparkles */}
            <circle cx="40.5" cy="40.5" r="1.7" fill="#FFFFFF" />
            <circle cx="62.5" cy="40.5" r="1.7" fill="#FFFFFF" />
          </>
        )}

        {/* Soft Blush Cheeks */}
        <ellipse cx="32" cy="49" rx="3.5" ry="2" fill="#F43F5E" fillOpacity="0.45" />
        <ellipse cx="68" cy="49" rx="3.5" ry="2" fill="#F43F5E" fillOpacity="0.45" />

        {/* Happy Smile */}
        <path
          d="M45 49C47.5 53.5 52.5 53.5 55 49"
          stroke="#18181B"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};
