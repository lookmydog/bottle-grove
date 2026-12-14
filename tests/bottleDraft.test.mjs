import assert from 'node:assert/strict';
import test from 'node:test';
import {
  FROG_SAMPLE, frogDraftSites, frogGoalHint, openBottleDraft, prepareDraftApply, swapDraftTiles
} from '../src/engine/bottleDraft.ts';
import { detectHabitats } from '../src/engine/habitatSystem.ts';
import { pushUndoSnapshot, popUndoSnapshot } from '../src/engine/undoManager.ts';

const p = (x,y)=>({x,y});
const tile=(facilityId,x,y,level=3)=>({facilityId,x,y,level});
const frog=(tiles,weather='rain_night')=>detectHabitats(tiles,weather,8).find(x=>x.kind==='frog');
test('one spring supports a lamp call or a different sheltered perch; exact draft and live rules agree',()=>{
  const demo = openBottleDraft('original',FROG_SAMPLE);
  assert.equal(frog(demo.tiles).frog.habit,'lantern');
  assert.deepEqual(frog(demo.tiles).frog.perch,p(3,3));
  const swapped=swapDraftTiles(demo,p(5,3),p(4,3),8);
  assert.equal(frog(swapped.tiles).frog.habit,'shelter');
  assert.deepEqual(frog(swapped.tiles).frog.perch,p(4,3));
  assert.deepEqual(frogDraftSites(swapped.tiles,'rain_night').map(x=>[x.habit,x.perch]),[['shelter', p(4,3)]]);
  assert.equal(frog(swapped.tiles,'day'),undefined);
  assert.deepEqual(frogDraftSites(swapped.tiles,'day'),[]);
  assert.match(frogGoalHint(swapped.tiles,'day','shelter'),/切到/);
  assert.equal(frog(demo.tiles).frog.habit,'lantern');
  const both=[...demo.tiles,tile('sanctuary',3,4)];
  assert.equal(frog(both).frog.habit,'shelter');
  assert.match(frogGoalHint(both,'rain_night','lantern'),/先去躲雨/);
});

test('baseline frog remains without an extra fixture; diagonals do not count and original spring priority is shared',()=>{
  const basic=[tile('ancient_tree',4,4),tile('spring',4,3),tile('spring',5,4),tile('lantern',6,4),tile('sanctuary',3,2)];
  assert.equal(frog(basic).frog,undefined);
  assert.deepEqual(frogDraftSites(basic,'rain_night').map(site=>site.habit),['spring']);
  assert.match(frogGoalHint([], 'rain_night','shelter'),/相鄰/);
  assert.match(frogGoalHint(basic.slice(0,2),'day','lantern'),/還沒有暖燈/);
});

test('64 occupied tiles can swap, apply as one operation and undo without losing later income or the other bottle',()=>{
  const live=Array.from({length:64},(_,i)=>tile('ancient_tree',i%8,Math.floor(i/8)));
  live[2]=tile('spring',2,0,2);
  live[55]=tile('lantern',7,6,1);
  const frozen=live.map(Object.freeze);Object.freeze(frozen);
  const b=openBottleDraft('original', frozen);
  const edited=swapDraftTiles(b,p(2,0),p(7,6),8);
  assert.equal(b.tiles[2].x,2);
  assert.equal(live[55].level,1);
  const result=prepareDraftApply(edited,'original',live,8);
  assert.ok(result);
  assert.equal(result.length,64);
  assert.equal(result.find(t=>t.x===2&&t.y===0).facilityId,'lantern');
  assert.equal(result.find(t=>t.x===7&&t.y===6).level,2);
  const original={tiles:live, resources:{bioEssence:400}, bottlePair:{active:'original', parked:{tiles:[]}}};
  const undo=pushUndoSnapshot([],original,400,'move','套用瓶景草稿',1);
  const undone=popUndoSnapshot(undo,{...original,tiles:result,resources:{bioEssence:527}});
  assert.deepEqual(undone.restoredSave.tiles,live);
  assert.equal(undone.restoredSave.resources.bioEssence,527);
  assert.equal(undone.restoredSave.bottlePair,original.bottlePair);
});

test('reject unchanged, stale, other-bottle, mutated-inventory, out-of-grid and duplicate drafts',()=>{
  const d=openBottleDraft('original',FROG_SAMPLE);
  const next=swapDraftTiles(d,p(3,3),p(3,4),8);
  assert.notEqual(next,d);
  assert.equal(prepareDraftApply(d,'original',FROG_SAMPLE,8),null);
  assert.equal(prepareDraftApply(next,'second',FROG_SAMPLE,8),null);
  assert.equal(prepareDraftApply(next,'original',FROG_SAMPLE.slice(1),8),null);
  assert.equal(swapDraftTiles(d,p(3,3),p(8,5),8),d);
  const replaceFirst = changes => ({...next,tiles:[{...next.tiles[0],...changes},...next.tiles.slice(1)]});
  assert.equal(prepareDraftApply(replaceFirst({level:3}),'original',FROG_SAMPLE,8),null);
  assert.equal(prepareDraftApply(replaceFirst({x:8}),'original',FROG_SAMPLE,8),null);
  assert.equal(prepareDraftApply(replaceFirst(p(3,2)),'original',FROG_SAMPLE,8),null);
});
