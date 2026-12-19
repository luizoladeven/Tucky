import React from 'react';
import { Users } from 'lucide-react';
import { ProfileMoodState } from '../types';

export interface DailyMoodMeta {
  id: string;
  labelPt: string;
  labelEn: string;
  bg: string;
  accent: string;
  cloudTint: string;
  dot: string;
}

export const PROFILE_MOOD_OPTIONS: DailyMoodMeta[] = [
  { id: 'Radiante', labelPt: 'Radiante', labelEn: 'Radiant', bg: '#FFE2EE', accent: '#E04382', cloudTint: '#FF85B5', dot: '#E04382' },
  { id: 'Calma', labelPt: 'Calma', labelEn: 'Calm', bg: '#EEF1FF', accent: '#6B7AC9', cloudTint: '#9AA8EB', dot: '#6B7AC9' },
  { id: 'Inspirada', labelPt: 'Inspirada', labelEn: 'Inspired', bg: '#FFF0F6', accent: '#C23872', cloudTint: '#F26398', dot: '#C23872' },
  { id: 'Criativa', labelPt: 'Criativa', labelEn: 'Creative', bg: '#E3F7EC', accent: '#2E7D57', cloudTint: '#65C194', dot: '#2E7D57' },
  { id: 'No café', labelPt: 'No café', labelEn: 'Coffee break', bg: '#F7EADE', accent: '#8B5A3C', cloudTint: '#C8926E', dot: '#8B5A3C' },
  { id: 'Focada', labelPt: 'Focada', labelEn: 'Focused', bg: '#FFF3D4', accent: '#B87A14', cloudTint: '#E5B04D', dot: '#B87A14' },
];

export function getMoodMeta(moodId?: string | null): DailyMoodMeta {
  return PROFILE_MOOD_OPTIONS.find((m) => m.id === moodId) || PROFILE_MOOD_OPTIONS[2];
}

export const MoodMiniIllustration: React.FC<{ moodId?: string | null; size?: number; className?: string }> = ({
  moodId,
  size = 20,
  className = '',
}) => {
  switch (moodId) {
    case 'No café':
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
          <path d="M9.5 7.5c0-1.6 1.2-1.8 1.2-3.2M14 7c0-1.6 1.2-1.8 1.2-3.2M18.5 7.5c0-1.4 1-1.6 1-2.8" stroke="#8B5A3C" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M6.5 11.5h12.5v5.5a5.5 5.5 0 0 1-5.5 5.5H12A5.5 5.5 0 0 1 6.5 17v-5.5Z" fill="#FFF8F2" stroke="#4A1D2F" strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M7.5 13.5h10.5v2a3 3 0 0 1-3 3h-4.5a3 3 0 0 1-3-3v-2Z" fill="#C8926E" fillOpacity="0.45" />
          <path d="M19 13h1.8a2.4 2.4 0 0 1 0 4.8H19" stroke="#4A1D2F" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M5.5 23.5h15.5" stroke="#4A1D2F" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      );
    case 'Criativa':
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
          <path d="M14 4.5C8.5 4.5 4.5 8.5 4.5 13.6c0 4.9 3.9 8.7 8.8 8.7 1.3 0 2.2-.8 2.2-1.9 0-.6-.2-1-.5-1.4-.3-.4-.4-.8-.4-1.3 0-1.1.9-1.9 2-1.9h1.9c2.7 0 5-2 5-4.7 0-3.8-4.2-6.6-9.5-6.6Z" fill="#FFF8FB" stroke="#4A1D2F" strokeWidth="1.85" strokeLinejoin="round" />
          <circle cx="9.6" cy="11.2" r="1.7" fill="#F26398" />
          <circle cx="13.8" cy="8.8" r="1.6" fill="#F7C25D" />
          <circle cx="18.2" cy="10.8" r="1.6" fill="#5CC497" />
          <circle cx="9.5" cy="16" r="1.5" fill="#8C9CF2" />
        </svg>
      );
    case 'Radiante':
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
          <circle cx="14" cy="14" r="5.5" fill="#FFE0EB" stroke="#4A1D2F" strokeWidth="1.9" />
          <path d="M14 4v2.6M14 21.4V24M4 14h2.6M21.4 14H24M6.9 6.9l1.8 1.8M19.3 19.3l1.8 1.8M21.1 6.9l-1.8 1.8M8.7 19.3l-1.8 1.8" stroke="#E04382" strokeWidth="2" strokeLinecap="round" />
          <circle cx="12.2" cy="13.5" r="0.85" fill="#4A1D2F" />
          <circle cx="15.8" cy="13.5" r="0.85" fill="#4A1D2F" />
          <path d="M12.4 16c.8.8 2.4.8 3.2 0" stroke="#E04382" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'Calma':
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
          <path d="M18.8 15.8a6.2 6.2 0 1 1-7-9.6 5.2 5.2 0 0 0 7 9.6Z" fill="#DCE2FF" stroke="#4A1D2F" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M7.5 18.8a3.2 3.2 0 0 1 3-3.1 3.7 3.7 0 0 1 6.8-.9 2.6 2.6 0 0 1 2.1 2.6 2.6 2.6 0 0 1-2.6 2.6H9.9a2.4 2.4 0 0 1-2.4-1.2Z" fill="#FFFFFF" stroke="#4A1D2F" strokeWidth="1.7" strokeLinejoin="round" />
          <circle cx="20.5" cy="7.5" r="1.1" fill="#8C9CF2" />
        </svg>
      );
    case 'Focada':
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
          <path d="M14 4.5 22.5 11.5 14 23.5 5.5 11.5 14 4.5Z" fill="#FFF3D4" stroke="#4A1D2F" strokeWidth="1.85" strokeLinejoin="round" />
          <path d="M5.5 11.5h17M14 4.5l-3.2 7L14 23.5l3.2-12L14 4.5Z" stroke="#C98B20" strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="22.5" cy="6.5" r="1.1" fill="#E5B04D" />
        </svg>
      );
    case 'Inspirada':
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
          <path d="M14 4.2 16.3 11 23 13.3 16.3 15.6 14 22.4 11.7 15.6 5 13.3 11.7 11 14 4.2Z" fill="#FFD6E8" stroke="#4A1D2F" strokeWidth="1.85" strokeLinejoin="round" />
          <path d="M21.5 5.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8Z" fill="#F26398" />
          <circle cx="7" cy="20.5" r="1.2" fill="#E04382" />
        </svg>
      );
  }
};

