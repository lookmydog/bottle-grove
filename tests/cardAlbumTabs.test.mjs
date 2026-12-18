import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'vite';

test('five bonus cards have their own tab and habitat, while the 24 set cards and rewards stay unchanged', async () => {
  const vite = await createServer({server:{middlewareMode:true, hmr:false},appType:'custom'});
  try {
    const [{cardAlbumTab,isCardAlbumTabId,BONUS_CARD_HABITATS}, {TERRARIUM_CONFIG}] = await Promise.all([
      vite.ssrLoadModule('/src/ui/cardAlbumTabs.ts'),vite.ssrLoadModule('/src/config/terrariumConfig.ts')]);
    assert.equal(isCardAlbumTabId('album_bonus'),true);
    assert.equal(isCardAlbumTabId('other'),false);
    const {cardIds,reward} = cardAlbumTab('album_bonus');
    assert.deepEqual(cardIds,['nine_tailed_fox','fenrir','dream_tapir','qingluan','luoji']);
    assert.equal(reward,undefined);
    for(const card of cardIds) assert.ok(BONUS_CARD_HABITATS[card]);
    const regular = TERRARIUM_CONFIG.albums.flatMap(album => {
      const tab = cardAlbumTab(album.id);
      assert.deepEqual(tab.cardIds,album.cardIds);
      assert.equal(tab.reward,album.completionReward);
      return tab.cardIds;
    });
    assert.equal(new Set(regular).size,24);
    for(const card of cardIds) assert.ok(!regular.includes(card));
  } finally { await vite.close(); }
});
