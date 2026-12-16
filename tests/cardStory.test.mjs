import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'vite';
import { STORY_CAT, STORY_FROG, canReadCardStory, normalizeCardStory, rememberCardStory, STORY_ENDINGS,
  STORY_OPENING, STORY_ROUTES } from '../src/engine/cardStory.ts';

test('two unlocked cards, not star ratings, make the story available',()=>{
  const cat={unlocked:true,stars:1},frog={unlocked:true,stars:1};
  assert.equal(canReadCardStory({[STORY_CAT]:cat,[STORY_FROG]:frog}),true);
  assert.equal(canReadCardStory({[STORY_CAT]:cat}),false);
  assert.equal(canReadCardStory({[STORY_CAT]:{unlocked:false,stars:3},[STORY_FROG]:frog}),false);
});
test('routes have different scenes and endings; replay preserves the first line without duplicates',()=>{
  assert.ok(STORY_OPENING.length>=6);
  for(const key of Object.keys(STORY_ENDINGS)){
    assert.ok(STORY_ROUTES[key].length>=6);
    assert.equal(STORY_ROUTES[key].at(-1)[1],STORY_ENDINGS[key].keepsake);
  }
  const first=rememberCardStory(undefined,'eave');
  assert.equal(rememberCardStory(first,'eave'),first);
  const both=rememberCardStory(first,'spring');
  assert.deepEqual(both,{first:'eave',seen:['eave','spring']});
  assert.deepEqual(normalizeCardStory({...both,seen:['spring','unknown','spring']}),both);
  assert.equal(normalizeCardStory({first:'unknown',seen:['spring']}),undefined);
});
test('old backups remain valid; story progress round-trips without changing the wallet, stars or setting',async()=>{
  const vite=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]}});
  try{
    const s=await vite.ssrLoadModule('/src/storage/saveStorage.ts');
    const base=s.createInitialSaveData(1_800_000_000_000);
    const round=save=>s.verifySaveBackup(s.exportSaveToBase64(save),1_800_000_000_000);
    assert.equal(round(base).cardStory,undefined);
    const cards={...base.cards};
    for(const key of [STORY_CAT,STORY_FROG])cards[key]={...cards[key],unlocked:true,stars:1};
    const save={...base,cards,resources:{bioEssence:777},ambience:'misty_dawn',cardStory:{first:'spring',seen:['spring','eave']}};
    const verified=round(save);
    assert.deepEqual(verified.cardStory,save.cardStory);
    assert.deepEqual(verified.resources,save.resources);
    assert.equal(verified.ambience,save.ambience);
    assert.equal(verified.cards[STORY_CAT].stars,1);
    assert.equal(round({...base,cardStory:save.cardStory}).cardStory,undefined);
  } finally { await vite.close(); }
});
