import type {
  AuthUser,
  BillingPurchaseResult,
  GameState,
  IapPackageDef,
  LeaderboardCategory,
  LeaderboardEntry,
  OfflineEarningsSummary,
} from '../models/game';

/**
 * Decoupled service contracts designed for seamless migration from local storage /
 * simulated adapters to Firebase Auth, Cloud Firestore (with server-side offline
 * validation & global leaderboards), Google Play Billing, and AdMob Rewarded Video on Android.
 */

export interface IAuthService {
  readonly providerName: string;
  getCurrentUser(): Promise<AuthUser>;
  signInAnonymously(): Promise<AuthUser>;
  signOut(): Promise<void>;
}

export interface IPersistenceService {
  readonly backendName: string;
  loadState(userId: string): Promise<{ state: GameState; offlineSummary: OfflineEarningsSummary | null }>;
  saveState(state: GameState): Promise<void>;
  resetState(userId: string): Promise<GameState>;
}

export interface IBillingService {
  readonly providerName: string;
  getAvailableProducts(): Promise<IapPackageDef[]>;
  purchaseProduct(sku: string): Promise<BillingPurchaseResult>;
  restorePurchases(): Promise<string[]>;
}

export interface IRewardedAdService {
  readonly providerName: string;
  isAdReady(): boolean;
  showRewardedVideo(
    kind: 'cool' | 'harvest_boost' | 'extra_energy',
    onProgress?: (remainingSec: number) => void
  ): Promise<boolean>;
}

export interface ILeaderboardService {
  readonly providerName: string;
  getRankings(
    category: LeaderboardCategory,
    currentUserEntry: LeaderboardEntry
  ): Promise<{ entries: LeaderboardEntry[]; currentUserRank: number }>;
}
