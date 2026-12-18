import type { AmbienceMode } from '@/config/terrariumConfig';
import type { CardProgressState, PlacedTile } from '@/engine/terrariumCalculator';
import { planFenrirPatrol, type FenrirPatrol } from './fenrirPatrol.ts';

export const SILVER_INVITE_COST = 6000;
export const SILVER_INVITE_NAME = '芬里爾・銀絲邀請';
export const SILVER_HUMAN_ART = '/art/visitors/fenrir-human.webp';
export const SILVER_UNBOUND_ART = '/art/visitors/fenrir-human-unbound.webp';
export type SilverPlace = 'spring'|'lantern';
export type SilverPerformance = { place:SilverPlace; patrol:FenrirPatrol };
export type SilverQuote = {ready:false;reason:string}|{ready:true;performances:SilverPerformance[]};

export function quoteSilverInvitation(tiles:readonly PlacedTile[],weather:AmbienceMode,card:CardProgressState|undefined,size:number):SilverQuote {
  if (!card?.unlocked||card.stars!==3) return {ready:false,reason:'先讓芬里爾達到三星，才可邀請她現出人形。'};
  if (weather!=='night'&&weather!=='aurora_night')
    return {ready:false,reason:'切到「星夜靜謐」或「極光夜空」再邀請。'};
  const patrol=planFenrirPatrol(tiles,weather,size);
  if (!patrol) return {ready:false,reason:'這一瓶需要古木和泉眼上下左右相鄰。'};
  const atSpring:FenrirPatrol={...patrol,mode:'spring',destination:patrol.spring,trail:patrol.trail.slice(0,2)};
  const performances:SilverPerformance[]=[{place:'spring',patrol:atSpring}];
  if(patrol.mode==='lantern') performances.push({place:'lantern',patrol});
  return {ready:true,performances};
}

export function purchaseSilverInvitation(quote:SilverQuote,place:SilverPlace,balance:number) {
  if(!quote.ready||!Number.isFinite(balance)||balance<SILVER_INVITE_COST) return;
  const performance=quote.performances.find(show=>show.place===place);
  if(performance) return {performance,balance:balance-SILVER_INVITE_COST};
}

export type SilverBeat='walk'|'transform'|'untie'|'rest'|'return'|'done';
export const silverWalkMs=(length:number)=>Math.max(1150,(length-1)*850);
export function silverInvitationBeat(age:number,length:number,reduced=false):{beat:SilverBeat;progress:number} {
  const phases: [SilverBeat,number][]=[['walk',reduced?0:silverWalkMs(length)],['transform',reduced?560:1120],
    ['untie',5400],['rest',3600],['return',reduced?560:1120]];
  let t=Math.max(0,age);
  for (const [beat,ms] of phases) {
    if(t<ms) return {beat,progress:t/ms};
    t-=ms;
  }
  return {beat:'done',progress:1};
}
