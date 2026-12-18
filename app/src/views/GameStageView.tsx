import React, { useState } from 'react';
import type { ActiveGameLaunch, MatchSummary, PlayerProfile } from '../types';
import type { V62PaletteSpec } from '../lib/artRecolor';
import { ConquestStage } from './stages/ConquestStage';
import { ArcadeStage } from './stages/ArcadeStage';
import { InteractiveStage } from './stages/InteractiveStage';
import { ClassicDailyStage } from './stages/ClassicDailyStage';
import { PodiumView } from './PodiumView';

interface GameStageViewProps {
  launch: ActiveGameLaunch;
  profile: PlayerProfile;
  palette: V62PaletteSpec;
  paletteKey: string;
  onExit: () => void;
  onReturnToParty?: () => void;
  onRematch: () => void;
  onRecordSummary: (summary: MatchSummary) => void;
  onToast: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export const GameStageView: React.FC<GameStageViewProps> = ({
  launch,
  profile,
  palette,
  paletteKey,
  onExit,
  onReturnToParty,
  onRematch,
  onRecordSummary,
  onToast,
}) => {
  const [summary, setSummary] = useState<MatchSummary | null>(null);

  const handleFinish = (result: MatchSummary) => {
    setSummary(result);
    onRecordSummary(result);
  };

  if (summary) {
    return (
      <PodiumView
        summary={summary}
        profile={profile}
        palette={palette}
        paletteKey={paletteKey}
        fromParty={!!launch.fromParty}
        onPlayAgain={onRematch}
        onReturnToParty={onReturnToParty}
        onHome={onExit}
        onToast={onToast}
      />
    );
  }

  if (launch.mode === 'conquest') {
    return (
      <ConquestStage
        launch={launch}
        profile={profile}
        onExit={onExit}
        onFinish={handleFinish}
        onToast={onToast}
      />
    );
  }

  if (launch.mode === 'interactive') {
    return (
      <InteractiveStage
        launch={launch}
        profile={profile}
        onExit={onExit}
        onFinish={handleFinish}
        onToast={onToast}
      />
    );
  }

  if (
    ['royale', 'duel', 'jackpot', 'showdown', 'auction', 'mix', 'ghost', 'tournament'].includes(
      launch.mode
    )
  ) {
    return (
      <ArcadeStage
        launch={launch}
        profile={profile}
        onExit={onExit}
        onFinish={handleFinish}
        onToast={onToast}
      />
    );
  }

  return (
    <ClassicDailyStage
      launch={launch}
      profile={profile}
      onExit={onExit}
      onFinish={handleFinish}
      onToast={onToast}
    />
  );
};
