import React, { useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronsUp,
  Clock,
  Crown,
  Home,
  Lock,
  Magnet,
  Maximize2,
  Minimize2,
  Palette,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
} from 'lucide-react';
import { GameState } from '../game/types';
import {
  createInitialWormsWorld,
  getWormsLeaderboard,
  normalizeAngle,
  renderWormsArena,
  stepWormsWorld,
  WormsWorld,
} from '../game/wormsEngine';
import {
  ARENA_HALF_SIZE,
  ArenaQuest,
  BOT_COUNT,
  FREE_SKIN_IDS,
  INITIAL_WORM_MASS,
  POWERUP_DURATIONS,
  PowerUpType,
  WORM_SKINS,
  WormLeaderboardEntry,
  WormSkin,
  WormsMode,
  WormSkinId,
} from '../game/wormsTypes';
import { soundEngine } from '../utils/sound';
import wormsLogo from '../assets/images/worms_zone_logo_1797146811367.jpg';
import { PWAInstallButton } from './PWAInstallButton';
import { CoinShopModal } from './CoinShopModal';
import { PlayerProfileStats, ProfileModal } from './ProfileModal';
import {
  enterLandscapeFullscreen,
  isFullscreenActive,
  toggleLandscapeFullscreen,
} from '../utils/fullscreen';
import {
  hideHomeBanner,
  removeHomeBanner,
  showHomeBanner,
  subscribeBannerHeight,
} from '../utils/admob';

const MODE_DURATIONS_MS: Record<Exclude<WormsMode, 'infinity'>, number> = {
  time: 3 * 60 * 1000,
  treasure: 5 * 60 * 1000,
};

const WORMS_BEST_KEY = 'serpent_worms_best_v2';
const WORMS_SKIN_KEY = 'serpent_worms_skin_v2';
const WORMS_NAME_KEY = 'serpent_worms_name_v1';
const WORMS_COINS_KEY = 'cobra_king_coins_v1';
const WORMS_UNLOCKED_KEY = 'cobra_king_unlocked_skins_v1';
const COBRA_GIFT_READY_KEY = 'cobra_king_gift_ready_at_v1';
const COBRA_CHEST_READY_KEY = 'cobra_king_chest_ready_at_v1';
const COBRA_BOOSTERS_KEY = 'cobra_king_boosters_v1';
const COBRA_PROFILE_STATS_KEY = 'cobra_king_profile_stats_v1';
const GIFT_COOLDOWN_MS = 4 * 60 * 60 * 1000;
const CHEST_COOLDOWN_MS = 2 * 60 * 60 * 1000;
const GIFT_REWARD_COINS = 15;
const CHEST_REWARD_COINS = 25;

function loadProfileStats(): PlayerProfileStats {
  try {
    const raw = localStorage.getItem(COBRA_PROFILE_STATS_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      return {
        gamesPlayed: Math.max(0, Number(p?.gamesPlayed) || 0),
        wormsDefeated: Math.max(0, Number(p?.wormsDefeated) || 0),
        bestSurvivalMs: Math.max(0, Number(p?.bestSurvivalMs) || 0),
        totalPlayTimeMs: Math.max(0, Number(p?.totalPlayTimeMs) || 0),
      };
    }
  } catch {
    // Ignore
  }
  return {
    gamesPlayed: 0,
    wormsDefeated: 0,
    bestSurvivalMs: 0,
    totalPlayTimeMs: 0,
  };
}

function saveProfileStats(stats: PlayerProfileStats): void {
  try {
    localStorage.setItem(COBRA_PROFILE_STATS_KEY, JSON.stringify(stats));
  } catch {
    // Ignore
  }
}

function loadBoosterStock(): Record<PowerUpType, number> {
  try {
    const raw = localStorage.getItem(COBRA_BOOSTERS_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      return {
        magnet: Math.max(0, Number(p?.magnet) || 0),
        speed: Math.max(0, Number(p?.speed) || 0),
        zoom: Math.max(0, Number(p?.zoom) || 0),
      };
    }
  } catch {
    // Ignore
  }
  return { magnet: 0, speed: 0, zoom: 0 };
}

function saveBoosterStock(stock: Record<PowerUpType, number>): void {
  try {
    localStorage.setItem(COBRA_BOOSTERS_KEY, JSON.stringify(stock));
  } catch {
    // Ignore
  }
}

function loadReadyTimestamp(key: string): number {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function saveReadyTimestamp(key: string, ts: number): void {
  try {
    localStorage.setItem(key, String(ts));
  } catch {
    // Ignore storage errors
  }
}

function formatCooldownHoursMinutes(remainingMs: number): string {
  const totalMins = Math.max(1, Math.ceil(remainingMs / 60000));
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hrs > 0) {
    return `${hrs}h ${mins}m`;
  }
  const secs = Math.max(1, Math.ceil(remainingMs / 1000));
  if (remainingMs < 60000) {
    return `${secs}s`;
  }
  return `${mins}m`;
}

function loadPlayerName(): string {
  try {
    return localStorage.getItem(WORMS_NAME_KEY) || 'Player';
  } catch {
    return 'Player';
  }
}

function loadWormsBest(): number {
  try {
    const raw = localStorage.getItem(WORMS_BEST_KEY);
    const val = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(val) && val > 0 ? val : 0;
  } catch {
    return 0;
  }
}

function saveWormsBest(score: number): void {
  try {
    localStorage.setItem(WORMS_BEST_KEY, String(score));
  } catch {
    // Ignore storage errors
  }
}

function loadSelectedSkin(unlockedIds: WormSkinId[]): WormSkinId {
  try {
    const raw = localStorage.getItem(WORMS_SKIN_KEY) as WormSkinId | null;
    if (raw && WORM_SKINS.some((s) => s.id === raw) && unlockedIds.includes(raw)) {
      return raw;
    }
  } catch {
    // Ignore
  }
  return 'snow';
}

function loadTotalCoins(): number {
  try {
    const raw = localStorage.getItem(WORMS_COINS_KEY);
    const val = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(val) && val >= 0 ? val : 0;
  } catch {
    return 0;
  }
}

function saveTotalCoins(coins: number): void {
  try {
    localStorage.setItem(WORMS_COINS_KEY, String(Math.max(0, Math.floor(coins))));
  } catch {
    // Ignore
  }
}

function loadUnlockedSkins(): WormSkinId[] {
  const base = new Set<WormSkinId>(FREE_SKIN_IDS);
  try {
    const raw = localStorage.getItem(WORMS_UNLOCKED_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const id of parsed) {
          if (WORM_SKINS.some((s) => s.id === id)) {
            base.add(id as WormSkinId);
          }
        }
      }
    }
    const prevSelected = localStorage.getItem(WORMS_SKIN_KEY) as WormSkinId | null;
    if (prevSelected && WORM_SKINS.some((s) => s.id === prevSelected)) {
      base.add(prevSelected);
    }
  } catch {
    // Ignore
  }
  return Array.from(base);
}

function saveUnlockedSkins(ids: WormSkinId[]): void {
  try {
    localStorage.setItem(WORMS_UNLOCKED_KEY, JSON.stringify(ids));
  } catch {
    // Ignore
  }
}

function createNextQuest(index: number, now: number): ArenaQuest {
  const durationMs = 5 * 60 * 1000;
  const mod = index % 3;
  if (mod === 0) {
    return {
      type: 'coins',
      label: 'Collect 5 coins',
      progress: 0,
      target: 5,
      expiresAt: now + durationMs,
      durationMs,
    };
  }
  if (mod === 1) {
    return {
      type: 'kills',
      label: 'Eliminate 2 worms',
      progress: 0,
      target: 2,
      expiresAt: now + durationMs,
      durationMs,
    };
  }
  return {
    type: 'mass',
    label: 'Grow +150 mass',
    progress: 0,
    target: 150,
    expiresAt: now + durationMs,
    durationMs,
  };
}

