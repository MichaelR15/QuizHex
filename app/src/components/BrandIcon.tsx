import React from 'react';

export type BrandIconName =
  | 'play'
  | 'compass'
  | 'user'
  | 'settings'
  | 'hex'
  | 'conquest'
  | 'bolt'
  | 'target'
  | 'trophy'
  | 'medal'
  | 'flame'
  | 'star'
  | 'gem'
  | 'chat'
  | 'book'
  | 'globe'
  | 'lock'
  | 'check'
  | 'arrow'
  | 'users'
  | 'sparkle'
  | 'clock'
  | 'controller'
  | 'flag'
  | 'crown'
  | 'swords'
  | 'plus'
  | 'search'
  | 'layers'
  | 'shield'
  | 'bot'
  | 'map'
  | 'volume';

// Exact 1.85px stroke vector artwork from QuizHex public/brand-icons.json — zero emojis.
export const BrandIcon: React.FC<{
  name: BrandIconName;
  size?: number;
  className?: string;
}> = ({ name, size = 20, className }) => {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.85,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    className,
    style: { flexShrink: 0, display: 'block' },
  };

  switch (name) {
    case 'play':
      return (
        <svg {...common}>
          <path d="M8 5.5 19 12 8 18.5Z" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'compass':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="m15.5 8.5-2 5-5 2 2-5Z" />
        </svg>
      );
    case 'user':
      return (
        <svg {...common}>
          <circle cx="12" cy="8" r="3.2" />
          <path d="M5 20v-2a7 7 0 0 1 14 0v2" />
        </svg>
      );
    case 'settings':
      return (
        <svg {...common}>
          <path d="m10 3-.7 2.5-2 .9-2.4-1-2 3.3 1.8 1.9v2.7l-1.8 1.9 2 3.3 2.4-1 2 .9.7 2.6h4l.7-2.6 2-.9 2.4 1 2-3.3-1.8-1.9v-2.7l1.8-1.9-2-3.3-2.4 1-2-.9L14 3Z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case 'hex':
      return (
        <svg {...common}>
          <path d="M12 2.8 20 7.4v9.2L12 21.2 4 16.6V7.4Z" />
        </svg>
      );
    case 'conquest':
      return (
        <svg {...common}>
          <path d="M8 2.8 14 6.2v6.9L8 16.5 2 13.1V6.2ZM16 10l6 3.4v6.9l-6 3.4-6-3.4v-5.3M6 10l1.5 1.5L11 8" />
        </svg>
      );
    case 'bolt':
      return (
        <svg {...common}>
          <path d="M13.5 2.5 5 13h6l-.5 8.5L19 10h-6Z" />
        </svg>
      );
    case 'target':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="5" />
          <circle cx="12" cy="12" r="1.4" />
        </svg>
      );
    case 'trophy':
      return (
        <svg {...common}>
          <path d="M8 3h8v5a4 4 0 0 1-8 0ZM8 5H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4M12 12v6m-4 3h8m-9 0v-1a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1" />
        </svg>
      );
    case 'medal':
      return (
        <svg {...common}>
          <circle cx="12" cy="14" r="5.5" />
          <path d="m8 9-4-6h5l3 5 3-5h5l-4 6m-4 2 .9 1.9 2.1.3-1.5 1.5.4 2.1-1.9-1-1.9 1 .4-2.1-1.5-1.5 2.1-.3Z" />
        </svg>
      );
    case 'flame':
      return (
        <svg {...common}>
          <path d="M12 3c1 5 5 6 6 10a6.2 6.2 0 1 1-12 1c.1-2 1.2-4 3-6 0 2 1 3 2 3 1.7-2.7 1.7-5 1-8Zm0 11c-1 1.2-2 2.3-2 3.7a2 2 0 0 0 4 0c0-1.4-1-2.5-2-3.7Z" />
        </svg>
      );
    case 'star':
      return (
        <svg {...common}>
          <path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z" />
        </svg>
      );
    case 'gem':
      return (
        <svg {...common}>
          <path d="M3 9 7 4h10l4 5-9 12ZM3 9h18M7 4l2 5 3 12 3-12 2-5" />
        </svg>
      );
    case 'chat':
      return (
        <svg {...common}>
          <path d="M4 5h16v12H10l-5 4v-4H4Z" />
          <path d="M8 9h8m-8 4h5" />
        </svg>
      );
    case 'book':
      return (
        <svg {...common}>
          <path d="M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1Zm0 0v15" />
        </svg>
      );
    case 'globe':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M5 7.5h14M5 16.5h14M12 3c-6 5-6 13 0 18 6-5 6-13 0-18Z" />
        </svg>
      );
    case 'lock':
      return (
        <svg {...common}>
          <rect x="5" y="10" width="14" height="11" rx="2.5" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3" />
        </svg>
      );
    case 'check':
      return (
        <svg {...common}>
          <path d="m5 12 4.5 4.5L19 7" />
        </svg>
      );
    case 'arrow':
      return (
        <svg {...common}>
          <path d="M4 12h15m-6-6 6 6-6 6" />
        </svg>
      );
    case 'users':
      return (
        <svg {...common}>
          <circle cx="9" cy="8" r="3" />
          <circle cx="17" cy="9" r="2.5" />
          <path d="M3 20v-2a6 6 0 0 1 12 0v2m1-7a5 5 0 0 1 5 5v2" />
        </svg>
      );
    case 'sparkle':
      return (
        <svg {...common}>
          <path d="m12 3 2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2ZM19 3v4m-2-2h4" />
        </svg>
      );
    case 'clock':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l4 2" />
        </svg>
      );
    case 'controller':
      return (
        <svg {...common}>
          <path d="M8 7h8c3 0 4.8 2.6 5 5l.5 4a2 2 0 0 1-3.3 1.8L15 15H9l-3.2 2.8A2 2 0 0 1 2.5 16l.5-4c.2-2.4 2-5 5-5ZM6 11h4m-2-2v4" />
          <circle cx="16" cy="10" r="0.6" />
          <circle cx="18" cy="12" r="0.6" />
        </svg>
      );
    case 'flag':
      return (
        <svg {...common}>
          <path d="M5 21V3m0 1c5-3 8 3 14 0v11c-6 3-9-3-14 0" />
        </svg>
      );
    case 'crown':
      return (
        <svg {...common}>
          <path d="m3 6 4.5 4 4.5-7 4.5 7L21 6l-2 12H5ZM5 21h14" />
        </svg>
      );
    case 'swords':
      return (
        <svg {...common}>
          <path d="M4 3 9 5l10 10-4 4L5 9ZM20 3l-5 2-3 3M4 20l5-5m-7 2 5 5m10-9 5 5" />
        </svg>
      );
    case 'plus':
      return (
        <svg {...common}>
          <path d="M12 5v14M5 12h14" />
        </svg>
      );
    case 'search':
      return (
        <svg {...common}>
          <circle cx="10.5" cy="10.5" r="6.5" />
          <path d="m16 16 4.5 4.5" />
        </svg>
      );
    case 'layers':
      return (
        <svg {...common}>
          <path d="m12 3 9 5-9 5-9-5Zm-9 9 9 5 9-5m-18 5 9 5 9-5" />
        </svg>
      );
    case 'shield':
      return (
        <svg {...common}>
          <path d="M12 3 20 6v6c0 4.6-3.7 7.4-8 9-4.3-1.6-8-4.4-8-9V6Z" />
          <path d="m8 12 3 3 5-6" />
        </svg>
      );
    case 'bot':
      return (
        <svg {...common}>
          <rect x="4" y="7" width="16" height="13" rx="4" />
          <path d="M12 3v4M2 11v5m20-5v5m-13 1h6" />
          <circle cx="8.5" cy="12" r="0.8" />
          <circle cx="15.5" cy="12" r="0.8" />
        </svg>
      );
    case 'map':
      return (
        <svg {...common}>
          <path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16m6-14v16" />
        </svg>
      );
    case 'volume':
      return (
        <svg {...common}>
          <path d="M3 9h4l5-4v14l-5-4H3Zm13 0a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12" />
        </svg>
      );
  }
};

