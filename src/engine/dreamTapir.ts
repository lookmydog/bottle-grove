import type { AmbienceMode } from '../config/terrariumConfig';
import type { PlacedTile } from './terrariumCalculator';

export type DreamTapirStage = 'first' | 'dream';
export type DreamTapirSpot = { x: number; y: number };

/** Prefer a cottage close to the center so the visitor can be found on mobile. A full grid is fine. */
export function planDreamTapir(
  tiles: readonly PlacedTile[], ambience: AmbienceMode, size: number
): DreamTapirSpot | undefined {
  if (ambience !== 'night') return;
  const center = (size - 1) / 2;
  const distance = ({ x, y }: DreamTapirSpot) => Math.abs(x - center) + Math.abs(y - center);
  const spot = tiles.filter(t => t.facilityId === 'sanctuary' && Number.isInteger(t.x) && Number.isInteger(t.y)
      && t.x >= 0 && t.y >= 0 && t.x < size && t.y < size)
    .sort((a, b) => distance(a) - distance(b) || a.y - b.y || a.x - b.x)[0];
  return spot && { x: spot.x, y: spot.y };
}

export const DREAM_TAPIR_WITNESS_MS = 400;
export const DREAM_TAPIR_MIST_START_MS = 550;
export const DREAM_TAPIR_MIST_CAPTURE_MS = 2250;
export const DREAM_TAPIR_MIST_END_MS = 3200;
export const DREAM_TAPIR_MIST_LOOP_MS = 4900;

export function dreamTapirTimestep(ms: number): number {
  return Number.isFinite(ms) ? Math.max(0, Math.min(50, ms)) : 0;
}

export function dreamTapirWitness(previous: number, elapsedMs: number, visible: boolean): number {
  return visible ? previous + dreamTapirTimestep(elapsedMs) : 0;
}

/** Time comes only from the painted viewport. Separate Quiet entries replay the ritual. */
export class DreamTapirVisit {
  private wasQuiet = false;
  private reportedFirst = false;
  private reportedDream = false;
  private firstWitness = 0;
  private dreamWitness = 0;
  private age = 0;
  private eligible = false;

  get phase(): number { return this.age % DREAM_TAPIR_MIST_LOOP_MS; }
  get dreaming(): boolean { return this.eligible && this.age > 0; }

  resetScene(): void {
    this.wasQuiet = this.eligible = this.reportedFirst = this.reportedDream = false;
    this.age = this.firstWitness = this.dreamWitness = 0;
  }

  advance(deltaMs: number, active: boolean, seen: boolean, quiet: boolean, alreadySeen: boolean): DreamTapirStage | undefined {
    const dt = dreamTapirTimestep(deltaMs);
    if (!quiet && this.wasQuiet) {
      this.eligible = this.reportedDream = false;
      this.age = this.dreamWitness = 0;
    }
    if (quiet && active && !this.wasQuiet) this.eligible = alreadySeen;
    this.wasQuiet = quiet && active;
    if (!active) return;
    if (this.eligible && !seen) {
      this.age = this.dreamWitness = 0;
    } else if (this.eligible) {
      this.age += dt;
    }

    this.firstWitness = dreamTapirWitness(this.firstWitness, dt, seen && !alreadySeen);
    if (!this.reportedFirst && this.firstWitness >= DREAM_TAPIR_WITNESS_MS) {
      this.reportedFirst = true;
      return 'first';
    }
    this.dreamWitness = dreamTapirWitness(this.dreamWitness, dt, seen && alreadySeen && this.eligible &&
      this.phase >= DREAM_TAPIR_MIST_CAPTURE_MS && this.phase <= DREAM_TAPIR_MIST_END_MS);
    if (!this.reportedDream && this.dreamWitness >= DREAM_TAPIR_WITNESS_MS) {
      this.reportedDream = true;
      return 'dream';
    }
  }
}
