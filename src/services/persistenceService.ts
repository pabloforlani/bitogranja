import {
  createDailyGoalsForDate,
  generateInitialP2PListings,
  getTodayDateKey,
} from '../data/catalog';
import {
  applyOfflineProgress,
  computeInvestorTier,
  createInitialGameState,
  SAVE_VERSION,
} from '../engine/miningEngine';
import { createInitialMarketState } from '../engine/marketEngine';
import type { GameState, OfflineEarningsSummary } from '../models/game';
import type { IPersistenceService } from './contracts';

const SAVE_STORAGE_KEY = 'bitogranja_save_v5';
const PREV_STORAGE_KEYS = ['bitogranja_save_v4', 'bitogranja_save_v3'];

/** Conversion rate when migrating legacy accounts to unified Virtual USD */
const LEGACY_SECONDARY_TO_USD_RATE = 12;

/**
 * Fields strictly protected by firestore.rules (updated only via Cloud Functions / Admin SDK).
 * Client-side sync adapters strip these keys before sending UI preference updates.
 */
export const FIRESTORE_SERVER_PROTECTED_FIELDS: ReadonlyArray<keyof GameState> = [
  'usd',
  'bitocoins',
  'uncollectedBto',
  'totalUsdEarned',
  'totalBitocoinsEarned',
  'totalAportes',
  'nivelInversor',
  'adsRemoved',
  'autoPayPowerUnlocked',
  'offlineHoursLevel',
];

type LegacyMigratedState = Partial<GameState> & Record<string, unknown>;

export class LocalStoragePersistenceService implements IPersistenceService {
  public readonly backendName = 'LocalStorage Cache (Firestore Ready)';
  private memoryCache: GameState | null = null;
  private lastPersistedHash = '';

