import { GROWTH_NAMES, GROWTH_KEYS, SIDE_NAMES, GROWTH_DIRECTIONS, growthNeighbours, type GrowthNeighbours } from '@/engine/treeGrowth';
import { SQUIRREL_LANDINGS,SQUIRREL_SAMPLE,SQUIRREL_SAMPLE_SWAP,planSquirrelGlide } from '@/engine/lanternSquirrel';
import { DraftSquirrelGlide,squirrelDraftHint } from '@/ui/draftSquirrelGlide';
import { MOONSHADOW_ROUTINE_TITLES, MOONSHADOW_SAMPLE, MOONSHADOW_SAMPLE_SWAP, planMoonshadowRoutine } from '@/engine/moonshadowRoutine';
import { DraftCatRoute, catRouteHint } from '@/ui/draftCatRoute';
import { draftGoalFeedback, type DiscoveryGoal } from '@/ui/discoveryTracker';
import type { AmbienceMode } from '@/config/terrariumConfig';
import type { GameSaveData } from '@/storage/saveStorage';
import { activeBottleId } from '@/engine/bottleSystem';
import {
  FROG_GOALS, FROG_SAMPLE, frogDraftSites, frogGoalHint, hasDraftChanges, openBottleDraft,
  sameCell, swapDraftTiles, type BottleDraft, type GridCell
} from '@/engine/bottleDraft';

const SIZE = 8;
type DraftView = 'own' | 'frog' | 'cat' | 'squirrel';
type ResidentPreview = 'frog' | 'cat' | 'squirrel' | 'growth';
const weatherNames: Record<AmbienceMode, string> = {
  day: '晨光日間', dusk: '暮色黃昏', misty_dawn: '霧靄晨曦',
  night: '星夜靜謐', rain_night: '雨夜微光', aurora_night: '極光夜空'
};
const fixtures: Record<string, readonly [string, string]> = {
  spring: ['泉', '泉眼'], ancient_tree: ['樹', '古木'], lantern: ['燈', '暖燈'],
  sanctuary: ['屋', '生態小屋'], bp_glowshroom_cluster: ['菇', '發光蘑菇叢'],
  bp_hollow_oak_lodge: ['洞', '古木樹洞屋'],
};
const behaviorNames = { spring: '泉邊探頭', lantern: '燈邊鳴叫', shelter: '屋簷躲雨' } as const;

export class BottleDraftPanel {
  private readonly el: HTMLDialogElement;
  private readonly board: HTMLElement;
  private readonly summary: HTMLElement;
  private readonly boardHint: HTMLElement;
  private readonly applyButton: HTMLButtonElement;
  private readonly undo: HTMLButtonElement;
  private readonly confirm: HTMLElement;
  private snapshots: Record<DraftView, BottleDraft[]> = { own: [], frog: [], cat: [], squirrel: [] };
  private draft?: BottleDraft;
  private view: DraftView = 'own';
  private ownResident: ResidentPreview = 'frog';
  private ownWeather: AmbienceMode = 'day';
  private readonly catRoute = new DraftCatRoute(SIZE);
  private readonly squirrelGlide = new DraftSquirrelGlide(SIZE);
  private readonly replayBtn: HTMLButtonElement;
  private readonly lampSwap: HTMLButtonElement;
  private selected?: GridCell;
  private weather: AmbienceMode = 'day';
  private applying = false;
  private goal: 'lantern' | 'shelter' = 'lantern';
  private opener?: HTMLElement;
  private source?: GameSaveData;
  private tracked?: DiscoveryGoal;

