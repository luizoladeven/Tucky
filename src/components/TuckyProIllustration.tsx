import React from 'react';

interface TuckyProIllustrationProps {
  className?: string;
}

export const TuckyProIllustration: React.FC<TuckyProIllustrationProps> = ({
  className = '',
}) => {
  return (
    <svg
      viewBox="0 0 400 400"
      className={`w-full h-auto ${className}`}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Tucky Pro mascot illustration"
    >
      {/* Cards fanned out */}
      <rect x="120" y="80" width="160" height="220" rx="20" fill="#F53B78" stroke="#1A1A1A" strokeWidth="4" transform="rotate(-10 200 190)" />
      <rect x="110" y="90" width="160" height="220" rx="20" fill="#35C96B" stroke="#1A1A1A" strokeWidth="4" transform="rotate(-5 200 190)" />
      <rect x="130" y="90" width="160" height="220" rx="20" fill="#4E82FF" stroke="#1A1A1A" strokeWidth="4" transform="rotate(5 200 190)" />
      <rect x="140" y="80" width="160" height="220" rx="20" fill="#7448F5" stroke="#1A1A1A" strokeWidth="4" transform="rotate(10 200 190)" />

      {/* Mascot Bookmark */}
      <path
        d="M150 50 H250 V300 L200 350 L150 300 Z"
        fill="#FFC400"
        stroke="#1A1A1A"
        strokeWidth="6"
      />
      {/* Face */}
      <circle cx="180" cy="150" r="15" fill="#1A1A1A" />
      <circle cx="220" cy="150" r="15" fill="#1A1A1A" />
      <path d="M180 200 Q200 220 220 200" stroke="#1A1A1A" strokeWidth="4" fill="none" strokeLinecap="round" />
      <circle cx="170" cy="180" r="8" fill="#F53B78" opacity="0.6" />
      <circle cx="230" cy="180" r="8" fill="#F53B78" opacity="0.6" />

      {/* Crown */}
      <path d="M170 60 L180 30 L200 50 L220 30 L230 60 Z" fill="#FFD700" stroke="#1A1A1A" strokeWidth="2" />
    </svg>
  );
};
