import React, { useEffect, useRef, useState } from 'react';
import type { PlayerProfile, RouteId, ThemeId } from '../types';
import { ThemedQHexLogo, V62_PALETTES, type V62PaletteSpec } from '../lib/artRecolor';
import { BrandIcon, type BrandIconName } from './BrandIcon';
import { sfx } from '../lib/sfx';

interface AppShellProps {
  route: RouteId;
  onNavigate: (r: RouteId) => void;
  profile: PlayerProfile;
  palette: V62PaletteSpec;
  partyCode?: string | null;
  partyCount?: number;
  onSelectTheme: (theme: ThemeId) => void;
  onOpenSettings: () => void;
  children: React.ReactNode;
}

const THEME_LIST: { id: ThemeId; label: string; bg: string; accent: string }[] = [
  { id: 'sunset', label: V62_PALETTES.sunset.name, bg: V62_PALETTES.sunset.bg, accent: V62_PALETTES.sunset.accent },
  { id: 'midnight', label: V62_PALETTES.midnight.name, bg: V62_PALETTES.midnight.bg, accent: V62_PALETTES.midnight.accent },
  { id: 'daybreak', label: V62_PALETTES.daybreak.name, bg: V62_PALETTES.daybreak.bg, accent: V62_PALETTES.daybreak.accent },
  { id: 'forest', label: V62_PALETTES.forest.name, bg: V62_PALETTES.forest.bg, accent: V62_PALETTES.forest.accent },
  { id: 'deepsea', label: V62_PALETTES.deepsea.name, bg: V62_PALETTES.deepsea.bg, accent: V62_PALETTES.deepsea.accent },
  { id: 'candypop', label: V62_PALETTES.candypop.name, bg: V62_PALETTES.candypop.bg, accent: V62_PALETTES.candypop.accent },
  { id: 'custom', label: 'Custom Palette', bg: '#1e1936', accent: '#e06448' },
];

export const AppShell: React.FC<AppShellProps> = ({
  route,
  onNavigate,
  profile,
  palette,
  partyCode,
  partyCount,
  onSelectTheme,
  onOpenSettings,
  children,
}) => {
  const [themeOpen, setThemeOpen] = useState(false);
  const dropRef = useRef<HTMLDivElement>(null);
  const de = profile.lang === 'de';

  useEffect(() => {
    if (!themeOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) {
        setThemeOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [themeOpen]);

  const navItems: { id: RouteId; label: string; icon: BrandIconName }[] = [
    { id: 'home', label: de ? 'Start' : 'Home', icon: 'play' },
    { id: 'games', label: de ? 'Spiele' : 'Games', icon: 'controller' },
    { id: 'library', label: de ? 'Pakete' : 'Library', icon: 'book' },
    { id: 'party', label: de ? 'Gruppe' : 'Party', icon: 'users' },
    { id: 'profile', label: de ? 'Profil' : 'Profile', icon: 'user' },
  ];

  return (
    <div className="app-shell">
      <div className="shell-container">
        <header className="v62-header">
          <button
            type="button"
            className="brand-btn"
            onClick={() => {
              sfx.click();
              onNavigate('home');
            }}
          >
            <ThemedQHexLogo palette={palette} size={34} />
            <span>QuizHex</span>
          </button>

          <nav className="v62-nav" aria-label={de ? 'Hauptnavigation' : 'Primary navigation'}>
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`v62-nav-btn ${route === item.id ? 'active' : ''}`}
                aria-current={route === item.id ? 'page' : undefined}
                onClick={() => {
                  sfx.click();
                  onNavigate(item.id);
                }}
              >
                <BrandIcon name={item.icon} size={17} />
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="v62-account">
            {partyCode && (
              <button
                type="button"
                className="v62-chip party-live"
                onClick={() => {
                  sfx.click();
                  onNavigate('party');
                }}
                title={de ? 'Zur aktiven Party springen' : 'Jump to active Party'}
              >
                <BrandIcon name="users" size={15} />
                <span>P-{partyCode}</span>
                {typeof partyCount === 'number' && <span>· {partyCount}</span>}
              </button>
            )}

            <button
              type="button"
              className="v62-chip"
              onClick={() => {
                sfx.click();
                onNavigate('profile');
              }}
              title={de ? 'Hex-Münzen & Spind' : 'Hex Coins & Cosmetic Locker'}
            >
              <BrandIcon name="hex" size={16} />
              <span>
                {partyCode
                  ? profile.coins.toLocaleString()
                  : `${profile.coins.toLocaleString()} ${de ? 'Münzen' : 'Hex Coins'}`}
              </span>
            </button>

            <button
              type="button"
              className="v62-chip"
              onClick={() => {
                sfx.click();
                onNavigate('profile');
              }}
              title={de ? 'Spielerprofil' : 'Player profile'}
            >
              <BrandIcon name="user" size={15} />
              <span>{profile.name}</span>
            </button>

            <div className="dropdown-wrap" ref={dropRef}>
              <button
                type="button"
                className="v62-chip"
                aria-expanded={themeOpen}
                aria-haspopup="menu"
                aria-label={de ? 'Farbpalette wählen' : 'Choose colour palette'}
                title={de ? 'Farbpalette' : 'Colour palette'}
                onClick={() => {
                  sfx.click();
                  setThemeOpen((v) => !v);
                }}
              >
                <span
                  style={{
                    width: 15,
                    height: 15,
                    borderRadius: '50%',
                    background: `linear-gradient(135deg, ${palette.bg} 45%, ${palette.accent} 45%)`,
                    border: '1px solid var(--line)',
                    flexShrink: 0,
                  }}
                />
                <span className="hide-compact">{de ? 'Farbe' : 'Palette'}</span>
                <span aria-hidden="true" style={{ opacity: 0.7 }}>
                  ▾
                </span>
              </button>

              {themeOpen && (
                <div className="dropdown-menu" role="menu" aria-label="Choose colour palette">
                  {THEME_LIST.map((t) => {
                    const bg = t.id === 'custom' ? profile.customBg : t.bg;
                    const ac = t.id === 'custom' ? profile.customAccent : t.accent;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        role="menuitem"
                        className={`dropdown-item ${profile.theme === t.id ? 'active' : ''}`}
                        onClick={() => {
                          sfx.click();
                          onSelectTheme(t.id);
                          setThemeOpen(false);
                          if (t.id === 'custom') onOpenSettings();
                        }}
                      >
                        <span
                          style={{
                            width: 18,
                            height: 18,
                            borderRadius: '50%',
                            background: `linear-gradient(135deg, ${bg} 45%, ${ac} 45%)`,
                            border: '1px solid var(--line)',
                            flexShrink: 0,
                          }}
                        />
                        <span style={{ flex: 1 }}>{t.label}</span>
                        {profile.theme === t.id && <BrandIcon name="check" size={15} />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              className="v62-chip"
              onClick={() => {
                sfx.click();
                onOpenSettings();
              }}
            >
              <BrandIcon name="settings" size={16} />
              <span>{de ? 'Optionen' : 'Options'}</span>
            </button>
          </div>
        </header>

        <main>{children}</main>
      </div>
    </div>
  );
};
