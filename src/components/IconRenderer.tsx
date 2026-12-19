import React from 'react';
import { DuotoneIconProps, renderDuotoneCollectionIcon } from './DuotoneIcons';

const makeDuotoneIcon = (id: string): React.FC<DuotoneIconProps> => {
  const IconComponent: React.FC<DuotoneIconProps> = ({ size = 20, className = '' }) => (
    <>{renderDuotoneCollectionIcon(id, size, className)}</>
  );
  return IconComponent;
};

export type CollectionIconCategory = 'animated' | 'social' | 'coquette' | 'classic';

export interface CollectionIconOption {
  id: string;
  name: string;
  category: CollectionIconCategory;
  Icon: React.FC<DuotoneIconProps>;
}

export const AVAILABLE_ICONS: CollectionIconOption[] = [
  // Stop-Motion Animated Icons
  { id: 'sm-bow', name: 'Laço Animado', category: 'animated', Icon: makeDuotoneIcon('sm-bow') },
  { id: 'sm-heart', name: 'Coração Animado', category: 'animated', Icon: makeDuotoneIcon('sm-heart') },
  { id: 'sm-star', name: 'Brilho Animado', category: 'animated', Icon: makeDuotoneIcon('sm-star') },
  { id: 'sm-butterfly', name: 'Borboleta Animada', category: 'animated', Icon: makeDuotoneIcon('sm-butterfly') },
  { id: 'sm-camera', name: 'Polaroid Animada', category: 'animated', Icon: makeDuotoneIcon('sm-camera') },

  // Social Media Icons
  { id: 'social-instagram', name: 'Instagram', category: 'social', Icon: makeDuotoneIcon('social-instagram') },
  { id: 'social-tiktok', name: 'TikTok', category: 'social', Icon: makeDuotoneIcon('social-tiktok') },
  { id: 'social-youtube', name: 'YouTube', category: 'social', Icon: makeDuotoneIcon('social-youtube') },
  { id: 'social-x', name: 'X / Twitter', category: 'social', Icon: makeDuotoneIcon('social-x') },
  { id: 'social-pinterest', name: 'Pinterest', category: 'social', Icon: makeDuotoneIcon('social-pinterest') },
  { id: 'social-threads', name: 'Threads', category: 'social', Icon: makeDuotoneIcon('social-threads') },
  { id: 'social-spotify', name: 'Spotify', category: 'social', Icon: makeDuotoneIcon('social-spotify') },

  // Coquette & Vintage Icons
  { id: 'coquette-bow', name: 'Laço Cetim', category: 'coquette', Icon: makeDuotoneIcon('coquette-bow') },
  { id: 'cherry', name: 'Cerejas', category: 'coquette', Icon: makeDuotoneIcon('cherry') },
  { id: 'butterfly', name: 'Borboleta', category: 'coquette', Icon: makeDuotoneIcon('butterfly') },
  { id: 'shell', name: 'Concha', category: 'coquette', Icon: makeDuotoneIcon('shell') },
  { id: 'wax-letter', name: 'Carta Selada', category: 'coquette', Icon: makeDuotoneIcon('wax-letter') },
  { id: 'tulip', name: 'Tulipa', category: 'coquette', Icon: makeDuotoneIcon('tulip') },

  // Classic Duotone Icons
  { id: 'folder', name: 'Folder', category: 'classic', Icon: makeDuotoneIcon('folder') },
  { id: 'star', name: 'Star', category: 'classic', Icon: makeDuotoneIcon('star') },
  { id: 'heart', name: 'Heart', category: 'classic', Icon: makeDuotoneIcon('heart') },
  { id: 'bookmark', name: 'Bookmark', category: 'classic', Icon: makeDuotoneIcon('bookmark') },
  { id: 'music', name: 'Music', category: 'classic', Icon: makeDuotoneIcon('music') },
  { id: 'camera', name: 'Camera', category: 'classic', Icon: makeDuotoneIcon('camera') },
  { id: 'flag', name: 'Flag', category: 'classic', Icon: makeDuotoneIcon('flag') },
  { id: 'moon', name: 'Moon', category: 'classic', Icon: makeDuotoneIcon('moon') },
  { id: 'sun', name: 'Sun', category: 'classic', Icon: makeDuotoneIcon('sun') },
  { id: 'cloud', name: 'Cloud', category: 'classic', Icon: makeDuotoneIcon('cloud') },
  { id: 'map-pin', name: 'Pin', category: 'classic', Icon: makeDuotoneIcon('map-pin') },
  { id: 'calendar', name: 'Calendar', category: 'classic', Icon: makeDuotoneIcon('calendar') },
  { id: 'globe', name: 'Web', category: 'classic', Icon: makeDuotoneIcon('globe') },
  { id: 'gift', name: 'Gift', category: 'classic', Icon: makeDuotoneIcon('gift') },
  { id: 'leaf', name: 'Leaf', category: 'classic', Icon: makeDuotoneIcon('leaf') },
  { id: 'briefcase', name: 'Work', category: 'classic', Icon: makeDuotoneIcon('briefcase') },
  { id: 'shopping-cart', name: 'Cart', category: 'classic', Icon: makeDuotoneIcon('shopping-cart') },
  { id: 'plane', name: 'Travel', category: 'classic', Icon: makeDuotoneIcon('plane') },
  { id: 'car', name: 'Car', category: 'classic', Icon: makeDuotoneIcon('car') },
  { id: 'coffee', name: 'Coffee', category: 'classic', Icon: makeDuotoneIcon('coffee') },
  { id: 'film', name: 'Film', category: 'classic', Icon: makeDuotoneIcon('film') },
  { id: 'headphones', name: 'Audio', category: 'classic', Icon: makeDuotoneIcon('headphones') },
  { id: 'palette', name: 'Design', category: 'classic', Icon: makeDuotoneIcon('palette') },
  { id: 'more', name: 'Other', category: 'classic', Icon: makeDuotoneIcon('more') },
  { id: 'zap', name: 'Fast', category: 'classic', Icon: makeDuotoneIcon('zap') },
  { id: 'book-open', name: 'Read', category: 'classic', Icon: makeDuotoneIcon('book-open') },
  { id: 'code', name: 'Code', category: 'classic', Icon: makeDuotoneIcon('code') },
];

