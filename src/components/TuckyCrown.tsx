import React from 'react';

interface TuckyCrownProps {
  size?: number;
  className?: string;
}

export const TuckyCrown: React.FC<TuckyCrownProps> = ({ size = 22, className = '' }) => {
  return (
    <div
      className={`inline-flex items-center justify-center shrink-0 rounded-xl border-1.5 border-black bg-[#F26398] shadow-[1.5px_1.5px_0px_#000000] p-1.5 ${className}`}
      style={{ width: size + 10, height: size + 10 }}
    >
      <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="overflow-visible"
      >
        <defs>
          <linearGradient id="crownGold" x1="2" y1="4" x2="22" y2="20" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFF2A3" />
            <stop offset="0.5" stopColor="#F26398" />
            <stop offset="1" stopColor="#E5A610" />
          </linearGradient>
        </defs>

        {/* Crown base platform */}
        <path
          d="M3 18.5H21V20.5C21 20.7761 20.7761 21 20.5 21H3.5C3.22386 21 3 20.7761 3 20.5V18.5Z"
          fill="#18181B"
        />

        {/* Crown body with 3 peaks */}
        <path
          d="M4 18L2.5 8L8 12.5L12 4.5L16 12.5L21.5 8L20 18H4Z"
          fill="url(#crownGold)"
          stroke="#18181B"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />

        {/* Jewels on tips */}
        <circle cx="12" cy="4.5" r="1.6" fill="#FFFFFF" stroke="#18181B" strokeWidth="1.2" />
        <circle cx="2.5" cy="8" r="1.3" fill="#FFFFFF" stroke="#18181B" strokeWidth="1.1" />
        <circle cx="21.5" cy="8" r="1.3" fill="#FFFFFF" stroke="#18181B" strokeWidth="1.1" />

        {/* Center jewel on headband */}
        <circle cx="12" cy="15.5" r="1.2" fill="#F43F5E" />
      </svg>
    </div>
  );
};
