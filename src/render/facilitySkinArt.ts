import { Assets, Container, Graphics, Sprite, type Texture } from 'pixi.js';
import { facilitySkinPath } from '@/config/workshopArt';
import type { AmbienceMode } from '@/config/terrariumConfig';
import type { PlacedTile } from '@/engine/terrariumCalculator';
import type { FacilitySkinId } from '@/engine/bottleDecor';

const painted = new Map<string, Texture>();

export async function loadFacilitySkins(ids: readonly FacilitySkinId[]): Promise<void> {
  await Promise.allSettled(ids.flatMap(id => [1, 2, 3].map(async level => {
    const path = facilitySkinPath(id, level);
    if (!painted.has(path)) painted.set(path, await Assets.load<Texture>(path));
  })));
}

export function createFacilitySkinArt(id: FacilitySkinId, tile: PlacedTile, x: number, y: number,
  tileWidth: number, ambience: AmbienceMode): Container {
  const texture = painted.get(facilitySkinPath(id, tile.level));
  if (!texture) return createFallbackSkin(id, tile, x, y, tileWidth, ambience);
  const art = new Container();
  art.eventMode = 'none';
  art.position.set(x, y);
  art.scale.set(tileWidth / 78);
  const sprite = new Sprite(texture);
  const level = tile.level;
  // Anchor every level to the old ground contact, and cap both axes so adjacent tiles stay readable.
  const w = id === 'celadon_moon_pool' ? 34 + 6 * level : id === 'birch_dusk_bough' ? 31 + 8 * level : 27 + 3 * level;
  const h = id === 'celadon_moon_pool' ? 14 + 7 * level : 25 + 13 * level;
  sprite.anchor.set(.5, 1);
  sprite.y = id === 'celadon_moon_pool' ? 7 : 5;
  sprite.scale.set(Math.min(w / texture.width, h / texture.height));
  sprite.tint = ambience === 'rain_night' ? 0xc0dae6
    : ambience === 'dusk' && id === 'birch_dusk_bough' ? 0xffd193
    : ambience === 'night' || ambience === 'aurora_night' ? 0xcbd6ed : 0xffffff;
  art.addChild(sprite);
  if (id === 'celadon_moon_pool' && ambience === 'rain_night') {
    const sheen = new Graphics();
    const waterY = -3 - 2.5 * level;
    sheen.moveTo(-6, waterY).quadraticCurveTo(-1, waterY + 2, 4, waterY - 1)
      .stroke({ color: 0xe5ffff, alpha: .64, width: .8, cap: 'round' });
    sheen.moveTo(-2, waterY + 2).lineTo(3, waterY + 2)
      .stroke({ color: 0xbfe8ee, alpha: .45, width: .6, cap: 'round' });
    art.addChild(sheen);
  }
  return art;
}

