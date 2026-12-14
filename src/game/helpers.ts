import { GRID_SIZE, Point, RunRecord, SpeedPreset, WallMode } from './types';

const STORAGE_KEYS = {
  BEST_SCORE: 'serpent_best_score_v1',
  RECENT_RUNS: 'serpent_recent_runs_v1',
  MUTED: 'serpent_muted_v1',
  SPEED: 'serpent_speed_v1',
  WALL_MODE: 'serpent_wall_mode_v1',
};

export function pointsEqual(a: Point, b: Point): boolean {
  return a.x === b.x && a.y === b.y;
}

export function spawnFreeCell(occupied: Point[]): Point {
  const occupiedSet = new Set(occupied.map((p) => `${p.x},${p.y}`));
  const freeCells: Point[] = [];

  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      if (!occupiedSet.has(`${x},${y}`)) {
        freeCells.push({ x, y });
      }
    }
  }

  if (freeCells.length === 0) {
    return { x: 0, y: 0 };
  }

  const index = Math.floor(Math.random() * freeCells.length);
  return freeCells[index];
}

export function loadBestScore(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.BEST_SCORE);
    const parsed = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function saveBestScore(score: number): void {
  try {
    localStorage.setItem(STORAGE_KEYS.BEST_SCORE, String(score));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadRecentRuns(): RunRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.RECENT_RUNS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 5) : [];
  } catch {
    return [];
  }
}

export function saveRecentRun(run: RunRecord): RunRecord[] {
  const existing = loadRecentRuns();
  const updated = [run, ...existing]
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
  try {
    localStorage.setItem(STORAGE_KEYS.RECENT_RUNS, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function clearStoredHistory(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.BEST_SCORE);
    localStorage.removeItem(STORAGE_KEYS.RECENT_RUNS);
  } catch {
    // Ignore
  }
}

export function loadPreferences(): {
  muted: boolean;
  speed: SpeedPreset;
  wallMode: WallMode;
} {
  try {
    const muted = localStorage.getItem(STORAGE_KEYS.MUTED) === 'true';
    const speedRaw = localStorage.getItem(STORAGE_KEYS.SPEED);
    const wallRaw = localStorage.getItem(STORAGE_KEYS.WALL_MODE);
    const speed: SpeedPreset =
      speedRaw === 'relaxed' || speedRaw === 'classic' || speedRaw === 'turbo'
        ? speedRaw
        : 'classic';
    const wallMode: WallMode = wallRaw === 'wrap' || wallRaw === 'solid' ? wallRaw : 'solid';
    return { muted, speed, wallMode };
  } catch {
    return { muted: false, speed: 'classic', wallMode: 'solid' };
  }
}

export function savePreferences(prefs: {
  muted?: boolean;
  speed?: SpeedPreset;
  wallMode?: WallMode;
}): void {
  try {
    if (prefs.muted !== undefined) {
      localStorage.setItem(STORAGE_KEYS.MUTED, String(prefs.muted));
    }
    if (prefs.speed !== undefined) {
      localStorage.setItem(STORAGE_KEYS.SPEED, prefs.speed);
    }
    if (prefs.wallMode !== undefined) {
      localStorage.setItem(STORAGE_KEYS.WALL_MODE, prefs.wallMode);
    }
  } catch {
    // Ignore
  }
}
