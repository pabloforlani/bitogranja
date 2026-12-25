import { computeInvestorTier } from '../engine/miningEngine';
import type { InvestorRankingEntry } from '../models/game';
import type { IInvestorRankingService, InvestorRankingResult } from './contracts';

const INVESTOR_CACHE_KEY = 'bitogranja_investor_ranking_cache_v1';
const INVESTOR_CACHE_TTL_MS = 5 * 60 * 1000; // 5 min client cache to minimize Firestore reads

/**
 * Simulated Firestore `/investor_rankings` snapshot representing server-validated
 * `totalAportes` and `nivelInversor` (written exclusively by Cloud Function
 * `verifyPlayBillingPurchase` in production).
 */
const BASELINE_INVESTORS: Array<{
  uid: string;
  name: string;
  totalAportes: number;
  exclusiveSkinId?: string;
}> = [
  { uid: 'inv_01', name: 'Satoshi_16bit', totalAportes: 148.5, exclusiveSkinId: 'skin_investor_citadel' },
  { uid: 'inv_02', name: 'CyberGaucho', totalAportes: 76.2, exclusiveSkinId: 'skin_investor_citadel' },
  { uid: 'inv_03', name: 'NeonWhale_AR', totalAportes: 42.9, exclusiveSkinId: 'skin_investor_citadel' },
  { uid: 'inv_04', name: 'CryoMiner99', totalAportes: 26.4 },
  { uid: 'inv_05', name: 'RigMaster_BA', totalAportes: 14.9 },
  { uid: 'inv_06', name: 'HODL_Lucia', totalAportes: 8.5 },
  { uid: 'inv_07', name: 'Overclock_Fede', totalAportes: 4.49 },
  { uid: 'inv_08', name: 'PixelHash_0x', totalAportes: 2.49 },
  { uid: 'inv_09', name: 'BitPionero_PY', totalAportes: 1.49 },
  { uid: 'inv_10', name: 'HashNorte_CL', totalAportes: 0.5 },
];

interface CachedSnapshot {
  cachedAt: number;
  remoteEntries: InvestorRankingEntry[];
}

function buildBaselineEntries(): InvestorRankingEntry[] {
  return BASELINE_INVESTORS.map((item) => {
    const tier = computeInvestorTier(item.totalAportes);
    return {
      uid: item.uid,
      name: item.name,
      totalAportes: item.totalAportes,
      nivelInversor: tier.level,
      badgeLabel: tier.badgeCode,
      exclusiveSkinId: item.exclusiveSkinId,
    };
  });
}

/**
 * Client-cached Investor Ranking service.
 * Avoids redundant Firestore collection queries on mobile by caching remote
 * rankings in memory + localStorage for 5 minutes and merging the local user's
 * latest validated contribution immediately.
 */
export class CachedInvestorRankingService implements IInvestorRankingService {
  public readonly providerName = 'CachedFirestoreInvestorRanking (TTL 5m)';

  private memoryCache: CachedSnapshot | null = null;

  private readCache(): CachedSnapshot | null {
    const now = Date.now();
    if (this.memoryCache && now - this.memoryCache.cachedAt < INVESTOR_CACHE_TTL_MS) {
      return this.memoryCache;
    }
    try {
      const raw = localStorage.getItem(INVESTOR_CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as CachedSnapshot;
      if (
        parsed &&
        typeof parsed.cachedAt === 'number' &&
        Array.isArray(parsed.remoteEntries) &&
        now - parsed.cachedAt < INVESTOR_CACHE_TTL_MS
      ) {
        this.memoryCache = parsed;
        return parsed;
      }
    } catch {
      // Ignore corrupt cache
    }
    return null;
  }

  private writeCache(snapshot: CachedSnapshot): void {
    this.memoryCache = snapshot;
    try {
      localStorage.setItem(INVESTOR_CACHE_KEY, JSON.stringify(snapshot));
    } catch {
      // Ignore storage quota errors
    }
  }

  public invalidateCache(): void {
    this.memoryCache = null;
    try {
      localStorage.removeItem(INVESTOR_CACHE_KEY);
    } catch {
      // Ignore
    }
  }

  public async getInvestorRankings(
    currentUser: { uid: string; name: string; totalAportes: number; nivelInversor: number },
    forceRefresh = false
  ): Promise<InvestorRankingResult> {
    let snapshot = forceRefresh ? null : this.readCache();
    let fromCache = true;

    if (!snapshot) {
      fromCache = false;
      // In production: single paginated Firestore query `investor_rankings` orderBy('totalAportes', 'desc').limit(25)
      snapshot = {
        cachedAt: Date.now(),
        remoteEntries: buildBaselineEntries(),
      };
      this.writeCache(snapshot);
    }

    const userTier = computeInvestorTier(currentUser.totalAportes);
    const userEntry: InvestorRankingEntry = {
      uid: currentUser.uid,
      name: currentUser.name,
      totalAportes: Number(currentUser.totalAportes.toFixed(2)),
      nivelInversor: userTier.level,
      badgeLabel: userTier.badgeCode,
      exclusiveSkinId: userTier.level >= 3 ? 'skin_investor_citadel' : undefined,
      isCurrentUser: true,
    };

    const filteredRemote = snapshot.remoteEntries.filter((e) => e.uid !== currentUser.uid);
    const combined = [...filteredRemote, userEntry].sort((a, b) => {
      if (b.totalAportes !== a.totalAportes) return b.totalAportes - a.totalAportes;
      return (b.isCurrentUser ? 1 : 0) - (a.isCurrentUser ? 1 : 0);
    });

    const rankIdx = combined.findIndex((e) => e.isCurrentUser);
    return {
      entries: combined,
      currentUserRank: rankIdx >= 0 ? rankIdx + 1 : combined.length,
      fromCache,
      cachedAt: snapshot.cachedAt,
    };
  }
}
