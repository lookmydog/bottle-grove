import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import { quoteSilverInvitation,purchaseSilverInvitation,silverInvitationBeat,silverWalkMs,SILVER_INVITE_COST,SILVER_HUMAN_ART,SILVER_UNBOUND_ART } from '../src/engine/silverInvitation.ts';
import {planFenrirPatrol} from '../src/engine/fenrirPatrol.ts';
const tile=(facilityId,x,y)=>({facilityId,x,y,level:1});
const layout=[tile('ancient_tree',2,2),tile('spring',3,2),tile('lantern',4,2)];
const card={unlocked:true,stars:3};
const quote=(tiles=layout,weather='night',state=card)=>quoteSilverInvitation(tiles,weather,state,8);
test('a free wolf still visits regardless of stars, while invitations require 3 stars and a valid night habitat',()=>{
  assert.ok(planFenrirPatrol(layout,'night',8));
  assert.equal(quote(layout,'night',{unlocked:true,stars:2}).ready,false);
  assert.equal(quote(layout,'day').ready,false);
  assert.equal(quote(layout.slice(0,1)).ready,false);
  assert.equal(quote(layout,'aurora_night').ready,true);
});
test('nearby warmed light is optional and both payable routes preserve the existing save and free route',()=>{
  const before=structuredClone(layout);
  const q=quote();
  assert.equal(q.ready,true);
  assert.deepEqual(q.performances.map(p=>[p.place,p.patrol.destination]),[['spring',{x:3,y:2}],['lantern',{x:4,y:2}]]);
  assert.deepEqual(q.performances[0].patrol.trail,[{x:2,y:2},{x:3,y:2}]);
  assert.deepEqual(planFenrirPatrol(layout,'night',8).destination,{x:4,y:2});
  assert.deepEqual(layout,before);
  assert.equal(purchaseSilverInvitation(quote(layout.slice(0,2)),'lantern',100000),undefined);
});
test('a successful invitation charges exactly the fixed price, not increasing on later purchases',()=>{
  for(const bad of [undefined,NaN,Infinity,-1,SILVER_INVITE_COST-1])
    assert.equal(purchaseSilverInvitation(quote(),'spring',bad),undefined);
  const first=purchaseSilverInvitation(quote(),'spring',SILVER_INVITE_COST*2);
  assert.equal(first.balance,SILVER_INVITE_COST);
  const next=purchaseSilverInvitation(quote(),'lantern',first.balance);
  assert.equal(next.balance,0);
  assert.equal(purchaseSilverInvitation(quote(),'spring',next.balance),undefined);
});
test('shows once through the untying and return; reduced motion skips the walk but keeps the scene',()=>{
 const travel=silverWalkMs(3);
 assert.equal(silverInvitationBeat(0,3).beat,'walk');
 assert.equal(silverInvitationBeat(travel,3).beat,'transform');
 assert.equal(silverInvitationBeat(travel+1600,3).beat,'untie');
 assert.equal(silverInvitationBeat(travel+8000,3).beat,'rest');
 assert.equal(silverInvitationBeat(travel+10500,3).beat,'return');
 assert.equal(silverInvitationBeat(travel+12000,3).beat,'done');
 assert.equal(silverInvitationBeat(0,3,true).beat,'transform');
 assert.equal(silverInvitationBeat(700,3,true).beat,'untie');
 assert.equal(silverInvitationBeat(11000,3,true).beat,'done');
});
test('the before and after poses are distinct aligned transparent game assets',()=>{
  const assets=[SILVER_HUMAN_ART,SILVER_UNBOUND_ART].map(path=>readFileSync(new URL('../public'+path,import.meta.url)));
  for(const buf of assets){
    assert.equal(buf.toString('ascii',8,16),'WEBPVP8X');
    assert.equal(buf[20]&16,16);
    assert.equal(buf.readUIntLE(24,3)+1,240);
    assert.equal(buf.readUIntLE(27,3)+1,320);
  }
  assert.notDeepEqual(...assets);
  assert.ok(assets[0].length+assets[1].length<60000);
});