function formatTimer(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

function formatMinutesSecondsText(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}m ${sec}s`;
}

export interface WormsArenaHandle {
  start: () => void;
  togglePause: () => void;
}

interface WormsZoneArenaProps {
  muted: boolean;
  onToggleMute: () => void;
  onStateChange: (state: GameState) => void;
}

export const WormsZoneArena = React.forwardRef<WormsArenaHandle, WormsZoneArenaProps>(
  function WormsZoneArena({ muted, onToggleMute, onStateChange }, ref) {
    const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
    const [menuStep, setMenuStep] = useState<'lobby' | 'modes'>('lobby');
    const [wormsMode, setWormsMode] = useState<WormsMode>('infinity');
    const [modeTimeRemainingMs, setModeTimeRemainingMs] = useState<number | null>(null);
    const [treasuresFound, setTreasuresFound] = useState(0);
    const [roundEndedReason, setRoundEndedReason] = useState<'eliminated' | 'time_up'>('eliminated');
    const [unlockedSkinIds, setUnlockedSkinIds] = useState<WormSkinId[]>(() =>
      loadUnlockedSkins()
    );
    const [skinId, setSkinId] = useState<WormSkinId>(() =>
      loadSelectedSkin(loadUnlockedSkins())
    );
    const [totalCoins, setTotalCoins] = useState<number>(() => loadTotalCoins());
    const [giftReadyAt, setGiftReadyAt] = useState<number>(() =>
      loadReadyTimestamp(COBRA_GIFT_READY_KEY)
    );
    const [chestReadyAt, setChestReadyAt] = useState<number>(() =>
      loadReadyTimestamp(COBRA_CHEST_READY_KEY)
    );
    const [rewardNowMs, setRewardNowMs] = useState<number>(() => Date.now());
    const [claimedToast, setClaimedToast] = useState<string | null>(null);
    const [showSkinsShop, setShowSkinsShop] = useState(false);
    const [showCoinShop, setShowCoinShop] = useState(false);
    const [showProfileModal, setShowProfileModal] = useState(false);
    const [isFullscreen, setIsFullscreen] = useState<boolean>(() => isFullscreenActive());
    const [nativeBannerHeight, setNativeBannerHeight] = useState<number>(0);
    const [profileStats, setProfileStats] = useState<PlayerProfileStats>(() =>
      loadProfileStats()
    );
    const [boosterStock, setBoosterStock] = useState<Record<PowerUpType, number>>(() =>
      loadBoosterStock()
    );
    const [playerName, setPlayerName] = useState<string>(() => loadPlayerName());
    const [score, setScore] = useState(0);
    const [coinsCollected, setCoinsCollected] = useState(0);
    const [bestScore, setBestScore] = useState<number>(() => loadWormsBest());
    const [kills, setKills] = useState(0);
    const [rank, setRank] = useState(BOT_COUNT + 1);
    const [leaderboard, setLeaderboard] = useState<WormLeaderboardEntry[]>([]);
    const [eliminatedBy, setEliminatedBy] = useState<string | null>(null);
    const [isNewRecord, setIsNewRecord] = useState(false);

    const [readyAbilities, setReadyAbilities] = useState<Record<PowerUpType, boolean>>({
      magnet: true,
      speed: true,
      zoom: true,
    });
    const [activeRatios, setActiveRatios] = useState<Record<PowerUpType, number>>({
      magnet: 0,
      speed: 0,
      zoom: 0,
    });
    const [quest, setQuest] = useState<ArenaQuest>(() =>
      createNextQuest(0, performance.now())
    );
    const [questTimeRemainingMs, setQuestTimeRemainingMs] = useState(5 * 60 * 1000);
    const [touchBoost, setTouchBoost] = useState(false);

    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const minimapRef = useRef<HTMLCanvasElement | null>(null);
    const wrapRef = useRef<HTMLDivElement | null>(null);
    const sizeRef = useRef<{ width: number; height: number }>({
      width: 1200,
      height: 760,
    });

    const gameStateRef = useRef<GameState>('TITLE_MENU');
    const menuStepRef = useRef<'lobby' | 'modes'>('lobby');
    const wormsModeRef = useRef<WormsMode>('infinity');
    const modeEndAtRef = useRef<number | null>(null);
    const skinIdRef = useRef<WormSkinId>(skinId);
    const playerNameRef = useRef<string>(playerName);
    const worldRef = useRef<WormsWorld>(
      createInitialWormsWorld(
        WORM_SKINS.find((s) => s.id === skinId) ?? WORM_SKINS[0],
        performance.now(),
        playerName,
        'infinity'
      )
    );
    const pointerAngleRef = useRef<number | null>(null);
    const pointerBoostRef = useRef<boolean>(false);
    const keysDownRef = useRef<Set<string>>(new Set());
    const lastFrameRef = useRef<number>(performance.now());
    const lastHudSyncRef = useRef<number>(0);
    const lastEatSoundRef = useRef<number>(0);
    const bestScoreRef = useRef<number>(bestScore);
    const questRef = useRef<ArenaQuest>(quest);
    const questIndexRef = useRef<number>(0);
    const readyAbilitiesRef = useRef<Record<PowerUpType, boolean>>(readyAbilities);
    const deathRevealUntilRef = useRef<number | null>(null);
    const reducedMotionRef = useRef<boolean>(false);
    const runStartMsRef = useRef<number | null>(null);
    const runPausedTotalMsRef = useRef<number>(0);
    const runRecordedRef = useRef<boolean>(false);

    const updateState = useCallback(
      (next: GameState) => {
        gameStateRef.current = next;
        setGameState(next);
        onStateChange(next);
      },
      [onStateChange]
    );

    useEffect(() => {
      playerNameRef.current = playerName;
      try {
        localStorage.setItem(WORMS_NAME_KEY, playerName);
      } catch {
        // Ignore
      }
      const player = worldRef.current.worms.find((w) => w.isPlayer);
      if (player) {
        player.name = playerName.trim() || 'Player';
      }
    }, [playerName]);

    useEffect(() => {
      menuStepRef.current = menuStep;
    }, [menuStep]);

    useEffect(() => {
      if (gameState !== 'TITLE_MENU' || menuStep !== 'lobby') return;
      setRewardNowMs(Date.now());
      const timer = window.setInterval(() => {
        setRewardNowMs(Date.now());
      }, 1000);
      return () => window.clearInterval(timer);
    }, [gameState, menuStep]);

    useEffect(() => {
      if (!claimedToast) return;
      const timer = window.setTimeout(() => setClaimedToast(null), 2200);
      return () => window.clearTimeout(timer);
    }, [claimedToast]);

    const earnCoins = useCallback((amount: number) => {
      if (amount <= 0) return;
      setTotalCoins((prev) => {
        const next = prev + amount;
        saveTotalCoins(next);
        return next;
      });
    }, []);

    const claimLobbyGift = useCallback(() => {
      const now = Date.now();
      if (now < giftReadyAt) return;
      earnCoins(GIFT_REWARD_COINS);
      const nextReady = now + GIFT_COOLDOWN_MS;
      setGiftReadyAt(nextReady);
      saveReadyTimestamp(COBRA_GIFT_READY_KEY, nextReady);
      setRewardNowMs(now);
      setClaimedToast(`+${GIFT_REWARD_COINS} coins from Gift Box!`);
      soundEngine.playBonusEat();
    }, [earnCoins, giftReadyAt]);

    const claimLobbyChest = useCallback(() => {
      const now = Date.now();
      if (now < chestReadyAt) return;
      earnCoins(CHEST_REWARD_COINS);
      const nextReady = now + CHEST_COOLDOWN_MS;
      setChestReadyAt(nextReady);
      saveReadyTimestamp(COBRA_CHEST_READY_KEY, nextReady);
      setRewardNowMs(now);
      setClaimedToast(`+${CHEST_REWARD_COINS} coins from Treasure Chest!`);
      soundEngine.playBonusEat();
    }, [chestReadyAt, earnCoins]);

    const handleSelectOrUnlockSkin = useCallback(
      (skin: WormSkin) => {
        const isUnlocked = unlockedSkinIds.includes(skin.id) || skin.unlockCost === 0;
        if (isUnlocked) {
          setSkinId(skin.id);
          soundEngine.playTurn();
          return;
        }
        if (totalCoins >= skin.unlockCost) {
          const nextCoins = totalCoins - skin.unlockCost;
          const nextUnlocked = Array.from(new Set([...unlockedSkinIds, skin.id]));
          setTotalCoins(nextCoins);
          saveTotalCoins(nextCoins);
          setUnlockedSkinIds(nextUnlocked);
          saveUnlockedSkins(nextUnlocked);
          setSkinId(skin.id);
          soundEngine.playBonusEat();
        }
      },
      [totalCoins, unlockedSkinIds]
    );

    const handleUnlockBundle = useCallback(
      (skinIds: WormSkinId[], cost: number) => {
        if (totalCoins < cost) return;
        const nextCoins = totalCoins - cost;
        const nextUnlocked = Array.from(new Set([...unlockedSkinIds, ...skinIds]));
        setTotalCoins(nextCoins);
        saveTotalCoins(nextCoins);
        setUnlockedSkinIds(nextUnlocked);
        saveUnlockedSkins(nextUnlocked);
        soundEngine.playBonusEat();
      },
      [totalCoins, unlockedSkinIds]
    );

    const handleBuyBooster = useCallback(
      (type: PowerUpType, cost: number) => {
        if (totalCoins < cost) return;
        const nextCoins = totalCoins - cost;
        setTotalCoins(nextCoins);
        saveTotalCoins(nextCoins);
        setBoosterStock((prev) => {
          const next = { ...prev, [type]: (prev[type] ?? 0) + 1 };
          saveBoosterStock(next);
          return next;
        });
        soundEngine.playBonusEat();
      },
      [totalCoins]
    );

    useEffect(() => {
      skinIdRef.current = skinId;
      try {
        localStorage.setItem(WORMS_SKIN_KEY, skinId);
      } catch {
        // Ignore
      }
      if (gameStateRef.current === 'TITLE_MENU') {
        const chosenSkin = WORM_SKINS.find((s) => s.id === skinId) ?? WORM_SKINS[0];
        const player = worldRef.current.worms.find((w) => w.isPlayer);
        if (player) {
          player.skin = chosenSkin;
        }
      }
    }, [skinId]);

    useEffect(() => {
      const onFsChange = () => setIsFullscreen(isFullscreenActive());
      document.addEventListener('fullscreenchange', onFsChange);
      document.addEventListener('webkitfullscreenchange', onFsChange);
      return () => {
        document.removeEventListener('fullscreenchange', onFsChange);
        document.removeEventListener('webkitfullscreenchange', onFsChange);
      };
    }, []);

    useEffect(() => {
      const unsubscribe = subscribeBannerHeight(setNativeBannerHeight);
      return () => {
        unsubscribe();
        void removeHomeBanner();
      };
    }, []);

    useEffect(() => {
      const isHomeVisible =
        gameState === 'TITLE_MENU' &&
        menuStep === 'lobby' &&
        !showSkinsShop &&
        !showCoinShop &&
        !showProfileModal;

      if (isHomeVisible) {
        void showHomeBanner();
      } else {
        void hideHomeBanner();
      }
    }, [gameState, menuStep, showSkinsShop, showCoinShop, showProfileModal]);

    useEffect(() => {
      if (typeof window === 'undefined') return;
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      reducedMotionRef.current = mq.matches;
      const onChange = (e: MediaQueryListEvent) => {
        reducedMotionRef.current = e.matches;
      };
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }, []);

    const boosterStockRef = useRef<Record<PowerUpType, number>>(boosterStock);
    useEffect(() => {
      boosterStockRef.current = boosterStock;
    }, [boosterStock]);

    const activateAbility = useCallback((type: PowerUpType) => {
      if (gameStateRef.current !== 'PLAYING') return;
      const isFreeReady = readyAbilitiesRef.current[type];
      const spareCharges = boosterStockRef.current[type] ?? 0;
      if (!isFreeReady && spareCharges <= 0) return;

      const player = worldRef.current.worms.find((w) => w.isPlayer);
      if (!player || !player.alive) return;

      const now = performance.now();
      const duration = POWERUP_DURATIONS[type];
      if (type === 'magnet') player.magnetUntil = Math.max(player.magnetUntil, now) + duration;
      if (type === 'speed') player.speedUntil = Math.max(player.speedUntil, now) + duration;
      if (type === 'zoom') player.zoomUntil = Math.max(player.zoomUntil, now) + duration;

      if (isFreeReady) {
        const updated = {
          ...readyAbilitiesRef.current,
          [type]: (boosterStockRef.current[type] ?? 0) > 0,
        };
        readyAbilitiesRef.current = updated;
        setReadyAbilities(updated);
      } else {
        const nextStock = {
          ...boosterStockRef.current,
          [type]: Math.max(0, spareCharges - 1),
        };
        boosterStockRef.current = nextStock;
        setBoosterStock(nextStock);
        saveBoosterStock(nextStock);
        const updated = {
          ...readyAbilitiesRef.current,
          [type]: nextStock[type] > 0,
        };
        readyAbilitiesRef.current = updated;
        setReadyAbilities(updated);
      }
      soundEngine.playBonusEat();
    }, []);

    const finalizeRunStats = useCallback((now: number) => {
      if (runStartMsRef.current === null || runRecordedRef.current) return;
      runRecordedRef.current = true;
      const pauseOffset =
        pauseStartedAtRef.current !== null ? now - pauseStartedAtRef.current : 0;
      const survivalMs = Math.max(
        0,
        now - runStartMsRef.current - runPausedTotalMsRef.current - pauseOffset
      );
      setProfileStats((prev) => {
        const next: PlayerProfileStats = {
          ...prev,
          bestSurvivalMs: Math.max(prev.bestSurvivalMs, survivalMs),
          totalPlayTimeMs: prev.totalPlayTimeMs + survivalMs,
        };
        saveProfileStats(next);
        return next;
      });
      runStartMsRef.current = null;
      runPausedTotalMsRef.current = 0;
    }, []);

    const startGame = useCallback(
      (chosenMode?: WormsMode) => {
        if (
          typeof window !== 'undefined' &&
          window.matchMedia('(pointer: coarse)').matches &&
          !isFullscreenActive()
        ) {
          void enterLandscapeFullscreen();
        }
        const now = performance.now();
        finalizeRunStats(now);
        const activeMode = chosenMode ?? wormsModeRef.current;
        wormsModeRef.current = activeMode;
        setWormsMode(activeMode);

        const duration = activeMode === 'infinity' ? null : MODE_DURATIONS_MS[activeMode];
        modeEndAtRef.current = duration !== null ? now + duration : null;
        setModeTimeRemainingMs(duration);
        setTreasuresFound(0);
        setRoundEndedReason('eliminated');

        const chosenSkin = WORM_SKINS.find((s) => s.id === skinIdRef.current) ?? WORM_SKINS[0];
        const freshWorld = createInitialWormsWorld(
          chosenSkin,
          now,
          playerNameRef.current,
          activeMode
        );
        worldRef.current = freshWorld;
        pointerAngleRef.current = -0.35;
        pointerBoostRef.current = false;

        const freshReady: Record<PowerUpType, boolean> = {
          magnet: true,
          speed: true,
          zoom: true,
        };
        readyAbilitiesRef.current = freshReady;
        setReadyAbilities(freshReady);
        setActiveRatios({ magnet: 0, speed: 0, zoom: 0 });

        questIndexRef.current = 0;
        const firstQuest = createNextQuest(0, now);
        questRef.current = firstQuest;
        setQuest(firstQuest);
        setQuestTimeRemainingMs(firstQuest.durationMs);

        setTouchBoost(false);
        deathRevealUntilRef.current = null;
        setScore(0);
        setCoinsCollected(0);
        setKills(0);
        setRank(BOT_COUNT + 1);
        setEliminatedBy(null);
        setIsNewRecord(false);

        runStartMsRef.current = now;
        runPausedTotalMsRef.current = 0;
        runRecordedRef.current = false;
        pauseStartedAtRef.current = null;
        setProfileStats((prev) => {
          const next: PlayerProfileStats = {
            ...prev,
            gamesPlayed: prev.gamesPlayed + 1,
          };
          saveProfileStats(next);
          return next;
        });

        lastFrameRef.current = now;
        updateState('PLAYING');
        soundEngine.playPause(false);
      },
      [finalizeRunStats, updateState]
    );

    const pauseStartedAtRef = useRef<number | null>(null);

    const togglePause = useCallback(() => {
      const now = performance.now();
      if (gameStateRef.current === 'PLAYING') {
        pauseStartedAtRef.current = now;
        updateState('PAUSED');
        soundEngine.playPause(true);
      } else if (gameStateRef.current === 'PAUSED') {
        if (pauseStartedAtRef.current !== null) {
          const pausedDelta = now - pauseStartedAtRef.current;
          runPausedTotalMsRef.current += pausedDelta;
          if (modeEndAtRef.current !== null) {
            modeEndAtRef.current += pausedDelta;
          }
          questRef.current.expiresAt += pausedDelta;
          pauseStartedAtRef.current = null;
        }
        lastFrameRef.current = now;
        updateState('PLAYING');
        soundEngine.playPause(false);
      }
    }, [updateState]);

    useImperativeHandle(
      ref,
      () => ({
        start: () => startGame(),
        togglePause,
      }),
      [startGame, togglePause]
    );

    useEffect(() => {
      const onKeyDown = (e: KeyboardEvent) => {
        if (
          e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLTextAreaElement
        ) {
          return;
        }
        const k = e.key;
        if (
          k === 'ArrowUp' ||
          k === 'ArrowDown' ||
          k === 'ArrowLeft' ||
          k === 'ArrowRight' ||
          k === ' '
        ) {
          e.preventDefault();
        }
        keysDownRef.current.add(k.toLowerCase());

        if (k === 'p' || k === 'P' || k === 'Escape') {
          if (gameStateRef.current === 'PLAYING' || gameStateRef.current === 'PAUSED') {
            togglePause();
          }
        } else if (k === 'Enter') {
          if (gameStateRef.current === 'TITLE_MENU') {
            if (menuStepRef.current === 'lobby') {
              setMenuStep('modes');
            } else {
              startGame();
            }
          } else if (gameStateRef.current === 'GAME_OVER') {
            startGame();
          } else if (gameStateRef.current === 'PAUSED') {
            togglePause();
          }
        }
      };

      const onKeyUp = (e: KeyboardEvent) => {
        keysDownRef.current.delete(e.key.toLowerCase());
      };

      const onBlur = () => {
        keysDownRef.current.clear();
        pointerBoostRef.current = false;
        setTouchBoost(false);
      };

      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('blur', onBlur);
      return () => {
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('blur', onBlur);
      };
    }, [startGame, togglePause]);

    useEffect(() => {
      const wrap = wrapRef.current;
      const canvas = canvasRef.current;
      if (!wrap || !canvas) return;

      const resize = () => {
        const rect = wrap.getBoundingClientRect();
        const width = Math.max(300, Math.floor(rect.width));
        const height = Math.max(300, Math.floor(rect.height));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        sizeRef.current = { width, height };
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
      };

      resize();
      const observer = new ResizeObserver(resize);
      observer.observe(wrap);
      return () => observer.disconnect();
    }, []);

    const drawSquareMinimap = useCallback((world: WormsWorld) => {
      const mini = minimapRef.current;
      if (!mini) return;
      const ctx = mini.getContext('2d');
      if (!ctx) return;

      const size = mini.width;
      ctx.clearRect(0, 0, size, size);

      ctx.fillStyle = 'rgba(7, 26, 56, 0.72)';
      ctx.fillRect(0, 0, size, size);

      const mapCoord = (val: number) =>
        ((val + ARENA_HALF_SIZE) / (ARENA_HALF_SIZE * 2)) * (size - 8) + 4;

      ctx.fillStyle = 'rgba(241, 245, 249, 0.72)';
      for (let i = 0; i < world.foods.length; i += 4) {
        const f = world.foods[i];
        ctx.fillRect(mapCoord(f.x), mapCoord(f.y), 1.6, 1.6);
      }

      for (const w of world.worms) {
        if (!w.alive || w.isPlayer) continue;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
        ctx.beginPath();
        ctx.arc(mapCoord(w.head.x), mapCoord(w.head.y), 2.1, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const chest of world.treasures) {
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(mapCoord(chest.x) - 2.5, mapCoord(chest.y) - 2.5, 5, 5);
      }

      const player = world.worms.find((w) => w.isPlayer);
      if (player && player.alive) {
        ctx.fillStyle = '#22C55E';
        ctx.beginPath();
        ctx.arc(mapCoord(player.head.x), mapCoord(player.head.y), 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }, []);

    useEffect(() => {
      let rafId = 0;

      const loop = (now: number) => {
        const dt = Math.min(0.04, Math.max(0.001, (now - lastFrameRef.current) / 1000));
        lastFrameRef.current = now;

        const world = worldRef.current;

        if (gameStateRef.current === 'PLAYING') {
          const keys = keysDownRef.current;
          let kx = 0;
          let ky = 0;
          if (keys.has('arrowup') || keys.has('w')) ky -= 1;
          if (keys.has('arrowdown') || keys.has('s')) ky += 1;
          if (keys.has('arrowleft') || keys.has('a')) kx -= 1;
          if (keys.has('arrowright') || keys.has('d')) kx += 1;

          if (kx !== 0 || ky !== 0) {
            pointerAngleRef.current = Math.atan2(ky, kx);
          }

          const keyBoost = keys.has(' ') || keys.has('shift');
          const boosting = pointerBoostRef.current || keyBoost || touchBoost;

          const res = stepWormsWorld(
            world,
            pointerAngleRef.current,
            boosting,
            dt,
            now,
            reducedMotionRef.current
          );

          const player = world.worms.find((w) => w.isPlayer);
          const q = questRef.current;
          if (now >= q.expiresAt) {
            questIndexRef.current += 1;
            const nextQ = createNextQuest(questIndexRef.current, now);
            questRef.current = nextQ;
            setQuest({ ...nextQ });
          } else {
            let changed = false;
            if (q.type === 'coins' && res.ateCoin) {
              q.progress += 1;
              changed = true;
            } else if (q.type === 'kills' && res.playerKilledBot) {
              q.progress += 1;
              changed = true;
            } else if (q.type === 'mass' && player) {
              const gained = Math.max(0, Math.floor(player.mass - INITIAL_WORM_MASS));
              if (gained !== q.progress) {
                q.progress = Math.min(q.target, gained);
                changed = true;
              }
            }

            if (q.progress >= q.target) {
              if (player) {
                player.score += 250;
                player.coins += 25;
              }
              setCoinsCollected((c) => c + 25);
              earnCoins(25);
              const types: PowerUpType[] = ['magnet', 'speed', 'zoom'];
              const reward = types[Math.floor(Math.random() * types.length)];
              const nextReady = { ...readyAbilitiesRef.current, [reward]: true };
              readyAbilitiesRef.current = nextReady;
              setReadyAbilities(nextReady);
              soundEngine.playBonusEat();

              questIndexRef.current += 1;
              const nextQ = createNextQuest(questIndexRef.current, now);
              questRef.current = nextQ;
              setQuest({ ...nextQ });
            } else if (changed) {
              setQuest({ ...q });
            }
          }

          if (res.ateCoinCount > 0) {
            const coinGain = res.ateCoinCount * 5;
            setCoinsCollected((c) => c + coinGain);
            earnCoins(coinGain);
          }
          if (res.playerKilledBot) {
            setCoinsCollected((c) => c + 15);
            earnCoins(15);
            setProfileStats((prev) => {
              const next: PlayerProfileStats = {
                ...prev,
                wormsDefeated: prev.wormsDefeated + 1,
              };
              saveProfileStats(next);
              return next;
            });
          }
          if (res.pickedTreasure) {
            setTreasuresFound((t) => t + 1);
            setCoinsCollected((c) => c + 25);
            earnCoins(25);
            soundEngine.playBonusEat();
          } else if (res.pickedPickup) {
            soundEngine.playBonusEat();
          } else if (res.playerKilledBot || res.ateCoin) {
            soundEngine.playBonusEat();
          } else if (res.ateLoot && now - lastEatSoundRef.current > 70) {
            soundEngine.playEat(4);
            lastEatSoundRef.current = now;
          } else if (res.ateFood && now - lastEatSoundRef.current > 110) {
            soundEngine.playEat(0);
            lastEatSoundRef.current = now;
          }

          if (
            modeEndAtRef.current !== null &&
            now >= modeEndAtRef.current &&
            deathRevealUntilRef.current === null
          ) {
            finalizeRunStats(now);
            const finalScore = player?.score ?? 0;
            const finalKills = player?.kills ?? 0;
            const { topEntries, playerRank } = getWormsLeaderboard(world);

            setScore(finalScore);
            setKills(finalKills);
            setRank(playerRank);
            setLeaderboard(topEntries);
            setModeTimeRemainingMs(0);
            setRoundEndedReason('time_up');
            setEliminatedBy(null);

            const newRecord = finalScore > 0 && finalScore > bestScoreRef.current;
            if (newRecord) {
              bestScoreRef.current = finalScore;
              setBestScore(finalScore);
              saveWormsBest(finalScore);
              setIsNewRecord(true);
            }

            soundEngine.playBonusEat();
            updateState('GAME_OVER');
          } else if (res.playerDied && deathRevealUntilRef.current === null) {
            finalizeRunStats(now);
            const finalScore = player?.score ?? 0;
            const finalKills = player?.kills ?? 0;
            const { topEntries, playerRank } = getWormsLeaderboard(world);

            setScore(finalScore);
            setKills(finalKills);
            setRank(playerRank);
            setLeaderboard(topEntries);
            setRoundEndedReason('eliminated');
            setEliminatedBy(world.playerEliminatedBy);

            const newRecord = finalScore > 0 && finalScore > bestScoreRef.current;
            if (newRecord) {
              bestScoreRef.current = finalScore;
              setBestScore(finalScore);
              saveWormsBest(finalScore);
              setIsNewRecord(true);
            }

            soundEngine.playGameOver(newRecord);
            deathRevealUntilRef.current = now + 1450;
          } else if (
            deathRevealUntilRef.current !== null &&
            now >= deathRevealUntilRef.current
          ) {
            deathRevealUntilRef.current = null;
            updateState('GAME_OVER');
          } else if (now - lastHudSyncRef.current > 140) {
            lastHudSyncRef.current = now;
            setQuestTimeRemainingMs(Math.max(0, questRef.current.expiresAt - now));
            if (modeEndAtRef.current !== null) {
              setModeTimeRemainingMs(Math.max(0, modeEndAtRef.current - now));
            }
            if (player) {
              setScore(player.score);
              setKills(player.kills);
              if (player.score > bestScoreRef.current) {
                bestScoreRef.current = player.score;
                setBestScore(player.score);
                saveWormsBest(player.score);
              }
              setActiveRatios({
                magnet: Math.max(
                  0,
                  Math.min(1, (player.magnetUntil - now) / POWERUP_DURATIONS.magnet)
                ),
                speed: Math.max(
                  0,
                  Math.min(1, (player.speedUntil - now) / POWERUP_DURATIONS.speed)
                ),
                zoom: Math.max(
                  0,
                  Math.min(1, (player.zoomUntil - now) / POWERUP_DURATIONS.zoom)
                ),
              });
            }

            const { topEntries, playerRank } = getWormsLeaderboard(world);
            setRank(playerRank);
            setLeaderboard(topEntries);
            drawSquareMinimap(world);
          }
        } else if (gameStateRef.current === 'TITLE_MENU') {
          const player = world.worms.find((w) => w.isPlayer);
          if (player) {
            const idleAngle = normalizeAngle(Math.sin(now * 0.0008) * 0.55 - 0.35);
            stepWormsWorld(world, idleAngle, false, dt, now, reducedMotionRef.current);
            if (!player.alive) {
              player.alive = true;
              player.head = { x: 0, y: 0 };
              player.mass = INITIAL_WORM_MASS;
              player.score = 0;
            }
          }
          if (now - lastHudSyncRef.current > 220) {
            lastHudSyncRef.current = now;
            const { topEntries, playerRank } = getWormsLeaderboard(world);
            setRank(playerRank);
            setLeaderboard(topEntries);
            drawSquareMinimap(world);
          }
        }

        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (ctx) {
          renderWormsArena(
            ctx,
            sizeRef.current.width,
            sizeRef.current.height,
            world,
            now,
            reducedMotionRef.current
          );
        }

        rafId = requestAnimationFrame(loop);
      };

      rafId = requestAnimationFrame(loop);
      return () => cancelAnimationFrame(rafId);
    }, [drawSquareMinimap, earnCoins, touchBoost, updateState]);

    const steerFromClientPoint = (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = clientX - cx;
      const dy = clientY - cy;
      if (Math.hypot(dx, dy) > 8) {
        pointerAngleRef.current = Math.atan2(dy, dx);
      }
    };

    const selectedSkin = WORM_SKINS.find((s) => s.id === skinId) ?? WORM_SKINS[0];
    const affordableSkinsCount = WORM_SKINS.filter(
      (skin) =>
        !unlockedSkinIds.includes(skin.id) &&
        skin.unlockCost > 0 &&
        totalCoins >= skin.unlockCost
    ).length;
    const giftRemainingMs = Math.max(0, giftReadyAt - rewardNowMs);
    const chestRemainingMs = Math.max(0, chestReadyAt - rewardNowMs);
    const questRatio = Math.max(0, Math.min(1, quest.progress / quest.target));
    const questTimerRatio = Math.max(0, Math.min(1, questTimeRemainingMs / quest.durationMs));
    const playerInTop = leaderboard.some((e) => e.isPlayer);

    return (
      <div
        ref={wrapRef}
        className="relative w-full h-[100dvh] overflow-hidden select-none touch-none bg-[#1554A4]"
        onMouseMove={(e) => {
          if (gameStateRef.current === 'PLAYING') {
            steerFromClientPoint(e.clientX, e.clientY);
          }
        }}
        onMouseDown={(e) => {
          if (e.button === 0 && gameStateRef.current === 'PLAYING') {
            pointerBoostRef.current = true;
            steerFromClientPoint(e.clientX, e.clientY);
          }
        }}
        onMouseUp={() => {
          pointerBoostRef.current = false;
        }}
        onMouseLeave={() => {
          pointerBoostRef.current = false;
        }}
        onTouchStart={(e) => {
          const t = e.touches[0];
          if (t && gameStateRef.current === 'PLAYING') {
            steerFromClientPoint(t.clientX, t.clientY);
          }
        }}
        onTouchMove={(e) => {
          const t = e.touches[0];
          if (t && gameStateRef.current === 'PLAYING') {
            steerFromClientPoint(t.clientX, t.clientY);
          }
        }}
      >
        <canvas
          ref={canvasRef}
          className="block w-full h-full cursor-crosshair"
          aria-label={`Cobra King arena, score ${score}, rank ${rank}`}
        />

        {/* TOP-LEFT HUD: Compact Non-Clipping Leaderboard */}
        <div
          className={`pointer-events-none absolute top-2.5 left-2.5 sm:top-3.5 sm:left-4 z-10 max-h-[46dvh] overflow-hidden rounded-lg px-2 py-1 text-[9px] sm:text-[10.5px] leading-[1.2] ${
            wormsMode === 'treasure'
              ? 'w-38 sm:w-48 bg-slate-950/35 border border-white/10'
              : 'w-32 sm:w-40 bg-slate-950/55 border border-white/15 backdrop-blur-xs shadow-md'
          }`}
        >
          <div className="flex items-center justify-between text-sky-100/90 font-semibold mb-0.5 pb-0.5 border-b border-white/10 gap-1">
            <span className="truncate">
              {wormsMode === 'treasure' ? 'Top players' : 'Top 10'}
            </span>
            <span className="font-mono-tabular text-[8.5px] sm:text-[9.5px] text-amber-300 shrink-0">
              #{rank}
            </span>
          </div>
          <ol className="flex flex-col gap-px">
            {leaderboard.slice(0, 10).map((entry, idx) => {
              const rankColor =
                idx === 0
                  ? 'text-amber-300 font-bold'
                  : idx === 1
                  ? 'text-slate-200 font-semibold'
                  : idx === 2
                  ? 'text-amber-500 font-semibold'
                  : 'text-white/75';
              return (
                <li
                  key={entry.id}
                  className={`flex items-center justify-between gap-1 px-1 py-[1px] rounded ${
                    entry.isPlayer
                      ? 'bg-amber-400/20 text-[#FDE047] font-semibold'
                      : idx < 2
                      ? 'bg-white/[0.04] text-white'
                      : 'text-white/90'
                  }`}
                >
                  <span className="truncate flex items-center gap-0.5">
                    <span className={`font-mono-tabular w-3.5 shrink-0 ${rankColor}`}>
                      {idx + 1}.
                    </span>
                    {idx === 0 && (
                      <Crown
                        className="w-2.5 h-2.5 text-amber-300 shrink-0 fill-amber-300/35"
                        aria-label="Biggest snake"
                      />
                    )}
                    <span className="truncate">{entry.name}</span>
                  </span>
                  <span className="font-mono-tabular shrink-0 flex items-center gap-1">
                    {wormsMode === 'treasure' && (
                      <span className="w-2.5 h-2.5 rounded-full bg-gradient-to-br from-yellow-300 to-amber-500 border border-amber-800 inline-block shrink-0" />
                    )}
                    <span>
                      {(wormsMode === 'treasure' ? entry.coins : entry.score).toLocaleString()}
                    </span>
                  </span>
                </li>
              );
            })}
            {!playerInTop && (
              <li className="flex items-center justify-between gap-1 px-1 pt-0.5 mt-0.5 border-t border-white/10 text-[#FDE047] font-semibold">
                <span className="truncate">
                  {rank}. {playerName.trim() || 'Player'}
                </span>
                <span className="font-mono-tabular shrink-0 flex items-center gap-1">
                  {wormsMode === 'treasure' && (
                    <span className="w-2.5 h-2.5 rounded-full bg-gradient-to-br from-yellow-300 to-amber-500 border border-amber-800 inline-block shrink-0" />
                  )}
                  <span>
                    {(wormsMode === 'treasure' ? coinsCollected : score).toLocaleString()}
                  </span>
                </span>
              </li>
            )}
          </ol>
        </div>

        {/* TOP-CENTER HUD: Quest Bar (hidden in Treasure Hunter for clean open cavern view) */}
        {wormsMode !== 'treasure' && (
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-10 hidden sm:flex flex-col items-center gap-1.5">
            <div className="flex items-center gap-3 px-3.5 py-2 rounded-xl bg-slate-950/60 border border-white/15 backdrop-blur-xs shadow-lg">
              <div className="w-8 h-8 rounded-lg bg-amber-900/70 border border-amber-400/50 flex items-center justify-center shrink-0">
                <Trophy className="w-4 h-4 text-amber-300" />
              </div>

              <div className="w-36 flex flex-col gap-1">
                <div className="text-xs font-semibold text-white text-center leading-none">
                  {quest.label}
                </div>
                <div className="relative h-4 w-full rounded bg-slate-900/90 border border-white/15 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-200"
                    style={{ width: `${Math.round(questRatio * 100)}%` }}
                  />
                  <span className="absolute inset-0 flex items-center justify-center font-mono-tabular text-[11px] font-semibold text-white">
                    {quest.progress}/{quest.target}
                  </span>
                </div>
              </div>

              <div className="relative w-10 h-10 flex items-center justify-center shrink-0">
                <svg className="w-10 h-10 -rotate-90" viewBox="0 0 36 36">
                  <circle
                    cx="18"
                    cy="18"
                    r="15"
                    fill="rgba(15, 23, 42, 0.7)"
                    stroke="rgba(255,255,255,0.18)"
                    strokeWidth="2.5"
                  />
                  <circle
                    cx="18"
                    cy="18"
                    r="15"
                    fill="none"
                    stroke="#22C55E"
                    strokeWidth="2.5"
                    strokeDasharray={`${Math.round(questTimerRatio * 94.2)} 94.2`}
                    strokeLinecap="round"
                  />
                </svg>
                <span className="absolute font-mono-tabular text-[10px] font-semibold text-white">
                  {formatTimer(questTimeRemainingMs)}
                </span>
              </div>
            </div>

            {gameState === 'PLAYING' && wormsMode === 'time' && modeTimeRemainingMs !== null && (
              <div className="px-3 py-1 rounded-lg border text-xs font-semibold shadow-md flex items-center gap-2 bg-teal-950/80 border-teal-300/40 text-teal-100">
                <span>2× Points</span>
                <span className="font-mono-tabular text-white">
                  {formatTimer(modeTimeRemainingMs)}
                </span>
              </div>
            )}
          </div>
        )}

        {/* TOP-RIGHT HUD: Coin Wallet Balance + Square Minimap + Mode Countdown */}
        <div className="pointer-events-none absolute top-2.5 right-2.5 sm:top-3.5 sm:right-4 z-10 flex flex-col items-end gap-1.5">
          <div className="min-w-20 sm:min-w-[96px] h-7 px-2 rounded-lg bg-slate-950/75 border border-amber-400/45 flex items-center justify-between gap-2 shadow">
            <span className="w-4 h-4 rounded-full bg-gradient-to-br from-yellow-300 to-amber-500 border border-amber-700 shrink-0" />
            <span className="font-mono-tabular text-xs font-bold text-amber-200 flex items-center gap-1.5">
              <span>{totalCoins.toLocaleString()}</span>
              {gameState === 'PLAYING' && coinsCollected > 0 && (
                <span className="text-[10px] font-extrabold text-emerald-300">
                  +{coinsCollected.toLocaleString()}
                </span>
              )}
            </span>
          </div>

          <div className="rounded-lg overflow-hidden border border-white/20 shadow-lg bg-slate-950/75">
            <canvas
              ref={minimapRef}
              width={96}
              height={96}
              className="w-20 h-20 sm:w-24 sm:h-24 block"
              aria-label="Square arena minimap"
            />
          </div>

          {gameState === 'PLAYING' && wormsMode === 'treasure' && modeTimeRemainingMs !== null ? (
            <div className="px-2.5 py-1 rounded-lg bg-[#1A133B]/90 border border-amber-300/70 shadow-md flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="font-mono-tabular text-[11px] sm:text-xs font-bold text-white">
                {formatMinutesSecondsText(modeTimeRemainingMs)}
              </span>
            </div>
          ) : (
            <div className="font-mono-tabular text-[10.5px] font-semibold text-white/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
              Best {bestScore.toLocaleString()}
            </div>
          )}

          {gameState === 'PLAYING' && wormsMode === 'time' && modeTimeRemainingMs !== null && (
            <div className="sm:hidden px-2 py-0.5 rounded-md border text-[10px] font-semibold shadow flex items-center gap-1.5 bg-teal-950/85 border-teal-300/40 text-teal-100">
              <span>2×</span>
              <span className="font-mono-tabular text-white">
                {formatTimer(modeTimeRemainingMs)}
              </span>
            </div>
          )}
        </div>

        {/* BOTTOM-CENTER HUD: Clean Circular Power-Up Buttons */}
        <div
          className="absolute bottom-2.5 sm:bottom-4 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2.5 sm:gap-3.5"
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
        >
          {(
            [
              {
                id: 'magnet' as PowerUpType,
                label: 'Magnet',
                icon: <Magnet className="w-5 h-5 sm:w-6 sm:h-6 text-white" />,
              },
              {
                id: 'speed' as PowerUpType,
                label: 'Speed Surge',
                icon: <ChevronsUp className="w-6 h-6 sm:w-7 sm:h-7 text-white" />,
              },
              {
                id: 'zoom' as PowerUpType,
                label: 'Zoom Out',
                icon: <ZoomIn className="w-5 h-5 sm:w-6 sm:h-6 text-white" />,
              },
            ] as const
          ).map((btn) => {
            const isReady = readyAbilities[btn.id];
            const ratio = activeRatios[btn.id];
            const isActive = ratio > 0;
            return (
              <button
                key={btn.id}
                type="button"
                aria-label={btn.label}
                title={btn.label}
                disabled={gameState !== 'PLAYING' || !isReady}
                onClick={() => activateAbility(btn.id)}
                className={`relative w-11 h-11 sm:w-13 sm:h-13 rounded-full border-2 flex items-center justify-center shadow-lg transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                  isActive
                    ? 'bg-gradient-to-b from-amber-400 to-amber-600 border-amber-100'
                    : isReady
                    ? 'bg-gradient-to-b from-sky-500 to-blue-700 border-sky-200/80 hover:brightness-110'
                    : 'bg-slate-800/75 border-white/20 opacity-55 cursor-not-allowed'
                }`}
              >
                {isActive && (
                  <svg
                    className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
                    viewBox="0 0 48 48"
                  >
                    <circle
                      cx="24"
                      cy="24"
                      r="22"
                      fill="none"
                      stroke="#FEF08A"
                      strokeWidth="3"
                      strokeDasharray={`${Math.round(ratio * 138.2)} 138.2`}
                      strokeLinecap="round"
                    />
                  </svg>
                )}
                {btn.icon}
              </button>
            );
          })}
        </div>

        {/* BOTTOM-LEFT HUD: Compact Pause & Sound Controls (Zero overlap, zero clipping) */}
        <div
          className="absolute bottom-2.5 left-2.5 sm:bottom-4 sm:left-4 z-10 flex items-center gap-1.5 sm:gap-2"
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
        >
          {(gameState === 'PLAYING' || gameState === 'PAUSED') && (
            <button
              type="button"
              onClick={togglePause}
              aria-label={gameState === 'PAUSED' ? 'Resume game' : 'Pause game'}
              className="h-9 w-9 sm:h-10 sm:w-10 rounded-lg bg-slate-950/65 hover:bg-slate-950/85 border border-white/15 flex items-center justify-center text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
            >
              {gameState === 'PAUSED' ? (
                <Play className="w-4 h-4 fill-current" />
              ) : (
                <Pause className="w-4 h-4" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            className="h-9 w-9 sm:h-10 sm:w-10 rounded-lg bg-slate-950/65 hover:bg-slate-950/85 border border-white/15 flex items-center justify-center text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => void toggleLandscapeFullscreen()}
            aria-label={isFullscreen ? 'Exit full screen' : 'Enter landscape full screen'}
            title={isFullscreen ? 'Exit full screen' : 'Full screen'}
            className="h-9 w-9 sm:h-10 sm:w-10 rounded-lg bg-slate-950/65 hover:bg-slate-950/85 border border-white/15 flex items-center justify-center text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>

          {gameState !== 'PLAYING' && <PWAInstallButton compact />}
        </div>

        {/* BOTTOM-RIGHT: Mobile Touch Boost Button */}
        {gameState === 'PLAYING' && (
          <div
            className="absolute bottom-2.5 right-2.5 z-10 sm:hidden"
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onTouchStart={(e) => {
                e.preventDefault();
                setTouchBoost(true);
              }}
              onTouchEnd={() => setTouchBoost(false)}
              className={`h-11 px-3.5 rounded-full border-2 font-semibold text-xs text-white shadow-lg ${
                touchBoost
                  ? 'bg-amber-500 border-amber-100'
                  : 'bg-slate-950/70 border-white/25'
              }`}
            >
              Boost
            </button>
          </div>
        )}

        {/* TITLE MENU OVERLAY: Home Lobby -> 3-Card Mode Selection */}
        {gameState === 'TITLE_MENU' && menuStep === 'lobby' && (
          <div
            className={`absolute inset-0 z-20 bg-gradient-to-b from-[#0E4AB0] via-[#0B3D96] to-[#07296C] overflow-y-auto overflow-x-hidden flex flex-col justify-between p-4 sm:p-6 [@media(max-height:520px)]:p-3 ${
              nativeBannerHeight > 0 ? 'pb-16 [@media(max-height:520px)]:pb-14' : ''
            }`}
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
          >
            {/* Falling Snowflakes Backdrop matching the video */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
              {[
                { left: '6%', dur: '11s', delay: '-2s', size: 14 },
                { left: '14%', dur: '14s', delay: '-7s', size: 10 },
                { left: '24%', dur: '10s', delay: '-4s', size: 16 },
                { left: '36%', dur: '15s', delay: '-9s', size: 11 },
                { left: '48%', dur: '12s', delay: '-1s', size: 13 },
                { left: '61%', dur: '13s', delay: '-6s', size: 15 },
                { left: '72%', dur: '9.5s', delay: '-3s', size: 12 },
                { left: '83%', dur: '14.5s', delay: '-8s', size: 16 },
                { left: '92%', dur: '11.5s', delay: '-5s', size: 11 },
              ].map((flake, idx) => (
                <svg
                  key={idx}
                  viewBox="0 0 24 24"
                  width={flake.size}
                  height={flake.size}
                  className="absolute -top-6 text-white/45 animate-lobby-snow"
                  style={
                    {
                      left: flake.left,
                      '--snow-dur': flake.dur,
                      '--snow-delay': flake.delay,
                    } as React.CSSProperties
                  }
                >
                  <path
                    d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9L4.9 19.1"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
              ))}

              {/* Floating Curved Worm Mascot on the right side (equipped skin) */}
              <div className="hidden sm:flex absolute right-8 md:right-14 top-1/2 -translate-y-1/2 animate-lobby-worm opacity-95">
                <div className="flex items-center -space-x-3 rotate-[-16deg] drop-shadow-[0_10px_18px_rgba(0,0,0,0.4)]">
                  {[5, 4, 3, 2, 1, 0].map((segIdx) => (
                    <span
                      key={segIdx}
                      className="w-8 h-8 rounded-full border border-slate-950/35"
                      style={{
                        backgroundColor:
                          selectedSkin.colors[segIdx % selectedSkin.colors.length],
                        transform: `translateY(${Math.sin(segIdx * 0.9) * 5}px)`,
                      }}
                    />
                  ))}
                  <span
                    className="w-10 h-10 rounded-full border border-slate-950/40 relative flex items-center justify-end pr-1.5"
                    style={{ backgroundColor: selectedSkin.colors[0] }}
                  >
                    <span className="flex flex-col gap-0.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-white flex items-center justify-center">
                        <span className="w-1 h-1 rounded-full bg-slate-950" />
                      </span>
                      <span className="w-2.5 h-2.5 rounded-full bg-white flex items-center justify-center">
                        <span className="w-1 h-1 rounded-full bg-slate-950" />
                      </span>
                    </span>
                  </span>
                </div>
              </div>
            </div>

            {/* TOP BAR: Clickable Profile Card (Left) + Coins & Install App (Right) */}
            <div className="relative z-10 w-full max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setShowProfileModal(true)}
                aria-label="Open Profile"
                className="group flex items-center gap-2.5 rounded-xl pr-3 py-0.5 hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                <div className="relative w-12 h-12 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 p-0.5 shadow-lg shrink-0 group-hover:scale-105 transition-transform">
                  <div className="w-full h-full rounded-[10px] bg-[#0B2D69] flex items-center justify-center relative">
                    <span
                      className="w-8 h-8 rounded-full border border-black/30 shadow-inner flex items-center justify-center relative"
                      style={{ backgroundColor: selectedSkin.colors[0] }}
                    >
                      <span className="flex flex-col items-center gap-0.5">
                        <span className="flex gap-1">
                          <span className="w-2 h-2 rounded-full bg-white flex items-center justify-center">
                            <span className="w-1 h-1 rounded-full bg-slate-950" />
                          </span>
                          <span className="w-2 h-2 rounded-full bg-white flex items-center justify-center">
                            <span className="w-1 h-1 rounded-full bg-slate-950" />
                          </span>
                        </span>
                        <span className="w-2.5 h-1.5 rounded-b-full bg-rose-500 border border-slate-950/60" />
                      </span>
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-start text-left">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold text-white group-hover:text-amber-200 transition-colors">
                      {playerName.trim() || 'Player'}
                    </span>
                    <Pencil className="w-3 h-3 text-amber-300/85" />
                  </div>
                  <span className="text-[11px] font-medium text-sky-200/85">Profile</span>
                </div>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowCoinShop(true)}
                  aria-label="Open Coin Shop"
                  className="h-9 pl-3 pr-1 rounded-xl bg-slate-950/70 hover:bg-slate-950/90 border border-amber-400/50 flex items-center gap-2 shadow transition-colors"
                >
                  <span className="w-4 h-4 rounded-full bg-gradient-to-br from-yellow-300 to-amber-500 border border-amber-700 shrink-0" />
                  <span className="font-mono-tabular text-xs sm:text-sm font-bold text-amber-200">
                    {totalCoins.toLocaleString()}
                  </span>
                  <span className="w-6 h-6 rounded-lg bg-gradient-to-b from-sky-400 to-blue-600 border border-sky-200/70 flex items-center justify-center text-white shadow">
                    <Plus className="w-3.5 h-3.5 stroke-[3]" />
                  </span>
                </button>
                <PWAInstallButton compact />
              </div>
            </div>

            {/* CENTER HERO: Logo + Cobra King + Reward Boxes + To Battle! + Workshop */}
            <div className="relative z-10 w-full max-w-xl mx-auto my-auto py-4 [@media(max-height:520px)]:py-0.5 flex flex-col items-center text-center">
              {/* Brand Emblem & Live Equipped Worm Mascot */}
              <div className="relative flex items-center justify-center gap-3 sm:gap-5 mb-4 [@media(max-height:520px)]:mb-1.5">
                <img
                  src={wormsLogo}
                  alt="Cobra King Logo"
                  className="w-16 h-16 sm:w-20 sm:h-20 [@media(max-height:520px)]:w-11 [@media(max-height:520px)]:h-11 rounded-2xl border-2 border-amber-300/80 shadow-2xl object-cover shrink-0"
                />
                <div className="text-left">
                  <h1 className="font-display text-3xl sm:text-5xl [@media(max-height:520px)]:text-2xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-yellow-200 via-amber-400 to-orange-500 drop-shadow-[0_3px_6px_rgba(0,0,0,0.65)]">
                    Cobra King
                  </h1>
                  <div className="mt-1 flex items-center gap-2">
                    <div className="flex items-center -space-x-2">
                      {[3, 2, 1, 0].map((idx) => (
                        <span
                          key={idx}
                          className="w-5 h-5 rounded-full border border-slate-950/50 shadow-sm"
                          style={{
                            backgroundColor:
                              selectedSkin.colors[idx % selectedSkin.colors.length],
                          }}
                        />
                      ))}
                      <span
                        className="w-6 h-6 rounded-full border border-slate-950/50 shadow flex items-center justify-end pr-0.5"
                        style={{ backgroundColor: selectedSkin.colors[0] }}
                      >
                        <span className="flex flex-col gap-0.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-white flex items-center justify-center">
                            <span className="w-0.5 h-0.5 rounded-full bg-slate-950" />
                          </span>
                          <span className="w-1.5 h-1.5 rounded-full bg-white flex items-center justify-center">
                            <span className="w-0.5 h-0.5 rounded-full bg-slate-950" />
                          </span>
                        </span>
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-sky-100/90">
                      {selectedSkin.name}
                    </span>
                  </div>
                </div>
              </div>

              {claimedToast && (
                <div className="mb-3 px-3.5 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-300/60 text-emerald-200 text-xs font-semibold flex items-center gap-1.5 shadow">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>{claimedToast}</span>
                </div>
              )}

              {/* 2 Claimable Reward Boxes: Gift Box & Treasure Chest */}
              <div className="flex items-center justify-center gap-6 sm:gap-10 mb-5 [@media(max-height:520px)]:mb-2">
                {/* Gift Box */}
                <button
                  type="button"
                  onClick={claimLobbyGift}
                  disabled={giftRemainingMs > 0}
                  aria-label={
                    giftRemainingMs === 0
                      ? `Open Gift Box for ${GIFT_REWARD_COINS} coins`
                      : `Gift Box ready in ${formatCooldownHoursMinutes(giftRemainingMs)}`
                  }
                  className={`group flex flex-col items-center gap-2 [@media(max-height:520px)]:gap-1 focus-visible:outline-none ${
                    giftRemainingMs === 0 ? 'cursor-pointer' : 'cursor-default opacity-85'
                  }`}
                >
                  <div
                    className={`relative w-20 h-20 [@media(max-height:520px)]:w-13 [@media(max-height:520px)]:h-13 flex items-center justify-center transition-transform ${
                      giftRemainingMs === 0
                        ? 'group-hover:scale-105 group-active:scale-95 drop-shadow-[0_0_16px_rgba(250,204,21,0.5)]'
                        : 'drop-shadow-md'
                    }`}
                  >
                    <svg viewBox="0 0 100 100" className="w-full h-full">
                      <ellipse cx="50" cy="88" rx="30" ry="6" fill="rgba(0,0,0,0.3)" />
                      {/* Red Box Body */}
                      <rect x="20" y="42" width="60" height="42" rx="6" fill="#EF4444" stroke="#991B1B" strokeWidth="2.5" />
                      <rect x="43" y="42" width="14" height="42" fill="#FACC15" />
                      {/* Box Lid */}
                      <rect x="16" y="31" width="68" height="15" rx="5" fill="#F87171" stroke="#991B1B" strokeWidth="2.5" />
                      <rect x="43" y="31" width="14" height="15" fill="#FDE047" />
                      {/* Golden Bow */}
                      <path d="M50,31 C34,12 20,24 34,31 Z" fill="#FACC15" stroke="#B45309" strokeWidth="2" />
                      <path d="M50,31 C66,12 80,24 66,31 Z" fill="#FACC15" stroke="#B45309" strokeWidth="2" />
                      <circle cx="50" cy="30" r="5.5" fill="#FDE047" stroke="#B45309" strokeWidth="2" />
                    </svg>
                  </div>
                  <span
                    className={`min-w-24 h-7 [@media(max-height:520px)]:h-6 px-3 rounded-lg border text-xs [@media(max-height:520px)]:text-[11px] font-bold flex items-center justify-center gap-1 shadow ${
                      giftRemainingMs === 0
                        ? 'bg-sky-600/90 border-sky-300 text-white'
                        : 'bg-slate-950/65 border-white/15 text-sky-100/80 font-mono-tabular'
                    }`}
                  >
                    {giftRemainingMs === 0
                      ? `Open (+${GIFT_REWARD_COINS})`
                      : formatCooldownHoursMinutes(giftRemainingMs)}
                  </span>
                </button>

                {/* Treasure Chest */}
                <button
                  type="button"
                  onClick={claimLobbyChest}
                  disabled={chestRemainingMs > 0}
                  aria-label={
                    chestRemainingMs === 0
                      ? `Open Treasure Chest for ${CHEST_REWARD_COINS} coins`
                      : `Treasure Chest ready in ${formatCooldownHoursMinutes(chestRemainingMs)}`
                  }
                  className={`group flex flex-col items-center gap-2 [@media(max-height:520px)]:gap-1 focus-visible:outline-none ${
                    chestRemainingMs === 0 ? 'cursor-pointer' : 'cursor-default opacity-85'
                  }`}
                >
                  <div
                    className={`relative w-20 h-20 [@media(max-height:520px)]:w-13 [@media(max-height:520px)]:h-13 flex items-center justify-center transition-transform ${
                      chestRemainingMs === 0
                        ? 'group-hover:scale-105 group-active:scale-95 drop-shadow-[0_0_16px_rgba(250,204,21,0.5)]'
                        : 'drop-shadow-md'
                    }`}
                  >
                    <svg viewBox="0 0 100 100" className="w-full h-full">
                      <ellipse cx="50" cy="88" rx="32" ry="6" fill="rgba(0,0,0,0.3)" />
                      {/* Chest Base */}
                      <rect x="18" y="45" width="64" height="39" rx="5" fill="#92400E" stroke="#451A03" strokeWidth="2.5" />
                      <rect x="22" y="49" width="56" height="31" rx="3" fill="#B45309" />
                      {/* Chest Lid */}
                      <path d="M18,45 Q18,24 50,24 Q82,24 82,45 Z" fill="#D97706" stroke="#451A03" strokeWidth="2.5" />
                      {/* Metal Straps */}
                      <rect x="26" y="27" width="8" height="57" rx="1.5" fill="#64748B" stroke="#334155" strokeWidth="1.5" />
                      <rect x="66" y="27" width="8" height="57" rx="1.5" fill="#64748B" stroke="#334155" strokeWidth="1.5" />
                      <rect x="17" y="43" width="66" height="6" rx="2" fill="#475569" />
                      {/* Padlock */}
                      <rect x="42" y="47" width="16" height="17" rx="3" fill={chestRemainingMs === 0 ? '#FACC15' : '#94A3B8'} stroke="#1E293B" strokeWidth="2" />
                      <circle cx="50" cy="54" r="2.2" fill="#0F172A" />
                    </svg>
                  </div>
                  <span
                    className={`min-w-24 h-7 [@media(max-height:520px)]:h-6 px-3 rounded-lg border text-xs [@media(max-height:520px)]:text-[11px] font-bold flex items-center justify-center gap-1 shadow ${
                      chestRemainingMs === 0
                        ? 'bg-amber-500 border-amber-200 text-slate-950'
                        : 'bg-slate-950/65 border-white/15 text-sky-100/80 font-mono-tabular'
                    }`}
                  >
                    {chestRemainingMs === 0
                      ? `Open (+${CHEST_REWARD_COINS})`
                      : formatCooldownHoursMinutes(chestRemainingMs)}
                  </span>
                </button>
              </div>

              {/* Primary CTA: To battle! */}
              <button
                type="button"
                onClick={() => {
                  if (window.matchMedia('(pointer: coarse)').matches && !isFullscreenActive()) {
                    void enterLandscapeFullscreen();
                  }
                  soundEngine.playTurn();
                  setMenuStep('modes');
                }}
                className="w-full max-w-[280px] [@media(max-height:520px)]:max-w-[240px] h-14 [@media(max-height:520px)]:h-11 rounded-2xl border-2 border-amber-300 bg-gradient-to-b from-[#5CEB67] via-[#28C73F] to-[#139126] hover:brightness-105 active:scale-[0.98] text-white font-display font-extrabold text-2xl [@media(max-height:520px)]:text-xl tracking-tight shadow-[0_10px_25px_rgba(16,185,129,0.4)] transition-all"
              >
                To battle!
              </button>

              {/* Secondary CTA: Workshop (Skins Wardrobe) */}
              <button
                type="button"
                onClick={() => setShowSkinsShop(true)}
                className="relative mt-3.5 [@media(max-height:520px)]:mt-2 w-full max-w-[210px] [@media(max-height:520px)]:max-w-[185px] h-11 [@media(max-height:520px)]:h-9 rounded-xl border-2 border-amber-300/90 bg-gradient-to-b from-[#39AEFF] via-[#1C7DE5] to-[#1152B2] hover:brightness-110 active:scale-[0.98] text-white font-bold text-base [@media(max-height:520px)]:text-sm shadow-lg transition-all flex items-center justify-center gap-2"
              >
                <Palette className="w-4 h-4 text-amber-200" />
                <span>Workshop</span>
                {affordableSkinsCount > 0 && (
                  <span
                    aria-label={`${affordableSkinsCount} new skins affordable`}
                    className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-rose-500 border border-white text-white font-mono-tabular text-[10px] font-extrabold flex items-center justify-center shadow"
                  >
                    {affordableSkinsCount}
                  </span>
                )}
              </button>
              <p className="mt-1.5 [@media(max-height:520px)]:mt-1 text-xs [@media(max-height:520px)]:text-[11px] font-medium text-sky-100/80">
                Choose the skin for your worm
              </p>
            </div>

            {/* BOTTOM UTILITY ROW: Best Score (Left) | Skins + Fullscreen + Sound (Right) */}
            <div className="relative z-10 w-full max-w-4xl mx-auto flex items-center justify-between gap-3 pt-2 [@media(max-height:520px)]:pt-1">
              <div className="h-10 [@media(max-height:520px)]:h-9 px-3.5 rounded-xl border border-amber-300/45 bg-[#14479C] flex items-center gap-2 text-xs font-semibold text-amber-200 shadow">
                <Trophy className="w-4 h-4 text-amber-300 shrink-0" />
                <span>Best</span>
                <span className="font-mono-tabular text-white">{bestScore.toLocaleString()}</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowSkinsShop(true)}
                  className="h-10 [@media(max-height:520px)]:h-9 px-3 rounded-xl border border-amber-300/45 bg-[#14479C] hover:bg-[#1956BD] text-xs font-semibold text-white shadow transition-colors flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Palette className="w-3.5 h-3.5 text-amber-300" />
                  <span className="font-mono-tabular">
                    {unlockedSkinIds.length}/{WORM_SKINS.length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => void toggleLandscapeFullscreen()}
                  aria-label={isFullscreen ? 'Exit full screen' : 'Enter landscape full screen'}
                  title={isFullscreen ? 'Exit full screen' : 'Full screen'}
                  className="h-10 w-10 [@media(max-height:520px)]:h-9 [@media(max-height:520px)]:w-9 rounded-xl border border-amber-300/50 bg-[#14479C] hover:bg-[#1956BD] flex items-center justify-center text-white shadow transition-colors"
                >
                  {isFullscreen ? (
                    <Minimize2 className="w-4 h-4" />
                  ) : (
                    <Maximize2 className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
                  className="h-10 w-10 [@media(max-height:520px)]:h-9 [@media(max-height:520px)]:w-9 rounded-xl border border-amber-300/50 bg-[#14479C] hover:bg-[#1956BD] flex items-center justify-center text-white shadow transition-colors"
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODE SELECTION OVERLAY (after tapping "To battle!") */}
        {gameState === 'TITLE_MENU' && menuStep === 'modes' && (
          <div
            className="absolute inset-0 z-20 bg-[#071D42]/86 backdrop-blur-[3px] overflow-y-auto flex flex-col items-center justify-start sm:justify-center px-3 sm:px-4 py-4 sm:py-6 [@media(max-height:520px)]:py-2 text-center"
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
          >
            {/* Top Navigation Bar with Back to Home Lobby */}
            <div className="w-full max-w-3xl flex items-center justify-between gap-2 mb-3 [@media(max-height:520px)]:mb-1.5">
              <button
                type="button"
                onClick={() => setMenuStep('lobby')}
                className="h-9 [@media(max-height:520px)]:h-8 px-3 rounded-xl border border-white/25 bg-slate-950/70 hover:bg-slate-950 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Home</span>
              </button>
              <button
                type="button"
                onClick={() => setShowCoinShop(true)}
                aria-label="Open Coin Shop"
                className="h-9 [@media(max-height:520px)]:h-8 pl-3 pr-1 rounded-xl bg-slate-950/75 hover:bg-slate-950 border border-amber-400/40 flex items-center gap-2 shadow transition-colors"
              >
                <span className="w-3.5 h-3.5 rounded-full bg-gradient-to-br from-yellow-300 to-amber-500 border border-amber-700 shrink-0" />
                <span className="font-mono-tabular text-xs font-bold text-amber-200">
                  {totalCoins.toLocaleString()}
                </span>
                <span className="w-6 h-6 rounded-lg bg-gradient-to-b from-sky-400 to-blue-600 border border-sky-200/70 flex items-center justify-center text-white">
                  <Plus className="w-3.5 h-3.5 stroke-[3]" />
                </span>
              </button>
            </div>

            {/* Game Logo + Title + Player Name + Worm Color Header */}
            <div className="flex flex-col items-center gap-3 [@media(max-height:520px)]:gap-1.5 mb-5 [@media(max-height:520px)]:mb-2 w-full max-w-3xl">
              <div className="flex items-center gap-3 [@media(max-height:520px)]:hidden">
                <img
                  src={wormsLogo}
                  alt="Cobra King Logo"
                  className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border-2 border-white/70 shadow-xl object-cover shrink-0"
                />
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white drop-shadow">
                  Cobra King
                </h1>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-5 w-full">
                <div className="flex items-center gap-2 w-full max-w-[210px] [@media(max-height:520px)]:max-w-[180px]">
                  <input
                    id="worm-player-name"
                    type="text"
                    aria-label="Your Name"
                    maxLength={18}
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full h-10 [@media(max-height:520px)]:h-8 px-3.5 rounded-xl bg-slate-950/75 border border-white/25 text-sm [@media(max-height:520px)]:text-xs font-medium text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2">
                  {WORM_SKINS.slice(0, 6).map((skin) => {
                    const active = skin.id === skinId;
                    const unlocked = unlockedSkinIds.includes(skin.id) || skin.unlockCost === 0;
                    return (
                      <button
                        key={skin.id}
                        type="button"
                        onClick={() =>
                          unlocked ? setSkinId(skin.id) : setShowSkinsShop(true)
                        }
                        aria-label={`${skin.name} skin${unlocked ? '' : ` (${skin.unlockCost} coins)`}`}
                        title={
                          unlocked ? skin.name : `${skin.name} — Unlock for ${skin.unlockCost} coins`
                        }
                        className={`relative w-9 h-9 [@media(max-height:520px)]:w-8 [@media(max-height:520px)]:h-8 rounded-full border-2 flex items-center justify-center transition-transform ${
                          active
                            ? 'border-white scale-110 bg-slate-900/80'
                            : 'border-white/30 bg-slate-900/40 hover:scale-105'
                        }`}
                      >
                        <span
                          className={`w-5.5 h-5.5 [@media(max-height:520px)]:w-4.5 [@media(max-height:520px)]:h-4.5 rounded-full border border-black/20 ${
                            unlocked ? '' : 'opacity-60'
                          }`}
                          style={{
                            background: `linear-gradient(135deg, ${skin.colors[0]}, ${skin.colors[1]})`,
                          }}
                        />
                        {!unlocked && (
                          <Lock className="w-3 h-3 text-amber-200 absolute -bottom-0.5 -right-0.5 bg-slate-950 rounded-full p-0.5" />
                        )}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => setShowSkinsShop(true)}
                    className="h-10 [@media(max-height:520px)]:h-8 px-3.5 rounded-xl border border-amber-300/45 bg-amber-500/20 hover:bg-amber-500/35 text-amber-100 font-semibold text-xs flex items-center gap-1.5 shadow transition-colors whitespace-nowrap"
                  >
                    <Palette className="w-4 h-4 text-amber-300" />
                    <span>
                      Skins ({unlockedSkinIds.length}/{WORM_SKINS.length})
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* 3 Mode Cards (Infinity, Time 2x Points, Treasure Hunter) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-12 sm:gap-4 w-full max-w-3xl pt-9 [@media(max-height:520px)]:pt-7 pb-2 [@media(max-height:520px)]:pb-1">
              {/* CARD 1: INFINITY */}
              <div className="relative rounded-2xl border-2 border-white/80 bg-gradient-to-b from-[#74BEFF] via-[#4C95F5] to-[#2B67D9] px-5 [@media(max-height:520px)]:px-3 pt-14 [@media(max-height:520px)]:pt-8 pb-5 [@media(max-height:520px)]:pb-3 shadow-2xl flex flex-col items-center justify-between min-h-[250px] [@media(max-height:520px)]:min-h-[168px]">
                {/* Hexagon Emblem: Coiled Worm */}
                <div className="absolute -top-9 [@media(max-height:520px)]:-top-7 left-1/2 -translate-x-1/2 w-20 h-20 [@media(max-height:520px)]:w-14 [@media(max-height:520px)]:h-14 flex items-center justify-center drop-shadow-lg">
                  <svg viewBox="0 0 100 100" className="w-full h-full">
                    <polygon
                      points="50,4 92,27 92,73 50,96 8,73 8,27"
                      fill="#4F67D8"
                      stroke="#E0E7FF"
                      strokeWidth="4"
                    />
                    <path
                      d="M52,22 C72,22 76,46 60,55 C44,64 28,50 38,38 C46,29 60,34 58,44"
                      fill="none"
                      stroke="#F97316"
                      strokeWidth="12"
                      strokeLinecap="round"
                    />
                    <path
                      d="M36,44 C26,56 36,78 58,74 C72,71 76,56 64,52"
                      fill="none"
                      stroke="#9333EA"
                      strokeWidth="12"
                      strokeLinecap="round"
                    />
                    <circle cx="52" cy="22" r="7" fill="#FB923C" />
                    <circle cx="50" cy="20" r="2.2" fill="#FFFFFF" />
                    <circle cx="55" cy="21" r="2.2" fill="#FFFFFF" />
                    <circle cx="50" cy="20" r="1" fill="#0F172A" />
                    <circle cx="55" cy="21" r="1" fill="#0F172A" />
                    <circle cx="65" cy="52" r="7" fill="#A855F7" />
                    <circle cx="63" cy="50" r="2.2" fill="#FFFFFF" />
                    <circle cx="67" cy="52" r="2.2" fill="#FFFFFF" />
                    <circle cx="63" cy="50" r="1" fill="#0F172A" />
                    <circle cx="67" cy="52" r="1" fill="#0F172A" />
                  </svg>
                </div>

                <div>
                  <h2 className="font-display text-2xl [@media(max-height:520px)]:text-lg font-bold text-white drop-shadow">
                    Infinity
                  </h2>
                  <p className="mt-2 [@media(max-height:520px)]:mt-0.5 text-xs sm:text-sm [@media(max-height:520px)]:text-[11px] font-medium text-white/95 leading-snug">
                    Get the maximum weight of the worm
                  </p>
                </div>

                <div className="w-full mt-4 [@media(max-height:520px)]:mt-2 flex flex-col items-center gap-3 [@media(max-height:520px)]:gap-1.5">
                  <div className="w-24 h-7 [@media(max-height:520px)]:h-6 rounded-md bg-slate-950/35 flex items-center justify-center text-lg [@media(max-height:520px)]:text-sm font-bold text-white">
                    ∞
                  </div>
                  <button
                    type="button"
                    onClick={() => startGame('infinity')}
                    className="w-full h-11 [@media(max-height:520px)]:h-9 rounded-xl border-2 border-emerald-200/80 bg-gradient-to-b from-[#4ADE80] to-[#16A34A] hover:brightness-110 active:scale-[0.98] text-white font-bold text-base [@media(max-height:520px)]:text-sm shadow-lg transition-all"
                  >
                    Play
                  </button>
                </div>
              </div>

              {/* CARD 2: TIME (2x Points) */}
              <div className="relative rounded-2xl border-2 border-white/80 bg-gradient-to-b from-[#6FE7DE] via-[#2DC4BA] to-[#0D9488] px-5 [@media(max-height:520px)]:px-3 pt-14 [@media(max-height:520px)]:pt-8 pb-5 [@media(max-height:520px)]:pb-3 shadow-2xl flex flex-col items-center justify-between min-h-[250px] [@media(max-height:520px)]:min-h-[168px]">
                {/* Hexagon Emblem: Dynamite + Stopwatch + 2x Points */}
                <div className="absolute -top-9 [@media(max-height:520px)]:-top-7 left-1/2 -translate-x-1/2 w-20 h-20 [@media(max-height:520px)]:w-14 [@media(max-height:520px)]:h-14 flex items-center justify-center drop-shadow-lg">
                  <svg viewBox="0 0 100 100" className="w-full h-full">
                    <polygon
                      points="50,4 92,27 92,73 50,96 8,73 8,27"
                      fill="#4F67D8"
                      stroke="#E0E7FF"
                      strokeWidth="4"
                    />
                    <rect x="31" y="25" width="13" height="44" rx="5" fill="#DC2626" />
                    <rect x="44" y="22" width="13" height="46" rx="5" fill="#EF4444" />
                    <rect x="57" y="26" width="13" height="43" rx="5" fill="#B91C1C" />
                    <rect x="29" y="42" width="43" height="8" rx="2" fill="#334155" />
                    <circle cx="50" cy="48" r="14" fill="#F8FAFC" stroke="#475569" strokeWidth="3" />
                    <line x1="50" y1="48" x2="57" y2="41" stroke="#EF4444" strokeWidth="3" strokeLinecap="round" />
                    <circle cx="50" cy="48" r="2.2" fill="#0F172A" />
                    <path d="M51,22 Q56,12 65,16" fill="none" stroke="#E2E8F0" strokeWidth="2.5" />
                    <circle cx="66" cy="16" r="3" fill="#FDE047" />
                  </svg>
                </div>

                <div className="-mt-3 [@media(max-height:520px)]:-mt-1 mb-1 [@media(max-height:520px)]:mb-0 px-2.5 py-0.5 rounded-md bg-fuchsia-600 border border-white/80 text-xs [@media(max-height:520px)]:text-[10px] font-extrabold text-yellow-200 tracking-wide shadow">
                  ×2 Points
                </div>

                <div>
                  <h2 className="font-display text-2xl [@media(max-height:520px)]:text-lg font-bold text-white drop-shadow">
                    Time
                  </h2>
                  <p className="mt-1.5 [@media(max-height:520px)]:mt-0.5 text-xs sm:text-sm [@media(max-height:520px)]:text-[11px] font-medium text-white/95 leading-snug">
                    Fast score sprint with double points
                  </p>
                </div>

                <div className="w-full mt-4 [@media(max-height:520px)]:mt-2 flex flex-col items-center gap-3 [@media(max-height:520px)]:gap-1.5">
                  <div className="w-24 h-7 [@media(max-height:520px)]:h-6 rounded-md bg-slate-950/35 flex items-center justify-center font-mono-tabular text-xs [@media(max-height:520px)]:text-[11px] font-semibold text-white">
                    3 min
                  </div>
                  <button
                    type="button"
                    onClick={() => startGame('time')}
                    className="w-full h-11 [@media(max-height:520px)]:h-9 rounded-xl border-2 border-emerald-200/80 bg-gradient-to-b from-[#4ADE80] to-[#16A34A] hover:brightness-110 active:scale-[0.98] text-white font-bold text-base [@media(max-height:520px)]:text-sm shadow-lg transition-all"
                  >
                    Play
                  </button>
                </div>
              </div>

              {/* CARD 3: TREASURE HUNTER */}
              <div className="relative rounded-2xl border-2 border-white/80 bg-gradient-to-b from-[#FBC449] via-[#E59E20] to-[#C2780A] px-5 [@media(max-height:520px)]:px-3 pt-14 [@media(max-height:520px)]:pt-8 pb-5 [@media(max-height:520px)]:pb-3 shadow-2xl flex flex-col items-center justify-between min-h-[250px] [@media(max-height:520px)]:min-h-[168px]">
                {/* Hexagon Emblem: Treasure Crate + Coins */}
                <div className="absolute -top-9 [@media(max-height:520px)]:-top-7 left-1/2 -translate-x-1/2 w-20 h-20 [@media(max-height:520px)]:w-14 [@media(max-height:520px)]:h-14 flex items-center justify-center drop-shadow-lg">
                  <svg viewBox="0 0 100 100" className="w-full h-full">
                    <polygon
                      points="50,4 92,27 92,73 50,96 8,73 8,27"
                      fill="#4F67D8"
                      stroke="#E0E7FF"
                      strokeWidth="4"
                    />
                    <circle cx="30" cy="68" r="6" fill="#FACC15" stroke="#92400E" strokeWidth="1.5" />
                    <circle cx="42" cy="72" r="6" fill="#FDE047" stroke="#92400E" strokeWidth="1.5" />
                    <circle cx="62" cy="70" r="6" fill="#FACC15" stroke="#92400E" strokeWidth="1.5" />
                    <circle cx="71" cy="65" r="5.5" fill="#FDE047" stroke="#92400E" strokeWidth="1.5" />
                    <rect x="28" y="30" width="44" height="36" rx="4" fill="#B45309" stroke="#78350F" strokeWidth="2.5" />
                    <rect x="33" y="34" width="34" height="28" rx="2" fill="#D97706" />
                    <line x1="34" y1="43" x2="66" y2="43" stroke="#92400E" strokeWidth="2" />
                    <line x1="34" y1="53" x2="66" y2="53" stroke="#92400E" strokeWidth="2" />
                    <rect x="46" y="42" width="8" height="10" rx="1.5" fill="#FDE047" stroke="#78350F" strokeWidth="1.5" />
                  </svg>
                </div>

                <div>
                  <h2 className="font-display text-2xl [@media(max-height:520px)]:text-lg font-bold text-white drop-shadow leading-tight">
                    Treasure hunter
                  </h2>
                  <p className="mt-2 [@media(max-height:520px)]:mt-0.5 text-xs sm:text-sm [@media(max-height:520px)]:text-[11px] font-medium text-white/95 leading-snug">
                    Look for treasures on the map
                  </p>
                </div>

                <div className="w-full mt-4 [@media(max-height:520px)]:mt-2 flex flex-col items-center gap-3 [@media(max-height:520px)]:gap-1.5">
                  <div className="w-24 h-7 [@media(max-height:520px)]:h-6 rounded-md bg-slate-950/35 flex items-center justify-center font-mono-tabular text-xs [@media(max-height:520px)]:text-[11px] font-semibold text-white">
                    5 min
                  </div>
                  <button
                    type="button"
                    onClick={() => startGame('treasure')}
                    className="w-full h-11 [@media(max-height:520px)]:h-9 rounded-xl border-2 border-emerald-200/80 bg-gradient-to-b from-[#4ADE80] to-[#16A34A] hover:brightness-110 active:scale-[0.98] text-white font-bold text-base [@media(max-height:520px)]:text-sm shadow-lg transition-all"
                  >
                    Play
                  </button>
                </div>
              </div>
            </div>

            <p className="mt-5 [@media(max-height:520px)]:mt-1.5 text-xs [@media(max-height:520px)]:text-[11px] text-sky-100/75">
              Steer with mouse or touch · Hold click or Space to boost · #1 worm wears the King Crown
            </p>
          </div>
        )}

        {/* PAUSED OVERLAY */}
        {gameState === 'PAUSED' && (
          <div
            className="absolute inset-0 z-20 bg-[#082147]/72 backdrop-blur-[3px] flex flex-col items-center justify-center p-6 text-center"
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
          >
            <h2 className="font-display text-3xl font-bold tracking-tight text-white">Paused</h2>
            <p className="mt-2 text-sm text-sky-100/90 font-mono-tabular">
              Score {score.toLocaleString()} · Rank #{rank} · Eliminations {kills}
            </p>

            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={togglePause}
                className="h-11 px-6 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#052014] font-semibold text-sm transition-colors flex items-center gap-2 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Resume</span>
              </button>
              <button
                type="button"
                onClick={() => startGame()}
                className="h-11 px-5 rounded-lg border border-white/25 bg-slate-900/70 hover:bg-slate-900 text-white font-medium text-sm transition-colors flex items-center gap-2 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Restart</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  finalizeRunStats(performance.now());
                  setMenuStep('lobby');
                  updateState('TITLE_MENU');
                }}
                className="h-11 px-4 rounded-lg border border-white/20 bg-slate-950/60 hover:bg-slate-950 text-sky-100 font-medium text-sm transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
              >
                Home
              </button>
            </div>
          </div>
        )}

        {/* GAME OVER OVERLAY (compact floating card so the glowing loot burst remains visible around it) */}
        {gameState === 'GAME_OVER' && (
          <div
            className="absolute inset-0 z-20 bg-[#082147]/35 flex flex-col items-center justify-center p-4 text-center"
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
          >
            <div className="w-full max-w-sm rounded-2xl bg-[#0B2349]/92 border border-white/20 p-6 shadow-2xl flex flex-col items-center">
              <img
                src={wormsLogo}
                alt="Cobra King Logo"
                className="w-12 h-12 rounded-xl border-2 border-white/60 shadow-lg object-cover mb-2.5"
              />
              {isNewRecord && (
                <div className="flex items-center gap-1.5 text-amber-300 text-xs font-semibold mb-1.5">
                  <Trophy className="w-4 h-4" />
                  <span>New Personal Best</span>
                </div>
              )}
              <h2 className="font-display text-3xl font-bold tracking-tight text-white">
                {roundEndedReason === 'time_up' ? "Time's Up!" : 'Eliminated'}
              </h2>
              <p className="mt-1 text-sm text-sky-100/80">
                {roundEndedReason === 'time_up'
                  ? `Finished Rank #${rank} in ${wormsMode === 'time' ? 'Time (2× Points)' : 'Treasure Hunter'}.`
                  : eliminatedBy === 'Arena Boundary'
                  ? 'Crossed the arena boundary.'
                  : eliminatedBy
                  ? `Ran into ${eliminatedBy}.`
                  : 'Your run ended.'}
              </p>

              <div className="mt-4 grid grid-cols-3 gap-4 border-y border-white/15 py-3 px-2 w-full">
                <div>
                  <div className="text-xs text-sky-100/75">Score</div>
                  <div className="mt-0.5 font-mono-tabular text-lg font-semibold text-white">
                    {score.toLocaleString()}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-sky-100/75">
                    {wormsMode === 'treasure' ? 'Chests' : 'Eliminations'}
                  </div>
                  <div className="mt-0.5 font-mono-tabular text-lg font-semibold text-amber-300">
                    {wormsMode === 'treasure' ? treasuresFound : kills}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-sky-100/75">Best</div>
                  <div className="mt-0.5 font-mono-tabular text-lg font-semibold text-emerald-300">
                    {bestScore.toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-center gap-2 text-xs text-amber-200/90">
                <span className="w-3.5 h-3.5 rounded-full bg-gradient-to-br from-yellow-300 to-amber-500 border border-amber-700 inline-block" />
                <span>
                  +{coinsCollected} coins this run · Wallet: {totalCoins.toLocaleString()}
                </span>
              </div>

              <div className="mt-4 flex items-center gap-2 w-full">
                <button
                  type="button"
                  onClick={() => setShowSkinsShop(true)}
                  className="h-11 px-3 rounded-xl border border-amber-300/40 bg-amber-500/20 hover:bg-amber-500/35 text-amber-100 font-semibold text-xs sm:text-sm transition-colors flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Palette className="w-4 h-4 text-amber-300" />
                  <span>Skins</span>
                </button>
                <button
                  type="button"
                  onClick={() => startGame()}
                  className="flex-1 h-11 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-[#052014] font-bold text-sm shadow-xl transition-all flex items-center justify-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Restart</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowSkinsShop(false);
                    setMenuStep('lobby');
                    updateState('TITLE_MENU');
                  }}
                  className="h-11 px-3.5 rounded-xl border border-sky-300/40 bg-sky-600/30 hover:bg-sky-600/45 text-white font-semibold text-xs sm:text-sm transition-colors flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
                >
                  <Home className="w-4 h-4 text-sky-200" />
                  <span>Home</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SNAKE SKINS SHOP MODAL: Unlock Multi-Colored Snakes with Coins */}
        {showSkinsShop && (
          <div
            className="fixed inset-0 z-40 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setShowSkinsShop(false)}
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
          >
            <div
              className="w-full max-w-2xl max-h-[86dvh] rounded-2xl bg-[#0A2044] border border-white/20 shadow-2xl flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="px-5 py-4 border-b border-white/15 flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">
                    Snake Skins ({unlockedSkinIds.length}/{WORM_SKINS.length})
                  </h2>
                  <p className="text-xs text-sky-100/75">
                    Collect coins in the arena to unlock colorful snakes
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowCoinShop(true)}
                    aria-label="Open Coin Shop"
                    className="h-9 pl-3 pr-1 rounded-xl bg-slate-950/80 hover:bg-slate-950 border border-amber-400/40 flex items-center gap-2 transition-colors"
                  >
                    <span className="w-4 h-4 rounded-full bg-gradient-to-br from-yellow-300 to-amber-500 border border-amber-700 shrink-0" />
                    <span className="font-mono-tabular text-sm font-bold text-amber-200">
                      {totalCoins.toLocaleString()}
                    </span>
                    <span className="w-6 h-6 rounded-lg bg-gradient-to-b from-sky-400 to-blue-600 border border-sky-200/70 flex items-center justify-center text-white">
                      <Plus className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label="Close skins shop"
                    onClick={() => setShowSkinsShop(false)}
                    className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Skins Grid */}
              <div className="p-4 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {WORM_SKINS.map((skin) => {
                  const isUnlocked =
                    unlockedSkinIds.includes(skin.id) || skin.unlockCost === 0;
                  const isSelected = skin.id === skinId;
                  const canAfford = totalCoins >= skin.unlockCost;

                  return (
                    <div
                      key={skin.id}
                      className={`rounded-xl border p-3 flex flex-col items-center justify-between gap-2.5 transition-colors ${
                        isSelected
                          ? 'bg-emerald-500/15 border-emerald-400'
                          : isUnlocked
                          ? 'bg-slate-900/65 border-white/15'
                          : 'bg-slate-950/60 border-white/10'
                      }`}
                    >
                      {/* Mini Multi-Segment Snake Preview */}
                      <div className="h-10 flex items-center justify-center">
                        <div className="flex items-center -space-x-2">
                          {[0, 1, 2, 3].map((segIdx) => {
                            const c = skin.colors[segIdx % skin.colors.length];
                            return (
                              <span
                                key={segIdx}
                                className="w-6 h-6 rounded-full border border-slate-950/35 shadow-xs"
                                style={{ backgroundColor: c }}
                              />
                            );
                          })}
                          <span
                            className="w-7 h-7 rounded-full border border-slate-950/35 shadow-sm relative flex items-center justify-end pr-1"
                            style={{ backgroundColor: skin.colors[0] }}
                          >
                            <span className="flex flex-col gap-0.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-white flex items-center justify-center">
                                <span className="w-0.5 h-0.5 rounded-full bg-slate-950" />
                              </span>
                              <span className="w-1.5 h-1.5 rounded-full bg-white flex items-center justify-center">
                                <span className="w-0.5 h-0.5 rounded-full bg-slate-950" />
                              </span>
                            </span>
                          </span>
                        </div>
                      </div>

                      <div className="text-xs font-semibold text-white text-center truncate w-full">
                        {skin.name}
                      </div>

                      {isSelected ? (
                        <button
                          type="button"
                          disabled
                          className="w-full h-8 rounded-lg bg-emerald-500 text-[#052014] font-bold text-xs flex items-center justify-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Selected</span>
                        </button>
                      ) : isUnlocked ? (
                        <button
                          type="button"
                          onClick={() => handleSelectOrUnlockSkin(skin)}
                          className="w-full h-8 rounded-lg bg-white/15 hover:bg-white/25 text-white font-semibold text-xs transition-colors"
                        >
                          Equip
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => handleSelectOrUnlockSkin(skin)}
                          className={`w-full h-8 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 transition-colors ${
                            canAfford
                              ? 'bg-gradient-to-b from-amber-300 to-amber-500 hover:brightness-105 text-slate-950 shadow'
                              : 'bg-slate-800/80 text-slate-400 cursor-not-allowed border border-white/10'
                          }`}
                        >
                          <Lock className="w-3 h-3 shrink-0" />
                          <span className="w-3 h-3 rounded-full bg-gradient-to-br from-yellow-300 to-amber-500 border border-amber-700 shrink-0" />
                          <span className="font-mono-tabular">
                            {skin.unlockCost.toLocaleString()}
                          </span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* PROFILE DOSSIER MODAL */}
        {showProfileModal && (
          <ProfileModal
            playerName={playerName}
            selectedSkin={selectedSkin}
            bestScore={bestScore}
            totalCoins={totalCoins}
            unlockedSkinsCount={unlockedSkinIds.length}
            totalSkinsCount={WORM_SKINS.length}
            stats={profileStats}
            onSaveName={(nextName) => setPlayerName(nextName)}
            onResetStats={() => {
              const emptyStats: PlayerProfileStats = {
                gamesPlayed: 0,
                wormsDefeated: 0,
                bestSurvivalMs: 0,
                totalPlayTimeMs: 0,
              };
              setProfileStats(emptyStats);
              saveProfileStats(emptyStats);
            }}
            onOpenCoinShop={() => setShowCoinShop(true)}
            onOpenSkins={() => setShowSkinsShop(true)}
            onClose={() => setShowProfileModal(false)}
          />
        )}

        {/* COIN & VAULT SHOP MODAL */}
        {showCoinShop && (
          <CoinShopModal
            totalCoins={totalCoins}
            unlockedSkinIds={unlockedSkinIds}
            boosterStock={boosterStock}
            onClose={() => setShowCoinShop(false)}
            onAddCoins={(amount) => {
              earnCoins(amount);
              soundEngine.playBonusEat();
            }}
            onUnlockBundle={handleUnlockBundle}
            onBuyBooster={handleBuyBooster}
          />
        )}
      </div>
    );
  }
);
