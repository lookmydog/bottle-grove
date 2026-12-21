import { syncGrowthTiles } from '@/engine/treeGrowth';
import { normalizeCloudNest, type CloudNestSave } from '@/engine/cloudNest';
import { normalizeStoryShelf, type CardStoryShelf } from '@/engine/cardStoryBook';
import { canReadCardStory, normalizeCardStory, type CardStoryRecord } from '@/engine/cardStory';
import { normalizePostcardDisplay, type PostcardDisplay } from '@/engine/postcardDisplay';
import { normalizeTidalBottle, type TidalBottle } from '@/engine/tidalBottle';
import { normalizeSeasonalCollection, type SeasonalCollection } from '@/engine/seasonalCollection';
import { normalizeExtraMemories, type ExtraMemories } from '@/engine/extraMemories';
import { cleanWaterDesignbook, type WaterDesignbook } from '@/engine/waterDesign';
import { cleanGardenCommissions, type GardenCommissions } from '@/engine/gardenCommission';
import { cleanDuskBird, type DuskBirdResident } from '@/engine/duskBirdResident';
import { cleanMistFestival, type MistFestival } from '@/engine/mistFestival';
import { normalizeMoonshadowKeepsakes, type MoonshadowKeepsakes } from '@/engine/moonshadowKeepsake';
import { normalizeCardResonance, type CardResonance } from '@/engine/cardResonance';
import { normalizeDecor, type BottleDecor } from '@/engine/bottleDecor';
import { activeBottleId, type BottlePair } from '@/engine/bottleSystem';
import { detectHabitats } from '@/engine/habitatSystem';
import { normalizeObservations, recordObservations, type ObservationJournal } from '@/engine/observationJournal';
import {
  AmbienceMode,
  TERRARIUM_CONFIG
} from '@/config/terrariumConfig';
import {
  calculateOfflineReward,
  CardProgressState,
  OfflineRewardResult,
  PlacedTile
} from '@/engine/terrariumCalculator';

export interface GameSaveData {
  tidalBottle?: TidalBottle;
  cloudNest?: CloudNestSave;
  cardStory?: CardStoryRecord;
  cardStoryShelf?: CardStoryShelf;
  schemaVersion: number;
  savedAt: number;
  lastActiveAt: number;
  lastDailyBonusDate?: string;
  firstDiscoveryDismissed?: true;
  ambience: AmbienceMode;
  resources: {
    bioEssence: number;
  };
  tiles: PlacedTile[];
  bottlePair?: BottlePair;
  decor?: BottleDecor;
  cardResonance?: CardResonance;
  observations?: ObservationJournal;
  moonshadowKeepsakes?: MoonshadowKeepsakes;
  mistFestival?: MistFestival;
  gardenCommissions?: GardenCommissions;
  waterDesignbook?: WaterDesignbook;
  extraMemories?: ExtraMemories;
  seasonalCollection?: SeasonalCollection;
  duskBirdResident?: DuskBirdResident;
  cards: Record<string, CardProgressState>;
  unlockedBlueprintIds: string[];
  unlockedSkinIds: string[];
  unlockedPostcardIds?: string[];
  postcardCounts?: Record<string, number>;
  postcardDisplay?: PostcardDisplay;
}

interface ExportEnvelope {
  app: 'bottle-grove';
  v: number;
  checksum: string;
  payload: GameSaveData;
}

const DB_NAME = 'bottle_grove_db';
const DB_VERSION = 1;
const STORE_NAME = 'saves';
const SAVE_KEY = 'current_save';
const CURRENT_SCHEMA_VERSION = 1;

export function createInitialSaveData(now = Date.now()): GameSaveData {
  const initialCards: Record<string, CardProgressState> = {};
  for (const card of TERRARIUM_CONFIG.cards) {
    initialCards[card.id] = {
      unlocked: false,
      stars: 0,
      shards: 0,
      clicksOrEvents: 0
    };
  }

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    savedAt: now,
    lastActiveAt: now,
    ambience: 'day',
    resources: {
      bioEssence: 150
    },
    tiles: [
      { x: 3, y: 3, facilityId: 'spring', level: 1 },
      { x: 4, y: 3, facilityId: 'ancient_tree', level: 1 },
      { x: 3, y: 4, facilityId: 'sanctuary', level: 1 }
    ],
    cards: initialCards,
    unlockedBlueprintIds: [],
    unlockedSkinIds: [],
    unlockedPostcardIds: [],
    postcardCounts: {}
  };
}

