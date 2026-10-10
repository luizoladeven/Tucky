import React from 'react';

interface TuckyProIllustrationProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'auto';
}

export const TuckyProIllustration: React.FC<TuckyProIllustrationProps> = ({
  className = '',
  size = 'auto',
}) => {
  const sizeClasses = {
    sm: 'max-w-[200px]',
    md: 'max-w-[250px]',
    lg: 'max-w-[300px]',
    auto: 'w-full max-w-[250px] sm:max-w-[300px]',
  }[size];

  return (
    <div
      className={`relative mx-auto flex items-center justify-center select-none ${sizeClasses} ${className}`}
      aria-label="Tucky Pro Illustration"
      role="img"
    >
      <img
        src="/premium-hero.webp"
        alt="Tucky Pro"
        className="w-full h-auto object-contain"
        draggable={false}
      />
    </div>
  );
};
