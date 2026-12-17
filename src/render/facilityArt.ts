import { Assets, Rectangle, Sprite, Texture } from 'pixi.js';
import type { AmbienceMode } from '@/config/terrariumConfig';
import type { PlacedTile } from '@/engine/terrariumCalculator';

export const FACILITY_ART_PATH = '/art/facilities/grove-facilities-v2.webp';
const GREENHOUSE_ART_PATH = '/art/facilities/greenhouse-lv2.webp';
const W = 160, H = 176;
const rows: Readonly<Partial<Record<PlacedTile['facilityId'], number>>> = {
  spring: 0, ancient_tree: 1, lantern: 2, sanctuary: 3
};
// Blueprints have one appearance regardless of level recorded in an older save.
const fixedFrames: Readonly<Partial<Record<PlacedTile['facilityId'], number>>> = {
  bp_glowshroom_cluster: 12, bp_hollow_oak_lodge: 13
};
const color: Record<AmbienceMode, number> = {
  day: 0xffffff,
  dusk: 0xe9daca,
  misty_dawn: 0xe2eee4,
  night: 0xb6c5dd,
  rain_night: 0xadc8dc,
  aurora_night: 0xc2cee6
};

let textures: Promise<Texture[]> | undefined;
export function loadFacilityArt(): Promise<Texture[]> {
  textures ??= Promise.all([
    Assets.load<Texture>(FACILITY_ART_PATH),
    Assets.load<Texture>(GREENHOUSE_ART_PATH).catch(() => undefined)
  ]).then(([atlas, greenhouse]) => {
    if (atlas.width !== W * 3 || atlas.height !== H * 5) throw new Error('Unexpected facility art dimensions.');
    const frames = Array.from({ length: 14 }, (_, index) => new Texture({
      source: atlas.source,
      frame: new Rectangle(W * (index % 3), H * Math.floor(index / 3), W, H)
    }));
    // A separate small frame leaves every existing facility and blueprint asset untouched.
    if (greenhouse?.width === W && greenhouse.height === H) frames[3 * rows.sanctuary! + 1] = greenhouse;
    return frames;
  }).catch(err => {
    textures = undefined;
    throw err;
  });
  return textures;
}

export function createFacilitySprite(
  textures: readonly Texture[] | undefined, tile: PlacedTile,
  x: number, y: number, tileWidth: number, tileHeight: number, ambience: AmbienceMode
): Sprite | undefined {
  const row = rows[tile.facilityId];
  const frame = fixedFrames[tile.facilityId] ?? (row === undefined ? undefined : 3 * row + tile.level - 1);
  if (frame === undefined || !textures?.[frame]) return;
  const sprite = new Sprite(textures[frame]);
  sprite.anchor.set(0.5, 1);
  sprite.position.set(x, y + tileHeight * 0.42);
  sprite.scale.set(tileWidth / 128);
  sprite.tint = color[ambience];
  sprite.eventMode = 'none';
  return sprite;
}
