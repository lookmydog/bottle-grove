import { firstDiscovery, homecomingStage } from '@/engine/bottleJourney';
import type { GameSaveData } from '@/storage/saveStorage';

export const FIRST_DISCOVERY_MARKUP = `
  <aside class="bg-journey-note" data-ref="firstDiscovery" aria-label="新手教學：第一則觀察" hidden>
    <p data-ref="firstDiscoveryHint" aria-live="polite"></p>
    <button type="button" class="bg-album-tab" data-ref="firstDiscoveryAction"></button>
    <button type="button" class="bg-journey-dismiss bg-journey-skip" aria-label="略過新手引導" data-ref="dismissFirstDiscovery">略過</button>
  </aside>`;

export const HOMECOMING_MARKUP = `
  <article class="bg-homecoming" aria-label="主題瓶景" data-ref="homecoming">
    <div class="bg-homecoming-kicker">主題瓶景 01 · 第二瓶</div>
    <h3>月影貓的歸家路</h3>
    <p>在第二瓶布置一條路。雨夜裡，牠會從古樹出發、經過暖燈，最後點亮樹洞的窗。</p>
    <p data-ref="homecomingHint"></p>
    <button type="button" class="bg-album-tab" data-ref="homecomingAction" hidden></button>
  </article>`;

interface JourneyActions {
  dismiss: () => void;
  spring: () => void;
  rain: () => void;
  journal: () => void;
  second: () => void;
  watch: () => void;
}

export class BottleJourneyPanel {
  private readonly size: number;
  private readonly guide: HTMLElement;
  private readonly guideHint: HTMLElement;
  private readonly guideButton: HTMLButtonElement;
  private readonly themeHint: HTMLElement;
  private readonly themeButton: HTMLButtonElement;
  private guideAction?: () => void;
  private themeAction?: () => void;

  constructor(root: HTMLElement, size: number, private readonly actions: JourneyActions) {
    const by = <T extends HTMLElement>(ref: string) => root.querySelector<T>(`[data-ref="${ref}"]`)!;
    this.size = size;
    this.guide = by('firstDiscovery');
    this.guideHint = by('firstDiscoveryHint');
    this.guideButton = by('firstDiscoveryAction');
    this.themeHint = by('homecomingHint');
    this.themeButton = by('homecomingAction');
    this.guideButton.onclick = () => this.guideAction?.();
    this.themeButton.onclick = () => this.themeAction?.();
    by('dismissFirstDiscovery').onclick = actions.dismiss;
  }

  updateGuide(save: GameSaveData) {
    const step = firstDiscovery(save, this.size);
    this.guide.hidden = !step;
    this.guideAction = undefined;
    if (!step) return;
    const [hint, label, action] = {
      layout: ['教學 1/2：選泉眼，點古樹上下左右的空格。', '選泉眼', this.actions.spring],
      rain: ['教學 1/2：切到雨夜，找找泉眼旁的雨蛙。', '切到雨夜', this.actions.rain],
      journal: ['教學 2/2：找到雨蛙了！到手札看看第一筆記錄。', '翻開手札', this.actions.journal]
    }[step] as [string, string, () => void];
    if (this.guideHint.textContent !== hint) this.guideHint.textContent = hint;
    if (this.guideButton.textContent !== label) this.guideButton.textContent = label;
    this.guideAction = action;
  }

  updateTheme(save: GameSaveData, armed: boolean) {
    const step = homecomingStage(save, this.size);
    const [hint, label, action] = {
      bottle: ['先在瓶架買一個空瓶，留給牠一座新花園。'],
      blueprint: ['集齊《林間絮語》，先解鎖「古木樹洞屋」。'],
      switch: ['佈置在第二瓶，不會改動你的原始瓶。', '切換到第二瓶', this.actions.second],
      build: ['放一座古樹苗圃、一盞暖光燈柱與一座古木樹洞屋，設施之間留點空位。'],
      path: ['路還沒接通。讓古樹到暖燈，再到樹洞屋，都能沿著上下左右的空格走到。'],
      rain: ['路已接通。切到「雨夜微光」，等樹洞亮起就會替你拍一張。', '等雨並準備拍照', this.actions.watch],
      ready: armed
        ? ['已準備拍照。回瓶景等窗口亮起，不必自己抓時機。', '回瓶景', this.actions.watch]
        : ['路已接通。關上手札，看牠走完，再留一張樹洞亮燈的照片。', '等待歸家並拍照', this.actions.watch]
    }[step] as [string, string?, (() => void)?];
    if (this.themeHint.textContent !== hint) this.themeHint.textContent = hint;
    this.themeButton.hidden = !action;
    if (this.themeButton.textContent !== (label ?? '')) this.themeButton.textContent = label ?? '';
    this.themeAction = action;
  }
}
