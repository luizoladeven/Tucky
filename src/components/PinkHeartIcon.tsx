import React from 'react';

interface PinkHeartIconProps {
  size?: number;
  className?: string;
}

export const PinkHeartIcon: React.FC<PinkHeartIconProps> = ({ size = 20, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`inline-block shrink-0 overflow-visible ${className}`}
    >
      <defs>
        {/* Vibrant Pink Gradient */}
        <linearGradient id="pinkHeartGrad" x1="16" y1="4" x2="16" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF70A6" />
          <stop offset="50%" stopColor="#FF4382" />
          <stop offset="100%" stopColor="#E61962" />
        </linearGradient>
      </defs>

      {/* Neo-brutalist Heart Drop Shadow */}
      <path
        d="M16 27.5 C16 27.5 4 19.5 4 11.5 C4 7 7.5 4 11.5 4 C13.8 4 15.2 5.2 16 6.3 C16.8 5.2 18.2 4 20.5 4 C24.5 4 28 7 28 11.5 C28 19.5 16 27.5 16 27.5 Z"
        fill="#000000"
        transform="translate(1.2, 1.5)"
      />

      {/* Main Pink Heart */}
      <path
        d="M16 27.5 C16 27.5 4 19.5 4 11.5 C4 7 7.5 4 11.5 4 C13.8 4 15.2 5.2 16 6.3 C16.8 5.2 18.2 4 20.5 4 C24.5 4 28 7 28 11.5 C28 19.5 16 27.5 16 27.5 Z"
        fill="url(#pinkHeartGrad)"
        stroke="#000000"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />

      {/* Cute Specular Light Glint on Top-Left */}
      <path
        d="M8.5 11 C8.5 8.5 10 7 12 7"
        stroke="#FFFFFF"
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
        opacity="0.85"
      />
      <circle cx="7.5" cy="13" r="0.9" fill="#FFFFFF" opacity="0.85" />
    </svg>
  );
};
