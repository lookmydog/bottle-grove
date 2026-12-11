import type { ObservationKind } from '@/engine/observationJournal';

interface Plate {
  slug: string;
  lockedTitle: string;
  alt: string;
  clue: string;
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
  }
};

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
    '<summary><img width="48" height="32" alt="" decoding="async"> <span>展開手札插圖</span></summary>' +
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
  const url = import.meta.env.BASE_URL + 'art/observations/' + plate.slug + '.svg';
  const [thumbnail, full] = details.querySelectorAll<HTMLImageElement>('img');
  full.alt = plate.alt;
  for (const image of [thumbnail, full]) {
    if (recorded && image.getAttribute('src') !== url) image.src = url;
    else if (!recorded && image.hasAttribute('src')) image.removeAttribute('src');
  }
}
