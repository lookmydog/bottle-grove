import {
  collectTidalDiscovery, createTidalBottle, TIDAL_DISCOVERIES, tidalSightings, tideCovers, tidalEffects, TIDAL_BOTTLE_COST, TIDAL_OBJECTS, TIDAL_SIZE,
  type TidalBottle, type TidalDiscoveryId, type TidalEdit, type TidalObject, type TidalPoint, type Tide,
} from '@/engine/tidalBottle';
import { TidalWaterControl } from '@/ui/tidalWaterControl';
import { TidalEelSprite } from './tidalEelSprite';
import { tidalVisitorMarkup } from './tidalVisitorArt';
import { isTidalCrabSteppingRock, tidalCrabDemo, tidalCrabRoute } from '@/engine/tidalCrabRoute';
import { playTidalCrabWalk, tidalCrabMarkup } from './tidalCrabWalk';
import { TidalShorePreview } from './tidalShorePreview';
import { tidalShellSpiritScene } from '@/engine/tidalShellSpirit';
import { shellSpiritHint, tidalShellSpiritMarkup, TidalShellSpiritPlayer } from './tidalShellSpirit';
import './tidalBottle.css';

type Tool = 'move' | 'remove' | TidalObject;

export interface TidalBottlePanelHooks {
  read: () => { bottle?: TidalBottle; balance: number; canPurchase: boolean };
  buy: () => Promise<boolean | undefined>;
  collect: (id: TidalDiscoveryId) => Promise<boolean | undefined>;
  edit: (action: TidalEdit) => Promise<boolean | undefined>;
  mythicalStage?: () => number;
  onMythicalWitness?: (stage: 1 | 2 | 3) => Promise<boolean>;
}

const sprite = (id: TidalObject, extra = '') =>
  '<span aria-hidden="true" data-tidal-prop="' + id + '" class="bg-tidal-prop ' + extra + '"></span>';
const fmt = (n: number) => n.toLocaleString('zh-TW');
const eq = (a: TidalPoint | undefined, b: TidalPoint) => a?.x === b.x && a.y === b.y;

export class TidalBottlePanel {
  private readonly el = document.createElement('dialog');
  private readonly water = new TidalWaterControl(this.el);
  private readonly eel = new TidalEelSprite();
  private readonly shellSpirit = new TidalShellSpiritPlayer();
  private previewTide: Tide = 'low';
  private readonly shore = new TidalShorePreview();
  private shoreReady = false;
  private tool: Tool = 'move';
  private showGrid = false;
  private selected?: TidalPoint;
  private busy = false;
  private showBook = false;
  private showCrabDemo = false;
  private crabDemoAlternate = false;
  private crabDemoTide: Tide = 'low';
  private crabTrace = false;
  private routeKey = '';
  private routeStarted = 0;
  private selectedCard?: TidalDiscoveryId;
  private notice = '';
  private opener?: HTMLElement;

  constructor(private readonly hooks: TidalBottlePanelHooks) {
    this.el.className = 'bg-tidal-panel';
    this.el.setAttribute('aria-label', '潮汐瓶');
    this.el.addEventListener('click', e => { void this.click(e); });
    this.el.addEventListener('error', e => {
      const art=e.target;
      if (!(art instanceof HTMLImageElement) || !art.hasAttribute('data-tidal-creature-art')) return;
      art.hidden=true;
      const fallback=art.nextElementSibling;
      if (fallback instanceof HTMLElement) fallback.hidden=false;
    },true);
    this.el.addEventListener('close', () => {
      // The browser dispatches close asynchronously; don't clear a reopened panel.
      if (this.el.open) return;
      this.water.leave();
      this.shore.stop();
      this.eel.bind();
      this.shellSpirit.stop();
      this.opener?.focus();
    });
    document.body.append(this.el);
  }

  isOpen(): boolean { return this.el.open; }

