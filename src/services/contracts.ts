import type {
  AuthUser,
  BillingPurchaseResult,
  GameState,
  IapPackageDef,
  InvestorRankingEntry,
  LeaderboardCategory,
  LeaderboardEntry,
  OfflineEarningsSummary,
} from '../models/game';

/**
 * Decoupled service contracts designed for seamless migration from local storage /
 * simulated adapters to Firebase Auth, Cloud Firestore (with client-side TTL cache
 * and server-side Cloud Functions validation), Google Play Billing, and AdMob on Android.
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
  showInterstitial(placementLabel?: string): Promise<boolean>;
}

export interface ILeaderboardService {
  readonly providerName: string;
  getRankings(
    category: LeaderboardCategory,
    currentUserEntry: LeaderboardEntry
  ): Promise<{ entries: LeaderboardEntry[]; currentUserRank: number }>;
}

export interface InvestorRankingResult {
  entries: InvestorRankingEntry[];
  currentUserRank: number;
  fromCache: boolean;
  cachedAt: number;
}

export interface IInvestorRankingService {
  readonly providerName: string;
  getInvestorRankings(
    currentUser: { uid: string; name: string; totalAportes: number; nivelInversor: number },
    forceRefresh?: boolean
  ): Promise<InvestorRankingResult>;
  invalidateCache(): void;
}
