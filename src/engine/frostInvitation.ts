import type { AmbienceMode } from '@/config/terrariumConfig';
import type { PlacedTile } from '@/engine/terrariumCalculator';
import type { FrostFairyVisit, FrostPoint } from './frostFairyVisit.ts';

export const FROST_INVITE_COST=3200;
export const FROST_INVITE_NAME='冰晶小仙子・霜窗來信';
export const FROST_INVITE_MOTIFS={ rosette:'冰花窗', star:'星光窗' } as const;
export type FrostMotif=keyof typeof FROST_INVITE_MOTIFS;
export type FrostInviteChoice={window:string;motif:FrostMotif};
export type FrostPaidVisit=FrostFairyVisit & {cottage:FrostPoint;motif:FrostMotif};
export type FrostInviteQuote={ready:false;reason:string}|{ready:true;windows:readonly {id:string;visit:FrostFairyVisit & {cottage:FrostPoint}}[]};

const gap=(a:FrostPoint,b:FrostPoint)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const order=(a:FrostPoint,b:FrostPoint)=>a.y-b.y||a.x-b.x;
const xy=({x,y}:FrostPoint):FrostPoint=>({x,y});

export function quoteFrostInvitation(tiles:readonly PlacedTile[],weather:AmbienceMode):FrostInviteQuote {
  if(weather!=='misty_dawn'&&weather!=='rain_night')return {ready:false,reason:'切到霧靄晨曦或雨夜微光再邀請；自然來訪仍免費。'};
  const springs=tiles.filter(t=>t.facilityId==='spring');
  const cottages=tiles.filter(t=>t.facilityId==='sanctuary').sort(order);
  const windows=cottages.flatMap(cottage=>{
    const spring=springs.filter(s=>gap(s,cottage)<=2)
      .sort((a,b)=>gap(a,cottage)-gap(b,cottage)||order(a,b))[0];
    if(!spring)return [];
    return [{id:cottage.x+','+cottage.y,visit:{spring:xy(spring),cottage:xy(cottage),cottageLevel:cottage.level,
      key:[weather,spring.x,spring.y,cottage.x,cottage.y,cottage.level].join(':')}}];
  });
  if(!windows.length)return {ready:false,reason:'讓一間生態小屋靠泉眼兩格內，才有窗可以指定（上下左右距離合計）。'};
  return {ready:true,windows};
}

export function purchaseFrostInvitation(quote:FrostInviteQuote,choice:FrostInviteChoice,balance:number) {
  if(!quote.ready || !Object.hasOwn(FROST_INVITE_MOTIFS,choice.motif) || !Number.isFinite(balance) || balance<FROST_INVITE_COST)return;
  const window=quote.windows.find(w=>w.id===choice.window);
  if(window)return {balance:balance-FROST_INVITE_COST,visit:{...window.visit,motif:choice.motif} satisfies FrostPaidVisit};
}
