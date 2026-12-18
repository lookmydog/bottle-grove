import { FOX_INVITE_COST } from '@/engine/foxInvitation';
import { FROST_INVITE_COST } from '@/engine/frostInvitation';
import { SILVER_INVITE_COST } from '@/engine/silverInvitation';
import { BIRD_INVITATIONS, birdInviteFacilities } from '@/engine/birdInvitations';
import { makeSilverInvitationPanel } from '@/ui/silverInvitationPanel';
import type { SilverPlace,SilverQuote } from '@/engine/silverInvitation';
import { makeFrostInvitationPanel } from '@/ui/frostInvitationPanel';
import type { FrostInviteChoice, FrostInviteQuote } from '@/engine/frostInvitation';
import { makeFoxInvitationPanel } from '@/ui/foxInvitationPanel';
import type { FoxInvitationQuote, FoxInvitePlace } from '@/engine/foxInvitation';
import { facilitySkinPath, ornamentArtPath } from '@/config/workshopArt';
import { birdPhotoTitles, type BirdPhotoActivity } from '@/engine/duskBirdResident';
import { WATER_STYLES, WATER_DESIGN_COST, makeWaterDesign, planWaterDesign,
  type WaterDesignbook, type WaterDraft, type WaterStyle } from '@/engine/waterDesign';
import { TERRARIUM_CONFIG } from '@/config/terrariumConfig';
import type { PlacedTile } from '@/engine/terrariumCalculator';
import type { FestivalAction, FestivalPlan, FestivalPoint, MistFestival } from '@/engine/mistFestival';
import { activeCommissionForWeather, COMMISSIONS, commissionIds, commissionAnchors, planCommission,
  type CommissionId, type CommissionPlan, type GardenCommissions } from '@/engine/gardenCommission';
import { ANIMATED_STYLES, type AnimatedStyle, BASES, FRAMES, ORNAMENTS, FACILITY_SKINS, POSTCARD_COST, MAX_SCENE_CARDS, type BottleDecor, type DecorAction, type SceneCard } from '@/engine/bottleDecor';
import type { BottleId } from '@/engine/bottleSystem';
import { openBottleDraft, swapDraftTiles, type BottleDraft } from '@/engine/bottleDraft';
import { composeBirdDiptych, saveScenePhoto } from '@/render/sceneCamera';
import type { DuskBirdResident } from '@/engine/duskBirdResident';
import type { BirdInviteChoice } from '@/engine/birdInvitations';
import { makeBirdInvitationPanel } from '@/ui/birdInvitationPanel';
import './bottleWorkshop.css';

type Tab = 'looks' | 'ornaments' | 'photos' | 'festival' | 'facility-skins';
export type DecorTool = { type: 'place'; id: string } | { type: 'remove' } | null;
type Snapshot = {
  bottle: BottleId; balance: number; decor?: BottleDecor; festival?: MistFestival;
  tiles: readonly PlacedTile[]; hasSecond: boolean; hasPostcardExhibit?: boolean; commissions?: GardenCommissions;
  ambience: string; waterDesignbook?: WaterDesignbook; resident?: DuskBirdResident; foxInvitation?: FoxInvitationQuote; frostInvitation?: FrostInviteQuote; silverInvitation?: SilverQuote;
};
interface Options {
  openPostcardFrame: () => void;
  editPostcardExhibit: () => void;
  readPostcardExhibit: () => void;
  previewTrim: (theme: AnimatedStyle | undefined) => void;
  confirmLargeOrnament: () => void;
  edit: (action: DecorAction) => Promise<boolean | undefined>;
  setTool: (tool: DecorTool) => void;
  capture: (homecoming?: boolean) => SceneCard;
  toast: (message: string) => void;
  switchBottle: (bottle: BottleId) => Promise<boolean | undefined>;
  festivalEdit: (id: CommissionId, action: FestivalAction) => Promise<boolean | undefined>;
  previewFestival: (id: CommissionId, anchor?: FestivalPoint) => void;
  stopFestivalPreview: () => void;
  replayFestival: (id: CommissionId) => void;
  previewRainLanternDraft: (draft: BottleDraft, anchor: FestivalPoint) => void;
  applyRainLanternDraft: (draft: BottleDraft) => Promise<boolean | undefined>;
  previewWaterDesign: (draft: WaterDraft) => void;
  replayWaterDesign: (style: WaterStyle) => void;
  saveWaterDesign: (draft: WaterDraft) => Promise<boolean | undefined>;
  playBirdInvitation: (choice: BirdInviteChoice) => Promise<boolean | undefined>;
  playFoxInvitation: (place: FoxInvitePlace) => Promise<boolean | undefined>;
  playSilverInvitation: (place:SilverPlace) => Promise<boolean | undefined>;
  playFrostInvitation: (choice: FrostInviteChoice) => Promise<boolean | undefined>;
}

export const bottleNames: Record<BottleId, string> = { original: '原始瓶', second: '第二瓶' };
const money = (n: number) => n.toLocaleString('zh-TW') + ' BE';
const openingNames: Record<FestivalPlan['opening'], string> = {
  water: '泉水先亮', tree: '樹冠先亮', light: '霧光開場'
};
const date = (n: number) => new Date(n).toLocaleDateString('zh-TW');

function el<K extends keyof HTMLElementTagNameMap>(tag: K, label?: string, className?: string): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  if (label) n.textContent = label;
  if (className) n.className = className;
  return n;
}

function button(label: string, run: () => void, disabled = false): HTMLButtonElement {
  const b = el('button', label);
  b.type = 'button';
  b.disabled = disabled;
  b.onclick = run;
  return b;
}

export class BottleWorkshop {
  private paintedSwatch(fallback: string, src: string): HTMLElement {
    const swatch = el('span', fallback, 'bg-workshop-swatch bg-workshop-skin-art');
    swatch.setAttribute('aria-hidden', 'true');
    const art = new Image();
    art.alt = '';
    art.width = art.height = 48;
    art.decoding = 'async';
    art.addEventListener('load', () => swatch.replaceChildren(art), { once: true });
    art.src = src;
    return swatch;
  }

