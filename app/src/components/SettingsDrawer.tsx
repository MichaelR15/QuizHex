import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { PlayerProfile, ThemeId } from '../types';
import { AVATAR_BADGE_MAP } from '../data/catalog';
import { V62_PALETTES } from '../lib/artRecolor';
import { BrandIcon } from './BrandIcon';
import { sfx } from '../lib/sfx';

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
  profile: PlayerProfile;
  onUpdate: (patch: Partial<PlayerProfile>) => void;
}

const PALETTE_ENTRIES: { id: ThemeId; name: string; bg: string; accent: string }[] = [
  { id: 'sunset', name: V62_PALETTES.sunset.name, bg: V62_PALETTES.sunset.bg, accent: V62_PALETTES.sunset.accent },
  { id: 'midnight', name: V62_PALETTES.midnight.name, bg: V62_PALETTES.midnight.bg, accent: V62_PALETTES.midnight.accent },
  { id: 'daybreak', name: V62_PALETTES.daybreak.name, bg: V62_PALETTES.daybreak.bg, accent: V62_PALETTES.daybreak.accent },
  { id: 'forest', name: V62_PALETTES.forest.name, bg: V62_PALETTES.forest.bg, accent: V62_PALETTES.forest.accent },
  { id: 'deepsea', name: V62_PALETTES.deepsea.name, bg: V62_PALETTES.deepsea.bg, accent: V62_PALETTES.deepsea.accent },
  { id: 'candypop', name: V62_PALETTES.candypop.name, bg: V62_PALETTES.candypop.bg, accent: V62_PALETTES.candypop.accent },
  { id: 'custom', name: 'Custom Palette', bg: '#1e1936', accent: '#e06448' },
];

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  open,
  onClose,
  profile,
  onUpdate,
}) => {
  const de = profile.lang === 'de';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="drawer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.aside
            className="drawer-panel"
            role="dialog"
            aria-label={de ? 'Einstellungen' : 'Options'}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 310 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div className="kicker">{de ? 'EINSTELLUNGEN' : 'TABLETOP OPTIONS'}</div>
                <h2 style={{ fontSize: '1.5rem' }}>{de ? 'Spieloptionen' : 'Game & Theme Options'}</h2>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onClose}
                aria-label={de ? 'Optionen schließen' : 'Close options'}
              >
                {de ? 'Fertig' : 'Done'}
              </button>
            </div>

            {/* Player Identity */}
            <section className="card" style={{ padding: 15, display: 'grid', gap: 12 }}>
              <label style={{ fontWeight: 750, fontSize: '0.86rem', display: 'grid', gap: 6 }}>
                <span>{de ? 'Spielername' : 'Player nickname'}</span>
                <input
                  className="field"
                  maxLength={24}
                  value={profile.name}
                  onChange={(e) => onUpdate({ name: e.target.value })}
                />
              </label>

              <div>
                <div style={{ fontWeight: 750, fontSize: '0.86rem', marginBottom: 8 }}>
                  {de ? 'Emblem wählen' : 'Emblem badge'}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8 }}>
                  {Object.entries(AVATAR_BADGE_MAP).map(([id, spec]) => {
                    const active = profile.avatarCosmeticId === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          sfx.click();
                          onUpdate({ avatarCosmeticId: id, avatar: spec.serverEmoji });
                        }}
                        className="btn btn-sm"
                        style={{
                          flexDirection: 'column',
                          gap: 4,
                          padding: '9px 6px',
                          background: active ? 'color-mix(in srgb, var(--green) 15%, var(--white))' : 'var(--soft)',
                          borderColor: active ? 'var(--green)' : 'var(--line)',
                          color: 'var(--ink)',
                        }}
                      >
                        <BrandIcon name={spec.icon} size={18} />
                        <span style={{ fontSize: '0.72rem' }}>{spec.code}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* 7 Colour Palettes + Custom Pickers */}
            <section style={{ display: 'grid', gap: 10 }}>
              <div style={{ fontWeight: 800, fontSize: '0.9rem' }}>
                {de ? 'Farbpalette (färbt Illustrationen live um)' : 'Colour Palette (live illustration recolour)'}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
                {PALETTE_ENTRIES.map((p) => {
                  const active = profile.theme === p.id;
                  const bg = p.id === 'custom' ? profile.customBg : p.bg;
                  const ac = p.id === 'custom' ? profile.customAccent : p.accent;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        sfx.click();
                        onUpdate({ theme: p.id });
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 9,
                        padding: '10px 11px',
                        borderRadius: 13,
                        border: active ? '2px solid var(--green)' : '1px solid var(--line)',
                        background: active ? 'color-mix(in srgb, var(--green) 11%, var(--white))' : 'var(--soft)',
                        color: 'var(--ink)',
                        cursor: 'pointer',
                        fontWeight: 750,
                        fontSize: '0.84rem',
                        textAlign: 'left',
                      }}
                    >
                      <span
                        style={{
                          width: 20,
                          height: 20,
                          borderRadius: '50%',
                          background: `linear-gradient(135deg, ${bg} 45%, ${ac} 45%)`,
                          border: '1px solid var(--line)',
                          flexShrink: 0,
                        }}
                      />
                      <span style={{ flex: 1 }}>{p.name}</span>
                    </button>
                  );
                })}
              </div>

              {profile.theme === 'custom' && (
                <div
                  className="card"
                  style={{
                    padding: 12,
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 10,
                    background: 'var(--soft)',
                  }}
                >
                  <label style={{ fontSize: '0.82rem', fontWeight: 750, display: 'grid', gap: 6 }}>
                    {de ? 'Hintergrund' : 'Surface / Paper'}
                    <input
                      type="color"
                      value={profile.customBg}
                      onChange={(e) => onUpdate({ customBg: e.target.value })}
                      style={{ width: '100%', height: 36, borderRadius: 8, border: '1px solid var(--line)', cursor: 'pointer' }}
                    />
                  </label>
                  <label style={{ fontSize: '0.82rem', fontWeight: 750, display: 'grid', gap: 6 }}>
                    {de ? 'Akzentfarbe' : 'Primary Accent'}
                    <input
                      type="color"
                      value={profile.customAccent}
                      onChange={(e) => onUpdate({ customAccent: e.target.value })}
                      style={{ width: '100%', height: 36, borderRadius: 8, border: '1px solid var(--line)', cursor: 'pointer' }}
                    />
                  </label>
                </div>
              )}
            </section>

            {/* Language, Audio, Motion, Timer */}
            <section className="card" style={{ padding: 15, display: 'grid', gap: 13 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 750 }}>
                  <BrandIcon name="globe" size={17} />
                  <span>{de ? 'Sprache' : 'Language'}</span>
                </span>
                <div style={{ display: 'flex', gap: 6 }}>
                  {(['en', 'de'] as const).map((l) => (
                    <button
                      key={l}
                      type="button"
                      className={`btn btn-sm ${profile.lang === l ? 'btn-accent' : 'btn-secondary'}`}
                      onClick={() => {
                        sfx.click();
                        onUpdate({ lang: l });
                      }}
                    >
                      {l === 'en' ? 'English' : 'Deutsch'}
                    </button>
                  ))}
                </div>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontWeight: 750, cursor: 'pointer' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <BrandIcon name="volume" size={17} />
                  <span>{de ? 'Soundeffekte' : 'Arcade sound effects'}</span>
                </span>
                <input
                  type="checkbox"
                  checked={profile.sfxEnabled}
                  onChange={(e) => onUpdate({ sfxEnabled: e.target.checked })}
                  style={{ width: 20, height: 20, accentColor: 'var(--green)' }}
                />
              </label>

              <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontWeight: 750, cursor: 'pointer' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <BrandIcon name="sparkle" size={17} />
                  <span>{de ? 'Bewegung reduzieren' : 'Reduced motion'}</span>
                </span>
                <input
                  type="checkbox"
                  checked={profile.reducedMotion}
                  onChange={(e) => onUpdate({ reducedMotion: e.target.checked })}
                  style={{ width: 20, height: 20, accentColor: 'var(--green)' }}
                />
              </label>

              <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontWeight: 750 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <BrandIcon name="clock" size={17} />
                  <span>{de ? 'Fragen-Timer' : 'Default question timer'}</span>
                </span>
                <select
                  className="field"
                  style={{ width: 102 }}
                  value={profile.defaultTimer}
                  onChange={(e) => onUpdate({ defaultTimer: Number(e.target.value) })}
                >
                  {[10, 15, 20, 30, 45].map((n) => (
                    <option key={n} value={n}>
                      {n}s
                    </option>
                  ))}
                </select>
              </label>
            </section>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