export const ProfileCloudThoughtBubble: React.FC<{
  mood: ProfileMoodState | null | undefined;
  isBR: boolean;
  onClick?: () => void;
}> = ({ mood, isBR, onClick }) => {
  if (!mood || (!mood.thought?.trim() && !mood.mood)) return null;
  const meta = getMoodMeta(mood.mood);
  const text = mood.thought?.trim() || (isBR ? meta.labelPt : meta.labelEn);

  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`tucky-cloud-bubble relative inline-flex max-w-[200px] sm:max-w-[240px] items-center gap-1.5 rounded-[22px] border-2 bg-white px-3 py-1.5 text-left transition-transform ${
        onClick ? 'cursor-pointer hover:scale-[1.03] active:scale-[0.98]' : ''
      }`}
      style={{
        borderColor: meta.cloudTint,
        boxShadow: `0 4px 12px ${meta.cloudTint}38, 0 2px 0 ${meta.cloudTint}`,
      }}
      title={isBR ? 'Momento de hoje' : 'Today mood'}
    >
      {/* Cute fluffy cloud bumps on top-left/top-right */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-2 left-4 h-3.5 w-5 rounded-full bg-white border-t-2 border-l-2"
        style={{ borderColor: meta.cloudTint }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-2.5 left-8 h-4 w-6 rounded-full bg-white border-t-2 border-r-2"
        style={{ borderColor: meta.cloudTint }}
      />
      {/* Thought trail dots leading toward avatar */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-2 bottom-2 h-2.5 w-2.5 rounded-full bg-white border-1.5"
        style={{ borderColor: meta.cloudTint }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-4 bottom-0.5 h-1.5 w-1.5 rounded-full bg-white border"
        style={{ borderColor: meta.cloudTint }}
      />

      <span
        className="relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
        style={{ backgroundColor: meta.bg }}
      >
        <MoodMiniIllustration moodId={mood.mood} size={17} />
      </span>
      <span className="relative z-10 min-w-0 line-clamp-2 text-[11px] font-black leading-tight text-[#4A1D2F]">
        {text}
      </span>
    </Tag>
  );
};

export const RareFriendsCounter: React.FC<{
  count: number;
  isBR: boolean;
  onClick?: () => void;
}> = ({ count, isBR, onClick }) => {
  const label = count === 1 ? (isBR ? 'amigo' : 'friend') : (isBR ? 'amigos' : 'friends');
  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`tucky-rare-friends-pill relative inline-flex items-center gap-2 overflow-hidden rounded-2xl border-2 border-[#4A1D2F] px-3 py-1.5 text-[#4A1D2F] ${
        onClick ? 'cursor-pointer active:scale-95 transition-transform' : ''
      }`}
    >
      <span className="relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#4A1D2F]/50 bg-white/85 shadow-inner">
        <Users size={12} strokeWidth={2.6} className="text-[#4A1D2F]" />
      </span>
      <span className="relative z-10 flex items-baseline gap-1">
        <span className="text-sm font-black tabular-nums leading-none">{count}</span>
        <span className="text-[10.5px] font-black uppercase tracking-wide opacity-90">{label}</span>
      </span>
      {/* Micro star accents inside prism counter */}
      <svg
        aria-hidden="true"
        width="10"
        height="10"
        viewBox="0 0 12 12"
        className="relative z-10 shrink-0 text-white drop-shadow-[0_0_2px_rgba(242,99,152,0.85)]"
      >
        <path d="M6 0l1.4 4.6L12 6 7.4 7.4 6 12 4.6 7.4 0 6l4.6-1.4L6 0Z" fill="currentColor" />
      </svg>
    </Tag>
  );
};
