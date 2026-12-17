import React from 'react';
import {
  Home,
  Gamepad2,
  Users,
  BookOpen,
  User,
  Settings,
  Volume2,
  VolumeX,
  Coins,
  Sparkles,
} from 'lucide-react';
import type { PlayerProfile, RouteId } from '../types';
import { FRAMES } from '../data/catalog';

interface AppShellProps {
  route: RouteId;
  onNavigate: (r: RouteId) => void;
  profile: PlayerProfile;
  partyCode?: string | null;
  partyCount?: number;
  onToggleSfx: () => void;
  onOpenSettings: () => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  route,
  onNavigate,
  profile,
  partyCode,
  partyCount,
  onToggleSfx,
  onOpenSettings,
  children,
}) => {
  const frame = FRAMES.find((f) => f.id === profile.frameId) || FRAMES[0];
  const de = profile.lang === 'de';

  const navItems: { id: RouteId; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: de ? 'Start' : 'Home', icon: <Home size={16} /> },
    { id: 'games', label: de ? 'Spiele' : 'Games', icon: <Gamepad2 size={16} /> },
    { id: 'party', label: de ? 'Gruppe' : 'Party', icon: <Users size={16} /> },
    { id: 'library', label: de ? 'Pakete' : 'Library', icon: <BookOpen size={16} /> },
    { id: 'profile', label: de ? 'Profil' : 'Profile', icon: <User size={16} /> },
  ];

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div className="top-bar-inner">
          <button type="button" className="brand-btn" onClick={() => onNavigate('home')}>
            <span className="brand-hex">⬡</span>
            <span>QuizHex</span>
          </button>

          <nav className="nav-pills" aria-label="Main navigation">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`nav-pill ${route === item.id ? 'active' : ''}`}
                aria-current={route === item.id ? 'page' : undefined}
                onClick={() => onNavigate(item.id)}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="top-actions">
            {partyCode && (
              <button
                type="button"
                className="chip chip-party"
                onClick={() => onNavigate('party')}
                title="Jump back to your live party"
              >
                <Sparkles size={14} />
                <span>{partyCode}</span>
                {typeof partyCount === 'number' && <span>· {partyCount}</span>}
              </button>
            )}

            <button
              type="button"
              className="chip chip-gold"
              onClick={() => onNavigate('profile')}
              title="Hex Coins & Locker"
            >
              <Coins size={15} />
              <span>{profile.coins.toLocaleString()}</span>
            </button>

            <button
              type="button"
              className="chip"
              onClick={() => onNavigate('profile')}
              title="Your profile"
            >
              <span
                className="avatar-badge sm"
                style={{ borderColor: frame.ring, boxShadow: `0 0 10px ${frame.glow}` }}
              >
                {profile.avatar}
              </span>
              <span>{profile.name}</span>
            </button>

            <button
              type="button"
              className="icon-btn"
              onClick={onToggleSfx}
              aria-label={profile.sfxEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              title={profile.sfxEnabled ? 'Sound on' : 'Sound muted'}
            >
              {profile.sfxEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
            </button>

            <button
              type="button"
              className="icon-btn"
              onClick={onOpenSettings}
              aria-label="Open settings"
              title="Settings"
            >
              <Settings size={17} />
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">{children}</main>
    </div>
  );
};
