import {
  ARENA_HALF_SIZE,
  ArenaPickupKind,
  BOT_COUNT,
  BOT_NAMES,
  FoodKind,
  FoodOrb,
  INITIAL_WORM_MASS,
  LOOT_COLORS,
  MIN_BOOST_MASS,
  POWERUP_DURATIONS,
  PotionOrb,
  PowerUpType,
  REGULAR_FOOD_KINDS,
  TARGET_COIN_COUNT,
  TARGET_FOOD_COUNT,
  TREASURE_FOOD_KINDS,
  TreasureChest,
  Vec2,
  WORM_SKINS,
  WormEntity,
  WormLeaderboardEntry,
  WormParticle,
  WormsMode,
  WormSkin,
} from './wormsTypes';

let nextOrbId = 1;
let nextPotionId = 1;
let nextTreasureId = 1;

export function normalizeAngle(angle: number): number {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function getWormRadius(mass: number): number {
  return Math.min(34, 12 + Math.sqrt(Math.max(10, mass)) * 0.6);
}

export function getWormSegmentCount(mass: number): number {
  return Math.min(320, Math.max(12, Math.floor(mass * 0.48)));
}

export function sampleWormSegments(worm: WormEntity): Vec2[] {
  const count = getWormSegmentCount(worm.mass);
  const radius = getWormRadius(worm.mass);
  const spacing = radius * 0.64;
  const segments: Vec2[] = [{ x: worm.head.x, y: worm.head.y }];

  if (worm.trail.length < 2) {
    for (let i = 1; i < count; i++) {
      segments.push({
        x: worm.head.x - Math.cos(worm.angle) * spacing * i,
        y: worm.head.y - Math.sin(worm.angle) * spacing * i,
      });
    }
    return segments;
  }

  let trailIdx = 0;
  let prevPt = worm.head;
  let accumDist = 0;
  let targetDist = spacing;

  while (segments.length < count && trailIdx < worm.trail.length) {
    const nextPt = worm.trail[trailIdx];
    const dx = nextPt.x - prevPt.x;
    const dy = nextPt.y - prevPt.y;
    const segLen = Math.hypot(dx, dy);

    if (segLen < 0.001) {
      trailIdx++;
      continue;
    }

    if (accumDist + segLen >= targetDist) {
      const remain = targetDist - accumDist;
      const t = remain / segLen;
      const sx = prevPt.x + dx * t;
      const sy = prevPt.y + dy * t;
      segments.push({ x: sx, y: sy });
      prevPt = { x: sx, y: sy };
      accumDist = 0;
      targetDist = spacing;
    } else {
      accumDist += segLen;
      prevPt = nextPt;
      trailIdx++;
    }
  }

  while (segments.length < count) {
    const last = segments[segments.length - 1];
    segments.push({
      x: last.x - Math.cos(worm.angle) * spacing,
      y: last.y - Math.sin(worm.angle) * spacing,
    });
  }

  return segments;
}

function randomPointInSquareArena(margin = 140): Vec2 {
  const bound = ARENA_HALF_SIZE - margin;
  return {
    x: (Math.random() * 2 - 1) * bound,
    y: (Math.random() * 2 - 1) * bound,
  };
}

export function createFoodOrb(
  pos?: Vec2,
  forcedKind?: FoodKind,
  color?: string,
  isDroppedLoot = false,
  mode: WormsMode = 'infinity'
): FoodOrb {
  const p = pos ?? randomPointInSquareArena(90);
  const pool = mode === 'treasure' ? TREASURE_FOOD_KINDS : REGULAR_FOOD_KINDS;
  const kind = forcedKind ?? pool[Math.floor(Math.random() * pool.length)];

  const isCoin = kind === 'coin';
  const isMushroom = kind.startsWith('mushroom_');

  return {
    id: nextOrbId++,
    x: p.x,
    y: p.y,
    value: isCoin ? 5 : isDroppedLoot ? 3.8 : 1.8,
    radius: isCoin ? 14 : isMushroom ? 17.5 : isDroppedLoot ? 16.5 : 15,
    color: color ?? LOOT_COLORS[Math.floor(Math.random() * LOOT_COLORS.length)],
    kind,
    isDroppedLoot,
    pulseOffset: Math.random() * Math.PI * 2,
    rotation: (Math.random() - 0.5) * 0.35,
  };
}

export function createPotionOrb(now: number, kind?: ArenaPickupKind): PotionOrb {
  const p = randomPointInSquareArena(200);
  const kinds: ArenaPickupKind[] = ['magnet', 'speed', 'zoom', 'shield'];
  const chosen =
    kind ??
    (Math.random() < 0.38
      ? 'magnet'
      : kinds[Math.floor(Math.random() * kinds.length)]);
  return {
    id: nextPotionId++,
    x: p.x,
    y: p.y,
    kind: chosen,
    expiresAt: now + 28000,
  };
}

export function createTreasureChest(now: number): TreasureChest {
  const p = randomPointInSquareArena(240);
  return {
    id: nextTreasureId++,
    x: p.x,
    y: p.y,
    expiresAt: now + 45000,
  };
}

function seedInitialEatenFoods(mass: number, mode: WormsMode = 'infinity'): FoodKind[] {
  const count = Math.min(70, Math.max(4, Math.floor(mass / 5)));
  const pool = mode === 'treasure' ? TREASURE_FOOD_KINDS : REGULAR_FOOD_KINDS;
  const list: FoodKind[] = [];
  for (let i = 0; i < count; i++) {
    list.push(pool[Math.floor(Math.random() * pool.length)]);
  }
  return list;
}

export function createWorm(
  id: string,
  name: string,
  skin: WormSkin,
  isPlayer: boolean,
  startMass = INITIAL_WORM_MASS,
  startPos?: Vec2,
  now = performance.now(),
  mode: WormsMode = 'infinity',
  initialCoins = 0
): WormEntity {
  const head = startPos ?? (isPlayer ? { x: 0, y: 0 } : randomPointInSquareArena(260));
  const angle = isPlayer ? -0.35 : Math.random() * Math.PI * 2;
  const radius = getWormRadius(startMass);
  const spacing = radius * 0.64;
  const count = getWormSegmentCount(startMass);
  const trail: Vec2[] = [];

  for (let i = 0; i <= count * 2; i++) {
    trail.push({
      x: head.x - Math.cos(angle) * (spacing * 0.5 * i),
      y: head.y - Math.sin(angle) * (spacing * 0.5 * i),
    });
  }

  return {
    id,
    name,
    isPlayer,
    skin,
    head,
    angle,
    targetAngle: angle,
    trail,
    mass: startMass,
    score: Math.round((startMass - INITIAL_WORM_MASS) * 14),
    coins: initialCoins,
    kills: 0,
    boosting: false,
    alive: true,
    eatenFoods: isPlayer ? [] : seedInitialEatenFoods(startMass, mode),
    aiTurnTimer: 0,
    aiBoostTimer: 0,
    aiWanderAngle: angle,
    magnetUntil: 0,
    speedUntil: 0,
    zoomUntil: 0,
    shieldUntil: isPlayer ? now + 5000 : 0,
  };
}

export interface WormsWorld {
  mode: WormsMode;
  worms: WormEntity[];
  foods: FoodOrb[];
  potions: PotionOrb[];
  treasures: TreasureChest[];
  particles: WormParticle[];
  camera: { x: number; y: number; zoom: number };
  lastPotionSpawn: number;
  lastTreasureSpawn: number;
  playerEliminatedBy: string | null;
}

export function createInitialWormsWorld(
  playerSkin: WormSkin,
  now: number,
  playerName?: string,
  mode: WormsMode = 'infinity'
): WormsWorld {
  const cleanName = (playerName ?? '').trim() || 'Player';

  const player = createWorm(
    'player',
    cleanName,
    playerSkin,
    true,
    INITIAL_WORM_MASS,
    { x: 0, y: 0 },
    now,
    mode,
    0
  );

  const bots: WormEntity[] = [];
  const shuffledNames = [...BOT_NAMES].sort(() => Math.random() - 0.5);

  for (let i = 0; i < BOT_COUNT; i++) {
    let pos = randomPointInSquareArena(220);
    if (Math.hypot(pos.x, pos.y) < 380) {
      const ang = (Math.PI * 2 * i) / BOT_COUNT;
      pos = { x: Math.cos(ang) * 560, y: Math.sin(ang) * 560 };
    }
    const botSkin = WORM_SKINS[1 + (i % (WORM_SKINS.length - 1))];
    const startMass =
      i < 2
        ? INITIAL_WORM_MASS + 240 + Math.floor(Math.random() * 120)
        : i < 6
        ? INITIAL_WORM_MASS + 100 + Math.floor(Math.random() * 80)
        : INITIAL_WORM_MASS + Math.floor(Math.random() * 65);
    const botCoins =
      mode === 'treasure'
        ? i < 9
          ? 152 + (9 - i) * 3 + Math.floor(Math.random() * 4)
          : 25 + Math.floor(Math.random() * 110)
        : 0;

    bots.push(
      createWorm(
        `bot-${i}`,
        shuffledNames[i % shuffledNames.length],
        botSkin,
        false,
        startMass,
        pos,
        now,
        mode,
        botCoins
      )
    );
  }

  const foods: FoodOrb[] = [];
  let clusterCenter = randomPointInSquareArena(160);
  for (let i = 0; i < TARGET_FOOD_COUNT; i++) {
    if (i % 5 === 0) {
      clusterCenter = randomPointInSquareArena(150);
    }
    const offsetPos = {
      x: Math.max(
        -ARENA_HALF_SIZE + 80,
        Math.min(ARENA_HALF_SIZE - 80, clusterCenter.x + (Math.random() - 0.5) * 165)
      ),
      y: Math.max(
        -ARENA_HALF_SIZE + 80,
        Math.min(ARENA_HALF_SIZE - 80, clusterCenter.y + (Math.random() - 0.5) * 165)
      ),
    };
    foods.push(createFoodOrb(offsetPos, undefined, undefined, false, mode));
  }

  for (let i = 0; i < TARGET_COIN_COUNT; ) {
    if (i + 2 < TARGET_COIN_COUNT && Math.random() < 0.6) {
      const center = randomPointInSquareArena(220);
      const baseAngle = Math.random() * Math.PI * 2;
      for (let k = 0; k < 3; k++) {
        foods.push(
          createFoodOrb(
            {
              x: center.x + Math.cos(baseAngle) * k * 28,
              y: center.y + Math.sin(baseAngle) * k * 28,
            },
            'coin',
            undefined,
            false,
            mode
          )
        );
      }
      i += 3;
    } else {
      foods.push(createFoodOrb(undefined, 'coin', undefined, false, mode));
      i += 1;
    }
  }

  // Spawn Magnet, Speed, Zoom, and Shield orbs right in the arena
  const potions: PotionOrb[] = [
    createPotionOrb(now, 'magnet'),
    createPotionOrb(now, 'magnet'),
    createPotionOrb(now, 'speed'),
    createPotionOrb(now, 'zoom'),
    createPotionOrb(now, 'shield'),
    createPotionOrb(now, 'magnet'),
    createPotionOrb(now, 'speed'),
  ];

  const treasures: TreasureChest[] = [];
  if (mode === 'treasure') {
    for (let t = 0; t < 6; t++) {
      const chest = createTreasureChest(now);
      treasures.push(chest);
      for (let c = 0; c < 5; c++) {
        const ang = (Math.PI * 2 * c) / 5;
        foods.push(
          createFoodOrb(
            {
              x: chest.x + Math.cos(ang) * 34,
              y: chest.y + Math.sin(ang) * 34,
            },
            'coin'
          )
        );
      }
    }
  }

  return {
    mode,
    worms: [player, ...bots],
    foods,
    potions,
    treasures,
    particles: [],
    camera: { x: 0, y: 0, zoom: 0.96 },
    lastPotionSpawn: now,
    lastTreasureSpawn: now,
    playerEliminatedBy: null,
  };
}

function updateBotAI(
  bot: WormEntity,
  world: WormsWorld,
  allSegments: Map<string, Vec2[]>,
  dt: number,
  now: number
) {
  bot.aiTurnTimer -= dt;
  bot.aiBoostTimer -= dt;

  const edgeMargin = ARENA_HALF_SIZE - 230;
  if (Math.abs(bot.head.x) > edgeMargin || Math.abs(bot.head.y) > edgeMargin) {
    bot.targetAngle = Math.atan2(-bot.head.y, -bot.head.x);
    bot.boosting = false;
    return;
  }

  let nearestThreatDist = Infinity;
  let threatPoint: Vec2 | null = null;
  const lookAhead = 155;
  const probeX = bot.head.x + Math.cos(bot.angle) * 75;
  const probeY = bot.head.y + Math.sin(bot.angle) * 75;

  for (const other of world.worms) {
    if (!other.alive || other.id === bot.id) continue;
    const segs = allSegments.get(other.id);
    if (!segs) continue;

    for (let i = 0; i < segs.length; i += 2) {
      const s = segs[i];
      const d = Math.hypot(s.x - probeX, s.y - probeY);
      if (d < lookAhead && d < nearestThreatDist) {
        nearestThreatDist = d;
        threatPoint = s;
      }
    }
  }

  if (threatPoint) {
    bot.targetAngle = Math.atan2(bot.head.y - threatPoint.y, bot.head.x - threatPoint.x);
    bot.boosting = nearestThreatDist < 75 && bot.mass > MIN_BOOST_MASS + 10;
    return;
  }

  if (bot.aiTurnTimer <= 0) {
    bot.aiTurnTimer = 0.22 + Math.random() * 0.28;

    let bestTarget: Vec2 | null = null;
    let bestScore = -Infinity;

    for (const pot of world.potions) {
      if (pot.expiresAt <= now) continue;
      const d = Math.hypot(pot.x - bot.head.x, pot.y - bot.head.y);
      if (d < 340) {
        const s = 480 - d;
        if (s > bestScore) {
          bestScore = s;
          bestTarget = pot;
        }
      }
    }

    if (!bestTarget) {
      for (let i = 0; i < world.foods.length; i += 2) {
        const f = world.foods[i];
        const d = Math.hypot(f.x - bot.head.x, f.y - bot.head.y);
        if (d < 320) {
          const weight = f.isDroppedLoot ? 4.2 : f.kind === 'coin' ? 3.2 : 1.2;
          const s = weight * 100 - d;
          if (s > bestScore) {
            bestScore = s;
            bestTarget = f;
          }
        }
      }
    }

    if (bestTarget) {
      bot.targetAngle = Math.atan2(bestTarget.y - bot.head.y, bestTarget.x - bot.head.x);
      bot.boosting =
        bestScore > 260 && bot.mass > MIN_BOOST_MASS + 16 && Math.random() < 0.3;
    } else {
      bot.aiWanderAngle += (Math.random() - 0.5) * 1.1;
      bot.targetAngle = bot.aiWanderAngle;
      bot.boosting = false;
    }
  }
}

export interface StepResult {
  ateFood: boolean;
  ateCoin: boolean;
  ateCoinCount: number;
  ateLoot: boolean;
  pickedPickup: ArenaPickupKind | null;
  pickedTreasure: boolean;
  playerKilledBot: boolean;
  playerDied: boolean;
}

export function stepWormsWorld(
  world: WormsWorld,
  playerTargetAngle: number | null,
  playerBoosting: boolean,
  dt: number,
  now: number,
  reducedMotion: boolean
): StepResult {
  const result: StepResult = {
    ateFood: false,
    ateCoin: false,
    ateCoinCount: 0,
    ateLoot: false,
    pickedPickup: null,
    pickedTreasure: false,
    playerKilledBot: false,
    playerDied: false,
  };
  const scoreMultiplier = world.mode === 'time' ? 2 : 1;

  const segmentsMap = new Map<string, Vec2[]>();
  for (const w of world.worms) {
    if (w.alive) {
      segmentsMap.set(w.id, sampleWormSegments(w));
    }
  }

  for (const w of world.worms) {
    if (!w.alive) continue;
    if (w.isPlayer) {
      if (playerTargetAngle !== null) {
        w.targetAngle = playerTargetAngle;
      }
      const speedActive = w.speedUntil > now;
      w.boosting = speedActive || (playerBoosting && w.mass > MIN_BOOST_MASS);
    } else {
      updateBotAI(w, world, segmentsMap, dt, now);
    }
  }

  for (const w of world.worms) {
    if (!w.alive) continue;

    const diff = normalizeAngle(w.targetAngle - w.angle);
    const turnRate = w.boosting ? 4.8 : 5.6;
    const maxTurn = turnRate * dt;
    if (Math.abs(diff) <= maxTurn) {
      w.angle = w.targetAngle;
    } else {
      w.angle = normalizeAngle(w.angle + Math.sign(diff) * maxTurn);
    }

    const speedActive = w.speedUntil > now;
    const speed = w.boosting ? (speedActive ? 375 : 330) : 200;

    w.head = {
      x: w.head.x + Math.cos(w.angle) * speed * dt,
      y: w.head.y + Math.sin(w.angle) * speed * dt,
    };

    const lastTrail = w.trail[0];
    if (!lastTrail || Math.hypot(w.head.x - lastTrail.x, w.head.y - lastTrail.y) >= 4) {
      w.trail.unshift({ x: w.head.x, y: w.head.y });
    }

    const maxTrailPoints = Math.max(40, getWormSegmentCount(w.mass) * 4);
    if (w.trail.length > maxTrailPoints) {
      w.trail.length = maxTrailPoints;
    }

    if (w.boosting && !speedActive && w.mass > MIN_BOOST_MASS) {
      const prevFloor = Math.floor(w.mass);
      w.mass = Math.max(MIN_BOOST_MASS, w.mass - dt * 4.2);
      if (Math.floor(w.mass) < prevFloor && Math.random() < 0.4) {
        const segs = segmentsMap.get(w.id);
        const tail = segs && segs.length > 0 ? segs[segs.length - 1] : w.head;
        const shedKind =
          w.eatenFoods.length > 0
            ? w.eatenFoods[w.eatenFoods.length - 1]
            : REGULAR_FOOD_KINDS[Math.floor(Math.random() * REGULAR_FOOD_KINDS.length)];
        world.foods.push(
          createFoodOrb(
            {
              x: tail.x + (Math.random() - 0.5) * 10,
              y: tail.y + (Math.random() - 0.5) * 10,
            },
            shedKind,
            w.skin.colors[0],
            true
          )
        );
      }
    }
  }

  for (const w of world.worms) {
    if (w.alive) {
      segmentsMap.set(w.id, sampleWormSegments(w));
    }
  }

  for (const w of world.worms) {
    if (!w.alive) continue;
    const headRadius = getWormRadius(w.mass);
    const magnetActive = w.magnetUntil > now;
    const eatRange = headRadius + 15;
    const magnetRange = magnetActive ? 260 : 0;

    for (let i = world.foods.length - 1; i >= 0; i--) {
      const f = world.foods[i];
      const dx = w.head.x - f.x;
      const dy = w.head.y - f.y;
      const d = Math.hypot(dx, dy);

      if (magnetRange > 0 && d < magnetRange && d > eatRange) {
        const pull = 440 * dt;
        f.x += (dx / d) * pull;
        f.y += (dy / d) * pull;
      }

      if (d <= eatRange + f.radius) {
        w.mass += f.value * (world.mode === 'time' ? 0.65 : 0.48);
        w.score += Math.round(f.value * 16 * scoreMultiplier);
        if (f.kind === 'coin') {
          w.coins += 5;
        }

        // Remember exact food/coin eaten so it drops when this worm is eliminated
        w.eatenFoods.push(f.kind);
        if (w.eatenFoods.length > 120) {
          w.eatenFoods.shift();
        }

        if (w.isPlayer) {
          if (f.kind === 'coin') {
            result.ateCoin = true;
            result.ateCoinCount += 1;
          } else if (f.isDroppedLoot) result.ateLoot = true;
          else result.ateFood = true;
        }

        if (!reducedMotion && w.isPlayer && world.particles.length < 120) {
          world.particles.push({
            x: f.x,
            y: f.y,
            vx: (Math.random() - 0.5) * 90,
            vy: (Math.random() - 0.5) * 90,
            life: 0.34,
            maxLife: 0.34,
            color: f.kind === 'coin' ? '#FBBF24' : f.color,
            size: 4.5,
          });
        }

        world.foods.splice(i, 1);
      }
    }

    for (let i = world.potions.length - 1; i >= 0; i--) {
      const pot = world.potions[i];
      if (pot.expiresAt <= now) {
        world.potions.splice(i, 1);
        continue;
      }
      const d = Math.hypot(w.head.x - pot.x, w.head.y - pot.y);
      if (d <= headRadius + 22) {
        if (pot.kind === 'shield') {
          w.shieldUntil = Math.max(w.shieldUntil, now) + 8000;
        } else if (pot.kind === 'magnet') {
          w.magnetUntil = Math.max(w.magnetUntil, now) + POWERUP_DURATIONS.magnet;
        } else if (pot.kind === 'speed') {
          w.speedUntil = Math.max(w.speedUntil, now) + POWERUP_DURATIONS.speed;
        } else if (pot.kind === 'zoom') {
          w.zoomUntil = Math.max(w.zoomUntil, now) + POWERUP_DURATIONS.zoom;
        }
        w.score += 100 * scoreMultiplier;
        if (w.isPlayer) {
          result.pickedPickup = pot.kind as PowerUpType | 'shield';
        }
        world.potions.splice(i, 1);
      }
    }

    if (world.mode === 'treasure') {
      for (let i = world.treasures.length - 1; i >= 0; i--) {
        const chest = world.treasures[i];
        if (chest.expiresAt <= now) {
          world.treasures.splice(i, 1);
          continue;
        }
        const d = Math.hypot(w.head.x - chest.x, w.head.y - chest.y);
        if (d <= headRadius + 24) {
          w.score += 450;
          w.coins += 25;
          w.mass += 18;
          if (w.isPlayer) {
            result.pickedTreasure = true;
          }
          for (let c = 0; c < 6; c++) {
            const ang = (Math.PI * 2 * c) / 6;
            world.foods.push(
              createFoodOrb(
                {
                  x: chest.x + Math.cos(ang) * 28,
                  y: chest.y + Math.sin(ang) * 28,
                },
                'coin',
                '#FBBF24',
                true
              )
            );
          }
          if (!reducedMotion && world.particles.length < 130) {
            for (let p = 0; p < 12; p++) {
              const ang = (Math.PI * 2 * p) / 12;
              world.particles.push({
                x: chest.x,
                y: chest.y,
                vx: Math.cos(ang) * 110,
                vy: Math.sin(ang) * 110,
                life: 0.5,
                maxLife: 0.5,
                color: '#FDE047',
                size: 5,
              });
            }
          }
          world.treasures.splice(i, 1);
        }
      }
    }
  }

  const deadWorms: { worm: WormEntity; killer: WormEntity | null; reason: string }[] = [];

  for (const w of world.worms) {
    if (!w.alive) continue;
    const headRadius = getWormRadius(w.mass);

    if (
      Math.abs(w.head.x) + headRadius * 0.72 >= ARENA_HALF_SIZE ||
      Math.abs(w.head.y) + headRadius * 0.72 >= ARENA_HALF_SIZE
    ) {
      deadWorms.push({ worm: w, killer: null, reason: 'Arena Boundary' });
      continue;
    }

    if (w.shieldUntil > now) continue;

    let crashed = false;
    for (const other of world.worms) {
      if (!other.alive || other.id === w.id) continue;
      const otherRadius = getWormRadius(other.mass);
      const otherSegs = segmentsMap.get(other.id);
      if (!otherSegs) continue;

      const hitThreshold = headRadius * 0.74 + otherRadius * 0.82;
      for (let i = 0; i < otherSegs.length; i++) {
        const seg = otherSegs[i];
        if (Math.hypot(w.head.x - seg.x, w.head.y - seg.y) < hitThreshold) {
          deadWorms.push({ worm: w, killer: other, reason: other.name });
          crashed = true;
          break;
        }
      }
      if (crashed) break;
    }
  }

  for (const { worm, killer, reason } of deadWorms) {
    if (!worm.alive) continue;
    worm.alive = false;

    if (killer && killer.alive) {
      killer.kills += 1;
      killer.score += 150 * scoreMultiplier;
      killer.coins += 15;
      if (killer.isPlayer) {
        result.playerKilledBot = true;
      }
    }

    if (worm.isPlayer) {
      result.playerDied = true;
      world.playerEliminatedBy = reason;
    }

    // Burst eliminated worm into a dense, glowing trail of golden coins & eaten fruits (just like Worms Zone)
    const segs = segmentsMap.get(worm.id) ?? [worm.head];
    const eaten = worm.eatenFoods;
    const dropStep = segs.length > 90 ? 2 : 1;

    for (let idx = 0; idx < segs.length; idx += dropStep) {
      const seg = segs[idx];
      const jitterX = (Math.random() - 0.5) * 14;
      const jitterY = (Math.random() - 0.5) * 14;

      // Interleave gleaming gold coins with the exact fruits this worm ate
      const isCoinSlot = idx % 3 === 0;
      const defaultDropPool =
        world.mode === 'treasure' ? TREASURE_FOOD_KINDS : REGULAR_FOOD_KINDS;
      const eatenKind: FoodKind = isCoinSlot
        ? 'coin'
        : eaten.length > 0
        ? eaten[eaten.length - 1 - (idx % eaten.length)]
        : defaultDropPool[idx % defaultDropPool.length];

      world.foods.push(
        createFoodOrb(
          {
            x: seg.x + jitterX,
            y: seg.y + jitterY,
          },
          eatenKind,
          worm.skin.colors[idx % worm.skin.colors.length],
          true,
          world.mode
        )
      );
    }

    if (!reducedMotion) {
      for (let i = 0; i < 16; i++) {
        const ang = (Math.PI * 2 * i) / 16;
        world.particles.push({
          x: worm.head.x,
          y: worm.head.y,
          vx: Math.cos(ang) * (75 + Math.random() * 85),
          vy: Math.sin(ang) * (75 + Math.random() * 85),
          life: 0.55,
          maxLife: 0.55,
          color: worm.skin.colors[0],
          size: 4.5,
        });
      }
    }
  }

  const player = world.worms.find((w) => w.isPlayer);
  for (let i = 0; i < world.worms.length; i++) {
    const w = world.worms[i];
    if (!w.isPlayer && !w.alive) {
      let spawnPos = randomPointInSquareArena(260);
      if (player && Math.hypot(spawnPos.x - player.head.x, spawnPos.y - player.head.y) < 420) {
        spawnPos = {
          x: -Math.sign(player.head.x || 1) * (500 + Math.random() * 500),
          y: -Math.sign(player.head.y || 1) * (500 + Math.random() * 500),
        };
      }
      const botName = BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)];
      const botSkin = WORM_SKINS[1 + Math.floor(Math.random() * (WORM_SKINS.length - 1))];
      world.worms[i] = createWorm(
        w.id,
        botName,
        botSkin,
        false,
        INITIAL_WORM_MASS + Math.floor(Math.random() * 60),
        spawnPos,
        now,
        world.mode,
        world.mode === 'treasure' ? Math.floor(Math.random() * 35) : 0
      );
    }
  }

  let coinCount = 0;
  let regularCount = 0;
  for (const f of world.foods) {
    if (f.kind === 'coin') coinCount++;
    else if (!f.isDroppedLoot) regularCount++;
  }
  while (regularCount < TARGET_FOOD_COUNT) {
    world.foods.push(createFoodOrb(undefined, undefined, undefined, false, world.mode));
    regularCount++;
  }
  while (coinCount < TARGET_COIN_COUNT) {
    world.foods.push(createFoodOrb(undefined, 'coin', undefined, false, world.mode));
    coinCount++;
  }
  if (now - world.lastPotionSpawn > 6500 && world.potions.length < 9) {
    world.potions.push(createPotionOrb(now));
    world.lastPotionSpawn = now;
  }
  if (
    world.mode === 'treasure' &&
    now - world.lastTreasureSpawn > 7500 &&
    world.treasures.length < 6
  ) {
    const chest = createTreasureChest(now);
    world.treasures.push(chest);
    for (let c = 0; c < 4; c++) {
      const ang = (Math.PI * 2 * c) / 4;
      world.foods.push(
        createFoodOrb(
          {
            x: chest.x + Math.cos(ang) * 30,
            y: chest.y + Math.sin(ang) * 30,
          },
          'coin'
        )
      );
    }
    world.lastTreasureSpawn = now;
  }

  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) {
      world.particles.splice(i, 1);
    }
  }

  if (player && player.alive) {
    const zoomBonus = player.zoomUntil > now ? 0.74 : 1.0;
    const baseZoom = Math.max(0.56, Math.min(0.98, 1.05 - Math.sqrt(player.mass) * 0.014));
    const targetZoom = baseZoom * zoomBonus;
    world.camera.x += (player.head.x - world.camera.x) * Math.min(1, dt * 10);
    world.camera.y += (player.head.y - world.camera.y) * Math.min(1, dt * 10);
    world.camera.zoom += (targetZoom - world.camera.zoom) * Math.min(1, dt * 3.5);
  }

  return result;
}

