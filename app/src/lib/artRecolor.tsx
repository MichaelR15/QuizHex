import React, { useEffect, useState } from 'react';
import type { ThemeId } from '../types';

export type ArtKind =
  | 'tabletop'
  | 'conquest'
  | 'classic'
  | 'interactive'
  | 'trophy'
  | 'creator'
  | 'locker'
  | 'shop'
  | 'social';

export interface V62PaletteSpec {
  id: ThemeId;
  name: string;
  bg: string;
  panel: string;
  ink: string;
  muted: string;
  line: string;
  accent: string;
  soft: string;
  buttonText: string;
  control: string;
  stage: [string, string, string];
  edge: string;
  halo: string;
  spark: string;
  material: [number, number, number];
  sat: [number, number, number];
  stone: number;
  map: [string, string, string];
}

export const V62_PALETTES: Record<Exclude<ThemeId, 'custom'>, V62PaletteSpec> = {
  sunset: {
    id: 'sunset',
    name: 'Terracotta Tabletop',
    bg: '#fbf2e8',
    panel: '#fffdf8',
    ink: '#392a25',
    muted: '#796256',
    line: '#ead8c8',
    accent: '#aa4935',
    soft: '#faeadc',
    buttonText: '#ffffff',
    control: '#f6e7da',
    stage: ['#8c3b2d', '#ad503a', '#d77c56'],
    edge: '#78362c',
    halo: '#f4c496',
    spark: '#ffd67e',
    material: [15, 26, 43],
    sat: [0.7, 0.78, 0.85],
    stone: 36,
    map: ['#ba5941', '#efad74', '#f1d9a4'],
  },
  midnight: {
    id: 'midnight',
    name: 'Arcade Midnight',
    bg: '#161629',
    panel: '#24263a',
    ink: '#f6f4ff',
    muted: '#b9bcd4',
    line: '#393d56',
    accent: '#8b6ef6',
    soft: '#30334b',
    buttonText: '#ffffff',
    control: '#31334d',
    stage: ['#403472', '#5a4998', '#8774c8'],
    edge: '#312759',
    halo: '#4a4374',
    spark: '#ffd67e',
    material: [266, 219, 40],
    sat: [0.57, 0.58, 0.74],
    stone: 38,
    map: ['#977ccb', '#719ddb', '#e6c886'],
  },
  daybreak: {
    id: 'daybreak',
    name: 'Coastal Daybreak',
    bg: '#f1f5f4',
    panel: '#ffffff',
    ink: '#233740',
    muted: '#51676d',
    line: '#d8e3e0',
    accent: '#246f87',
    soft: '#e6f0ef',
    buttonText: '#ffffff',
    control: '#e5eeed',
    stage: ['#286178', '#327d90', '#67abb5'],
    edge: '#1e4a5c',
    halo: '#c6ded9',
    spark: '#f4d18b',
    material: [197, 148, 42],
    sat: [0.51, 0.33, 0.74],
    stone: 39,
    map: ['#44889d', '#91b9a7', '#e4c480'],
  },
  forest: {
    id: 'forest',
    name: 'After Hours Emerald',
    bg: '#12191b',
    panel: '#20292b',
    ink: '#f2f7f5',
    muted: '#b1c4bd',
    line: '#344442',
    accent: '#278864',
    soft: '#2a3936',
    buttonText: '#ffffff',
    control: '#293b36',
    stage: ['#1c4d3f', '#26664f', '#43876d'],
    edge: '#153b30',
    halo: '#35634d',
    spark: '#e7c18a',
    material: [155, 186, 42],
    sat: [0.49, 0.25, 0.72],
    stone: 38,
    map: ['#6ab292', '#8baca5', '#e3c08a'],
  },
  deepsea: {
    id: 'deepsea',
    name: 'Deep Sea',
    bg: '#111d2b',
    panel: '#1c2c3c',
    ink: '#eff7fd',
    muted: '#afc2d1',
    line: '#344a5b',
    accent: '#2e9ab8',
    soft: '#273d4e',
    buttonText: '#ffffff',
    control: '#263d50',
    stage: ['#174a65', '#25667f', '#4e97ab'],
    edge: '#123a4f',
    halo: '#29576e',
    spark: '#efd196',
    material: [210, 171, 40],
    sat: [0.65, 0.43, 0.73],
    stone: 38,
    map: ['#548db8', '#80c6c4', '#e9cb92'],
  },
  candypop: {
    id: 'candypop',
    name: 'Candy Lavender',
    bg: '#f8f3f8',
    panel: '#fffaff',
    ink: '#382e4b',
    muted: '#716580',
    line: '#e8ddeb',
    accent: '#8d4ba4',
    soft: '#f1e6f2',
    buttonText: '#ffffff',
    control: '#efe5f2',
    stage: ['#854b98', '#a160b0', '#c393ca'],
    edge: '#653575',
    halo: '#e9d1eb',
    spark: '#f4d48c',
    material: [287, 210, 40],
    sat: [0.47, 0.42, 0.71],
    stone: 38,
    map: ['#bb86c3', '#87b8d8', '#edcd90'],
  },
};

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => {
  const c = clamp(t);
  return c * c * (3 - 2 * c);
};

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const hi = Math.max(r, g, b);
  const lo = Math.min(r, g, b);
  const d = hi - lo;
  const l = (hi + lo) / 2;
  let h = 0;
  if (d) {
    h = 60 * (hi === r ? ((g - b) / d) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4);
  }
  return [(h + 360) % 360, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  h = ((h % 360) + 360) % 360;
  s = clamp(s);
  l = clamp(l);
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return [f(0), f(8), f(4)];
}

