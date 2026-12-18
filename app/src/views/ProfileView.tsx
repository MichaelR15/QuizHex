import React, { useEffect, useState } from 'react';
import type { PlayerProfile, ServerAccountStatus } from '../types';
import { ThemedArt, type V62PaletteSpec } from '../lib/artRecolor';
import { AVATAR_BADGE_MAP, COSMETIC_LOCKER_ITEMS } from '../data/catalog';
import { experienceApi } from '../lib/apiClient';
import { BrandIcon } from '../components/BrandIcon';
import { sfx } from '../lib/sfx';

interface ProfileViewProps {
  profile: PlayerProfile;
  accountStatus: ServerAccountStatus;
  palette: V62PaletteSpec;
  paletteKey: string;
  onUpdateProfile: (patch: Partial<PlayerProfile>) => void;
  onToast: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

const RANK_LADDER = [
  { name: 'Recruit', deName: 'Rekrut', minXp: 0 },
  { name: 'Bronze Scout', deName: 'Bronze-Späher', minXp: 250 },
  { name: 'Silver Tactician', deName: 'Silber-Taktiker', minXp: 600 },
  { name: 'Gold Champion', deName: 'Gold-Champion', minXp: 1200 },
  { name: 'Platinum Monarch', deName: 'Platin-Monarch', minXp: 2200 },
  { name: 'Hex Legend', deName: 'Hex-Legende', minXp: 4000 },
];

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  accountStatus,
  palette,
  paletteKey,
  onUpdateProfile,
  onToast,
}) => {
  const de = profile.lang === 'de';
  const [subTab, setSubTab] = useState<'locker' | 'leaderboard' | 'career'>('locker');
  const [period, setPeriod] = useState<'all' | 'daily' | 'rated' | 'season'>('all');
  const [leaders, setLeaders] = useState<any[]>([]);
  const [loadingLeaders, setLoadingLeaders] = useState(false);

  const today = new Date().toISOString().slice(0, 10);
  const canClaimDaily = profile.lastDailyClaimDate !== today;

  useEffect(() => {
    if (subTab !== 'leaderboard') return;
    setLoadingLeaders(true);
    experienceApi
      .leaderboard(period)
      .then((res) => setLeaders(res.rows || []))
      .catch(() => setLeaders([]))
      .finally(() => setLoadingLeaders(false));
  }, [subTab, period]);

  const currentRank =
    [...RANK_LADDER].reverse().find((r) => profile.xp >= r.minXp) || RANK_LADDER[0];
  const level = Math.floor(profile.xp / 200) + 1;
  const levelProgressPct = Math.round(((profile.xp % 200) / 200) * 100);
  const overallAccuracy =
    profile.totalAnswered > 0
      ? Math.round((profile.totalCorrect / profile.totalAnswered) * 100)
      : 0;

  const badgeSpec = AVATAR_BADGE_MAP[profile.avatarCosmeticId] || AVATAR_BADGE_MAP['avatar-hex'];
  const equippedFrame =
    COSMETIC_LOCKER_ITEMS.find((i) => i.id === profile.frameId) || COSMETIC_LOCKER_ITEMS[5];

  const handleClaimDailyCoins = () => {
    if (!canClaimDaily) return;
    sfx.coin();
    onUpdateProfile({
      coins: profile.coins + 25,
      dailyStreak: profile.dailyStreak + 1,
      lastDailyClaimDate: today,
    });
    onToast(de ? '+25 Hex Coins Tagesbonus eingesammelt!' : 'Claimed +25 Hex Coins daily chest!', 'success');
  };

  const handleBuyOrEquip = (itemId: string) => {
    const item = COSMETIC_LOCKER_ITEMS.find((i) => i.id === itemId);
    if (!item) return;
    const owned = profile.ownedCosmetics.includes(item.id);
    if (owned) {
      sfx.click();
      if (item.slot === 'avatar') {
        const sp = AVATAR_BADGE_MAP[item.id] || AVATAR_BADGE_MAP['avatar-hex'];
        onUpdateProfile({ avatarCosmeticId: item.id, avatar: sp.serverEmoji });
      } else if (item.slot === 'frame') {
        onUpdateProfile({ frameId: item.id });
      } else {
        onUpdateProfile({ victoryId: item.id });
      }
      onToast(`${de ? 'Ausgerüstet:' : 'Equipped'} ${de ? item.deName : item.name}!`, 'success');
      return;
    }

    const cost = item.cost ?? 0;
    if (profile.coins < cost) {
      onToast(
        de
          ? `Noch ${cost - profile.coins} Hex Coins nötig — spiele eine Runde!`
          : `Need ${cost - profile.coins} more Hex Coins — play a quick match!`,
        'info'
      );
      return;
    }

    sfx.coin();
    const patch: Partial<PlayerProfile> = {
      coins: profile.coins - cost,
      ownedCosmetics: [...profile.ownedCosmetics, item.id],
    };
    if (item.slot === 'avatar') {
      const sp = AVATAR_BADGE_MAP[item.id] || AVATAR_BADGE_MAP['avatar-hex'];
      patch.avatarCosmeticId = item.id;
      patch.avatar = sp.serverEmoji;
    } else if (item.slot === 'frame') {
      patch.frameId = item.id;
    } else {
      patch.victoryId = item.id;
    }
    onUpdateProfile(patch);
    onToast(`${de ? 'Freigeschaltet:' : 'Unlocked & equipped'} ${de ? item.deName : item.name}!`, 'success');
  };

  return (
    <div style={{ display: 'grid', gap: 22 }}>
      {/* Top Player Identity & Daily Chest Hero */}
      <section className="card" style={{ display: 'grid', gap: 18 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1.3fr) minmax(240px, 0.7fr)',
            gap: 20,
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
            <div
              className="avatar-badge lg"
              style={{
                border: equippedFrame.ring || '3px solid var(--green)',
                background: 'var(--soft)',
              }}
            >
              <BrandIcon name={badgeSpec.icon} size={30} />
            </div>

            <div style={{ flex: 1, minWidth: 200, display: 'grid', gap: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span className="kicker">
                  {de ? 'STUFE' : 'LEVEL'} {level} · {(de ? currentRank.deName : currentRank.name).toUpperCase()}
                </span>
                <span className="voter-chip">
                  <BrandIcon name="hex" size={13} />
                  <span>
                    {profile.coins.toLocaleString()} {de ? 'Hex-Münzen' : 'Hex Coins'}
                  </span>
                </span>
              </div>

              <h1 style={{ fontSize: '1.85rem' }}>{profile.name}</h1>

              <div className="timer-track" style={{ maxWidth: 320, height: 9 }}>
                <div
                  className="timer-fill"
                  style={{ width: `${levelProgressPct}%`, background: 'var(--green)' }}
                />
              </div>
              <span className="muted" style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                {profile.xp} XP · {200 - (profile.xp % 200)} XP {de ? 'bis zum nächsten Level' : 'to next level'}
              </span>
            </div>
          </div>

          {/* Daily Hex Coin Chest + Discord Sync */}
          <div
            className="card"
            style={{
              background: 'var(--soft)',
              padding: 15,
              display: 'grid',
              gap: 10,
            }}
          >
            <button
              type="button"
              className={`btn ${canClaimDaily ? 'btn-gold' : 'btn-secondary'} btn-sweep`}
              disabled={!canClaimDaily}
              onClick={handleClaimDailyCoins}
            >
              <BrandIcon name="hex" size={16} />
              <span>
                {canClaimDaily
                  ? de
                    ? '+25 Tages-Münzen abholen!'
                    : 'Claim +25 Daily Hex Coins!'
                  : de
                    ? 'Tagesbonus heute abgeholt ✓'
                    : 'Daily Chest Claimed Today ✓'}
              </span>
            </button>

            {accountStatus.signedIn ? (
              <div className="muted" style={{ fontSize: '0.8rem', textAlign: 'center', fontWeight: 700 }}>
                Discord synced as {accountStatus.displayName}
              </div>
            ) : accountStatus.configured ? (
              <a
                href="/api/auth/login"
                className="btn btn-secondary btn-sm"
                style={{ textDecoration: 'none' }}
              >
                <BrandIcon name="user" size={14} />
                <span>{de ? 'Mit Discord synchronisieren' : 'Sync Cloud Profile with Discord'}</span>
              </a>
            ) : (
              <div className="muted" style={{ fontSize: '0.78rem', textAlign: 'center', fontWeight: 650 }}>
                {de
                  ? 'Lokales Tischprofil aktiv (Münzen & Kosmetik werden automatisch gespeichert).'
                  : 'Local Tabletop Profile active — coins, stats & cosmetics save automatically.'}
              </div>
            )}
          </div>
        </div>

        {/* Sub-navigation */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {(
            [
              ['locker', de ? 'Shop & Spind' : 'Cosmetic Shop & Locker', 'gem'],
              ['career', de ? 'Karriere & Genauigkeit' : 'Career & Accuracy', 'medal'],
              ['leaderboard', de ? 'Bestenlisten' : 'Global & Daily Leaderboards', 'trophy'],
            ] as const
          ).map(([id, label, icon]) => (
            <button
              key={id}
              type="button"
              className={`btn btn-sm ${subTab === id ? 'btn-accent' : 'btn-secondary'}`}
              onClick={() => {
                sfx.click();
                setSubTab(id);
              }}
            >
              <BrandIcon name={icon} size={15} />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* ── TAB 1: BLOOKET-STYLE COLLECTIBLE SHOP & LOCKER ── */}
      {subTab === 'locker' && (
        <div style={{ display: 'grid', gap: 18 }}>
          <div className="grid-2">
            <div className="card" style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
              <div className="v62-art-box" style={{ width: 92, height: 92, padding: 8 }}>
                <ThemedArt kind="shop" palette={palette} paletteKey={paletteKey} alt="Hex Shop" />
              </div>
              <div>
                <div className="kicker">{de ? 'IM SPIEL VERDIENT · NIE VERKAUFT' : 'EARNED IN-GAME · NEVER SOLD'}</div>
                <h3 style={{ fontSize: '1.22rem' }}>{de ? 'Hex-Münzen-Shop' : 'Hex Coin Cosmetic Shop'}</h3>
                <p className="muted" style={{ fontSize: '0.84rem' }}>
                  {de
                    ? 'Verdiene Münzen in jedem Spielmodus und schalte Embleme, Rahmen und Siegeseffekte frei.'
                    : 'Earn Hex Coins from every match and daily chest to unlock emblems, frames, and podium effects.'}
                </p>
              </div>
            </div>

            <div className="card" style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
              <div className="v62-art-box" style={{ width: 92, height: 92, padding: 8 }}>
                <ThemedArt kind="locker" palette={palette} paletteKey={paletteKey} alt="Locker" />
              </div>
              <div>
                <div className="kicker">
                  {profile.ownedCosmetics.length}{' '}
                  {de ? 'GEGENSTÄNDE FREIGESCHALTET' : 'ITEMS UNLOCKED'}
                </div>
                <h3 style={{ fontSize: '1.22rem' }}>{de ? 'Dein Spind' : 'Your Cosmetic Locker'}</h3>
                <p className="muted" style={{ fontSize: '0.84rem' }}>
                  {de
                    ? 'Klicke auf freigeschaltete Gegenstände, um sie sofort am Spieltisch auszurüsten.'
                    : 'Click any unlocked collectible below to equip it across lobbies, chat, and podiums.'}
                </p>
              </div>
            </div>
          </div>

          <div className="grid-4">
            {COSMETIC_LOCKER_ITEMS.map((item) => {
              const owned = profile.ownedCosmetics.includes(item.id);
              const equipped =
                profile.avatarCosmeticId === item.id ||
                profile.frameId === item.id ||
                profile.victoryId === item.id;
              return (
                <article
                  key={item.id}
                  className={`v62-game-card ${equipped ? 'featured' : ''}`}
                  style={{ padding: 15 }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="kicker" style={{ fontSize: '0.68rem' }}>
                      {de
                        ? item.slot === 'avatar'
                          ? 'EMBLEM'
                          : item.slot === 'frame'
                            ? 'RAHMEN'
                            : 'SIEGESEFFEKT'
                        : item.slot.toUpperCase()}
                    </span>
                    <span className="voter-chip">
                      {owned
                        ? equipped
                          ? de
                            ? 'AKTIV'
                            : 'EQUIPPED'
                          : de
                            ? 'BESITZ'
                            : 'OWNED'
                        : `${item.cost} ${de ? 'Münzen' : 'Coins'}`}
                    </span>
                  </div>

                  <div
                    style={{
                      height: 76,
                      borderRadius: 13,
                      background: 'var(--soft)',
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    <div
                      className="avatar-badge"
                      style={{
                        border: item.ring || '2px solid var(--line)',
                      }}
                    >
                      <BrandIcon
                        name={
                          (item.badgeIcon as any) ||
                          (item.slot === 'frame' ? 'shield' : 'sparkle')
                        }
                        size={20}
                      />
                    </div>
                  </div>

                  <h3 style={{ fontSize: '1.05rem' }}>{de ? item.deName : item.name}</h3>

                  <button
                    type="button"
                    disabled={equipped}
                    className={`btn btn-sm ${owned ? 'btn-secondary' : 'btn-accent'} btn-sweep`}
                    onClick={() => handleBuyOrEquip(item.id)}
                  >
                    {equipped
                      ? de
                        ? 'Aktiv ✓'
                        : 'Equipped ✓'
                      : owned
                        ? de
                          ? 'Ausrüsten'
                          : 'Equip'
                        : `${de ? 'Freischalten' : 'Unlock'} (${item.cost})`}
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* ── TAB 2: CAREER STATS & WORKING ACCURACY TREND CHART ── */}
      {subTab === 'career' && (
        <div className="grid-2">
          <section className="card" style={{ display: 'grid', gap: 14 }}>
            <div className="kicker">{de ? 'SPIELSTATISTIK' : 'CAREER PERFORMANCE'}</div>
            <div className="grid-2">
              {[
                [de ? 'Gespielte Runden' : 'Matches Played', profile.gamesPlayed],
                [de ? 'Siege' : 'Victories', profile.wins],
                [de ? 'Richtige Antworten' : 'Correct Answers', profile.totalCorrect],
                [de ? 'Trefferquote' : 'Accuracy Rate', `${overallAccuracy}%`],
              ].map(([lbl, val]) => (
                <div
                  key={String(lbl)}
                  style={{
                    padding: 14,
                    borderRadius: 14,
                    background: 'var(--soft)',
                    border: '1px solid var(--line)',
                  }}
                >
                  <div className="muted" style={{ fontSize: '0.8rem', fontWeight: 750 }}>
                    {lbl}
                  </div>
                  <strong style={{ fontSize: '1.55rem', fontFamily: 'Fredoka, sans-serif' }}>
                    {val}
                  </strong>
                </div>
              ))}
            </div>
          </section>

          <section className="card" style={{ display: 'grid', gap: 14 }}>
            <div className="kicker">{de ? 'GENAUIGKEITS-VERLAUF' : 'RECENT MATCH ACCURACY TREND'}</div>
            <div
              style={{
                height: 165,
                borderRadius: 14,
                background: 'var(--soft)',
                border: '1px solid var(--line)',
                padding: '16px 14px 10px',
                display: 'flex',
                alignItems: 'flex-end',
                gap: 10,
              }}
            >
              {(profile.recentAccuracy.length ? profile.recentAccuracy : [65, 72, 80, 78, 90]).map(
                (pct, i) => (
                  <div
                    key={i}
                    style={{
                      flex: 1,
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'flex-end',
                      alignItems: 'center',
                      gap: 5,
                    }}
                  >
                    <span style={{ fontSize: '0.72rem', fontWeight: 800 }}>{pct}%</span>
                    <div
                      style={{
                        width: '100%',
                        maxWidth: 42,
                        height: `${Math.max(12, pct)}%`,
                        borderRadius: '8px 8px 4px 4px',
                        background: 'var(--green)',
                      }}
                    />
                  </div>
                )
              )}
            </div>
          </section>
        </div>
      )}

      {/* ── TAB 3: GLOBAL & DAILY LEADERBOARDS ── */}
      {subTab === 'leaderboard' && (
        <section className="card" style={{ display: 'grid', gap: 14 }}>
          <div className="section-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div className="v62-art-box" style={{ width: 62, height: 62, padding: 5 }}>
                <ThemedArt kind="trophy" palette={palette} paletteKey={paletteKey} alt="Leaderboards" />
              </div>
              <div>
                <div className="kicker">{de ? 'GEPRÜFTE RANGLISTEN' : 'VERIFIED RANKINGS'}</div>
                <h2 style={{ fontSize: '1.4rem' }}>{de ? 'Bestenliste' : 'QuizHex Leaderboards'}</h2>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {(
                [
                  ['all', de ? 'Gesamtpunkte' : 'All-Time Points'],
                  ['daily', de ? 'Heute (Daily)' : 'Today’s Daily'],
                  ['rated', de ? 'Elo-Wertung' : 'Rated Elo'],
                  ['season', de ? 'Saison' : 'This Season'],
                ] as const
              ).map(([pId, pLbl]) => (
                <button
                  key={pId}
                  type="button"
                  className={`v62-chip ${period === pId ? 'party-live' : ''}`}
                  onClick={() => setPeriod(pId)}
                >
                  {pLbl}
                </button>
              ))}
            </div>
          </div>

          {loadingLeaders ? (
            <p className="muted">{de ? 'Lade Rangliste…' : 'Loading standings…'}</p>
          ) : leaders.length === 0 ? (
            <p className="muted">
              {de ? 'Noch keine öffentlichen Einträge für diesen Zeitraum.' : 'No public ranked entries for this period yet.'}
            </p>
          ) : (
            <div style={{ display: 'grid', gap: 8 }}>
              {leaders.map((row, idx) => (
                <div
                  key={row.id || idx}
                  style={{
                    padding: '11px 15px',
                    borderRadius: 13,
                    background: idx === 0 ? 'color-mix(in srgb, var(--spark) 22%, var(--white))' : 'var(--soft)',
                    border: '1px solid var(--line)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <strong style={{ width: 28, fontFamily: 'Fredoka, sans-serif', fontSize: '1.1rem' }}>
                      #{idx + 1}
                    </strong>
                    <div>
                      <div style={{ fontWeight: 800 }}>
                        {row.name} {row.country ? `· ${row.country}` : ''}
                      </div>
                      <div className="muted" style={{ fontSize: '0.78rem' }}>
                        {row.wins} {de ? 'Siege' : 'wins'} / {row.games} {de ? 'Spiele' : 'games'}
                      </div>
                    </div>
                  </div>
                  <strong style={{ fontSize: '1.12rem', color: 'var(--green)' }}>
                    {Number(row.score).toLocaleString()}{' '}
                    {period === 'daily' ? '/ 10' : period === 'rated' || period === 'season' ? 'Elo' : 'pts'}
                  </strong>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