function computeChecksum(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function normalizeSaveData(raw: Partial<GameSaveData>, now = Date.now()): GameSaveData {
  const base = createInitialSaveData(now);
  const mergedCards: Record<string, CardProgressState> = { ...base.cards };

  if (raw.cards && typeof raw.cards === 'object') {
    for (const [cardId, state] of Object.entries(raw.cards)) {
      if (!mergedCards[cardId]) continue;
      mergedCards[cardId] = {
        unlocked: Boolean(state?.unlocked),
        stars:
          state?.stars === 1 || state?.stars === 2 || state?.stars === 3
            ? state.stars
            : 0,
        shards: Math.max(0, Number(state?.shards ?? 0)),
        clicksOrEvents: Math.max(0, Number(state?.clicksOrEvents ?? 0)),
        firstMetAt: typeof state?.firstMetAt === 'number' ? state.firstMetAt : undefined
      };
    }
  }

  const validAmbiences: AmbienceMode[] = [
    'day',
    'dusk',
    'misty_dawn',
    'night',
    'rain_night',
    'aurora_night'
  ];
  const normalizeAmbience = (value: AmbienceMode | undefined) =>
    value && validAmbiences.includes(value) ? value : base.ambience;

  const normalizeTiles = (tiles: PlacedTile[]) =>
    syncGrowthTiles(tiles.filter(
        (t): t is PlacedTile =>
          typeof t?.x === 'number' &&
          typeof t?.y === 'number' &&
          t.x >= 0 &&
          t.x < TERRARIUM_CONFIG.gridSize &&
          t.y >= 0 &&
          t.y < TERRARIUM_CONFIG.gridSize &&
          Boolean(t?.facilityId && TERRARIUM_CONFIG.facilities[t.facilityId]) &&
          (t?.level === 1 || t?.level === 2 || t?.level === 3)
      ), now);

  const validTiles = Array.isArray(raw.tiles) ? normalizeTiles(raw.tiles) : base.tiles;
  const pair = raw.bottlePair;
  const bottlePair: BottlePair | undefined =
    (pair?.active === 'original' || pair?.active === 'second') && Array.isArray(pair.parked?.tiles)
      ? {
          active: pair.active,
          parked: {
            ambience: normalizeAmbience(pair.parked.ambience),
            tiles: normalizeTiles(pair.parked.tiles)
          }
        }
      : undefined;

  const cardResonance = normalizeCardResonance(raw.cardResonance, mergedCards, Boolean(bottlePair));
  const seasonalCollection = normalizeSeasonalCollection(raw.seasonalCollection);
  const extraMemories = normalizeExtraMemories(raw.extraMemories, Boolean(bottlePair));
  const observations = normalizeObservations(raw.observations);
  const tidalBottle = bottlePair ? normalizeTidalBottle(raw.tidalBottle) : undefined;
  const duskBirdResident = cleanDuskBird(raw.duskBirdResident, TERRARIUM_CONFIG.gridSize, Boolean(bottlePair));
  const waterDesignbook = cleanWaterDesignbook(raw.waterDesignbook, TERRARIUM_CONFIG.gridSize, Boolean(bottlePair));
  const gardenCommissions = cleanGardenCommissions(raw.gardenCommissions, TERRARIUM_CONFIG.gridSize, Boolean(bottlePair));
  const mistFestival = cleanMistFestival(raw.mistFestival, TERRARIUM_CONFIG.gridSize, Boolean(bottlePair));
  const moonshadowKeepsakes = normalizeMoonshadowKeepsakes(raw.moonshadowKeepsakes, TERRARIUM_CONFIG.gridSize, Boolean(bottlePair));
  const decor = normalizeDecor(raw.decor);
  const normalizedPostcardCounts: Record<string, number> = {};
  if (raw.postcardCounts && typeof raw.postcardCounts === 'object') {
    for (const [k, v] of Object.entries(raw.postcardCounts)) {
      if (typeof v === 'number' && v > 0) {
        normalizedPostcardCounts[k] = Math.floor(v);
      }
    }
  }

  const unlockedPostcardIds = Array.isArray(raw.unlockedPostcardIds)
    ? raw.unlockedPostcardIds.filter((id): id is string => typeof id === 'string')
    : [];
  const cardStory = canReadCardStory(mergedCards) ? normalizeCardStory(raw.cardStory) : undefined;
  const cardStoryShelf = normalizeStoryShelf(raw.cardStoryShelf, mergedCards);
  const cloudNest = normalizeCloudNest(raw.cloudNest);
  const postcardDisplay = normalizePostcardDisplay(raw.postcardDisplay, unlockedPostcardIds, Boolean(bottlePair));

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    savedAt: typeof raw.savedAt === 'number' ? raw.savedAt : now,
    lastActiveAt: typeof raw.lastActiveAt === 'number' ? raw.lastActiveAt : now,
    lastDailyBonusDate:
      typeof raw.lastDailyBonusDate === 'string' ? raw.lastDailyBonusDate : undefined,
    ambience: normalizeAmbience(raw.ambience),
    resources: {
      bioEssence: Math.max(0, Math.floor(Number(raw.resources?.bioEssence ?? base.resources.bioEssence)))
    },
    tiles: validTiles,
    ...(bottlePair ? { bottlePair } : {}),
    ...(tidalBottle ? { tidalBottle } : {}),
    ...(cloudNest ? { cloudNest } : {}),
    ...(raw.firstDiscoveryDismissed === true ? { firstDiscoveryDismissed: true as const } : {}),
    ...(observations ? { observations } : {}),
    ...(cardStory ? { cardStory } : {}),
    ...(cardStoryShelf ? { cardStoryShelf } : {}),
    ...(moonshadowKeepsakes ? { moonshadowKeepsakes } : {}),
    ...(mistFestival ? { mistFestival } : {}),
    ...(gardenCommissions ? { gardenCommissions } : {}),
    ...(waterDesignbook ? { waterDesignbook } : {}),
    ...(extraMemories ? { extraMemories } : {}),
    ...(seasonalCollection ? { seasonalCollection } : {}),
    ...(duskBirdResident ? { duskBirdResident } : {}),
    ...(cardResonance ? { cardResonance } : {}),
    ...(decor ? { decor } : {}),
    cards: mergedCards,
    unlockedBlueprintIds: Array.isArray(raw.unlockedBlueprintIds)
      ? raw.unlockedBlueprintIds.filter((id): id is string => typeof id === 'string')
      : [],
    unlockedSkinIds: Array.isArray(raw.unlockedSkinIds)
      ? raw.unlockedSkinIds.filter((id): id is string => typeof id === 'string')
      : [],
    unlockedPostcardIds,
    ...(postcardDisplay ? { postcardDisplay } : {}),
    postcardCounts: normalizedPostcardCounts
  };
}

function openSaveDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('目前瀏覽器不支援 IndexedDB'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('開啟 IndexedDB 失敗'));
  });
}

export function withVisibleObservations(save: GameSaveData, now = Date.now()): GameSaveData {
  const habitats = detectHabitats(save.tiles, save.ambience, TERRARIUM_CONFIG.gridSize);
  const observations = recordObservations(save.observations, habitats, activeBottleId(save), now);
  return observations === save.observations ? save : { ...save, observations };
}

export async function saveGameToIndexedDB(
  data: Omit<GameSaveData, 'savedAt' | 'schemaVersion'>,
  now = Date.now(),
  recordVisible = true
): Promise<GameSaveData> {
  const payload = normalizeSaveData(
    {
      ...data,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      savedAt: now,
      lastActiveAt: typeof data.lastActiveAt === 'number' ? data.lastActiveAt : now
    },
    now
  );
  const normalized = recordVisible ? withVisibleObservations(payload, now) : payload;

  const db = await openSaveDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(normalized, SAVE_KEY);

    tx.oncomplete = () => {
      db.close();
      resolve(normalized);
    };
    tx.onabort = tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('寫入 IndexedDB 存檔失敗'));
    };
  });
}

export async function loadGameFromIndexedDB(now = Date.now()): Promise<GameSaveData> {
  const db = await openSaveDatabase();

  const rawData = await new Promise<GameSaveData | undefined>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(SAVE_KEY);

    req.onsuccess = () => resolve(req.result as GameSaveData | undefined);
    req.onerror = () => reject(req.error ?? new Error('讀取 IndexedDB 存檔失敗'));
  });

  db.close();

  if (!rawData) {
    return saveGameToIndexedDB(createInitialSaveData(now), now);
  }

  return normalizeSaveData(rawData, now);
}