// Authentic QuizHex Q-Hex geometric mark from public/icon.svg
export const QuizHexMark: React.FC<{ size?: number }> = ({ size = 38 }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 64 64"
    width={size}
    height={size}
    aria-hidden="true"
    style={{ flexShrink: 0, display: 'block' }}
  >
    <path d="M32 3 58 18v28L32 61 6 46V18Z" fill="#34206d" />
    <path d="M32 1 58 16v27L32 58 6 43V16Z" fill="#7245d1" />
    <path d="M32 1 58 16 32 22 6 16Z" fill="#926df0" />
    <path
      d="M39.5 41 32 45 17 36.5V23.5L32 15 47 23.5v13"
      fill="none"
      stroke="#fff"
      strokeWidth="5.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="m35 33 14 14" stroke="#ffda76" strokeWidth="6.1" strokeLinecap="round" />
  </svg>
);

// Interactive decorative SVG Hex Cluster (zero emojis, pure geometric craft)
export const HexBoardIllustration: React.FC<{
  accent?: string;
  secondary?: string;
  compact?: boolean;
}> = ({ accent = '#ffda76', secondary = '#8b6ef6', compact = false }) => {
  const coords: [number, number, 'a' | 'b' | 'n'][] = [
    [0, -1, 'b'],
    [1, -1, 'a'],
    [-1, 0, 'n'],
    [0, 0, 'a'],
    [1, 0, 'b'],
    [-1, 1, 'b'],
    [0, 1, 'n'],
  ];
  return (
    <svg
      viewBox="-3.2 -2.6 6.4 5.2"
      style={{ width: compact ? 84 : 132, height: compact ? 68 : 104, display: 'block', flexShrink: 0 }}
      aria-hidden="true"
    >
      {coords.map(([q, r, kind], i) => {
        const cx = Math.sqrt(3) * (q + r / 2);
        const cy = 1.5 * r;
        const pts = Array.from({ length: 6 }, (_, k) => {
          const a = ((60 * k - 30) * Math.PI) / 180;
          return `${(cx + 0.88 * Math.cos(a)).toFixed(2)},${(cy + 0.88 * Math.sin(a)).toFixed(2)}`;
        }).join(' ');
        const fill =
          kind === 'a'
            ? accent
            : kind === 'b'
              ? secondary
              : 'rgba(255,255,255,0.12)';
        return (
          <polygon
            key={i}
            points={pts}
            fill={fill}
            stroke="rgba(255,255,255,0.38)"
            strokeWidth="0.1"
          />
        );
      })}
    </svg>
  );
};
