import {
  createTidalBottle, tideCovers, tidalEffects, TIDAL_BOTTLE_COST, TIDAL_OBJECTS, TIDAL_SIZE,
  type TidalBottle, type TidalEdit, type TidalObject, type TidalPoint, type Tide,
} from '@/engine/tidalBottle';
import './tidalBottle.css';

type Tool = 'move' | 'remove' | TidalObject;

export interface TidalBottlePanelHooks {
  read: () => { bottle?: TidalBottle; balance: number; canPurchase: boolean };
  buy: () => Promise<boolean | undefined>;
  edit: (action: TidalEdit) => Promise<boolean | undefined>;
}

const art: Record<TidalObject | 'hermit' | 'jelly', string> = {
  pool: '<ellipse cx="20" cy="27" rx="15" ry="7" fill="#568b90" stroke="#aacacc"/><path d="M10 27q10 4 20 0m-15-2 8-1" fill="none" stroke="#a8ddd8"/><path d="m5 27 3-7 5 1M27 22l4-3 4 7" fill="none" stroke="#c6ccb2" stroke-width="2"/>',
  reed: '<ellipse cx="20" cy="30" rx="12" ry="4" fill="#5a887a"/><path d="M17 30q0-12-4-21m8 21q1-13 7-24m-6 26q5-10 12-13M16 30q-4-8-9-9" fill="none" stroke="#9fc795" stroke-width="2" stroke-linecap="round"/><path d="M14 14q-7-2-6-8q7 1 6 8m12 0q0-9 7-10q0 7-7 10" fill="#d1de9f"/>',
  rock: '<ellipse cx="20" cy="31" rx="14" ry="4" fill="#525f69"/><path d="m6 29 4-10 8-5 11 2 6 12-8 4-14-1z" fill="#909da4" stroke="#c3c3ae"/><path d="m10 20 9 5 10-8m-10 8 2 6M8 28l5-2" fill="none" stroke="#64777b"/>',
  wood: '<ellipse cx="20" cy="31" rx="16" ry="4" fill="#536761"/><path d="M5 29 10 24 21 23 32 15 35 21 26 27 20 31 10 32z" fill="#ae8d68" stroke="#dfbd90"/><path d="m13 27 7-1 9-7m-10 7-2-6" fill="none" stroke="#715a44" stroke-width="2"/>',
  hermit: '<path d="M9 28q-5-5-5 0l3 4m3-3-4 6m7-6-3 6" fill="none" stroke="#fcba82" stroke-width="2"/><path d="M8 29q-1-10 7-15 11-5 15 6l1 8-9 3z" fill="#e4a07e" stroke="#ffe1ad"/><path d="M15 24q0-6 6-5t3 6" fill="none" stroke="#a35e51"/><circle cx="9" cy="24" r="1.5" fill="#392e3b"/>',
  jelly: '<path d="M6 23q0-14 14-15 14 1 14 15-14 5-28 0z" fill="#b5ecf0" stroke="#e9ffff" stroke-width="1.2"/><path d="M13 24q-4 4 0 10m7-9q5 5 0 11m7-11q-4 4 0 8" fill="none" stroke="#dafbff" stroke-width="1.5"/><circle cx="16" cy="20" r="1" fill="#41648b"/><circle cx="24" cy="20" r="1" fill="#41648b"/>',
};
const svg = (id: keyof typeof art, extra = '') =>
  '<svg viewBox="0 0 40 40" aria-hidden="true" class="' + extra + '">' + art[id] + '</svg>';
const fmt = (n: number) => n.toLocaleString('zh-TW');
const eq = (a: TidalPoint | undefined, b: TidalPoint) => a?.x === b.x && a.y === b.y;

export class TidalBottlePanel {
  private readonly el = document.createElement('dialog');
  private previewTide: Tide = 'low';
  private tool: Tool = 'move';
  private selected?: TidalPoint;
  private busy = false;
  private notice = '';
  private opener?: HTMLElement;

  constructor(private readonly hooks: TidalBottlePanelHooks) {
    this.el.className = 'bg-tidal-panel';
    this.el.setAttribute('aria-label', '潮汐瓶');
    this.el.addEventListener('click', e => { void this.click(e); });
    this.el.addEventListener('close', () => this.opener?.focus());
    document.body.append(this.el);
  }