export function getBiggestWormId(world: WormsWorld): string | null {
  let bestId: string | null = null;
  let bestMetric = -1;
  let bestMass = -1;
  for (const w of world.worms) {
    if (!w.alive) continue;
    const metric = world.mode === 'treasure' ? w.coins : w.score;
    if (metric > bestMetric || (metric === bestMetric && w.mass > bestMass)) {
      bestMetric = metric;
      bestMass = w.mass;
      bestId = w.id;
    }
  }
  return bestId;
}

export function getWormsLeaderboard(world: WormsWorld): {
  topEntries: WormLeaderboardEntry[];
  playerRank: number;
  leaderId: string | null;
} {
  const sorted = world.worms
    .filter((w) => w.alive)
    .sort((a, b) =>
      world.mode === 'treasure'
        ? b.coins - a.coins || b.score - a.score || b.mass - a.mass
        : b.score - a.score || b.mass - a.mass
    );

  const playerIdx = sorted.findIndex((w) => w.isPlayer);
  const playerRank = playerIdx >= 0 ? playerIdx + 1 : sorted.length + 1;
  const leaderId = sorted.length > 0 ? sorted[0].id : null;

  const topEntries: WormLeaderboardEntry[] = sorted.slice(0, 10).map((w) => ({
    id: w.id,
    name: w.name,
    score: w.score,
    coins: w.coins,
    mass: Math.round(w.mass),
    isPlayer: w.isPlayer,
    color: w.skin.colors[0],
  }));

  return { topEntries, playerRank, leaderId };
}

