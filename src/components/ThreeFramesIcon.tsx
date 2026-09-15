import React from 'react';

interface ThreeFramesIconProps {
  size?: number;
  className?: string;
}

export const ThreeFramesIcon: React.FC<ThreeFramesIconProps> = ({
  size = 20,
  className = '',
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {/* 3 cascading frames / overlapping rounded squares as in Screenshot_20260913-172826.png */}
      <rect x="2.5" y="2.5" width="8.5" height="8.5" rx="2.5" />
      <rect x="7.75" y="7.75" width="8.5" height="8.5" rx="2.5" />
      <rect x="13" y="13" width="8.5" height="8.5" rx="2.5" />
    </svg>
  );
};
