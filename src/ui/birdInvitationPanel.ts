import { BIRD_INVITATIONS, birdInviteCoordinate, birdInviteFacilities, planBirdInvitation, type BirdInviteChoice } from '@/engine/birdInvitations';
import type { BirdPhotoActivity, BirdPoint, DuskBirdResident } from '@/engine/duskBirdResident';
import type { BottleId } from '@/engine/bottleSystem';
import type { PlacedTile } from '@/engine/terrariumCalculator';

import './birdInvitationPanel.css';

type Snapshot = { bottle: BottleId; tiles: readonly PlacedTile[]; balance: number; resident?: DuskBirdResident };
const spot = ({x, y}: BirdPoint) => `第 ${y + 1} 列、第 ${x + 1} 格`;

function element<K extends keyof HTMLElementTagNameMap>(tag: K, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}

export function makeBirdInvitationPanel(
  snap: Snapshot,
  activity: BirdPhotoActivity,
  play: (choice: BirdInviteChoice) => Promise<boolean>,
  switchHome: (bottle: BottleId) => Promise<unknown>
): HTMLElement {
  const section = element('section');
  section.className = 'bg-bird-invitation';
  if (snap.resident?.bottle !== snap.bottle) {
    section.append(element('p', snap.resident ? '這不是拾光雀住的瓶子。' : '等拾光雀在暮色黃昏入住有古木的瓶子後，就能邀請牠。'));
    if (snap.resident) {
      const home = snap.resident.bottle;
      const button = element('button', '前往拾光雀住的瓶子');
      button.type = 'button';
      button.onclick = () => void switchHome(home);
      section.append(button);
    }
    return section;
  }
  const price = (n: number) => n.toLocaleString('zh-TW') + ' BE';
  const choices = element('div');
  section.append(choices);
  {
    const invite = BIRD_INVITATIONS[activity];
    const { trees, destinations } = birdInviteFacilities(snap.tiles, activity);
    const story = element('p', invite.story);
    if (!trees.length || !destinations.length) {
      choices.replaceChildren(story, element('p', `需要古木與${invite.facilityLabel}，不必清出空格。`));
      return section;
    }
    const makePicker = (name: string, cells: BirdPoint[]) => {
      const label = element('label', name);
      const picker = element('select');
      picker.setAttribute('aria-label', name);
      for (const cell of cells) {
        const option = element('option', spot(cell));
        option.value = birdInviteCoordinate(cell);
        picker.append(option);
      }
      label.append(picker);
      return { label, picker };
    };
    const from = makePicker('出發古木', trees);
    const to = makePicker('目的地' + invite.facilityLabel, destinations);
    const map = element('div');
    map.className = 'bg-bird-invite-map';
    map.setAttribute('aria-hidden', 'true');
    const routePreview = element('details');
    routePreview.className = 'bg-invite-route';
    routePreview.append(element('summary','查看飛行路線'),map);
    const route = element('p');
    route.setAttribute('role', 'status');
    const go = element('button', '邀請出發 · ' + price(invite.cost));
    go.type = 'button';
    go.dataset.birdInvitePlay = activity;
    const read = (): BirdInviteChoice => ({
      activity, tree: trees[from.picker.selectedIndex], destination: destinations[to.picker.selectedIndex],
    });
    const preview = () => {
      const choice = read();
      const plan = planBirdInvitation(snap.resident, snap.bottle, snap.tiles, choice);
      route.textContent = !plan ? '這條路線目前無法使用。' : snap.balance < invite.cost ? 'BE 不足。' : '';
      route.hidden = !route.textContent;
      const cells = new Map(snap.tiles.map(tile => [birdInviteCoordinate(tile), tile.facilityId]));
      const start = birdInviteCoordinate(choice.tree), end = birdInviteCoordinate(choice.destination);
      map.replaceChildren(...Array.from({length:64}, (_, i) => {
        const key = (i % 8) + ',' + Math.floor(i / 8);
        const cell = element('span', key === start ? '起' : key === end ? '抵' : '');
        cell.dataset.cell = key === start ? 'from' : key === end ? 'to' : cells.has(key) ? 'filled' : 'empty';
        return cell;
      }));
      go.disabled = !plan || snap.balance < invite.cost;
    };
    go.onclick = async () => {
      const choice = read();
      if (go.disabled || !window.confirm('花 '+price(invite.cost)+' 邀請拾光雀到'+invite.facilityLabel+'一次？')) return;
      go.disabled = true;
      from.picker.disabled = to.picker.disabled = true;
      try {
        if (!await play(choice)) route.textContent = '這次沒有扣 BE。請確認瓶子、設施、餘額，或等上一次邀請結束。';
      } catch {
        route.textContent = '這次沒有扣 BE，請稍後再試。';
      } finally {
        from.picker.disabled = to.picker.disabled = false;
        go.disabled = snap.balance < invite.cost;
        route.hidden = !route.textContent;
      }
    };
    from.picker.onchange = to.picker.onchange = preview;
    choices.replaceChildren(story, from.label, to.label, routePreview, route, go);
    preview();
  }
  return section;
}
