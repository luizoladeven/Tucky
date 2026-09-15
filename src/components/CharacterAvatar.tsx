import React from 'react';

export type CharacterType = 'entrepreneur' | 'creator' | 'developer' | 'designer';

interface CharacterAvatarProps {
  type: CharacterType;
  size?: number;
  className?: string;
}

export const CharacterAvatar: React.FC<CharacterAvatarProps> = ({
  type,
  size = 42,
  className = '',
}) => {
  return (
    <div
      style={{ width: size, height: size }}
      className={`relative shrink-0 rounded-full border-2 border-black overflow-hidden shadow-[2px_2px_0px_#000000] ${className}`}
    >
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full"
      >
        {type === 'entrepreneur' && (
          <g id="char-entrepreneur">
            {/* Background: Yellow */}
            <rect width="64" height="64" fill="#FDE047" />

            {/* Navy Blazer / Collared Shirt */}
            <path d="M12 64 C12 50 20 45 32 45 C44 45 52 50 52 64 Z" fill="#1E293B" />
            <path d="M26 45 L32 55 L38 45 Z" fill="#FFFFFF" stroke="#000000" strokeWidth="1.5" />
            <path d="M30 52 L32 64 L34 52 Z" fill="#EF4444" />

            {/* Neck */}
            <rect x="27" y="38" width="10" height="9" fill="#FBD5B5" stroke="#000000" strokeWidth="1.5" />

            {/* Face */}
            <ellipse cx="32" cy="30" rx="14" ry="15" fill="#FBD5B5" stroke="#000000" strokeWidth="1.8" />

            {/* Ears */}
            <ellipse cx="18" cy="30" rx="2.5" ry="3.5" fill="#FBD5B5" stroke="#000000" strokeWidth="1.5" />
            <ellipse cx="46" cy="30" rx="2.5" ry="3.5" fill="#FBD5B5" stroke="#000000" strokeWidth="1.5" />

            {/* Hair */}
            <path
              d="M18 26 C18 16 23 12 33 12 C43 12 46 16 46 26 C43 23 40 20 32 20 C24 20 20 24 18 26 Z"
              fill="#292524"
              stroke="#000000"
              strokeWidth="1.8"
            />

            {/* Glasses */}
            <rect x="21" y="26" width="9" height="7" rx="2" fill="#FFFFFF" fillOpacity="0.4" stroke="#000000" strokeWidth="1.6" />
            <rect x="34" y="26" width="9" height="7" rx="2" fill="#FFFFFF" fillOpacity="0.4" stroke="#000000" strokeWidth="1.6" />
            <line x1="30" y1="29" x2="34" y2="29" stroke="#000000" strokeWidth="1.6" />

            {/* Eyes behind glasses */}
            <circle cx="25.5" cy="29.5" r="1.6" fill="#000000" />
            <circle cx="38.5" cy="29.5" r="1.6" fill="#000000" />

            {/* Confident Smile */}
            <path d="M28 37 Q32 41 36 37" stroke="#000000" strokeWidth="1.8" strokeLinecap="round" fill="none" />
          </g>
        )}

        {type === 'creator' && (
          <g id="char-creator">
            {/* Background: Mint Green */}
            <rect width="64" height="64" fill="#A7F3D0" />

            {/* Top Hair Bun */}
            <circle cx="32" cy="11" r="8" fill="#581C87" stroke="#000000" strokeWidth="1.8" />
            <circle cx="37" cy="8" r="3.5" fill="#EC4899" stroke="#000000" strokeWidth="1.2" />

            {/* Coral Hoodie */}
            <path d="M12 64 C12 50 19 46 32 46 C45 46 52 50 52 64 Z" fill="#FB7185" stroke="#000000" strokeWidth="1.5" />
            <path d="M28 46 Q32 52 36 46" stroke="#000000" strokeWidth="1.5" fill="none" />

            {/* Neck */}
            <rect x="27" y="38" width="10" height="9" fill="#FFDFC4" />

            {/* Face */}
            <ellipse cx="32" cy="30" rx="13" ry="14" fill="#FFDFC4" stroke="#000000" strokeWidth="1.8" />

            {/* Hair Flow */}
            <path
              d="M17 28 C17 18 22 15 32 15 C42 15 47 18 47 28 C45 22 41 20 32 20 C23 20 19 22 17 28 Z"
              fill="#581C87"
              stroke="#000000"
              strokeWidth="1.8"
            />

            {/* Yellow Hairband */}
            <path d="M19 21 C22 17 42 17 45 21" stroke="#FBBF24" strokeWidth="2.8" strokeLinecap="round" fill="none" />

            {/* Hoop Earrings */}
            <circle cx="18" cy="33" r="2.5" stroke="#F59E0B" strokeWidth="1.5" fill="none" />
            <circle cx="46" cy="33" r="2.5" stroke="#F59E0B" strokeWidth="1.5" fill="none" />

            {/* Happy Eyes */}
            <circle cx="26" cy="28" r="2" fill="#000000" />
            <circle cx="25.2" cy="27.2" r="0.7" fill="#FFFFFF" />
            <path d="M35 28 Q38 25 40 28" stroke="#000000" strokeWidth="1.8" strokeLinecap="round" fill="none" />

            {/* Rosy Cheeks */}
            <ellipse cx="23" cy="33" rx="2.5" ry="1.5" fill="#FDA4AF" />
            <ellipse cx="41" cy="33" rx="2.5" ry="1.5" fill="#FDA4AF" />

            {/* Joyful Smile */}
            <path d="M28 35 Q32 40 36 35 Z" fill="#000000" />
          </g>
        )}

        {type === 'developer' && (
          <g id="char-developer">
            {/* Background: Blue */}
            <rect width="64" height="64" fill="#93C5FD" />

            {/* Dark Tee */}
            <path d="M12 64 C12 50 19 46 32 46 C45 46 52 50 52 64 Z" fill="#0F172A" stroke="#000000" strokeWidth="1.5" />
            {/* Terminal prompt symbol on tee */}
            <path d="M30 54 L33 57 L30 60" stroke="#4ADE80" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />

            {/* Neck */}
            <rect x="27" y="38" width="10" height="9" fill="#E2A77A" />

            {/* Face */}
            <ellipse cx="32" cy="30" rx="13" ry="14" fill="#E2A77A" stroke="#000000" strokeWidth="1.8" />

            {/* Beanie / Cap */}
            <path
              d="M17 25 C17 13 22 9 32 9 C42 9 47 13 47 25 Z"
              fill="#334155"
              stroke="#000000"
              strokeWidth="1.8"
            />
            {/* Beanie Ribbed Band */}
            <rect x="16" y="21" width="32" height="5" rx="2" fill="#475569" stroke="#000000" strokeWidth="1.6" />

            {/* Beard / Mustache */}
            <path
              d="M23 34 C23 44 41 44 41 34 C39 37 36 38 32 38 C28 38 25 37 23 34 Z"
              fill="#1C1917"
              stroke="#000000"
              strokeWidth="1.5"
            />
            <path d="M27 34 Q32 37 37 34" stroke="#1C1917" strokeWidth="2.5" strokeLinecap="round" />

            {/* Glasses */}
            <rect x="21" y="25" width="9" height="7" rx="1.5" fill="#E0F2FE" fillOpacity="0.4" stroke="#000000" strokeWidth="1.6" />
            <rect x="34" y="25" width="9" height="7" rx="1.5" fill="#E0F2FE" fillOpacity="0.4" stroke="#000000" strokeWidth="1.6" />
            <line x1="30" y1="28" x2="34" y2="28" stroke="#000000" strokeWidth="1.6" />

            {/* Eyes behind glasses */}
            <circle cx="25.5" cy="28.5" r="1.5" fill="#000000" />
            <circle cx="38.5" cy="28.5" r="1.5" fill="#000000" />
          </g>
        )}

        {type === 'designer' && (
          <g id="char-designer">
            {/* Background: Pink / Lilac */}
            <rect width="64" height="64" fill="#F472B6" />

            {/* French Beret (Tilted) */}
            <ellipse cx="32" cy="16" rx="18" ry="7" fill="#18181B" stroke="#000000" strokeWidth="1.8" transform="rotate(-6 32 16)" />
            <circle cx="32" cy="9" r="1.5" fill="#18181B" />

            {/* Emerald Turtleneck */}
            <path d="M12 64 C12 50 19 46 32 46 C45 46 52 50 52 64 Z" fill="#047857" stroke="#000000" strokeWidth="1.5" />
            <rect x="25" y="42" width="14" height="7" rx="2" fill="#065F46" stroke="#000000" strokeWidth="1.5" />

            {/* Face */}
            <ellipse cx="32" cy="30" rx="13" ry="14" fill="#FED7AA" stroke="#000000" strokeWidth="1.8" />

            {/* Stylish Hair */}
            <path
              d="M18 24 C18 18 22 17 32 17 C42 17 46 18 46 24 C44 22 41 21 32 21 C23 21 20 22 18 24 Z"
              fill="#B45309"
              stroke="#000000"
              strokeWidth="1.8"
            />
            {/* Wavy hair strands framing face */}
            <path d="M18 24 C16 30 18 36 20 37" stroke="#B45309" strokeWidth="3" strokeLinecap="round" />
            <path d="M46 24 C48 30 46 36 44 37" stroke="#B45309" strokeWidth="3" strokeLinecap="round" />

            {/* Yellow Pencil Behind Ear */}
            <line x1="42" y1="20" x2="49" y2="12" stroke="#FBBF24" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M48 13 L50 11 L48 11 Z" fill="#EF4444" />

            {/* Round Chic Glasses */}
            <circle cx="26" cy="29" r="4.5" fill="#FFFFFF" fillOpacity="0.4" stroke="#000000" strokeWidth="1.6" />
            <circle cx="38" cy="29" r="4.5" fill="#FFFFFF" fillOpacity="0.4" stroke="#000000" strokeWidth="1.6" />
            <line x1="30.5" y1="29" x2="33.5" y2="29" stroke="#000000" strokeWidth="1.6" />

            {/* Eyes */}
            <circle cx="26" cy="29" r="1.5" fill="#000000" />
            <circle cx="38" cy="29" r="1.5" fill="#000000" />

            {/* Subtle Rosy Cheeks */}
            <circle cx="21" cy="34" r="2" fill="#FB7185" fillOpacity="0.8" />
            <circle cx="43" cy="34" r="2" fill="#FB7185" fillOpacity="0.8" />

            {/* Sweet Smile */}
            <path d="M29 36 Q32 39 35 36" stroke="#000000" strokeWidth="1.8" strokeLinecap="round" fill="none" />
          </g>
        )}
      </svg>
    </div>
  );
};