  open(): void {
    if (this.el.open) return;
    this.opener = document.activeElement instanceof HTMLElement ? document.activeElement : undefined;
    this.previewTide = 'low';
    this.shoreReady = false;
    this.showBook = false;
    this.showCrabDemo = false;
    this.crabDemoAlternate = false;
    this.crabDemoTide = 'low';
    this.crabTrace = false;
    this.routeKey = '';
    this.selectedCard = undefined;
    this.selected = undefined;
    this.tool = 'move';
    this.showGrid = false;
    this.notice = '';
    this.shellSpirit.stop();
    this.render();
    this.el.showModal();
    this.water.enter();
    this.el.querySelector<HTMLElement>('[data-command="close"]')?.focus();
  }

  private render(focusSelector?: string): void {
    const { bottle, balance, canPurchase } = this.hooks.read();
    const demo = this.showCrabDemo;
    const model = demo ? tidalCrabDemo(this.crabDemoAlternate,this.crabDemoTide) :
      bottle ?? { ...createTidalBottle(), tide: this.previewTide };
    const editable = !demo && !!bottle;
    const shellEnabled = editable && !!this.hooks.onMythicalWitness;
    const stage = this.hooks.mythicalStage?.() ?? 0;
    const shellScene = shellEnabled && !this.showBook ? tidalShellSpiritScene(model, stage) : undefined;
    if (!shellScene) this.shellSpirit.stop();
    if (demo || this.showBook) {
      this.shoreReady = false;
      this.shore.stop();
    } else if (!this.shoreReady) {
      this.shore.reset(model.tide);
      this.shoreReady = true;
    }
    const effects = tidalEffects(model);
    const seen = new Set(bottle?.discoveries);
    const sightings = tidalSightings(model);
    const crab = tidalCrabRoute(model, sightings.find(s=>s.id==='hermit')?.at, demo || seen.has('hermit'));
    const nextRoute = JSON.stringify([demo,model.tide,crab]);
    if (nextRoute !== this.routeKey) {
      this.routeKey = nextRoute;
      this.routeStarted = performance.now();
    }
    const note = this.selectedCard ? TIDAL_DISCOVERIES.find(entry => entry.id === this.selectedCard) : undefined;
    const heading = '<header class="bg-tidal-header"><div><small>第三瓶・潮間微森</small><h2>潮汐瓶</h2></div>' +
      '<button type="button" data-command="close" aria-label="關閉潮汐瓶">✕</button></header>';
    const viewNav = '<nav class="bg-tidal-view" aria-label="潮汐瓶頁面">' +
      '<button type="button" data-command="garden" aria-pressed="' + (!this.showBook && !demo) + '">瓶景探索</button>' +
      '<button type="button" data-command="book" aria-pressed="' + this.showBook + '">潮汐圖鑑 ' + seen.size + '/' + TIDAL_DISCOVERIES.length + '</button>' +
      '<button type="button" data-command="crab-demo" aria-pressed="' + demo + '">夕殼蟹試走</button></nav>';
    if(this.showBook) {
      this.routeKey = '';
      const list = TIDAL_DISCOVERIES.map((entry,index) => {
        const owns=seen.has(entry.id), number=String(index+1).padStart(2,'0');
        return '<button type="button" data-tidal-card="' + entry.id + '" aria-pressed="' + (note?.id===entry.id) + '">' +
          '<small>' + number + ' · ' + (entry.tide==='low' ? '低潮' : '高水位') + '</small><strong>' +
          (owns ? entry.name : '未發現') + '</strong></button>';
      }).join('');
      const detail = !note ? '<p class="bg-tidal-help">點開圖鑑項目查看線索。遇見後在瓶景點「觀察」才會收錄立繪。</p>' :
        seen.has(note.id) ? '<article class="bg-tidal-postcard"><img src="/art/tidal-discoveries/' + note.id + '.webp" alt="' +
          note.name + '立繪" width="480" height="600" decoding="async"><div><small>潮汐圖鑑</small><h3>' + note.name + '</h3><p>' +
          note.caption + '</p></div></article>' : '<article class="bg-tidal-clue"><strong>尚未發現</strong><p>' + note.hint +
          '</p><small>相鄰是上下左右，不算斜角。</small></article>';
      this.el.innerHTML = heading + viewNav + detail + '<div class="bg-tidal-entries">' + list + '</div>';
      const portrait = this.el.querySelector<HTMLImageElement>('.bg-tidal-postcard img');
      if (portrait && note) {
        const useFallback = () => { portrait.src = '/art/tidal-discoveries/' + note.id + '.svg'; };
        portrait.addEventListener('error', useFallback, { once: true });
        if (portrait.complete && portrait.naturalWidth === 0) {
          portrait.removeEventListener('error', useFallback);
          useFallback();
        }
      }
      this.water.setGarden(false);
      this.eel.bind();
      if (focusSelector) this.el.querySelector<HTMLElement>(focusSelector)?.focus({ preventScroll: true });
      return;
    }
    const cells = Array.from({ length: TIDAL_SIZE ** 2 }, (_, i) => {
      const point = { x: i % TIDAL_SIZE, y: Math.floor(i / TIDAL_SIZE) };
      const tile = model.tiles.find(t => eq(t, point));
      const reflection = effects.reflections.some(t => eq(t, point));
      const visitors = sightings.filter(item=>eq(item.at,point));
      const visitorNames: string[] = visitors.map(({id})=>TIDAL_DISCOVERIES.find(entry=>entry.id===id)!.name);
      const creatures = tidalVisitorMarkup(visitors.filter(({id})=>id!=='hermit' || !crab.length).map(({id})=>id));
      if (crab.length && eq(crab[crab.length-1],point) && !visitorNames.includes('夕殼蟹')) visitorNames.push('夕殼蟹停留處');
      const occupant = tile ? TIDAL_OBJECTS[tile.kind].name : '空格';
      const wet = tideCovers(point, model.tide);
      const steppingRock = tile?.kind === 'rock' && isTidalCrabSteppingRock(point,model.tide) && (demo || seen.has('hermit'));
      const signs = visitors.some(({id})=>!seen.has(id));
      return '<button type="button" data-cell="' + i + '" class="bg-tidal-cell' +
        (wet && demo ? ' is-wet' : '') + (steppingRock ? ' is-crab-stepping-rock' : '') + (!demo && eq(this.selected, point) ? ' is-selected' : '') +
        '" aria-label="第 ' + (point.y + 1) + ' 列，第 ' + (point.x + 1) + ' 格：' + occupant +
        (steppingRock ? '，石頂露出水面' : '') + (visitorNames.length ? '，' + visitorNames.join('、') : '') + '"' +
        (reflection ? ' data-reflection="true"' : '') +
        (tile?.kind === 'pool' ? ' data-tidal-water="pool"' : '') +
        (!editable || this.busy ? ' disabled' : '') + '>' + (tile ? sprite(tile.kind, 'bg-tidal-object') : '') +
        (reflection ? '<span class="bg-tidal-reflection"></span>' : '') +
        (signs ? '<span class="bg-tidal-sighting" aria-hidden="true"></span>' : '') +
        creatures + '</button>';
    }).join('');
    const high = model.tide === 'high', arrived = crab.at(-1)?.stop === 'wood';
    const stoneHops = crab.some(p=>p.stop === 'stepping-rock');
    const crabScene = crab.length ? arrived
      ? high ? stoneHops ? '漲潮淹過沙地，夕殼蟹踩著露出水面的石頂，繞回浮木。' : '漲潮了，夕殼蟹沿著仍露出的岸回到浮木。'
        : '夕殼蟹從潮水池出發，沿著露出的岸走到浮木。'
      : high ? '回浮木的路被水隔開了，夕殼蟹先在石上等退潮。試著移一塊潮痕石，或把浮木移到沒淹的岸上。'
        : '附近沒有走得到的浮木，夕殼蟹留在潮痕石旁探頭。'
      : high && seen.has('hermit') ? '原本的潮痕石淹深了。試著在水線旁擺一塊石，讓夕殼蟹有落腳處。' : '';
    const shellNote = shellEnabled
      ? '<p class="bg-tidal-shell-note" role="status"><strong>螺姬</strong> · ' +
        shellSpiritHint(stage, high, shellScene) + '</p>' : '';
    const shellReplay = shellScene ? '<button type="button" data-command="shell-replay">再看螺姬</button>' : '';
    const otherScene = effects.jelly && !demo ? '潮光水母浮上水面，池裡映出銀葉。' : '';
    const scene = [crabScene,otherScene].filter(Boolean).join(' ') || (high
      ? '潮水升高了。把潮水池放在淹水區，再將銀葉蘆葦擺在相鄰處。'
      : '退潮了。試著把潮水池和浮木放在同一塊潮痕石旁。');
    const choices = (Object.entries(TIDAL_OBJECTS) as [TidalObject, typeof TIDAL_OBJECTS[TidalObject]][])
      .map(([kind, option]) => '<button type="button" data-tool="' + kind +
        '" aria-pressed="' + (kind === this.tool) + '" title="' + option.detail + '">' + sprite(kind) + option.name + '</button>').join('');
    const observation = editable ? sightings.map(({id}) => {
      const entry=TIDAL_DISCOVERIES.find(item=>item.id===id)!;
      return seen.has(id) ? '<span class="bg-tidal-encounter">' + entry.name + ' · 已收錄</span>' :
        '<button type="button" data-observe="' + id + '"' + (this.busy ? ' disabled' : '') + '>觀察 ' + entry.name + '</button>';
    }).join('') : '';
    const tideButtons = (['low','high'] as const).map(t =>
      '<button type="button" data-tide="' + t + '" aria-pressed="' + (model.tide === t) +
      '"' + (this.busy ? ' disabled' : '') + '>' + (t === 'low' ? '低潮' : '高水位') + '</button>').join('');
    const gridButton = editable
      ? '<button type="button" data-command="grid" aria-pressed="' + this.showGrid + '">造景格線</button>' : '';
    const tideControls =
      '<div class="bg-tidal-toggles"><div role="group" aria-label="切換瓶景水位">' + tideButtons + '</div>' +
      gridButton + '</div>';
    this.el.innerHTML = heading + viewNav +
      (demo ? '<p class="bg-tidal-about">試走不花 BE、不改你的瓶景。先切水位對照路線，再挪動浮木看看牠會怎麼走。</p>' + tideControls +
        '<div class="bg-tidal-crab-actions"><button type="button" data-command="crab-move">浮木移到' +
        (this.crabDemoAlternate ? '左側' : '上方') +
        '</button><button type="button" data-command="crab-replay">再看一次</button></div>' :
        '<p class="bg-tidal-about">在這裡切換水位，看看潮水和訪客怎麼變。輕晃或輕拍只會起波，不會改水位。</p>' +
        tideControls + this.water.markup) +
      '<div class="bg-tidal-grid tide-' + model.tide + (demo ? ' is-crab-demo' : ' has-waterline') +
      ((demo || editable && this.showGrid) ? ' shows-grid' : '') +
      '" role="group" aria-label="潮汐瓶 8×8 造景">' + cells +
      (demo ? '' : this.shore.markup()) + tidalCrabMarkup(crab,demo || this.crabTrace,high) +
      (shellScene ? tidalShellSpiritMarkup(shellScene) : '') + '</div>' +
      '<p class="bg-tidal-scene" role="status">' + scene + '</p>' + shellNote +
      (shellReplay ? '<div class="bg-tidal-crab-actions">' + shellReplay + '</div>' : '') +
      (observation ? '<div class="bg-tidal-observations" aria-label="當前發現">' + observation + '</div>' : '') +
      (!demo && crab.length ? '<div class="bg-tidal-crab-actions"><button type="button" data-command="crab-replay">再看夕殼蟹走一趟</button>' +
        '<button type="button" data-command="crab-trace" aria-pressed="' + this.crabTrace + '">顯示蟹路</button></div>' : '') +
      (demo ? '' : editable ? '<div class="bg-tidal-tools" aria-label="造景工具">' +
        '<button type="button" data-tool="move" aria-pressed="' + (this.tool === 'move') + '">移動／交換</button>' +
        '<button type="button" data-tool="remove" aria-pressed="' + (this.tool === 'remove') + '">移除</button>' +
        choices + '</div><p class="bg-tidal-help">' +
        (this.selected ? '選擇目的地；已有物件會交換。' : this.tool === 'move' ?
          '先選一個物件，再選目的地。' : this.tool === 'remove' ? '選擇要移除的物件。' :
          '選擇放置位置；可免費覆蓋或移動物件。') + '</p>' :
        '<div class="bg-tidal-purchase"><div>' + (canPurchase ? '免費預覽 · 購買後可編輯整座瓶景' : '免費預覽 · 開啟第二瓶後可購買') + '<br><small>目前：' + fmt(balance) + ' BE</small></div>' +
        '<button type="button" data-command="buy"' + (this.busy || !canPurchase || balance < TIDAL_BOTTLE_COST ? ' disabled' : '') +
        '>購買 · ' + fmt(TIDAL_BOTTLE_COST) + ' BE</button></div>') +
      '<p class="bg-tidal-feedback" role="status">' + this.notice + '</p>';
    if (!demo) this.shore.draw(this.el,model.tide);
    this.water.setGarden(!demo);
    playTidalCrabWalk(this.el,crab,performance.now()-this.routeStarted);
    if (shellScene) this.shellSpirit.bind(this.el, shellScene, step => {
      const showFailure = () => {
        const note = this.el.querySelector('.bg-tidal-shell-note');
        if (note && this.el.open) note.append(' 這次沒有收錄，請點「再看螺姬」。');
      };
      void this.hooks.onMythicalWitness?.(step).then(saved => { if (!saved) showFailure(); }, showFailure);
    });
    const eel = !demo ? sightings.find(s=>s.id==='eel') : undefined;
    const cell = eel ? eel.at.y*TIDAL_SIZE+eel.at.x : undefined;
    this.eel.bind(cell===undefined ? null : this.el.querySelector<HTMLElement>('[data-cell="' + cell + '"]'));
    if (focusSelector) this.el.querySelector<HTMLElement>(focusSelector)?.focus({ preventScroll: true });
  }

