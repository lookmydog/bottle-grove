import type { AmbienceMode } from '@/config/terrariumConfig';
import type { PlacedTile } from '@/engine/terrariumCalculator';

export const JOURNAL_STUDIES = [
  {
    kind: 'fern_scroll', ambience: 'day', weather: '晨光日間', title: '蕨芽展卷', icon: '🌿',
    clue: '樹影下有片葉子，早晨和傍晚的形狀不太一樣。',
    hint: '讓古木旁同時貼著泉眼和生態小屋。切到「晨光日間」，看樹根旁的新芽。',
    sighting: '蕨芽順著一圈露珠慢慢展開，才露出最裡面那片還嫩的葉。',
    anchor: 'ancient_tree', match: 'mix', neighbors: ['spring', 'sanctuary'], color: '#89e59e',
    motif: 'M18 28 Q3 25 7 12 Q10 3 20 6 Q28 8 25 17 Q21 23 16 18 Q12 13 19 11 M18 28 Q26 23 28 17'
  },
  {
    kind: 'sun_dial', ambience: 'day', weather: '晨光日間', title: '泉畔日影', icon: '🪨',
    clue: '太陽沒有移動，屋簷下的指針卻往前走了一格。',
    hint: '讓生態小屋的相對兩側各貼一座泉眼，切到「晨光日間」。',
    sighting: '屋簷投下一根細長的影，兩座泉的反光把它照成一支日晷。',
    anchor: 'sanctuary', match: 'opposite', neighbors: ['spring'], color: '#ffdf9c',
    motif: 'M3 23 Q16 10 29 23 Q17 30 3 23 Z M16 23 L19 6 L23 22 M9 23 L12 21 M23 24 L26 22'
  },
  {
    kind: 'reed_pearls', ambience: 'misty_dawn', weather: '霧靄晨曦', title: '霧弦露珠', icon: '💎',
    clue: '霧裡有一串透明珠子，沒聽見落地的聲音。',
    hint: '讓泉眼的相對兩側各貼一棵古木，切到「霧靄晨曦」。',
    sighting: '從兩棵古木垂下的蛛絲在泉上相遇，露珠像一串被霧撥響的琴弦。',
    anchor: 'spring', match: 'opposite', neighbors: ['ancient_tree'], color: '#abf0ea',
    motif: 'M2 10 Q16 30 30 10 M2 16 Q16 35 30 16 M9 17 L9 21 M16 21 L16 26 M23 17 L23 21'
  },
  {
    kind: 'spore_parasol', ambience: 'misty_dawn', weather: '霧靄晨曦', title: '菌傘上的霧信', icon: '🍄',
    clue: '看起來像霧從蘑菇上掉落，其實那些小點都在往上飛。',
    hint: '讓發光蘑菇叢旁同時貼著古木和生態小屋，切到「霧靄晨曦」。',
    sighting: '蘑菇傘抖落幾粒金綠色孢子，風把它們繞成一封沒有字的信。',
    anchor: 'bp_glowshroom_cluster', match: 'mix', neighbors: ['ancient_tree', 'sanctuary'], color: '#c9ed9f',
    motif: 'M5 19 Q6 7 16 7 Q26 7 27 19 Z M14 19 L13 28 H19 L18 19 M4 8 L6 5 M25 6 L28 3 M16 4 V1'
  },
  {
    kind: 'ember_seed', ambience: 'dusk', weather: '暮色黃昏', title: '晚風送種', icon: '🍂',
    clue: '黃昏時，小屋旁飛過一粒會轉圈的火星。',
    hint: '在生態小屋旁同時放古木和暖燈，切到「暮色黃昏」。',
    sighting: '雙翅種子打著旋落在屋前，被暖燈照得像一顆小小的火星。',
    anchor: 'sanctuary', match: 'mix', neighbors: ['ancient_tree', 'lantern'], color: '#ffc078',
    motif: 'M16 22 Q4 21 3 8 Q13 8 17 18 Q22 9 29 9 Q27 20 17 22 L15 29 M10 13 L17 22 L24 14'
  },
  {
    kind: 'lantern_bridge', ambience: 'dusk', weather: '暮色黃昏', title: '暮光織橋', icon: '🧵',
    clue: '兩盞燈明明隔著一棵樹，中間卻連起了一道光。',
    hint: '讓古木的相對兩側各貼一盞暖燈，切到「暮色黃昏」。',
    sighting: '暮光勾出樹枝間一縷細絲，兩盞燈各照亮它的一端。',
    anchor: 'ancient_tree', match: 'opposite', neighbors: ['lantern'], color: '#ffcc88',
    motif: 'M3 24 Q16 3 29 24 M3 24 V28 M29 24 V28 M8 16 L9 21 M16 12 V18 M24 16 L23 21'
  },
  {
    kind: 'rain_eave', ambience: 'rain_night', weather: '雨夜微光', title: '屋簷滴答', icon: '☔',
    clue: '雨是亂的，但小屋底下有兩個聲音總是輪流響。',
    hint: '讓生態小屋旁同時貼著泉眼和暖燈，切到「雨夜微光」。',
    sighting: '屋簷先落一滴，泉裡再回一聲；暖燈把兩圈水紋照成一金一藍。',
    anchor: 'sanctuary', match: 'mix', neighbors: ['spring', 'lantern'], color: '#80dff6',
    motif: 'M3 13 L16 4 L29 13 Z M10 16 C2 25 16 26 10 16 Z M22 19 C14 28 28 29 22 19 Z'
  },
  {
    kind: 'rain_cups', ambience: 'rain_night', weather: '雨夜微光', title: '雨盞接力', icon: '💦',
    clue: '原以為雨水會留在草尖，沒想到它往兩邊跑了。',
    hint: '讓泉眼旁同時貼著發光蘑菇叢和暖燈，切到「雨夜微光」。',
    sighting: '蘑菇傘把雨分成兩串，一串落泉，一串亮在燈沿。',
    anchor: 'spring', match: 'mix', neighbors: ['bp_glowshroom_cluster', 'lantern'], color: '#8dbdff',
    motif: 'M4 11 Q16 1 28 11 Q22 17 16 11 Q10 17 4 11 Z M8 15 L5 23 M16 15 V25 M24 15 L27 23 M9 28 H23'
  },
  {
    kind: 'night_insect', ambience: 'night', weather: '星夜靜謐', title: '夜窗尋香', icon: '🦋',
    clue: '一片像花瓣的東西繞窗兩回，第三回才停下。',
    hint: '讓古木樹洞屋旁同時貼著發光蘑菇叢和暖燈，切到「星夜靜謐」。',
    sighting: '夜蛾循著菌香停在樹洞門邊，翅粉像窗上沒擦掉的星星。',
    anchor: 'bp_hollow_oak_lodge', match: 'mix', neighbors: ['bp_glowshroom_cluster', 'lantern'], color: '#cab9ff',
    motif: 'M16 12 C4 1 2 11 7 16 C1 25 12 29 16 18 C20 29 31 25 25 16 C30 11 28 1 16 12 Z M16 9 V25'
  },
  {
    kind: 'star_windows', ambience: 'night', weather: '星夜靜謐', title: '三窗數星', icon: '⭐',
    clue: '窗格裡的星星比天上的少，但屋裡的人好像正好數到第三顆。',
    hint: '讓暖燈的相對兩側各貼一間生態小屋，切到「星夜靜謐」。',
    sighting: '暖燈的光在兩扇小窗之間回亮，三束燈影排成一條小星座。',
    anchor: 'lantern', match: 'opposite', neighbors: ['sanctuary'], color: '#f9d59a',
    motif: 'M4 17 H11 V27 H4 Z M13 7 H20 V17 H13 Z M22 16 H29 V26 H22 Z M7 17 L16 10 L25 18'
  },
  {
    kind: 'aurora_halo', ambience: 'aurora_night', weather: '極光夜空', title: '極光梳泉', icon: '🌈',
    clue: '天上的光落到泉邊，像有誰用梳子整理它。',
    hint: '讓泉眼旁同時貼著古木、暖燈和生態小屋，切到「極光夜空」。',
    sighting: '極光在泉面折成三條線：泉是藍的、樹影是綠的，最後一線沿暖燈變成淡金色。',
    anchor: 'spring', match: 'mix', neighbors: ['ancient_tree', 'lantern', 'sanctuary'], color: '#99efe2',
    motif: 'M3 19 Q10 4 17 15 Q22 23 29 9 M3 23 Q10 8 17 19 Q22 27 29 13 M3 27 Q10 12 17 23 Q22 31 29 17'
  },
] as const;

