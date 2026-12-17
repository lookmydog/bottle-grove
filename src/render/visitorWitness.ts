export const VISITOR_WITNESS_MS = 400;

/** Only consecutive visible time counts; tabs, overlays, or one clipped frame reset the witness. */
export function nextVisitorWitnessMs(
  previous: number, deltaMs: number, watching: boolean, time: number, onscreen: boolean
): number {
  if (!watching || time < 2450 || time > 3950 || !onscreen) return 0;
  return previous + Math.max(0, Math.min(50, deltaMs));
}
