import React from 'react';

export const StickerBadge: React.FC<{
  children: React.ReactNode;
  color?: string;
  rotate?: number;
  className?: string;
}> = ({ children, color = '#FFC400', rotate = 0, className = '' }) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border-2 border-black font-black text-xs shadow-[2px_2px_0px_#111111] select-none ${className}`}
      style={{
        backgroundColor: color,
        transform: `rotate(${rotate}deg)`,
      }}
    >
      {children}
    </span>
  );
};

export const HighlighterScribble: React.FC<{
  color?: string;
  className?: string;
}> = ({ color = '#35C96B', className = '' }) => {
  return (
    <svg
      viewBox="0 0 240 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`absolute left-0 -bottom-2 w-full h-4 pointer-events-none -z-10 ${className}`}
      preserveAspectRatio="none"
    >
      <path
        d="M3 14C45 6 120 4 237 11C180 18 80 20 5 19"
        stroke={color}
        strokeWidth="14"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.85"
      />
    </svg>
  );
};

export const SmileySticker: React.FC<{
  color?: string;
  size?: number;
  rotate?: number;
  expression?: 'happy' | 'wink' | 'open';
  className?: string;
}> = ({ color = '#F53B78', size = 36, rotate = 0, expression = 'happy', className = '' }) => {
  return (
    <div
      className={`inline-flex items-center justify-center rounded-full border-2 border-black shadow-[2px_2px_0px_#111111] select-none ${className}`}
      style={{
        width: size,
        height: size,
        backgroundColor: color,
        transform: `rotate(${rotate}deg)`,
      }}
    >
      <svg width={size * 0.65} height={size * 0.65} viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="2.5" strokeLinecap="round">
        {expression === 'happy' && (
          <>
            <circle cx="8" cy="9" r="1.5" fill="#111111" stroke="none" />
            <circle cx="16" cy="9" r="1.5" fill="#111111" stroke="none" />
            <path d="M7 14c1.5 3 8.5 3 10 0" />
          </>
        )}
        {expression === 'wink' && (
          <>
            <path d="M6 9h4" />
            <circle cx="16" cy="9" r="1.5" fill="#111111" stroke="none" />
            <path d="M7 14c1.5 3 8.5 3 10 0" />
          </>
        )}
        {expression === 'open' && (
          <>
            <circle cx="8" cy="9" r="1.5" fill="#111111" stroke="none" />
            <circle cx="16" cy="9" r="1.5" fill="#111111" stroke="none" />
            <ellipse cx="12" cy="15" rx="3.5" ry="4" fill="#111111" />
          </>
        )}
      </svg>
    </div>
  );
};

export const StarSticker: React.FC<{
  color?: string;
  size?: number;
  rotate?: number;
  className?: string;
}> = ({ color = '#FFC400', size = 32, rotate = 0, className = '' }) => {
  return (
    <div
      className={`inline-flex items-center justify-center select-none ${className}`}
      style={{
        width: size,
        height: size,
        transform: `rotate(${rotate}deg)`,
      }}
    >
      <svg width={size} height={size} viewBox="0 0 24 24" fill={color} stroke="#111111" strokeWidth="2" strokeLinejoin="round">
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
      </svg>
    </div>
  );
};
