import React from 'react';

interface TuckyMascotProps {
  size?: number;
  className?: string;
  expression?: 'happy' | 'winking' | 'excited';
  withShadow?: boolean;
}

export const TuckyMascot: React.FC<TuckyMascotProps> = ({
  size = 72,
  className = '',
  withShadow = false,
}) => {
  return (
    <div
      className={`relative inline-flex items-center justify-center select-none shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      <img
        src="/tucky-mascot-chain.png"
        alt="Tucky Mascot"
        width={size}
        height={size}
        className={`w-full h-full object-contain pointer-events-none transition-transform duration-200 scale-110 ${
          withShadow ? 'drop-shadow-[0_6px_12px_rgba(0,0,0,0.18)]' : ''
        }`}
        loading="eager"
        decoding="async"
        draggable={false}
      />
    </div>
  );
};
