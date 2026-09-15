import React from 'react';
import { motion } from 'motion/react';

export const TuckyPremiumIllustration: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div className={`relative flex items-center justify-center select-none ${className}`}>
      {/* Interactive floating container */}
      <motion.div
        animate={{ y: [-3, 3, -3] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        className="relative w-full max-w-[280px] h-[190px] flex items-center justify-center"
      >
        <svg
          viewBox="0 0 320 220"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full overflow-visible drop-shadow-[0_4px_12px_rgba(0,0,0,0.06)]"
        >
          <defs>
            {/* Crown Gold Gradient */}
            <linearGradient id="tuckyCrownGold" x1="160" y1="20" x2="160" y2="70" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF176" />
              <stop offset="45%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>

            {/* Folder 1: Pink Gradient */}
            <linearGradient id="folderPink" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FF7597" />
              <stop offset="100%" stopColor="#FF4D79" />
            </linearGradient>

            {/* Folder 2: Green Gradient */}
            <linearGradient id="folderGreen" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4ADE80" />
              <stop offset="100%" stopColor="#16A34A" />
            </linearGradient>

            {/* Folder 3: Blue Gradient */}
            <linearGradient id="folderBlue" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#60A5FA" />
              <stop offset="100%" stopColor="#2563EB" />
            </linearGradient>

            {/* Folder 4: Purple Gradient */}
            <linearGradient id="folderPurple" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#C084FC" />
              <stop offset="100%" stopColor="#9333EA" />
            </linearGradient>

            {/* Bookmark Body Gradient */}
            <linearGradient id="tuckyBody" x1="160" y1="65" x2="160" y2="195" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FEEF72" />
              <stop offset="100%" stopColor="#FACC15" />
            </linearGradient>
          </defs>

          {/* Soft Ground Shadow */}
          <ellipse cx="160" cy="208" rx="85" ry="8" fill="#000000" fillOpacity="0.1" />

          {/* BACKGROUND SPARKLES & STARS */}
          <g>
            {/* Top Left Star */}
            <path
              d="M48 45 L52 32 L56 45 L69 49 L56 53 L52 66 L48 53 L35 49 Z"
              fill="#F59E0B"
              stroke="#000000"
              strokeWidth="1.8"
            />
            {/* Top Right Star */}
            <path
              d="M268 40 L272 28 L276 40 L288 44 L276 48 L272 60 L268 48 L256 44 Z"
              fill="#F59E0B"
              stroke="#000000"
              strokeWidth="1.8"
            />
            {/* Small Pink Sparkle */}
            <path
              d="M32 105 L35 96 L38 105 L47 108 L38 111 L35 120 L32 111 L23 108 Z"
              fill="#FF6B8B"
              stroke="#000000"
              strokeWidth="1.5"
            />
            {/* Small Blue Sparkle */}
            <path
              d="M285 118 L287 110 L289 118 L297 120 L289 122 L287 130 L285 122 L277 120 Z"
              fill="#38BDF8"
              stroke="#000000"
              strokeWidth="1.5"
            />
            {/* Cross markers */}
            <text x="75" y="85" fontSize="13" fontWeight="900" fill="#000000">+</text>
            <text x="240" y="90" fontSize="13" fontWeight="900" fill="#000000">+</text>
          </g>

          {/* FOLDERS FAN BEHIND TUCKY */}
          <g id="folders-fan">
            {/* Folder 1: Recipes (Pink, tilted left -18deg) */}
            <g transform="translate(100, 160) rotate(-16) translate(-100, -160)">
              {/* Folder Shadow */}
              <rect x="52" y="108" width="80" height="66" rx="8" fill="#000000" />
              {/* Folder Main */}
              <rect
                x="48"
                y="104"
                width="80"
                height="66"
                rx="8"
                fill="url(#folderPink)"
                stroke="#000000"
                strokeWidth="2.8"
              />
              {/* Folder Tab */}
              <path
                d="M56 104 L60 97 C61 95 63 94 66 94 L88 94 C91 94 93 95 94 97 L98 104 Z"
                fill="#FF7597"
                stroke="#000000"
                strokeWidth="2.5"
              />
              <text x="60" y="132" fontSize="9" fontWeight="900" fill="#000000" fontFamily="sans-serif">
                RECIPES
              </text>
              <circle cx="112" cy="130" r="5" fill="#FFFFFF" stroke="#000000" strokeWidth="1.8" />
            </g>

            {/* Folder 4: Design (Purple, tilted right +16deg) */}
            <g transform="translate(220, 160) rotate(16) translate(-220, -160)">
              {/* Folder Shadow */}
              <rect x="194" y="108" width="80" height="66" rx="8" fill="#000000" />
              {/* Folder Main */}
              <rect
                x="190"
                y="104"
                width="80"
                height="66"
                rx="8"
                fill="url(#folderPurple)"
                stroke="#000000"
                strokeWidth="2.8"
              />
              {/* Folder Tab */}
              <path
                d="M228 104 L232 97 C233 95 235 94 238 94 L258 94 C261 94 263 95 264 97 L268 104 Z"
                fill="#C084FC"
                stroke="#000000"
                strokeWidth="2.5"
              />
              <text x="200" y="132" fontSize="9" fontWeight="900" fill="#000000" fontFamily="sans-serif">
                DESIGN
              </text>
              <circle cx="254" cy="130" r="5" fill="#FFFFFF" stroke="#000000" strokeWidth="1.8" />
            </g>

            {/* Folder 2: Travel (Green, tilted left -6deg) */}
            <g transform="translate(125, 160) rotate(-6) translate(-125, -160)">
              <rect x="80" y="102" width="80" height="68" rx="8" fill="#000000" />
              <rect
                x="76"
                y="98"
                width="80"
                height="68"
                rx="8"
                fill="url(#folderGreen)"
                stroke="#000000"
                strokeWidth="2.8"
              />
              <path
                d="M86 98 L90 91 C91 89 93 88 96 88 L116 88 C119 88 121 89 122 91 L126 98 Z"
                fill="#4ADE80"
                stroke="#000000"
                strokeWidth="2.5"
              />
              <text x="88" y="126" fontSize="9" fontWeight="900" fill="#000000" fontFamily="sans-serif">
                TRAVEL
              </text>
              <circle cx="140" cy="124" r="5" fill="#FFFFFF" stroke="#000000" strokeWidth="1.8" />
            </g>

            {/* Folder 3: Tech (Blue, tilted right +6deg) */}
            <g transform="translate(195, 160) rotate(6) translate(-195, -160)">
              <rect x="164" y="102" width="80" height="68" rx="8" fill="#000000" />
              <rect
                x="160"
                y="98"
                width="80"
                height="68"
                rx="8"
                fill="url(#folderBlue)"
                stroke="#000000"
                strokeWidth="2.8"
              />
              <path
                d="M198 98 L202 91 C203 89 205 88 208 88 L228 88 C231 88 233 89 234 91 L238 98 Z"
                fill="#60A5FA"
                stroke="#000000"
                strokeWidth="2.5"
              />
              <text x="172" y="126" fontSize="9" fontWeight="900" fill="#000000" fontFamily="sans-serif">
                TECH
              </text>
              <circle cx="224" cy="124" r="5" fill="#FFFFFF" stroke="#000000" strokeWidth="1.8" />
            </g>
          </g>

          {/* MAIN TUCKY CHARACTER (Bookmark) */}
          <g id="tucky-mascot">
            {/* Tucky Shadow */}
            <path
              d="M125 72 L199 72 C205 72 209 76 209 82 L209 198 L162 176 L115 198 L115 82 C115 76 119 72 125 72 Z"
              fill="#000000"
              transform="translate(3, 4)"
            />

            {/* Tucky Body */}
            <path
              d="M125 72 L195 72 C201 72 205 76 205 82 L205 198 L160 176 L115 198 L115 82 C115 76 119 72 125 72 Z"
              fill="url(#tuckyBody)"
              stroke="#000000"
              strokeWidth="3.2"
              strokeLinejoin="round"
            />

            {/* Bookmark Top Hole / Ring */}
            <ellipse cx="160" cy="85" rx="8" ry="8" fill="#FFFFFF" stroke="#000000" strokeWidth="2.8" />

            {/* Cheerful Eyes */}
            {/* Left Eye */}
            <ellipse cx="145" cy="116" rx="4.5" ry="6.5" fill="#000000" />
            <circle cx="143" cy="114" r="1.8" fill="#FFFFFF" />
            {/* Right Eye */}
            <ellipse cx="175" cy="116" rx="4.5" ry="6.5" fill="#000000" />
            <circle cx="173" cy="114" r="1.8" fill="#FFFFFF" />

            {/* Cute Rosy Cheeks */}
            <ellipse cx="134" cy="125" rx="4.5" ry="3" fill="#F472B6" fillOpacity="0.75" />
            <ellipse cx="186" cy="125" rx="4.5" ry="3" fill="#F472B6" fillOpacity="0.75" />

            {/* Happy Smile */}
            <path
              d="M152 124 Q160 132 168 124"
              stroke="#000000"
              strokeWidth="2.8"
              strokeLinecap="round"
              fill="none"
            />

            {/* Golden Star on Tucky's Belly */}
            <path
              d="M160 144 L162 149 L167 149.5 L163 153 L164.5 158 L160 155 L155.5 158 L157 153 L153 149.5 L158 149 Z"
              fill="#FEF08A"
              stroke="#000000"
              strokeWidth="1.6"
            />
          </g>

          {/* OPULENT GOLDEN CROWN ON TUCKY'S HEAD */}
          <g id="premium-crown" transform="translate(0, 10)">
            {/* Crown Shadow */}
            <path
              d="M135 62 L131 38 L147 50 L160 30 L173 50 L189 38 L185 62 Z"
              fill="#000000"
              transform="translate(2, 3)"
            />
            {/* Crown Base & Spikes */}
            <path
              d="M134 62 L130 38 L146 50 L160 29 L174 50 L190 38 L186 62 Z"
              fill="url(#tuckyCrownGold)"
              stroke="#000000"
              strokeWidth="3"
              strokeLinejoin="round"
            />

            {/* Crown Band */}
            <path
              d="M133 57 L187 57 L186 63 L134 63 Z"
              fill="#F59E0B"
              stroke="#000000"
              strokeWidth="2.2"
            />

            {/* Jewels on Crown Spikes */}
            {/* Left Peak Jewel (Ruby) */}
            <circle cx="130" cy="38" r="4.2" fill="#EF4444" stroke="#000000" strokeWidth="2" />
            <circle cx="129" cy="36.5" r="1.2" fill="#FFFFFF" />

            {/* Center Peak Jewel (Giant Royal Diamond / Emerald) */}
            <circle cx="160" cy="29" r="5.5" fill="#3B82F6" stroke="#000000" strokeWidth="2.2" />
            <circle cx="158.5" cy="27" r="1.6" fill="#FFFFFF" />

            {/* Right Peak Jewel (Emerald) */}
            <circle cx="190" cy="38" r="4.2" fill="#10B981" stroke="#000000" strokeWidth="2" />
            <circle cx="189" cy="36.5" r="1.2" fill="#FFFFFF" />

            {/* Crown Band Inlaid Gems */}
            <rect x="142" y="58.5" width="4.5" height="3" rx="1.5" fill="#EF4444" stroke="#000000" strokeWidth="1" />
            <rect x="158" y="58.5" width="4.5" height="3" rx="1.5" fill="#FFFFFF" stroke="#000000" strokeWidth="1" />
            <rect x="174" y="58.5" width="4.5" height="3" rx="1.5" fill="#10B981" stroke="#000000" strokeWidth="1" />

            {/* Floating Crown Aura / Shine Sparkles */}
            <path
              d="M160 12 L162 6 L164 12 L170 14 L164 16 L162 22 L160 16 L154 14 Z"
              fill="#FFFFFF"
              stroke="#000000"
              strokeWidth="1.4"
            />
          </g>
        </svg>
      </motion.div>
    </div>
  );
};
