export interface GroundCell { x: number; y: number }

/** Same centers as the drawn diamonds; sprites always sit above this flat hit plane. */
export function boardPointToCell(
  x: number, y: number, tileWidth: number, tileHeight: number, size: number
): GroundCell | null {
  const u = x / (tileWidth / 2);
  const v = y / (tileHeight / 2);
  const gx = Math.floor((u + v) / 2 + 0.5);
  const gy = Math.floor((v - u) / 2 + 0.5);
  if (gx < 0 || gy < 0 || gx >= size || gy >= size) return null;
  return { x: gx, y: gy };
}

export function layoutArtOpacity(facility: string, level: number, editing: boolean, selected: boolean): number {
  if (!editing) return 1;
  if (facility === 'ancient_tree') return selected ? 0.63 : level === 1 ? 0.56 : 0.35;
  if (facility === 'sanctuary') return selected ? 0.72 : level === 1 ? 0.58 : 0.36;
  if (facility === 'bp_hollow_oak_lodge') return selected ? 0.72 : 0.4;
  if (facility === 'lantern' && level === 3) return selected ? 0.88 : 0.69;
  return selected ? 1 : 0.84;
}
