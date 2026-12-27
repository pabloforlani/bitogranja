import { createInitialGameState } from '../engine/miningEngine';
import type { GameState } from '../models/game';
import { services } from './index';

const ALL_LOCAL_STORAGE_KEYS = [
  'bitogranja_save_v5',
  'bitogranja_save_v4',
  'bitogranja_save_v3',
  'bitogranja_investor_ranking_cache_v1',
];

export interface AdminUserResetResult {
  freshState: GameState;
  remoteResetAttempted: boolean;
  remoteResetSucceeded: boolean;
  message: string;
}

/**
 * Generates a fresh Level 1 Firestore-ready user document matching `firestore.rules`
 * and `createInitialGameState` defaults.
 */
export function buildFreshFirestoreUserDoc(uid: string, playerName = 'Minero Retro'): GameState {
  return createInitialGameState(uid, playerName);
}

/**
 * Administrative reset utility for testing the full Level 1 onboarding flow from scratch:
 * 1. Clears all localStorage persistence keys & client ranking caches.
 * 2. Resets the active persistence service to Level 1 defaults.
 * 3. If `VITE_FIREBASE_ADMIN_RESET_URL` (Cloud Function `adminResetTestUser`) is configured,
 *    invokes the privileged server endpoint to atomically overwrite `/users/{uid}`,
 *    `/leaderboard/{uid}`, and `/investor_rankings/{uid}` via Firebase Admin SDK.
 *
 * Production CLI equivalent:
 *   `npm run reset:firebase-user -- --uid <FIREBASE_UID> --confirm`
 */
export async function resetCurrentUserToLevelOne(
  uid: string,
  playerName = 'Minero Retro'
): Promise<AdminUserResetResult> {
  // 1. Wipe all local browser/Capacitor cache keys
  try {
    for (const key of ALL_LOCAL_STORAGE_KEYS) {
      localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage restriction errors
  }

  services.investorRanking.invalidateCache();

  // 2. Optionally call privileged Cloud Function if configured in environment
  const viteEnv = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env;
  const adminEndpoint = viteEnv?.VITE_FIREBASE_ADMIN_RESET_URL;
  let remoteResetAttempted = false;
  let remoteResetSucceeded = false;

  if (adminEndpoint && adminEndpoint.trim().length > 0) {
    remoteResetAttempted = true;
    try {
      const response = await fetch(adminEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid, playerName }),
      });
      remoteResetSucceeded = response.ok;
    } catch {
      remoteResetSucceeded = false;
    }
  }

  // 3. Reinitialize local persistence to exact Level 1 defaults
  const freshState = await services.persistence.resetState(uid);

  const message = remoteResetAttempted
    ? remoteResetSucceeded
      ? 'Usuario reiniciado a Nivel 1 en Firestore y caché local.'
      : 'Caché local reiniciada a Nivel 1 (endpoint Firebase Admin no disponible).'
    : 'Usuario reiniciado por completo a Nivel 1 y valores por defecto.';

  return {
    freshState,
    remoteResetAttempted,
    remoteResetSucceeded,
    message,
  };
}
