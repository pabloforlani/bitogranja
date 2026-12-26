import {
  AMBIENT_TEMP_C,
  BASE_OFFLINE_HOURS,
  BASE_SITE_MACHINE_SLOTS,
  BILLING_CYCLE_DAYS,
  BILLING_CYCLE_SECONDS,
  BTO_PER_MH_PER_SEC,
  COOLING_CATALOG,
  createDailyGoalsForDate,
  DECORATION_STYLE_TIERS,
  ELECTRICITY_USD_PER_KW_PER_SEC,
  generateInitialP2PListings,
  HARDWARE_CATALOG,
  INVESTOR_TIERS_CATALOG,
  MAP_ZONES_CATALOG,
  MAX_BIOS_UPGRADES_PER_TYPE,
  MAX_MACHINES_PER_TYPE_PER_SITE,
  MAX_TEMP_C,
  OVERHEAT_THRESHOLD_C,
  PROPERTIES_CATALOG,
  ROOM_TIERS,
  SECONDS_PER_GAME_DAY,
} from '../data/catalog';
import type {
  DecorationStyleTier,
  GameMetrics,
  GameState,
  InvestorTierDef,
  OfflineEarningsSummary,
  RoomTierDef,
} from '../models/game';
import { createInitialMarketState } from './marketEngine';

export const SAVE_VERSION = 5;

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

export function computeInvestorTier(totalAportes: number): InvestorTierDef {
  let current = INVESTOR_TIERS_CATALOG[0];
  for (const tier of INVESTOR_TIERS_CATALOG) {
    if (totalAportes >= tier.minAporteTotal) {
      current = tier;
    }
  }
  return current;
}

export function getNextInvestorTier(currentLevel: number): InvestorTierDef | null {
  return INVESTOR_TIERS_CATALOG.find((t) => t.level === currentLevel + 1) ?? null;
}

export function computeDecorationStyleMetrics(points: number): {
  tier: DecorationStyleTier;
  nextTier: DecorationStyleTier | null;
  progress: number;
  discountPct: number;
} {
  let tier = DECORATION_STYLE_TIERS[0];
  for (const candidate of DECORATION_STYLE_TIERS) {
    if (points >= candidate.minPoints) {
      tier = candidate;
    }
  }
  const nextTier = DECORATION_STYLE_TIERS.find((t) => t.level === tier.level + 1) ?? null;
  const progress = nextTier
    ? Math.min(
        1,
        Math.max(0, (points - tier.minPoints) / Math.max(1, nextTier.minPoints - tier.minPoints))
      )
    : 1;
  return {
    tier,
    nextTier,
    progress,
    discountPct: tier.discountPct,
  };
}

export function applyShopDiscount(baseCostUsd: number, discountPct: number): number {
  if (!Number.isFinite(baseCostUsd) || discountPct <= 0) return baseCostUsd;
  return Math.max(1, Math.round(baseCostUsd * (1 - discountPct / 100)));
}

