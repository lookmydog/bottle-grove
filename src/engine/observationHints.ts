import type { AmbienceMode } from '@/config/terrariumConfig';
import type { PlacedTile } from '@/engine/terrariumCalculator';
import { eligiblePuddles } from './afterRain.ts';
import { readyJournalStudyHints } from './journalStudies.ts';
import { detectHabitats } from './habitatSystem.ts';
import { planMossSnail } from './mossSnail.ts';
import { GARDEN_VISITOR_NOTES, planGardenVisitor } from './gardenVisitors.ts';
import { planSkyVisitor } from './skyVisitors.ts';
import type { ObservationKind } from '@/engine/observationJournal';

/** Only offer a shortcut when the actual scene rules accept this layout. */
export function readyObservationHints(
  tiles: readonly PlacedTile[], ambience: AmbienceMode, size: number
): Partial<Record<ObservationKind, string>> {
  const hints: Partial<Record<ObservationKind, string>> = readyJournalStudyHints(tiles, ambience, size);
  if (ambience !== 'rain_night') {
    const rain = detectHabitats(tiles, 'rain_night', size);
    const ready = '這瓶的位置對了，試試切到「雨夜微光」。';
    for (const scene of rain) {
      hints[scene.kind] = ready;
      if (scene.walk) hints.moonshadow_walk = ready;
      if (scene.walk?.home) hints.moonshadow_home = ready + ' 等牠散完步再回家。';
    }
  }

  const puddles = eligiblePuddles(tiles, size);
  const next = ambience === 'rain_night'
    ? '位置對了，現在直接切到「晨光日間」。'
    : '位置對了，先切到「雨夜微光」，再直接切回「晨光日間」。';
  if (puddles.length) hints.after_rain_reflection = next;
  if (puddles.some(p => p.lanternLit)) hints.dewdrop_deer = next + ' 切換後多等幾秒。';

  if (ambience !== 'misty_dawn' && planMossSnail(tiles, 'misty_dawn', size)) hints.moss_snail = '位置對了，試試「霧靄晨曦」。';
  if (ambience !== 'dusk' && planSkyVisitor(tiles, 'dusk', size)) hints.dusk_bird = '位置對了，試試「暮色黃昏」。';
  if (ambience !== 'aurora_night' && planSkyVisitor(tiles, 'aurora_night', size)) hints.aurora_ray = '位置對了，試試「極光夜空」。';
  for (const note of GARDEN_VISITOR_NOTES) {
    if (planGardenVisitor(tiles, note.mode, size)?.kind === note.kind) {
      hints[note.kind] = ambience === note.mode
        ? '擺法和天氣都對了。關上手札，留在瓶景看幾秒。'
        : '位置對了，試試切到「' + note.weather + '」。';
    }
  }
  return hints;
}
