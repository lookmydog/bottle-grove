import assert from 'node:assert/strict';
import test from 'node:test';
import {planCloudNest,rememberCloudLanding,canReadNestTale,newCloudPainting,NEST_TALE,NEST_PRESETS,nextNestWind,normalizeCloudNest} from '../src/engine/cloudNest.ts';

test('moving the leaf changes the landing without changing the outbound wind',()=>{
  assert.equal(planCloudNest('outbound','eave').landing,'lantern');
  assert.equal(planCloudNest('outbound','gap').landing,'eave');
  assert.equal(planCloudNest('returning','gap').landing,'eave');
  assert.equal(planCloudNest('returning','eave').landing,'eave');
});

test('the short story needs both seen landings; repeated flights do not count as another landing',()=>{
  const empty=Object.freeze([]);
  const eave=rememberCloudLanding(empty,'eave');
  assert.deepEqual(empty,[]);
  assert.equal(canReadNestTale(eave),false);
  assert.equal(rememberCloudLanding(eave,'eave'),eave);
  assert.equal(canReadNestTale(rememberCloudLanding(eave,'lantern')),true);
  assert.equal(canReadNestTale(rememberCloudLanding(['lantern'],'eave')),true);
  assert.notDeepEqual(NEST_TALE.ending.wait,NEST_TALE.ending.invite);
});

test('each preset produces a different flight; move the pad or bell and the result changes',()=>{
  const a=NEST_PRESETS.lantern,b=NEST_PRESETS.cloud,c=NEST_PRESETS.crown;
  assert.deepEqual([a,b,c].map(m=>planCloudNest(m.wind,m.layout).landing),['lantern','cloud','crown']);
  assert.equal(planCloudNest('outbound',{...b.layout,pad:'shore'}).landing,'lantern');
  assert.equal(planCloudNest('rising',{...c.layout,bell:'valley'}).landing,'eave');
  assert.equal(planCloudNest('rising',{...c.layout,bell:'valley',pad:'cloud'}).landing,'cloud');
  assert.equal(planCloudNest('rising',{...c.layout,leaf:'gap'}).landing,'eave');
  assert.deepEqual(['outbound','returning','rising'].map(nextNestWind),['returning','rising','outbound']);
});

test('portions of a restored layout are sanitized independently; new short stories unlock from the matching landings',()=>{
  assert.equal(normalizeCloudNest(undefined),undefined);
  const raw={wind:'bad',layout:{leaf:'gap',bell:'bad',pad:'cloud'},seen:['cloud','crown','cloud','invalid']};
  const restored=normalizeCloudNest(raw);
  assert.deepEqual(restored,{wind:'outbound',layout:{leaf:'gap',bell:'valley',pad:'cloud'},seen:['cloud','crown']});
  assert.equal(canReadNestTale(restored.seen,'cloud'),true);
  assert.equal(canReadNestTale(restored.seen,'crown'),true);
  assert.equal(canReadNestTale(restored.seen,'lantern'),false);
  assert.deepEqual(normalizeCloudNest(JSON.parse(JSON.stringify(restored))),restored);
});

test('actual game backup round-trips cloud nest without changing another bottle or BE',async()=>{
  const {createServer}=await import('vite');
  const server=await createServer({server:{middlewareMode:true,ws:false},appType:'custom'});
  try {
    const {createInitialSaveData,exportSaveToBase64,verifySaveBackup}=await server.ssrLoadModule('/src/storage/saveStorage.ts');
    const original=createInitialSaveData(2000);
    const old=verifySaveBackup(exportSaveToBase64(original),2000);
    assert.equal(old.cloudNest,undefined);
    const painting=newCloudPainting(); painting[0].x=277; painting[0].cuts=[{x:5,y:-6}];
    const cloudNest=normalizeCloudNest({wind:'rising',layout:{leaf:'eave',bell:'crown',pad:'cloud'},seen:['crown','eave'],painting});
    const updated=verifySaveBackup(exportSaveToBase64({...original,cloudNest}),2000);
    assert.deepEqual(updated.cloudNest,cloudNest);
    assert.deepEqual(updated.resources,old.resources);
    assert.deepEqual(updated.tiles,old.tiles);
  } finally { await server.close(); }
});
