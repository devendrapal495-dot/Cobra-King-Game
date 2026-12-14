export type WormSkinId =
  | 'snow'
  | 'emerald'
  | 'coral'
  | 'neon_splash'
  | 'ocean_wave'
  | 'sunset_twist'
  | 'india'
  | 'pakistan'
  | 'china'
  | 'brazil'
  | 'uae'
  | 'japan'
  | 'usa'
  | 'germany'
  | 'amber'
  | 'cobalt'
  | 'plum'
  | 'inferno'
  | 'cyber'
  | 'rainbow'
  | 'mint'
  | 'sunset'
  | 'jade'
  | 'violet'
  | 'royal'
  | 'obsidian'
  | 'monarch';

export type PowerUpType = 'magnet' | 'speed' | 'zoom';

export type WormsMode = 'infinity' | 'time' | 'treasure';

export type ArenaPickupKind = PowerUpType | 'shield';

export type FoodKind =
  | 'apple'
  | 'strawberry'
  | 'banana'
  | 'watermelon'
  | 'grapes'
  | 'cherries'
  | 'orange'
  | 'kiwi'
  | 'cheese'
  | 'cake'
  | 'mushroom_pink'
  | 'mushroom_orange'
  | 'mushroom_cyan'
  | 'mushroom_violet'
  | 'coin';

export interface WormSkin {
  id: WormSkinId;
  name: string;
  colors: string[];
  bellyColor: string;
  outlineColor: string;
  unlockCost: number;
}

