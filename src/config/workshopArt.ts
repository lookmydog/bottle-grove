import type { FacilitySkinId } from '@/engine/bottleDecor';

export function facilitySkinPath(id: FacilitySkinId, level: number): string {
  const frame = Math.max(1, Math.min(3, Math.round(level)));
  return `/art/facilities/skins/${id}-${frame}.webp`;
}

export const STRIDER_SPRITE_PATH = '/art/visitors/rain-duet-strider.webp';
