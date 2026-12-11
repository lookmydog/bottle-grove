import { aggregateCardAndAlbumModifiers } from '@/engine/terrariumCalculator';
import { GameSaveData } from '@/storage/saveStorage';

export function getLocalDateKey(ts = Date.now()): string {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function applyDailyLoginBonus(
  save: GameSaveData,
  now = Date.now()
): { grantedBe: number; updatedSave: GameSaveData } {
  const todayKey = getLocalDateKey(now);
  const lastClaimKey = (save as GameSaveData & { lastDailyBonusDate?: string }).lastDailyBonusDate;

  if (lastClaimKey === todayKey) {
    return { grantedBe: 0, updatedSave: save };
  }

  const modifiers = aggregateCardAndAlbumModifiers(save.cards);
  const bonusBe = modifiers.dailyLoginBonusBe;

  const updatedSave = {
    ...save,
    lastDailyBonusDate: todayKey,
    resources: {
      ...save.resources,
      bioEssence: save.resources.bioEssence + bonusBe
    }
  } as GameSaveData & { lastDailyBonusDate?: string };

  return { grantedBe: bonusBe, updatedSave };
}