  private readonly dialog = el('dialog', undefined, 'bg-workshop');
  private readonly content = el('div');
  private readonly balance = el('span');
  private readonly message = el('p', undefined, 'bg-workshop-notice');
  private readonly toolRow = el('div', undefined, 'bg-workshop-tool');
  private readonly toolLabel = el('span');
  private readonly placeLargeButton: HTMLButtonElement;
  private readonly featured = el('button', undefined, 'bg-workshop-feature');
  private readonly featureImage = el('img');
  private readonly featureLabel = el('span');
  private readonly homecomingButton: HTMLButtonElement;
  private readonly birdPhotoButton: HTMLButtonElement;
  private readonly birdDrafts = new Map<string, { activity: BirdPhotoActivity; card: SceneCard }>();
  private readonly trimRow = el('div', undefined, 'bg-workshop-tool bg-trim-transport');
  private readonly trimCaption = el('span');
  private readonly festivalRow = el('div', undefined, 'bg-workshop-tool bg-festival-transport');
  private readonly festivalCaption = el('span');
  private readonly festivalTransportButton: HTMLButtonElement;
  private readonly festivalCloseButton: HTMLButtonElement;
  private festivalSelection = '';
  private commission: CommissionId = 'mist';
  private syncFestivalSelection = false;
  private festivalPreview?: CommissionPlan;
  private scenePreviewLabel?: string;
  private repeatScenePreview?: () => void;
  private waterStyle: WaterStyle = 'relay';
  private readonly lanternSelections: Partial<Record<BottleId, { from: string; to: string }>> = {};
  private snap!: Snapshot;
  private readonly postcardExhibitButton: HTMLButtonElement;
  private tab: Tab = 'looks';
  private birdInvitesOpen = false;
  private activeInvite?: 'silver'|'frost'|'fox'|'deliver'|'bathe';
  private draft: SceneCard | null = null;
  private diptychId?: string;
  private homecomingDraft: SceneCard | null = null;
  private busy = false;
  private notice = '';

  constructor(root: HTMLElement, private readonly options: Options) {
    const toolbar = root.querySelector<HTMLElement>('.bg-workshop-toolbar') ?? el('div', undefined, 'bg-workshop-toolbar');
    toolbar.prepend(button('🪴 工坊', () => this.open('looks')), button('📷 拍照', () => this.capture()));
    this.featured.type = 'button';
    this.featureImage.alt = '';
    this.featured.append(this.featureImage, this.featureLabel);
    this.featured.onclick = () => this.open('photos');
    this.featured.hidden = true;
    this.toolRow.hidden = true;
    this.placeLargeButton = button('確認放置', () => this.options.confirmLargeOrnament(),true);
    this.placeLargeButton.hidden = true;
    this.placeLargeButton.dataset.ref = 'confirmLargeOrnament';
    this.toolLabel.setAttribute('role','status');
    const finishTool = button('完成', () => this.cancelTool());
    finishTool.className = 'bg-ornament-finish';
    this.toolRow.append(this.toolLabel, this.placeLargeButton, finishTool);
    this.homecomingButton = button('🌙 查看歸家留影', () => this.open('photos'));
    this.homecomingButton.hidden = true;
    this.homecomingButton.dataset.ref = 'homecomingPhoto';
    this.birdPhotoButton = button('🐦 查看拾光雀生活照', () => this.open('photos'));
    this.birdPhotoButton.dataset.ref = 'residentBirdPhoto';
    this.birdPhotoButton.hidden = true;
    this.postcardExhibitButton = button('看展', () => this.options.readPostcardExhibit());
    this.postcardExhibitButton.hidden = true;
    this.postcardExhibitButton.setAttribute('aria-label','看明信片展');
    toolbar.append(this.featured, this.homecomingButton, this.birdPhotoButton,this.postcardExhibitButton);
    this.festivalTransportButton = button('重播', () => {
      if (this.repeatScenePreview) this.repeatScenePreview();
      else if (this.festivalPreview) this.options.previewFestival(this.festivalPreview.commission, this.festivalPreview.anchor);
      else {
        const id = this.activeCommission();
        if (id) this.options.replayFestival(id);
      }
    });
    this.festivalTransportButton.dataset.ref = 'festivalReplay';
    this.festivalCloseButton = button('結束試景', () => this.options.stopFestivalPreview());
    this.festivalCloseButton.dataset.ref = 'festivalExit';
    const design = button('委託', () => this.open('festival'));
    this.festivalRow.append(this.festivalCaption, this.festivalTransportButton, design, this.festivalCloseButton);
    this.festivalRow.hidden = true;
    this.festivalRow.dataset.ref = 'festivalTransport';
    this.festivalCaption.setAttribute('role', 'status');
    if (toolbar.parentElement) toolbar.after(this.festivalRow,this.toolRow);
    else root.querySelector('.bg-bottle-row')?.after(toolbar,this.festivalRow,this.toolRow);

    this.trimRow.hidden = true;
    this.trimCaption.setAttribute('role','status');
    this.trimRow.append(this.trimCaption, button('結束試穿', () => this.open('looks')));
    this.festivalRow.after(this.trimRow);

    const header = el('header');
    const heading = el('div');
    const title = el('h2', '瓶架工坊');
    title.id = 'bg-workshop-title';
    this.dialog.setAttribute('aria-labelledby', title.id);
    this.message.setAttribute('role', 'status');
    heading.append(title, this.balance);
    header.append(heading, button('關閉', () => this.dialog.close()));
    this.dialog.append(header, this.message, this.content);
    root.append(this.dialog);
  }

  update(snap: Snapshot, render = true): void {
    if (this.syncFestivalSelection || !this.snap || this.snap.bottle !== snap.bottle) {
      this.syncFestivalSelection = false;
      const existing = this.commission === 'mist' ? snap.festival : snap.commissions?.[this.commission];
      const point = existing?.bottles[snap.bottle]?.anchor;
      this.festivalSelection = point ? `${point.x},${point.y}` : '';
    }
    this.snap = snap;
    this.postcardExhibitButton.hidden = !snap.hasPostcardExhibit;
    this.updateFestivalTransport();
    this.homecomingButton.hidden = this.homecomingDraft?.bottle !== snap.bottle;
    this.birdPhotoButton.hidden = ![...this.birdDrafts.values()].some(({ card }) => card.bottle === snap.bottle);
    this.balance.textContent = bottleNames[snap.bottle] + ' · ' + money(snap.balance);
    const id = snap.decor?.bottles[snap.bottle]?.featuredCardId;
    const featured = id ? snap.decor?.cards.find(card => card.id === id && card.bottle === snap.bottle) : undefined;
    this.featured.hidden = !featured;
    if (featured) {
      if (this.featureImage.getAttribute('src') !== featured.image) this.featureImage.src = featured.image;
      this.featureLabel.textContent = featured.bottleName + ' · ' + date(featured.takenAt);
    } else this.featureImage.removeAttribute('src');
    if (render && this.dialog.open && !this.busy) this.render();
  }

