import React from 'react';
import { ShelfThemeDefinition } from './shelfThemes';

interface ShelfBackdropProps {
  theme: ShelfThemeDefinition;
  layer?: 'all' | 'top-overlay' | 'sides';
}

interface FairyLightPoint {
  id: string;
  style: React.CSSProperties;
  size: number;
  duration: string;
  delay: string;
}

const TOP_LIGHTS: FairyLightPoint[] = [
  { id: 'tl-1', style: { top: '5px', left: '4%' }, size: 6, duration: '3.2s', delay: '-0.4s' },
  { id: 'tl-2', style: { top: '11px', left: '11%' }, size: 5, duration: '4.1s', delay: '-1.5s' },
  { id: 'tl-3', style: { top: '4px', left: '19%' }, size: 7, duration: '3.6s', delay: '-2.2s' },
  { id: 'tl-4', style: { top: '9px', left: '29%' }, size: 5, duration: '4.4s', delay: '-0.8s' },
  { id: 'tl-5', style: { top: '5px', left: '41%' }, size: 6, duration: '3.4s', delay: '-1.9s' },
  { id: 'tl-6', style: { top: '8px', left: '53%' }, size: 7, duration: '3.9s', delay: '-2.8s' },
  { id: 'tl-7', style: { top: '4px', left: '65%' }, size: 5, duration: '4.3s', delay: '-1.1s' },
  { id: 'tl-8', style: { top: '10px', left: '76%' }, size: 6, duration: '3.1s', delay: '-2.4s' },
  { id: 'tl-9', style: { top: '5px', left: '88%' }, size: 7, duration: '3.8s', delay: '-0.6s' },
  { id: 'tl-10', style: { top: '11px', left: '96%' }, size: 5, duration: '4.5s', delay: '-3.1s' },
];

const LEFT_LIGHTS: FairyLightPoint[] = [
  { id: 'll-1', style: { top: '5%', left: '6px' }, size: 6, duration: '3.5s', delay: '-1.2s' },
  { id: 'll-2', style: { top: '13%', left: '13px' }, size: 5, duration: '4.2s', delay: '-2.6s' },
  { id: 'll-3', style: { top: '22%', left: '5px' }, size: 7, duration: '3.1s', delay: '-0.4s' },
  { id: 'll-4', style: { top: '31%', left: '12px' }, size: 5, duration: '4.0s', delay: '-1.7s' },
  { id: 'll-5', style: { top: '41%', left: '7px' }, size: 6, duration: '3.7s', delay: '-3.0s' },
  { id: 'll-6', style: { top: '51%', left: '14px' }, size: 7, duration: '4.5s', delay: '-0.9s' },
  { id: 'll-7', style: { top: '62%', left: '6px' }, size: 5, duration: '3.3s', delay: '-2.1s' },
  { id: 'll-8', style: { top: '72%', left: '12px' }, size: 6, duration: '3.9s', delay: '-1.4s' },
  { id: 'll-9', style: { top: '83%', left: '7px' }, size: 7, duration: '4.3s', delay: '-2.9s' },
  { id: 'll-10', style: { top: '93%', left: '13px' }, size: 5, duration: '3.4s', delay: '-0.7s' },
];

const RIGHT_LIGHTS: FairyLightPoint[] = [
  { id: 'rl-1', style: { top: '6%', right: '7px' }, size: 6, duration: '3.8s', delay: '-2.0s' },
  { id: 'rl-2', style: { top: '15%', right: '13px' }, size: 5, duration: '3.2s', delay: '-0.5s' },
  { id: 'rl-3', style: { top: '24%', right: '5px' }, size: 7, duration: '4.4s', delay: '-1.6s' },
  { id: 'rl-4', style: { top: '34%', right: '12px' }, size: 6, duration: '3.5s', delay: '-2.7s' },
  { id: 'rl-5', style: { top: '44%', right: '6px' }, size: 5, duration: '4.1s', delay: '-1.0s' },
  { id: 'rl-6', style: { top: '55%', right: '13px' }, size: 7, duration: '3.0s', delay: '-2.3s' },
  { id: 'rl-7', style: { top: '66%', right: '7px' }, size: 6, duration: '4.3s', delay: '-0.2s' },
  { id: 'rl-8', style: { top: '76%', right: '12px' }, size: 5, duration: '3.6s', delay: '-1.9s' },
  { id: 'rl-9', style: { top: '86%', right: '6px' }, size: 7, duration: '4.0s', delay: '-3.2s' },
  { id: 'rl-10', style: { top: '95%', right: '13px' }, size: 5, duration: '3.4s', delay: '-1.3s' },
];