export const WORM_SKINS: WormSkin[] = [
  {
    id: 'snow',
    name: 'Classic White',
    colors: ['#FFFFFF', '#EEF2F6', '#FFFFFF'],
    bellyColor: '#E2E8F0',
    outlineColor: 'rgba(255, 255, 255, 0.45)',
    unlockCost: 0,
  },
  {
    id: 'emerald',
    name: 'Emerald',
    colors: ['#34D399', '#10B981', '#059669'],
    bellyColor: '#6EE7B7',
    outlineColor: 'rgba(52, 211, 153, 0.4)',
    unlockCost: 0,
  },
  {
    id: 'coral',
    name: 'Coral',
    colors: ['#FB7185', '#F43F5E', '#E11D48'],
    bellyColor: '#FDA4AF',
    outlineColor: 'rgba(251, 113, 133, 0.4)',
    unlockCost: 0,
  },
  {
    id: 'neon_splash',
    name: 'Neon Splash',
    colors: ['#EC4899', '#FACC15', '#06B6D4'],
    bellyColor: '#FDE047',
    outlineColor: 'rgba(236, 72, 153, 0.45)',
    unlockCost: 0,
  },
  {
    id: 'ocean_wave',
    name: 'Ocean Wave',
    colors: ['#0EA5E9', '#38BDF8', '#E0F2FE'],
    bellyColor: '#BAE6FD',
    outlineColor: 'rgba(56, 189, 248, 0.45)',
    unlockCost: 0,
  },
  {
    id: 'sunset_twist',
    name: 'Sunset Twist',
    colors: ['#F97316', '#FACC15', '#EF4444'],
    bellyColor: '#FDBA74',
    outlineColor: 'rgba(249, 115, 22, 0.45)',
    unlockCost: 0,
  },
  {
    id: 'india',
    name: 'India',
    colors: ['#FF9933', '#FFFFFF', '#138808'],
    bellyColor: '#FDE68A',
    outlineColor: 'rgba(255, 153, 51, 0.5)',
    unlockCost: 10000,
  },
  {
    id: 'pakistan',
    name: 'Pakistan',
    colors: ['#01411C', '#FFFFFF', '#01411C'],
    bellyColor: '#86EFAC',
    outlineColor: 'rgba(22, 163, 74, 0.45)',
    unlockCost: 5000,
  },
  {
    id: 'china',
    name: 'China',
    colors: ['#DE2910', '#FFDE00', '#DE2910'],
    bellyColor: '#FCA5A5',
    outlineColor: 'rgba(222, 41, 16, 0.5)',
    unlockCost: 2500,
  },
  {
    id: 'brazil',
    name: 'Brazil',
    colors: ['#009C3B', '#FFDF00', '#002776'],
    bellyColor: '#FEF08A',
    outlineColor: 'rgba(0, 156, 59, 0.45)',
    unlockCost: 400,
  },
  {
    id: 'uae',
    name: 'UAE',
    colors: ['#EF4444', '#16A34A', '#FFFFFF', '#1E293B'],
    bellyColor: '#E2E8F0',
    outlineColor: 'rgba(239, 68, 68, 0.45)',
    unlockCost: 600,
  },
  {
    id: 'japan',
    name: 'Japan',
    colors: ['#FFFFFF', '#BC002D', '#FFFFFF'],
    bellyColor: '#FECDD3',
    outlineColor: 'rgba(188, 0, 45, 0.45)',
    unlockCost: 800,
  },
  {
    id: 'usa',
    name: 'USA',
    colors: ['#1D4ED8', '#DC2626', '#FFFFFF'],
    bellyColor: '#DBEAFE',
    outlineColor: 'rgba(29, 78, 216, 0.45)',
    unlockCost: 1200,
  },
  {
    id: 'germany',
    name: 'Germany',
    colors: ['#111827', '#DC2626', '#FACC15'],
    bellyColor: '#FDE68A',
    outlineColor: 'rgba(250, 204, 21, 0.45)',
    unlockCost: 1500,
  },
  {
    id: 'amber',
    name: 'Honeycomb',
    colors: ['#FBBF24', '#F59E0B', '#292524'],
    bellyColor: '#FDE68A',
    outlineColor: 'rgba(251, 191, 36, 0.4)',
    unlockCost: 350,
  },
  {
    id: 'cobalt',
    name: 'Tidepool',
    colors: ['#38BDF8', '#0284C7', '#10B981'],
    bellyColor: '#BAE6FD',
    outlineColor: 'rgba(56, 189, 248, 0.4)',
    unlockCost: 500,
  },
  {
    id: 'plum',
    name: 'Orchid',
    colors: ['#C084FC', '#9333EA', '#EC4899'],
    bellyColor: '#E9D5FF',
    outlineColor: 'rgba(192, 132, 252, 0.4)',
    unlockCost: 700,
  },
  {
    id: 'inferno',
    name: 'Crimson Blaze',
    colors: ['#EF4444', '#F97316', '#FACC15'],
    bellyColor: '#FCA5A5',
    outlineColor: 'rgba(239, 68, 68, 0.45)',
    unlockCost: 950,
  },
  {
    id: 'cyber',
    name: 'Neon Cyber',
    colors: ['#06B6D4', '#EC4899', '#3B82F6'],
    bellyColor: '#67E8F9',
    outlineColor: 'rgba(6, 182, 212, 0.45)',
    unlockCost: 1400,
  },
  {
    id: 'rainbow',
    name: 'Rainbow Prism',
    colors: ['#F43F5E', '#FACC15', '#22C55E', '#38BDF8', '#A855F7'],
    bellyColor: '#FEF08A',
    outlineColor: 'rgba(250, 204, 21, 0.45)',
    unlockCost: 2000,
  },
  {
    id: 'mint',
    name: 'Mint Frost',
    colors: ['#A7F3D0', '#38BDF8', '#2DD4BF'],
    bellyColor: '#ECFEFF',
    outlineColor: 'rgba(167, 243, 208, 0.45)',
    unlockCost: 2600,
  },
  {
    id: 'sunset',
    name: 'Sunset Mango',
    colors: ['#FB923C', '#F472B6', '#FACC15'],
    bellyColor: '#FDBA74',
    outlineColor: 'rgba(251, 146, 60, 0.45)',
    unlockCost: 3500,
  },
  {
    id: 'jade',
    name: 'Dragon Jade',
    colors: ['#16A34A', '#84CC16', '#1E293B'],
    bellyColor: '#BEF264',
    outlineColor: 'rgba(132, 204, 22, 0.45)',
    unlockCost: 5000,
  },
  {
    id: 'violet',
    name: 'Electric Violet',
    colors: ['#8B5CF6', '#D946EF', '#38BDF8'],
    bellyColor: '#DDD6FE',
    outlineColor: 'rgba(139, 92, 246, 0.45)',
    unlockCost: 7500,
  },
  {
    id: 'royal',
    name: 'Royal Cobra',
    colors: ['#2563EB', '#FACC15', '#1E3A8A'],
    bellyColor: '#93C5FD',
    outlineColor: 'rgba(250, 204, 21, 0.45)',
    unlockCost: 10000,
  },
  {
    id: 'obsidian',
    name: 'Shadow Viper',
    colors: ['#334155', '#0F172A', '#EF4444'],
    bellyColor: '#94A3B8',
    outlineColor: 'rgba(239, 68, 68, 0.45)',
    unlockCost: 15000,
  },
  {
    id: 'monarch',
    name: 'Gold Monarch',
    colors: ['#FEF08A', '#F59E0B', '#B45309'],
    bellyColor: '#FEF9C3',
    outlineColor: 'rgba(250, 204, 21, 0.5)',
    unlockCost: 25000,
  },
];

