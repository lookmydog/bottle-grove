import type { PlacedTile } from '@/engine/terrariumCalculator';
import type { GameSaveData } from '@/storage/saveStorage';

export type TerrainActionKind = 'build' | 'upgrade' | 'remove' | 'move';

export interface UndoSnapshot {
  id: string;
  kind: TerrainActionKind;
  label: string;
  recordedAt: number;
  walletChange: number;
  tiles: PlacedTile[];
}

const MAX_UNDO_STEPS = 5;

function cloneTiles(tiles: PlacedTile[]): PlacedTile[] {
  return tiles.map((t) => ({ ...t }));
}

export function pushUndoSnapshot(
  stack: UndoSnapshot[],
  prevSave: GameSaveData,
  updatedBalance: number,
  kind: TerrainActionKind,
  label: string,
  now = Date.now()
): UndoSnapshot[] {
  const snap: UndoSnapshot = {
    id: `undo_${now}_${Math.random().toString(36).slice(2, 6)}`,
    kind,
    label,
    recordedAt: now,
    walletChange: updatedBalance - prevSave.resources.bioEssence,
    tiles: cloneTiles(prevSave.tiles)
  };

  return [...stack, snap].slice(-MAX_UNDO_STEPS);
}

export function popUndoSnapshot(
  stack: UndoSnapshot[],
  currentSave: GameSaveData
): {
  undone: boolean;
  label?: string;
  reason?: string;
  nextStack: UndoSnapshot[];
  restoredSave: GameSaveData;
} {
  const last = stack[stack.length - 1];
  if (!last) {
    return { undone: false, nextStack: stack, restoredSave: currentSave };
  }

  // Undo only the terrain action. New earnings and unrelated workshop purchases stay intact.
  const balance = currentSave.resources.bioEssence - last.walletChange;
  if (balance < 0) {
    return { undone: false, reason: 'BE 不足，無法退回拆除時獲得的 BE。', nextStack: stack, restoredSave: currentSave };
  }
  const restoredSave: GameSaveData = {
    ...currentSave,
    resources: {
      ...currentSave.resources,
      bioEssence: balance
    },
    tiles: cloneTiles(last.tiles)
  };

  return {
    undone: true,
    label: last.label,
    nextStack: stack.slice(0, -1),
    restoredSave
  };
}
