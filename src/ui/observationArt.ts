import type { ObservationKind } from '@/engine/observationJournal';
import { SQUIRREL_NOTE } from '../engine/lanternSquirrel.ts';
import { GARDEN_VISITOR_NOTES } from '../engine/gardenVisitors.ts';
import { JOURNAL_STUDIES } from '../engine/journalStudies.ts';

interface Plate {
  slug: string;
  lockedTitle: string;
  alt: string;
  clue: string;
  fallbackFormat?: 'jpg';
}

const plates: Partial<Record<ObservationKind, Plate>> = {
  moonshadow_cat: {
    slug: 'moonshadow-cat', lockedTitle: '暖光下的腳印',
    alt: '紫灰色月影貓蹲在雨夜的樹根旁，暖燈映在牠的眼睛裡。',
    clue: '<g fill="currentColor"><ellipse cx="8" cy="16" rx="3.1" ry="2.4"/><circle cx="4.6" cy="12.8" r="1.1"/><circle cx="7.6" cy="11.4" r="1.15"/><circle cx="10.4" cy="12.6" r="1.1"/><ellipse cx="19" cy="10" rx="3.1" ry="2.4"/><circle cx="16" cy="6.7" r="1.1"/><circle cx="19" cy="5.3" r="1.15"/><circle cx="21.7" cy="6.7" r="1.1"/></g>'
  },
  moss_snail: {
    slug: 'moss-snail', lockedTitle: '霧裡的兩根細枝',
    alt: '戴著青綠蘑菇帽的小蝸牛從晨霧裡探出觸角，身後有銀色痕跡。',
    clue: '<path d="M9 15q-1-5-3-7m10 7q1-5 4-8M3 17q5-2 10 0t11 0M5 21q5-1 10 0t8 0" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><circle cx="6" cy="7" r="1.5" fill="currentColor"/><circle cx="20" cy="6" r="1.5" fill="currentColor"/>'
  },
  dewdrop_deer: {
    slug: 'dewdrop-deer', lockedTitle: '水面上的一閃',
    alt: '雨後水窪泛著青色漣漪，只有水裡映出倒過來的金色小鹿。',
    clue: '<path d="M2 16q6 2 12 0t12 0M5 21q9-2 18 0m-8-9q0-5 4-7m-4 7q-1-4-5-5" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round"/><circle cx="19" cy="5" r="1.5" fill="currentColor"/>'
  },
  frog: {
    slug: 'rain-frog', lockedTitle: '雨聲停在樹根旁',
    alt: '雨蛙在老樹根旁的泉邊探出頭，雨水在牠面前泛起漣漪。',
    clue: '<path d="M3 18q7-3 14 0t8 0m-20 4q6-2 12 0m-6-13q1-5 5-6m3 10q3-2 3-6" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round"/>'
  },
  moonshadow_walk: {
    slug: 'moonshadow-walk', lockedTitle: '空地上的一串腳印',
    alt: '月影貓穿過雨中的空地，循著小路走向暖光燈柱。',
    clue: '<path d="M4 20q4-3 8-3m2-4q3-3 6-3m3-4 3-2M5 12l-1 2m9-8-1 2" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round"/>'
  },
  moonshadow_home: {
    slug: 'moonshadow-home', lockedTitle: '樹洞裡的一小點光',
    alt: '月影貓走進古木的樹洞屋，門上方的小窗亮起暖光。',
    clue: '<path d="M8 20v-9q0-5 5-5t5 5v9M13 7v12m-5-6h10m3 6 3-1M4 16l-2-2" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round"/>'
  },
  after_rain_reflection: {
    slug: 'after-rain-reflection', lockedTitle: '雨停後的水窪',
    alt: '晨光照進雨後水窪，古樹的枝條以倒影映在一圈圈漣漪中。',
    clue: '<path d="M2 17q6 2 12 0t12 0M6 21q7 2 14 0m-7-8q0-5-5-8m5 4q4-1 8-5" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round"/>'
  },
  dusk_bird: {
    slug: 'dusk-bird', lockedTitle: '黃昏撿走的金葉',
    alt: '拾光雀落在黃昏的古樹旁，嘴裡叼著一片金色落葉。',
    clue: '<path d="M4 19q11-4 20-15m-12 9q-6-2-8 2m11-5q4 1 8-2m-7 5q1 4-1 7" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round"/>'
  },
  borrowed_glow: {
    slug: 'borrowed-glow', lockedTitle: '水裡借來的一盞燈',
    alt: '左右兩瓶各有暮光與晨霧，一點金色燈影出現在晨霧中的泉面。',
    clue: '<path d="M5 17h18m-15 4h12m-10-9h8V6h-8Zm1-6 3-3 3 3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>'
  },
  moonshadow_keepsake: {
    slug: 'moonshadow-keepsake', lockedTitle: '樹洞門邊的小東西',
    alt: '日光照著月影貓的樹洞，門邊藏著圓石與一片落葉。',
    clue: '<path d="M5 19q0-4 4-4t4 4Zm10 0q0-8 9-10-2 9-9 10Zm0 0 6-6" fill="none" stroke="currentColor" stroke-width="1.6"/>'
  },
  full_garden_light: {
    slug: 'full-garden-light', lockedTitle: '從格子之間過去的光',
    alt: '滿格的微型森林上，水藍與暖金微光沿著相鄰設施流動。',
    clue: '<path d="m3 16 6 3 6-3-6-3Zm6-7 6 3 6-3-6-3Zm6 9 6 3 6-3-6-3Z" fill="none" stroke="currentColor" stroke-width="1.4"/>'
  },
  lantern_fairy: {
    slug: 'lantern-fairy', lockedTitle: '光裡的薄翅',
    alt: '穿著小花萼的燈蕊仙子展開半透明翅膀，停在暖金色微光裡。',
    clue: '<path d="M14 20v-9m0 3q-11-1-10-8 8 0 10 8Zm0 0q11-1 10-8-8 0-10 8Z" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="14" cy="6" r="1.7" fill="currentColor"/>'
  },
  aurora_ray: {
    slug: 'aurora-ray', lockedTitle: '兩座泉眼間的星光',
    alt: '透明的星尾鰩游過兩座泉眼，青紫色的尾光灑在水面上。',
    clue: '<path d="M3 20q7 3 15-4l7-6m-7-7v7m-3-4h6M8 10v5m-2-2h4" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round"/>'
  }
};

