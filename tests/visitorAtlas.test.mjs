import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {SQUIRREL_ATLAS_SIZE,SQUIRREL_FRAME} from '../src/render/squirrelArt.ts';
import {VISITOR_ATLAS,visitorAtlasUrl} from '../src/render/visitorAtlas.ts';

test('painted visitors ship as compact alpha WebP atlases with every frame inside the canvas',()=>{
  const expected={frog:1,cat:4,bird:4,gecko:4,snail:4,ray:2,eel:4,dragonfly:2,tit:3,squirrel:4,'white-fox':4,'frost-fairy':2,'fenrir-patrol':4};
  let bytes=0;
  assert.deepEqual(Object.keys(VISITOR_ATLAS).sort(),Object.keys(expected).sort());
  for(const [art,frames] of Object.entries(VISITOR_ATLAS)){
    const file=readFileSync(new URL('../public'+visitorAtlasUrl(art),import.meta.url));
    bytes+=file.length;
    assert.equal(file.toString('ascii',8,16),'WEBPVP8X');
    assert.equal(file[20]&16,16,art+' retains alpha');
    const w=file.readUIntLE(24,3)+1,h=file.readUIntLE(27,3)+1;
    assert.equal(frames.length,expected[art]);
    for(const [x,y,fw,fh] of frames)
      assert.ok(x>=0&&y>=0&&fw>0&&fh>0&&x+fw<=w&&y+fh<=h,art);
  }
  assert.ok(bytes<360_000,`visitors took ${bytes} bytes`);
});

test('live and draft squirrel share four 180×132 painted poses',()=>{
  assert.equal(new Set(Object.values(SQUIRREL_FRAME)).size,4);
  const file=readFileSync(new URL('../public'+visitorAtlasUrl('squirrel'),import.meta.url));
  assert.equal(file.readUIntLE(24,3)+1,SQUIRREL_ATLAS_SIZE.width);
  assert.equal(file.readUIntLE(27,3)+1,SQUIRREL_ATLAS_SIZE.height);
  assert.ok(file.length<30_000);
});