function createFallbackSkin(id: FacilitySkinId, tile: PlacedTile, x: number, y: number,
  tileWidth: number, ambience: AmbienceMode): Graphics {
  const a = new Graphics();
  a.eventMode = 'none';
  a.position.set(x, y);
  a.scale.set(tileWidth / 78);
  const lv = tile.level;
  if (id === 'celadon_moon_pool') {
    const w = 14 + 3 * lv, h = 5 + lv, z = 5 + 2 * lv;
    a.ellipse(1, 2, w + 3, h + 2).fill({ color: 0x132c2c, alpha: 0.46 });
    a.ellipse(0, 0, w - 3, h).fill(0x396764);
    a.ellipse(0, -z + 2, w, h + 2).fill(0x557d70);
    a.ellipse(0, -z, w, h + 1).fill(0xb3d8ad).stroke({ color: 0x4d7b6e, width: 1.4 });
    a.ellipse(0, -z, w - 3, h - 1).fill(ambience === 'rain_night' ? 0x457b93 : 0x508c92)
      .stroke({ color: 0xd9e8ba, width: 0.8 });
    a.moveTo(-w + 6, -z - 1).quadraticCurveTo(0, -z + 5, w - 7, -z - 1).stroke({ color: 0xa7d8ca, width: 0.8, alpha: 0.68 });
    for (let i = 0; i < lv; i += 1) {
      a.circle(-w + 6 + i * 3.2, -z - 4 - (i % 2), 0.9).fill(0xe5e0b8);
    }
    if (ambience === 'rain_night') {
      a.ellipse(1, -z, w * 0.61, h * 0.48).stroke({ color: 0xcaf1f3, width: 0.8, alpha: 0.72 });
      a.moveTo(-5, -z - 3).quadraticCurveTo(-1, -z + 1, 6, -z - 1).stroke({ color: 0xf4ffff, width: 1.2 });
      a.moveTo(-2, -z + 1).lineTo(4, -z + 1).stroke({ color: 0xbfe2ee, width: 0.7 });
      a.circle(w * 0.32, -z - 3, 1).fill(0xd4f1ff);
    }
  } else if (id === 'firefly_paper_lantern') {
    const h = 16 + 8 * lv, w = 5.5 + lv;
    a.ellipse(0, 2, 11 + lv, 4).fill({ color: 0x312419, alpha: 0.44 });
    a.poly([-8, 0, 0, -4, 8, 0, 0, 4]).fill(0x816951).stroke({ color: 0x5d4638, width: 1 });
    a.moveTo(-1, 0).lineTo(-1, -h - 6).quadraticCurveTo(1, -h - 12, 8, -h - 10).lineTo(11, -h - 8)
      .stroke({ color: 0x6a4839, width: 2.1, cap: 'round' });
    a.moveTo(8, -h - 10).lineTo(8, -h - 5).stroke({ color: 0xefb876, width: 0.9 });
    const glow = ambience === 'day' ? 0xffdc95 : 0xffedb3;
    a.roundRect(8 - w, -h - 5, 2 * w, 12 + lv, 3).fill(glow).stroke({ color: 0xa3583f, width: 1.35 });
    a.ellipse(8, -h - 4, w - 0.3, 2).fill(0x9b5d43);
    a.ellipse(8, -h + 7 + lv, w - 0.2, 1.5).fill(0xc17d49);
    a.moveTo(7, -h - 2).quadraticCurveTo(5.8, -h + 3, 7, -h + 6).stroke({ color: 0xe8a965, width: 0.8 });
    a.moveTo(11, -h - 2).quadraticCurveTo(13, -h + 3, 11, -h + 6).stroke({ color: 0xe8a965, width: 0.8 });
    for (let i = 0; i < lv; i += 1) {
      a.circle(-8 + i * 8, -h + 9 + (i % 2) * 4, 1 + i * 0.18).fill(ambience === 'day' ? 0xc2aa54 : 0xfff29d);
    }
  } else {
    const h = 22 + lv * 10, w = 10 + lv * 3;
    a.ellipse(0, 1, w + 1, 6).fill({ color: 0x212721, alpha: 0.44 });
    a.poly([-8, 1, -2, -5, 0, -h, 4, -h + 2, 3, -4, 8, 1, 1, -1]).fill(0xe0d9bc)
      .stroke({ color: 0x6c6860, width: 1 });
    for (const [p, d] of [[0.53, -1], [0.71, 1], [0.87, -0.42]] as const) {
      a.moveTo(1, -h * p + 6).lineTo(w * d * 0.63, -h * p).lineTo(w * d, -h * p - 5)
        .stroke({ color: 0xded5bd, width: 1.65, cap: 'round' });
    }
    for (let i = 0; i < 4 + lv; i += 1) {
      a.moveTo(i % 2 ? 0.8 : -1.5, -5 - i * 4.6).lineTo(i % 2 ? 3 : 0.3, -5.4 - i * 4.6)
        .stroke({ color: 0x5f5e54, width: 0.9 });
    }
    const leaves = ambience === 'dusk' ? [0x886148, 0xc49058, 0xefc887] : [0x737e56, 0xb0a661, 0xe3cd85];
    for (let i = 0; i < 3 + lv; i += 1) {
      const p = i / (2 + lv), cx = (p - 0.5) * 2 * w;
      const cy = -h + 9 + 13 * Math.abs(p - 0.5) + (i % 2) * 3;
      a.ellipse(cx, cy + 2, 6.1 + lv, 3.4 + lv * 0.6).fill(leaves[0]);
      a.ellipse(cx - 1.4, cy, 4.5 + lv, 3.4 + lv * 0.4).fill(leaves[1]);
      a.ellipse(cx - 2.2, cy - 1.6, 2.5 + lv * 0.5, 1.4).fill(leaves[2]);
    }
    a.ellipse(4, -h + 2.8, 5.2 + lv, 3.5).fill(leaves[1]);
    a.ellipse(2.8, -h + 0.5, 4.1 + lv * 0.3, 1.9).fill(leaves[2]);
  }
  return a;
}
