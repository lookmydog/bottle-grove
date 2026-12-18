import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {quoteFoxInvitation,purchaseFoxInvitation,foxInvitationBeat,foxApproachMs,FOX_INVITE_COST} from '../src/engine/foxInvitation.ts';

const k=(facilityId,x,y)=>({facilityId,x,y,level:1});
const tiles=[k('ancient_tree',2,2),k('spring',3,2),k('lantern',4,2)];
const fox={unlocked:true,stars:3,shards:1,clicksOrEvents:0};

test('human form keeps the star gate, dusk and living-board rules',()=>{
  assert.equal(quoteFoxInvitation(tiles,'dusk',undefined,8).ready,false);
  assert.equal(quoteFoxInvitation(tiles,'dusk',{...fox,stars:2},8).ready,false);
  assert.equal(quoteFoxInvitation(tiles,'dusk',{...fox,unlocked:false},8).ready,false);
  assert.equal(quoteFoxInvitation(tiles,'day',fox,8).ready,false);
  assert.equal(quoteFoxInvitation([tiles[0]],'dusk',fox,8).ready,false);
  assert.equal(quoteFoxInvitation(tiles,'dusk',fox,8).ready,true);
});

test('a chosen site is revalidated, preview never charges, purchase charges fixed cost without card changes',()=>{
  const at=quoteFoxInvitation(tiles,'dusk',fox,8);
  assert.deepEqual(at.performances.map(p=>p.place),['spring','lantern']);
  assert.deepEqual(at.performances.map(p=>p.trail.length),[2,3]);
  assert.equal(purchaseFoxInvitation(at,'spring',FOX_INVITE_COST-1),undefined);
  assert.equal(purchaseFoxInvitation(quoteFoxInvitation(tiles.slice(0,2),'dusk',fox,8),'lantern',FOX_INVITE_COST),undefined);
  assert.equal(purchaseFoxInvitation(at,'lantern',FOX_INVITE_COST+10).balance,10);
  assert.equal(fox.stars,3);
  assert.equal(fox.shards,1);
});

test('the actor returns to white form after the performance, and reduced motion keeps the human beat',()=>{
  const start=foxApproachMs(3);
  assert.equal(foxInvitationBeat(0,3).beat,'approach');
  assert.equal(foxInvitationBeat(start,3).beat,'transform');
  assert.equal(foxInvitationBeat(start+1500,3).beat,'human');
  assert.equal(foxInvitationBeat(start+11400,3).beat,'return');
  assert.equal(foxInvitationBeat(start+15000,3).beat,'done');
  assert.equal(foxInvitationBeat(0,3,true).beat,'transform');
  assert.equal(foxInvitationBeat(600,3,true).beat,'human');
  const asset=readFileSync(new URL('../public/art/visitors/white-fox-human.webp',import.meta.url));
  assert.equal(asset.toString('ascii',8,16),'WEBPVP8X');
  assert.equal(asset[20]&16,16);
  assert.ok(asset.length<80000);
});
