import React from 'react';
import {
  Folder,
  Star,
  Heart,
  Bookmark,
  Music,
  Camera,
  Flag,
  Moon,
  Sun,
  Cloud,
  MapPin,
  Calendar,
  Globe,
  Gift,
  Leaf,
  Briefcase,
  ShoppingCart,
  Plane,
  Car,
  Coffee,
  Film,
  Headphones,
  Palette,
  MoreHorizontal,
  Zap,
  BookOpen,
  Hash,
  Link,
  Code,
  Tag,
} from 'lucide-react';

export const AVAILABLE_ICONS = [
  { id: 'folder', name: 'Folder', Icon: Folder },
  { id: 'star', name: 'Star', Icon: Star },
  { id: 'heart', name: 'Heart', Icon: Heart },
  { id: 'bookmark', name: 'Bookmark', Icon: Bookmark },
  { id: 'music', name: 'Music', Icon: Music },
  { id: 'camera', name: 'Camera', Icon: Camera },
  { id: 'flag', name: 'Flag', Icon: Flag },
  { id: 'moon', name: 'Moon', Icon: Moon },
  { id: 'sun', name: 'Sun', Icon: Sun },
  { id: 'cloud', name: 'Cloud', Icon: Cloud },
  { id: 'map-pin', name: 'Pin', Icon: MapPin },
  { id: 'calendar', name: 'Calendar', Icon: Calendar },
  { id: 'globe', name: 'Web', Icon: Globe },
  { id: 'gift', name: 'Gift', Icon: Gift },
  { id: 'leaf', name: 'Leaf', Icon: Leaf },
  { id: 'briefcase', name: 'Work', Icon: Briefcase },
  { id: 'shopping-cart', name: 'Cart', Icon: ShoppingCart },
  { id: 'plane', name: 'Travel', Icon: Plane },
  { id: 'car', name: 'Car', Icon: Car },
  { id: 'coffee', name: 'Coffee', Icon: Coffee },
  { id: 'film', name: 'Film', Icon: Film },
  { id: 'headphones', name: 'Audio', Icon: Headphones },
  { id: 'palette', name: 'Design', Icon: Palette },
  { id: 'more', name: 'Other', Icon: MoreHorizontal },
  { id: 'zap', name: 'Fast', Icon: Zap },
  { id: 'book-open', name: 'Read', Icon: BookOpen },
  { id: 'code', name: 'Code', Icon: Code },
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
  const found = AVAILABLE_ICONS.find((i) => i.id === icon);
  const Component = found ? found.Icon : Folder;
  return <Component size={size} className={className} strokeWidth={2.2} />;
};
