export type RigSpriteKey =
  | 'rig_pc_gamer'
  | 'rig_gpu_starter'
  | 'rig_gpu_pro'
  | 'rig_asic_rack'
  | 'rig_asic_cluster'
  | 'rig_quantum_cryo';

export type RoomTierId = 'gamer_room' | 'tech_garage' | 'mining_warehouse' | 'cryo_datacenter';

export type MarketRegime = 'BULL' | 'MOON' | 'NEUTRAL' | 'BEAR' | 'CRASH';

export type PositionSide = 'LONG' | 'SHORT';
export type LeverageOption = 2 | 5 | 10 | 20;

export type LeaderboardCategory = 'points' | 'usd' | 'bto' | 'level';

export interface LeaderboardEntry {
  uid: string;
  name: string;
  usd: number;
  bto: number;
  level: number;
  points: number;
  tradingScore: number;
  isCurrentUser?: boolean;
}

export interface LeveragedPosition {
  id: string;
  side: PositionSide;
  leverage: LeverageOption;
  marginUsd: number;
  entryPrice: number;
  liquidationPrice: number;
  openedAt: number;
}

export interface RepairJob {
  id: string;
  hardwareId: string;
  startedAt: number;
  finishesAt: number;
  costUsd: number;
}

export interface FarmSiteDef {
  id: string;
  name: string;
  description: string;
  extraMachineSlots: number;
  buyCostUsd: number;
  rentCostUsd: number; // Monthly (30 game days) rent in USD
  unlockLevel: number;
}

export interface ActiveSiteRental {
  id: string;
  siteDefId: string;
  startedAt: number;
  daysRemaining: number; // Counts down 30 -> 0 (1 min = 1 day)
  monthlyRentUsd: number;
}

export interface MarketState {
  priceUsd: number;
  previousPriceUsd: number;
  regime: MarketRegime;
  ticksRemainingInRegime: number;
  headline: string;
  history: number[];
  sessionHigh: number;
  sessionLow: number;
  lastUpdatedAt: number;
}

export interface RoomTierDef {
  id: RoomTierId;
  name: string;
  subtitle: string;
  minLevel: number;
  backgroundPath: string;
  accentColor: string;
}

export interface RoomSkinDef {
  id: string;
  name: string;
  themeTag: string;
  description: string;
  backgroundPath: string;
  accentColor: string;
  costGems: number;
}

export interface HardwareItemDef {
  id: string;
  name: string;
  description: string;
  spriteKey: RigSpriteKey;
  spritePath: string;
  baseHashrateMhs: number;
  baseHeatPerSec: number;
  powerWatts: number;
  baseCostUsd: number;
  costMultiplier: number;
  unlockLevel: number;
  xpPerPurchase: number;
}

export interface CoolingItemDef {
  id: string;
  name: string;
  description: string;
  iconPath: string;
  coolingPerSec: number;
  powerWatts: number;
  baseCostUsd: number;
  costMultiplier: number;
  unlockLevel: number;
  xpPerPurchase: number;
}

export interface StakingPoolDef {
  id: string;
  name: string;
  description: string;
  durationSec: number;
  interestRate: number;
  hashMultiplier: number;
  minAmountBto: number;
  badgeColor: string;
}

export interface ActiveStake {
  id: string;
  poolId: string;
  principalBto: number;
  rewardBto: number;
  hashMultiplier: number;
  startedAt: number;
  unlocksAt: number;
}

export type IapProductKind = 'remove_ads' | 'gems' | 'capital';

export interface IapPackageDef {
  sku: string;
  kind: IapProductKind;
  name: string;
  description: string;
  priceUsd: number;
  priceLabel: string;
  rewardUsd: number;
  rewardGems: number;
  rewardCryoCharges: number;
  removesAds?: boolean;
  badge?: string;
}

export interface CosmeticDef {
  id: string;
  name: string;
  description: string;
  imagePath: string;
  costGems: number;
  costUsd: number;
  slot: 'wall_left' | 'wall_right' | 'shelf_left' | 'shelf_right' | 'floor_left' | 'floor_right';
}