/**
 * Realistic multi-lobed English Ivy (Hedera helix) leaf with organic tips and delicate natural veins
 */
const BotanicalIvyLeaf: React.FC<{
  x: number;
  y: number;
  scale?: number;
  rotate?: number;
  fill: string;
  variant?: 'five' | 'three' | 'bud';
}> = ({ x, y, scale = 1, rotate = 0, fill, variant = 'five' }) => {
  if (variant === 'bud') {
    return (
      <g transform={`translate(${x}, ${y}) rotate(${rotate}) scale(${scale})`}>
        <path
          d="M0,-6.5 C2.8,-4.5 4.4,-1.2 3.2,2.4 C2.1,4.6 0.8,5.4 0,6.2 C-0.8,5.4 -2.1,4.6 -3.2,2.4 C-4.4,-1.2 -2.8,-4.5 0,-6.5 Z"
          fill={fill}
        />
        <path
          d="M0,-4.5 Q0.3,0.5 0,4.5"
          stroke="rgba(225, 245, 208, 0.3)"
          strokeWidth="0.45"
          fill="none"
        />
      </g>
    );
  }

  if (variant === 'three') {
    return (
      <g transform={`translate(${x}, ${y}) rotate(${rotate}) scale(${scale})`}>
        <path
          d="M0,-8.5 C1.7,-5.8 3.1,-3.8 6.4,-4.4 C4.8,-1.5 4.5,1.2 2.4,3.4 C1.3,4.5 0.5,5.2 0,6 C-0.5,5.2 -1.3,4.5 -2.4,3.4 C-4.5,1.2 -4.8,-1.5 -6.4,-4.4 C-3.1,-3.8 -1.7,-5.8 0,-8.5 Z"
          fill={fill}
        />
        <path
          d="M0,-6.5 L0,4.5 M0,-1 L4.1,-3.2 M0,-1 L-4.1,-3.2"
          stroke="rgba(225, 245, 208, 0.28)"
          strokeWidth="0.48"
          strokeLinecap="round"
          fill="none"
        />
      </g>
    );
  }

  return (
    <g transform={`translate(${x}, ${y}) rotate(${rotate}) scale(${scale})`}>
      <path
        d="M0,-9.5 C1.4,-6.4 2.8,-4.8 6.8,-5.8 C5.5,-3 5.2,-1.5 7.4,0.8 C4.6,1.6 3.5,3.2 2.1,5.2 C0.9,5.8 0.4,6.4 0,6.8 C-0.4,6.4 -0.9,5.8 -2.1,5.2 C-3.5,3.2 -4.6,1.6 -7.4,0.8 C-5.2,-1.5 -5.5,-3 -6.8,-5.8 C-2.8,-4.8 -1.4,-6.4 0,-9.5 Z"
        fill={fill}
      />
      <path
        d="M0,-7.4 Q0.2,0 0,5.2 M0,-2.2 L4.6,-4.2 M0,-2.2 L-4.6,-4.2 M0,1.2 L4.8,0.6 M0,1.2 L-4.8,0.6"
        stroke="rgba(225, 245, 208, 0.26)"
        strokeWidth="0.45"
        strokeLinecap="round"
        fill="none"
      />
    </g>
  );
};

/**
 * Japanese Sakura Cherry Blossom (5 notched petals in soft blush/cherry pink with delicate stamens)
 */
