import test from 'node:test';
import assert from 'node:assert/strict';
import { before, after } from 'node:test';
import { createServer } from 'vite';

let vite, api;
before(async () => {
  vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
  api = await vite.ssrLoadModule('/src/engine/waterDesign.ts');
});
after(async () => { await vite?.close(); });
const p = (x,y) => ({x,y});
const t = (facilityId,x,y) => ({facilityId,level:3,...p(x,y)});
const board = Array.from({length:64},(_,i)=>{
  const x=i%8,y=i>>3;
  return t(y===3&&[1,3,7].includes(x)?'spring':'sanctuary',x,y);
});

test('water exhibit swaps a full board copy, follows the chosen spring, and cannot edit live tiles', ()=>{
  const orig = structuredClone(board);
  const design = api.makeWaterDesign(board,{style:'relay',from:p(1,3),to:p(1,5),anchor:p(1,3)},8);
  assert.equal(design.tiles.length,64);
  assert.equal(design.tiles.find(t=>t.x===1&&t.y===5).facilityId,'spring');
  assert.equal(design.tiles.find(t=>t.x===1&&t.y===3).facilityId,'sanctuary');
  assert.deepEqual(design.anchor,p(1,5));
  assert.deepEqual(board,orig);
  assert.equal(api.makeWaterDesign(board,{style:'chorus',from:p(1,3),to:p(1,3)},8),undefined);
  assert.equal(api.makeWaterDesign(board,{style:'relay',from:p(1,3),to:p(8,3)},8),undefined);
});

test('nearby springs play together in chorus, disconnected springs in a later wave', ()=>{
  const relay=api.makeWaterDesign(board,{style:'relay',anchor:p(1,3)},8);
  const chorus=api.makeWaterDesign(board,{style:'chorus',anchor:p(1,3)},8);
  assert.equal(api.planWaterDesign(relay,8).links.length,2);
  const plan=api.planWaterDesign(chorus,8);
  assert.deepEqual(plan.waveGroups,[[p(1,3),p(3,3)],[p(7,3)]]);
  assert.equal(plan.links.length,0);
});

test('draft storage requires the rain commission, charges once per design and validates backup', ()=>{
  const c=api.makeWaterDesign(board,{style:'chorus'},8);
  const cost=api.WATER_DESIGN_COST;
  assert.equal(api.storeWaterDesign(undefined,cost,'original',false,c),undefined);
  assert.equal(api.storeWaterDesign(undefined,cost-1,'original',true,c),undefined);
  const first=api.storeWaterDesign(undefined,cost,'original',true,c);
  assert.equal(first.balance,0);
  const edited=api.makeWaterDesign(board,{style:'chorus',from:p(1,3),to:p(4,4)},8);
  const again=api.storeWaterDesign(first.book,0,'original',true,edited);
  assert.equal(again.balance,0);
  assert.deepEqual(api.cleanWaterDesignbook(JSON.parse(JSON.stringify(again.book)),8,false),again.book);
  assert.equal(api.cleanWaterDesignbook({second:again.book.original},8,false),undefined);
  assert.equal(api.cleanWaterDesignbook({original:{chorus:{tiles:[...board,board[0]]}}},8,false),undefined);
});
