import { hasMemoryBeat, MEMORY_CHAPTERS, type ExtraMemorySource } from '@/engine/extraMemoryCollection';

const ART_BASE = (import.meta.env.BASE_URL ?? '/') + 'art/';

function memoryPlate(plate: string, index: number): string {
  const wide = plate.startsWith('observations/');
  const tidal = plate.startsWith('tidal-discoveries/');
  const width = wide ? 640 : tidal || plate.startsWith('extra-memories/') ? 480 : 600;
  const height = wide ? 380 : tidal ? 600 : width === 480 ? 640 : 800;
  const frame = `第 ${index + 1} 幕`;
  return `<figure data-memory-layout="${wide ? 'wide' : 'portrait'}">
    <img data-memory-plate="${plate}" alt="${frame}插圖" decoding="async" loading="lazy" width="${width}" height="${height}">
    <figcaption>${frame}</figcaption>
  </figure>`;
}

export const EXTRA_MEMORY_CHAPTERS_MARKUP = MEMORY_CHAPTERS.map(chapter => `
  <article data-extra-memory-card="${chapter.id}" data-collected="false">
    <details class="bg-memory-chapter" data-memory-chapter>
      <summary><span>${chapter.group}</span> ${chapter.title} <small data-memory-state>0/2</small></summary>
      <ul>
        ${chapter.scenes.map(([, label], index) => `<li><span data-memory-beat="${index}">待發現</span> ${label}</li>`).join('')}
      </ul>
      <div data-memory-story hidden>
        <p>${chapter.story}</p>
        <div class="bg-memory-diptych" data-pair-layout="${chapter.scenes.every(([, , plate]) => plate.startsWith('observations/')) ? 'panorama' : chapter.scenes.some(([, , plate]) => plate.startsWith('observations/')) ? 'mixed' : 'portraits'}">
          ${chapter.scenes.map(([, , plate], index) => memoryPlate(plate, index)).join('')}
        </div>
      </div>
    </details>
  </article>`).join('');

export function renderExtraMemoryChapters(box: HTMLElement, save: ExtraMemorySource, visible: boolean): number {
  let completed = 0;
  for (const chapter of MEMORY_CHAPTERS) {
    const article = box.querySelector<HTMLElement>(`[data-extra-memory-card="${chapter.id}"]`)!;
    const panel = article.querySelector<HTMLDetailsElement>('[data-memory-chapter]')!;
    const story = article.querySelector<HTMLElement>('[data-memory-story]')!;
    let steps = 0;
    chapter.scenes.forEach(([beat], index) => {
      const found = hasMemoryBeat(save, beat);
      if (found) steps++;
      const node = article.querySelector<HTMLElement>(`[data-memory-beat="${index}"]`)!;
      const label = found ? '已記錄' : '待發現';
      if (node.textContent !== label) node.textContent = label;
    });
    const collected = steps === chapter.scenes.length;
    if (collected) completed++;
    if (article.dataset.collected !== String(collected)) article.dataset.collected = String(collected);
    const state = article.querySelector<HTMLElement>('[data-memory-state]')!;
    const count = collected ? '已收藏' : `${steps}/${chapter.scenes.length}`;
    if (state.textContent !== count) state.textContent = count;
    story.hidden = !collected;
    for (const img of story.querySelectorAll<HTMLImageElement>('img[data-memory-plate]')) {
      if (!collected) img.removeAttribute('src');
      else if (visible && panel.open && !img.hasAttribute('src')) img.src = ART_BASE + img.dataset.memoryPlate;
    }
  }
  return completed;
}
