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
        src="/assets/aistudio/file_00000000a944820eaca1b2a1fb40b6bb_77434b5b.png"
        alt="Tucky Logo"
        width={size}
        height={size}
        className={`w-full h-full object-contain pointer-events-none transition-transform duration-200 ${
          withShadow ? 'drop-shadow-[0_6px_12px_rgba(224,67,130,0.22)]' : ''
        }`}
        loading="eager"
        decoding="async"
        draggable={false}
      />
    </div>
  );
};
