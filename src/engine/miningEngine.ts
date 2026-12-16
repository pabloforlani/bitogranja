import {
  AMBIENT_TEMP_C,
  BTO_PER_MH_PER_SEC,
  COOLING_CATALOG,
  ELECTRICITY_USD_PER_KW_PER_SEC,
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
import { createInitialMarketState } from './marketEngine';

export const SAVE_VERSION = 2;

/**
 * Deeper cumulative XP curve so leveling from Gamer Room -> Cryo Data Center
 * feels genuinely earned and doesn't end too quickly.
 */
export function getXpForLevel(level: number): number {
  if (level <= 1) return 0;
  return Math.floor(180 * Math.pow(level - 1, 2.05));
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

export function getHardwareUnitCostUsd(defId: string, ownedQty: number): number {
  const def = HARDWARE_CATALOG.find((h) => h.id === defId);
  if (!def) return Infinity;
  return Math.round(def.baseCostUsd * Math.pow(def.costMultiplier, ownedQty));
}

export function getHardwareUpgradeCostUsd(defId: string, currentUpgradeLevel: number): number {
  const def = HARDWARE_CATALOG.find((h) => h.id === defId);
  if (!def) return Infinity;
  return Math.round(def.baseCostUsd * 2.4 * Math.pow(1.95, currentUpgradeLevel));
}

export function getCoolingUnitCostUsd(defId: string, ownedQty: number): number {
  const def = COOLING_CATALOG.find((c) => c.id === defId);
  if (!def) return Infinity;
  return Math.round(def.baseCostUsd * Math.pow(def.costMultiplier, ownedQty));
}

export function createInitialGameState(playerId = 'guest_local'): GameState {
  const now = Date.now();
  return {
    version: SAVE_VERSION,
    playerId,
    bitocoins: 15,
    usd: 14,
    totalBitocoinsEarned: 15,
    totalUsdEarned: 14,
    totalPowerPaidUsd: 0,
    electricityBillUsd: 0,
    isPowerCut: false,
    adsRemoved: false,
    neonGems: 40,
    cryoCharges: 2,
    xp: 0,
    level: 1,
    temperature: AMBIENT_TEMP_C,
    ownedHardware: {
      pc_gamer: 1,
    },
    hardwareUpgrades: {},
    ownedCooling: {},
    activeStakes: [],
    openPositions: [],
    ownedSkins: [],
    equippedSkinId: null,
    ownedCosmetics: [],
    equippedCosmetics: [],
    totalHashesComputed: 0,
    market: createInitialMarketState(now),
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
  let totalPowerWatts = 0;

  for (const hw of HARDWARE_CATALOG) {
    const qty = state.ownedHardware[hw.id] ?? 0;
    if (qty <= 0) continue;
    const upgLvl = state.hardwareUpgrades[hw.id] ?? 0;
    const upgradeMult = 1 + upgLvl * 0.22;
    rawHashrateMhs += qty * hw.baseHashrateMhs * upgradeMult;
    heatGenerationPerSec += qty * hw.baseHeatPerSec * (1 + upgLvl * 0.12);
    totalPowerWatts += qty * hw.powerWatts * (1 + upgLvl * 0.08);
  }

  let coolingPowerPerSec = 0.38; // Base ambient room dissipation
  let tapCoolPower = 4.2;
  for (const cool of COOLING_CATALOG) {
    const qty = state.ownedCooling[cool.id] ?? 0;
    if (qty <= 0) continue;
    coolingPowerPerSec += qty * cool.coolingPerSec;
    tapCoolPower += qty * cool.tapCoolBonus;
    totalPowerWatts += qty * cool.powerWatts;
  }

  // Active staking hash multipliers (stack multiplicatively up to 4x cap)
  let stakingHashMultiplier = 1;
  for (const stake of state.activeStakes) {
    if (stake.unlocksAt > nowMs) {
      stakingHashMultiplier *= stake.hashMultiplier;
    }
  }
  stakingHashMultiplier = Math.min(stakingHashMultiplier, 4.0);

  const isPowerCut = state.isPowerCut;

  // Thermal penalty above 80°C: drops from 100% down to 35% at 100°C
  const isOverheating = !isPowerCut && state.temperature >= OVERHEAT_THRESHOLD_C;
  let thermalEfficiency = 1.0;
  if (isOverheating) {
    const excessRatio = Math.min(
      1,
      (state.temperature - OVERHEAT_THRESHOLD_C) / (MAX_TEMP_C - OVERHEAT_THRESHOLD_C)
    );
    thermalEfficiency = Math.max(0.35, 1.0 - excessRatio * 0.65);
  }

  const effectiveHashrateMhs = isPowerCut
    ? 0
    : rawHashrateMhs * stakingHashMultiplier * thermalEfficiency;

  const bitocoinsPerSec = effectiveHashrateMhs * BTO_PER_MH_PER_SEC;
  const electricityCostPerSecUsd = isPowerCut
    ? 0
    : (totalPowerWatts / 1000) * ELECTRICITY_USD_PER_KW_PER_SEC;

  const estimatedUsdPerSec = bitocoinsPerSec * state.market.priceUsd;
  const netProfitUsdPerSec = estimatedUsdPerSec - electricityCostPerSecUsd;

  // Net temperature change rate (°C/sec)
  let netTempDeltaPerSec: number;
  if (isPowerCut) {
    netTempDeltaPerSec = -3.8; // Rigs off -> cools rapidly back to ambient
  } else {
    const netHeat = heatGenerationPerSec - coolingPowerPerSec;
    netTempDeltaPerSec =
      netHeat > 0
        ? Math.min(4.6, netHeat * 0.56)
        : Math.max(-5.5, netHeat * 0.85 - 0.35);
  }

  const level = computeLevelFromXp(state.xp);
  const roomTier = getRoomTierForLevel(level);
  const maxUnpaidBillUsd = roomTier.maxUnpaidBillUsd;
  const billRatio = Math.min(1, state.electricityBillUsd / Math.max(1, maxUnpaidBillUsd));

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
    isPowerCut,
    bitocoinsPerSec,
    estimatedUsdPerSec,
    netProfitUsdPerSec,
    totalPowerWatts,
    electricityCostPerSecUsd,
    maxUnpaidBillUsd,
    billRatio,
    heatGenerationPerSec,
    coolingPowerPerSec,
    netTempDeltaPerSec,
    tapCoolPower,
    roomTier,
    nextLevelXp,
    currentLevelXpStart,
    levelProgress,
  };
}

/**
 * Advances mining, thermal, and electricity billing simulation by deltaSec.
 */
export function stepSimulation(
  state: GameState,
  deltaSec: number,
  nowMs: number = Date.now()
): GameState {
  if (deltaSec <= 0) return state;

  const metrics = computeGameMetrics(state, nowMs);

  const earnedBto = metrics.bitocoinsPerSec * deltaSec;
  const computedMh = metrics.effectiveHashrateMhs * deltaSec;

  // Electricity bill accrual & power cut check
  let nextBill = state.electricityBillUsd + metrics.electricityCostPerSecUsd * deltaSec;
  let nextPowerCut = state.isPowerCut;
  if (!nextPowerCut && nextBill >= metrics.maxUnpaidBillUsd) {
    nextBill = metrics.maxUnpaidBillUsd;
    nextPowerCut = true;
  }

  // Update temperature
  let nextTemp = state.temperature + metrics.netTempDeltaPerSec * deltaSec;
  nextTemp = Math.min(MAX_TEMP_C, Math.max(AMBIENT_TEMP_C, nextTemp));

  // Moderate passive XP drip from active mining
  const xpGain = Math.max(0, earnedBto * 0.16);
  const nextXp = state.xp + xpGain;
  const nextLevel = computeLevelFromXp(nextXp);

  return {
    ...state,
    bitocoins: state.bitocoins + earnedBto,
    totalBitocoinsEarned: state.totalBitocoinsEarned + earnedBto,
    totalHashesComputed: state.totalHashesComputed + computedMh,
    electricityBillUsd: nextBill,
    isPowerCut: nextPowerCut,
    temperature: nextTemp,
    xp: nextXp,
    level: nextLevel,
  };
}

/**
 * Calculates offline progress (capped at 12 hours, stops accruing once unpaid electricity hits room limit).
 */
export function applyOfflineProgress(
  state: GameState,
  nowMs: number = Date.now()
): { nextState: GameState; summary: OfflineEarningsSummary | null } {
  const rawElapsedSec = Math.floor((nowMs - state.lastSavedAt) / 1000);
  if (rawElapsedSec < 25 || state.isPowerCut) {
    return { nextState: state, summary: null };
  }

  const MAX_OFFLINE_SEC = 12 * 60 * 60;
  const requestedSec = Math.min(rawElapsedSec, MAX_OFFLINE_SEC);

  const metrics = computeGameMetrics({ ...state, temperature: AMBIENT_TEMP_C }, nowMs);
  const remainingCreditUsd = Math.max(0, metrics.maxUnpaidBillUsd - state.electricityBillUsd);
  const maxSecondsBeforeCutoff =
    metrics.electricityCostPerSecUsd > 0
      ? remainingCreditUsd / (metrics.electricityCostPerSecUsd * 0.65)
      : requestedSec;

  const effectiveOfflineSec = Math.min(requestedSec, maxSecondsBeforeCutoff);
  if (effectiveOfflineSec < 5) {
    return { nextState: state, summary: null };
  }

  const OFFLINE_EFFICIENCY = 0.6;
  const hashesComputedMhs = metrics.effectiveHashrateMhs * effectiveOfflineSec * OFFLINE_EFFICIENCY;
  const earnedBitocoins = hashesComputedMhs * BTO_PER_MH_PER_SEC;
  const electricityAccruedUsd =
    metrics.electricityCostPerSecUsd * effectiveOfflineSec * 0.65;

  const nextBill = Math.min(
    metrics.maxUnpaidBillUsd,
    state.electricityBillUsd + electricityAccruedUsd
  );
  const hitCutoff = nextBill >= metrics.maxUnpaidBillUsd - 0.001;

  const completedStakesCount = state.activeStakes.filter((s) => s.unlocksAt <= nowMs).length;
  const nextXp = state.xp + earnedBitocoins * 0.1;

  const nextState: GameState = {
    ...state,
    bitocoins: state.bitocoins + earnedBitocoins,
    totalBitocoinsEarned: state.totalBitocoinsEarned + earnedBitocoins,
    totalHashesComputed: state.totalHashesComputed + hashesComputedMhs,
    electricityBillUsd: nextBill,
    isPowerCut: hitCutoff,
    temperature: Math.max(AMBIENT_TEMP_C, state.temperature - 15),
    xp: nextXp,
    level: computeLevelFromXp(nextXp),
    lastSavedAt: nowMs,
  };

  return {
    nextState,
    summary: {
      elapsedSeconds: Math.floor(effectiveOfflineSec),
      earnedBitocoins,
      electricityAccruedUsd,
      hashesComputedMhs,
      completedStakesCount,
    },
  };
}