export const FREE_SKIN_IDS: WormSkinId[] = WORM_SKINS.filter((s) => s.unlockCost === 0).map(
  (s) => s.id
);

export interface Vec2 {
  x: number;
  y: number;
}

export interface WormEntity {
  id: string;
  name: string;
  isPlayer: boolean;
  skin: WormSkin;
  head: Vec2;
  angle: number;
  targetAngle: number;
  trail: Vec2[];
  mass: number;
  score: number;
  coins: number;
  kills: number;
  boosting: boolean;
  alive: boolean;
  /** Exact fruits/coins eaten by this worm, dropped when eliminated */
  eatenFoods: FoodKind[];
  aiTurnTimer: number;
  aiBoostTimer: number;
  aiWanderAngle: number;
  magnetUntil: number;
  speedUntil: number;
  zoomUntil: number;
  shieldUntil: number;
}

export interface FoodOrb {
  id: number;
  x: number;
  y: number;
  value: number;
  radius: number;
  color: string;
  kind: FoodKind;
  isDroppedLoot?: boolean;
  pulseOffset: number;
  rotation: number;
}

export interface PotionOrb {
  id: number;
  x: number;
  y: number;
  kind: ArenaPickupKind;
  expiresAt: number;
}

export interface TreasureChest {
  id: number;
  x: number;
  y: number;
  expiresAt: number;
}

export interface WormParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface WormLeaderboardEntry {
  id: string;
  name: string;
  score: number;
  coins: number;
  mass: number;
  isPlayer: boolean;
  color: string;
}

export interface ArenaQuest {
  type: 'coins' | 'kills' | 'mass';
  label: string;
  progress: number;
  target: number;
  expiresAt: number;
  durationMs: number;
}

export const ARENA_HALF_SIZE = 2100;
export const BOT_COUNT = 26;
export const TARGET_FOOD_COUNT = 420;
export const TARGET_COIN_COUNT = 75;
export const INITIAL_WORM_MASS = 42;
export const MIN_BOOST_MASS = 28;

export const BOT_NAMES = [
  'FleurAlerte',
  'Thomas Evans',
  'Mochi',
  'Pancake',
  'Aarav',
  'Saffron',
  'Bramble',
  'Juniper',
  'Kestrel',
  'Vesper',
  'Clover',
  'Tango',
  'Cobalt',
  'Nutmeg',
  'Zephyr',
  'Sorrel',
  'Mango',
  'Indigo',
  'Cinnamon',
  'Thistle',
  'Briar',
  'Pistachio',
  'Comet',
  'Basil',
  'Pippin',
  'Pebble',
];

export const LOOT_COLORS = [
  '#FB7185',
  '#FBBF24',
  '#34D399',
  '#38BDF8',
  '#F472B6',
  '#A78BFA',
  '#FB923C',
];

export const REGULAR_FOOD_KINDS: FoodKind[] = [
  'apple',
  'strawberry',
  'banana',
  'watermelon',
  'grapes',
  'cherries',
  'orange',
  'kiwi',
  'cheese',
  'cake',
];

export const TREASURE_FOOD_KINDS: FoodKind[] = [
  'mushroom_pink',
  'mushroom_orange',
  'mushroom_cyan',
  'mushroom_violet',
];

export const POWERUP_DURATIONS: Record<PowerUpType, number> = {
  magnet: 10000,
  speed: 8000,
  zoom: 12000,
};