export function previewOfflineReward(
  save: GameSaveData,
  now = Date.now(),
  extraFlatBePerMin = 0
): OfflineRewardResult {
  const result = calculateOfflineReward({
    lastActiveAt: save.lastActiveAt,
    now,
    tiles: save.tiles,
    cardsState: save.cards,
    extraFlatBePerMin
  });
  // A purchased empty bottle has no habitat to produce an offline reward.
  return save.tiles.length === 0 ? { ...result, bePerMinute: 0, rewardBe: 0 } : result;
}

export async function claimOfflineReward(
  save: GameSaveData,
  offlineResult: OfflineRewardResult,
  now = Date.now()
): Promise<GameSaveData> {
  const nextSave: GameSaveData = {
    ...save,
    lastActiveAt: now,
    resources: {
      ...save.resources,
      bioEssence: save.resources.bioEssence + offlineResult.rewardBe
    }
  };

  return saveGameToIndexedDB(nextSave, now);
}

export function exportSaveToBase64(save: GameSaveData): string {
  const normalized = normalizeSaveData(save);
  const jsonString = JSON.stringify(normalized);
  const checksum = computeChecksum(jsonString);

  const envelope: ExportEnvelope = {
    app: 'bottle-grove',
    v: CURRENT_SCHEMA_VERSION,
    checksum,
    payload: normalized
  };

  const bytes = new TextEncoder().encode(JSON.stringify(envelope));
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export const MAX_BACKUP_CHARS = 2_000_000;

/** Verification and preview never write to IndexedDB. A commit requires a separate action. */
export function verifySaveBackup(base64Code: string, now = Date.now()): GameSaveData {
  if (base64Code.length > MAX_BACKUP_CHARS) throw new Error('檔案太大，請選擇瓶中微森匯出的備份。');
  const cleaned = base64Code.trim();
  if (!cleaned) {
    throw new Error('存檔碼為空');
  }

  let decodedJson = '';
  try {
    const binary = atob(cleaned);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    decodedJson = new TextDecoder().decode(bytes);
  } catch {
    throw new Error('無效的 Base64 存檔碼格式');
  }

  let envelope: ExportEnvelope;
  try {
    envelope = JSON.parse(decodedJson) as ExportEnvelope;
  } catch {
    throw new Error('存檔讀不完整，可能是存檔碼被截斷。請改用原始備份檔。');
  }

  if (envelope?.app !== 'bottle-grove' || !envelope.payload || typeof envelope.payload !== 'object' ||
      Array.isArray(envelope.payload) || typeof envelope.checksum !== 'string') {
    throw new Error('存檔標頭不符或缺少校驗資訊');
  }

  const normalizedPayload = normalizeSaveData(envelope.payload, now);
  const expectedChecksum = computeChecksum(JSON.stringify(normalizedPayload));
  const rawPayloadChecksum = computeChecksum(JSON.stringify(envelope.payload));

  if (envelope.checksum !== expectedChecksum && envelope.checksum !== rawPayloadChecksum) {
    throw new Error('存檔校驗碼不符，資料可能已損毀或遭到修改');
  }

  if (envelope.v !== CURRENT_SCHEMA_VERSION) {
    throw new Error('這個備份版本不相容，請先更新遊戲。');
  }

  return normalizedPayload;
}

export function restoreVerifiedSave(save: GameSaveData, now = Date.now()): Promise<GameSaveData> {
  return saveGameToIndexedDB({ ...save, lastActiveAt: now }, now);
}

export function summarizeSaveBackup(save: GameSaveData) {
  const second = save.bottlePair?.active === 'second';
  return {
    savedAt: save.savedAt,
    balance: save.resources.bioEssence,
    originalTiles: second ? save.bottlePair!.parked.tiles.length : save.tiles.length,
    secondTiles: save.bottlePair ? (second ? save.tiles.length : save.bottlePair.parked.tiles.length) : null,
    ...(save.tidalBottle ? { tidalTiles: save.tidalBottle.tiles.length, tidalDiscoveries: save.tidalBottle.discoveries?.length ?? 0 } : {}),
    ...(save.seasonalCollection ? { seasonalFrames: save.seasonalCollection.owned.length } : {}),
    cards: Object.values(save.cards).filter(card => card.unlocked).length,
    postcards: new Set(save.unlockedPostcardIds ?? []).size,
    photos: save.decor?.cards.length ?? 0
  };
}
