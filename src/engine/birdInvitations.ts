import type { BirdPhotoActivity, BirdPoint, BirdRoutine, DuskBirdResident } from '@/engine/duskBirdResident';
import type { BottleId } from '@/engine/bottleSystem';
import type { PlacedTile } from '@/engine/terrariumCalculator';

export const BIRD_INVITATIONS = {
  deliver: { name: '拾光雀的金葉邀請', target: 'lantern', facilityLabel: '暖燈', cost: 3600,
    story: '從古木出發，把一片金葉送到你指定的暖燈旁。' },
  bathe: { name: '泉邊浴葉', target: 'spring', facilityLabel: '泉眼', cost: 2800,
    story: '從古木出發，在你指定的泉眼洗羽、拍起水花。' },
} as const;
export type BirdInviteChoice = { activity: BirdPhotoActivity; tree: BirdPoint; destination: BirdPoint };
export const birdInviteCoordinate = ({ x, y }: BirdPoint) => x + ',' + y;
const samePoint = (a: BirdPoint, b: BirdPoint) => a.x === b.x && a.y === b.y;
const point = ({ x, y }: BirdPoint) => ({ x, y });

export function birdInviteFacilities(tiles: readonly PlacedTile[], activity: BirdPhotoActivity) {
  const find = (id: PlacedTile['facilityId']) => tiles.filter(tile => tile.facilityId === id)
    .sort((a, b) => a.y - b.y || a.x - b.x).map(point);
  return { trees: find('ancient_tree'), destinations: find(BIRD_INVITATIONS[activity].target) };
}

/** A visit is a short, direct flight from a selected branch, not an empty-tile walk. */
export function planBirdInvitation(
  resident: DuskBirdResident | undefined, bottle: BottleId,
  tiles: readonly PlacedTile[], choice: BirdInviteChoice
): BirdRoutine | undefined {
  if (!resident || resident.bottle !== bottle) return;
  const { activity, tree, destination } = choice;
  const { trees, destinations } = birdInviteFacilities(tiles, activity);
  if (!trees.some(cell => samePoint(cell, tree)) || !destinations.some(cell => samePoint(cell, destination))) return;
  return {
    key: ['invitation', bottle, activity, birdInviteCoordinate(tree), birdInviteCoordinate(destination)].join(':'),
    invitation: true,
    home: point(tree), rim: false,
    stops: [
      { activity, at: point(destination), ms: activity === 'deliver' ? 3500 : 3800 },
      { activity: 'preen', at: point(tree), ms: 1100 },
    ],
  };
}

export function buyBirdInvitation(
  resident: DuskBirdResident | undefined, bottle: BottleId, tiles: readonly PlacedTile[],
  balance: number, choice: BirdInviteChoice
): { balance: number; routine: BirdRoutine } | undefined {
  const routine = planBirdInvitation(resident, bottle, tiles, choice);
  const { cost } = BIRD_INVITATIONS[choice.activity];
  if (!routine || !Number.isFinite(balance) || balance < cost) return;
  return { balance: balance - cost, routine };
}
