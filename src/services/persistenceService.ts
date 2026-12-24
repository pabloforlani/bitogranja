import {
  createDailyGoalsForDate,
  generateInitialP2PListings,
  getTodayDateKey,
} from '../data/catalog';
import { applyOfflineProgress, createInitialGameState, SAVE_VERSION } from '../engine/miningEngine';
import { createInitialMarketState } from '../engine/marketEngine';
import type { GameState, OfflineEarningsSummary } from '../models/game';
import type { IPersistenceService } from './contracts';

const SAVE_STORAGE_KEY = 'bitogranja_save_v4';
const PREV_STORAGE_KEY = 'bitogranja_save_v3';

export class LocalStoragePersistenceService implements IPersistenceService {
  public readonly backendName = 'LocalStorage (Firestore Ready)';

  public async loadState(
    userId: string
  ): Promise<{ state: GameState; offlineSummary: OfflineEarningsSummary | null }> {
    try {
      const raw = localStorage.getItem(SAVE_STORAGE_KEY) ?? localStorage.getItem(PREV_STORAGE_KEY);
      if (!raw) {
        const fresh = createInitialGameState(userId);
        await this.saveState(fresh);
        return { state: fresh, offlineSummary: null };
      }

      const parsed = JSON.parse(raw) as Partial<GameState>;
      const base = createInitialGameState(userId);
      const todayKey = getTodayDateKey();
      const validDailyGoals =
        parsed.dailyGoals &&
        parsed.dailyGoals.dateKey === todayKey &&
        Array.isArray(parsed.dailyGoals.goals) &&
        parsed.dailyGoals.goals.length === 3
          ? parsed.dailyGoals
          : createDailyGoalsForDate(todayKey);

      const merged: GameState = {
        ...base,
        ...parsed,
        version: SAVE_VERSION,
        playerId: parsed.playerId || userId,
        playerName:
          typeof parsed.playerName === 'string' && parsed.playerName.trim()
            ? parsed.playerName
            : base.playerName,
        uncollectedBto:
          typeof parsed.uncollectedBto === 'number' && Number.isFinite(parsed.uncollectedBto)
            ? parsed.uncollectedBto
            : 0,
        usd: typeof parsed.usd === 'number' && Number.isFinite(parsed.usd) ? parsed.usd : base.usd,
        electricityBillUsd:
          typeof parsed.electricityBillUsd === 'number' && Number.isFinite(parsed.electricityBillUsd)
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
        tradingScore:
          typeof parsed.tradingScore === 'number' && Number.isFinite(parsed.tradingScore)
            ? parsed.tradingScore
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
        ownedCosmetics: Array.isArray(parsed.ownedCosmetics) ? parsed.ownedCosmetics : [],
        equippedCosmetics: Array.isArray(parsed.equippedCosmetics) ? parsed.equippedCosmetics : [],
        market:
          parsed.market && Array.isArray(parsed.market.history) && parsed.market.history.length > 0
            ? parsed.market
            : createInitialMarketState(Date.now()),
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
        lastSavedAt: Date.now(),
      };
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Gracefully ignore quota errors
    }
  }

  public async resetState(userId: string): Promise<GameState> {
    const fresh = createInitialGameState(userId);
    await this.saveState(fresh);
    return fresh;
  }
}

export class FirestorePersistenceAdapter implements IPersistenceService {
  public readonly backendName = 'CloudFirestore';

  public async loadState(
    _userId: string
  ): Promise<{ state: GameState; offlineSummary: OfflineEarningsSummary | null }> {
    throw new Error('FirestorePersistenceAdapter requiere configurar Firebase Firestore.');
  }

  public async saveState(_state: GameState): Promise<void> {
    // Firestore sync hook
  }

  public async resetState(userId: string): Promise<GameState> {
    return createInitialGameState(userId);
  }
}
