import { PlacedTile } from '@/engine/terrariumCalculator';
import { GameSaveData } from '@/storage/saveStorage';

export type TerrainActionKind = 'build' | 'upgrade' | 'remove' | 'move';

export interface UndoSnapshot {
  id: string;
  kind: TerrainActionKind;
  label: string;
  recordedAt: number;
  bioEssence: number;
  tiles: PlacedTile[];
}

const MAX_UNDO_STEPS = 5;

function cloneTiles(tiles: PlacedTile[]): PlacedTile[] {
  return tiles.map((t) => ({ ...t }));
}

export function pushUndoSnapshot(
  stack: UndoSnapshot[],
  prevSave: GameSaveData,
  kind: TerrainActionKind,
  label: string,
  now = Date.now()
): UndoSnapshot[] {
  const snap: UndoSnapshot = {
    id: `undo_${now}_${Math.random().toString(36).slice(2, 6)}`,
    kind,
    label,
    recordedAt: now,
    bioEssence: prevSave.resources.bioEssence,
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
  nextStack: UndoSnapshot[];
  restoredSave: GameSaveData;
} {
  const last = stack[stack.length - 1];
  if (!last) {
    return { undone: false, nextStack: stack, restoredSave: currentSave };
  }

  const restoredSave: GameSaveData = {
    ...currentSave,
    resources: {
      ...currentSave.resources,
      bioEssence: last.bioEssence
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