const SakuraBlossom: React.FC<{
  x: number;
  y: number;
  scale?: number;
  rotate?: number;
  tone?: 'light' | 'cherry';
}> = ({ x, y, scale = 1, rotate = 0, tone = 'light' }) => {
  const petalFill = tone === 'cherry' ? '#FF9CC4' : '#FFD4E6';
  const petalStroke = tone === 'cherry' ? '#F075A8' : '#F4A6C8';
  const innerFlush = tone === 'cherry' ? '#EB5794' : '#FF8DBA';

  return (
    <g transform={`translate(${x}, ${y}) rotate(${rotate}) scale(${scale})`}>
      {/* Soft shadow behind blossom */}
      <circle cx={0} cy={0.5} r={6.4} fill="rgba(75, 24, 48, 0.14)" />
      {/* 5 Notched Cherry Blossom Petals */}
      {[0, 72, 144, 216, 288].map((deg) => (
        <g key={deg} transform={`rotate(${deg})`}>
          <path
            d="M0,-0.4 C-2.1,-1.8 -3.1,-4.8 -1.6,-6.7 L0,-5.3 L1.6,-6.7 C3.1,-4.8 2.1,-1.8 0,-0.4 Z"
            fill={petalFill}
            stroke={petalStroke}
            strokeWidth="0.28"
          />
          <path
            d="M0,-0.6 C-0.9,-1.4 -1.2,-2.6 -0.4,-3.5 L0,-3.1 L0.4,-3.5 C1.2,-2.6 0.9,-1.4 0,-0.6 Z"
            fill={innerFlush}
            opacity="0.6"
          />
        </g>
      ))}
      {/* Delicate Center & Radial Stamens */}
      <circle cx={0} cy={0} r={1.45} fill="#D93D7A" />
      {[18, 68, 118, 168, 218, 268, 318].map((deg) => (
        <g key={`st-${deg}`} transform={`rotate(${deg})`}>
          <line x1={0} y1={0} x2={0} y2={-2.5} stroke="#B82C62" strokeWidth="0.32" />
          <circle cx={0} cy={-2.6} r={0.42} fill="#FFE99B" />
        </g>
      ))}
      <circle cx={0} cy={0} r={0.62} fill="#FFF3C4" />
    </g>
  );
};

/**
 * Closed / Semi-Open Sakura Bud with Olive Calyx
 */
const SakuraBud: React.FC<{
  x: number;
  y: number;
  scale?: number;
  rotate?: number;
  tone?: 'light' | 'cherry';
}> = ({ x, y, scale = 1, rotate = 0, tone = 'cherry' }) => {
  const budFill = tone === 'cherry' ? '#FF90BD' : '#FFC8DF';
  const budTip = tone === 'cherry' ? '#E95693' : '#FF9BC4';

  return (
    <g transform={`translate(${x}, ${y}) rotate(${rotate}) scale(${scale})`}>
      <path d="M0,3.2 L0,1.2" stroke="#3D6931" strokeWidth="0.7" strokeLinecap="round" />
      <path
        d="M-1.9,0 C-2.2,-2.2 -1,-4.2 0,-4.6 C1,-4.2 2.2,-2.2 1.9,0 Z"
        fill={budFill}
      />
      <path
        d="M-0.9,-1.8 C-0.9,-3 -0.4,-4 0,-4.4 C0.4,-4 0.9,-3 0.9,-1.8 Z"
        fill={budTip}
        opacity="0.75"
      />
      <path
        d="M-1.8,0 C-1,0.9 1,0.9 1.8,0 L1.1,1.6 L-1.1,1.6 Z"
        fill="#4A7A3C"
      />
    </g>
  );
};

const MicroBlossom: React.FC<{ x: number; y: number; r?: number }> = ({ x, y, r = 1.6 }) => (
  <g transform={`translate(${x}, ${y})`}>
    <circle cx={0} cy={-r} r={r * 0.68} fill="#FFF9F0" opacity="0.92" />
    <circle cx={r} cy={0} r={r * 0.68} fill="#FFF9F0" opacity="0.92" />
    <circle cx={0} cy={r} r={r * 0.68} fill="#FFF9F0" opacity="0.92" />
    <circle cx={-r} cy={0} r={r * 0.68} fill="#FFF9F0" opacity="0.92" />
    <circle cx={0} cy={0} r={r * 0.52} fill="#FFE599" />
  </g>
);

const FairyLightOrb: React.FC<{ light: FairyLightPoint }> = ({ light }) => (
  <span
    className="tucky-fairy-light pointer-events-none absolute rounded-full"
    style={{
      ...light.style,
      width: `${light.size}px`,
      height: `${light.size}px`,
      animationDuration: light.duration,
      animationDelay: light.delay,
    }}
    aria-hidden="true"
  />
);