export const AVAILABLE_COLORS = [
  // Feminine Pinks & Pastels (Row 1)
  '#FFB3C6', // Ballet Pink
  '#FF7AA2', // Bubblegum Pink
  '#F24987', // Candy Berry
  '#E88DAE', // Dusty Rose
  '#FFD1DC', // Blossom Milk
  '#D8B4FE', // Soft Lilac
  '#FFC4A3', // Peach Gloss
  '#A8E6CF', // Matcha Mint
  // Vibrant Classics (Row 2)
  '#F26398', // Yellow
  '#FF5E8A', // Hot Pink
  '#A682FF', // Purple
  '#4D96FF', // Blue
  '#00D2A0', // Teal
  '#6BCB77', // Green
  '#B4E197', // Lime
  '#FF8038', // Orange
  // Neutrals & Deep Shades (Row 3)
  '#F7E1AE', // Warm Cream
  '#C5C8D4', // Grey
  '#78909C', // Slate
  '#E57399', // Rose
  '#BCAAA4', // Tan
  '#2D3748', // Charcoal
  '#FF6B6B', // Coral
  '#6C5CE7', // Indigo
];

export const DARK_SWATCH_COLORS = ['#2D3748', '#374151', '#6C5CE7', '#F24987'];

export function isDarkSwatch(color?: string | null): boolean {
  if (!color) return false;
  return DARK_SWATCH_COLORS.includes(color.toUpperCase());
}

interface IconRendererProps {
  icon: string;
  className?: string;
  size?: number;
}

export const IconRenderer: React.FC<IconRendererProps> = ({ icon, className = '', size = 20 }) => {
  return <>{renderDuotoneCollectionIcon(icon, size, className)}</>;
};