  open(): void {
    if (this.el.open) return;
    this.opener = document.activeElement instanceof HTMLElement ? document.activeElement : undefined;
    this.previewTide = 'low';
    this.selected = undefined;
    this.tool = 'move';
    this.notice = '';
    this.render();
    this.el.showModal();
    this.el.querySelector<HTMLElement>('[data-command="close"]')?.focus();
  }

  private render(focusSelector?: string): void {
    const { bottle, balance, canPurchase } = this.hooks.read();
    const model = bottle ?? { ...createTidalBottle(), tide: this.previewTide };
    const effects = tidalEffects(model);
    const cells = Array.from({ length: TIDAL_SIZE ** 2 }, (_, i) => {
      const point = { x: i % TIDAL_SIZE, y: Math.floor(i / TIDAL_SIZE) };
      const tile = model.tiles.find(t => eq(t, point));
      const reflection = effects.reflections.some(t => eq(t, point));
      const resident = eq(effects.hermit, point) ? 'hermit' : eq(effects.jelly, point) ? 'jelly' : '';
      const occupant = tile ? TIDAL_OBJECTS[tile.kind].name : '空格';
      const wet = tideCovers(point, model.tide);
      return '<button type="button" data-cell="' + i + '" class="bg-tidal-cell' +
        (wet ? ' is-wet' : '') + (eq(this.selected, point) ? ' is-selected' : '') +
        '" aria-label="第 ' + (point.y + 1) + ' 列，第 ' + (point.x + 1) + ' 格：' + occupant +
        (resident === 'hermit' ? '，夕殼蟹' : resident === 'jelly' ? '，潮光水母' : '') + '"' +
        (reflection ? ' data-reflection="true"' : '') +
        (resident ? ' data-resident="' + resident + '"' : '') +
        (!bottle || this.busy ? ' disabled' : '') + '>' + (tile ? svg(tile.kind, 'bg-tidal-object') : '') +
        (reflection ? '<span class="bg-tidal-reflection"></span>' : '') +
        (resident ? svg(resident, 'bg-tidal-resident') : '') + '</button>';
    }).join('');
    const scene = effects.hermit ? '夕殼蟹在石縫整理牠的殼。' : effects.jelly ?
      '潮光水母浮上水面，池裡映出銀葉。' : model.tide === 'low' ?
      '退潮了。試著把潮水池和浮木放在同一塊潮痕石旁。' :
      '潮水升高了。把潮水池放在淹水區，再將銀葉蘆葦擺在相鄰處。';
    const choices = (Object.entries(TIDAL_OBJECTS) as [TidalObject, typeof TIDAL_OBJECTS[TidalObject]][])
      .map(([kind, option]) => '<button type="button" data-tool="' + kind +
        '" aria-pressed="' + (kind === this.tool) + '" title="' + option.detail + '">' + svg(kind) + option.name + '</button>').join('');
    this.el.innerHTML = '<header class="bg-tidal-header"><div><small>第三瓶・潮間微森</small><h2>潮汐瓶</h2></div>' +
      '<button type="button" data-command="close" aria-label="關閉潮汐瓶">✕</button></header>' +
      '<p class="bg-tidal-about">同一座小森，退潮與漲潮會有不同住客。這裡只供造景，不增加被動 BE。</p>' +
      '<div class="bg-tidal-toggles" aria-label="切換水位">' +
      ('low high'.split(' ') as Tide[]).map(t => '<button type="button" data-tide="' + t + '" aria-pressed="' +
        (model.tide === t) + '"' + (this.busy ? ' disabled' : '') + '>' + (t === 'low' ? '低潮' : '高水位') + '</button>').join('') + '</div>' +
      '<div class="bg-tidal-grid tide-' + model.tide + '" role="group" aria-label="潮汐瓶 8×8 造景">' + cells + '</div>' +
      '<p class="bg-tidal-scene" role="status">' + scene + '</p>' +
      (bottle ? '<div class="bg-tidal-tools" aria-label="造景工具">' +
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
    if (this.busy) return;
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
