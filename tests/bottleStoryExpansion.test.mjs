import assert from 'node:assert/strict';
import { test } from 'node:test';
import { availableBottleChapterRoutes, bottleChapterHints, isBottleChapter, planBottleChapter } from '../src/engine/bottleStoryRoutes.ts';
import { canPlayChapter, cardChapter, chaptersForCard, completeChapter, normalizeStoryShelf, STORY_IDS } from '../src/engine/cardStoryBook.ts';

const tile=(x,y,facilityId,level=1)=>({x,y,facilityId,level});
const tree=tile(3,3,'ancient_tree');
const spring=tile(4,3,'spring');
const lamp=tile(4,4,'lantern');
const dew=[tree,spring];
const night=[tree,tile(3,4,'lantern')];
const size=8;

test('Dew and flute use the same spring as the tree and lamp, only at misty dawn',()=>{
  const p=(board,ambience='misty_dawn')=>planBottleChapter('dewFluteGarden',board,ambience,size);
  assert.equal(p(dew),'roots');
  assert.equal(p([...dew,lamp]),'lamp');
  assert.equal(p([...dew,tile(3,4,'lantern')]),'roots'); // touching the tree alone is not enough
  assert.equal(p([tree,tile(4,4,'spring'),lamp]),undefined);
  assert.equal(p([tree], 'misty_dawn'),undefined);
  assert.equal(p([...dew,lamp], 'day'),undefined);
});

test('Moth and guardian look in water only when it is beside their lantern',()=>{
  const p=(board,ambience='night')=>planBottleChapter('mothGarden',board,ambience,size);
  assert.equal(p(night),'lamp');
  assert.equal(p([...night,tile(4,4,'spring')]),'mirror');
  assert.equal(p([...night,spring]),'lamp');
  assert.equal(p([...night,tile(3,8,'spring')]),'lamp');
  assert.equal(p([tile(7,0,'spring'),tile(0,1,'lantern'),tile(1,1,'ancient_tree')]),'lamp');
  assert.equal(p([tree,tile(4,4,'lantern'),spring]),undefined);
  assert.equal(p([...night,tile(4,4,'spring')], 'aurora_night'),undefined);
});

test('Multiple matching anchors use the same top-left order irrespective of tile placement order',()=>{
  const board=[...dew,lamp,tile(0,0,'ancient_tree'),tile(1,0,'spring')];
  assert.equal(planBottleChapter('dewFluteGarden',board,'misty_dawn',size),'roots');
  assert.equal(planBottleChapter('dewFluteGarden',board.reverse(),'misty_dawn',size),'roots');
});

test('Both pairs require the two cards but no stars; stories and keepsakes stay independent',()=>{
  for (const id of ['dewFluteGarden','mothGarden']) {
    const {card,partner}=cardChapter(id);
    assert(chaptersForCard(card).includes(id));
    assert(chaptersForCard(partner).includes(id));
    assert(!canPlayChapter(id,{[card]:{unlocked:true,stars:3}}));
    const cards={[card]:{unlocked:true,stars:1},[partner]:{unlocked:true,stars:1}};
    assert(canPlayChapter(id,cards));
    const [a,b]=Object.keys(bottleChapterHints(id));
    assert.deepEqual(availableBottleChapterRoutes(id,[],'day',size,{seen:[a]}),[a]);
    const read=completeChapter(completeChapter(undefined,a),b);
    const normalized=normalizeStoryShelf({[id]:{...read,seen:[...read.seen,'bogus']},moonGarden:{first:'spring',seen:['spring']}},cards);
    assert.deepEqual(normalized,{[id]:{first:a,seen:[a,b]}});
  }
  for (const id of STORY_IDS.filter(isBottleChapter)) {
    assert.deepEqual(Object.keys(bottleChapterHints(id)),Object.keys(cardChapter(id).routes));
  }
});