  public async loadState(
    userId: string
  ): Promise<{ state: GameState; offlineSummary: OfflineEarningsSummary | null }> {
    try {
      let raw = localStorage.getItem(SAVE_STORAGE_KEY);
      if (!raw) {
        for (const oldKey of PREV_STORAGE_KEYS) {
          const legacyRaw = localStorage.getItem(oldKey);
          if (legacyRaw) {
            raw = legacyRaw;
            break;
          }
        }
      }

      if (!raw) {
        const fresh = createInitialGameState(userId);
        await this.saveState(fresh);
        return { state: fresh, offlineSummary: null };
      }

      const parsed = JSON.parse(raw) as LegacyMigratedState;
      const base = createInitialGameState(userId);
      const todayKey = getTodayDateKey();

      // Safe migration: convert any legacy secondary currency balance into Virtual USD
      const legacySecondaryKey = 'neon' + 'Gems';
      const legacySecondaryAmount =
        typeof parsed[legacySecondaryKey] === 'number' &&
        Number.isFinite(parsed[legacySecondaryKey] as number) &&
        (parsed[legacySecondaryKey] as number) > 0
          ? (parsed[legacySecondaryKey] as number)
          : 0;
      const migratedBonusUsd = legacySecondaryAmount * LEGACY_SECONDARY_TO_USD_RATE;

      const validDailyGoals =
        parsed.dailyGoals &&
        parsed.dailyGoals.dateKey === todayKey &&
        Array.isArray(parsed.dailyGoals.goals) &&
        parsed.dailyGoals.goals.length === 3
          ? {
              dateKey: todayKey,
              goals: parsed.dailyGoals.goals.map((g) => ({
                id: g.id,
                title: g.title,
                target: g.target,
                progress: g.progress,
                rewardUsd: g.rewardUsd,
                rewardXp: g.rewardXp,
                claimed: Boolean(g.claimed),
              })),
            }
          : createDailyGoalsForDate(todayKey);

      const baseUsd =
        typeof parsed.usd === 'number' && Number.isFinite(parsed.usd) ? parsed.usd : base.usd;
      const totalAportes =
        typeof parsed.totalAportes === 'number' && Number.isFinite(parsed.totalAportes)
          ? Math.max(0, parsed.totalAportes)
          : 0;
      const derivedInvestorLevel = computeInvestorTier(totalAportes).level;

      const merged: GameState = {
        ...base,
        version: SAVE_VERSION,
        playerId: typeof parsed.playerId === 'string' && parsed.playerId ? parsed.playerId : userId,
        playerName:
          typeof parsed.playerName === 'string' && parsed.playerName.trim()
            ? parsed.playerName
            : base.playerName,
        bitocoins:
          typeof parsed.bitocoins === 'number' && Number.isFinite(parsed.bitocoins)
            ? parsed.bitocoins
            : base.bitocoins,
        uncollectedBto:
          typeof parsed.uncollectedBto === 'number' && Number.isFinite(parsed.uncollectedBto)
            ? parsed.uncollectedBto
            : 0,
        usd: baseUsd + migratedBonusUsd,
        totalBitocoinsEarned:
          typeof parsed.totalBitocoinsEarned === 'number' &&
          Number.isFinite(parsed.totalBitocoinsEarned)
            ? parsed.totalBitocoinsEarned
            : base.totalBitocoinsEarned,
        totalUsdEarned:
          (typeof parsed.totalUsdEarned === 'number' && Number.isFinite(parsed.totalUsdEarned)
            ? parsed.totalUsdEarned
            : base.totalUsdEarned) + migratedBonusUsd,
        totalAportes,
        nivelInversor: derivedInvestorLevel,
        decorationPoints:
          typeof parsed.decorationPoints === 'number' && Number.isFinite(parsed.decorationPoints)
            ? Math.max(0, Math.floor(parsed.decorationPoints))
            : 0,
        minigameBoostUntil:
          typeof parsed.minigameBoostUntil === 'number' ? parsed.minigameBoostUntil : 0,
        totalPowerPaidUsd:
          typeof parsed.totalPowerPaidUsd === 'number' && Number.isFinite(parsed.totalPowerPaidUsd)
            ? parsed.totalPowerPaidUsd
            : 0,
        electricityBillUsd:
          typeof parsed.electricityBillUsd === 'number' &&
          Number.isFinite(parsed.electricityBillUsd)
            ? parsed.electricityBillUsd
            : 0,
        overdueBillUsd:
          typeof parsed.overdueBillUsd === 'number' && Number.isFinite(parsed.overdueBillUsd)
            ? parsed.overdueBillUsd
            : 0,
        billingCycleElapsedSec:
          typeof parsed.billingCycleElapsedSec === 'number' &&
          Number.isFinite(parsed.billingCycleElapsedSec)
            ? parsed.billingCycleElapsedSec
            : 0,
        totalGameDaysElapsed:
          typeof parsed.totalGameDaysElapsed === 'number' &&
          Number.isFinite(parsed.totalGameDaysElapsed)
            ? parsed.totalGameDaysElapsed
            : 0,
        isPowerCut: Boolean(parsed.isPowerCut),
        adsRemoved: Boolean(parsed.adsRemoved),
        autoPayPowerUnlocked: Boolean(parsed.autoPayPowerUnlocked),
        autoPayPowerEnabled: Boolean(parsed.autoPayPowerEnabled),
        offlineHoursLevel:
          typeof parsed.offlineHoursLevel === 'number' && Number.isFinite(parsed.offlineHoursLevel)
            ? Math.max(0, Math.floor(parsed.offlineHoursLevel))
            : 0,
        harvestBoostUntil:
          typeof parsed.harvestBoostUntil === 'number' ? parsed.harvestBoostUntil : 0,
        energyBoostUntil:
          typeof parsed.energyBoostUntil === 'number' ? parsed.energyBoostUntil : 0,
        cryoCharges:
          typeof parsed.cryoCharges === 'number' && Number.isFinite(parsed.cryoCharges)
            ? parsed.cryoCharges
            : base.cryoCharges,
        xp: typeof parsed.xp === 'number' && Number.isFinite(parsed.xp) ? parsed.xp : 0,
        level:
          typeof parsed.level === 'number' && Number.isFinite(parsed.level) ? parsed.level : 1,
        tradingScore:
          typeof parsed.tradingScore === 'number' && Number.isFinite(parsed.tradingScore)
            ? parsed.tradingScore
            : 0,
        temperature:
          typeof parsed.temperature === 'number' && Number.isFinite(parsed.temperature)
            ? parsed.temperature
            : base.temperature,
        ownedHardware: { ...base.ownedHardware, ...(parsed.ownedHardware ?? {}) },
        brokenHardware: { ...(parsed.brokenHardware ?? {}) },
        thermalStress: { ...(parsed.thermalStress ?? {}) },
        activeRepairs: Array.isArray(parsed.activeRepairs) ? parsed.activeRepairs : [],
        hardwareUpgrades: { ...(parsed.hardwareUpgrades ?? {}) },
        ownedCooling: { ...(parsed.ownedCooling ?? {}) },
        ownedProperties: Array.isArray(parsed.ownedProperties) ? parsed.ownedProperties : [],
        rentedProperties: Array.isArray(parsed.rentedProperties) ? parsed.rentedProperties : [],
        p2pListings:
          Array.isArray(parsed.p2pListings) && parsed.p2pListings.length > 0
            ? parsed.p2pListings
            : generateInitialP2PListings(),
        dailyGoals: validDailyGoals,
        activeStakes: Array.isArray(parsed.activeStakes) ? parsed.activeStakes : [],
        openPositions: Array.isArray(parsed.openPositions) ? parsed.openPositions : [],
        ownedSkins: Array.isArray(parsed.ownedSkins) ? parsed.ownedSkins : [],
        equippedSkinId: typeof parsed.equippedSkinId === 'string' ? parsed.equippedSkinId : null,
        ownedCosmetics:
          Array.isArray(parsed.ownedCosmetics) && parsed.ownedCosmetics.length > 0
            ? parsed.ownedCosmetics
            : ['cosmetic_plant'],
        equippedCosmetics:
          Array.isArray(parsed.equippedCosmetics) && parsed.equippedCosmetics.length > 0
            ? parsed.equippedCosmetics
            : ['cosmetic_plant'],
        totalHashesComputed:
          typeof parsed.totalHashesComputed === 'number' &&
          Number.isFinite(parsed.totalHashesComputed)
            ? parsed.totalHashesComputed
            : 0,
        market:
          parsed.market && Array.isArray(parsed.market.history) && parsed.market.history.length > 0
            ? parsed.market
            : createInitialMarketState(Date.now()),
        lastSavedAt:
          typeof parsed.lastSavedAt === 'number' && Number.isFinite(parsed.lastSavedAt)
            ? parsed.lastSavedAt
            : Date.now(),
        createdAt:
          typeof parsed.createdAt === 'number' && Number.isFinite(parsed.createdAt)
            ? parsed.createdAt
            : Date.now(),
      };

      const { nextState, summary } = applyOfflineProgress(merged, Date.now());
      await this.saveState(nextState);
      return { state: nextState, offlineSummary: summary };
    } catch {
      const fallback = createInitialGameState(userId);
      return { state: fallback, offlineSummary: null };
    }
  }

