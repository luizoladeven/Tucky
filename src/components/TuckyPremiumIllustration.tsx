import React from 'react';
import { TuckyProIllustration } from './TuckyProIllustration';

export const TuckyPremiumIllustration: React.FC<{ className?: string }> = ({ className = '' }) => {
  return <TuckyProIllustration className={className} />;
};
