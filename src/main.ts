import './ui/gameHud.css';
import { Application } from 'pixi.js';
import { TerrariumSoundEngine } from '@/audio/soundEngine';
import { TERRARIUM_CONFIG } from '@/config/terrariumConfig';
import { recordCardInteraction } from '@/engine/cardSystem';
import { detectHabitats } from '@/engine/habitatSystem';
import { applyDailyLoginBonus } from '@/engine/dailyBonus';
import {
  buildFacilityOnTile,
  FacilityId,
  moveFacilityOnTile,
  removeFacilityOnTile,
  upgradeFacilityOnTile
} from '@/engine/facilityActions';
import {
  getPostcardBonusBePerMin,
  rollBubblePostcard,
  rollOfflinePostcard,
  SaveWithPostcards
} from '@/engine/postcardSystem';
import {
  aggregateCardAndAlbumModifiers,
  calculateBePerMinute,
  calculateEnvironmentStats,
  PlacedTile
} from '@/engine/terrariumCalculator';
import {
  popUndoSnapshot,
  pushUndoSnapshot,
  UndoSnapshot
} from '@/engine/undoManager';
import { ActiveBubble, trySpawnBubble } from '@/engine/visitorSystem';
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

  const sound = new TerrariumSoundEngine();
  const unlockAudioOnce = () => {
    sound.unlock();
  };
  window.addEventListener('pointerdown', unlockAudioOnce, { passive: true });
  window.addEventListener('keydown', unlockAudioOnce, { passive: true });

  let save: SaveWithPostcards = await loadGameFromIndexedDB();
  let selectedBuildFacility: FacilityId = 'spring';
  let pendingMoveSource: PlacedTile | null = null;
  let activeBubbles: ActiveBubble[] = [];
  let undoStack: UndoSnapshot[] = [];
  let passiveBeAccumulator = 0;

  let grid!: IsoTerrariumGrid;
  let hud!: BottleGroveHud;

  const refreshAll = () => {
    const modifiers = aggregateCardAndAlbumModifiers(save.cards);
    const envStats = calculateEnvironmentStats(save.tiles, modifiers);
    const postcardBonus = getPostcardBonusBePerMin(save);
    const bePerMinute = calculateBePerMinute(save.tiles, envStats, modifiers, postcardBonus);

    sound.setAmbience(save.ambience);
    grid.setAmbience(save.ambience);
    grid.setStarlightFrame(save.unlockedSkinIds.includes('skin_starlight_frame'));
    grid.setTiles(save.tiles);
    grid.setHabitats(detectHabitats(save.tiles, save.ambience));
    grid.setBubbles(activeBubbles);

    hud.render({
      save,
      envStats,
      bePerMinute,
      selectedBuildFacility,
      canUndo: undoStack.length > 0
    });
  };

  hud = new BottleGroveHud(
    container,
    {
      onChangeAmbience: async (ambience) => {
        save = await saveGameToIndexedDB({ ...save, ambience });
        refreshAll();
      },
      onToggleSound: () => sound.toggleEnabled(),
      onPlayUiTap: () => sound.playSoftClick(),
      onCardStarUpgraded: () => sound.playUnlockFanfare(),
      onClaimOfflineReward: async () => {
        const postcardBonus = getPostcardBonusBePerMin(save);
        const claimed = await claimOfflineReward(save, Date.now(), postcardBonus);
        save = claimed.updatedSave;

        const pcRoll = rollOfflinePostcard(save, claimed.offlineResult);
        if (pcRoll.dropped && pcRoll.postcard) {
          save = await saveGameToIndexedDB(pcRoll.updatedSave);
          sound.playUnlockFanfare();
          if (pcRoll.isFirstTime) {
            hud.showUnlockModal({
              title: `✉️ 新奇遇明信片：${pcRoll.postcard.title}`,
              badge: pcRoll.postcard.code,
              description: pcRoll.postcard.caption,
              rewardText: `+${pcRoll.postcard.bonusBePerMin.toFixed(2)} BE/分`
            });
          } else {
            hud.showToast(
              `+${claimed.offlineResult.rewardBe} BE · ✉️ 奇遇明信片「${pcRoll.postcard.title}」！`
            );
          }
        }

        refreshAll();
      },
      onSelectBuildFacility: (facilityId) => {
        pendingMoveSource = null;
        selectedBuildFacility = facilityId;
        refreshAll();
      },
      onUpgradeTile: async (tile: PlacedTile) => {
        const prev = save;
        const res = upgradeFacilityOnTile(save, { x: tile.x, y: tile.y });
        if (!res.ok) {
          hud.showToast(res.reason ?? '無法升級');
          return;
        }
        undoStack = pushUndoSnapshot(undoStack, prev, 'upgrade', '升級設施');
        save = await saveGameToIndexedDB(res.updatedSave);
        sound.playBuildChime();
        hud.showToast(`升級成功（-${res.costBe} BE）`);
        refreshAll();
      },
      onStartMoveTile: (tile: PlacedTile) => {
        pendingMoveSource = tile;
        hud.setInspectedTile(null);
        const name = TERRARIUM_CONFIG.facilities[tile.facilityId].levels[tile.level].name;
        hud.showToast(`請點選空白格將「${name}」移過去`);
      },
      onRemoveTile: async (tile: PlacedTile) => {
        const prev = save;
        const res = removeFacilityOnTile(save, { x: tile.x, y: tile.y });
        if (!res.ok) {
          hud.showToast(res.reason ?? '無法拆除');
          return;
        }
        undoStack = pushUndoSnapshot(undoStack, prev, 'remove', '拆除設施');
        save = await saveGameToIndexedDB(res.updatedSave);
        sound.playUndoReverse();
        hud.setInspectedTile(null);
        hud.showToast(`已拆除並回收 +${res.refundBe} BE`);
        refreshAll();
      },
      onUndo: async () => {
        const popped = popUndoSnapshot(undoStack, save);
        if (!popped.undone) {
          hud.showToast('目前沒有可撤回的設施操作');
          return;
        }
        undoStack = popped.nextStack;
        save = await saveGameToIndexedDB(popped.restoredSave);
        pendingMoveSource = null;
        sound.playUndoReverse();
        hud.setInspectedTile(null);
        hud.showToast(`↩️ 已撤回：${popped.label}`);
        refreshAll();
      },
      onSaveChanged: async (updatedSave) => {
        save = await saveGameToIndexedDB(updatedSave);
        refreshAll();
      }
    },
    sound.isEnabled()
  );

  grid = new IsoTerrariumGrid(app, {
    tileWidth: 64,
    tileHeight: 32,
    onTileTap: async (coord, existingTile) => {
      if (existingTile) {
        pendingMoveSource = null;
        grid.setPreviewPlacement(null);
        sound.playSoftClick();
        hud.setInspectedTile(existingTile);
        return;
      }

      hud.setInspectedTile(null);

      if (pendingMoveSource) {
        const prev = save;
        const moveRes = moveFacilityOnTile(
          save,
          { x: pendingMoveSource.x, y: pendingMoveSource.y },
          coord
        );
        pendingMoveSource = null;
        grid.setPreviewPlacement(null);

        if (!moveRes.ok) {
          hud.showToast(moveRes.reason ?? '無法移動');
          return;
        }

        undoStack = pushUndoSnapshot(undoStack, prev, 'move', '移動設施');
        save = await saveGameToIndexedDB(moveRes.updatedSave);
        sound.playBuildChime();
        hud.showToast('設施移動完成');
        refreshAll();
        return;
      }

      grid.setPreviewPlacement(coord, selectedBuildFacility);

      const prev = save;
      const res = buildFacilityOnTile(save, coord, selectedBuildFacility);
      if (!res.ok) {
        hud.showToast(res.reason ?? '無法建造');
        return;
      }
      undoStack = pushUndoSnapshot(undoStack, prev, 'build', '建造設施');
      save = await saveGameToIndexedDB(res.updatedSave);
      sound.playBuildChime();
      hud.showToast(`建造完成（-${res.costBe} BE）`);
      refreshAll();
    },
    onBubbleTap: async (bubble) => {
      activeBubbles = activeBubbles.filter((b) => b.id !== bubble.id);
      sound.playBubblePop();
      grid.spawnFloatingText(bubble.gridX, bubble.gridY, `+${bubble.beReward} BE`);

      let nextSave: SaveWithPostcards = {
        ...save,
        resources: {
          ...save.resources,
          bioEssence: save.resources.bioEssence + bubble.beReward
        }
      };

      const prevCardState = save.cards[bubble.cardId];
      const outcome = recordCardInteraction(nextSave, bubble.cardId, 1);
      nextSave = outcome.updatedSave;
      const afterCardState = nextSave.cards[bubble.cardId];

      const cardProgressed =
        (!prevCardState?.unlocked && Boolean(afterCardState?.unlocked)) ||
        (afterCardState?.shards ?? 0) > (prevCardState?.shards ?? 0) ||
        (afterCardState?.clicksOrEvents ?? 0) !== (prevCardState?.clicksOrEvents ?? 0);

      const pcRoll = rollBubblePostcard(nextSave, bubble.cardId);
      if (pcRoll.dropped && pcRoll.postcard) {
        nextSave = pcRoll.updatedSave;
      }

      save = await saveGameToIndexedDB(nextSave);

      if (pcRoll.dropped && pcRoll.postcard && pcRoll.isFirstTime) {
        sound.playUnlockFanfare();
        hud.showUnlockModal({
          title: `✉️ 新奇遇明信片：${pcRoll.postcard.title}`,
          badge: pcRoll.postcard.code,
          description: pcRoll.postcard.caption,
          rewardText: `+${pcRoll.postcard.bonusBePerMin.toFixed(2)} BE/分`
        });
      } else if (outcome.newlyCompletedAlbums.length > 0) {
        const completed = outcome.newlyCompletedAlbums[0];
        sound.playUnlockFanfare();
        hud.showUnlockModal({
          title: `🎊 集滿卡冊《${completed.album.title}》`,
          badge: '套組完成獎勵',
          description: completed.album.completionReward.description,
          rewardText: completed.album.completionReward.name
        });
      } else if (outcome.newlyUnlockedCards.length > 0) {
        const card = outcome.newlyUnlockedCards[0];
        const storyText = card.flavor
          ? `${card.flavor.portraitTag} ${card.flavor.speaker}：「${card.flavor.quote.replace(/^「|」$/g, '')}」`
          : card.trigger.description;
        sound.playUnlockFanfare();
        hud.showUnlockModal({
          title: `🎉 解鎖記憶卡：${card.name}`,
          badge: `${card.code} · ${card.rarity}`,
          description: storyText,
          rewardText: card.starBonuses[1].summary,
          imageUrl: card.flavor?.imageUrl
        });
      } else if (pcRoll.dropped && pcRoll.postcard) {
        sound.playUnlockFanfare();
        hud.showToast(`✉️ 獲得明信片「${pcRoll.postcard.title}」（+${bubble.beReward} BE）`);
      } else if (outcome.convertedShardsCards.length > 0) {
        const item = outcome.convertedShardsCards[0];
        hud.showToast(`✨ ${item.card.name} 碎片 +${item.shardsGained}（+${bubble.beReward} BE）`);
      } else if (!cardProgressed) {
        hud.showToast(`+${bubble.beReward} BE（${bubble.cardName} 條件尚未齊全，可至卡冊查看）`);
      } else {
        hud.showToast(`✨ 收集 +${bubble.beReward} BE（${bubble.cardName} 進度 +1）`);
      }

      refreshAll();
    }
  });

  const daily = applyDailyLoginBonus(save);
  if (daily.grantedBe > 0) {
    save = await saveGameToIndexedDB(daily.updatedSave);
    hud.showToast(`🌅 每日首登獎勵 +${daily.grantedBe} BE`);
  }

  for (let i = 0; i < 2; i += 1) {
    const b = trySpawnBubble(save, activeBubbles, Date.now(), getPostcardBonusBePerMin(save));
    if (b) activeBubbles.push(b);
  }

  refreshAll();

  const pendingOffline = previewOfflineReward(save, Date.now(), getPostcardBonusBePerMin(save));
  if (pendingOffline.rewardBe > 0) {
    hud.showOfflineModal(pendingOffline);
  }

  let tickCounter = 0;
  window.setInterval(async () => {
    const now = Date.now();
    const modifiers = aggregateCardAndAlbumModifiers(save.cards);
    const envStats = calculateEnvironmentStats(save.tiles, modifiers);
    const postcardBonus = getPostcardBonusBePerMin(save);
    const bePerMinute = calculateBePerMinute(save.tiles, envStats, modifiers, postcardBonus);

    passiveBeAccumulator += bePerMinute / 60;
    if (passiveBeAccumulator >= 1) {
      const wholeBe = Math.floor(passiveBeAccumulator);
      passiveBeAccumulator -= wholeBe;
      save = {
        ...save,
        lastActiveAt: now,
        resources: {
          ...save.resources,
          bioEssence: save.resources.bioEssence + wholeBe
        }
      };
    }

    const beforeLen = activeBubbles.length;
    activeBubbles = activeBubbles.filter((b) => b.expiresAt > now);

    tickCounter += 1;
    if (tickCounter % 10 === 0) {
      const spawned = trySpawnBubble(save, activeBubbles, now, postcardBonus);
      if (spawned) activeBubbles.push(spawned);
    }

    if (activeBubbles.length !== beforeLen || tickCounter % 10 === 0) {
      grid.setBubbles(activeBubbles);
    }

    hud.render({
      save,
      envStats,
      bePerMinute,
      selectedBuildFacility,
      canUndo: undoStack.length > 0
    });

    if (tickCounter % 30 === 0) {
      save = await saveGameToIndexedDB({ ...save, lastActiveAt: now });
    }
  }, 1000);

  window.addEventListener('resize', () => {
    grid.centerBoard();
  });

  document.addEventListener('visibilitychange', async () => {
    const hidden = document.visibilityState === 'hidden';
    sound.setPageHidden(hidden);
    if (hidden) {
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
