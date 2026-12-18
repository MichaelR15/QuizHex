import React, { useEffect, useMemo, useState } from 'react';

const SQRT3 = Math.sqrt(3);

function basePath(): string {
  return (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
}

/**
 * Replaces regional-indicator Unicode flag pairs (e.g. 🇯🇵, 🇩🇪, 🇬🇧) with crisp
 * inline Twemoji SVGs served from /emoji/<hex1>-<hex2>.svg so flags never render
 * blank or as Windows two-letter country codes!
 */
export const RichQuizText: React.FC<{
  text: string;
  className?: string;
  flagSize?: number;
}> = ({ text, className, flagSize = 30 }) => {
  const nodes = useMemo(() => {
    if (!text) return null;
    const cps = Array.from(text);
    const parts: React.ReactNode[] = [];
    let buf = '';
    const isRegional = (cp: number) => cp >= 0x1f1e6 && cp <= 0x1f1ff;

    for (let i = 0; i < cps.length; i++) {
      const a = cps[i].codePointAt(0) || 0;
      const b = i + 1 < cps.length ? cps[i + 1].codePointAt(0) || 0 : 0;
      if (isRegional(a) && isRegional(b)) {
        if (buf) {
          parts.push(buf);
          buf = '';
        }
        const hex = `${a.toString(16)}-${b.toString(16)}`;
        const iso =
          String.fromCharCode(65 + (a - 0x1f1e6)) + String.fromCharCode(65 + (b - 0x1f1e6));
        parts.push(
          <img
            key={`flag-${i}-${hex}`}
            src={`${basePath()}/emoji/${hex}.svg`}
            alt={`Flag ${iso}`}
            className="qh-inline-flag"
            style={{
              width: flagSize,
              height: Math.round(flagSize * 0.72),
              objectFit: 'contain',
              verticalAlign: '-0.18em',
              margin: '0 0.22em',
              display: 'inline-block',
              filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.14))',
            }}
          />
        );
        i++;
      } else {
        buf += cps[i];
      }
    }
    if (buf) parts.push(buf);
    return parts;
  }, [text, flagSize]);

  return <span className={className}>{nodes}</span>;
};

// ── Axial Pointy-Top Hex Geometry & Map Previews ──────────────────────
export type MapPreviewCatalog = Record<string, Record<string, [number, number][]>>;

let mapPreviewPromise: Promise<MapPreviewCatalog> | null = null;

export function loadMapPreviews(): Promise<MapPreviewCatalog> {
  if (!mapPreviewPromise) {
    mapPreviewPromise = fetch(`${basePath()}/v60-map-previews.json`)
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({}));
  }
  return mapPreviewPromise;
}

export function axialToPixel(q: number, r: number, radius = 10): [number, number] {
  const x = radius * SQRT3 * (q + r / 2);
  const y = radius * 1.5 * r;
  return [x, y];
}

export function hexPolygonPoints(cx: number, cy: number, radius = 9.35): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = ((60 * i - 30) * Math.PI) / 180;
    pts.push(`${(cx + radius * Math.cos(angle)).toFixed(2)},${(cy + radius * Math.sin(angle)).toFixed(2)}`);
  }
  return pts.join(' ');
}

export function computeHexViewBox(coords: { q: number; r: number }[], radius = 10, pad = 14): string {
  if (!coords.length) return '-60 -60 120 120';
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const c of coords) {
    const [x, y] = axialToPixel(c.q, c.r, radius);
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const w = Math.max(40, maxX - minX + pad * 2);
  const h = Math.max(40, maxY - minY + pad * 2);
  return `${(minX - pad).toFixed(1)} ${(minY - pad).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`;
}

function tileToneIndex(q: number, r: number): 0 | 1 | 2 {
  const n = (((q + 101) * 73856093) ^ ((r + 101) * 19349663)) >>> 0;
  return (n % 3) as 0 | 1 | 2;
}

const FALLBACK_KINGDOM: [number, number][] = [
  [0, -2], [1, -2], [2, -2],
  [-1, -1], [0, -1], [1, -1], [2, -1],
  [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0],
  [-2, 1], [-1, 1], [0, 1], [1, 1],
  [-2, 2], [-1, 2], [0, 2],
];

export const HexMapPreviewSvg: React.FC<{
  mapId: string;
  scale?: '2' | '3' | '4' | '5';
  customTiles?: [number, number][];
  className?: string;
  height?: number;
}> = ({ mapId, scale = '2', customTiles, className, height = 132 }) => {
  const [catalog, setCatalog] = useState<MapPreviewCatalog | null>(null);

  useEffect(() => {
    let alive = true;
    loadMapPreviews().then((data) => {
      if (alive) setCatalog(data);
    });
    return () => {
      alive = false;
    };
  }, []);

  const coords = useMemo(() => {
    if (customTiles?.length) return customTiles.map(([q, r]) => ({ q, r }));
    const raw = catalog?.[mapId]?.[scale] || catalog?.[mapId]?.['2'] || FALLBACK_KINGDOM;
    return raw.map(([q, r]) => ({ q, r }));
  }, [catalog, mapId, scale, customTiles]);

  const viewBox = useMemo(() => computeHexViewBox(coords, 10, 13), [coords]);
  const tones = ['var(--map-a)', 'var(--map-b)', 'var(--map-c)'];

  return (
    <svg
      viewBox={viewBox}
      className={className}
      style={{ width: '100%', height, display: 'block' }}
      aria-label={`${mapId} hex map preview`}
    >
      {coords.map(({ q, r }) => {
        const [cx, cy] = axialToPixel(q, r, 10);
        const fill = tones[tileToneIndex(q, r)];
        return (
          <polygon
            key={`${q},${r}`}
            points={hexPolygonPoints(cx, cy, 9.2)}
            fill={fill}
            stroke="var(--white)"
            strokeWidth={0.9}
          />
        );
      })}
    </svg>
  );
};