export function getNextUnlockLabel(level: number): string {
  const milestones: Array<{ lvl: number; label: string }> = [
    { lvl: 3, label: 'Niv. 3: Rig Dual-GPU Retro' },
    { lvl: 4, label: 'Niv. 4: Extractor Industrial' },
    { lvl: 5, label: 'Niv. 5: Zona Valle Frío (-28% calor)' },
    { lvl: 6, label: 'Niv. 6: Sótano Tech + Rack 6x GPU' },
    { lvl: 8, label: 'Niv. 8: Circuito Líquido Neon' },
    { lvl: 10, label: 'Niv. 10: Parque Industrial (-28% luz) + Torre ASIC' },
    { lvl: 12, label: 'Niv. 12: Nave de Minado' },
    { lvl: 14, label: 'Niv. 14: Clúster Blade + Chiller N2' },
    { lvl: 15, label: 'Niv. 15: Distrito Central (+15% Hash)' },
    { lvl: 18, label: 'Niv. 18: Granja Cryo-Industrial + Cryo-Quantum' },
  ];
  const next = milestones.find((m) => m.lvl > level);
  return next ? `Próx. ${next.label}` : '¡Todos los tiers y zonas desbloqueados!';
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

export function getRepairQuote(defId: string): { costUsd: number; durationSec: number } {
  const def = HARDWARE_CATALOG.find((h) => h.id === defId);
  if (!def) return { costUsd: 0, durationSec: 30 };
  const costUsd = Math.max(12, Math.round(def.baseCostUsd * 0.35));
  const durationSec = Math.round(20 + Math.pow(def.baseCostUsd, 0.42) * 3.8);
  return { costUsd, durationSec };
}

/** Virtual USD cost to instantly finish an active repair job */
export function getRepairSpeedUpCostUsd(remainingSec: number, baseRepairCostUsd: number): number {
  const timeFactor = Math.max(1, Math.ceil(remainingSec / 25));
  return Math.max(15, Math.round(baseRepairCostUsd * 0.45 + timeFactor * 8));
}

/** Virtual USD cost to extend offline mining cap by +1h without IAP */
export function getOfflineHourVirtualUsdCost(currentLevel: number): number {
  return Math.round(1600 * Math.pow(1.68, Math.max(0, currentLevel)));
}

export function computeThermalBreakChance(temperature: number, stressCount: number): number {
  if (temperature < OVERHEAT_THRESHOLD_C) return 0;
  const excessSeverity =
    1 + ((temperature - OVERHEAT_THRESHOLD_C) / (MAX_TEMP_C - OVERHEAT_THRESHOLD_C)) * 1.1;
  const base = 0.015 + stressCount * 0.024;
  return Math.min(0.48, base * excessSeverity);
}

export function computeLeaderboardPoints(state: GameState): number {
  const usdPoints = state.usd * 0.5;
  const btoPoints = (state.bitocoins + state.uncollectedBto) * state.market.priceUsd * 0.65;
  const levelPoints = state.level * 250 + state.xp * 0.15;
  const total = Math.round(usdPoints + btoPoints + levelPoints + state.tradingScore);
  return Math.max(0, total);
}

export function createInitialGameState(
  playerId = 'guest_local',
  playerName = 'Minero Retro'
): GameState {
  const now = Date.now();
  return {
    version: SAVE_VERSION,
    playerId,
    playerName,
    bitocoins: 15,
    uncollectedBto: 0,
    usd: 120,
    totalBitocoinsEarned: 15,
    totalUsdEarned: 120,
    totalAportes: 0,
    nivelInversor: 0,
    decorationPoints: 0,
    minigameBoostUntil: 0,
    totalPowerPaidUsd: 0,
    electricityBillUsd: 0,
    overdueBillUsd: 0,
    billingCycleElapsedSec: 0,
    totalGameDaysElapsed: 0,
    isPowerCut: false,
    adsRemoved: false,
    autoPayPowerUnlocked: false,
    autoPayPowerEnabled: false,
    offlineHoursLevel: 0,
    harvestBoostUntil: 0,
    energyBoostUntil: 0,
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
    ownedProperties: [],
    rentedProperties: [],
    p2pListings: generateInitialP2PListings(),
    dailyGoals: createDailyGoalsForDate(),
    activeStakes: [],
    openPositions: [],
    ownedSkins: [],
    equippedSkinId: null,
    ownedCosmetics: ['cosmetic_plant'],
    equippedCosmetics: ['cosmetic_plant'],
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

  // Real Estate portfolio: calculate extra machine slots, zone-weighted multipliers & P2P rent income
  let extraMiningSlots = 0;
  let miningPropertiesCount = 0;
  let dailyP2PRentIncomeUsd = 0;
  let monthlyRentDueUsd = 0;

  let weightedHeatSum = BASE_SITE_MACHINE_SLOTS * 1.0;
  let weightedPowerSum = BASE_SITE_MACHINE_SLOTS * 1.0;
  let weightedHashSum = BASE_SITE_MACHINE_SLOTS * 1.0;
  let totalWeight = BASE_SITE_MACHINE_SLOTS;

  for (const prop of state.ownedProperties) {
    const def = PROPERTIES_CATALOG.find((p) => p.id === prop.defId);
    const zone = MAP_ZONES_CATALOG.find((z) => z.id === prop.zoneId);
    if (!def || !zone) continue;

    if (prop.usage === 'mining') {
      miningPropertiesCount += 1;
      extraMiningSlots += def.extraMachineSlots;
      weightedHeatSum += def.extraMachineSlots * zone.heatMultiplier;
      weightedPowerSum += def.extraMachineSlots * zone.powerCostMultiplier;
      weightedHashSum += def.extraMachineSlots * zone.hashMultiplier;
      totalWeight += def.extraMachineSlots;
    } else if (prop.usage === 'rented_out') {
      dailyP2PRentIncomeUsd += def.p2pDailyRentIncomeUsd;
    }
  }

  for (const rent of state.rentedProperties) {
    const def = PROPERTIES_CATALOG.find((p) => p.id === rent.defId);
    const zone = MAP_ZONES_CATALOG.find((z) => z.id === rent.zoneId);
    if (!def || !zone) continue;

    miningPropertiesCount += 1;
    extraMiningSlots += def.extraMachineSlots;
    monthlyRentDueUsd += rent.monthlyRentUsd;
    weightedHeatSum += def.extraMachineSlots * zone.heatMultiplier;
    weightedPowerSum += def.extraMachineSlots * zone.powerCostMultiplier;
    weightedHashSum += def.extraMachineSlots * zone.hashMultiplier;
    totalWeight += def.extraMachineSlots;
  }

  const zoneHeatMultiplier = weightedHeatSum / totalWeight;
  const zonePowerCostMultiplier = weightedPowerSum / totalWeight;
  const zoneHashMultiplier = weightedHashSum / totalWeight;

  const activeSitesCount = 1 + miningPropertiesCount;
  const maxTotalMachineSlots = BASE_SITE_MACHINE_SLOTS + extraMiningSlots;
  const maxUnitsPerHardwareType = MAX_MACHINES_PER_TYPE_PER_SITE * activeSitesCount;

  // Optional rewarded video & minigame boosts
  const harvestBoostActive = state.harvestBoostUntil > nowMs;
  const energyBoostActive = state.energyBoostUntil > nowMs;
  const minigameBoostActive = (state.minigameBoostUntil ?? 0) > nowMs;

  // Active staking hash multipliers
  let stakingHashMultiplier = 1;
  for (const stake of state.activeStakes) {
    if (stake.unlocksAt > nowMs) {
      stakingHashMultiplier *= stake.hashMultiplier;
    }
  }
  stakingHashMultiplier = Math.min(stakingHashMultiplier, 4.0);

  const isPowerCut = state.isPowerCut;
  const isOverheating = !isPowerCut && state.temperature >= OVERHEAT_THRESHOLD_C;
  let thermalEfficiency = 1.0;
  if (isOverheating) {
    const excessRatio = Math.min(
      1,
      (state.temperature - OVERHEAT_THRESHOLD_C) / (MAX_TEMP_C - OVERHEAT_THRESHOLD_C)
    );
    thermalEfficiency = Math.max(0.35, 1.0 - excessRatio * 0.65);
  }

  const boostHashMult = (harvestBoostActive ? 2.0 : 1.0) * (minigameBoostActive ? 1.5 : 1.0);
  const effectiveHashrateMhs = isPowerCut
    ? 0
    : rawHashrateMhs *
      stakingHashMultiplier *
      zoneHashMultiplier *
      thermalEfficiency *
      boostHashMult;

  const bitocoinsPerSec = effectiveHashrateMhs * BTO_PER_MH_PER_SEC;

  const energyDiscountMult = energyBoostActive ? 0.4 : 1.0;
  const electricityCostPerSecUsd = isPowerCut
    ? 0
    : (totalPowerWatts / 1000) *
      ELECTRICITY_USD_PER_KW_PER_SEC *
      zonePowerCostMultiplier *
      energyDiscountMult;

  const estimatedUsdPerSec = bitocoinsPerSec * state.market.priceUsd;
  const netProfitUsdPerSec = estimatedUsdPerSec - electricityCostPerSecUsd;

  const adjustedHeatGen = heatGenerationPerSec * zoneHeatMultiplier;
  let netTempDeltaPerSec: number;
  if (isPowerCut || rawHashrateMhs <= 0) {
    netTempDeltaPerSec = -3.8;
  } else {
    const netHeat = adjustedHeatGen - coolingPowerPerSec;
    netTempDeltaPerSec =
      netHeat > 0
        ? Math.min(4.6, netHeat * 0.56)
        : Math.max(-5.5, netHeat * 0.85 - 0.35);
  }

  // Dynamic signed cooling balance points shown in minimalist Top HUD (e.g. -5 deficit, +2 surplus)
  const rawCoolDiff = (coolingPowerPerSec - adjustedHeatGen) * 2.6;
  const coolingBalancePoints =
    Math.abs(rawCoolDiff) < 0.25
      ? 0
      : rawCoolDiff < 0
        ? Math.min(-1, Math.round(rawCoolDiff))
        : Math.max(1, Math.round(rawCoolDiff));

  const styleMetrics = computeDecorationStyleMetrics(state.decorationPoints ?? 0);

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

  const investorTier = computeInvestorTier(state.totalAportes);
  const nextInvestorTier = getNextInvestorTier(investorTier.level);

  return {
    rawHashrateMhs,
    effectiveHashrateMhs,
    stakingHashMultiplier,
    zoneHashMultiplier,
    zoneHeatMultiplier,
    zonePowerCostMultiplier,
    harvestBoostActive,
    energyBoostActive,
    minigameBoostActive,
    thermalEfficiency,
    isOverheating,
    isPowerCut,
    coolingBalancePoints,
    shopDiscountPct: styleMetrics.discountPct,
    decorStyleTier: styleMetrics.tier,
    nextDecorStyleTier: styleMetrics.nextTier,
    decorStyleProgress: styleMetrics.progress,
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
    dailyP2PRentIncomeUsd,
    offlineHoursCap: BASE_OFFLINE_HOURS + state.offlineHoursLevel,
    leaderboardPoints: computeLeaderboardPoints(state),
    investorTier,
    nextInvestorTier,
    heatGenerationPerSec: adjustedHeatGen,
    coolingPowerPerSec,
    netTempDeltaPerSec,
    roomTier,
    nextLevelXp,
    currentLevelXpStart,
    levelProgress,
    nextUnlockLabel: getNextUnlockLabel(level),
  };
}

export interface StepSimulationResult {
  nextState: GameState;
  monthlyBillEvent?: {
    totalDueUsd: number;
    paidUsd: number;
    powerCutTriggered: boolean;
    paidViaAutoDebit: boolean;
  };
  autoReconnectedAmountUsd?: number;
  dailyRentIncomeUsd?: number;
  completedRepairHardwareIds: string[];
}

export function stepSimulation(
  state: GameState,
  deltaSec: number,
  nowMs: number = Date.now()
): StepSimulationResult {
  if (deltaSec <= 0) {
    return { nextState: state, completedRepairHardwareIds: [] };
  }

  // 1) Resolve completed repair jobs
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

  // Newly mined BTO accumulates in uncollectedBto for satisfying Harvest button + particles!
  const earnedBto = metrics.bitocoinsPerSec * deltaSec;
  const computedMh = metrics.effectiveHashrateMhs * deltaSec;

  let nextBillUsd = workingState.electricityBillUsd + metrics.electricityCostPerSecUsd * deltaSec;
  let nextOverdueUsd = workingState.overdueBillUsd;
  let nextUsd = workingState.usd;
  let nextTotalUsdEarned = workingState.totalUsdEarned;
  let nextTotalPowerPaid = workingState.totalPowerPaidUsd;
  let nextPowerCut = workingState.isPowerCut;
  let nextRentedProperties = workingState.rentedProperties;
  let nextCycleSec = workingState.billingCycleElapsedSec + deltaSec;
  let nextTotalDays = workingState.totalGameDaysElapsed;
  let monthlyBillEvent: StepSimulationResult['monthlyBillEvent'];
  let autoReconnectedAmountUsd: number | undefined;
  let dailyRentIncomeUsd: number | undefined;

  // Auto-pay power reconnect if Auto-Debit is active and player got enough virtual USD
  if (
    workingState.autoPayPowerUnlocked &&
    workingState.autoPayPowerEnabled &&
    nextPowerCut &&
    nextOverdueUsd > 0 &&
    nextUsd >= nextOverdueUsd
  ) {
    nextUsd -= nextOverdueUsd;
    nextTotalPowerPaid += nextOverdueUsd;
    autoReconnectedAmountUsd = nextOverdueUsd;
    nextOverdueUsd = 0;
    nextPowerCut = false;
  }

  // Daily clock tick (60s = 1 game day) -> credit P2P rental income from properties rented to other players
  const prevDayIndex = Math.floor(workingState.billingCycleElapsedSec / SECONDS_PER_GAME_DAY);
  const currDayIndex = Math.floor(nextCycleSec / SECONDS_PER_GAME_DAY);
  if (currDayIndex > prevDayIndex) {
    const daysPassed = currDayIndex - prevDayIndex;
    nextTotalDays += daysPassed;
    if (metrics.dailyP2PRentIncomeUsd > 0) {
      const income = metrics.dailyP2PRentIncomeUsd * daysPassed;
      nextUsd += income;
      nextTotalUsdEarned += income;
      dailyRentIncomeUsd = income;
    }
    if (nextRentedProperties.length > 0) {
      nextRentedProperties = nextRentedProperties.map((r) => ({
        ...r,
        daysRemaining: Math.max(0, r.daysRemaining - daysPassed),
      }));
    }
  }

  // Auto-debit current bill smoothly when enabled if player has virtual USD and bill > $5 (optional protection)
  if (
    workingState.autoPayPowerUnlocked &&
    workingState.autoPayPowerEnabled &&
    !nextPowerCut &&
    nextCycleSec >= BILLING_CYCLE_SECONDS - 1 &&
    nextBillUsd > 0 &&
    nextUsd >= nextBillUsd
  ) {
    // Handled cleanly in Day 30 below with paidViaAutoDebit flag
  }

  // Day 30 billing settlement
  if (nextCycleSec >= BILLING_CYCLE_SECONDS) {
    nextCycleSec = nextCycleSec % BILLING_CYCLE_SECONDS;
    const rentDue = nextRentedProperties.reduce((acc, r) => acc + r.monthlyRentUsd, 0);
    const totalDueUsd = nextBillUsd + rentDue + nextOverdueUsd;
    const hasAutoPay = workingState.autoPayPowerUnlocked && workingState.autoPayPowerEnabled;

    if (totalDueUsd > 0.01) {
      if (nextUsd >= totalDueUsd) {
        nextUsd -= totalDueUsd;
        nextTotalPowerPaid += totalDueUsd;
        nextBillUsd = 0;
        nextOverdueUsd = 0;
        nextPowerCut = false;
        nextRentedProperties = nextRentedProperties.map((r) => ({
          ...r,
          daysRemaining: BILLING_CYCLE_DAYS,
        }));
        monthlyBillEvent = {
          totalDueUsd,
          paidUsd: totalDueUsd,
          powerCutTriggered: false,
          paidViaAutoDebit: hasAutoPay,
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
          paidViaAutoDebit: hasAutoPay,
        };
      }
    }
  }

  let nextTemp = workingState.temperature + metrics.netTempDeltaPerSec * deltaSec;
  nextTemp = Math.min(MAX_TEMP_C, Math.max(AMBIENT_TEMP_C, nextTemp));

  const xpGain = Math.max(0, earnedBto * 0.16);
  const nextXp = workingState.xp + xpGain;
  const nextLevel = computeLevelFromXp(nextXp);

  return {
    completedRepairHardwareIds,
    monthlyBillEvent,
    autoReconnectedAmountUsd,
    dailyRentIncomeUsd,
    nextState: {
      ...workingState,
      uncollectedBto: workingState.uncollectedBto + earnedBto,
      usd: nextUsd,
      totalBitocoinsEarned: workingState.totalBitocoinsEarned + earnedBto,
      totalUsdEarned: nextTotalUsdEarned,
      totalPowerPaidUsd: nextTotalPowerPaid,
      electricityBillUsd: nextBillUsd,
      overdueBillUsd: nextOverdueUsd,
      billingCycleElapsedSec: nextCycleSec,
      totalGameDaysElapsed: nextTotalDays,
      isPowerCut: nextPowerCut,
      rentedProperties: nextRentedProperties,
      totalHashesComputed: workingState.totalHashesComputed + computedMh,
      temperature: nextTemp,
      xp: nextXp,
      level: nextLevel,
    },
  };
}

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

/**
 * Offline progress uses the player's dynamic offlineHoursCap (2h base + 1h per Shop upgrade).
 */
export function applyOfflineProgress(
  state: GameState,
  nowMs: number = Date.now()
): { nextState: GameState; summary: OfflineEarningsSummary | null } {
  const rawElapsedSec = Math.floor((nowMs - state.lastSavedAt) / 1000);
  if (rawElapsedSec < 25 || state.isPowerCut) {
    return { nextState: state, summary: null };
  }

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

  const cappedHours = BASE_OFFLINE_HOURS + (state.offlineHoursLevel ?? 0);
  const maxOfflineSec = cappedHours * 3600;
  const effectiveOfflineSec = Math.min(rawElapsedSec, maxOfflineSec);

  const metrics = computeGameMetrics(
    { ...state, brokenHardware: nextBroken, activeRepairs: remainingRepairs, temperature: AMBIENT_TEMP_C },
    nowMs
  );

  const OFFLINE_EFFICIENCY = 0.65;
  const hashesComputedMhs = metrics.effectiveHashrateMhs * effectiveOfflineSec * OFFLINE_EFFICIENCY;
  const earnedBitocoins = hashesComputedMhs * BTO_PER_MH_PER_SEC;
  const electricityAccruedUsd =
    metrics.electricityCostPerSecUsd * Math.min(effectiveOfflineSec, BILLING_CYCLE_SECONDS) * 0.5;

  const completedStakesCount = state.activeStakes.filter((s) => s.unlocksAt <= nowMs).length;
  const nextXp = state.xp + earnedBitocoins * 0.1;

  const nextState: GameState = {
    ...state,
    uncollectedBto: state.uncollectedBto + earnedBitocoins,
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
      cappedHours,
      earnedBitocoins,
      electricityAccruedUsd,
      hashesComputedMhs,
      completedStakesCount,
      completedRepairsCount,
    },
  };
}