type Study = typeof JOURNAL_STUDIES[number];
export type JournalStudyKind = Study['kind'];
export type JournalStudyScene = { kind: JournalStudyKind; x: number; y: number; color: string };

const directions = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
const coord = (x: number, y: number) => `${x},${y}`;

function matchingSites(tiles: readonly PlacedTile[], gridSize: number): Array<{ study: Study; at: PlacedTile }> {
  const valid = tiles.filter(tile => tile.x >= 0 && tile.y >= 0 && tile.x < gridSize && tile.y < gridSize);
  const lookup = new Map(valid.map(t => [coord(t.x, t.y), t.facilityId]));
  const ordered = [...valid].sort((a, b) => a.y - b.y || a.x - b.x);
  return JOURNAL_STUDIES.flatMap(study => {
    const at = ordered.find(tile => {
      if (tile.facilityId !== study.anchor) return false;
      const neighbors = directions.map(([dx, dy]) => lookup.get(coord(tile.x + dx, tile.y + dy)));
      if (study.match === 'opposite') {
        const id = study.neighbors[0];
        return [0, 1].some(side => neighbors[side] === id && neighbors[side + 2] === id);
      }
      return study.neighbors.every(id => neighbors.includes(id));
    });
    return at ? [{ study, at }] : [];
  });
}

/** A valid display site stays stable when a save's tiles have a different array order. */
export function planJournalStudies(
  tiles: readonly PlacedTile[], ambience: AmbienceMode, gridSize: number,
  alreadySeen?: Readonly<Partial<Record<JournalStudyKind, unknown>>>
): JournalStudyScene[] {
  return matchingSites(tiles, gridSize)
    .filter(({ study }) => study.ambience === ambience && !alreadySeen?.[study.kind])
    .map(({ study, at }) => ({ kind: study.kind, x: at.x, y: at.y, color: study.color }));
}

export function readyJournalStudyHints(
  tiles: readonly PlacedTile[], ambience: AmbienceMode, gridSize: number
): Partial<Record<JournalStudyKind, string>> {
  const hints: Partial<Record<JournalStudyKind, string>> = {};
  for (const { study } of matchingSites(tiles, gridSize)) {
    hints[study.kind] = study.ambience === ambience
      ? '位置與氛圍都對了。收起手札，在瓶景停留幾秒。'
      : `位置對了，試試「${study.weather}」。切換後留在瓶景觀察幾秒。`;
  }
  return hints;
}
