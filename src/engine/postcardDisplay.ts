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
export interface PostcardExhibit {
  title: string;
  cards: [string, string, string];
  materials: PostcardMaterial[];
  active: boolean;
}
export interface PostcardDisplay {
  favorites: string[];
  frames: Partial<Record<BottleId, PostcardFrame>>;
  exhibits?: Partial<Record<BottleId, PostcardExhibit>>;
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

const cleanTitle = (title: unknown) => typeof title === 'string'
  ? Array.from(title.trim()).slice(0,24).join('') || '瓶邊明信片展'
  : '瓶邊明信片展';

function readExhibitCards(input: unknown, owned: (id: string) => boolean): PostcardExhibit['cards'] | undefined {
  if (!Array.isArray(input) || input.length !== 3 || new Set(input).size !== 3 ||
      input.some(id => typeof id !== 'string' || !owned(id))) return;
  return [input[0],input[1],input[2]];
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
  const exhibits: NonNullable<PostcardDisplay['exhibits']> = {};
  for (const bottle of ['original','second'] as const) {
    if (bottle === 'second' && !hasSecond) continue;
    const ex = object(object(state.exhibits)[bottle]);
    const cards = readExhibitCards(ex.cards,owned);
    const materials = readMaterials(ex.materials);
    if (cards && materials && materials.every(({id}) => owned(id))) {
      exhibits[bottle] = {title:cleanTitle(ex.title),cards,materials,active:ex.active === true};
    }
  }
  const hasExhibits = Object.keys(exhibits).length > 0;
  return favorites.length || Object.keys(frames).length || hasExhibits
    ? {favorites,frames,...(hasExhibits ? {exhibits} : {})} : undefined;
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
  | {type: 'display'; bottle: BottleId; id?: string}
  | {type: 'craft-exhibit'; bottle: BottleId; title: string; cards: string[]; materials: PostcardMaterial[]}
  | {type: 'edit-exhibit'; bottle: BottleId; title: string; cards: string[]}
  | {type: 'hide-exhibit'; bottle: BottleId};

export function applyPostcardDisplayAction<T extends PostcardState>(save: T, action: PostcardDisplayAction): T | undefined {
  const state: PostcardDisplay = save.postcardDisplay ?? {favorites: [], frames: {}};
  const owned = (id: string) => known.has(id) && Boolean(save.unlockedPostcardIds?.includes(id));
  if (action.type === 'favorite') {
    if (!owned(action.id)) return;
    const favorites = state.favorites.includes(action.id)
      ? state.favorites.filter(id => id !== action.id) : [...state.favorites,action.id];
    return {...save, postcardDisplay:{...state, favorites}};
  }
  if (action.bottle !== 'original' && (action.bottle !== 'second' || !save.bottlePair)) return;
  const bottle = action.bottle;
  const existing = state.frames[bottle];
  const exhibit = state.exhibits?.[bottle];
  const updateExhibit = (next: PostcardExhibit) => ({...state,exhibits:{...state.exhibits,[bottle]:next}});
  if (action.type === 'hide-exhibit') {
    if (!exhibit?.active) return;
    return {...save,postcardDisplay:updateExhibit({...exhibit,active:false})};
  }
  if (action.type === 'edit-exhibit') {
    if (!exhibit) return;
    const cards = readExhibitCards(action.cards,owned);
    if (!cards) return;
    return {...save,postcardDisplay:updateExhibit({...exhibit,cards,title:cleanTitle(action.title),active:true})};
  }
  if (action.type === 'display') {
    if (!existing || (action.id !== undefined && !owned(action.id))) return;
    const display = exhibit ? updateExhibit({...exhibit,active:false}) : state;
    return {...save, postcardDisplay:{...display,frames:{...state.frames,[bottle]:{
      materials:existing.materials,...(action.id ? {displayed:action.id} : {})
    }}}};
  }
  if (action.type === 'craft' && (existing || (action.displayed !== undefined && !owned(action.displayed)))) return;
  if (action.type === 'craft-exhibit' && exhibit) return;
  const materials = readMaterials(action.materials);
  if (!materials) return;
  const available = new Map(getPostcardDuplicates(save).map(({id,count}) => [id,count]));
  if (materials.some(({id,count}) => count > (available.get(id) ?? 0))) return;
  const postcardCounts = {...save.postcardCounts};
  for (const {id,count} of materials) postcardCounts[id] -= count;
  if (action.type === 'craft-exhibit') {
    const cards = readExhibitCards(action.cards,owned);
    if (!cards) return;
    return {...save,postcardCounts,postcardDisplay:updateExhibit({
      cards,materials,active:true,title:cleanTitle(action.title)
    })};
  }
  const display = exhibit ? updateExhibit({...exhibit,active:false}) : state;
  return {...save, postcardCounts, postcardDisplay:{...display,frames:{...state.frames,[bottle]:{
    materials,...(action.displayed ? {displayed:action.displayed} : {})
  }}}};
}