const LEFT_TILE_LEAVES: Array<{
  x: number;
  y: number;
  s: number;
  r: number;
  c: string;
  v?: 'five' | 'three' | 'bud';
}> = [
  // Dark under-layer foliage for depth
  { x: 5, y: 10, s: 0.92, r: 22, c: '#26491E', v: 'five' },
  { x: 12, y: 24, s: 0.88, r: -34, c: '#2C5324', v: 'three' },
  { x: 4, y: 38, s: 0.95, r: 42, c: '#24461D', v: 'five' },
  { x: 14, y: 54, s: 0.85, r: -28, c: '#2E5726', v: 'five' },
  { x: 6, y: 70, s: 0.9, r: 18, c: '#26491E', v: 'three' },
  { x: 13, y: 86, s: 0.94, r: -44, c: '#2B5223', v: 'five' },
  { x: 5, y: 102, s: 0.88, r: 30, c: '#25471E', v: 'five' },
  { x: 14, y: 118, s: 0.92, r: -20, c: '#2D5525', v: 'three' },
  { x: 6, y: 134, s: 0.9, r: 38, c: '#26491E', v: 'five' },
  { x: 12, y: 150, s: 0.86, r: -35, c: '#2B5223', v: 'five' },
  { x: 5, y: 166, s: 0.92, r: 26, c: '#24461D', v: 'three' },
  // Mid-layer rich botanical greens
  { x: 10, y: 6, s: 0.82, r: -16, c: '#406F34', v: 'five' },
  { x: 4, y: 18, s: 0.78, r: 48, c: '#4E8040', v: 'three' },
  { x: 15, y: 31, s: 0.84, r: 64, c: '#3B6830', v: 'five' },
  { x: 9, y: 46, s: 0.8, r: -42, c: '#548745', v: 'three' },
  { x: 3, y: 60, s: 0.85, r: 14, c: '#3D6B32', v: 'five' },
  { x: 16, y: 68, s: 0.72, r: 52, c: '#4C7E3E', v: 'bud' },
  { x: 10, y: 78, s: 0.82, r: -26, c: '#5A8E4B', v: 'five' },
  { x: 4, y: 92, s: 0.84, r: 34, c: '#3C6931', v: 'three' },
  { x: 16, y: 100, s: 0.76, r: 72, c: '#4F8241', v: 'five' },
  { x: 9, y: 110, s: 0.8, r: -38, c: '#5C904C', v: 'three' },
  { x: 4, y: 124, s: 0.84, r: 24, c: '#3E6C33', v: 'five' },
  { x: 15, y: 132, s: 0.74, r: 58, c: '#4D803F', v: 'bud' },
  { x: 10, y: 142, s: 0.82, r: -22, c: '#578A48', v: 'five' },
  { x: 4, y: 156, s: 0.82, r: 40, c: '#3D6B32', v: 'three' },
  { x: 15, y: 164, s: 0.74, r: 62, c: '#518443', v: 'five' },
  { x: 9, y: 174, s: 0.78, r: -18, c: '#47783B', v: 'three' },
  // Sunlit bright outer/tip leaves (small & crisp)
  { x: 14, y: 14, s: 0.64, r: 45, c: '#6FA35A', v: 'bud' },
  { x: 8, y: 28, s: 0.68, r: -55, c: '#78AD62', v: 'three' },
  { x: 17, y: 44, s: 0.62, r: 78, c: '#6AA055', v: 'bud' },
  { x: 7, y: 56, s: 0.66, r: 22, c: '#7DB267', v: 'three' },
  { x: 14, y: 76, s: 0.65, r: -48, c: '#6EA359', v: 'bud' },
  { x: 8, y: 95, s: 0.68, r: 36, c: '#79AE63', v: 'three' },
  { x: 17, y: 112, s: 0.6, r: 84, c: '#6BA056', v: 'bud' },
  { x: 7, y: 128, s: 0.66, r: -30, c: '#7BB065', v: 'three' },
  { x: 15, y: 148, s: 0.64, r: 52, c: '#6EA359', v: 'bud' },
  { x: 8, y: 168, s: 0.66, r: -42, c: '#77AC61', v: 'three' },
];

