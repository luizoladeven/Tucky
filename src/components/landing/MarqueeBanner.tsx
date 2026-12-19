import React from 'react';

interface MarqueeBannerProps {
  items: { text: string; icon?: React.ReactNode }[];
  reverse?: boolean;
  speed?: 'normal' | 'fast' | 'slow';
  variant?: 'outline' | 'black' | 'yellow' | 'subtle';
  className?: string;
}

export const MarqueeBanner: React.FC<MarqueeBannerProps> = ({
  items,
  reverse = false,
  speed = 'normal',
  variant = 'outline',
  className = '',
}) => {
  // Duplicate array multiple times to ensure seamless infinite looping
  const repeated = [...items, ...items, ...items, ...items];

  const getVariantStyles = () => {
    switch (variant) {
      case 'black':
        return 'bg-[#111111] text-[#FADCE8] border-y-3 border-black';
      case 'yellow':
        return 'bg-[#F26398] text-[#111111] border-y-3 border-black';
      case 'subtle':
        return 'bg-transparent text-neutral-300 select-none';
      case 'outline':
      default:
        return 'bg-white/80 backdrop-blur-xs text-[#111111] border-y-3 border-black';
    }
  };

  const getSpeedClass = () => {
    if (speed === 'fast') return 'animate-marquee-fast';
    if (reverse) return 'animate-marquee-reverse';
    return 'animate-marquee';
  };

  return (
    <div
      className={`relative w-full overflow-hidden select-none py-3 md:py-4 ${getVariantStyles()} ${className}`}
      aria-hidden="true"
    >
      <div className={getSpeedClass()}>
        {repeated.map((item, idx) => (
          <div key={idx} className="flex items-center gap-4 px-4 shrink-0">
            <span className="text-xl md:text-3xl lg:text-4xl font-black tracking-tight uppercase whitespace-nowrap">
              {item.text}
            </span>
            {item.icon && (
              <span className="inline-flex items-center justify-center shrink-0">
                {item.icon}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
