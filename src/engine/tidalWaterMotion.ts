/** Small, transient visual displacement. This module has no access to the bottle or its save. */
export type MotionVector = { x: number; y: number; z: number };
type VectorSample = Partial<Record<keyof MotionVector, number | null>> | null;
export type WaterWave = { x: number; y: number; amount: number };
const quiet: WaterWave = { x: 0, y: 0, amount: 0 };
const limit = (value: number, magnitude: number) => Math.max(-magnitude, Math.min(magnitude, value));
const valid = (axis: number | null | undefined): axis is number => typeof axis === 'number' && Number.isFinite(axis);

const vector = (value: VectorSample | undefined): MotionVector | undefined => {
  if (!value || ![value.x, value.y, value.z].some(valid)) return;
  const get = (n: number | null | undefined) => valid(n) ? limit(n, 40) : 0;
  return { x: get(value.x), y: get(value.y), z: get(value.z) };
};

export class TidalWaterMotion {
  private gravity?: MotionVector;
  private lastImpulse = -Infinity;
  private impulse?: { x: number; y: number; amount: number; start: number };
  private tapSide = 1;

  reset(): void {
    this.gravity = undefined;
    this.lastImpulse = -Infinity;
    this.impulse = undefined;
  }

  sample(linear: VectorSample | undefined, combined: VectorSample | undefined, now: number, angle = 0): { available: boolean; wave: boolean } {
    const acceleration = vector(linear);
    const withGravity = vector(combined);
    let gravityChange: MotionVector | undefined;
    if (withGravity) {
      const g = this.gravity ?? withGravity;
      const x = withGravity.x - g.x, y = withGravity.y - g.y, z = withGravity.z - g.z;
      this.gravity = { x: g.x + x * 0.16, y: g.y + y * 0.16, z: g.z + z * 0.16 };
      gravityChange = { x: x * 0.60, y: y * 0.60, z: z * 0.60 };
    }
    const magnitude = (v?: MotionVector) => v ? Math.hypot(v.x, v.y, v.z) : 0;
    const chosen = magnitude(acceleration) >= magnitude(gravityChange) ? acceleration ?? gravityChange : gravityChange;
    const strength = magnitude(chosen);
    if (!chosen || !Number.isFinite(now) || strength < 0.23 || now - this.lastImpulse < 95) {
      return { available: Boolean(acceleration || withGravity), wave: false };
    }
    const radians = Number.isFinite(angle) ? angle * Math.PI / 180 : 0;
    const x = chosen.x * Math.cos(radians) + chosen.y * Math.sin(radians);
    const y = -chosen.x * Math.sin(radians) + chosen.y * Math.cos(radians);
    const vertical = Math.hypot(x, y) < Math.abs(chosen.z) * 0.5 ? chosen.z * 0.48 : 0;
    this.start(limit(x * 2.8, 4.2), limit((-y + vertical) * 2.8, 3.4),
      Math.max(0.22, Math.min(0.68, 0.18 + strength * 0.16)), now);
    return { available: true, wave: true };
  }

  tap(now: number): void {
    this.tapSide *= -1;
    this.start(this.tapSide * 2.9, -1.6, 0.54, now);
  }

  private start(x: number, y: number, amount: number, now: number): void {
    this.lastImpulse = now;
    this.impulse = { x, y, amount, start: now };
  }

  frame(now: number): WaterWave {
    if (!this.impulse) return quiet;
    const elapsed = Math.max(0, now - this.impulse.start);
    if (elapsed > 1240) {
      this.impulse = undefined;
      return quiet;
    }
    const decay = Math.exp(-elapsed / 420);
    const phase = Math.cos(elapsed / 125) * decay;
    return {
      x: this.impulse.x * phase,
      y: this.impulse.y * phase,
      amount: this.impulse.amount * decay,
    };
  }
}