function drawWorldSpeckles(
  ctx: CanvasRenderingContext2D,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  mode: WormsMode
) {
  const tile = mode === 'treasure' ? 220 : 160;
  const tx0 = Math.floor(Math.max(-ARENA_HALF_SIZE, minX) / tile);
  const tx1 = Math.ceil(Math.min(ARENA_HALF_SIZE, maxX) / tile);
  const ty0 = Math.floor(Math.max(-ARENA_HALF_SIZE, minY) / tile);
  const ty1 = Math.ceil(Math.min(ARENA_HALF_SIZE, maxY) / tile);

  if (mode === 'treasure') {
    for (let tx = tx0; tx <= tx1; tx++) {
      for (let ty = ty0; ty <= ty1; ty++) {
        const seedBase = ((tx * 73856093) ^ (ty * 19349663)) >>> 0;
        for (let k = 0; k < 4; k++) {
          const h1 = ((seedBase + k * 2654435761) >>> 0) % tile;
          const h2 = ((seedBase + k * 1597334677 + 97) >>> 0) % tile;
          const px = tx * tile + h1;
          const py = ty * tile + h2;
          if (Math.abs(px) >= ARENA_HALF_SIZE - 40 || Math.abs(py) >= ARENA_HALF_SIZE - 40) continue;

          const size = 18 + (k % 3) * 14;
          const rot = ((seedBase + k * 41) % 314) / 100;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(rot);
          ctx.fillStyle = k % 2 === 0 ? 'rgba(9, 17, 46, 0.42)' : 'rgba(30, 52, 118, 0.25)';
          ctx.beginPath();
          ctx.moveTo(-size * 0.7, -size * 0.45);
          ctx.lineTo(size * 0.35, -size * 0.7);
          ctx.lineTo(size * 0.85, size * 0.15);
          ctx.lineTo(size * 0.1, size * 0.75);
          ctx.lineTo(-size * 0.65, size * 0.4);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
    }
    return;
  }

  ctx.fillStyle = 'rgba(7, 34, 72, 0.34)';
  for (let tx = tx0; tx <= tx1; tx++) {
    for (let ty = ty0; ty <= ty1; ty++) {
      const seedBase = ((tx * 73856093) ^ (ty * 19349663)) >>> 0;
      for (let k = 0; k < 5; k++) {
        const h1 = ((seedBase + k * 2654435761) >>> 0) % tile;
        const h2 = ((seedBase + k * 1597334677 + 97) >>> 0) % tile;
        const rx = 2.5 + (k % 3) * 1.4;
        const ry = 1.8 + ((k + 1) % 2) * 1.4;
        const px = tx * tile + h1;
        const py = ty * tile + h2;
        if (Math.abs(px) < ARENA_HALF_SIZE - 10 && Math.abs(py) < ARENA_HALF_SIZE - 10) {
          ctx.beginPath();
          ctx.ellipse(px, py, rx, ry, (k * 0.8) % Math.PI, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
}

/** Realistic 3D-shaded fruit & treat illustrations */
function drawFoodItem(ctx: CanvasRenderingContext2D, f: FoodOrb, now: number, reducedMotion: boolean) {
  const pulse = reducedMotion ? 1 : 1 + Math.sin(now * 0.0045 + f.pulseOffset) * 0.055;
  const r = f.radius * pulse;

  ctx.save();
  ctx.translate(f.x, f.y);

  // Radiant golden-white loot glow underneath items dropped by an eliminated worm
  if (f.isDroppedLoot) {
    const glowPulse = reducedMotion ? 1 : 1 + Math.sin(now * 0.008 + f.pulseOffset) * 0.12;
    const gradGlow = ctx.createRadialGradient(0, 0, r * 0.25, 0, 0, r * 1.85 * glowPulse);
    gradGlow.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
    gradGlow.addColorStop(0.45, 'rgba(253, 224, 71, 0.45)');
    gradGlow.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = gradGlow;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.85 * glowPulse, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.rotate(f.rotation);

  // Soft cast shadow on cobalt arena floor
  ctx.fillStyle = 'rgba(4, 18, 42, 0.42)';
  ctx.beginPath();
  ctx.ellipse(1, r * 0.84, r * 0.8, r * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();

  switch (f.kind) {
    case 'coin': {
      ctx.fillStyle = 'rgba(251, 191, 36, 0.28)';
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2);
      ctx.fill();

      const coinRim = ctx.createLinearGradient(-r, -r, r, r);
      coinRim.addColorStop(0, '#FDE047');
      coinRim.addColorStop(0.5, '#F59E0B');
      coinRim.addColorStop(1, '#B45309');
      ctx.fillStyle = coinRim;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#92400E';
      ctx.beginPath();
      ctx.arc(-r * 0.26, -r * 0.16, r * 0.11, 0, Math.PI * 2);
      ctx.arc(r * 0.26, -r * 0.16, r * 0.11, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, r * 0.05, r * 0.34, 0.2, Math.PI - 0.2);
      ctx.stroke();
      break;
    }

    case 'apple': {
      const grad = ctx.createRadialGradient(-r * 0.34, -r * 0.3, r * 0.08, 0, r * 0.05, r * 1.15);
      grad.addColorStop(0, '#FECACA');
      grad.addColorStop(0.25, '#EF4444');
      grad.addColorStop(0.75, '#B91C1C');
      grad.addColorStop(1, '#7F1D1D');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.56);
      ctx.bezierCurveTo(r * 0.58, -r * 0.94, r * 1.08, -r * 0.35, r * 0.86, r * 0.36);
      ctx.bezierCurveTo(r * 0.68, r * 0.9, r * 0.2, r * 0.98, 0, r * 0.76);
      ctx.bezierCurveTo(-r * 0.2, r * 0.98, -r * 0.68, r * 0.9, -r * 0.86, r * 0.36);
      ctx.bezierCurveTo(-r * 1.08, -r * 0.35, -r * 0.58, -r * 0.94, 0, -r * 0.56);
      ctx.closePath();
      ctx.fill();

      // Top cleft shadow
      ctx.fillStyle = 'rgba(127, 29, 29, 0.55)';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.52, r * 0.22, r * 0.09, 0, 0, Math.PI * 2);
      ctx.fill();

      // Crisp specular gloss
      ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.4, -r * 0.22, r * 0.15, r * 0.3, 0.32, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.53);
      ctx.quadraticCurveTo(r * 0.08, -r * 0.88, r * 0.24, -r * 1.0);
      ctx.stroke();

      const leafGrad = ctx.createLinearGradient(0, -r * 0.9, r * 0.6, -r * 0.6);
      leafGrad.addColorStop(0, '#4ADE80');
      leafGrad.addColorStop(1, '#15803D');
      ctx.fillStyle = leafGrad;
      ctx.beginPath();
      ctx.ellipse(r * 0.34, -r * 0.76, r * 0.32, r * 0.14, -0.45, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'strawberry': {
      const grad = ctx.createRadialGradient(-r * 0.28, -r * 0.26, r * 0.08, 0, 0, r * 1.05);
      grad.addColorStop(0, '#FDA4AF');
      grad.addColorStop(0.35, '#F43F5E');
      grad.addColorStop(0.8, '#BE123C');
      grad.addColorStop(1, '#881337');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, r * 0.94);
      ctx.bezierCurveTo(r * 0.84, r * 0.38, r * 0.98, -r * 0.44, r * 0.5, -r * 0.62);
      ctx.quadraticCurveTo(0, -r * 0.74, -r * 0.5, -r * 0.62);
      ctx.bezierCurveTo(-r * 0.98, -r * 0.44, -r * 0.84, r * 0.38, 0, r * 0.94);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.36, -r * 0.22, r * 0.13, r * 0.25, 0.35, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FDE047';
      const seeds = [
        [-0.3, -0.25],
        [0.3, -0.25],
        [0, -0.1],
        [-0.36, 0.12],
        [0.36, 0.12],
        [-0.14, 0.35],
        [0.16, 0.35],
        [0, 0.6],
      ];
      for (const [sx, sy] of seeds) {
        ctx.beginPath();
        ctx.ellipse(sx * r, sy * r, 1.2, 1.7, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#16A34A';
      ctx.beginPath();
      ctx.moveTo(-r * 0.58, -r * 0.56);
      ctx.lineTo(-r * 0.2, -r * 0.4);
      ctx.lineTo(0, -r * 0.94);
      ctx.lineTo(r * 0.2, -r * 0.4);
      ctx.lineTo(r * 0.58, -r * 0.56);
      ctx.lineTo(r * 0.18, -r * 0.68);
      ctx.lineTo(-r * 0.18, -r * 0.68);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'banana': {
      const bGrad = ctx.createLinearGradient(-r, -r * 0.4, r, r * 0.8);
      bGrad.addColorStop(0, '#FEF08A');
      bGrad.addColorStop(0.55, '#FACC15');
      bGrad.addColorStop(1, '#CA8A04');
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.moveTo(-r * 0.9, -r * 0.35);
      ctx.quadraticCurveTo(0, r * 1.2, r * 0.94, -r * 0.28);
      ctx.quadraticCurveTo(r * 0.1, r * 0.38, -r * 0.9, -r * 0.35);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-r * 0.68, -r * 0.16);
      ctx.quadraticCurveTo(0, r * 0.64, r * 0.72, -r * 0.12);
      ctx.stroke();

      ctx.fillStyle = '#713F12';
      ctx.beginPath();
      ctx.arc(-r * 0.9, -r * 0.35, r * 0.13, 0, Math.PI * 2);
      ctx.arc(r * 0.94, -r * 0.28, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'watermelon': {
      ctx.fillStyle = '#14532D';
      ctx.beginPath();
      ctx.arc(0, -r * 0.35, r * 1.06, 0.14, Math.PI - 0.14);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#BBF7D0';
      ctx.beginPath();
      ctx.arc(0, -r * 0.35, r * 0.92, 0.15, Math.PI - 0.15);
      ctx.closePath();
      ctx.fill();

      const melonGrad = ctx.createRadialGradient(0, -r * 0.15, r * 0.1, 0, -r * 0.2, r * 0.9);
      melonGrad.addColorStop(0, '#FB7185');
      melonGrad.addColorStop(0.65, '#F43F5E');
      melonGrad.addColorStop(1, '#BE123C');
      ctx.fillStyle = melonGrad;
      ctx.beginPath();
      ctx.arc(0, -r * 0.35, r * 0.82, 0.16, Math.PI - 0.16);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#1C1917';
      const wSeeds = [
        [-0.36, 0.04],
        [0, 0.16],
        [0.36, 0.04],
        [-0.18, -0.05],
        [0.18, -0.05],
      ];
      for (const [sx, sy] of wSeeds) {
        ctx.beginPath();
        ctx.ellipse(sx * r, sy * r, 1.2, 2.1, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'grapes': {
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.45);
      ctx.lineTo(0, -r * 0.95);
      ctx.stroke();

      ctx.fillStyle = '#22C55E';
      ctx.beginPath();
      ctx.ellipse(r * 0.28, -r * 0.78, r * 0.28, r * 0.13, -0.4, 0, Math.PI * 2);
      ctx.fill();

      const berries = [
        [-0.38, -0.35],
        [0, -0.35],
        [0.38, -0.35],
        [-0.22, 0],
        [0.22, 0],
        [0, 0.36],
        [0, 0.68],
      ];
      for (const [bx, by] of berries) {
        const gGrad = ctx.createRadialGradient(
          (bx - 0.08) * r,
          (by - 0.08) * r,
          1,
          bx * r,
          by * r,
          r * 0.28
        );
        gGrad.addColorStop(0, '#E9D5FF');
        gGrad.addColorStop(0.35, '#9333EA');
        gGrad.addColorStop(1, '#581C87');
        ctx.fillStyle = gGrad;
        ctx.beginPath();
        ctx.arc(bx * r, by * r, r * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'cherries': {
      ctx.strokeStyle = '#65A30D';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(-r * 0.4, r * 0.28);
      ctx.quadraticCurveTo(-r * 0.15, -r * 0.45, r * 0.1, -r * 0.85);
      ctx.moveTo(r * 0.44, r * 0.35);
      ctx.quadraticCurveTo(r * 0.32, -r * 0.35, r * 0.1, -r * 0.85);
      ctx.stroke();

      ctx.fillStyle = '#22C55E';
      ctx.beginPath();
      ctx.ellipse(r * 0.36, -r * 0.76, r * 0.3, r * 0.13, -0.3, 0, Math.PI * 2);
      ctx.fill();

      for (const [cx, cy] of [
        [-r * 0.42, r * 0.34],
        [r * 0.42, r * 0.4],
      ]) {
        const g = ctx.createRadialGradient(cx - r * 0.14, cy - r * 0.14, 1, cx, cy, r * 0.42);
        g.addColorStop(0, '#FECDD3');
        g.addColorStop(0.32, '#E11D48');
        g.addColorStop(1, '#7F1D1D');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.41, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'orange': {
      const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r * 0.96);
      grad.addColorStop(0, '#FED7AA');
      grad.addColorStop(0.38, '#FB923C');
      grad.addColorStop(0.8, '#EA580C');
      grad.addColorStop(1, '#9A3412');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, r * 0.06, r * 0.85, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(154, 52, 18, 0.35)';
      ctx.beginPath();
      ctx.arc(r * 0.35, r * 0.25, 1.2, 0, Math.PI * 2);
      ctx.arc(-r * 0.25, r * 0.42, 1.2, 0, Math.PI * 2);
      ctx.arc(r * 0.12, -r * 0.35, 1.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#16A34A';
      ctx.beginPath();
      ctx.ellipse(r * 0.24, -r * 0.78, r * 0.32, r * 0.14, -0.4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'kiwi': {
      ctx.fillStyle = '#78350F';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2);
      ctx.fill();

      const kGrad = ctx.createRadialGradient(0, 0, r * 0.15, 0, 0, r * 0.8);
      kGrad.addColorStop(0, '#BEF264');
      kGrad.addColorStop(1, '#65A30D');
      ctx.fillStyle = kGrad;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ECFCCB';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1C1917';
      for (let k = 0; k < 8; k++) {
        const a = (Math.PI * 2 * k) / 8;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.48, r * 0.075, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'cheese': {
      ctx.fillStyle = '#B45309';
      ctx.beginPath();
      ctx.moveTo(-r * 0.9, r * 0.62);
      ctx.lineTo(r * 0.9, r * 0.62);
      ctx.lineTo(r * 0.9, r * 0.24);
      ctx.lineTo(-r * 0.9, r * 0.24);
      ctx.closePath();
      ctx.fill();

      const cGrad = ctx.createLinearGradient(-r * 0.6, -r * 0.8, r * 0.8, r * 0.4);
      cGrad.addColorStop(0, '#FEF08A');
      cGrad.addColorStop(1, '#EAB308');
      ctx.fillStyle = cGrad;
      ctx.beginPath();
      ctx.moveTo(-r * 0.9, r * 0.32);
      ctx.lineTo(r * 0.9, r * 0.32);
      ctx.lineTo(0.2 * r, -r * 0.8);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#A16207';
      ctx.beginPath();
      ctx.arc(-r * 0.18, 0, r * 0.15, 0, Math.PI * 2);
      ctx.arc(r * 0.3, r * 0.1, r * 0.12, 0, Math.PI * 2);
      ctx.arc(0.08 * r, -r * 0.35, r * 0.1, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'cake': {
      ctx.fillStyle = '#FDE68A';
      ctx.beginPath();
      ctx.moveTo(-r * 0.82, r * 0.58);
      ctx.lineTo(r * 0.82, r * 0.58);
      ctx.lineTo(0, -r * 0.68);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#F472B6';
      ctx.beginPath();
      ctx.moveTo(-r * 0.72, r * 0.16);
      ctx.lineTo(r * 0.72, r * 0.16);
      ctx.lineTo(0, -r * 0.68);
      ctx.closePath();
      ctx.fill();

      const chGrad = ctx.createRadialGradient(-r * 0.06, -r * 0.74, 1, 0, -r * 0.68, r * 0.22);
      chGrad.addColorStop(0, '#FECDD3');
      chGrad.addColorStop(1, '#B91C1C');
      ctx.fillStyle = chGrad;
      ctx.beginPath();
      ctx.arc(0, -r * 0.68, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'mushroom_pink':
    case 'mushroom_orange':
    case 'mushroom_cyan':
    case 'mushroom_violet': {
      const palette =
        f.kind === 'mushroom_pink'
          ? { glow: 'rgba(236, 72, 153, 0.32)', capTop: '#F472B6', capMid: '#DB2777', capDark: '#831843', spot: '#FDE047', stem: '#A3E635', stemDark: '#4D7C0F' }
          : f.kind === 'mushroom_orange'
          ? { glow: 'rgba(249, 115, 22, 0.32)', capTop: '#FDBA74', capMid: '#EA580C', capDark: '#9A3412', spot: '#FEF08A', stem: '#FDE68A', stemDark: '#D97706' }
          : f.kind === 'mushroom_cyan'
          ? { glow: 'rgba(34, 211, 238, 0.32)', capTop: '#67E8F9', capMid: '#0891B2', capDark: '#164E63', spot: '#E0F2FE', stem: '#A5B4FC', stemDark: '#4338CA' }
          : { glow: 'rgba(168, 85, 247, 0.32)', capTop: '#D8B4FE', capMid: '#9333EA', capDark: '#581C87', spot: '#F9A8D4', stem: '#DDD6FE', stemDark: '#6D28D9' };

      // Soft bioluminescent cavern mushroom aura
      const aura = ctx.createRadialGradient(0, -r * 0.1, r * 0.1, 0, -r * 0.1, r * 1.45);
      aura.addColorStop(0, palette.glow);
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -r * 0.1, r * 1.45, 0, Math.PI * 2);
      ctx.fill();

      // Stem
      const stemGrad = ctx.createLinearGradient(-r * 0.25, 0, r * 0.35, r * 0.85);
      stemGrad.addColorStop(0, palette.stem);
      stemGrad.addColorStop(1, palette.stemDark);
      ctx.fillStyle = stemGrad;
      ctx.beginPath();
      ctx.moveTo(-r * 0.24, r * 0.05);
      ctx.quadraticCurveTo(-r * 0.3, r * 0.52, -r * 0.2, r * 0.78);
      ctx.quadraticCurveTo(0, r * 0.9, r * 0.22, r * 0.78);
      ctx.quadraticCurveTo(r * 0.28, r * 0.5, r * 0.22, r * 0.05);
      ctx.closePath();
      ctx.fill();

      // Cap
      const capGrad = ctx.createRadialGradient(-r * 0.28, -r * 0.55, r * 0.08, 0, -r * 0.25, r * 0.95);
      capGrad.addColorStop(0, palette.capTop);
      capGrad.addColorStop(0.55, palette.capMid);
      capGrad.addColorStop(1, palette.capDark);
      ctx.fillStyle = capGrad;
      ctx.beginPath();
      ctx.moveTo(-r * 0.88, r * 0.08);
      ctx.quadraticCurveTo(-r * 0.92, -r * 0.72, 0, -r * 0.9);
      ctx.quadraticCurveTo(r * 0.92, -r * 0.72, r * 0.88, r * 0.08);
      ctx.quadraticCurveTo(0, r * 0.24, -r * 0.88, r * 0.08);
      ctx.closePath();
      ctx.fill();

      // Glowing spots
      ctx.fillStyle = palette.spot;
      ctx.beginPath();
      ctx.ellipse(-r * 0.36, -r * 0.28, r * 0.14, r * 0.11, -0.3, 0, Math.PI * 2);
      ctx.ellipse(r * 0.32, -r * 0.22, r * 0.13, r * 0.1, 0.3, 0, Math.PI * 2);
      ctx.ellipse(0.02 * r, -r * 0.56, r * 0.12, r * 0.09, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}

function drawPotionItem(
  ctx: CanvasRenderingContext2D,
  pot: PotionOrb,
  now: number,
  reducedMotion: boolean
) {
  const bob = reducedMotion ? 0 : Math.sin(now * 0.005 + pot.id) * 4;
  const py = pot.y + bob;

  ctx.save();
  ctx.translate(pot.x, py);

  const glowColor =
    pot.kind === 'magnet'
      ? 'rgba(56, 189, 248, 0.32)'
      : pot.kind === 'speed'
      ? 'rgba(52, 211, 153, 0.32)'
      : pot.kind === 'zoom'
      ? 'rgba(251, 191, 36, 0.32)'
      : 'rgba(139, 92, 246, 0.32)';

  const ringColor =
    pot.kind === 'magnet'
      ? '#38BDF8'
      : pot.kind === 'speed'
      ? '#34D399'
      : pot.kind === 'zoom'
      ? '#FBBF24'
      : '#818CF8';

  ctx.fillStyle = glowColor;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0F172A';
  ctx.strokeStyle = ringColor;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (pot.kind === 'magnet') {
    // Draw U-shaped magnet
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -1, 7.5, 0, Math.PI, false);
    ctx.moveTo(-7.5, -1);
    ctx.lineTo(-7.5, -7);
    ctx.moveTo(7.5, -1);
    ctx.lineTo(7.5, -7);
    ctx.stroke();

    ctx.fillStyle = '#F43F5E';
    ctx.fillRect(-9.5, -9, 4, 4);
    ctx.fillRect(5.5, -9, 4, 4);
  } else if (pot.kind === 'speed') {
    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -2);
    ctx.lineTo(0, -8);
    ctx.lineTo(6, -2);
    ctx.moveTo(-6, 5);
    ctx.lineTo(0, -1);
    ctx.lineTo(6, 5);
    ctx.stroke();
  } else if (pot.kind === 'zoom') {
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(-2, -2, 6.5, 0, Math.PI * 2);
    ctx.moveTo(3, 3);
    ctx.lineTo(8, 8);
    ctx.moveTo(-4.5, -2);
    ctx.lineTo(0.5, -2);
    ctx.moveTo(-2, -4.5);
    ctx.lineTo(-2, 0.5);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#4F46E5';
    ctx.strokeStyle = '#E0E7FF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(8.5, -5);
    ctx.quadraticCurveTo(8.5, 5, 0, 10);
    ctx.quadraticCurveTo(-8.5, 5, -8.5, -5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawTreasureChest(
  ctx: CanvasRenderingContext2D,
  chest: TreasureChest,
  now: number,
  reducedMotion: boolean
) {
  const pulse = reducedMotion ? 1 : 1 + Math.sin(now * 0.004 + chest.id) * 0.08;
  ctx.save();
  ctx.translate(chest.x, chest.y);

  // Golden treasure aura
  const aura = ctx.createRadialGradient(0, 0, 8, 0, 0, 38 * pulse);
  aura.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
  aura.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, 38 * pulse, 0, Math.PI * 2);
  ctx.fill();

  // Ground shadow
  ctx.fillStyle = 'rgba(4, 18, 42, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 15, 22, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wooden chest body
  const wood = ctx.createLinearGradient(-18, -14, 18, 14);
  wood.addColorStop(0, '#D97706');
  wood.addColorStop(0.55, '#B45309');
  wood.addColorStop(1, '#78350F');
  ctx.fillStyle = wood;
  ctx.strokeStyle = '#451A03';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-18, -12, 36, 25, 4);
  ctx.fill();
  ctx.stroke();

  // Chest lid seam & gold straps
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(-13, -12, 4, 25);
  ctx.fillRect(9, -12, 4, 25);
  ctx.fillRect(-18, -3, 36, 3.5);

  // Center gold clasp lock
  ctx.fillStyle = '#FEF08A';
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-4, -5, 8, 9, 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

/** Gleaming King's Crown (Raja ka Mukut) drawn on the #1 biggest worm's head */
function drawKingCrown(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  const w = Math.max(22, radius * 1.35);
  const h = Math.max(15, radius * 0.92);

  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
  ctx.beginPath();
  ctx.arc(0, -h * 0.35, w * 0.72, 0, Math.PI * 2);
  ctx.fill();

  const grad = ctx.createLinearGradient(0, -h, 0, 0);
  grad.addColorStop(0, '#FEF08A');
  grad.addColorStop(0.55, '#FACC15');
  grad.addColorStop(1, '#CA8A04');

  ctx.fillStyle = grad;
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 1.6;
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.moveTo(-w * 0.5, 0);
  ctx.lineTo(-w * 0.56, -h * 0.78);
  ctx.lineTo(-w * 0.24, -h * 0.42);
  ctx.lineTo(0, -h);
  ctx.lineTo(w * 0.24, -h * 0.42);
  ctx.lineTo(w * 0.56, -h * 0.78);
  ctx.lineTo(w * 0.5, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#B45309';
  ctx.fillRect(-w * 0.48, -h * 0.18, w * 0.96, h * 0.18);

  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.arc(0, -h * 0.48, Math.max(2.2, w * 0.085), 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.arc(-w * 0.32, -h * 0.1, Math.max(1.6, w * 0.06), 0, Math.PI * 2);
  ctx.arc(w * 0.32, -h * 0.1, Math.max(1.6, w * 0.06), 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FEF9C3';
  ctx.beginPath();
  ctx.arc(-w * 0.56, -h * 0.8, Math.max(1.8, w * 0.065), 0, Math.PI * 2);
  ctx.arc(0, -h * 1.02, Math.max(2.1, w * 0.08), 0, Math.PI * 2);
  ctx.arc(w * 0.56, -h * 0.8, Math.max(1.8, w * 0.065), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function renderWormsArena(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  world: WormsWorld,
  now: number,
  reducedMotion: boolean
) {
  ctx.save();
  ctx.fillStyle = world.mode === 'treasure' ? '#0B163C' : '#0A2B5C';
  ctx.fillRect(0, 0, width, height);

  const cam = world.camera;
  ctx.translate(width / 2, height / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);

  const halfW = width / (2 * cam.zoom) + 90;
  const halfH = height / (2 * cam.zoom) + 90;
  const viewMinX = cam.x - halfW;
  const viewMaxX = cam.x + halfW;
  const viewMinY = cam.y - halfH;
  const viewMaxY = cam.y + halfH;

  ctx.fillStyle = world.mode === 'treasure' ? '#16275F' : '#1554A4';
  ctx.fillRect(-ARENA_HALF_SIZE, -ARENA_HALF_SIZE, ARENA_HALF_SIZE * 2, ARENA_HALF_SIZE * 2);

  drawWorldSpeckles(ctx, viewMinX, viewMaxX, viewMinY, viewMaxY, world.mode);

  ctx.strokeStyle = '#EF4444';
  ctx.lineWidth = 8;
  ctx.strokeRect(-ARENA_HALF_SIZE, -ARENA_HALF_SIZE, ARENA_HALF_SIZE * 2, ARENA_HALF_SIZE * 2);

  ctx.strokeStyle = 'rgba(239, 68, 68, 0.22)';
  ctx.lineWidth = 22;
  ctx.strokeRect(
    -ARENA_HALF_SIZE + 11,
    -ARENA_HALF_SIZE + 11,
    ARENA_HALF_SIZE * 2 - 22,
    ARENA_HALF_SIZE * 2 - 22
  );

  for (const f of world.foods) {
    if (f.x < viewMinX || f.x > viewMaxX || f.y < viewMinY || f.y > viewMaxY) continue;
    drawFoodItem(ctx, f, now, reducedMotion);
  }

  for (const pot of world.potions) {
    if (pot.x < viewMinX || pot.x > viewMaxX || pot.y < viewMinY || pot.y > viewMaxY) continue;
    drawPotionItem(ctx, pot, now, reducedMotion);
  }

  for (const chest of world.treasures) {
    if (chest.x < viewMinX || chest.x > viewMaxX || chest.y < viewMinY || chest.y > viewMaxY) continue;
    drawTreasureChest(ctx, chest, now, reducedMotion);
  }

  const biggestWormId = getBiggestWormId(world);
  const orderedWorms = [...world.worms].sort((a, b) => Number(a.isPlayer) - Number(b.isPlayer));

  for (const w of orderedWorms) {
    if (!w.alive) continue;
    const segs = sampleWormSegments(w);
    const baseRadius = getWormRadius(w.mass);

    const anyVisible = segs.some(
      (s) => s.x >= viewMinX - 45 && s.x <= viewMaxX + 45 && s.y >= viewMinY - 45 && s.y <= viewMaxY + 45
    );
    if (!anyVisible) continue;

    if (w.isPlayer) {
      const ptrDist = baseRadius * 2.85;
      const px = w.head.x + Math.cos(w.targetAngle) * ptrDist;
      const py = w.head.y + Math.sin(w.targetAngle) * ptrDist;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(w.targetAngle);
      ctx.fillStyle =
        world.mode === 'treasure' ? '#F59E0B' : 'rgba(226, 232, 240, 0.56)';
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(-9, -8);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-9, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    if (w.boosting || w.shieldUntil > now) {
      ctx.strokeStyle =
        w.shieldUntil > now ? 'rgba(129, 140, 248, 0.45)' : w.skin.outlineColor;
      ctx.lineWidth = baseRadius * 2.4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i < segs.length; i += 2) {
        if (i === 0) ctx.moveTo(segs[i].x, segs[i].y);
        else ctx.lineTo(segs[i].x, segs[i].y);
      }
      ctx.stroke();
    }

    // 3D ribbed worm body segments with cast shadow, segment ring contour & top gloss
    for (let i = segs.length - 1; i >= 0; i--) {
      const s = segs[i];
      const progress = segs.length > 1 ? i / (segs.length - 1) : 0;
      const taper = progress > 0.8 ? 1 - ((progress - 0.8) / 0.2) * 0.4 : 1;
      const r = baseRadius * taper;
      const color = w.skin.colors[Math.floor(i / 2) % w.skin.colors.length];

      // Ground drop shadow
      if (i % 2 === 0) {
        ctx.fillStyle = 'rgba(4, 18, 42, 0.25)';
        ctx.beginPath();
        ctx.arc(s.x + 2, s.y + 4, r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
      ctx.fill();

      // Subtle ribbed segment contour ring matching Worms Zone's segmented look
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.18)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Top cylindrical specular sheen
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.beginPath();
      ctx.arc(s.x - r * 0.16, s.y - r * 0.24, r * 0.52, 0, Math.PI * 2);
      ctx.fill();
    }

    const head = segs[0];
    const eyeDist = baseRadius * 0.36;
    const eyeSpread = 0.62;
    const eyeR = Math.max(4.4, baseRadius * 0.35);

    const e1x = head.x + Math.cos(w.angle - eyeSpread) * eyeDist;
    const e1y = head.y + Math.sin(w.angle - eyeSpread) * eyeDist;
    const e2x = head.x + Math.cos(w.angle + eyeSpread) * eyeDist;
    const e2y = head.y + Math.sin(w.angle + eyeSpread) * eyeDist;

    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(e1x, e1y, eyeR + 1.2, 0, Math.PI * 2);
    ctx.arc(e2x, e2y, eyeR + 1.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(e1x, e1y, eyeR, 0, Math.PI * 2);
    ctx.arc(e2x, e2y, eyeR, 0, Math.PI * 2);
    ctx.fill();

    const pupilShift = eyeR * 0.32;
    const px = Math.cos(w.targetAngle) * pupilShift;
    const py = Math.sin(w.targetAngle) * pupilShift;

    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(e1x + px, e1y + py, eyeR * 0.52, 0, Math.PI * 2);
    ctx.arc(e2x + px, e2y + py, eyeR * 0.52, 0, Math.PI * 2);
    ctx.fill();

    const mouthX = head.x + Math.cos(w.angle) * (baseRadius * 0.62);
    const mouthY = head.y + Math.sin(w.angle) * (baseRadius * 0.62);
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.ellipse(
      mouthX,
      mouthY,
      baseRadius * 0.22,
      baseRadius * 0.32,
      w.angle,
      0,
      Math.PI * 2
    );
    ctx.fill();

    const isLeader = w.id === biggestWormId;
    if (isLeader) {
      drawKingCrown(ctx, head.x, head.y - baseRadius * 0.72, baseRadius);
    }

    if (w.shieldUntil > now) {
      const sx = head.x - baseRadius * 1.1;
      const sy = head.y - baseRadius * 0.35;
      ctx.fillStyle = '#4F46E5';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 9);
      ctx.lineTo(sx + 8, sy - 5);
      ctx.quadraticCurveTo(sx + 8, sy + 5, sx, sy + 10);
      ctx.quadraticCurveTo(sx - 8, sy + 5, sx - 8, sy - 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      const ratio = Math.max(0, Math.min(1, (w.shieldUntil - now) / 8000));
      const barY = isLeader ? head.y - baseRadius * 2.1 : head.y - baseRadius - 12;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
      ctx.fillRect(head.x - 14, barY, 28, 5);
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(head.x - 13, barY + 1, 26 * ratio, 3);
    }

    if (isLeader || baseRadius > 18) {
      const sideX = head.x + baseRadius * 0.92;
      const sideY = isLeader ? head.y - baseRadius * 0.55 : head.y - baseRadius * 0.4;
      ctx.font = '600 9.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
      ctx.fillText(w.name, sideX + 1, sideY + 1);
      ctx.fillStyle = isLeader ? '#FDE047' : w.isPlayer ? '#ECFDF5' : '#F8FAFC';
      ctx.fillText(w.name, sideX, sideY);
    } else {
      const labelY = head.y - baseRadius - 7;
      ctx.font = '600 9.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      ctx.fillText(w.name, head.x + 1, labelY + 1);
      ctx.fillStyle = w.isPlayer ? '#ECFDF5' : '#F8FAFC';
      ctx.fillText(w.name, head.x, labelY);
    }
  }

  for (const p of world.particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.restore();
}
