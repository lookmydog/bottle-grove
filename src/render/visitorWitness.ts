export const VISITOR_WITNESS_MS = 400;

/** Only consecutive visible time counts; tabs, overlays, or one clipped frame reset the witness. */
export function nextVisitorWitnessMs(
  previous: number, deltaMs: number, watching: boolean, time: number, onscreen: boolean
): number {
  if (!watching || time < 2450 || time > 3950 || !onscreen) return 0;
  return previous + Math.max(0, Math.min(50, deltaMs));
}

/** Convert the clear DOM strip to a target in Pixi coordinates (e.g. iOS safe areas). */
export function gardenFocusScreenY(
  canvas: { top: number; bottom: number; height: number },
  band: { top: number; bottom: number },
  screenHeight: number
): number {
  const top = Math.max(canvas.top, band.top);
  const bottom = Math.min(canvas.bottom, band.bottom);
  return canvas.height > 0 && bottom > top
    ? ((top + bottom) / 2 - canvas.top) * screenHeight / canvas.height
    : screenHeight * .62;
}
