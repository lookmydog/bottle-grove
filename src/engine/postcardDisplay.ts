import { POSTCARD_CATALOG, type SaveWithPostcards } from './postcardSystem.ts';
import type { BottleId } from './bottleSystem.ts';

export const POSTCARD_FRAME_COST = 3;
const known = new Set(POSTCARD_CATALOG.map(card => card.id));
const repeatable = POSTCARD_CATALOG.filter(card => !card.field);
const repeatableIds = new Set(repeatable.map(card => card.id));

export interface PostcardMaterial {
  id: string;
  count: number;
}
export interface PostcardFrame {
  materials: PostcardMaterial[];
  displayed?: string;
}
export interface PostcardDisplay {
  favorites: string[];
  frames: Partial<Record<BottleId, PostcardFrame>>;
}

type PostcardState = Pick<SaveWithPostcards, 'unlockedPostcardIds' | 'postcardCounts' | 'postcardDisplay' | 'bottlePair'>;
const object = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' ? value as Record<string, unknown> : {};

function readMaterials(input: unknown): PostcardMaterial[] | undefined {
  if (!Array.isArray(input) || input.length > POSTCARD_FRAME_COST) return;
  const seen = new Set<string>();
  const output: PostcardMaterial[] = [];
  for (const raw of input) {
    const {id, count} = object(raw);
    if (typeof id !== 'string' || !repeatableIds.has(id) || seen.has(id) ||
        typeof count !== 'number' || !Number.isInteger(count) || count < 1 || count > POSTCARD_FRAME_COST) return;
    seen.add(id);
    output.push({id, count});
  }
  if (output.reduce((total, {count}) => total + count, 0) !== POSTCARD_FRAME_COST) return;
  return output;
}

export function normalizePostcardDisplay(input: unknown, unlocked: readonly string[], hasSecond: boolean): PostcardDisplay | undefined {
  const state = object(input);
  const owned = (id: unknown): id is string => typeof id === 'string' && known.has(id) && unlocked.includes(id);
  const favorites = Array.isArray(state.favorites) ? [...new Set(state.favorites.filter(owned))] : [];
  const frames: PostcardDisplay['frames'] = {};
  for (const bottle of ['original','second'] as const) {
    if (bottle === 'second' && !hasSecond) continue;
    const frame = object(object(state.frames)[bottle]);
    const materials = readMaterials(frame.materials);
    if (!materials || materials.some(({id}) => !owned(id))) continue;
    frames[bottle] = {materials, ...(owned(frame.displayed) ? {displayed: frame.displayed} : {})};
  }
  return favorites.length || Object.keys(frames).length ? {favorites, frames} : undefined;
}

export function getPostcardDuplicates(save: PostcardState): PostcardMaterial[] {
  const unlocked = new Set(save.unlockedPostcardIds);
  return repeatable.flatMap(({id}) => {
    const count = Math.max(0, Math.floor(save.postcardCounts?.[id] ?? 0) - 1);
    return unlocked.has(id) && count > 0 && Number.isFinite(count) ? [{id, count}] : [];
  });
}

export function suggestPostcardMaterials(save: PostcardState): PostcardMaterial[] {
  let remaining = POSTCARD_FRAME_COST;
  const selected: PostcardMaterial[] = [];
  for (const {id,count} of getPostcardDuplicates(save).sort((a,b) => b.count-a.count)) {
    if (!remaining) break;
    const take = Math.min(count, remaining);
    selected.push({id, count:take});
    remaining -= take;
  }
  return remaining ? [] : selected;
}

export type PostcardDisplayAction =
  | {type: 'favorite'; id: string}
  | {type: 'craft'; bottle: BottleId; materials: PostcardMaterial[]; displayed?: string}
  | {type: 'display'; bottle: BottleId; id?: string};

export function applyPostcardDisplayAction<T extends PostcardState>(save: T, action: PostcardDisplayAction): T | undefined {
  const state = save.postcardDisplay ?? {favorites: [], frames: {}};
  const owned = (id: string) => known.has(id) && Boolean(save.unlockedPostcardIds?.includes(id));
  if (action.type === 'favorite') {
    if (!owned(action.id)) return;
    const favorites = state.favorites.includes(action.id)
      ? state.favorites.filter(id => id !== action.id) : [...state.favorites,action.id];
    return {...save, postcardDisplay:{...state, favorites}};
  }
  if (action.bottle !== 'original' && (action.bottle !== 'second' || !save.bottlePair)) return;
  const existing = state.frames[action.bottle];
  if (action.type === 'display') {
    if (!existing || (action.id !== undefined && !owned(action.id))) return;
    return {...save, postcardDisplay:{...state, frames:{...state.frames,[action.bottle]:{
      materials:existing.materials,...(action.id ? {displayed:action.id} : {})
    }}}};
  }
  if (existing || (action.displayed !== undefined && !owned(action.displayed))) return;
  const materials = readMaterials(action.materials);
  if (!materials) return;
  const available = new Map(getPostcardDuplicates(save).map(({id,count}) => [id,count]));
  if (materials.some(({id,count}) => count > (available.get(id) ?? 0))) return;
  const postcardCounts = {...save.postcardCounts};
  for (const {id,count} of materials) postcardCounts[id] -= count;
  return {...save, postcardCounts, postcardDisplay:{...state, frames:{...state.frames,[action.bottle]:{
    materials,...(action.displayed ? {displayed:action.displayed} : {})
  }}}};
}