const studyClueTitles = ["樹根旁的捲葉","屋簷下的指針","霧裡的一串珠","向上飛的霧點","會轉圈的火星","兩燈之間的細絲","輪流響的雨滴","分流的雨線","繞窗的花瓣","窗邊的小星座","落進泉裡的帶光"] as const;
JOURNAL_STUDIES.forEach((study, index) => {
  plates[study.kind] = {
    slug: study.kind.replaceAll('_', '-'),
    lockedTitle: studyClueTitles[index] ?? study.title,
    alt: study.sighting,
    clue: '<path transform="translate(1 0) scale(.82)" d="' + study.motif + '" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
    fallbackFormat: 'jpg'
  };
});

for (const visitor of [...GARDEN_VISITOR_NOTES, SQUIRREL_NOTE]) {
  plates[visitor.kind] = {
    slug: visitor.kind.replaceAll('_', '-'),
    lockedTitle: visitor.hiddenTitle,
    alt: visitor.sighting,
    clue: '<path d="' + visitor.motif + '" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/>',
    fallbackFormat: 'jpg'
  };
}

export function plateTitle(kind: ObservationKind, fallback: string): string {
  return plates[kind]?.lockedTitle ?? fallback;
}

export function plateClue(kind: ObservationKind): string {
  const plate = plates[kind];
  return plate ? '<svg class="bg-observation-motif" viewBox="0 0 28 26" aria-hidden="true">' + plate.clue + '</svg>' : '';
}

export function plateMarkup(kind: ObservationKind): string {
  if (!plates[kind]) return '';
  return '<details class="bg-observation-plate" data-ref="observationPlate" hidden>' +
    '<summary><img width="48" height="32" alt="" loading="lazy" decoding="async"> <span>展開手札插圖</span></summary>' +
    '<figure><img width="640" height="380" loading="lazy" decoding="async"></figure></details>';
}

export function renderPlate(card: HTMLElement, note: { kind: ObservationKind; icon: string; title: string }, recorded: boolean): void {
  const plate = plates[note.kind];
  if (!plate) return;
  const name = card.querySelector<HTMLElement>('[data-ref="observationTitle"]')!;
  const label = recorded ? note.icon + ' ' + note.title : plate.lockedTitle;
  if (name.textContent !== label) name.textContent = label;
  const motif = card.querySelector<SVGElement>('.bg-observation-motif')!;
  motif.classList.toggle('is-revealed', recorded);
  const details = card.querySelector<HTMLDetailsElement>('[data-ref="observationPlate"]')!;
  details.hidden = !recorded;
  if (!recorded) details.open = false;
  const stem = (import.meta.env?.BASE_URL ?? '/') + 'art/observations/' + plate.slug;
  const fallback = stem + '.' + (plate.fallbackFormat ?? 'svg');
  const url = stem + '.webp';
  const [thumbnail, full] = details.querySelectorAll<HTMLImageElement>('img');
  full.alt = plate.alt;
  for (const image of [thumbnail, full]) {
    if (!recorded) {
      image.onerror = null;
      if (image.hasAttribute('src')) image.removeAttribute('src');
    } else if (![url, fallback].includes(image.getAttribute('src') ?? '')) {
      image.onerror = () => {
        if (image.getAttribute('src') === url) image.src = fallback;
      };
      image.src = url;
    }
  }
}
