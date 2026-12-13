import { Assets, Rectangle, Sprite, Texture } from 'pixi.js';
import type { AmbienceMode } from '@/config/terrariumConfig';
import type { PlacedTile } from '@/engine/terrariumCalculator';

export const FACILITY_ART_PATH = '/art/facilities/grove-facilities-v1.webp';
const W = 160, H = 176;
const rows: Readonly<Partial<Record<PlacedTile['facilityId'], number>>> = {
  spring: 0, ancient_tree: 1, lantern: 2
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
  textures ??= Assets.load<Texture>(FACILITY_ART_PATH).then(atlas => {
    if (atlas.width !== W * 3 || atlas.height !== H * 3) throw new Error('Unexpected facility art dimensions.');
    return Array.from({ length: 9 }, (_, index) => new Texture({
      source: atlas.source,
      frame: new Rectangle(W * (index % 3), H * Math.floor(index / 3), W, H)
    }));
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
  if (!textures || row === undefined) return;
  const sprite = new Sprite(textures[3 * row + tile.level - 1]);
  sprite.anchor.set(0.5, 1);
  sprite.position.set(x, y + tileHeight * 0.42);
  sprite.scale.set(tileWidth / 128);
  sprite.tint = color[ambience];
  sprite.eventMode = 'none';
  return sprite;
}
