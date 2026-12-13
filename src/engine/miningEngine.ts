import {
  AMBIENT_TEMP_C,
  ASIC_RENTAL_CATALOG,
  BTO_PER_MH_PER_SEC,
  COOLING_CATALOG,
  HARDWARE_CATALOG,
  MAX_TEMP_C,
  OVERHEAT_THRESHOLD_C,
  ROOM_TIERS,
} from '../data/catalog';
import type {
  GameMetrics,
  GameState,
  OfflineEarningsSummary,
  RoomTierDef,
} from '../models/game';
import { getTodayDateKey } from '../utils/format';

export const SAVE_VERSION = 1;

/**
 * XP required to reach a given level (cumulative curve).
 */
export function getXpForLevel(level: number): number {
  if (level <= 1) return 0;
  return Math.floor(100 * Math.pow(level - 1, 1.75));
}

export function computeLevelFromXp(xp: number): number {
  let level = 1;
  while (level < 99 && xp >= getXpForLevel(level + 1)) {
    level++;
  }
  return level;
}

export function getRoomTierForLevel(level: number): RoomTierDef {
  let current = ROOM_TIERS[0];
  for (const tier of ROOM_TIERS) {
    if (level >= tier.minLevel) {
      current = tier;
    }
  }
  return current;
}

export function getHardwareUnitCost(defId: string, ownedQty: number): number {
  const def = HARDWARE_CATALOG.find((h) => h.id === defId);
  if (!def) return Infinity;
  return Math.floor(def.baseCostBto * Math.pow(def.costMultiplier, ownedQty));
}

export function getHardwareUpgradeCost(defId: string, currentUpgradeLevel: number): number {
  const def = HARDWARE_CATALOG.find((h) => h.id === defId);
  if (!def) return Infinity;
  return Math.floor(def.baseCostBto * 2.2 * Math.pow(1.85, currentUpgradeLevel));
}

export function getCoolingUnitCost(defId: string, ownedQty: number): number {
  const def = COOLING_CATALOG.find((c) => c.id === defId);
  if (!def) return Infinity;
  return Math.floor(def.baseCostBto * Math.pow(def.costMultiplier, ownedQty));
}

export function createInitialGameState(playerId = 'guest_local'): GameState {
  const now = Date.now();
  return {
    version: SAVE_VERSION,
    playerId,
    bitocoins: 35,
    totalBitocoinsEarned: 35,
    neonGems: 40,
    cryoCharges: 2,
    xp: 0,
    level: 1,
    temperature: AMBIENT_TEMP_C,
    ownedHardware: {
      gpu_starter: 1,
    },
    hardwareUpgrades: {},
    ownedCooling: {},
    activeRentals: [],
    dailyRentalUsage: {
      dateKey: getTodayDateKey(now),
      counts: {},
    },
    activeStakes: [],
    ownedCosmetics: [],
    equippedCosmetics: [],
    totalHashesComputed: 0,
    lastSavedAt: now,
    createdAt: now,
  };
}

/**
 * Pure deterministic metrics calculation (reusable both client-side and in Firestore Cloud Functions).
 */
export function computeGameMetrics(state: GameState, nowMs: number = Date.now()): GameMetrics {
  let rawHashrateMhs = 0;
  let heatGenerationPerSec = 0;

  // Owned hardware rigs + per-tier firmware overclock upgrades (+25% hash per upgrade level)
  for (const hw of HARDWARE_CATALOG) {
    const qty = state.ownedHardware[hw.id] ?? 0;
    if (qty <= 0) continue;
    const upgLvl = state.hardwareUpgrades[hw.id] ?? 0;
    const upgradeMult = 1 + upgLvl * 0.25;
    rawHashrateMhs += qty * hw.baseHashrateMhs * upgradeMult;
    heatGenerationPerSec += qty * hw.baseHeatPerSec * (1 + upgLvl * 0.12);
  }

  // Active 24h rented ASICs
  for (const rental of state.activeRentals) {
    if (rental.expiresAt <= nowMs) continue;
    const def = ASIC_RENTAL_CATALOG.find((r) => r.id === rental.defId);
    if (!def) continue;
    rawHashrateMhs += def.hashrateMhs;
    heatGenerationPerSec += def.heatPerSec;
  }

  // Passive cooling & manual cooling tap bonus
  let coolingPowerPerSec = 0.45; // Base ambient room dissipation
  let tapCoolPower = 4.5;
  for (const cool of COOLING_CATALOG) {
    const qty = state.ownedCooling[cool.id] ?? 0;
    if (qty <= 0) continue;
    coolingPowerPerSec += qty * cool.coolingPerSec;
    tapCoolPower += qty * cool.tapCoolBonus;
  }

  // Active staking hash multipliers (stack multiplicatively up to 5x cap)
  let stakingHashMultiplier = 1;
  for (const stake of state.activeStakes) {
    if (stake.unlocksAt > nowMs) {
      stakingHashMultiplier *= stake.hashMultiplier;
    }
  }
  stakingHashMultiplier = Math.min(stakingHashMultiplier, 5.0);

  // Thermal penalty above 80°C: drops smoothly from 100% down to 35% at 100°C
  const isOverheating = state.temperature >= OVERHEAT_THRESHOLD_C;
  let thermalEfficiency = 1.0;
  if (isOverheating) {
    const excessRatio = Math.min(
      1,
      (state.temperature - OVERHEAT_THRESHOLD_C) / (MAX_TEMP_C - OVERHEAT_THRESHOLD_C)
    );
    thermalEfficiency = Math.max(0.35, 1.0 - excessRatio * 0.65);
  }

  const effectiveHashrateMhs = rawHashrateMhs * stakingHashMultiplier * thermalEfficiency;
  const bitocoinsPerSec = effectiveHashrateMhs * BTO_PER_MH_PER_SEC;

  // Net temperature change rate (°C/sec)
  const netHeat = heatGenerationPerSec - coolingPowerPerSec;
  // Natural damping toward ambient if netHeat <= 0, otherwise rises proportionally
  const netTempDeltaPerSec =
    netHeat > 0
      ? Math.min(4.8, netHeat * 0.58)
      : Math.max(-5.5, netHeat * 0.85 - 0.35);

  const level = computeLevelFromXp(state.xp);
  const currentLevelXpStart = getXpForLevel(level);
  const nextLevelXp = getXpForLevel(level + 1);
  const span = Math.max(1, nextLevelXp - currentLevelXpStart);
  const levelProgress = Math.min(1, Math.max(0, (state.xp - currentLevelXpStart) / span));

  return {
    rawHashrateMhs,
    effectiveHashrateMhs,
    stakingHashMultiplier,
    thermalEfficiency,
    isOverheating,
    bitocoinsPerSec,
    heatGenerationPerSec,
    coolingPowerPerSec,
    netTempDeltaPerSec,
    tapCoolPower,
    roomTier: getRoomTierForLevel(level),
    nextLevelXp,
    currentLevelXpStart,
    levelProgress,
  };
}

