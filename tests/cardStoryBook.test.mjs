import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {test} from 'node:test';
import {createServer} from 'vite';
import {STORY_IDS,cardChapter,chaptersForCard,canPlayChapter,isChapterRoute,normalizeStoryShelf,completeChapter} from '../src/engine/cardStoryBook.ts';
const all=Object.fromEntries(STORY_IDS.flatMap(id=>{const c=cardChapter(id);return [c.card,c.partner].map(card=>[card,{unlocked:true,stars:1}]);}));
test('chapters have two endings and one dedicated CG; only the bottle sequel reuses an existing card pair',()=>{
  const cards=new Set(), illustrations=new Set();
  for(const id of STORY_IDS){
    const c=cardChapter(id);
    if(id==='moonGarden')assert.deepEqual([c.card,c.partner],[cardChapter('moon').card,cardChapter('moon').partner]);
    else assert.ok(!cards.has(c.card));
    cards.add(c.card);
    assert.ok(canPlayChapter(id,all));
    assert.ok(chaptersForCard(c.card).includes(id));
    assert.ok(chaptersForCard(c.partner).includes(id));
    assert.equal(canPlayChapter(id,{...all,[c.partner]:undefined}),false);
    assert.equal(isChapterRoute(id,'constructor'),false);
    assert.equal(Object.keys(c.routes).length,2);
    const endingArt=Object.values(c.scenes).filter(scene=>scene.fallback);
    assert.equal(endingArt.length,1);
    const scene=endingArt[0];
    illustrations.add(scene.art);
    assert.ok(existsSync(new URL('../public'+c.scenes[scene.fallback].art,import.meta.url)));
    const image=readFileSync(new URL('../public'+scene.art,import.meta.url));
    assert.equal(image.toString('ascii',8,12),'WEBP');
    assert.ok(image.length<360000);
    for(const ending of Object.values(c.routes)){
      assert.equal(ending.lines.at(-1)[1],ending.keepsake);
      assert.ok(Object.hasOwn(c.scenes,ending.scene));
      for(const [,,key] of [...c.opening,...ending.lines]){
        assert.ok(key in c.scenes && !c.scenes[key].fallback);
        assert.ok(existsSync(new URL('../public'+c.scenes[key].art,import.meta.url)));
      }
    }
  }
  assert.equal(illustrations.size,11);
});
test('replays retain the first quote and never accept another chapter’s route',()=>{
  const leaf=completeChapter(completeChapter(undefined,'duet'),'listen');
  assert.deepEqual(leaf,{first:'duet',seen:['duet','listen']});
  const input={leaf:{...leaf,seen:['release','listen','listen']},aurora:{first:'duet',seen:['stay']},moon:{first:'eave',seen:['eave']}};
  assert.deepEqual(normalizeStoryShelf(input,all),{leaf});
  assert.equal(normalizeStoryShelf(input,{...all,tree_spirit:{unlocked:false}}),undefined);
});
test('backups preserve the original moon story and both new chapter records independently',async()=>{
  const v=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]}});
  try{
    const s=await v.ssrLoadModule('/src/storage/saveStorage.ts');
    const base=s.createInitialSaveData(17_800_000_000);
    const cards={...base.cards};
    for(const [k,value] of Object.entries(all))cards[k]={...cards[k],...value};
    const legacy={...base,cards,cardStory:{first:'eave',seen:['eave','spring']}};
    const read=save=>s.verifySaveBackup(s.exportSaveToBase64(save));
    assert.deepEqual(read(legacy).cardStory,legacy.cardStory);
    assert.equal(read(legacy).cardStoryShelf,undefined);
    const save={...legacy,cardStoryShelf:{leaf:{first:'duet',seen:['duet','listen']},aurora:{first:'stay',seen:['stay','release']},mist:{first:'ripple',seen:['ripple','hum']},amber:{first:'sow',seen:['sow','seal']},shelter:{first:'shared',seen:['shared','neighbors']},thaw:{first:'melt',seen:['melt','gap']},starmark:{first:'notch',seen:['notch','eaves']},moonGarden:{first:'spring',seen:['spring','eave']},dewFluteGarden:{first:'roots',seen:['roots','lamp']},mothGarden:{first:'mirror',seen:['mirror']}}};
    const result=read(save);
    assert.deepEqual(result.cardStory,legacy.cardStory);
    assert.deepEqual(result.cardStoryShelf,save.cardStoryShelf);
    assert.deepEqual(result.resources,base.resources);
    for(const id of Object.keys(all))assert.equal(result.cards[id].stars,1);
  }finally{await v.close();}
});
