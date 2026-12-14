export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type SpeedPreset = 'relaxed' | 'classic' | 'turbo';

export type WallMode = 'solid' | 'wrap';

export interface Point {
  x: number;
  y: number;
}

export interface BonusFruit {
  pos: Point;
  expiresAt: number;
  durationMs: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  life: number;
  maxLife: number;
  color: string;
}

export interface RunRecord {
  id: string;
  score: number;
  length: number;
  speed: SpeedPreset;
  wallMode: WallMode;
  playedAt: string;
}

export const GRID_SIZE = 20;

export const SPEED_CONFIG: Record<
  SpeedPreset,
  { label: string; baseMs: number; minMs: number; stepMs: number; multiplierText: string }
> = {
  relaxed: {
    label: 'Relaxed',
    baseMs: 155,
    minMs: 92,
    stepMs: 1.5,
    multiplierText: '0.8×',
  },
  classic: {
    label: 'Classic',
    baseMs: 118,
    minMs: 65,
    stepMs: 1.8,
    multiplierText: '1.0×',
  },
  turbo: {
    label: 'Turbo',
    baseMs: 84,
    minMs: 48,
    stepMs: 1.4,
    multiplierText: '1.4×',
  },
};

export const OPPOSITE_DIRECTION: Record<Direction, Direction> = {
  UP: 'DOWN',
  DOWN: 'UP',
  LEFT: 'RIGHT',
  RIGHT: 'LEFT',
};

export const DIRECTION_VECTOR: Record<Direction, Point> = {
  UP: { x: 0, y: -1 },
  DOWN: { x: 0, y: 1 },
  LEFT: { x: -1, y: 0 },
  RIGHT: { x: 1, y: 0 },
};

export const INITIAL_SNAKE: Point[] = [
  { x: 10, y: 10 },
  { x: 9, y: 10 },
  { x: 8, y: 10 },
  { x: 7, y: 10 },
];
