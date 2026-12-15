import type { TidalDiscoveryId } from '@/engine/tidalBottle';

export type PaintedTidalVisitor = Exclude<TidalDiscoveryId,'eel'>;
const fallback: Record<PaintedTidalVisitor,string> = {
  hermit:'🦀',jelly:'🪼',snail:'🐚',egret:'🪶',star:'⭐',fox:'🦊',moth:'🦋',
  seahorse:'♞',ray:'◇',squid:'🦑',moon:'🦌',
};

export function tidalVisitorUrl(id:PaintedTidalVisitor):string {
  return `/art/visitors/tidal-${id}.webp`;
}

/** Current sightings, not the player's collected history, determine board occupants. */
export function tidalVisitorMarkup(sightings: readonly TidalDiscoveryId[]):string {
  const ids=sightings.filter((id):id is PaintedTidalVisitor=>id!=='eel');
  if (!ids.length) return '';
  return '<span class="bg-tidal-creatures" aria-hidden="true">' + ids.map(id =>
    '<span class="bg-tidal-creature" data-tidal-species="' + id + '">' +
    '<img data-tidal-creature-art alt="" draggable="false" src="' + tidalVisitorUrl(id) + '">' +
    '<span class="bg-tidal-creature-fallback" hidden>' + fallback[id] + '</span></span>'
  ).join('') + '</span>';
}