  constructor(parent: HTMLElement, private readonly apply: (draft: BottleDraft) => Promise<boolean>) {
    this.el = document.createElement('dialog');
    this.el.className = 'bg-draft';
    this.el.setAttribute('aria-labelledby', 'bg-draft-title');
    this.el.innerHTML = `
      <header><div><span>造景試排</span><h2 id="bg-draft-title">瓶景草稿</h2></div><button type="button" data-draft-close aria-label="關閉草稿">關閉</button></header>
      <div class="bg-draft-body">
        <div class="bg-draft-switch"><button type="button" data-draft-own>我的瓶景</button><button type="button" data-draft-sample>雨蛙範例</button><button type="button" data-draft-cat-sample>月影貓範例</button><button type="button" data-draft-squirrel-sample>飛鼠範例</button></div>
        <p data-draft-board-hint></p>
        <div class="bg-draft-controls">
          <label>預覽天候 <select data-draft-weather></select></label>
          <label data-draft-resident-label>預覽內容 <select data-draft-resident><option value="frog">雨蛙</option><option value="cat">月影貓</option><option value="squirrel">燈帽小飛鼠</option><option value="growth">古木養成</option></select></label>
          <label data-draft-frog-label>想看雨蛙 <select data-draft-goal><option value="lantern">燈邊鳴叫</option><option value="shelter">屋簷躲雨</option></select></label>
        </div>
        <div class="bg-draft-cat-tools" data-draft-cat-tools hidden>
          <strong data-draft-preview-title>兩條夜路</strong>
          <div><button type="button" data-draft-cat-swap>交換暖燈</button><button type="button" data-draft-cat-replay>重播路線</button></div>
        </div>
        <div class="bg-draft-grid" data-draft-grid aria-label="瓶景草稿 8×8"></div>
        <div class="bg-draft-caption" data-draft-summary role="status"></div>
        <p class="bg-draft-cat-note" data-draft-cat-note hidden>範例不用解鎖。到正式瓶景觀察時，切到「星夜靜謐」，且已在雨夜看過月影貓，或已解鎖月影貓靈卡片。</p>
        <p class="bg-draft-caption" data-draft-tracked hidden></p>
        <footer><button type="button" data-draft-undo>撤回試排</button><button type="button" data-draft-apply>套用擺法</button></footer>
        <div class="bg-draft-confirm" data-draft-confirm hidden>
          <p>只套用設施位置，不改天候、不扣 BE。套用後可用遊戲的「撤回」復原。</p>
          <button type="button" data-draft-back>繼續試排</button>
          <button type="button" data-draft-accept>確定套用</button>
        </div>
      </div>`;
    this.el.querySelector<HTMLSelectElement>('[data-draft-weather]')!.replaceChildren(
      ...Object.entries(weatherNames).map(([id,title]) => new Option(title,id))
    );
    parent.append(this.el);
    this.board = this.el.querySelector('[data-draft-grid]')!;
    this.summary = this.el.querySelector('[data-draft-summary]')!;
    this.boardHint = this.el.querySelector('[data-draft-board-hint]')!;
    this.applyButton = this.el.querySelector('[data-draft-apply]')!;
    this.undo = this.el.querySelector('[data-draft-undo]')!;
    this.confirm = this.el.querySelector('[data-draft-confirm]')!;
    this.replayBtn = this.el.querySelector('[data-draft-cat-replay]')!;
    this.lampSwap = this.el.querySelector('[data-draft-cat-swap]')!;
    this.replayBtn.onclick = () => this.replayResident();
    this.lampSwap.onclick = () => {
      if (this.applying || (this.view !== 'cat' && this.view !== 'squirrel')) return;
      const before = this.visibleDraft();
      const { from, to } = this.view==='squirrel'?SQUIRREL_SAMPLE_SWAP:MOONSHADOW_SAMPLE_SWAP;
      this.setVisibleDraft(swapDraftTiles(before, from, to, SIZE));
      this.snapshots[this.view].push(before);
      this.render();
      this.replayResident();
    };
    this.el.querySelector<HTMLButtonElement>('[data-draft-close]')!.onclick = () => {
      if (!this.applying) this.el.close();
    };
    this.el.addEventListener('cancel', event => { if (this.applying) event.preventDefault(); });
    this.el.addEventListener('close', () => { this.catRoute.clear(); this.squirrelGlide.clear(); this.opener?.focus(); });
    this.el.querySelector<HTMLSelectElement>('[data-draft-weather]')!.onchange = e => {
      this.weather = (e.currentTarget as HTMLSelectElement).value as AmbienceMode;
      if (this.view === 'own') this.ownWeather = this.weather;
      this.render();
    };
    this.el.querySelector<HTMLSelectElement>('[data-draft-goal]')!.onchange = e => {
      this.goal = (e.currentTarget as HTMLSelectElement).value === 'shelter' ? 'shelter' : 'lantern';
      this.render();
    };
    this.el.querySelector<HTMLSelectElement>('[data-draft-resident]')!.onchange = e => {
      const value=(e.currentTarget as HTMLSelectElement).value;
      this.ownResident = value === 'cat' || value === 'squirrel' || value === 'growth' ? value : 'frog';
      if (this.ownResident !== 'growth') this.weather = this.ownWeather = this.ownResident === 'frog' ? 'rain_night' : 'night';
      this.render();
    };
    this.el.querySelector<HTMLButtonElement>('[data-draft-own]')!.onclick = () => this.switchView('own');
    this.el.querySelector<HTMLButtonElement>('[data-draft-sample]')!.onclick = () => this.switchView('frog');
    this.el.querySelector<HTMLButtonElement>('[data-draft-cat-sample]')!.onclick = () => this.switchView('cat');
    this.el.querySelector<HTMLButtonElement>('[data-draft-squirrel-sample]')!.onclick = () => this.switchView('squirrel');
    this.board.onclick = event => {
      if (this.applying || this.view === 'cat' || this.view === 'squirrel' || !(event.target instanceof Element)) return;
      const button = event.target.closest<HTMLButtonElement>('button[data-draft-cell]');
      if (!button || !this.draft) return;
      const [x,y] = button.dataset.draftCell!.split(',').map(Number);
      const at = { x,y };
      if (!this.selected) {
        if (this.visibleDraft().tiles.some(t => sameCell(t, at))) this.selected = at;
      } else {
        const before = this.visibleDraft();
        const next = swapDraftTiles(before,this.selected,at,SIZE);
        if (next !== before) {
          this.snapshots[this.view].push(before);
          this.setVisibleDraft(next);
        }
        this.selected = undefined;
      }
      this.confirm.hidden = true;
      this.render(button.dataset.draftCell);
    };
    this.undo.onclick = () => {
      const snapshot = this.snapshots[this.view].pop();
      if (!snapshot) return;
      this.setVisibleDraft(snapshot);
      this.selected = undefined;
      this.confirm.hidden = true;
      this.render();
    };
    this.applyButton.onclick = () => {
      this.confirm.hidden = false;
      this.el.querySelector<HTMLButtonElement>('[data-draft-back]')!.focus();
    };
    this.el.querySelector<HTMLButtonElement>('[data-draft-back]')!.onclick = () => {
      this.confirm.hidden = true;
      this.applyButton.focus();
    };
    this.el.querySelector<HTMLButtonElement>('[data-draft-accept]')!.onclick = async e => {
      if (this.view !== 'own' || this.applying || !this.draft || !hasDraftChanges(this.draft)) return;
      const button = e.currentTarget as HTMLButtonElement;
      this.applying = true;
      button.disabled = true;
      try {
        if (await this.apply(this.draft)) this.el.close();
        else this.summary.textContent = '未套用。若原瓶有變動，請關閉草稿後再從原瓶複製。';
      } catch {
        this.summary.textContent = '未能寫入存檔。原瓶沒有套用這份草稿，請稍後重試。';
      } finally {
        this.applying = false;
        button.disabled = false;
      }
    };
  }

