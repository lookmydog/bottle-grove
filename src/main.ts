import { Application } from 'pixi.js';
import { IsoTerrariumGrid } from '@/render/isoGrid';
import {
  claimOfflineReward,
  loadGameFromIndexedDB,
  previewOfflineReward,
  saveGameToIndexedDB
} from '@/storage/saveStorage';

async function bootstrap() {
  const container = document.getElementById('app');
  if (!container) return;

  const app = new Application();
  await app.init({
    resizeTo: container,
    backgroundColor: 0x16261e,
    antialias: true,
    resolution: Math.min(window.devicePixelRatio || 1, 2),
    autoDensity: true
  });

  container.appendChild(app.canvas);

  let save = await loadGameFromIndexedDB();
  const pendingOffline = previewOfflineReward(save);
  if (pendingOffline.rewardBe > 0) {
    console.log('可領取離線收益:', pendingOffline);
  }

  const grid = new IsoTerrariumGrid(app, {
    tileWidth: 64,
    tileHeight: 32,
    onTileTap: async (coord, existingTile) => {
      if (existingTile) {
        console.log('點擊已放置設施:', coord, existingTile);
        return;
      }
      save = {
        ...save,
        tiles: [...save.tiles, { x: coord.x, y: coord.y, facilityId: 'lantern', level: 1 }]
      };
      grid.setTiles(save.tiles);
      await saveGameToIndexedDB(save);
    }
  });

  grid.setTiles(save.tiles);

  window.addEventListener('resize', () => {
    grid.centerBoard();
  });

  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState === 'hidden') {
      save = { ...save, lastActiveAt: Date.now() };
      await saveGameToIndexedDB(save);
    }
  });

  void claimOfflineReward;

  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch((err) => {
        console.warn('Service Worker 註冊失敗:', err);
      });
    });
  }
}

bootstrap();