/**
 * Advances simulation by deltaSec (in seconds), mutating nothing (returns next state).
 */
export function stepSimulation(
  state: GameState,
  deltaSec: number,
  nowMs: number = Date.now()
): GameState {
  if (deltaSec <= 0) return state;

  // Prune expired rentals
  const activeRentals = state.activeRentals.filter((r) => r.expiresAt > nowMs);
  const metrics = computeGameMetrics({ ...state, activeRentals }, nowMs);

  const earnedBto = metrics.bitocoinsPerSec * deltaSec;
  const computedMh = metrics.effectiveHashrateMhs * deltaSec;

  // Update temperature
  let nextTemp = state.temperature + metrics.netTempDeltaPerSec * deltaSec;
  nextTemp = Math.min(MAX_TEMP_C, Math.max(AMBIENT_TEMP_C, nextTemp));

  // Subtle passive XP drip from active mining
  const xpGain = Math.max(0, earnedBto * 0.14);
  const nextXp = state.xp + xpGain;
  const nextLevel = computeLevelFromXp(nextXp);

  // Reset daily rental counters if day rolled over
  const todayKey = getTodayDateKey(nowMs);
  const dailyRentalUsage =
    state.dailyRentalUsage.dateKey === todayKey
      ? state.dailyRentalUsage
      : { dateKey: todayKey, counts: {} };

  return {
    ...state,
    bitocoins: state.bitocoins + earnedBto,
    totalBitocoinsEarned: state.totalBitocoinsEarned + earnedBto,
    totalHashesComputed: state.totalHashesComputed + computedMh,
    temperature: nextTemp,
    xp: nextXp,
    level: nextLevel,
    activeRentals,
    dailyRentalUsage,
  };
}

/**
 * Calculates offline progress (capped at 12 hours, 65% efficiency to prevent thermal runaway offline).
 * Designed to mirror a future Firestore Cloud Function validation formula.
 */
export function applyOfflineProgress(
  state: GameState,
  nowMs: number = Date.now()
): { nextState: GameState; summary: OfflineEarningsSummary | null } {
  const rawElapsedSec = Math.floor((nowMs - state.lastSavedAt) / 1000);
  if (rawElapsedSec < 20) {
    return { nextState: state, summary: null };
  }

  const MAX_OFFLINE_SEC = 12 * 60 * 60;
  const elapsedSeconds = Math.min(rawElapsedSec, MAX_OFFLINE_SEC);

  const activeRentals = state.activeRentals.filter((r) => r.expiresAt > nowMs);
  const metrics = computeGameMetrics({ ...state, activeRentals, temperature: AMBIENT_TEMP_C }, nowMs);

  const OFFLINE_EFFICIENCY = 0.65;
  const hashesComputedMhs = metrics.effectiveHashrateMhs * elapsedSeconds * OFFLINE_EFFICIENCY;
  const earnedBitocoins = hashesComputedMhs * BTO_PER_MH_PER_SEC;

  const completedStakesCount = state.activeStakes.filter((s) => s.unlocksAt <= nowMs).length;
  const nextXp = state.xp + earnedBitocoins * 0.1;

  const nextState: GameState = {
    ...state,
    bitocoins: state.bitocoins + earnedBitocoins,
    totalBitocoinsEarned: state.totalBitocoinsEarned + earnedBitocoins,
    totalHashesComputed: state.totalHashesComputed + hashesComputedMhs,
    temperature: Math.max(AMBIENT_TEMP_C, state.temperature - 15),
    xp: nextXp,
    level: computeLevelFromXp(nextXp),
    activeRentals,
    lastSavedAt: nowMs,
  };

  return {
    nextState,
    summary: {
      elapsedSeconds,
      earnedBitocoins,
      hashesComputedMhs,
      completedStakesCount,
    },
  };
}
