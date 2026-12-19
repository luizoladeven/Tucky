import React from 'react';
import { ExternalLink } from 'lucide-react';

interface SpotifyIconProps {
  size?: number;
  variant?: 'brand' | 'white' | 'dark';
  className?: string;
}

/**
 * Unmodified official Spotify circular mark respecting minimum contrast & proportions.
 */
export const SpotifyIconMark: React.FC<SpotifyIconProps> = ({
  size = 22,
  variant = 'brand',
  className = '',
}) => {
  const fill =
    variant === 'white'
      ? '#FFFFFF'
      : variant === 'dark'
      ? '#191414'
      : '#1ED760';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-label="Spotify"
      className={className}
    >
      <path
        fill={fill}
        d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.503 17.308a.748.748 0 0 1-1.029.248c-2.818-1.722-6.365-2.111-10.542-1.157a.75.75 0 0 1-.334-1.462c4.571-1.045 8.492-.595 11.657 1.34a.75.75 0 0 1 .248 1.031zm1.469-3.268a.936.936 0 0 1-1.287.309c-3.225-1.982-8.142-2.557-11.958-1.399a.938.938 0 0 1-.544-1.794c4.359-1.323 9.776-.682 13.48 1.596a.936.936 0 0 1 .309 1.288zm.126-3.404c-3.868-2.297-10.25-2.508-13.942-1.387a1.123 1.123 0 1 1-.651-2.15c4.24-1.287 11.288-1.039 15.736 1.602a1.123 1.123 0 0 1-1.143 1.935z"
      />
    </svg>
  );
};

interface SpotifyBadgeLinkProps {
  href?: string | null;
  label?: string;
  compact?: boolean;
  darkSurface?: boolean;
}

export const SpotifyBadgeLink: React.FC<SpotifyBadgeLinkProps> = ({
  href,
  label = 'Spotify',
  compact = false,
  darkSurface = false,
}) => {
  const targetUrl =
    href && /^https:\/\/open\.spotify\.com/i.test(href)
      ? href
      : 'https://open.spotify.com';

  return (
    <a
      href={targetUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-1.5 rounded-full border font-black transition-opacity hover:opacity-90 ${
        compact ? 'px-2 py-0.5 text-[9.5px]' : 'px-2.5 py-1 text-[10.5px]'
      } ${
        darkSurface
          ? 'border-white/20 bg-[#191414] text-white'
          : 'border-[#191414]/15 bg-[#191414] text-white'
      }`}
    >
      <SpotifyIconMark size={compact ? 14 : 16} variant="brand" className="shrink-0" />
      <span>{label}</span>
      <ExternalLink size={compact ? 9 : 10} className="opacity-70" />
    </a>
  );
};
