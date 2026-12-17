import {cloudClamp,moonRayIntensity,type MoonBeam} from './cloudNest.ts';

export const COURIER_PERCH={x:317,y:211};
export const COURIER_PORCH={x:92,y:242};
export function courierPoint(t:number){
  return {x:COURIER_PERCH.x+(COURIER_PORCH.x-COURIER_PERCH.x)*t,
    y:COURIER_PERCH.y+(COURIER_PORCH.y-COURIER_PERCH.y)*t-58*Math.sin(Math.PI*t)};
}

/** Broad corridor, not a pixel-perfect line: narrow fog wisps may stay. */
export function courierClear(alpha:(x:number,y:number)=>number,wasClear:boolean):boolean{
  const route=[.09,.19,.29,.39,.49,.59,.69,.79,.87].map(t=>{
    const {x,y}=courierPoint(t);
    return (alpha(x,y-9)+alpha(x,y)+alpha(x,y+9))/3;
  });
  const average=route.reduce((sum,n)=>sum+n,0)/route.length;
  return average<(wasClear?.27:.20)&&Math.max(...route)<(wasClear?.64:.51);
}

export function puddleMoonlight(beams:readonly MoonBeam[],x:number):number{
  const near=beams.filter(b=>Math.abs(x-b.x)<=14);
  return near.length?near.reduce((sum,b)=>sum+moonRayIntensity(b.shade),0)/near.length:0;
}

export function puddleShade(light:number,wasShaded:boolean):boolean{
  const threshold=wasShaded?.24:.17;
  return cloudClamp(light,0,1)<threshold;
}