  setTrimDemo(theme?: AnimatedStyle): void {
    this.trimCaption.textContent = theme ? `試穿 · ${ANIMATED_STYLES[theme].title}（不扣 BE）` : '';
    this.trimRow.hidden = !theme;
  }

  resetBottle(clearHomecoming = false): void {
    this.options.previewTrim(undefined);
    if (clearHomecoming) {
      this.homecomingDraft = null;
      this.birdDrafts.clear();
      this.birdPhotoButton.hidden = true;
      this.syncFestivalSelection = true;
      delete this.lanternSelections.original;
      delete this.lanternSelections.second;
    }
    this.festivalPreview = undefined;
    this.scenePreviewLabel = undefined;
    this.repeatScenePreview = undefined;
    this.festivalRow.hidden = true;
    this.draft = null;
    this.notice = '';
    this.cancelTool();
    if (this.dialog.open) this.dialog.close();
  }

  isOpen(): boolean { return this.dialog.open; }

  setFestivalPreview(plan?: CommissionPlan, label?: string, repeat?: () => void): void {
    this.festivalPreview = plan;
    this.scenePreviewLabel = label;
    this.repeatScenePreview = repeat;
    this.updateFestivalTransport();
  }

  private activeCommission(): CommissionId | undefined {
    const ids = commissionIds.filter(id => {
      const setting = this.commissionSave(id)?.bottles[this.snap.bottle];
      return setting?.enabled && (id !== 'rain_lantern' ||
        Boolean(planCommission(id,this.snap.tiles,TERRARIUM_CONFIG.gridSize,setting.anchor).rainLantern));
    });
    return activeCommissionForWeather(this.snap.ambience, id => ids.includes(id)) ??
      ids.find(id => id === this.commission) ?? ids[0];
  }

  private commissionSave(id: CommissionId): MistFestival | undefined {
    return id === 'mist' ? this.snap.festival : this.snap.commissions?.[id];
  }

  private updateFestivalTransport(): void {
    if (!this.snap) return;
    const preview = this.festivalPreview;
    const active = this.activeCommission();
    this.festivalRow.hidden = !preview && !active;
    this.festivalCloseButton.hidden = !preview;
    const text = preview ? '試景 · ' + (this.scenePreviewLabel ?? COMMISSIONS[preview.commission].title) : active ? COMMISSIONS[active].title : '';
    if (this.festivalCaption.textContent !== text) this.festivalCaption.textContent = text;
  }

  setBirdPhoto(activity: BirdPhotoActivity, card: SceneCard): void {
    this.birdDrafts.set(card.bottle + ':' + activity, { activity, card });
    this.birdPhotoButton.hidden = false;
  }