function hexToRgb(hex: string): [number, number, number] {
  const m = /^#?([a-f0-9]{6})$/i.exec(hex.trim());
  if (!m) return [138, 75, 164];
  return [
    parseInt(m[1].slice(0, 2), 16),
    parseInt(m[1].slice(2, 4), 16),
    parseInt(m[1].slice(4, 6), 16),
  ];
}

function rgbToHex(rgb: [number, number, number]): string {
  return '#' + rgb.map((n) => Math.round(n).toString(16).padStart(2, '0')).join('');
}

function relativeLuminance(r: number, g: number, b: number): number {
  const lin = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function isPaletteDark(spec: V62PaletteSpec): boolean {
  const [r, g, b] = hexToRgb(spec.bg);
  return relativeLuminance(r, g, b) < 0.36;
}

export function resolvePalette(theme: ThemeId, customBg = '#1a1630', customAccent = '#d95b43'): V62PaletteSpec {
  if (theme !== 'custom' && V62_PALETTES[theme]) {
    return V62_PALETTES[theme];
  }
  const [bgR, bgG, bgB] = hexToRgb(customBg);
  const [bgH, bgS, bgL] = rgbToHsl(bgR, bgG, bgB);
  const isDark = relativeLuminance(bgR, bgG, bgB) < 0.36;
  const [acR, acG, acB] = hexToRgb(customAccent);
  const [h, s] = rgbToHsl(acR, acG, acB);
  const acLum = relativeLuminance(acR, acG, acB);
  const primary = s < 0.08 ? 205 : h;
  const surfaceHue = bgS < 0.06 ? primary : bgH;
  const surfaceSat = isDark ? clamp(bgS * 0.75, 0.1, 0.34) : clamp(bgS * 0.45, 0.08, 0.28);
  const secondary = (primary + 48) % 360;
  return {
    id: 'custom',
    name: 'Custom Palette',
    bg: customBg,
    panel: isDark
      ? rgbToHex(hslToRgb(surfaceHue, surfaceSat, clamp(bgL + 0.07, 0.14, 0.28)))
      : '#ffffff',
    ink: isDark ? '#f5f6ff' : '#1f1c29',
    muted: isDark ? '#b7bfd4' : '#58536a',
    line: isDark
      ? rgbToHex(hslToRgb(surfaceHue, surfaceSat, clamp(bgL + 0.16, 0.24, 0.42)))
      : rgbToHex(hslToRgb(surfaceHue, surfaceSat, clamp(bgL - 0.13, 0.76, 0.88))),
    accent: customAccent,
    soft: isDark
      ? rgbToHex(hslToRgb(surfaceHue, surfaceSat, clamp(bgL + 0.11, 0.19, 0.34)))
      : rgbToHex(hslToRgb(surfaceHue, clamp(surfaceSat + 0.06, 0.1, 0.35), clamp(bgL - 0.05, 0.89, 0.95))),
    buttonText: acLum > 0.34 ? '#1e150e' : '#ffffff',
    control: isDark
      ? rgbToHex(hslToRgb(surfaceHue, surfaceSat, clamp(bgL + 0.11, 0.19, 0.34)))
      : rgbToHex(hslToRgb(surfaceHue, surfaceSat, clamp(bgL - 0.06, 0.88, 0.94))),
    stage: [
      rgbToHex(hslToRgb(primary, 0.48, 0.28)),
      rgbToHex(hslToRgb(primary, 0.56, 0.4)),
      rgbToHex(hslToRgb(primary, 0.62, 0.6)),
    ],
    edge: rgbToHex(hslToRgb(primary, 0.5, 0.2)),
    halo: rgbToHex(hslToRgb(primary, 0.45, isDark ? 0.38 : 0.82)),
    spark: '#ffd67e',
    material: [primary, secondary, 42],
    sat: [clamp(s, 0.32, 0.76), 0.38, 0.7],
    stone: 38,
    map: [
      customAccent,
      rgbToHex(hslToRgb(secondary, 0.42, 0.64)),
      rgbToHex(hslToRgb(42, 0.68, 0.74)),
    ],
  };
}

const originals = new Map<ArtKind, Promise<ImageData>>();
const luts = new Map<string, Uint8ClampedArray>();
const variants = new Map<string, Promise<string>>();

function getLut(key: string, p: V62PaletteSpec): Uint8ClampedArray {
  const hit = luts.get(key);
  if (hit) return hit;
  const table = new Uint8ClampedArray(32768 * 3);
  for (let i = 0; i < 32768; i++) {
    const r = (((i >> 10) & 31) * 255) / 31;
    const g = (((i >> 5) & 31) * 255) / 31;
    const b = ((i & 31) * 255) / 31;
    const [h, s, l] = rgbToHsl(r, g, b);
    const warm = h > 315 ? h - 360 : h;
    const neutral = smooth((l - 0.73) / 0.24) * 0.83 + smooth((0.33 - l) / 0.27) * 0.5;
    const mix1 = smooth((warm - 11) / 17);
    const mix2 = smooth((warm - 26) / 15);
    const mat = (idx: 0 | 1 | 2) =>
      hslToRgb(
        p.material[idx],
        clamp(p.sat[idx] * (0.55 + s * 0.6) * (1 - neutral), 0.03, 0.85),
        clamp(l + (0.59 - l) * 0.035)
      );
    const a = mat(0);
    const m = mat(1);
    const c = mat(2);
    const stone = hslToRgb(p.stone, 0.16 + Math.min(s, 0.35) * 0.2, l);
    const neutralAmt = clamp(Math.max(neutral, smooth((0.25 - s) / 0.25) * 0.85));
    for (let j = 0; j < 3; j++) {
      table[i * 3 + j] = Math.round(lerp(lerp(lerp(a[j], m[j], mix1), c[j], mix2), stone[j], neutralAmt));
    }
  }
  luts.set(key, table);
  return table;
}

function getAssetUrl(kind: ArtKind): string {
  const base = import.meta.env.BASE_URL || '/';
  return `${base.replace(/\/$/, '')}/art/v61/${kind}.webp`;
}

function loadOriginal(kind: ArtKind): Promise<ImageData> {
  const hit = originals.get(kind);
  if (hit) return hit;
  const p = new Promise<ImageData>((resolve, reject) => {
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = () => {
      try {
        const maxDim = kind === 'tabletop' ? 1280 : 560;
        const scale = Math.min(1, maxDim / Math.max(im.naturalWidth, im.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(im.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(im.naturalHeight * scale));
        const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
        ctx.drawImage(im, 0, 0, canvas.width, canvas.height);
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
        if (kind !== 'tabletop') {
          let left = canvas.width,
            top = canvas.height,
            right = -1,
            bottom = -1;
          for (let y = 0; y < canvas.height; y++) {
            for (let x = 0; x < canvas.width; x++) {
              if (data.data[(y * canvas.width + x) * 4 + 3] > 48) {
                if (x < left) left = x;
                if (x > right) right = x;
                if (y < top) top = y;
                if (y > bottom) bottom = y;
              }
            }
          }
          if (right >= left) {
            const pad = Math.max(5, Math.round(Math.max(right - left, bottom - top) * 0.045));
            left = Math.max(0, left - pad);
            top = Math.max(0, top - pad);
            right = Math.min(canvas.width - 1, right + pad);
            bottom = Math.min(canvas.height - 1, bottom + pad);
            resolve(ctx.getImageData(left, top, right - left + 1, bottom - top + 1));
            return;
          }
        }
        resolve(data);
      } catch (e) {
        reject(e);
      }
    };
    im.onerror = reject;
    im.src = getAssetUrl(kind);
  });
  originals.set(kind, p);
  return p;
}

function getRecoloredArt(kind: ArtKind, key: string, spec: V62PaletteSpec): Promise<string> {
  if (key === 'sunset' && kind === 'tabletop') {
    return Promise.resolve(getAssetUrl(kind));
  }
  const cacheKey = `${key}|${kind}`;
  const hit = variants.get(cacheKey);
  if (hit) return hit;
  const task = loadOriginal(kind)
    .then((data) => {
      const canvas = document.createElement('canvas');
      canvas.width = data.width;
      canvas.height = data.height;
      const ctx = canvas.getContext('2d')!;
      const copy = ctx.createImageData(data.width, data.height);
      copy.data.set(data.data);
      if (key !== 'sunset') {
        const lut = getLut(key, spec);
        const d = copy.data;
        for (let i = 0; i < d.length; i += 4) {
          if (!d[i + 3]) continue;
          const idx = (((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3)) * 3;
          d[i] = lut[idx];
          d[i + 1] = lut[idx + 1];
          d[i + 2] = lut[idx + 2];
        }
      }
      ctx.putImageData(copy, 0, 0);
      return canvas.toDataURL('image/webp', 0.9);
    })
    .catch(() => getAssetUrl(kind));
  variants.set(cacheKey, task);
  return task;
}

const ALL_ART_KINDS: ArtKind[] = [
  'tabletop',
  'conquest',
  'classic',
  'interactive',
  'trophy',
  'creator',
  'locker',
  'shop',
  'social',
];
let preloadedOnce = false;
export function preloadAllArt(): void {
  if (preloadedOnce || typeof window === 'undefined') return;
  preloadedOnce = true;
  const run = () => {
    for (const k of ALL_ART_KINDS) {
      loadOriginal(k).catch(() => {});
    }
  };
  if ('requestIdleCallback' in window) {
    (window as any).requestIdleCallback(run, { timeout: 1200 });
  } else {
    setTimeout(run, 150);
  }
}

const resolvedDataUrls = new Map<string, string>();

export const ThemedArt: React.FC<{
  kind: ArtKind;
  palette: V62PaletteSpec;
  paletteKey: string;
  alt?: string;
  className?: string;
  style?: React.CSSProperties;
}> = ({ kind, palette, paletteKey, alt = '', className, style }) => {
  const cacheKey = `${paletteKey}|${kind}`;
  const [src, setSrc] = useState<string>(() => {
    const ready = resolvedDataUrls.get(cacheKey);
    if (ready) return ready;
    if (paletteKey === 'sunset' && kind === 'tabletop') return getAssetUrl(kind);
    return resolvedDataUrls.get(`sunset|${kind}`) || getAssetUrl(kind);
  });

  useEffect(() => {
    let alive = true;
    const ready = resolvedDataUrls.get(cacheKey);
    if (ready) {
      setSrc(ready);
      return;
    }
    getRecoloredArt(kind, paletteKey, palette).then((url) => {
      resolvedDataUrls.set(cacheKey, url);
      if (alive) setSrc(url);
    });
    return () => {
      alive = false;
    };
  }, [cacheKey, kind, paletteKey, palette]);

  return <img src={src} alt={alt} className={className} style={style} draggable={false} />;
};

export const ThemedQHexLogo: React.FC<{ palette: V62PaletteSpec; size?: number }> = ({
  palette,
  size = 34,
}) => {
  const [a, b, c] = palette.stage;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className="qh-logo-mark"
      aria-hidden="true"
    >
      <path d="M32 3 58 18v28L32 61 6 46V18Z" fill={a} />
      <path d="M32 1 58 16v27L32 58 6 43V16Z" fill={b} />
      <path d="M32 1 58 16 32 22 6 16Z" fill={c} />
      <path
        d="M39.5 41 32 45 17 36.5V23.5L32 15 47 23.5v13"
        fill="none"
        stroke="#fff"
        strokeWidth="5.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path d="m35 33 14 14" stroke="#ffda76" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
};
