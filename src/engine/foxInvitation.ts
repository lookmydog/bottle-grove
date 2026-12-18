import type { AmbienceMode } from '@/config/terrariumConfig';
import type { CardProgressState, PlacedTile } from '@/engine/terrariumCalculator';
import { planWhiteFoxWalk, type FoxPoint } from './whiteFoxWalk.ts';

export const FOX_INVITE_COST = 4800;
export const FOX_INVITE_NAME = '九尾狐・幻化成人';
export const FOX_HUMAN_ART = '/art/visitors/white-fox-human.webp';
export type FoxInvitePlace = 'spring'|'lantern';
export type FoxInvitation = { key:string; trail:FoxPoint[]; destination:FoxPoint; place:FoxInvitePlace };
export type FoxInvitationQuote =
  | { ready:false; reason:string }
  | { ready:true; performances:FoxInvitation[] };

// Unlocking this performance does not unlock or advance the existing card.
export function quoteFoxInvitation(
  tiles:readonly PlacedTile[], ambience:AmbienceMode, fox:CardProgressState|undefined, size:number,
): FoxInvitationQuote {
  if (!fox?.unlocked || fox.stars !== 3) return {ready:false,reason:'先讓九尾狐卡片達到三星，才可邀請她現出人形。'};
  if (ambience!=='dusk') return {ready:false,reason:'切到「暮色黃昏」再邀請。其他天候不會扣費。'};
  const walk=planWhiteFoxWalk(tiles,ambience,size);
  if (!walk) return {ready:false,reason:'這一瓶需要同時有古木和泉眼。'};
  const springIndex=walk.trail.findIndex(p=>p.x===walk.spring.x && p.y===walk.spring.y);
  const performances:FoxInvitation[]=[
    {key:'spring:'+walk.key,trail:walk.trail.slice(0,springIndex+1),destination:walk.spring,place:'spring'},
  ];
  if (walk.mode==='lantern')
    performances.push({key:'lantern:'+walk.key,trail:walk.trail,destination:walk.destination,place:'lantern'});
  return {ready:true,performances};
}

export function purchaseFoxInvitation(quote:FoxInvitationQuote,place:FoxInvitePlace,balance:number) {
  if (!quote.ready || !Number.isFinite(balance) || balance<FOX_INVITE_COST) return;
  const performance=quote.performances.find(value=>value.place===place);
  if(performance)return { performance, balance:balance-FOX_INVITE_COST };
}

export type FoxInviteBeat = 'approach'|'transform'|'human'|'return'|'done';
export const foxApproachMs=(trailLength:number)=>Math.max(800,Math.min(4050,(trailLength-1)*620));

export function foxInvitationBeat(age:number,trailLength:number,reduced=false):{beat:FoxInviteBeat;progress:number} {
  const approach=reduced?0:foxApproachMs(trailLength);
  const transform=reduced?580:1000;
  const hold=10000, reverse=reduced?600:1050;
  if(age<approach)return {beat:'approach',progress:age/approach};
  age-=approach;
  if(age<transform)return {beat:'transform',progress:age/transform};
  age-=transform;
  if(age<hold)return {beat:'human',progress:age/hold};
  age-=hold;
  if(age<reverse)return {beat:'return',progress:age/reverse};
  return {beat:'done',progress:1};
}