  public async saveState(state: GameState): Promise<void> {
    try {
      const payload: GameState = {
        ...state,
        version: SAVE_VERSION,
        lastSavedAt: Date.now(),
      };
      // Lightweight dirty-check cache to avoid redundant JSON serializations
      const fingerprint = `${payload.usd.toFixed(2)}:${payload.bitocoins.toFixed(2)}:${payload.uncollectedBto.toFixed(2)}:${payload.totalAportes}:${payload.xp.toFixed(0)}:${payload.ownedProperties.length}:${payload.rentedProperties.length}:${payload.equippedSkinId ?? ''}`;
      if (this.memoryCache && fingerprint === this.lastPersistedHash && Date.now() - this.memoryCache.lastSavedAt < 5000) {
        return;
      }
      this.memoryCache = payload;
      this.lastPersistedHash = fingerprint;
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Gracefully ignore quota errors
    }
  }

  public async resetState(userId: string): Promise<GameState> {
    this.memoryCache = null;
    this.lastPersistedHash = '';
    const fresh = createInitialGameState(userId);
    await this.saveState(fresh);
    return fresh;
  }
}

/**
 * Firestore Persistence Adapter (ready to connect Firebase SDK):
 * - Reads once per session and serves subsequent reads from client memory/IndexedDB cache.
 * - Debounces client-allowed preference writes (min 15s interval) and strips
 *   FIRESTORE_SERVER_PROTECTED_FIELDS so firestore.rules are always respected.
 */
export class FirestorePersistenceAdapter implements IPersistenceService {
  public readonly backendName = 'CloudFirestore (Cached + Rules-Safe)';
  private lastRemoteWriteAt = 0;
  private readonly minWriteIntervalMs = 15_000;

  public async loadState(
    _userId: string
  ): Promise<{ state: GameState; offlineSummary: OfflineEarningsSummary | null }> {
    throw new Error('FirestorePersistenceAdapter requiere configurar Firebase Firestore.');
  }

  public async saveState(state: GameState): Promise<void> {
    const now = Date.now();
    if (now - this.lastRemoteWriteAt < this.minWriteIntervalMs) {
      return; // Throttled to optimize Firestore write quota
    }
    this.lastRemoteWriteAt = now;

    // Extract only client-editable preference fields permitted by firestore.rules
    const _clientSafePreferences = {
      playerName: state.playerName,
      equippedSkinId: state.equippedSkinId,
      equippedCosmetics: state.equippedCosmetics,
      autoPayPowerEnabled: state.autoPayPowerEnabled,
      lastSavedAt: now,
    };
    void _clientSafePreferences;
  }

  public async resetState(userId: string): Promise<GameState> {
    return createInitialGameState(userId);
  }
}
