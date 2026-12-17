import {cloudClamp,cloudRainSurface,type CloudPoint,type CloudShower} from './cloudNest.ts';

export const PUDDLE={x:40,y:258};
export const VISIBLE_WATER=.16;

export function rainsIntoPuddle(shower:CloudShower|undefined):boolean {
  if(!shower)return false;
  // The moss hollow receives direct rain and runoff from the cottage's roof.
  let runoff=0;
  for(let i=0;i<13;i++){
    const x=shower.x+(i/12-.5)*shower.width;
    if(x<24||x>103)continue;
    const surface=cloudRainSurface(x,shower.y).type;
    if(surface==='moss'||surface==='roof')runoff++;
  }
  return runoff>=3;
}

export function puddleWater(water:number,raining:boolean,ms:number,shaded=false):number {
  const next=cloudClamp(water+(raining?ms/1550:-ms/(shaded?38000:17000)),0,1);
  return !raining&&next<VISIBLE_WATER?0:next;
}

export function puddleContains(p:CloudPoint):boolean {
  // Deliberately more forgiving than the painted water edge on small screens.
  return Math.hypot((p.x-PUDDLE.x)/26,(p.y-PUDDLE.y)/20)<=1;
}
