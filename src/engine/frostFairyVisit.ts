import type { AmbienceMode } from '@/config/terrariumConfig';
import type { PlacedTile } from '@/engine/terrariumCalculator';

export type FrostPoint = {x:number;y:number};
export type FrostFairyVisit = { spring: FrostPoint; cottage?: FrostPoint; cottageLevel?: number; key: string };
const at = ({x,y}:FrostPoint):FrostPoint => ({x,y});
const order = (a:FrostPoint,b:FrostPoint) => a.y-b.y || a.x-b.x;
const distance = (a:FrostPoint,b:FrostPoint) => Math.abs(a.x-b.x)+Math.abs(a.y-b.y);

export function planFrostFairyVisit(
  tiles:readonly PlacedTile[], ambience:AmbienceMode, size:number,
):FrostFairyVisit|undefined {
  // The observable fairy doesn't cost BE or give out the separate collector card.
  if(ambience!=='misty_dawn' && ambience!=='rain_night')return;
  const center={x:(size-1)/2,y:(size-1)/2};
  const cottages=tiles.filter(t=>t.facilityId==='sanctuary');
  const scenes=tiles.filter(t=>t.facilityId==='spring').map(spring=>({
    spring,
    cottage:cottages.filter(c=>distance(c,spring)<=2)
      .sort((a,b)=>distance(a,spring)-distance(b,spring)||order(a,b))[0],
  }));
  scenes.sort((a,b)=>Number(Boolean(b.cottage))-Number(Boolean(a.cottage))||
    (a.cottage&&b.cottage?distance(a.spring,a.cottage)-distance(b.spring,b.cottage):0)||
    distance(a.spring,center)-distance(b.spring,center)||order(a.spring,b.spring));
  const scene=scenes[0]; if(!scene)return;
  const {spring,cottage}=scene;
  return {
    spring:at(spring),...cottage?{cottage:at(cottage),cottageLevel:cottage.level}: {},
    key:[ambience,spring.x,spring.y,...cottage?[cottage.x,cottage.y,cottage.level]:[]].join(':'),
  };
}

export type FrostFairyStage='spring'|'flight'|'paint'|'window'|'home';
export function frostFairyBeat(age:number, cottage:boolean,reduced=false):{phase:FrostFairyStage;progress:number;frost:number} {
  if(reduced)return cottage?{phase:'window',progress:1,frost:1}:{phase:'spring',progress:1,frost:1};
  const t=Math.max(0,age)%(cottage?15300:9300);
  if(!cottage)return {phase:'spring',progress:t/9300,frost:Math.min(1,t/2700)};
  if(t<3500)return {phase:'spring',progress:t/3500,frost:t/3500};
  if(t<5200)return {phase:'flight',progress:(t-3500)/1700,frost:0};
  if(t<8000)return {phase:'paint',progress:(t-5200)/2800,frost:(t-5200)/2800};
  if(t<12600)return {phase:'window',progress:(t-8000)/4600,frost:1};
  const home=(t-12600)/2700;
  return {phase:'home',progress:home,frost:Math.max(0,1-home*1.35)};
}
