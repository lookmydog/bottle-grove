import { AmbienceMode, EnvironmentStats } from '@/config/terrariumConfig';
import { countUnlockedCards } from '@/engine/cardSystem';
import { CardProgressState } from '@/engine/terrariumCalculator';

export const ALL_AMBIENCE_MODES: AmbienceMode[] = [
  'day',
  'dusk',
  'misty_dawn',
  'night',
  'rain_night',
  'aurora_night'
];

export function getUnlockedAmbiences(
  cardsState: Record<string, CardProgressState>,
  envStats: EnvironmentStats
): {
  unlocked: AmbienceMode[];
  lockedHints: Partial<Record<AmbienceMode, string>>;
} {
  const unlockedCount = countUnlockedCards(cardsState);
  const floraMoistureSum = envStats.verdure + envStats.moisture;

  const unlocked: AmbienceMode[] = ['day', 'dusk', 'night', 'rain_night'];
  const lockedHints: Partial<Record<AmbienceMode, string>> = {};

  if (unlockedCount >= 6 || floraMoistureSum >= 45) {
    unlocked.push('misty_dawn');
  } else {
    lockedHints.misty_dawn = `解鎖 6 張記憶卡或（綠意+水氣）達 45（目前 ${unlockedCount} 張 / ${floraMoistureSum}）`;
  }

  if (
    unlockedCount >= 12 ||
    Boolean(cardsState.aurora_dancer_spirit?.unlocked) ||
    cardsState.nightfall_guardian?.stars === 3
  ) {
    unlocked.push('aurora_night');
  } else {
    lockedHints.aurora_night = `解鎖 12 張記憶卡或喚醒極光舞者（目前 ${unlockedCount}/12 張）`;
  }

  return { unlocked, lockedHints };
}
