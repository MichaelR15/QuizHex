import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Volume2, Sparkles, Palette, Globe } from 'lucide-react';
import type { PlayerProfile, ThemeId } from '../types';
import { AVATARS, THEMES } from '../data/catalog';
import { sfx } from '../lib/sfx';

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
  profile: PlayerProfile;
  onUpdate: (patch: Partial<PlayerProfile>) => void;
}

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  open,
  onClose,
  profile,
  onUpdate,
}) => {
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
            aria-label="Settings"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div className="kicker">PREFERENCES</div>
                <h2 style={{ fontSize: '1.45rem' }}>Quick Settings</h2>
              </div>
              <button type="button" className="icon-btn" onClick={onClose} aria-label="Close settings">
                <X size={18} />
              </button>
            </div>

            {/* Identity */}
            <section style={{ display: 'grid', gap: 10 }}>
              <label style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                Player name
                <input
                  className="field"
                  style={{ marginTop: 6 }}
                  maxLength={24}
                  value={profile.name}
                  onChange={(e) => onUpdate({ name: e.target.value || 'Player' })}
                />
              </label>

              <div>
                <div style={{ fontWeight: 700, fontSize: '0.88rem', marginBottom: 8 }}>Avatar</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 8 }}>
                  {AVATARS.map((av) => (
                    <button
                      key={av}
                      type="button"
                      onClick={() => {
                        sfx.click();
                        onUpdate({ avatar: av });
                      }}
                      style={{
                        fontSize: '1.35rem',
                        padding: '8px 0',
                        borderRadius: 12,
                        border: profile.avatar === av ? '2px solid var(--gold)' : '1px solid var(--border)',
                        background: profile.avatar === av ? 'rgba(251,191,36,0.18)' : 'var(--surface-soft)',
                        cursor: 'pointer',
                      }}
                    >
                      {av}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* Theme Picker + Working Custom Colour Pickers */}
            <section style={{ display: 'grid', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700, fontSize: '0.9rem' }}>
                <Palette size={16} /> Theme
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
                {THEMES.map((t) => {
                  const active = profile.theme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        sfx.click();
                        onUpdate({ theme: t.id as ThemeId });
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '10px 12px',
                        borderRadius: 14,
                        border: active ? '2px solid var(--gold)' : '1px solid var(--border)',
                        background: active ? 'rgba(251,191,36,0.14)' : 'var(--surface-soft)',
                        cursor: 'pointer',
                        fontWeight: 700,
                        fontSize: '0.88rem',
                      }}
                    >
                      <span
                        style={{
                          width: 22,
                          height: 22,
                          borderRadius: '50%',
                          background: `linear-gradient(135deg, ${t.bg} 45%, ${t.accent} 45%)`,
                          border: '1px solid rgba(255,255,255,0.28)',
                          flexShrink: 0,
                        }}
                      />
                      <span>{t.name}</span>
                    </button>
                  );
                })}
              </div>

              {profile.theme === 'custom' && (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 10,
                    padding: 12,
                    borderRadius: 14,
                    background: 'var(--surface-soft)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, display: 'grid', gap: 6 }}>
                    Background
                    <input
                      type="color"
                      value={profile.customBg}
                      onChange={(e) => onUpdate({ customBg: e.target.value })}
                      style={{ width: '100%', height: 36, borderRadius: 8, border: 'none', cursor: 'pointer' }}
                    />
                  </label>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, display: 'grid', gap: 6 }}>
                    Accent
                    <input
                      type="color"
                      value={profile.customAccent}
                      onChange={(e) => onUpdate({ customAccent: e.target.value })}
                      style={{ width: '100%', height: 36, borderRadius: 8, border: 'none', cursor: 'pointer' }}
                    />
                  </label>
                </div>
              )}
            </section>

            {/* Gameplay, Audio, Language */}
            <section style={{ display: 'grid', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
                  <Globe size={16} /> Language
                </span>
                <div style={{ display: 'flex', gap: 6 }}>
                  {(['en', 'de'] as const).map((l) => (
                    <button
                      key={l}
                      type="button"
                      className={`btn btn-sm ${profile.lang === l ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => onUpdate({ lang: l })}
                    >
                      {l.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontWeight: 700 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <Volume2 size={16} /> Sound effects
                </span>
                <input
                  type="checkbox"
                  checked={profile.sfxEnabled}
                  onChange={(e) => onUpdate({ sfxEnabled: e.target.checked })}
                  style={{ width: 20, height: 20, accentColor: 'var(--accent)' }}
                />
              </label>

              <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontWeight: 700 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <Sparkles size={16} /> Reduced motion
                </span>
                <input
                  type="checkbox"
                  checked={profile.reducedMotion}
                  onChange={(e) => onUpdate({ reducedMotion: e.target.checked })}
                  style={{ width: 20, height: 20, accentColor: 'var(--accent)' }}
                />
              </label>

              <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontWeight: 700 }}>
                <span>Default question timer</span>
                <select
                  className="field"
                  style={{ width: 100 }}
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
