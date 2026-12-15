type Point = { x: number; y: number };

export const FROG_SHELTER_ARRIVAL_MS = 1540;

/** A brief look at the spring, two hops, then a quiet landing under the eave. */
export function frogShelterPose(from: Point, to: Point, elapsedMs: number) {
  const t = Math.max(0, elapsedMs);
  const first = Math.max(0, Math.min(1, (t - 460) / 420));
  const second = Math.max(0, Math.min(1, (t - 1030) / 510));
  const progress = first * 0.48 + second * 0.52;
  const lift = 15 * 4 * first * (1 - first) + 22 * 4 * second * (1 - second);
  const landing = Math.max(0, 1 - Math.abs(t - FROG_SHELTER_ARRIVAL_MS) / 160);
  return {
    x: from.x + (to.x - from.x) * progress,
    y: from.y + (to.y - from.y) * progress - lift,
    scaleX: 1 + landing * 0.14,
    scaleY: 1 + lift / 105 - landing * 0.17,
    arrived: t >= FROG_SHELTER_ARRIVAL_MS,
  };
}