  private frogSampleDraft?: BottleDraft;
  private catSampleDraft?: BottleDraft;
  private squirrelSampleDraft?: BottleDraft;

  public open(save: GameSaveData, opener?: HTMLElement, goal?: DiscoveryGoal): void {
    if (this.el.open) return;
    this.opener = opener;
    const bottle = activeBottleId(save);
    const next = openBottleDraft(bottle, save.tiles);
    if (this.draft?.bottle !== bottle || this.draft.base !== next.base) this.draft = next;
    this.frogSampleDraft = openBottleDraft(bottle, FROG_SAMPLE);
    this.catSampleDraft = openBottleDraft(bottle, MOONSHADOW_SAMPLE);
    this.squirrelSampleDraft = openBottleDraft(bottle, SQUIRREL_SAMPLE);
    this.view = 'own';
    this.ownResident = 'frog';
    this.snapshots = { own: [], frog: [], cat: [], squirrel: [] };
    this.source = save;
    this.tracked = goal;
    this.goal = goal?.kind === 'frog' ? goal.id : 'lantern';
    this.weather = this.ownWeather = save.ambience;
    this.resetControls();
    this.render();
    this.el.showModal();
  }

  private visibleDraft(): BottleDraft {
    return this.view === 'squirrel' ? this.squirrelSampleDraft! : this.view === 'cat' ? this.catSampleDraft! : this.view === 'frog' ? this.frogSampleDraft! : this.draft!;
  }

