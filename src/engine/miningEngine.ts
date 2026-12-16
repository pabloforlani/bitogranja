import {
  AMBIENT_TEMP_C,
  BASE_SITE_MACHINE_SLOTS,
  BILLING_CYCLE_DAYS,
  BILLING_CYCLE_SECONDS,
  BTO_PER_MH_PER_SEC,
  COOLING_CATALOG,
  ELECTRICITY_USD_PER_KW_PER_SEC,
  FARM_SITES_CATALOG,
  HARDWARE_CATALOG,
  MAX_BIOS_UPGRADES_PER_TYPE,
  MAX_MACHINES_PER_TYPE_PER_SITE,
  MAX_TEMP_C,
  OVERHEAT_THRESHOLD_C,
  ROOM_TIERS,
  SECONDS_PER_GAME_DAY,
} from '../data/catalog';
import type {
  GameMetrics,
  GameState,
  OfflineEarningsSummary,
  RoomTierDef,
} from '../models/game';
import { createInitialMarketState } from './marketEngine';

export const SAVE_VERSION = 3;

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
  if (!def || currentUpgradeLevel >= MAX_BIOS_UPGRADES_PER_TYPE) return Infinity;
  return Math.round(def.baseCostUsd * 2.4 * Math.pow(1.85, currentUpgradeLevel));
}

export function getCoolingUnitCostUsd(defId: string, ownedQty: number): number {
  const def = COOLING_CATALOG.find((c) => c.id === defId);
  if (!def) return Infinity;
  return Math.round(def.baseCostUsd * Math.pow(def.costMultiplier, ownedQty));
}

/**
 * Repair cost & duration scale proportionally with equipment price:
 * more expensive rigs take more USD and more time to repair.
 */
export function getRepairQuote(defId: string): { costUsd: number; durationSec: number } {
  const def = HARDWARE_CATALOG.find((h) => h.id === defId);
  if (!def) return { costUsd: 0, durationSec: 30 };
  const costUsd = Math.max(12, Math.round(def.baseCostUsd * 0.35));
  const durationSec = Math.round(20 + Math.pow(def.baseCostUsd, 0.42) * 3.8);
  return { costUsd, durationSec };
}

/**
 * Thermal damage probability per 5-second overheat check when temp >= 80°C.
 * Starts low (1.5%) and increases progressively each time the machine suffers repeated overheating.
 */
export function computeThermalBreakChance(temperature: number, stressCount: number): number {
  if (temperature < OVERHEAT_THRESHOLD_C) return 0;
  const excessSeverity = 1 + ((temperature - OVERHEAT_THRESHOLD_C) / (MAX_TEMP_C - OVERHEAT_THRESHOLD_C)) * 1.1;
  const base = 0.015 + stressCount * 0.024;
  return Math.min(0.48, base * excessSeverity);
}

/**
 * Combined Leaderboard Points formula:
 * Combines USD, BTO value, Level progression, and Trading Score (gains add, losses subtract).
 */
export function computeLeaderboardPoints(state: GameState): number {
  const usdPoints = state.usd * 0.5;
  const btoPoints = state.bitocoins * state.market.priceUsd * 0.65;
  const levelPoints = state.level * 250 + state.xp * 0.15;
  const total = Math.round(usdPoints + btoPoints + levelPoints + state.tradingScore);
  return Math.max(0, total);
}

