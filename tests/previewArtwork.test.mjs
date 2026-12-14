import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';

const expected = {
  'seasonal-portraits': 'lichun yushui jingzhe chunfen qingming guyu lixia xiaoman mangzhong xiazhi xiaoshu dashu liqiu chushu bailu qiufen hanlu shuangjiang lidong xiaoxue daxue dongzhi xiaohan dahan'.split(' '),
  'tidal-discoveries': 'hermit jelly snail egret star fox moth seahorse ray squid eel moon'.split(' '),
};
test('each approved seasonal term and tidal species has one distinct bundled WebP', () => {
  const fingerprints = new Set();
  for (const [section, ids] of Object.entries(expected)) {
    const url = new URL(`../public/art/${section}/`, import.meta.url);
    assert.deepEqual(readdirSync(url).filter(name => name.endsWith('.webp')).sort(),
      ids.map(id => id + '.webp').sort());
    for (const id of ids) {
      const file = readFileSync(new URL(id + '.webp', url));
      assert.equal(file.subarray(0, 4).toString('ascii'), 'RIFF');
      assert.equal(file.subarray(8, 12).toString('ascii'), 'WEBP');
      assert.ok(file.byteLength > 5000 && file.byteLength < 140000, `${section}/${id} size`);
      fingerprints.add(createHash('sha256').update(file).digest('hex'));
    }
  }
  assert.equal(fingerprints.size, 36);
});
