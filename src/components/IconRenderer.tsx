import React from 'react';
import { DuotoneIconProps, renderDuotoneCollectionIcon } from './DuotoneIcons';

const makeDuotoneIcon = (id: string): React.FC<DuotoneIconProps> => {
  const IconComponent: React.FC<DuotoneIconProps> = ({ size = 20, className = '' }) => (
    <>{renderDuotoneCollectionIcon(id, size, className)}</>
  );
  return IconComponent;
};

export const AVAILABLE_ICONS = [
  { id: 'folder', name: 'Folder', Icon: makeDuotoneIcon('folder') },
  { id: 'star', name: 'Star', Icon: makeDuotoneIcon('star') },
  { id: 'heart', name: 'Heart', Icon: makeDuotoneIcon('heart') },
  { id: 'bookmark', name: 'Bookmark', Icon: makeDuotoneIcon('bookmark') },
  { id: 'music', name: 'Music', Icon: makeDuotoneIcon('music') },
  { id: 'camera', name: 'Camera', Icon: makeDuotoneIcon('camera') },
  { id: 'flag', name: 'Flag', Icon: makeDuotoneIcon('flag') },
  { id: 'moon', name: 'Moon', Icon: makeDuotoneIcon('moon') },
  { id: 'sun', name: 'Sun', Icon: makeDuotoneIcon('sun') },
  { id: 'cloud', name: 'Cloud', Icon: makeDuotoneIcon('cloud') },
  { id: 'map-pin', name: 'Pin', Icon: makeDuotoneIcon('map-pin') },
  { id: 'calendar', name: 'Calendar', Icon: makeDuotoneIcon('calendar') },
  { id: 'globe', name: 'Web', Icon: makeDuotoneIcon('globe') },
  { id: 'gift', name: 'Gift', Icon: makeDuotoneIcon('gift') },
  { id: 'leaf', name: 'Leaf', Icon: makeDuotoneIcon('leaf') },
  { id: 'briefcase', name: 'Work', Icon: makeDuotoneIcon('briefcase') },
  { id: 'shopping-cart', name: 'Cart', Icon: makeDuotoneIcon('shopping-cart') },
  { id: 'plane', name: 'Travel', Icon: makeDuotoneIcon('plane') },
  { id: 'car', name: 'Car', Icon: makeDuotoneIcon('car') },
  { id: 'coffee', name: 'Coffee', Icon: makeDuotoneIcon('coffee') },
  { id: 'film', name: 'Film', Icon: makeDuotoneIcon('film') },
  { id: 'headphones', name: 'Audio', Icon: makeDuotoneIcon('headphones') },
  { id: 'palette', name: 'Design', Icon: makeDuotoneIcon('palette') },
  { id: 'more', name: 'Other', Icon: makeDuotoneIcon('more') },
  { id: 'zap', name: 'Fast', Icon: makeDuotoneIcon('zap') },
  { id: 'book-open', name: 'Read', Icon: makeDuotoneIcon('book-open') },
  { id: 'code', name: 'Code', Icon: makeDuotoneIcon('code') },
];

export const AVAILABLE_COLORS = [
  '#FDC835', // Yellow
  '#FF5E8A', // Pink
  '#A682FF', // Purple
  '#4D96FF', // Blue
  '#00D2A0', // Teal
  '#6BCB77', // Green
  '#B4E197', // Lime
  '#FF8038', // Orange
  '#F7E1AE', // Warm Cream
  '#C5C8D4', // Grey
  '#78909C', // Slate
  '#E57399', // Rose
  '#BCAAA4', // Tan
  '#2D3748', // Charcoal
  '#FF6B6B', // Coral
  '#6C5CE7', // Indigo
];

interface IconRendererProps {
  icon: string;
  className?: string;
  size?: number;
}

export const IconRenderer: React.FC<IconRendererProps> = ({ icon, className = '', size = 20 }) => {
  return <>{renderDuotoneCollectionIcon(icon, size, className)}</>;
};
