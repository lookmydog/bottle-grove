import { TERRARIUM_CONFIG, type CardAlbumDefinition } from '@/config/terrariumConfig';

export const BONUS_ALBUM_ID = 'album_bonus';
export type CardAlbumTabId = CardAlbumDefinition['id'] | typeof BONUS_ALBUM_ID;

export const BONUS_CARD_HABITATS: Readonly<Record<string, string>> = {
  nine_tailed_fox: '原瓶／第二瓶 · 暮色黃昏',
  fenrir: '原瓶／第二瓶 · 星夜靜謐／極光夜空',
  dream_tapir: '原瓶／第二瓶 · 星夜靜謐',
  qingluan: '雲巢瓶 · 局部雨後',
  luoji: '潮汐瓶 · 潮痕石與潮水池旁',
};

const albums: readonly CardAlbumDefinition[] = TERRARIUM_CONFIG.albums;
const mainIds = new Set(albums.flatMap(album => album.cardIds));
const bonusIds = [...new Set(albums.flatMap(album => album.bonusCardIds ?? []))].filter(id => !mainIds.has(id));

export function isCardAlbumTabId(id: string): id is CardAlbumTabId {
  return id === BONUS_ALBUM_ID || albums.some(album => album.id === id);
}

export function cardAlbumTab(id: CardAlbumTabId) {
  if (id === BONUS_ALBUM_ID) return { cardIds: bonusIds, reward: undefined };
  const album = albums.find(album => album.id === id) ?? albums[0];
  return { cardIds: album.cardIds, reward: album.completionReward };
}