  private async perform(op: () => Promise<boolean | undefined>, focus: string): Promise<void> {
    this.busy = true;
    this.notice = '';
    this.render();
    try {
      if (!await op()) this.notice = '這次沒有儲存，請稍後再試。';
    } catch {
      this.notice = '暫時無法儲存，沒有套用這次變更。';
    } finally {
      this.busy = false;
      if (this.el.open) this.render(focus);
    }
  }

  private async click(event: MouseEvent): Promise<void> {
    const target = (event.target as Element).closest<HTMLButtonElement>('button');
    if (!target) return;
    if (target.dataset.command === 'close') { this.el.close(); return; }
    if (target.dataset.command === 'motion') { await this.water.toggle(); return; }
    if (target.dataset.command === 'ripple') { this.water.tap(); return; }
    if (this.busy) return;
    if (target.dataset.command === 'grid') {
      if (!this.hooks.read().bottle) return;
      this.showGrid = !this.showGrid;
      this.render('[data-command="grid"]');
      return;
    }
    if (target.dataset.command === 'shell-replay') {
      this.shellSpirit.stop();
      this.render('[data-command="shell-replay"]');
      this.el.querySelector('.bg-tidal-grid')?.scrollIntoView({ block: 'nearest' });
      return;
    }
    if (target.dataset.command === 'crab-trace') {
      this.crabTrace = !this.crabTrace;
      this.render('[data-command="crab-trace"]');
      return;
    }
    if (target.dataset.command === 'crab-demo') {
      this.shoreReady = false;
      this.showCrabDemo = true;
      this.showBook = false;
      this.render('[data-command="crab-move"]');
      return;
    }
    if (target.dataset.command === 'crab-replay' || target.dataset.command === 'crab-move') {
      if (this.showCrabDemo && target.dataset.command === 'crab-move') this.crabDemoAlternate = !this.crabDemoAlternate;
      this.routeKey = '';
      this.render('[data-command="' + target.dataset.command + '"]');
      return;
    }
    if (target.dataset.command === 'book' || target.dataset.command === 'garden') {
      this.showCrabDemo = false;
      this.shoreReady = false;
      this.showBook = target.dataset.command === 'book';
      this.render('[data-command="' + target.dataset.command + '"]');
      return;
    }
    if (this.showCrabDemo) {
      const tide = target.dataset.tide;
      if (tide === 'low' || tide === 'high') {
        this.crabDemoTide = tide;
        this.render('[data-tide="' + tide + '"]');
      }
      return;
    }
    const card = TIDAL_DISCOVERIES.find(entry => entry.id === target.dataset.tidalCard);
    if (card) {
      this.selectedCard = card.id;
      this.render('[data-tidal-card="' + card.id + '"]');
      this.el.querySelector('.bg-tidal-postcard, .bg-tidal-clue')?.scrollIntoView({block:'nearest'});
      return;
    }
    const encounter = TIDAL_DISCOVERIES.find(entry => entry.id === target.dataset.observe);
    if (encounter) {
      await this.perform(async () => {
        if (!collectTidalDiscovery(this.hooks.read().bottle, encounter.id) || !await this.hooks.collect(encounter.id)) return false;
        this.selectedCard = encounter.id;
        this.showBook = true;
        return true;
      }, '[data-tidal-card="' + encounter.id + '"]');
      this.el.querySelector('.bg-tidal-postcard')?.scrollIntoView({block:'nearest'});
      return;
    }
    if (target.dataset.command === 'buy') {
      await this.perform(this.hooks.buy, '[data-tide="low"]');
      return;
    }
    const tide = target.dataset.tide as Tide | undefined;
    const bottle = this.hooks.read().bottle;
    if (tide) {
      const focus = '[data-tide="' + tide + '"]';
      if (bottle) await this.perform(() => this.hooks.edit({ type: 'tide', tide }), focus);
      else { this.previewTide = tide; this.render(focus); }
      return;
    }
    const tool = target.dataset.tool as Tool | undefined;
    if (tool) {
      this.tool = tool;
      this.showGrid = true;
      this.selected = undefined;
      this.render('[data-tool="' + tool + '"]');
      return;
    }
    const { cell } = target.dataset;
    if (!bottle || cell === undefined) return;
    const at = { x: Number(cell) % TIDAL_SIZE, y: Math.floor(Number(cell) / TIDAL_SIZE) };
    const focus = '[data-cell="' + cell + '"]';
    let action: TidalEdit;
    if (this.tool === 'move') {
      if (!this.selected) {
        if (!bottle.tiles.some(t => eq(t, at))) return;
        this.selected = at;
        this.showGrid = true;
        this.render(focus);
        return;
      }
      action = { type: 'move', from: this.selected, to: at };
      this.selected = undefined;
    } else if (this.tool === 'remove') action = { type: 'remove', at };
    else action = { type: 'place', at, kind: this.tool };
    await this.perform(() => this.hooks.edit(action), focus);
  }
}
