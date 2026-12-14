/** A damped surface highlight, in local coordinates. Purely visual; it never adjusts tide level. */
export type TidalRipple = { start: number; x: number; y: number; strength: number; kind: 'tap' | 'shake' };
export const TIDAL_RIPPLE_MS = 1550;

const band = (d: number, a: number): number => {
  if (Math.abs(d) >= 0.31) return 0;
  const envelope = Math.max(0, 1 - (d / 0.31) ** 2) ** 2;
  const phase = d * 58 + a;
  return envelope * (0.78 * Math.sin(phase) + 0.22 * Math.sin(phase * 0.54 - 0.9));
};

/** Negative values darken the trough; positive values catch light on the crest. */
export function rippleLight(
  pulse: TidalRipple, x: number, y: number, ageMs: number, pool: boolean, reduced: boolean
): number {
  if (ageMs < 0 || ageMs >= TIDAL_RIPPLE_MS || (pool && pulse.kind === 'tap')) return 0;
  const elapsed = ageMs / 1000;
  const fade = (1 - ageMs / TIDAL_RIPPLE_MS) ** 1.48 * Math.min(1, 0.2 + elapsed * 14);
  const t = reduced ? 0.15 : elapsed;
  if (pulse.kind === 'tap') {
    const distance = Math.hypot(x - 0.58, (y - 0.69) * 1.08);
    // Ripple runs away from the impact. A late, smaller echo bends back at the edge.
    const outgoing = band(distance - t * 0.86, -0.5);
    const echo = t > 0.43 ? 0.28 * band(1.19 - distance - t * 0.86, -0.9) : 0;
    return (outgoing + echo) * fade * pulse.strength;
  }
  const length = Math.hypot(pulse.x, pulse.y) || 1;
  const dx = length === 1 && !pulse.x && !pulse.y ? 0.7 : pulse.x / length;
  const dy = length === 1 && !pulse.x && !pulse.y ? -0.7 : pulse.y / length;
  const longitudinal = (x - 0.5) * dx + (y - 0.5) * dy;
  const across = (x - 0.48) * -dy + (y - 0.5) * dx;
  const distance = (longitudinal + 0.58) + 0.20 * across * across;
  const travel = t * (pool ? 1.54 : 1.12);
  const incoming = band(distance - travel, across * 2.3);
  const reflected = travel > 0.63 ? -0.38 * band(1.52 - distance - travel, across * 1.9) : 0;
  return (incoming + reflected) * fade * pulse.strength;
}