const SIDE_TILE_SAKURA: Array<{
  kind: 'flower' | 'bud';
  x: number;
  y: number;
  s: number;
  r: number;
  tone: 'light' | 'cherry';
}> = [
  { kind: 'flower', x: 11, y: 14, s: 0.92, r: 12, tone: 'light' },
  { kind: 'bud', x: 5, y: 27, s: 0.85, r: -28, tone: 'cherry' },
  { kind: 'flower', x: 15, y: 42, s: 0.78, r: 40, tone: 'cherry' },
  { kind: 'flower', x: 7, y: 63, s: 0.96, r: -18, tone: 'light' },
  { kind: 'bud', x: 16, y: 78, s: 0.82, r: 35, tone: 'light' },
  { kind: 'flower', x: 12, y: 95, s: 0.88, r: 24, tone: 'cherry' },
  { kind: 'bud', x: 5, y: 110, s: 0.86, r: -22, tone: 'cherry' },
  { kind: 'flower', x: 14, y: 126, s: 0.95, r: -34, tone: 'light' },
  { kind: 'flower', x: 7, y: 146, s: 0.8, r: 18, tone: 'cherry' },
  { kind: 'bud', x: 16, y: 158, s: 0.84, r: 42, tone: 'light' },
  { kind: 'flower', x: 11, y: 171, s: 0.86, r: -10, tone: 'light' },
];

const TOP_TILE_LEAVES: Array<{
  x: number;
  y: number;
  s: number;
  r: number;
  c: string;
  v?: 'five' | 'three' | 'bud';
}> = [
  { x: 8, y: 5, s: 0.85, r: 125, c: '#26491E', v: 'five' },
  { x: 24, y: 7, s: 0.82, r: 155, c: '#2D5525', v: 'three' },
  { x: 40, y: 4, s: 0.88, r: 112, c: '#24461D', v: 'five' },
  { x: 56, y: 8, s: 0.82, r: 165, c: '#2C5324', v: 'five' },
  { x: 72, y: 5, s: 0.85, r: 132, c: '#26491E', v: 'three' },
  { x: 88, y: 7, s: 0.86, r: 148, c: '#2D5525', v: 'five' },
  { x: 104, y: 4, s: 0.84, r: 118, c: '#25471E', v: 'five' },
  { x: 120, y: 7, s: 0.84, r: 162, c: '#2B5223', v: 'three' },
  { x: 136, y: 5, s: 0.86, r: 138, c: '#26491E', v: 'five' },
  { x: 152, y: 8, s: 0.8, r: 150, c: '#2E5726', v: 'three' },
  // Mid layer
  { x: 15, y: 8, s: 0.76, r: 145, c: '#447539', v: 'five' },
  { x: 31, y: 5, s: 0.74, r: 115, c: '#548745', v: 'three' },
  { x: 48, y: 9, s: 0.78, r: 175, c: '#3D6B32', v: 'five' },
  { x: 64, y: 6, s: 0.72, r: 128, c: '#5A8E4B', v: 'bud' },
  { x: 80, y: 9, s: 0.76, r: 160, c: '#48793C', v: 'five' },
  { x: 96, y: 6, s: 0.74, r: 120, c: '#5B8F4C', v: 'three' },
  { x: 112, y: 9, s: 0.76, r: 168, c: '#3F6E33', v: 'five' },
  { x: 128, y: 6, s: 0.72, r: 135, c: '#538644', v: 'bud' },
  { x: 144, y: 9, s: 0.76, r: 156, c: '#46773A', v: 'five' },
  // Sunlit small tips
  { x: 6, y: 11, s: 0.6, r: 165, c: '#72A65D', v: 'bud' },
  { x: 22, y: 12, s: 0.62, r: 135, c: '#7AB065', v: 'three' },
  { x: 42, y: 12, s: 0.58, r: 185, c: '#6DA258', v: 'bud' },
  { x: 58, y: 13, s: 0.62, r: 142, c: '#78AD62', v: 'three' },
  { x: 76, y: 12, s: 0.6, r: 172, c: '#6FA35A', v: 'bud' },
  { x: 92, y: 13, s: 0.62, r: 138, c: '#7CB166', v: 'three' },
  { x: 110, y: 12, s: 0.58, r: 160, c: '#6EA359', v: 'bud' },
  { x: 126, y: 13, s: 0.62, r: 146, c: '#78AD62', v: 'three' },
  { x: 146, y: 12, s: 0.6, r: 178, c: '#70A55B', v: 'bud' },
];

