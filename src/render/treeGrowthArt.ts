import { Container, Graphics } from 'pixi.js';
import type { AmbienceMode } from '@/config/terrariumConfig';
import type { PlacedTile } from '@/engine/terrariumCalculator';
import { GROWTH_KEYS, growthAmounts, type GrowthSide } from '@/engine/treeGrowth';

const signs: Record<GrowthSide, [number, number]> = {
  north: [1, -1], east: [1, 1], south: [-1, 1], west: [-1, -1]
};
// Uneven stippled marks and translucent overlapping strokes blend into the painted sprite.
const xMarks = [0, 0.47, -0.31, 0.81, 0.21, -0.55, 1.06, -0.14, 0.59, -0.73, 0.32, 0.96];
const yMarks = [0, -0.36, 0.23, 0.31, -0.72, -0.09, -0.22, 0.56, 0.77, -0.46, 0.17, -0.57];

export function drawTreeGrowth(tile: PlacedTile, x: number, y: number, w: number, h: number,
    ambience: AmbienceMode, now: number): Container | undefined {
  if (!tile.treeGrowth) return;
  const amounts = growthAmounts(tile.treeGrowth, now);
  const root = new Container();
  root.eventMode = 'none';
  const night = ['dusk', 'night', 'rain_night', 'aurora_night'].includes(ambience);
  for (const kind of GROWTH_KEYS) {
    const trail = amounts[kind];
    if (!trail) continue;
    const moss = kind === 'moss', active = tile.treeGrowth.target === kind;
    const strength = active ? Math.max(0.24, trail.amount) : trail.amount;
    const [sx, sy] = signs[trail.side];
    const cx = x + sx * w * (moss ? 0.15 : 0.18);
    const cy = y + (moss ? h * (0.13 + 0.095 * sy) : -w * (0.33 + tile.level * 0.12) + sy * h * 0.13);
    const g = new Graphics();
    const extent = 0.52 + 0.48 * strength;
    if (moss) {
      g.ellipse(cx, cy, w * 0.19 * extent, h * 0.19 * extent)
        .fill({ color: night ? 0x365b47 : 0x56764a, alpha: 0.38 * strength });
      g.ellipse(cx + sx * w * 0.045, cy - h * 0.025, w * 0.145 * extent, h * 0.12 * extent)
        .fill({ color: 0x83a05c, alpha: 0.30 * strength });
    } else if (night) {
      for (let a = 3; a >= 1; a--) g.ellipse(cx, cy, w * (0.105 + 0.034 * a) * extent, h * (0.09 + 0.04 * a) * extent)
        .fill({ color: 0xefab53, alpha: (0.24 - a * 0.047) * strength });
    }
    for (let i = 0; i < Math.ceil(12 * strength); i++) {
      const px = cx + sx * w * 0.16 * xMarks[i] * extent;
      const py = cy + h * (moss ? 0.14 : 0.26) * yMarks[i] * extent;
      const r = w * (0.012 + (i % 3) * 0.004);
      const colors = moss ? [0x94b16e, 0x648d56, 0xb3c48a] : [0xffe0a1, 0xe9a451, 0xf9c878];
      g.ellipse(px, py, r * (moss ? 1.6 : 1), r * (moss ? 0.72 : 1.22))
        .fill({ color: colors[i % 3], alpha: active ? 0.88 : 0.85 * strength });
      if (i % 3 === 0 && ((!moss && night) || (moss && ambience === 'rain_night'))) {
        g.circle(px - r * 0.21, py - r * 0.44, r * 0.36)
          .fill({ color: moss ? 0xd8f5ef : 0xfff1ce, alpha: 0.85 * (active ? 1 : strength) });
      }
    }
    root.addChild(g);
  }
  return root.children.length ? root : undefined;
}
