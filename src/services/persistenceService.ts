import { applyOfflineProgress, createInitialGameState, SAVE_VERSION } from '../engine/miningEngine';
import type { GameState, OfflineEarningsSummary } from '../models/game';
import type { IPersistenceService } from './contracts';

const SAVE_STORAGE_KEY = 'vitogranja_save_v1';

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
        ownedHardware: { ...base.ownedHardware, ...(parsed.ownedHardware ?? {}) },
        hardwareUpgrades: { ...(parsed.hardwareUpgrades ?? {}) },
        ownedCooling: { ...(parsed.ownedCooling ?? {}) },
        activeRentals: Array.isArray(parsed.activeRentals) ? parsed.activeRentals : [],
        activeStakes: Array.isArray(parsed.activeStakes) ? parsed.activeStakes : [],
        ownedCosmetics: Array.isArray(parsed.ownedCosmetics) ? parsed.ownedCosmetics : [],
        equippedCosmetics: Array.isArray(parsed.equippedCosmetics) ? parsed.equippedCosmetics : [],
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
    // Future implementation:
    // 1. Call HTTPS Callable Cloud Function `syncOfflineProgress(userId)`
    // 2. Validate server timestamp delta vs `doc(db, 'farms', userId)`
    // 3. Return authoritative GameState + OfflineEarningsSummary
    throw new Error('FirestorePersistenceAdapter requiere configurar Firebase Firestore.');
  }

  public async saveState(_state: GameState): Promise<void> {
    // await setDoc(doc(db, 'farms', state.playerId), { ...state, lastSavedAt: serverTimestamp() }, { merge: true });
  }

  public async resetState(userId: string): Promise<GameState> {
    return createInitialGameState(userId);
  }
}
