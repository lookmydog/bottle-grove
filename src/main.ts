import './ui/gameHud.css';
import { Application } from 'pixi.js';
import {
  aggregateCardAndAlbumModifiers,
  calculateBePerMinute,
  calculateEnvironmentStats
} from '@/engine/terrariumCalculator';
import { IsoTerrariumGrid } from '@/render/isoGrid';
import {
  claimOfflineReward,
  loadGameFromIndexedDB,
  previewOfflineReward,
  saveGameToIndexedDB
} from '@/storage/saveStorage';
import { BottleGroveHud } from '@/ui/gameHud';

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

  let grid!: IsoTerrariumGrid;
  let hud!: BottleGroveHud;

  const refreshAll = () => {
    const modifiers = aggregateCardAndAlbumModifiers(save.cards);
    const envStats = calculateEnvironmentStats(save.tiles, modifiers);
    const bePerMinute = calculateBePerMinute(save.tiles, envStats, modifiers);
    grid.setTiles(save.tiles);
    hud.render({ save, envStats, bePerMinute });
  };

  hud = new BottleGroveHud(container, {
    onChangeAmbience: async (ambience) => {
      save = await saveGameToIndexedDB({ ...save, ambience });
      refreshAll();
    },
    onClaimOfflineReward: async () => {
      const claimed = await claimOfflineReward(save);
      save = claimed.updatedSave;
      refreshAll();
    },
    onSaveChanged: async (updatedSave) => {
      save = await saveGameToIndexedDB(updatedSave);
      refreshAll();
    }
  });

  grid = new IsoTerrariumGrid(app, {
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
      save = await saveGameToIndexedDB(save);
      refreshAll();
    }
  });

  refreshAll();

  const pendingOffline = previewOfflineReward(save);
  if (pendingOffline.rewardBe > 0) {
    hud.showOfflineModal(pendingOffline);
  }

  window.addEventListener('resize', () => {
    grid.centerBoard();
  });

  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState === 'hidden') {
      save = { ...save, lastActiveAt: Date.now() };
      await saveGameToIndexedDB(save);
    }
  });

  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch((err) => {
        console.warn('Service Worker 註冊失敗:', err);
      });
    });
  }
}

bootstrap();
