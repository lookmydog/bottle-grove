import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { createServer } from 'vite';

let vite, tide, shore;
before(async () => {
  vite=await createServer({server:{middlewareMode:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'});
  tide=await vite.ssrLoadModule('/src/engine/tidalBottle.ts');
  shore=await vite.ssrLoadModule('/src/ui/tidalShorePreview.ts');
});
after(async()=>{await vite?.close()});

test('both preview endpoints are derived from the real tile coverage',()=>{
  for(const [height,kind] of [[0,'low'],[1,'high']]){
    for(let x=0;x<tide.TIDAL_SIZE;x++)for(let y=0;y<tide.TIDAL_SIZE;y++){
      assert.equal(y>=shore.shoreRows(height)[x],tide.tideCovers({x,y},kind));
    }
  }
});
test('the tide front advances continuously through fractional tile rows and never past its endpoints',()=>{
  const low=shore.shoreRows(0),high=shore.shoreRows(1);
  assert.deepEqual(shore.shoreRows(.5),high.map((row,x)=>(row+low[x])/2));
  assert.deepEqual(shore.shoreRows(-1),low);
  assert.deepEqual(shore.shoreRows(2),high);
  assert.notEqual(shore.shorePath(0),shore.shorePath(1));
  assert.match(shore.shorePath(.38,.06),/^M0 [\d.]+.* L8 [\d.]+$/);
});

test('watercolor grain is clipped to the water and uses normal compositing in scrolling dialogs', () => {
  const markup = new shore.TidalShorePreview().markup();
  assert.match(markup, /clip-path="url\(#bg-tidal-sea-clip\)"[^>]*><image href="\/art\/tidal-scene\/water-grain\.webp"[^>]* opacity="\.20"\/>/);
  assert.doesNotMatch(markup, /mix-blend-mode|soft-light/);
});