  private async pairBirdPhotos(leaf: SceneCard, spring: SceneCard): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    try {
      const image = await composeBirdDiptych(leaf.image, spring.image);
      if (this.snap.bottle !== leaf.bottle) return;
      const id = crypto.randomUUID();
      this.draft = { id, bottle: leaf.bottle, bottleName: leaf.bottleName, takenAt: Date.now(), image };
      this.diptychId = id;
      this.notice = '雙格生活照已合成，可免費下載，或印成明信片收藏。';
    } catch {
      this.notice = '合成失敗，兩張原照片仍在。';
    } finally {
      this.busy = false;
      if (this.dialog.open) this.render();
    }
  }

  captureHomecoming(): void {
    this.homecomingDraft = this.options.capture(true);
    this.homecomingButton.hidden = false;
  }

  cancelTool(): void { this.setTool(null); }

  showLargeOrnamentHint(label: string, ready: boolean): void {
    this.toolLabel.textContent = label;
    this.placeLargeButton.disabled = !ready;
  }

  private setTool(tool: DecorTool): void {
    this.toolRow.hidden = !tool;
    this.placeLargeButton.hidden = true;
    this.placeLargeButton.disabled = true;
    if (tool?.type === 'place') {
      const item = ORNAMENTS.find(x => x.id === tool.id);
      if (item?.span) {
        this.placeLargeButton.hidden = false;
        this.showLargeOrnamentHint('點 2×2 空地的後角 · ' + money(item.cost), false);
      } else if (item) this.toolLabel.textContent = '點空格放置' + item.label + ' · 每件 ' + money(item.cost);
    } else if (tool?.type === 'remove') this.toolLabel.textContent = '點小物占用的任何一格即可收起（不退 BE）';
    this.options.setTool(tool);
  }

  private open(tab: Tab): void {
    this.options.previewTrim(undefined);
    if (!this.snap) return;
    this.cancelTool();
    if (!this.dialog.open) this.dialog.showModal();
    this.birdInvitesOpen = false;
    this.activeInvite = undefined;
    this.tab = tab;
    this.notice = '';
    this.render();
  }

  private capture(): void {
    try {
      this.draft = this.options.capture();
      this.open('photos');
      this.notice = '拍照和下載免費，也能印成一張瓶景明信片。';
      this.render();
    } catch {
      this.options.toast('這次沒拍到畫面，請再試一次。');
    }
  }

  private async edit(action: DecorAction, message: string): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.notice = '';
    try {
      if (await this.options.edit(action)) {
        if (action.type === 'print') {
          if (this.draft?.id === action.card.id) this.draft = null;
          for (const [key, { card }] of this.birdDrafts) {
            if (card.id === action.card.id) this.birdDrafts.delete(key);
          }
          this.birdPhotoButton.hidden = ![...this.birdDrafts.values()].some(({ card }) => card.bottle === this.snap.bottle);
          if (this.homecomingDraft?.id === action.card.id) {
            this.homecomingDraft = null;
            this.homecomingButton.hidden = true;
          }
        }
        this.notice = message;
      } else this.notice = '未完成，請確認 BE 或收藏空間後再試。';
    } catch {
      this.notice = '存檔沒有完成，未扣 BE，請再試一次。';
    } finally {
      this.busy = false;
      if (this.dialog.open) this.render();
    }
  }

  private renderInvitations(): void {
    const { balance, silverInvitation, frostInvitation, foxInvitation } = this.snap;
    const page = el('section', undefined, 'bg-invite-page');
    const heading = el('div', undefined, 'bg-invite-heading');
    heading.append(el('h3', '訪客邀請'), el('p', '每次確認才扣 BE，只演出一場。自然來訪免費。'));
    const list = el('div', undefined, 'bg-invite-list');
    page.append(heading, list);
    this.content.append(page);

    const closeOnSuccess = <T>(play: (choice:T) => Promise<boolean|undefined>) => async (choice:T) => {
      if (!await play(choice)) return false;
      this.dialog.close();
      return true;
    };
    type Entry = {
      id: NonNullable<BottleWorkshop['activeInvite']>;
      visitor: string; event: string; icon: string; cost: number;
      ready: boolean; status?: string; panel: () => HTMLElement;
    };
    const entries: Entry[] = [];
    if (silverInvitation) entries.push({
      id:'silver', visitor:'芬里爾', event:'銀絲邀請', icon:'🐺', cost:SILVER_INVITE_COST, ready:silverInvitation.ready,
      panel:() => makeSilverInvitationPanel(silverInvitation, balance, closeOnSuccess(this.options.playSilverInvitation))
    });
    if (frostInvitation) entries.push({
      id:'frost', visitor:'冰晶小仙子', event:'霜窗來信', icon:'❄️', cost:FROST_INVITE_COST, ready:frostInvitation.ready,
      panel:() => makeFrostInvitationPanel(frostInvitation, balance, closeOnSuccess(this.options.playFrostInvitation))
    });
    if (foxInvitation) entries.push({
      id:'fox', visitor:'九尾狐', event:'幻化成人', icon:'🦊', cost:FOX_INVITE_COST, ready:foxInvitation.ready,
      panel:() => makeFoxInvitationPanel(foxInvitation, balance, closeOnSuccess(this.options.playFoxInvitation))
    });
    for (const activity of ['deliver', 'bathe'] as const) {
      const { trees, destinations } = birdInviteFacilities(this.snap.tiles, activity);
      const home = this.snap.resident?.bottle;
      const ready = home === this.snap.bottle && !!trees.length && !!destinations.length;
      entries.push({
        id:activity, visitor:'拾光雀', event:activity==='deliver'?'金葉邀請':'泉邊浴葉', icon:'🐦', cost:BIRD_INVITATIONS[activity].cost,
        ready, status:home && home!==this.snap.bottle?'在另一瓶':undefined,
        panel:() => makeBirdInvitationPanel(this.snap, activity, closeOnSuccess(this.options.playBirdInvitation), async bottle => {
          if (await this.options.switchBottle(bottle)) {
            this.open('looks');
            this.birdInvitesOpen = true;
            this.activeInvite = activity;
            this.render();
          }
        })
      });
    }

    const canInvite = (entry:Entry) => entry.ready && balance >= entry.cost;
    entries.sort((a,b) => Number(canInvite(b))-Number(canInvite(a)));
    const rows = entries.map(entry => {
      const row = el('div', undefined, 'bg-invite-row');
      const toggle = button('', () => {
        this.activeInvite = this.activeInvite===entry.id ? undefined : entry.id;
        sync();
      });
      toggle.className = 'bg-invite-toggle';
      toggle.dataset.inviteEntry = entry.id;
      const icon = el('span', entry.icon, 'bg-invite-icon');
      icon.setAttribute('aria-hidden', 'true');
      const label = el('span', undefined, 'bg-invite-label');
      label.append(el('strong', entry.visitor), el('span', entry.event));
      const facts = el('span', undefined, 'bg-invite-facts');
      const status = el('span', canInvite(entry)?'可邀請':entry.ready?'BE 不足':entry.status??'待符合條件', 'bg-invite-status');
      status.dataset.ready = String(canInvite(entry));
      facts.append(el('strong', entry.cost.toLocaleString('zh-TW')+' BE'), status);
      const arrow = el('span', '⌄', 'bg-invite-arrow');
      arrow.setAttribute('aria-hidden','true');
      toggle.append(icon,label,facts,arrow);
      const details = el('div', undefined, 'bg-invite-details');
      details.id = 'bg-invite-details-'+entry.id;
      toggle.setAttribute('aria-controls',details.id);
      row.append(toggle,details);
      list.append(row);
      return {entry,toggle,details};
    });
    const sync = () => {
      for (const {entry,toggle,details} of rows) {
        const open = this.activeInvite===entry.id;
        toggle.setAttribute('aria-expanded',String(open));
        details.hidden = !open;
        if (open && !details.firstElementChild) details.append(entry.panel());
      }
    };
    sync();
  }

  private render(): void {
    const { bottle, decor } = this.snap;
    const style = decor?.bottles[bottle];
    this.message.textContent = this.notice;
    this.message.hidden = !this.notice;
    const nav = el('nav', undefined, 'bg-workshop-tabs');
    const tabs: [Tab, string][] = [['looks', '底座與瓶框'], ['facility-skins', '設施外觀'], ['ornaments', '庭園小物'], ['photos', '瓶景留影'], ['festival', '委託造景']];
    for (const [key, label] of tabs) {
      const b = button(label, () => { this.birdInvitesOpen = false; this.tab = key; this.notice = ''; this.render(); });
      b.setAttribute('aria-pressed', String(!this.birdInvitesOpen && this.tab === key));
      nav.append(b);
    }
    const birdTab = button('訪客邀請', () => { this.birdInvitesOpen = true; this.notice = ''; this.render(); });
    birdTab.setAttribute('aria-pressed', String(this.birdInvitesOpen));
    nav.append(birdTab, button('瓶邊相框', () => {
      this.dialog.close();
      this.options.openPostcardFrame();
    }));
    nav.append(button('明信片展', () => {
      this.dialog.close();
      this.options.editPostcardExhibit();
    }));
    this.content.replaceChildren(nav);

    if (this.birdInvitesOpen) {
      this.renderInvitations();
    } else if (this.tab === 'festival') {
      this.renderFestival();
    } else if (this.tab === 'looks') {
      this.content.append(el('p', '底座和瓶框不占格。買過後兩瓶都能使用，也能免費換回。'));
      const demos = el('div',undefined,'bg-trim-demos');
      for (const theme of ['christmas','rgb'] as const) {
        const {title,detail} = ANIMATED_STYLES[theme];
        const panel = el('section');
        panel.dataset.trimTheme = theme;
        const swatch = el('span',undefined,'bg-workshop-swatch');
        swatch.dataset.style = ANIMATED_STYLES[theme].frame;
        const tryIt = button('免費試穿整套', () => {
          this.dialog.close();
          this.options.previewTrim(theme);
        });
        tryIt.dataset.tryTrim = theme;
        tryIt.setAttribute('aria-label',`免費試穿${title}整套`);
        panel.append(swatch,el('strong',title),el('p',detail),tryIt);
        demos.append(panel);
      }
      this.content.append(demos);
      for (const [slot, title, choices] of [['base', '底座', BASES], ['frame', '瓶框', FRAMES]] as const) {
        this.content.append(el('h3', title));
        const list = el('div', undefined, 'bg-workshop-items');
        for (const item of choices) {
          const selected = (style?.[slot] ?? 'none') === item.id;
          const owned = item.cost === 0 || Boolean(decor?.owned[slot].includes(item.id));
          const chip = el('div', undefined, 'bg-workshop-item');
          const swatch = el('span', undefined, 'bg-workshop-swatch');
          swatch.dataset.style = item.id;
          const b = button(selected ? '使用中' : owned ? '套用 · 免費' : '購買 · ' + money(item.cost),
            () => {
              if (item.animation && !owned &&
                !window.confirm(`花費 ${money(item.cost)} 購買「${item.label}」？買過後兩瓶都能免費換上。`)) return;
              void this.edit({ type: 'style', slot, id: item.id }, '已換上' + item.label + '。');
            }, selected || (Boolean(item.animation) && !owned && this.snap.balance < item.cost));
          b.dataset.styleAction = slot + ':' + item.id;
          chip.append(swatch, el('strong', item.label), b);
          list.append(chip);
        }
        this.content.append(list);
      }
    } else if (this.tab === 'facility-skins') {
      this.content.append(el('p', '同瓶的同類設施一起換裝，不改位置、等級、產量或生態。買過後可在不同瓶子各自免費套用或換回。'));
      const list = el('div', undefined, 'bg-workshop-items');
      for (const item of FACILITY_SKINS) {
        const selected = style?.facilitySkins?.[item.facility] === item.id;
        const owned = decor?.ownedFacilitySkins?.includes(item.id) ?? false;
        const chip = el('div', undefined, 'bg-workshop-item');
        const label = selected ? '換回原樣 · 免費' : owned ? '套用 · 免費' : '購買並套用 · ' + money(item.cost);
        const b = button(label, () => void this.edit(
          { type: 'facilitySkin', facility: item.facility, id: selected ? null : item.id },
          selected ? '已換回原樣。' : '已換上' + item.label + '。'
        ));
        b.dataset.facilitySkin = item.id;
        b.setAttribute('aria-label', item.label + '：' + label);
        const swatch = this.paintedSwatch(item.icon, facilitySkinPath(item.id, 3));
        chip.append(swatch,
          el('strong', selected ? item.label + '（使用中）' : item.label), el('small', item.detail), b);
        list.append(chip);
      }
      this.content.append(list);
    } else if (this.tab === 'ornaments') {
      this.content.append(el('p', '每放一件才扣 BE。單格小物不影響生態，建造後會暫時被蓋住。大聖誕樹需要 2×2 空地，收起後才能在那四格建造。'));
      const groups = [
        ['🎄 耶誕擺設（不限天氣）', ORNAMENTS.filter(item => item.christmas)],
        ['日常小物', ORNAMENTS.filter(item => !item.seasonal && !item.crafted && !item.christmas)],
        ['季節造景（不限天氣）', ORNAMENTS.filter(item => item.seasonal)],
        ['工坊手作', ORNAMENTS.filter(item => item.crafted)]
      ] as const;
      for (const [title, pieces] of groups) {
        this.content.append(el('h3', title));
        const list = el('div', undefined, 'bg-workshop-items');
        for (const item of pieces) {
          const chip = el('div', undefined, 'bg-workshop-item');
          const b = button('放置 · ' + money(item.cost), () => {
            this.dialog.close();
            this.setTool({ type: 'place', id: item.id });
          });
          b.dataset.ornament = item.id;
          b.setAttribute('aria-label', '放置' + item.label + '，' + money(item.cost));
          chip.append(this.paintedSwatch(item.icon, ornamentArtPath(item.id)), el('strong', item.label));
          if (item.christmas) chip.append(el('small', item.span ? '2×2 · 4 格' : '1 格', 'bg-ornament-size'));
          chip.append(b);
          list.append(chip);
        }
        this.content.append(list);
      }
      this.content.append(button('收起小物（不退 BE）', () => {
        this.dialog.close();
        this.setTool({ type: 'remove' });
      }, !style?.ornaments.length));
    } else {
      this.content.append(el('p', '照片免費下載；印成明信片才扣 BE。兩瓶共用 ' +
        (decor?.cards.length ?? 0) + '/' + MAX_SCENE_CARDS + ' 張收藏空間。'));
      const homecoming = this.homecomingDraft?.bottle === bottle ? this.homecomingDraft : null;
      const birds = [...this.birdDrafts.values()].filter(({ card }) => card.bottle === bottle);
      const leaf = birds.find(p => p.activity === 'deliver');
      const spring = birds.find(p => p.activity === 'bathe');
      if (leaf && spring) {
        const pair = button('免費合成雙格生活照', () => void this.pairBirdPhotos(leaf.card, spring.card), this.busy);
        pair.dataset.ref = 'composeBirdDiptych';
        this.content.append(pair);
      }
      const drafts = [homecoming, this.draft, ...birds.map(({ card }) => card)].filter((card): card is SceneCard => Boolean(card));
      for (const card of drafts) {
        const bird = birds.find(photo => photo.card === card);
        const label = bird ? '拾光雀生活照 · ' + birdPhotoTitles[bird.activity]
          : card === homecoming ? '月影貓的歸家路 · 樹洞亮了'
          : card.id === this.diptychId ? '拾光雀的小日子 · 雙格生活照' : '這次拍的照片';
        const preview = this.card(card, label);
        preview.append(button('免費下載照片', () => saveScenePhoto(card.image, 'bottle-grove-' + card.takenAt + '.jpg')),
          button('印成明信片 · ' + money(POSTCARD_COST),
            () => void this.edit({ type: 'print', card }, '明信片已收藏，可以把它掛到瓶架。'),
            (decor?.cards.length ?? 0) >= MAX_SCENE_CARDS));
        this.content.append(preview);
      }
      if (!drafts.length) this.content.append(el('p', '關閉工坊，看到喜歡的畫面時點「拍照」。'));
      this.content.append(el('h3', bottleNames[bottle] + '的明信片'));
      const mine = decor?.cards.filter(card => card.bottle === bottle) ?? [];
      if (!mine.length) this.content.append(el('p', '這瓶還沒有收藏。'));
      for (const card of [...mine].reverse()) {
        const featured = style?.featuredCardId === card.id;
        const preview = this.card(card, featured ? '正在瓶架展示' : '收藏明信片');
        preview.append(button(featured ? '從瓶架取下' : '掛到瓶架', () =>
          void this.edit({ type: 'feature', id: featured ? null : card.id }, featured ? '已取下。' : '已掛到瓶架。')),
        button('刪除', () => {
          if (window.confirm('刪除這張明信片？不退回 BE。')) void this.edit({ type: 'discard', id: card.id }, '已刪除明信片。');
        }));
        this.content.append(preview);
      }
    }
  }

  private renderFestival(): void {
    const { bottle, hasSecond, tiles, balance } = this.snap;
    const id = this.commission;
    const def = COMMISSIONS[id];
    const festival = this.commissionSave(id);
    const current = festival?.bottles[bottle];
    const picker = el('div', undefined, 'bg-festival-buttons');
    picker.setAttribute('role', 'group');
    picker.setAttribute('aria-label', '選擇委託');
    for (const choice of commissionIds) {
      const select = button(COMMISSIONS[choice].title, () => {
        this.commission = choice;
        const anchor = this.commissionSave(choice)?.bottles[bottle]?.anchor;
        this.festivalSelection = anchor ? `${anchor.x},${anchor.y}` : '';
        this.notice = '';
        this.updateFestivalTransport();
        this.render();
      }, this.busy);
      select.dataset.commission = choice;
      select.setAttribute('aria-pressed', String(choice === id));
      picker.append(select);
    }
    const panel = el('section', undefined, 'bg-festival-panel');
    panel.append(picker, el('p', `工坊委託 · 0${commissionIds.indexOf(id) + 1} · ${def.weatherName}`, 'bg-festival-kicker'),
      el('h3', def.title), el('p', def.description));
    if (hasSecond) {
      const bottles = el('div', undefined, 'bg-festival-buttons');
      bottles.setAttribute('role', 'group');
      bottles.setAttribute('aria-label', '試景玻璃瓶');
      for (const id of ['original', 'second'] as const) {
        const b = button(bottleNames[id], () => void this.chooseFestivalBottle(id), id === bottle || this.busy);
        b.dataset.festivalBottle = id;
        b.setAttribute('aria-pressed', String(id === bottle));
        bottles.append(b);
      }
      panel.append(bottles);
    }

    const anchors = commissionAnchors(id, tiles);
    const select = el('select');
    select.id = 'festival-anchor';
    const options = new Map<string, FestivalPoint>();
    const lantern = id === 'rain_lantern';
    const coords = ({ x, y }: FestivalPoint) => `第 ${y + 1} 列・第 ${x + 1} 格`;
    const routeLabel = (plan: CommissionPlan): string => plan.rainLantern?.kind === 'spring' ? '泉邊倒影'
      : plan.rainLantern?.kind === 'eaves' ? '屋簷躲雨' : '';
    const fallback = el('option', lantern
      ? (anchors.length ? '自動選一盞相鄰的暖燈' : '尚未有暖燈靠近泉眼或小屋')
      : anchors.length ? '自動選起點' : '沒有' + def.anchorName + '，可試看開場');
    fallback.value = '';
    select.append(fallback);
    for (const lamp of anchors) {
      const key = `${lamp.x},${lamp.y}`;
      options.set(key, lamp);
      const plan = planCommission(id, tiles, TERRARIUM_CONFIG.gridSize, lamp);
      const item = el('option', coords(lamp) + (id === 'mist' ? ' · ' + openingNames[plan.opening] :
        lantern ? ' · ' + routeLabel(plan) : ''));
      item.value = key;
      select.append(item);
    }
    select.value = options.has(this.festivalSelection) ? this.festivalSelection : '';
    const label = el('label', id === 'mist' ? '哪一盞先亮？' : lantern ? '這次讓哪盞暖燈亮？' : '從哪一格開始？');
    label.htmlFor = select.id;
    const detail = el('p', undefined, 'bg-festival-opening');
    detail.dataset.ref = 'festivalOpening';
    const refresh = () => {
      this.festivalSelection = select.value;
      const plan = planCommission(id, tiles, TERRARIUM_CONFIG.gridSize, options.get(select.value));
      detail.textContent = lantern
        ? plan.rainLantern?.kind === 'spring' ? '泉邊倒影：水面映出暖光，月影貓走來看漣漪。'
          : plan.rainLantern?.kind === 'eaves' ? '屋簷躲雨：屋簷照亮滴水，雨蛙跳來避雨。'
          : '讓暖燈與泉眼或生態小屋上下或左右相鄰。也可在下方先試排，不動正式瓶景。'
        : id === 'mist'
        ? openingNames[plan.opening] + (anchors.length ? `，接著亮起 ${anchors.length} 盞暖燈。` : '。空瓶也能試看。')
        : !anchors.length ? '這瓶沒有' + def.anchorName + '，先試看基本開場。'
          : id === 'rain' ? `會依序點亮 ${plan.lamps.length} 座泉眼。`
          : plan.links.length ? `有 ${plan.links.length} 條光孢路線，每叢蘑菇找到最近的古樹。` : '放一棵古樹，光孢就有地方落下。';
    };
    select.onchange = refresh;
    refresh();
    panel.append(label, select, detail);

    const actions = el('div', undefined, 'bg-festival-buttons');
    const preview = button('免費試景', () => {
      this.dialog.close();
      this.options.previewFestival(id, options.get(select.value));
    }, this.busy || (lantern && !anchors.length));
    preview.dataset.ref = 'festivalTry';
    const edit = festival
      ? button(current?.enabled ? '儲存起點' : '免費套用到這瓶', () => void this.saveFestival(id,
        { type: 'apply', anchor: options.get(select.value) }, '已套用。可在瓶架重播。'), this.busy)
      : button('委託 · ' + money(def.cost), () => {
        if (!window.confirm(`花費 ${money(def.cost)} 解鎖「${def.title}」？兩瓶都能使用，不會重複收費。`)) return;
        void this.saveFestival(id, { type: 'buy', anchor: options.get(select.value) }, '委託完成，另一瓶也能免費套用。');
      }, this.busy || balance < def.cost);
    edit.dataset.ref = 'festivalApply';
    actions.append(preview, edit);
    if (current?.enabled) {
      const off = button('回到原景', () => void this.saveFestival(id, { type: 'disable' }, '這瓶已回到原景。'), this.busy);
      off.dataset.ref = 'festivalDisable';
      const replay = button('重播這場', () => {
        this.dialog.close();
        this.options.replayFestival(id);
      }, this.busy || (lantern && !anchors.length));
      replay.dataset.ref = 'commissionReplay';
      actions.append(replay, off);
    }
    const policy = !festival && balance < def.cost
      ? `還差 ${money(def.cost - balance)}。可以先免費試看。`
      : lantern ? '一次委託解鎖兩種演出，兩瓶共用。不會搬動設施、不改產量，符合擺法後可免費重播。'
      : `只改演出，不占格、不改產量。套用後切到${def.weatherName}會演一次，也可免費重播。`;
    panel.append(actions, el('p', policy));
    this.content.append(panel);
    if (lantern) this.renderRainLanternDraft();
    if (id === 'rain') this.renderWaterDesign(options.get(select.value));
    if (id === 'rain') select.addEventListener('change', () => {
      this.content.querySelector('.bg-water-design')?.remove();
      this.renderWaterDesign(options.get(select.value));
    });
  }

  private renderRainLanternDraft(): void {
    const { bottle, tiles } = this.snap;
    const size = TERRARIUM_CONFIG.gridSize;
    const remembered = this.lanternSelections[bottle];
    const section = el('section', undefined, 'bg-festival-panel bg-rain-lantern-draft');
    section.append(el('p', '免費試排', 'bg-festival-kicker'), el('h3', '借一盞燈試擺'),
      el('p', '自己選暖燈和新位置；草稿預覽不扣 BE，也不會改動正式瓶景。'));
    const source = el('select');
    const dest = el('select');
    source.id = 'rain-lantern-from';
    dest.id = 'rain-lantern-to';
    for (const [label, input] of [['選一盞現有暖燈', source], ['選暖燈的新位置', dest]] as const) {
      const fieldLabel = el('label', label);
      fieldLabel.htmlFor = input.id;
      section.append(fieldLabel, input);
    }
    const key = ({ x, y }: FestivalPoint) => `${x},${y}`;
    const coords = ({ x, y }: FestivalPoint) => `第 ${y + 1} 列・第 ${x + 1} 格`;
    const add = (list: HTMLSelectElement, label: string, value: string) => {
      const item = el('option', label);
      item.value = value;
      list.append(item);
    };
    add(source, '請選暖燈', '');
    const lights = tiles.filter(t => t.facilityId === 'lantern')
      .sort((a, b) => a.y - b.y || a.x - b.x);
    for (const light of lights) add(source, coords(light), key(light));
    if (remembered && lights.some(t => key(t) === remembered.from)) source.value = remembered.from;
    source.disabled = !lights.length || this.busy;

    const summaries = new Map<string, { draft: BottleDraft; anchor: FestivalPoint; description: string }>();
    const describe = el('p', undefined, 'bg-festival-opening');
    describe.setAttribute('role', 'status');
    const preview = button('免費預覽草稿', () => {
      const choice = summaries.get(dest.value);
      if (!choice) return;
      this.dialog.close();
      this.options.previewRainLanternDraft(choice.draft, choice.anchor);
    });
    preview.dataset.ref = 'rainLanternDraftTry';
    const apply = button('套用草稿擺法', () => {
      const choice = summaries.get(dest.value);
      if (!choice || !window.confirm('把這個擺法套用到目前的正式瓶景？不扣 BE，也不會購買委託。')) return;
      void this.applyLanternDraft(choice.draft);
    });
    apply.dataset.ref = 'rainLanternDraftApply';
    const updateChoice = () => {
      const choice = summaries.get(dest.value);
      preview.disabled = apply.disabled = !choice || this.busy;
      describe.textContent = choice?.description ?? (!lights.length ? '先在這瓶建一盞暖燈，才有燈可試擺。'
        : !source.value ? '先選一盞暖燈，再選它要去的位置。'
        : !summaries.size ? '這瓶還沒有可用的新位置。先建泉眼或生態小屋，或改選另一盞暖燈。'
        : '只列出移過去能演出夜景的位置。');
    };
    const updateDestinations = () => {
      const previous = dest.value || (remembered?.from === source.value ? remembered.to : '');
      const lamp = lights.find(t => key(t) === source.value);
      const draft = openBottleDraft(bottle, tiles);
      summaries.clear();
      dest.replaceChildren();
      add(dest, '請選新位置', '');
      if (lamp) for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        const at = { x, y };
        if (key(at) === key(lamp)) continue;
        const proposal = swapDraftTiles(draft, lamp, at, size);
        const scene = planCommission('rain_lantern', proposal.tiles, size, at).rainLantern;
        if (!scene || key(scene.lantern) !== key(at)) continue;
        const occupant = tiles.find(t => key(t) === key(at));
        const facility = occupant && (TERRARIUM_CONFIG.facilities as Record<string, {levels: Record<number, {name:string}>}>)[occupant.facilityId];
        const target = scene.kind === 'spring' ? '泉邊倒影' : '屋簷躲雨';
        const movement = occupant ? '與' + (facility?.levels[occupant.level]?.name ?? '現有設施') + '交換位置' : '移到空格';
        add(dest, `${coords(at)} · ${target} · ${movement}`, key(at));
        summaries.set(key(at), { draft: proposal, anchor: at,
          description: `${target}：暖燈會${movement}。預覽只在草稿演出，按「套用草稿擺法」才改正式瓶景。` });
      }
      if (summaries.has(previous)) dest.value = previous;
      dest.disabled = !summaries.size || this.busy;
      updateChoice();
    };
    const rememberChoice = () => { this.lanternSelections[bottle] = { from: source.value, to: dest.value }; };
    source.onchange = () => { updateDestinations(); rememberChoice(); };
    dest.onchange = () => { updateChoice(); rememberChoice(); };
    const actions = el('div', undefined, 'bg-festival-buttons');
    actions.append(preview, apply);
    section.append(describe, actions);
    this.content.append(section);
    updateDestinations();
  }

  private async applyLanternDraft(draft: BottleDraft): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.render();
    try {
      this.notice = await this.options.applyRainLanternDraft(draft)
        ? '已免費套用擺法。沒有購買或變更委託。'
        : '擺法未套用。請確認瓶景沒有變動，且位置未被大型小物占用。';
    } catch {
      this.notice = '存檔未完成，沒有扣 BE。';
    } finally {
      this.busy = false;
      if (this.dialog.open) this.render();
    }
  }

  private renderWaterDesign(anchor?: FestivalPoint): void {
    const { tiles, bottle, balance } = this.snap;
    const section = el('section', undefined, 'bg-festival-panel bg-water-design');
    const size = TERRARIUM_CONFIG.gridSize;
    section.append(el('p', '委託改稿', 'bg-festival-kicker'), el('h3', '雨泉設計簿'),
      el('p', '用當前瓶景試移一格。試排不會更動箱庭；付費留版後可隨時重播。'));
    const variants = el('div', undefined, 'bg-festival-buttons');
    variants.setAttribute('aria-label', '波紋演出');
    variants.setAttribute('role', 'group');
    const inputs = el('div');
    const describe = el('p', undefined, 'bg-festival-opening');
    const setTitle = el('p');
    const from = el('select'); from.id = 'water-draft-from';
    const to = el('select'); to.id = 'water-draft-to';
    const fromLabel = el('label', '移動或交換這座設施'); fromLabel.htmlFor = from.id;
    const toLabel = el('label', '目的地'); toLabel.htmlFor = to.id;
    function opt(label: string, value: string): HTMLOptionElement {
      const child = el('option', label); child.value = value; return child;
    }
    from.append(opt('保留現在的排列', ''));
    to.append(opt('選擇一格', ''));
    const cells = new Map(tiles.map(t => [t.x + t.y * size, t]));
    for (let j = 0; j < size * size; j++) {
      const tile = cells.get(j), position = `第 ${Math.floor(j / size) + 1} 列・${j % size + 1} 格`;
      const label = position + ' · ' + (tile ? TERRARIUM_CONFIG.facilities[tile.facilityId].levels[tile.level].name : '空格');
      if (tile) from.append(opt(label, String(j)));
      to.append(opt(label, String(j)));
    }
    inputs.append(fromLabel, from, toLabel, to);
    const readPoint = (value: string) => value === '' ? undefined : { x: Number(value) % size, y: Math.floor(Number(value) / size) };
    const draft = (): WaterDraft => ({
      style: this.waterStyle, anchor, from: readPoint(from.value), to: from.value ? readPoint(to.value) : undefined
    });
    const actions = el('div', undefined, 'bg-festival-buttons');
    const preview = button('免費試排', () => {
      this.dialog.close();
      this.options.previewWaterDesign(draft());
    });
    preview.dataset.ref = 'waterTrial';
    const save = button('', () => {
      if (!this.snap.waterDesignbook?.[bottle]?.[this.waterStyle] &&
          !window.confirm(`花費 ${money(WATER_DESIGN_COST)} 保存這個版本？原本瓶景不會更動。`)) return;
      void this.storeWaterDraft(draft());
    });
    save.dataset.ref = 'waterSave';
    const replay = button('回看已存版本', () => {
      this.dialog.close();
      this.options.replayWaterDesign(this.waterStyle);
    });
    replay.dataset.ref = 'waterReplay';

    const refresh = () => {
      const style = this.waterStyle;
      for (const btn of variants.querySelectorAll<HTMLButtonElement>('button')) {
        btn.setAttribute('aria-pressed', String(btn.dataset.waterStyle === style));
      }
      const existing = this.snap.waterDesignbook?.[bottle]?.[style];
      const proposal = makeWaterDesign(tiles, draft(), size);
      to.disabled = !from.value;
      preview.disabled = !proposal || this.busy;
      save.disabled = !proposal || !this.snap.commissions?.rain || (!existing && balance < WATER_DESIGN_COST) || this.busy;
      replay.hidden = !existing;
      save.textContent = existing ? '免費更新版本' : '保存版本 · ' + money(WATER_DESIGN_COST);
      setTitle.textContent = !this.snap.commissions?.rain ? '可先免費試排；委託雨泉水鏡後可保存。'
        : existing ? '這個版本已保存。可在此免費更新或回看。' : '每瓶可各存兩種版本，首次保存付費，修改不重複收費。';
      if (!proposal) {
        describe.textContent = tiles.some(t => t.facilityId === 'spring') ? '請選不同的起點格和目的格。' : '這瓶至少要有一座泉眼才能試排。';
      } else {
        const plan = planWaterDesign(proposal, size);
        describe.textContent = style === 'relay' ? `有 ${plan.lamps.length} 座泉眼依序亮起。`
          : `有 ${plan.waveGroups?.length ?? 0} 組泉眼，彼此相近的泉眼會同時亮起。`;
      }
    };
    for (const [style, label] of Object.entries(WATER_STYLES) as [WaterStyle, string][]) {
      const btn = button(label, () => { this.waterStyle = style; refresh(); });
      btn.dataset.waterStyle = style;
      variants.append(btn);
    }
    from.onchange = to.onchange = refresh;
    actions.append(preview, save, replay);
    section.append(variants, inputs, describe, actions, setTitle);
    this.content.append(section);
    refresh();
  }

  private async storeWaterDraft(draft: WaterDraft): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    try {
      this.notice = await this.options.saveWaterDesign(draft) ? '版本已保存，原本的箱庭沒有變更。' : '沒有保存。請確認泉眼、BE 或格子。';
    } catch {
      this.notice = '存檔未完成，沒有扣 BE。';
    } finally {
      this.busy = false;
      if (this.dialog.open) this.render();
    }
  }

  private async chooseFestivalBottle(bottle: BottleId): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    try {
      if (await this.options.switchBottle(bottle)) this.open('festival');
      else this.notice = '切換未完成，請再試一次。';
    } catch {
      this.notice = '切換未完成，請再試一次。';
    } finally {
      this.busy = false;
      if (this.dialog.open) this.render();
    }
  }

  private async saveFestival(id: CommissionId, action: FestivalAction, success: string): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.render();
    try {
      this.notice = await this.options.festivalEdit(id, action) ? success : '委託尚未變更。請確認 BE 或起點後再試。';
    } catch {
      this.notice = '存檔未完成，沒有扣 BE。';
    } finally {
      this.busy = false;
      if (this.dialog.open) this.render();
    }
  }

  private card(card: SceneCard, label: string): HTMLElement {
    const figure = el('figure', undefined, 'bg-workshop-card');
    const image = el('img');
    image.src = card.image;
    image.alt = card.bottleName + '的瓶景';
    figure.append(image, el('figcaption', [label, card.bottleName, date(card.takenAt)].join(' · ')));
    return figure;
  }
}