  private setVisibleDraft(draft: BottleDraft): void {
    if (this.view === 'squirrel') this.squirrelSampleDraft = draft;
    else if (this.view === 'cat') this.catSampleDraft = draft;
    else if (this.view === 'frog') this.frogSampleDraft = draft;
    else this.draft = draft;
  }

  private resetControls(): void {
    this.selected = undefined;
    this.confirm.hidden = true;
  }

  private switchView(view: DraftView): void {
    if (this.applying || view === this.view) return;
    this.view = view;
    this.weather = (view === 'cat' || view === 'squirrel') ? 'night' : view === 'frog' ? 'rain_night' : this.ownWeather;
    this.resetControls();
    this.render();
  }

  private replayResident(): void {
    if(this.view==='squirrel'||(this.view==='own'&&this.ownResident==='squirrel'))this.squirrelGlide.replay();
    else this.catRoute.replay();
  }

  private render(focused?: string): void {
    const draft = this.visibleDraft();
    this.catRoute.clear();
    this.squirrelGlide.clear();
    const showSquirrel = this.view === 'squirrel' || (this.view === 'own' && this.ownResident === 'squirrel');
    const showGrowth = this.view === 'own' && this.ownResident === 'growth';
    const trees = showGrowth ? draft.tiles.filter(t => t.facilityId === 'ancient_tree') : [];
    const tree = trees.find(t => t.treeGrowth) ?? trees.find(t => this.selected && sameCell(t,this.selected)) ??
      trees.find(t => Object.keys(growthNeighbours(draft.tiles, t)).length > 0) ?? trees[0];
    const neighbours: GrowthNeighbours = tree ? growthNeighbours(draft.tiles, tree) : {};
    const showCat = this.view === 'cat' || (this.view === 'own' && this.ownResident === 'cat');
    const weather = this.el.querySelector<HTMLSelectElement>('[data-draft-weather]')!;
    weather.value = this.weather;
    weather.disabled = this.view === 'cat' || this.view === 'squirrel';
    this.el.querySelector<HTMLSelectElement>('[data-draft-goal]')!.value = this.goal;
    this.el.querySelector<HTMLSelectElement>('[data-draft-resident]')!.value = this.ownResident;
    this.el.querySelector<HTMLElement>('[data-draft-resident-label]')!.hidden = this.view !== 'own';
    this.el.querySelector<HTMLElement>('[data-draft-frog-label]')!.hidden = showCat || showSquirrel || showGrowth;
    this.el.querySelector<HTMLElement>('[data-draft-cat-tools]')!.hidden = !showCat && !showSquirrel;
    this.el.querySelector<HTMLElement>('[data-draft-preview-title]')!.textContent=showSquirrel?'兩種滑翔落點':'兩條夜路';
    this.replayBtn.textContent=showSquirrel?'重播滑翔':'重播路線';
    this.el.querySelector<HTMLElement>('[data-draft-cat-note]')!.hidden = !showCat;
    this.lampSwap.hidden = this.view !== 'cat' && this.view !== 'squirrel';
    this.el.querySelector('[data-draft-own]')!.setAttribute('aria-pressed', String(this.view === 'own'));
    this.el.querySelector('[data-draft-sample]')!.setAttribute('aria-pressed', String(this.view === 'frog'));
    this.el.querySelector('[data-draft-cat-sample]')!.setAttribute('aria-pressed', String(this.view === 'cat'));
    this.el.querySelector('[data-draft-squirrel-sample]')!.setAttribute('aria-pressed', String(this.view === 'squirrel'));
    this.el.dataset.weather = this.weather;
    this.boardHint.textContent = showGrowth
      ? '交換古木旁的泉眼或暖燈，看它會朝哪裡長。草稿只試擺，不開始計時。'
      : this.view === 'squirrel'
      ? '64 格已排滿。按「交換暖燈」看飛鼠換落點。範例免費，不會收錄手札或改動瓶景。'
      : this.view === 'cat'
      ? '64 格已排滿。按「交換暖燈」切換去泉邊或屋簷的夜路。範例免費、不會寫入存檔。'
      : this.view === 'frog'
        ? '範例不會套用。試把小屋和暖燈交換，看看雨蛙往哪裡去。'
        : '點一個設施，再點目的格。滿格也能交換，位置以外的資料都不會變。';
    const route = showCat ? planMoonshadowRoutine(draft.tiles, this.weather, SIZE) : null;
    const glide = showSquirrel ? planSquirrelGlide(draft.tiles,this.weather,SIZE) : null;
    const sites = showCat || showSquirrel || showGrowth ? [] : frogDraftSites(draft.tiles, this.weather);
    const bySite = new Map(sites.map(site => [site.perch.y * SIZE + site.perch.x, site.habit]));
    const tiles = new Map(draft.tiles.map(tile => [tile.y * SIZE + tile.x,tile]));
    const buttons = Array.from({ length: SIZE * SIZE }, (_,index) => {
      const x = index % SIZE, y = Math.floor(index / SIZE);
      const tile = tiles.get(index);
      const behavior = bySite.get(index);
      const key = String(tile?.facilityId ?? '');
      const name = fixtures[key] ?? ['設','設施'];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.draftCell = `${x},${y}`;
      btn.dataset.terrain = key || 'empty';
      btn.textContent = tile ? name[0] : '·';
      let growthLabel = '';
      if (tree && sameCell(tree, {x,y})) {
        btn.dataset.draftGrowth = 'tree';
        growthLabel = '，預覽古木';
      } else if (tree) {
        for (const kind of GROWTH_KEYS) {
          const dir = GROWTH_DIRECTIONS.find(([side]) => side === neighbours[kind]);
          if (!dir || tree.x + dir[1] !== x || tree.y + dir[2] !== y) continue;
          btn.dataset.draftGrowth = kind;
          growthLabel = '，可養成' + GROWTH_NAMES[kind];
        }
      }
      const catPoint = route && (sameCell(route.tree,{x,y}) ? 'tree' : sameCell(route.lantern,{x,y}) ? 'lantern' :
        sameCell(route.target,{x,y}) ? 'target' : undefined);
      const squirrelPoint = glide && (sameCell(glide.tree,{x,y})?'tree':
        sameCell(glide.landing,{x,y})?'target':sameCell(glide.lamp,{x,y})?'lantern':undefined);
      if (catPoint || squirrelPoint) btn.dataset.catPoint = catPoint || squirrelPoint!;
      const squirrelLabel=glide&&squirrelPoint==='target'?'，飛鼠落點：'+SQUIRREL_LANDINGS[glide.kind]:
        squirrelPoint==='tree'?'，滑翔起點':'';
      const pointLabel = route && (catPoint === 'tree' ? '，夜路起點' : catPoint === 'lantern' ? '，夜路經過的暖燈' :
        catPoint === 'target' ? '，夜路終點：' + MOONSHADOW_ROUTINE_TITLES[route.kind] : '');
      btn.setAttribute('aria-label', `第 ${y+1} 列第 ${x+1} 欄，${tile ? name[1] + ' Lv.' + tile.level : '空地'}${behavior ? '，雨蛙' + behaviorNames[behavior] : ''}${pointLabel || squirrelLabel}${growthLabel}`);
      btn.setAttribute('aria-pressed', String(Boolean(this.selected && sameCell(this.selected,{x,y}))));
      if (this.view === 'cat' || this.view === 'squirrel') { btn.setAttribute('aria-disabled', 'true'); btn.tabIndex = -1; }
      if (tile && !behavior) {
        const lvl = document.createElement('small'); lvl.textContent = String(tile.level);
        btn.append(lvl);
      }
      if (behavior) {
        const frog = document.createElement('span'); frog.className = 'bg-draft-frog'; frog.textContent = '🐸';
        frog.dataset.habit = behavior; frog.setAttribute('aria-hidden','true');
        btn.append(frog);
      }
      return btn;
    });
    const overlay = glide ? this.squirrelGlide.draw(glide) : route ? this.catRoute.draw(route) : undefined;
    this.board.replaceChildren(...buttons, ...(overlay ? [overlay] : []));
    const canReplay=showSquirrel?this.squirrelGlide.canReplay:this.catRoute.canReplay;
    this.replayBtn.disabled = !canReplay;
    this.replayBtn.title = (glide||route) && !canReplay ? '系統已停用動態預覽' : '';
    if (focused) buttons.find(btn => btn.dataset.draftCell === focused)?.focus({ preventScroll: true });
    const seen = [...new Set(sites.map(site => behaviorNames[site.habit]))];
    const options = GROWTH_KEYS.flatMap(kind => {
      const side = neighbours[kind];
      return side ? [`${SIDE_NAMES[side]}：${GROWTH_NAMES[kind]}`] : [];
    });
    this.summary.textContent = showGrowth
      ? !tree ? '這瓶沒有古木。先在瓶景建一棵，再回來試排。'
        : options.length ? options.join('；') + '。' + (tree.treeGrowth
          ? '套用後，已養成的古木會隨新鄰居改變；若泉和燈都在，保留你選的方向。'
          : '套用擺法後，從「整理」點古木，就能選擇開始養成。')
        : '古木目前沒有相鄰的泉眼或暖燈。斜角不算，試試上下或左右的格子。'
      : showSquirrel ? squirrelDraftHint(glide,this.weather==='night') : showCat ? catRouteHint(route, this.weather === 'night') :
      (seen.length ? '草稿可看見：' + seen.join('、') + '。' : '')
      + FROG_GOALS[this.goal].short + '：' + frogGoalHint(draft.tiles,this.weather,this.goal);
    const tracked = this.el.querySelector<HTMLElement>('[data-draft-tracked]')!;
    const feedback = this.tracked && this.source && this.view === 'own'
      ? draftGoalFeedback(this.tracked, { ...this.source, tiles: draft.tiles, ambience: this.weather }) : '';
    tracked.textContent = feedback;
    tracked.hidden = !feedback;
    this.undo.disabled = this.snapshots[this.view].length === 0;
    this.applyButton.disabled = this.view !== 'own' || !hasDraftChanges(draft);
  }
}
