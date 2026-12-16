import { applyOfflineProgress, createInitialGameState, SAVE_VERSION } from '../engine/miningEngine';
import { createInitialMarketState } from '../engine/marketEngine';
import type { GameState, OfflineEarningsSummary } from '../models/game';
import type { IPersistenceService } from './contracts';

const SAVE_STORAGE_KEY = 'bitogranja_save_v2';

/**
 * Automatic localStorage persistence with schema normalization & offline calculation.
 */
export class LocalStoragePersistenceService implements IPersistenceService {
  public readonly backendName = 'LocalStorage (Firestore Ready)';

  public async loadState(
    userId: string
  ): Promise<{ state: GameState; offlineSummary: OfflineEarningsSummary | null }> {
    try {
      const raw = localStorage.getItem(SAVE_STORAGE_KEY);
      if (!raw) {
        const fresh = createInitialGameState(userId);
        await this.saveState(fresh);
        return { state: fresh, offlineSummary: null };
      }

      const parsed = JSON.parse(raw) as Partial<GameState>;
      const base = createInitialGameState(userId);
      const merged: GameState = {
        ...base,
        ...parsed,
        version: SAVE_VERSION,
        playerId: parsed.playerId || userId,
        usd: typeof parsed.usd === 'number' && Number.isFinite(parsed.usd) ? parsed.usd : base.usd,
        electricityBillUsd:
          typeof parsed.electricityBillUsd === 'number' && Number.isFinite(parsed.electricityBillUsd)
            ? parsed.electricityBillUsd
            : 0,
        isPowerCut: Boolean(parsed.isPowerCut),
        adsRemoved: Boolean(parsed.adsRemoved),
        ownedHardware: { ...base.ownedHardware, ...(parsed.ownedHardware ?? {}) },
        hardwareUpgrades: { ...(parsed.hardwareUpgrades ?? {}) },
        ownedCooling: { ...(parsed.ownedCooling ?? {}) },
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

/**
 * Blueprint adapter for Cloud Firestore + Cloud Functions server-side validation.
 * Replaces localStorage transparently by implementing IPersistenceService.
 */
export class FirestorePersistenceAdapter implements IPersistenceService {
  public readonly backendName = 'CloudFirestore';

  public async loadState(
    _userId: string
  ): Promise<{ state: GameState; offlineSummary: OfflineEarningsSummary | null }> {
    throw new Error('FirestorePersistenceAdapter requiere configurar Firebase Firestore.');
  }

  public async saveState(_state: GameState): Promise<void> {
    // await setDoc(doc(db, 'farms', state.playerId), { ...state, lastSavedAt: serverTimestamp() }, { merge: true });
  }

  public async resetState(userId: string): Promise<GameState> {
    return createInitialGameState(userId);
  }
}
