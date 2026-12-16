import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

const vite = await createServer({server:{middlewareMode:true,hmr:false},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]}});
const {applyPostcardDisplayAction:apply,getPostcardDuplicates,suggestPostcardMaterials,normalizePostcardDisplay} =
  await vite.ssrLoadModule('/src/engine/postcardDisplay.ts');
const {getPostcardBonusBePerMin} = await vite.ssrLoadModule('/src/engine/postcardSystem.ts');
const {createInitialSaveData,exportSaveToBase64,verifySaveBackup} = await vite.ssrLoadModule('/src/storage/saveStorage.ts');
test.after(()=>vite.close());
const a='pc_hedgehog_moss',b='pc_firefly_lantern',c='pc_moth_stardust', field='pc_rain_frog_letter';
const fixture=()=>({...createInitialSaveData(100),unlockedPostcardIds:[a,b,c,field],
  postcardCounts:{[a]:3,[b]:2,[c]:1,[field]:1},
  bottlePair:{active:'original',parked:{ambience:'day',tiles:[]}}});
const material=[{id:a,count:2},{id:b,count:1}];

test('PC-01–09 duplicates pay for a frame; collection, BE and field notes are untouched',()=>{
  const save=fixture();
  assert.deepEqual(getPostcardDuplicates(save),material);
  assert.deepEqual(suggestPostcardMaterials(save),material);
  const next=apply(save,{type:'craft',bottle:'original',materials:material,displayed:field});
  assert.deepEqual(next.postcardCounts,{[a]:1,[b]:1,[c]:1,[field]:1});
  assert.deepEqual(next.unlockedPostcardIds,save.unlockedPostcardIds);
  assert.deepEqual(next.resources,save.resources);
  assert.equal(getPostcardBonusBePerMin(next),getPostcardBonusBePerMin(save));
  assert.equal(next.postcardDisplay.frames.original.displayed,field);
  assert.equal(next.postcardDisplay.frames.second,undefined);
  assert.deepEqual(next.postcardDisplay.frames.original.materials,material);
  assert.deepEqual(save.postcardCounts,{[a]:3,[b]:2,[c]:1,[field]:1});
});

test('rejects first-copy spending, field materials, stale recipes, duplicate IDs and repeat crafting',()=>{
  const save=fixture();
  const craft=(materials, s=save)=>apply(s,{type:'craft',bottle:'original',materials});
  assert.equal(craft([{id:a,count:3}]),undefined);
  assert.equal(craft([{id:a,count:2},{id:field,count:1}]),undefined);
  assert.equal(craft([{id:a,count:1},{id:a,count:1},{id:b,count:1}]),undefined);
  assert.equal(craft([{id:a,count:2},{id:b,count:2}]),undefined);
  const next=craft(material);
  assert.equal(craft(material,next),undefined);
  assert.equal(apply({...save,bottlePair:undefined},{type:'craft',bottle:'second',materials:material}),undefined);
  assert.deepEqual(suggestPostcardMaterials(next),[]);
});

test('per-bottle display swaps and favorites round-trip through current backups',()=>{
  const save=fixture();save.postcardCounts[a]=7;
  const first=apply(save,{type:'craft',bottle:'original',materials:material,displayed:a});
  const second=apply(first,{type:'craft',bottle:'second',materials:[{id:a,count:3}],displayed:field});
  const swap=apply(second,{type:'display',bottle:'original',id:b});
  assert.equal(apply(swap,{type:'display',bottle:'original',id:'unknown'}),undefined);
  assert.deepEqual(swap.postcardCounts,second.postcardCounts);
  const starred=apply(swap,{type:'favorite',id:field});
  const restored=verifySaveBackup(exportSaveToBase64(starred),999);
  assert.deepEqual(restored.postcardDisplay,starred.postcardDisplay);
  assert.deepEqual(restored.postcardCounts,starred.postcardCounts);
  assert.equal(restored.postcardDisplay.frames.second.displayed,field);
  assert.deepEqual(apply(restored,{type:'favorite',id:field}).postcardDisplay.favorites,[]);
});

test('import validates ownership, paid material records and bottle access without migrating old saves',()=>{
  const raw={favorites:[a,a,'unknown',field],frames:{
    original:{displayed:'unknown',materials:[{id:a,count:3}]},
    second:{displayed:a,materials:material}
  }};
  const display=normalizePostcardDisplay(raw,[a,field],false);
  assert.deepEqual(display,{favorites:[a,field],frames:{original:{materials:[{id:a,count:3}]}}});
  assert.equal(normalizePostcardDisplay({frames:{original:{materials:[{id:field,count:3}]}}},[field],true),undefined);
  const old=verifySaveBackup(exportSaveToBase64(createInitialSaveData(100)),200);
  assert.equal(old.postcardDisplay,undefined);
});

test('an exhibit costs three copies once; arranging three different owned cards and alternating with a wood frame is free',()=>{
  const save=fixture();save.postcardCounts[a]=7;
  const frame=apply(save,{type:'craft',bottle:'original',materials:material,displayed:a});
  const request={type:'craft-exhibit',bottle:'original',title:'  瓶外的雨  ',cards:[a,field,b],materials:[{id:a,count:3}]};
  assert.equal(apply(frame,{...request,cards:[a,a,b]}),undefined);
  assert.equal(apply(frame,{...request,cards:[a,b,'unknown']}),undefined);
  assert.equal(apply(frame,{...request,materials:[{id:field,count:3}]}),undefined);
  const exhibit=apply(frame,request);
  assert.equal(exhibit.postcardCounts[a],2);
  assert.equal(exhibit.postcardCounts[field],1);
  assert.equal(exhibit.postcardDisplay.exhibits.original.title,'瓶外的雨');
  assert.deepEqual(exhibit.postcardDisplay.exhibits.original.cards,[a,field,b]);
  assert.deepEqual(exhibit.postcardDisplay.frames,frame.postcardDisplay.frames);
  assert.equal(exhibit.postcardDisplay.exhibits.second,undefined);
  assert.equal(apply(exhibit,request),undefined);
  const changed=apply(exhibit,{type:'edit-exhibit',bottle:'original',title:'',cards:[b,a,field]});
  assert.deepEqual(changed.postcardCounts,exhibit.postcardCounts);
  assert.equal(changed.postcardDisplay.exhibits.original.title,'瓶邊明信片展');
  const back=apply(changed,{type:'display',bottle:'original',id:a});
  assert.equal(back.postcardDisplay.exhibits.original.active,false);
  assert.deepEqual(back.postcardDisplay.exhibits.original.cards,[b,a,field]);
  const restored=verifySaveBackup(exportSaveToBase64(back),250);
  assert.deepEqual(restored.postcardDisplay,back.postcardDisplay);
  const reOpen=apply(restored,{type:'edit-exhibit',bottle:'original',title:'再開展',cards:[a,b,field]});
  const hide=apply(reOpen,{type:'hide-exhibit',bottle:'original'});
  assert.equal(hide.postcardDisplay.exhibits.original.active,false);
  assert.deepEqual(hide.postcardCounts,exhibit.postcardCounts);
  assert.equal(getPostcardBonusBePerMin(hide),getPostcardBonusBePerMin(save));
});
