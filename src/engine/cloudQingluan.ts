// Qingluan only reacts to a witnessed rain-to-dry edge; a fresh dry scene
// or a continuing clear sky must not count as a new visit.
export type QingluanPhase='waiting'|'arriving'|'leaf'|'letter'|'perched'|'leaving';
export type QingluanStage=1|3;
export interface QingluanVisit {
  phase:QingluanPhase;
  age:number;
  wet:number;
  dry:number;
  letter:boolean;
}
export const newQingluanVisit=():QingluanVisit=>({phase:'waiting',age:0,wet:0,dry:0,letter:false});
export const QINGLUAN_FLIGHT_MS=1380;
export const QINGLUAN_LEAF_MS=620;
export const QINGLUAN_LETTER_MS=1350;
export const QINGLUAN_PERCH_MS=5450;
export const QINGLUAN_MIN_RAIN_MS=440;
const MIN_CLEAR=290;

export function advanceQingluan(
  before:QingluanVisit, frame:{dt:number;raining:boolean;visible:boolean;reduced:boolean;stage:number}
):{visit:QingluanVisit;witness?:QingluanStage}{
  if(!frame.visible||frame.dt<=0)return {visit:before};
  const dt=frame.dt;
  if(frame.raining)
    return {visit:{...newQingluanVisit(),wet:Math.min(QINGLUAN_MIN_RAIN_MS,before.wet+dt)}};
  if(before.phase==='waiting'){
    if(before.wet<QINGLUAN_MIN_RAIN_MS)return {visit:before.wet===0?before:newQingluanVisit()};
    const dry=before.dry+dt;
    if(dry<MIN_CLEAR)return {visit:{...before,dry}};
    return {visit:{...newQingluanVisit(),phase:frame.reduced?(frame.stage>=1?'letter':'leaf'):'arriving',letter:frame.stage>=1}};
  }
  const next={...before,age:before.age+dt};
  if(next.phase==='arriving'&&(frame.reduced||next.age>=QINGLUAN_FLIGHT_MS))
    return {visit:{...next,phase:next.letter?'letter':'leaf',age:0}};
  if(next.phase==='leaf'&&next.age>=QINGLUAN_LEAF_MS)
    return {visit:{...next,phase:'perched',age:0},witness:frame.stage<1?1:undefined};
  if(next.phase==='letter'&&next.age>=QINGLUAN_LETTER_MS)
    return {visit:{...next,phase:'perched',age:0},witness:frame.stage<3?3:undefined};
  if(next.phase==='perched'&&next.age>=QINGLUAN_PERCH_MS)
    return {visit:frame.reduced?newQingluanVisit():{...next,phase:'leaving',age:0}};
  if(next.phase==='leaving'&&(frame.reduced||next.age>=QINGLUAN_FLIGHT_MS))
    return {visit:newQingluanVisit()};
  return {visit:next};
}
