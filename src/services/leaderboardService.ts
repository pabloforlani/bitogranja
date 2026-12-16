import type { LeaderboardCategory, LeaderboardEntry } from '../models/game';
import type { ILeaderboardService } from './contracts';

/**
 * Competitive baseline miners (ready to be replaced by live Firestore `leaderboard` collection).
 * Spans beginner -> industrial whale tiers so players actively climb ranks from minute 1.
 */
const SIMULATED_RIVALS: LeaderboardEntry[] = [
  { uid: 'npc_01', name: 'Satoshi_16bit', usd: 920000, bto: 145000, level: 24, tradingScore: 42000, points: 618000 },
  { uid: 'npc_02', name: 'CyberGaucho', usd: 410000, bto: 88000, level: 19, tradingScore: 28500, points: 305400 },
  { uid: 'npc_03', name: 'NeonWhale_AR', usd: 185000, bto: 41200, level: 16, tradingScore: 14200, points: 142500 },
  { uid: 'npc_04', name: 'CryoMiner99', usd: 74000, bto: 19500, level: 13, tradingScore: 6800, points: 61800 },
  { uid: 'npc_05', name: 'ShortKing_20x', usd: 31500, bto: 4200, level: 10, tradingScore: 19400, points: 41100 },
  { uid: 'npc_06', name: 'RigMaster_BA', usd: 14800, bto: 6100, level: 9, tradingScore: 3100, points: 17200 },
  { uid: 'npc_07', name: 'PixelHash_0x', usd: 5400, bto: 2800, level: 7, tradingScore: 1200, points: 7900 },
  { uid: 'npc_08', name: 'Overclock_Fede', usd: 1950, bto: 980, level: 5, tradingScore: 540, points: 3650 },
  { uid: 'npc_09', name: 'HODL_Lucia', usd: 620, bto: 410, level: 4, tradingScore: 280, points: 1920 },
  { uid: 'npc_10', name: 'GPU_Novato', usd: 190, bto: 95, level: 2, tradingScore: 60, points: 790 },
  { uid: 'npc_11', name: 'SinLuz_404', usd: 48, bto: 32, level: 1, tradingScore: -120, points: 210 },
];

function metricValue(entry: LeaderboardEntry, category: LeaderboardCategory): number {
  switch (category) {
    case 'usd':
      return entry.usd;
    case 'bto':
      return entry.bto;
    case 'level':
      return entry.level;
    case 'points':
    default:
      return entry.points;
  }
}

export class LocalLeaderboardService implements ILeaderboardService {
  public readonly providerName = 'LocalLeaderboard (Firestore Ready)';

  public async getRankings(
    category: LeaderboardCategory,
    currentUserEntry: LeaderboardEntry
  ): Promise<{ entries: LeaderboardEntry[]; currentUserRank: number }> {
    const combined: LeaderboardEntry[] = [
      ...SIMULATED_RIVALS,
      { ...currentUserEntry, isCurrentUser: true },
    ];

    combined.sort((a, b) => metricValue(b, category) - metricValue(a, category));

    const rankIdx = combined.findIndex((e) => e.isCurrentUser);
    return {
      entries: combined,
      currentUserRank: rankIdx >= 0 ? rankIdx + 1 : combined.length,
    };
  }
}
