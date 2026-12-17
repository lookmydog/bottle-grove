import type { NestLayout, NestWind } from './cloudNest';

export type SeedLeg = 'direct'|'cloudApproach'|'cloudCross'|'cloudTurn'|'eave'|'crownApproach'|'crownDown';
export type SeedSite = 'eave'|'cloud'|'crown'|'lantern';
export interface SeedRoute {
  legs: readonly SeedLeg[];
  end: SeedSite;
  delivered: boolean;
  note: string;
}

/** Every leg is flown in sequence. Reaching a shelter is not the same as delivering the seed. */
export function planSeedDelivery(wind: NestWind, {leaf,bell,pad}: NestLayout): SeedRoute {
  if(wind==='rising' && bell==='crown') return {
    legs:['crownApproach','crownDown'],end:'lantern',delivered:true,
    note:'飛鼠借高枝的上升風越過雲縫，種子送到暖燈旁了。'
  };
  if(wind==='outbound' && leaf==='eave') return {
    legs:['direct'],end:'lantern',delivered:true,
    note:'雲縫沒被擋住，順風一趟就把種子送到暖燈旁了。'
  };
  if(pad!=='cloud') return {
    legs:['eave'],end:'eave',delivered:false,
    note:wind==='rising' ? '飛鼠只好在屋簷停下。上升風在高處，谷邊的鈴借不到風。'
      : '飛鼠退回屋簷。沒法一口氣越過雲縫，牠需要在雲島落腳。'
  };
  if(wind!=='returning' || leaf==='gap') return {
    legs:['cloudApproach','cloudCross'],end:'lantern',delivered:true,
    note:wind==='returning'?'飛鼠先在棉雲墊歇腳，再貼著擋風葉飛過雲縫。種子送到了。'
      :'飛鼠在棉雲墊落腳後，從低處繞到暖燈旁。種子送到了。'
  };
  return {
    legs:['cloudApproach','cloudTurn'],end:'cloud',delivered:false,
    note:'回風把飛鼠推回棉雲墊。牠過得了第一段，但雲縫那段沒有擋風。'
  };
}