const TOP_TILE_SAKURA: Array<{
  kind: 'flower' | 'bud';
  x: number;
  y: number;
  s: number;
  r: number;
  tone: 'light' | 'cherry';
}> = [
  { kind: 'flower', x: 12, y: 9, s: 0.88, r: 16, tone: 'light' },
  { kind: 'bud', x: 28, y: 13, s: 0.8, r: 145, tone: 'cherry' },
  { kind: 'flower', x: 44, y: 10, s: 0.82, r: -24, tone: 'cherry' },
  { kind: 'flower', x: 66, y: 11, s: 0.92, r: 30, tone: 'light' },
  { kind: 'bud', x: 84, y: 14, s: 0.78, r: -140, tone: 'light' },
  { kind: 'flower', x: 100, y: 9, s: 0.86, r: -12, tone: 'cherry' },
  { kind: 'flower', x: 122, y: 11, s: 0.9, r: 22, tone: 'light' },
  { kind: 'bud', x: 138, y: 14, s: 0.82, r: 155, tone: 'cherry' },
  { kind: 'flower', x: 150, y: 8, s: 0.78, r: -32, tone: 'cherry' },
];

export const ShelfBackdrop: React.FC<ShelfBackdropProps> = ({ theme, layer = 'all' }) => {
  if (!theme.hasIvy && !theme.hasFairyLights && !theme.hasStarLights) {
    return null;
  }

  const showTop = layer === 'all' || layer === 'top-overlay';
  const showSides = layer === 'all' || layer === 'sides';
  const variantTag = theme.hasSakura ? 'sakura' : 'plain';
  const topPatternId = `tucky-ivy-top-${layer}-${variantTag}`;
  const leftPatternId = `tucky-ivy-left-${layer}-${variantTag}`;
  const rightPatternId = `tucky-ivy-right-${layer}-${variantTag}`;

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Top Ceiling Ivy Garland (repeating 1:1 pattern, zero distortion, hugging top fringe) */}
      {showTop && theme.hasIvy && (
        <svg className="absolute inset-x-0 top-0 h-[28px] w-full">
          <defs>
            <pattern
              id={topPatternId}
              width="160"
              height="28"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M0,4 Q40,11 80,4 Q120,10 160,4"
                fill="none"
                stroke="#2E5324"
                strokeWidth="1.6"
              />
              <path
                d="M0,7 Q35,14 75,6 Q115,13 160,7"
                fill="none"
                stroke="rgba(225, 180, 96, 0.55)"
                strokeWidth="0.9"
              />
              {TOP_TILE_LEAVES.map((leaf, i) => (
                <BotanicalIvyLeaf
                  key={`top-tile-${i}`}
                  x={leaf.x}
                  y={leaf.y}
                  scale={leaf.s}
                  rotate={leaf.r}
                  fill={leaf.c}
                  variant={leaf.v}
                />
              ))}
              {theme.hasSakura ? (
                TOP_TILE_SAKURA.map((item, i) =>
                  item.kind === 'flower' ? (
                    <SakuraBlossom
                      key={`top-sakura-${i}`}
                      x={item.x}
                      y={item.y}
                      scale={item.s}
                      rotate={item.r}
                      tone={item.tone}
                    />
                  ) : (
                    <SakuraBud
                      key={`top-sakura-bud-${i}`}
                      x={item.x}
                      y={item.y}
                      scale={item.s}
                      rotate={item.r}
                      tone={item.tone}
                    />
                  )
                )
              ) : (
                <>
                  <MicroBlossom x={28} y={9} r={1.45} />
                  <MicroBlossom x={84} y={10} r={1.4} />
                  <MicroBlossom x={138} y={9} r={1.5} />
                </>
              )}
            </pattern>
          </defs>
          <rect width="100%" height="28" fill={`url(#${topPatternId})`} />
        </svg>
      )}

      {/* Left Vertical Dense Ivy Vine (1:1 repeating botanical pattern — never stretches) */}
      {theme.hasIvy && (
        <svg className="absolute inset-y-0 left-0 h-full w-[24px] sm:w-[30px]">
          <defs>
            <pattern
              id={leftPatternId}
              width="26"
              height="180"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M7,0 C13,38 3,76 9,114 C14,144 4,162 7,180"
                fill="none"
                stroke="#2C5223"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <path
                d="M4,0 C11,45 14,90 5,135 C2,158 10,170 4,180"
                fill="none"
                stroke="rgba(225, 180, 96, 0.5)"
                strokeWidth="0.9"
              />
              {LEFT_TILE_LEAVES.map((leaf, i) => (
                <BotanicalIvyLeaf
                  key={`left-tile-${i}`}
                  x={leaf.x}
                  y={leaf.y}
                  scale={leaf.s}
                  rotate={leaf.r}
                  fill={leaf.c}
                  variant={leaf.v}
                />
              ))}
              {theme.hasSakura ? (
                SIDE_TILE_SAKURA.map((item, i) =>
                  item.kind === 'flower' ? (
                    <SakuraBlossom
                      key={`left-sakura-${i}`}
                      x={item.x}
                      y={item.y}
                      scale={item.s}
                      rotate={item.r}
                      tone={item.tone}
                    />
                  ) : (
                    <SakuraBud
                      key={`left-sakura-bud-${i}`}
                      x={item.x}
                      y={item.y}
                      scale={item.s}
                      rotate={item.r}
                      tone={item.tone}
                    />
                  )
                )
              ) : (
                <>
                  <MicroBlossom x={13} y={40} r={1.5} />
                  <MicroBlossom x={10} y={108} r={1.4} />
                  <MicroBlossom x={13} y={162} r={1.5} />
                </>
              )}
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#${leftPatternId})`} />
        </svg>
      )}

      {/* Right Vertical Dense Ivy Vine (mirrored 1:1 repeating botanical pattern) */}
      {theme.hasIvy && (
        <svg className="absolute inset-y-0 right-0 h-full w-[24px] sm:w-[30px] -scale-x-100">
          <defs>
            <pattern
              id={rightPatternId}
              width="26"
              height="180"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M7,0 C13,38 3,76 9,114 C14,144 4,162 7,180"
                fill="none"
                stroke="#2C5223"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <path
                d="M4,0 C11,45 14,90 5,135 C2,158 10,170 4,180"
                fill="none"
                stroke="rgba(225, 180, 96, 0.5)"
                strokeWidth="0.9"
              />
              {LEFT_TILE_LEAVES.map((leaf, i) => (
                <BotanicalIvyLeaf
                  key={`right-tile-${i}`}
                  x={leaf.x}
                  y={leaf.y}
                  scale={leaf.s}
                  rotate={leaf.r}
                  fill={leaf.c}
                  variant={leaf.v}
                />
              ))}
              {theme.hasSakura ? (
                SIDE_TILE_SAKURA.map((item, i) =>
                  item.kind === 'flower' ? (
                    <SakuraBlossom
                      key={`right-sakura-${i}`}
                      x={item.x}
                      y={item.y}
                      scale={item.s}
                      rotate={item.r}
                      tone={item.tone}
                    />
                  ) : (
                    <SakuraBud
                      key={`right-sakura-bud-${i}`}
                      x={item.x}
                      y={item.y}
                      scale={item.s}
                      rotate={item.r}
                      tone={item.tone}
                    />
                  )
                )
              ) : (
                <>
                  <MicroBlossom x={13} y={40} r={1.5} />
                  <MicroBlossom x={10} y={108} r={1.4} />
                  <MicroBlossom x={13} y={162} r={1.5} />
                </>
              )}
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#${rightPatternId})`} />
        </svg>
      )}

      {/* Soft Warm Corner Ambient Glow behind Ivy */}
      {showSides && theme.hasFairyLights && (
        <>
          <div
            className="absolute inset-x-0 top-0 h-14"
            style={{
              background:
                'radial-gradient(ellipse at 50% 0%, rgba(255, 232, 154, 0.25) 0%, transparent 72%)',
            }}
          />
          <div
            className="absolute inset-y-0 left-0 w-7"
            style={{
              background:
                'linear-gradient(90deg, rgba(255, 232, 154, 0.22) 0%, transparent 100%)',
            }}
          />
          <div
            className="absolute inset-y-0 right-0 w-7"
            style={{
              background:
                'linear-gradient(270deg, rgba(255, 232, 154, 0.22) 0%, transparent 100%)',
            }}
          />
        </>
      )}

      {/* Slow Twinkling Fairy Lights (#FFE89A, @keyframes piscar 3s-4.5s) */}
      {(theme.hasFairyLights || theme.hasStarLights) && (
        <>
          {showTop && TOP_LIGHTS.map((light) => <FairyLightOrb key={light.id} light={light} />)}
          {showSides && LEFT_LIGHTS.map((light) => <FairyLightOrb key={light.id} light={light} />)}
          {showSides && RIGHT_LIGHTS.map((light) => <FairyLightOrb key={light.id} light={light} />)}
        </>
      )}
    </div>
  );
};