export function createInitialGameState(playerId = 'guest_local', playerName = 'Minero Retro'): GameState {
  const now = Date.now();
  return {
    version: SAVE_VERSION,
    playerId,
    playerName,
    bitocoins: 15,
    usd: 14,
    totalBitocoinsEarned: 15,
    totalUsdEarned: 14,
    totalPowerPaidUsd: 0,
    electricityBillUsd: 0,
    overdueBillUsd: 0,
    billingCycleElapsedSec: 0,
    totalGameDaysElapsed: 0,
    isPowerCut: false,
    adsRemoved: false,
    neonGems: 40,
    cryoCharges: 2,
    xp: 0,
    level: 1,
    tradingScore: 0,
    temperature: AMBIENT_TEMP_C,
    ownedHardware: {
      pc_gamer: 1,
    },
    brokenHardware: {},
    thermalStress: {},
    activeRepairs: [],
    hardwareUpgrades: {},
    ownedCooling: {},
    ownedSites: {},
    rentedSites: [],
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

export function computeGameMetrics(state: GameState, nowMs: number = Date.now()): GameMetrics {
  let rawHashrateMhs = 0;
  let heatGenerationPerSec = 0;
  let totalPowerWatts = 0;
  let totalMachinesOwned = 0;
  let totalBrokenMachines = 0;

  for (const hw of HARDWARE_CATALOG) {
    const owned = state.ownedHardware[hw.id] ?? 0;
    const broken = Math.min(owned, state.brokenHardware[hw.id] ?? 0);
    const healthy = Math.max(0, owned - broken);

    totalMachinesOwned += owned;
    totalBrokenMachines += broken;

    if (healthy <= 0) continue;
    const upgLvl = Math.min(MAX_BIOS_UPGRADES_PER_TYPE, state.hardwareUpgrades[hw.id] ?? 0);
    const upgradeMult = 1 + upgLvl * 0.22;
    rawHashrateMhs += healthy * hw.baseHashrateMhs * upgradeMult;
    heatGenerationPerSec += healthy * hw.baseHeatPerSec * (1 + upgLvl * 0.12);
    totalPowerWatts += healthy * hw.powerWatts * (1 + upgLvl * 0.08);
  }

  let coolingPowerPerSec = 0.38;
  for (const cool of COOLING_CATALOG) {
    const qty = state.ownedCooling[cool.id] ?? 0;
    if (qty <= 0) continue;
    coolingPowerPerSec += qty * cool.coolingPerSec;
    totalPowerWatts += qty * cool.powerWatts;
  }

  // Farm sites capacity calculation
  let extraOwnedSlots = 0;
  let extraOwnedSites = 0;
  for (const site of FARM_SITES_CATALOG) {
    const qty = state.ownedSites[site.id] ?? 0;
    if (qty > 0) {
      extraOwnedSites += qty;
      extraOwnedSlots += qty * site.extraMachineSlots;
    }
  }

  let extraRentedSlots = 0;
  let monthlyRentDueUsd = 0;
  for (const rent of state.rentedSites) {
    const def = FARM_SITES_CATALOG.find((s) => s.id === rent.siteDefId);
    if (!def) continue;
    extraRentedSlots += def.extraMachineSlots;
    monthlyRentDueUsd += rent.monthlyRentUsd;
  }

  const activeSitesCount = 1 + extraOwnedSites + state.rentedSites.length;
  const maxTotalMachineSlots = BASE_SITE_MACHINE_SLOTS + extraOwnedSlots + extraRentedSlots;
  const maxUnitsPerHardwareType = MAX_MACHINES_PER_TYPE_PER_SITE * activeSitesCount;

  // Active staking hash multipliers
  let stakingHashMultiplier = 1;
  for (const stake of state.activeStakes) {
    if (stake.unlocksAt > nowMs) {
      stakingHashMultiplier *= stake.hashMultiplier;
    }
  }
  stakingHashMultiplier = Math.min(stakingHashMultiplier, 4.0);

  const isPowerCut = state.isPowerCut;

  // Thermal penalty above 80°C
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

  let netTempDeltaPerSec: number;
  if (isPowerCut || rawHashrateMhs <= 0) {
    netTempDeltaPerSec = -3.8;
  } else {
    const netHeat = heatGenerationPerSec - coolingPowerPerSec;
    netTempDeltaPerSec =
      netHeat > 0
        ? Math.min(4.6, netHeat * 0.56)
        : Math.max(-5.5, netHeat * 0.85 - 0.35);
  }

  // 30-day billing cycle clock (60s = 1 day)
  const clampedCycleSec = Math.max(0, state.billingCycleElapsedSec);
  const completedDaysInCycle = Math.min(
    BILLING_CYCLE_DAYS - 1,
    Math.floor(clampedCycleSec / SECONDS_PER_GAME_DAY)
  );
  const billingDay = completedDaysInCycle + 1;
  const dayProgress = (clampedCycleSec % SECONDS_PER_GAME_DAY) / SECONDS_PER_GAME_DAY;
  const monthProgress = Math.min(1, clampedCycleSec / BILLING_CYCLE_SECONDS);

  const level = computeLevelFromXp(state.xp);
  const roomTier = getRoomTierForLevel(level);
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
    billingDay,
    dayProgress,
    monthProgress,
    totalMachinesOwned,
    totalBrokenMachines,
    activeSitesCount,
    maxTotalMachineSlots,
    maxUnitsPerHardwareType,
    monthlyRentDueUsd,
    leaderboardPoints: computeLeaderboardPoints(state),
    heatGenerationPerSec,
    coolingPowerPerSec,
    netTempDeltaPerSec,
    roomTier,
    nextLevelXp,
    currentLevelXpStart,
    levelProgress,
  };
}

export interface StepSimulationResult {
  nextState: GameState;
  monthlyBillEvent?: {
    totalDueUsd: number;
    paidUsd: number;
    powerCutTriggered: boolean;
  };
  completedRepairHardwareIds: string[];
}

/**
 * Advances mining, thermal, repair timers, and 30-day electricity/rent billing cycle.
 */
export function stepSimulation(
  state: GameState,
  deltaSec: number,
  nowMs: number = Date.now()
): StepSimulationResult {
  if (deltaSec <= 0) {
    return { nextState: state, completedRepairHardwareIds: [] };
  }

  // 1) Resolve any completed timed repair jobs first
  let brokenHardware = state.brokenHardware;
  let activeRepairs = state.activeRepairs;
  const completedRepairHardwareIds: string[] = [];

  if (state.activeRepairs.length > 0) {
    const stillRunning = [];
    let changed = false;
    const nextBroken = { ...state.brokenHardware };

    for (const job of state.activeRepairs) {
      if (job.finishesAt <= nowMs) {
        changed = true;
        completedRepairHardwareIds.push(job.hardwareId);
        nextBroken[job.hardwareId] = Math.max(0, (nextBroken[job.hardwareId] ?? 1) - 1);
      } else {
        stillRunning.push(job);
      }
    }

    if (changed) {
      brokenHardware = nextBroken;
      activeRepairs = stillRunning;
    }
  }

  const workingState: GameState =
    brokenHardware !== state.brokenHardware
      ? { ...state, brokenHardware, activeRepairs }
      : state;

  const metrics = computeGameMetrics(workingState, nowMs);

  const earnedBto = metrics.bitocoinsPerSec * deltaSec;
  const computedMh = metrics.effectiveHashrateMhs * deltaSec;

  // 2) Advance 30-day billing clock (1 minute = 1 game day)
  let nextBillUsd = workingState.electricityBillUsd + metrics.electricityCostPerSecUsd * deltaSec;
  let nextOverdueUsd = workingState.overdueBillUsd;
  let nextUsd = workingState.usd;
  let nextTotalPowerPaid = workingState.totalPowerPaidUsd;
  let nextPowerCut = workingState.isPowerCut;
  let nextRentedSites = workingState.rentedSites;
  let nextCycleSec = workingState.billingCycleElapsedSec + deltaSec;
  let nextTotalDays = workingState.totalGameDaysElapsed;
  let monthlyBillEvent: StepSimulationResult['monthlyBillEvent'];

  const prevDayIndex = Math.floor(workingState.billingCycleElapsedSec / SECONDS_PER_GAME_DAY);
  const currDayIndex = Math.floor(nextCycleSec / SECONDS_PER_GAME_DAY);
  if (currDayIndex > prevDayIndex) {
    const daysPassed = currDayIndex - prevDayIndex;
    nextTotalDays += daysPassed;
    if (nextRentedSites.length > 0) {
      nextRentedSites = nextRentedSites.map((r) => ({
        ...r,
        daysRemaining: Math.max(0, r.daysRemaining - daysPassed),
      }));
    }
  }

  // Day 30 reached -> auto-charge monthly electricity bill + active site rents!
  if (nextCycleSec >= BILLING_CYCLE_SECONDS) {
    nextCycleSec = nextCycleSec % BILLING_CYCLE_SECONDS;

    // Renew rented sites whose 30-day period ended if player can afford, else include in due total
    const rentDue = nextRentedSites.reduce((acc, r) => acc + r.monthlyRentUsd, 0);
    const totalDueUsd = nextBillUsd + rentDue + nextOverdueUsd;

    if (totalDueUsd > 0.01) {
      if (nextUsd >= totalDueUsd) {
        nextUsd -= totalDueUsd;
        nextTotalPowerPaid += totalDueUsd;
        nextBillUsd = 0;
        nextOverdueUsd = 0;
        nextPowerCut = false;
        // Refresh 30-day rental period on paid sites
        nextRentedSites = nextRentedSites.map((r) => ({ ...r, daysRemaining: BILLING_CYCLE_DAYS }));
        monthlyBillEvent = {
          totalDueUsd,
          paidUsd: totalDueUsd,
          powerCutTriggered: false,
        };
      } else {
        const paid = Math.max(0, nextUsd);
        nextUsd = 0;
        nextTotalPowerPaid += paid;
        nextOverdueUsd = Math.max(0, totalDueUsd - paid);
        nextBillUsd = 0;
        nextPowerCut = true;
        monthlyBillEvent = {
          totalDueUsd,
          paidUsd: paid,
          powerCutTriggered: true,
        };
      }
    }
  }

  // 3) Update temperature
  let nextTemp = workingState.temperature + metrics.netTempDeltaPerSec * deltaSec;
  nextTemp = Math.min(MAX_TEMP_C, Math.max(AMBIENT_TEMP_C, nextTemp));

  // 4) Passive XP drip from active mining
  const xpGain = Math.max(0, earnedBto * 0.16);
  const nextXp = workingState.xp + xpGain;
  const nextLevel = computeLevelFromXp(nextXp);

  return {
    completedRepairHardwareIds,
    monthlyBillEvent,
    nextState: {
      ...workingState,
      bitocoins: workingState.bitocoins + earnedBto,
      usd: nextUsd,
      totalBitocoinsEarned: workingState.totalBitocoinsEarned + earnedBto,
      totalPowerPaidUsd: nextTotalPowerPaid,
      electricityBillUsd: nextBillUsd,
      overdueBillUsd: nextOverdueUsd,
      billingCycleElapsedSec: nextCycleSec,
      totalGameDaysElapsed: nextTotalDays,
      isPowerCut: nextPowerCut,
      rentedSites: nextRentedSites,
      totalHashesComputed: workingState.totalHashesComputed + computedMh,
      temperature: nextTemp,
      xp: nextXp,
      level: nextLevel,
    },
  };
}

/**
 * Evaluates thermal damage risk every 5 seconds while temperature >= 80°C.
 * Returns updated state + list of hardware names that broke this check.
 */
export function evaluateThermalDamageTick(state: GameState): {
  nextState: GameState;
  newlyBrokenNames: string[];
} {
  if (state.isPowerCut || state.temperature < OVERHEAT_THRESHOLD_C) {
    return { nextState: state, newlyBrokenNames: [] };
  }

  const nextBroken = { ...state.brokenHardware };
  const nextStress = { ...state.thermalStress };
  const newlyBrokenNames: string[] = [];

  for (const hw of HARDWARE_CATALOG) {
    const owned = state.ownedHardware[hw.id] ?? 0;
    const currentlyBroken = nextBroken[hw.id] ?? 0;
    const healthy = Math.max(0, owned - currentlyBroken);
    if (healthy <= 0) continue;

    const currentStress = nextStress[hw.id] ?? 0;
    const chance = computeThermalBreakChance(state.temperature, currentStress);

    // Every overheat cycle increments stress so repeated overheating makes breaks progressively easier
    nextStress[hw.id] = currentStress + 1;

    if (Math.random() < chance) {
      nextBroken[hw.id] = Math.min(owned, currentlyBroken + 1);
      newlyBrokenNames.push(hw.name);
    }
  }

  return {
    newlyBrokenNames,
    nextState: {
      ...state,
      brokenHardware: nextBroken,
      thermalStress: nextStress,
    },
  };
}

export function applyOfflineProgress(
  state: GameState,
  nowMs: number = Date.now()
): { nextState: GameState; summary: OfflineEarningsSummary | null } {
  const rawElapsedSec = Math.floor((nowMs - state.lastSavedAt) / 1000);
  if (rawElapsedSec < 25 || state.isPowerCut) {
    return { nextState: state, summary: null };
  }

  // Complete any repair jobs that finished while offline
  const nextBroken = { ...state.brokenHardware };
  const remainingRepairs = [];
  let completedRepairsCount = 0;
  for (const job of state.activeRepairs) {
    if (job.finishesAt <= nowMs) {
      completedRepairsCount++;
      nextBroken[job.hardwareId] = Math.max(0, (nextBroken[job.hardwareId] ?? 1) - 1);
    } else {
      remainingRepairs.push(job);
    }
  }

  const MAX_OFFLINE_SEC = 12 * 60 * 60;
  const effectiveOfflineSec = Math.min(rawElapsedSec, MAX_OFFLINE_SEC);

  const metrics = computeGameMetrics(
    { ...state, brokenHardware: nextBroken, activeRepairs: remainingRepairs, temperature: AMBIENT_TEMP_C },
    nowMs
  );

  const OFFLINE_EFFICIENCY = 0.6;
  const hashesComputedMhs = metrics.effectiveHashrateMhs * effectiveOfflineSec * OFFLINE_EFFICIENCY;
  const earnedBitocoins = hashesComputedMhs * BTO_PER_MH_PER_SEC;
  const electricityAccruedUsd =
    metrics.electricityCostPerSecUsd * Math.min(effectiveOfflineSec, BILLING_CYCLE_SECONDS) * 0.5;

  const completedStakesCount = state.activeStakes.filter((s) => s.unlocksAt <= nowMs).length;
  const nextXp = state.xp + earnedBitocoins * 0.1;

  const nextState: GameState = {
    ...state,
    bitocoins: state.bitocoins + earnedBitocoins,
    totalBitocoinsEarned: state.totalBitocoinsEarned + earnedBitocoins,
    totalHashesComputed: state.totalHashesComputed + hashesComputedMhs,
    electricityBillUsd: state.electricityBillUsd + electricityAccruedUsd,
    brokenHardware: nextBroken,
    activeRepairs: remainingRepairs,
    temperature: Math.max(AMBIENT_TEMP_C, state.temperature - 15),
    xp: nextXp,
    level: computeLevelFromXp(nextXp),
    lastSavedAt: nowMs,
  };

  return {
    nextState,
    summary: {
      elapsedSeconds: effectiveOfflineSec,
      earnedBitocoins,
      electricityAccruedUsd,
      hashesComputedMhs,
      completedStakesCount,
      completedRepairsCount,
    },
  };
}
