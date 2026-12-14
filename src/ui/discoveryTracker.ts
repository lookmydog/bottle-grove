import { TERRARIUM_CONFIG } from '@/config/terrariumConfig';
import { getCardProgressReport } from '@/engine/cardSystem';
import { FROG_GOALS, frogDraftSites, frogGoalHint } from '@/engine/bottleDraft';
import { readyObservationHints } from '@/engine/observationHints';
import { OBSERVATION_NOTES } from '@/engine/observationJournal';
import type { GameSaveData } from '@/storage/saveStorage';

const storageKey = 'bottle-grove.discovery-focus.v1';
type FrogGoal = keyof typeof FROG_GOALS;
export type DiscoveryGoal = { kind: 'frog'; id: FrogGoal } | { kind: 'note' | 'card'; id: string };
export const TRACKER_MARKUP = `
  <details class="bg-discovery-track" data-track-panel hidden>
    <summary data-track-title>接下來：雨蛙還會做什麼？</summary>
    <div class="bg-discovery-track-body">
      <p role="status" data-track-hint></p>
      <div class="bg-discovery-track-actions">
        <button type="button" data-open-draft>瓶景草稿</button>
        <button type="button" data-track-rain hidden>切到雨夜</button>
        <button type="button" data-track-clear>不追蹤</button>
      </div>
    </div>
  </details>`;
export const FROG_GOAL_MARKUP = `
  <aside class="bg-frog-goals">
    <h3>雨蛙的兩種日常</h3>
    <p>同一場雨，泉邊的燈和小屋會讓牠選不同地方。</p>
    <div class="bg-discovery-track-actions">
      <button type="button" data-track-kind="frog" data-track-id="lantern">追蹤燈邊鳴叫</button>
      <button type="button" data-track-kind="frog" data-track-id="shelter">追蹤屋簷躲雨</button>
      <button type="button" data-open-draft>試排瓶景</button>
    </div>
  </aside>`;

function validGoal(kind: string | undefined, id: string | undefined): DiscoveryGoal | undefined {
  if (kind === 'frog' && (id === 'lantern' || id === 'shelter')) return { kind, id };
  if (kind === 'note' && id && OBSERVATION_NOTES.some(n => n.kind === id)) return { kind, id };
  if (kind === 'card' && id && TERRARIUM_CONFIG.cards.some(c => c.id === id)) return { kind, id };
}

export function draftGoalFeedback(goal: DiscoveryGoal, save: GameSaveData): string {
  if (goal.kind === 'frog') return '';
  if (goal.kind === 'note') {
    const note = OBSERVATION_NOTES.find(n => n.kind === goal.id);
    if (!note) return '';
    const hint = readyObservationHints(save.tiles, save.ambience, TERRARIUM_CONFIG.gridSize)[note.kind] ?? note.hint;
    return '追蹤手札｜' + hint;
  }
  const report = getCardProgressReport(goal.id, save);
  if (!report) return '';
  return '追蹤 ' + report.card.name + '｜' + (report.conditionsMet
    ? '草稿條件已達標。只有正式瓶景的訪客與事件會累積卡片進度。'
    : report.unmetReasons[0] ?? '條件尚未齊全。');
}

export class DiscoveryTracker {
  private readonly panel: HTMLDetailsElement;
  private goal?: DiscoveryGoal;
  private dismissed = false;
  private last?: GameSaveData;

  constructor(root: HTMLElement, private readonly actions: {
    draft: (opener: HTMLElement, goal?: DiscoveryGoal) => void;
    rain: () => void;
    collapse: () => void;
  }) {
    this.panel = root.querySelector('[data-track-panel]')!;
    try {
      const persisted = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
      this.goal = validGoal(persisted?.kind, persisted?.id);
      this.dismissed = persisted?.dismissed === true;
    } catch { /* tracking still works without browser storage */ }
    root.addEventListener('click', event => {
      if (!(event.target instanceof Element)) return;
      const target = event.target.closest<HTMLButtonElement>('button');
      if (!target) return;
      if ('openDraft' in target.dataset) {
        this.actions.draft(target, this.goal);
      } else if ('trackRain' in target.dataset) {
        this.actions.rain();
      } else if ('trackClear' in target.dataset) {
        this.goal = undefined;
        this.dismissed = true;
        this.panel.open = false;
        this.persist();
        if (this.last) this.render(this.last);
      } else {
        const goal = validGoal(target.dataset.trackKind, target.dataset.trackId);
        if (!goal) return;
        this.goal = goal;
        this.dismissed = false;
        this.persist();
        this.actions.collapse();
        if (this.last) this.render(this.last);
        this.panel.open = true;
        this.panel.querySelector('summary')?.focus({ preventScroll: true });
      }
    });
  }

  private persist(): void {
    try { localStorage.setItem(storageKey, JSON.stringify(this.goal ?? { dismissed: this.dismissed })); }
    catch { /* optional preference */ }
  }

  public render(save: GameSaveData): void {
    this.last = save;
    const goal = this.goal ?? (!this.dismissed && save.observations?.frog ? {kind:'frog',id:'lantern'} as const : undefined);
    this.panel.hidden = !goal;
    if (!goal) return;
    let title = '';
    let hint = '';
    let rain = false;
    if (goal.kind === 'frog') {
      title = FROG_GOALS[goal.id].title;
      hint = frogGoalHint(save.tiles, save.ambience, goal.id);
      rain = save.ambience !== 'rain_night' &&
        frogDraftSites(save.tiles, 'rain_night').some(site => site.habit === goal.id);
    } else if (goal.kind === 'note') {
      const note = OBSERVATION_NOTES.find(n => n.kind === goal.id);
      if (!note) return;
      title = save.observations?.[note.kind] ? note.title : '手札觀察';
      hint = save.observations?.[note.kind] ? '已記入手札。可選下一個目標，或再試另一種擺法。'
        : readyObservationHints(save.tiles, save.ambience, TERRARIUM_CONFIG.gridSize)[note.kind] ?? note.hint;
    } else {
      const report = getCardProgressReport(goal.id,save);
      if (!report) return;
      title = report.card.name;
      hint = report.state.unlocked ? '已收藏，可選下一張卡追蹤。'
        : report.conditionsMet
          ? `條件已達標，留意訪客氣泡。進度 ${report.state.clicksOrEvents}/${report.card.trigger.requiredClicksOrEvents}。`
          : report.unmetReasons[0] ?? '看看這張卡的取得條件。';
    }
    const put = (selector: string, value: string) => {
      const el = this.panel.querySelector(selector)!;
      if (el.textContent !== value) el.textContent = value;
    };
    put('[data-track-title]', (this.goal ? '追蹤：' : '接下來：') + title);
    put('[data-track-hint]', hint);
    this.panel.querySelector<HTMLButtonElement>('[data-track-rain]')!.hidden = !rain;
  }
}