export interface GameState {
  version: number;
  playerId: string;
  playerName: string;
  bitocoins: number;
  usd: number;
  totalBitocoinsEarned: number;
  totalUsdEarned: number;
  totalPowerPaidUsd: number;
  /** Accumulated electricity consumption during current 30-day billing cycle */
  electricityBillUsd: number;
  /** Unpaid overdue electricity bill from a past 30-day cycle (causes power cut until paid) */
  overdueBillUsd: number;
  /** Seconds elapsed inside current 30-day billing cycle (60s = 1 game day, 1800s = 30 days) */
  billingCycleElapsedSec: number;
  totalGameDaysElapsed: number;
  isPowerCut: boolean;
  adsRemoved: boolean;
  neonGems: number;
  cryoCharges: number;
  xp: number;
  level: number;
  /** Cumulative trading performance points (increases on winning trades, decreases on losses/liquidations) */
  tradingScore: number;
  temperature: number;
  ownedHardware: Record<string, number>;
  /** Broken units per hardwareId (broken machines do not mine until repaired) */
  brokenHardware: Record<string, number>;
  /** Cumulative overheat exposure stress per hardwareId (increases break chance on repeated overheating) */
  thermalStress: Record<string, number>;
  /** Active timed repair jobs */
  activeRepairs: RepairJob[];
  hardwareUpgrades: Record<string, number>;
  ownedCooling: Record<string, number>;
  /** Permanently purchased extra farm sites (siteDefId -> quantity owned) */
  ownedSites: Record<string, number>;
  /** Active 30-day rented farm sites */
  rentedSites: ActiveSiteRental[];
  activeStakes: ActiveStake[];
  openPositions: LeveragedPosition[];
  ownedSkins: string[];
  equippedSkinId: string | null;
  ownedCosmetics: string[];
  equippedCosmetics: string[];
  totalHashesComputed: number;
  market: MarketState;
  lastSavedAt: number;
  createdAt: number;
}

export interface GameMetrics {
  rawHashrateMhs: number;
  effectiveHashrateMhs: number;
  stakingHashMultiplier: number;
  thermalEfficiency: number;
  isOverheating: boolean;
  isPowerCut: boolean;
  bitocoinsPerSec: number;
  estimatedUsdPerSec: number;
  netProfitUsdPerSec: number;
  totalPowerWatts: number;
  electricityCostPerSecUsd: number;
  /** Current day in 30-day billing cycle (1..30) */
  billingDay: number;
  /** Progress inside current day (0..1) */
  dayProgress: number;
  /** Progress inside 30-day month (0..1) */
  monthProgress: number;
  /** Total machines currently installed across all hardware types */
  totalMachinesOwned: number;
  /** Total broken machines waiting for repair or currently repairing */
  totalBrokenMachines: number;
  /** Active farm sites count (1 base room + ownedSites + active rentedSites) */
  activeSitesCount: number;
  /** Maximum total machine slots across all active sites */
  maxTotalMachineSlots: number;
  /** Maximum units allowed per hardware type (10 per active site) */
  maxUnitsPerHardwareType: number;
  /** Projected monthly rent across active rented sites */
  monthlyRentDueUsd: number;
  /** Combined Leaderboard Points (USD + BTO + Level + Trading Score) */
  leaderboardPoints: number;
  heatGenerationPerSec: number;
  coolingPowerPerSec: number;
  netTempDeltaPerSec: number;
  roomTier: RoomTierDef;
  nextLevelXp: number;
  currentLevelXpStart: number;
  levelProgress: number;
}

export interface OfflineEarningsSummary {
  elapsedSeconds: number;
  earnedBitocoins: number;
  electricityAccruedUsd: number;
  hashesComputedMhs: number;
  completedStakesCount: number;
  completedRepairsCount: number;
}

export interface AuthUser {
  uid: string;
  displayName: string;
  provider: 'local_guest' | 'firebase_anonymous' | 'google_play_games';
  isAnonymous: boolean;
}

export interface BillingPurchaseResult {
  success: boolean;
  sku: string;
  transactionId?: string;
  errorMessage?: string;
}
