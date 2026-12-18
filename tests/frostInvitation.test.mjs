import assert from 'node:assert/strict';
import {test} from 'node:test';
import {FOX_INVITE_COST} from '../src/engine/foxInvitation.ts';
import {quoteFrostInvitation,purchaseFrostInvitation,FROST_INVITE_COST} from '../src/engine/frostInvitation.ts';
const t=(facilityId,x,y,level=1)=>({facilityId,x,y,level});
const tiles=[t('spring',3,4),t('sanctuary',4,4,2),t('sanctuary',5,4),t('sanctuary',7,4),t('lantern',3,3)];

test('free quote lists only specific windows near water in appropriate weather',()=>{
 const q=quoteFrostInvitation(tiles,'misty_dawn');
 assert.equal(q.ready,true);
 assert.deepEqual(q.windows.map(x=>x.id),['4,4','5,4']);
 assert.equal(q.windows[0].visit.cottageLevel,2);
 assert.deepEqual(q.windows[1].visit.spring,{x:3,y:4});
 assert.equal(quoteFrostInvitation(tiles,'dusk').ready,false);
 assert.equal(quoteFrostInvitation([tiles[0]],'rain_night').ready,false);
});

test('single confirmed cost, both patterns same price, stale target and invalid pattern refused',()=>{
 const q=quoteFrostInvitation(tiles,'rain_night');
 assert.equal(FROST_INVITE_COST,3200);
 assert.ok(FROST_INVITE_COST<FOX_INVITE_COST);
 assert.equal(purchaseFrostInvitation(q,{window:'7,4',motif:'star'},10000),undefined);
 assert.equal(purchaseFrostInvitation(q,{window:'4,4',motif:'constructor'},10000),undefined);
 assert.equal(purchaseFrostInvitation(q,{window:'4,4',motif:'star'},FROST_INVITE_COST-1),undefined);
 const first=purchaseFrostInvitation(q,{window:'4,4',motif:'star'},10000);
 assert.equal(first.balance,6800);
 assert.equal(first.visit.motif,'star');
 assert.deepEqual(first.visit.cottage,{x:4,y:4});
 const next=purchaseFrostInvitation(q,{window:'5,4',motif:'rosette'},first.balance);
 assert.equal(next.balance,3600);
 assert.equal(next.visit.motif,'rosette');
 assert.deepEqual(next.visit.cottage,{x:5,y:4});
});
