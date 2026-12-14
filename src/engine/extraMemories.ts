import type { BottleId } from '@/engine/bottleSystem';
import type { BirdPhotoActivity } from '@/engine/duskBirdResident';
import type { ObservationJournal } from '@/engine/observationJournal';

export interface ExtraMemories {
  bird?: Partial<Record<BirdPhotoActivity, true>>;
  deerBottles?: Partial<Record<BottleId, true>>;
}
const record = (value: unknown) => value && typeof value === 'object' && !Array.isArray(value)
  ? value as Record<string, unknown> : undefined;

export function normalizeExtraMemories(raw: unknown, hasSecond: boolean): ExtraMemories | undefined {
  const own = record(raw), photos = record(own?.bird), bottles = record(own?.deerBottles);
  const bird: ExtraMemories['bird'] = {};
  const deerBottles: ExtraMemories['deerBottles'] = {};
  if (photos?.deliver === true) bird.deliver = true;
  if (photos?.bathe === true) bird.bathe = true;
  if (bottles?.original === true) deerBottles.original = true;
  if (hasSecond && bottles?.second === true) deerBottles.second = true;
  return Object.keys(bird).length || Object.keys(deerBottles).length
    ? { ...(Object.keys(bird).length ? { bird } : {}), ...(Object.keys(deerBottles).length ? { deerBottles } : {}) } : undefined;
}

export function recordExtraPhoto(data: ExtraMemories | undefined, moment: BirdPhotoActivity): ExtraMemories {
  if (data?.bird?.[moment]) return data;
  return { ...data, bird: { ...data?.bird, [moment]: true } };
}

export function extraMemoryProgress(data: ExtraMemories | undefined, observations: ObservationJournal | undefined) {
  const deliver = data?.bird?.deliver === true;
  const bathe = data?.bird?.bathe === true;
  return { deliver, bathe, bird: deliver && bathe, deer: Boolean(observations?.dewdrop_deer) };
}

export function setDeerMemoryInBottle(data: ExtraMemories | undefined, observations: ObservationJournal | undefined,
  bottle: BottleId, hasSecond: boolean, equipped: boolean): ExtraMemories | undefined {
  if (!extraMemoryProgress(data, observations).deer || (bottle === 'second' && !hasSecond)) return;
  const deerBottles = { ...data?.deerBottles };
  if (equipped) deerBottles[bottle] = true;
  else delete deerBottles[bottle];
  return { ...data, deerBottles };
}
