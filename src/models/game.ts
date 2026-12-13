export type RigSpriteKey =
  | 'rig_pc_gamer'
  | 'rig_gpu_starter'
  | 'rig_gpu_pro'
  | 'rig_asic_rack'
  | 'rig_asic_cluster'
  | 'rig_quantum_cryo';

export type RoomTierId = 'gamer_room' | 'tech_garage' | 'mining_warehouse' | 'cryo_datacenter';

export type MarketRegime = 'BULL' | 'MOON' | 'NEUTRAL' | 'BEAR' | 'CRASH';

export interface MarketState {
  priceUsd: number;
  previousPriceUsd: number;
  regime: MarketRegime;
  ticksRemainingInRegime: number;
  headline: string;
  history: number[]; // Recent BTO/USD price samples (up to 40)
  sessionHigh: number;
  sessionLow: number;
  lastUpdatedAt: number;
}

export interface RoomTierDef {
  id: RoomTierId;
  name: string;
  subtitle: string;
  minLevel: number;
  maxUnpaidBillUsd: number; // Credit limit before power gets cut off
  backgroundPath: string;
  accentColor: string;
}

export interface HardwareItemDef {
  id: string;
  name: string;
  description: string;
  spriteKey: RigSpriteKey;
  spritePath: string;
  baseHashrateMhs: number; // Base MH/s per unit
  baseHeatPerSec: number; // Heat units contributed per second
  powerWatts: number; // Power draw per unit in Watts
  baseCostUsd: number; // Purchased in USD!
  costMultiplier: number;
  unlockLevel: number;
  xpPerPurchase: number;
}

export interface CoolingItemDef {
  id: string;
  name: string;
  description: string;
  iconPath: string;
  coolingPerSec: number; // Reduces heat/s
  tapCoolBonus: number; // Extra °C cooled per manual tap
  powerWatts: number; // Cooling fan/chiller electricity draw in Watts
  baseCostUsd: number; // Purchased in USD!
  costMultiplier: number;
  unlockLevel: number;
  xpPerPurchase: number;
}

export interface StakingPoolDef {
  id: string;
  name: string;
  description: string;
  durationSec: number;
  interestRate: number; // e.g., 0.12 = +12% return on principal
  hashMultiplier: number; // e.g., 1.15 = +15% global hash bonus while locked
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

export interface IapPackageDef {
  sku: string;
  name: string;
  description: string;
  priceUsd: number;
  priceLabel: string;
  rewardUsd: number;
  rewardGems: number;
  rewardCryoCharges: number;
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
  bitocoins: number;
  usd: number;
  totalBitocoinsEarned: number;
  totalUsdEarned: number;
  totalPowerPaidUsd: number;
  electricityBillUsd: number;
  isPowerCut: boolean;
  neonGems: number;
  cryoCharges: number;
  xp: number;
  level: number;
  temperature: number; // 28°C ambient up to 100°C
  ownedHardware: Record<string, number>; // id -> quantity
  hardwareUpgrades: Record<string, number>; // id -> upgrade level (0+)
  ownedCooling: Record<string, number>; // id -> quantity
  activeStakes: ActiveStake[];
  ownedCosmetics: string[];
  equippedCosmetics: string[];
  totalHashesComputed: number; // in MH
  market: MarketState;
  lastSavedAt: number;
  createdAt: number;
}

export interface GameMetrics {
  rawHashrateMhs: number;
  effectiveHashrateMhs: number;
  stakingHashMultiplier: number;
  thermalEfficiency: number; // 1.0 normal, drops below 1.0 when > 80°C
  isOverheating: boolean;
  isPowerCut: boolean;
  bitocoinsPerSec: number;
  estimatedUsdPerSec: number;
  netProfitUsdPerSec: number;
  totalPowerWatts: number;
  electricityCostPerSecUsd: number;
  maxUnpaidBillUsd: number;
  billRatio: number; // 0..1
  heatGenerationPerSec: number;
  coolingPowerPerSec: number;
  netTempDeltaPerSec: number;
  tapCoolPower: number;
  roomTier: RoomTierDef;
  nextLevelXp: number;
  currentLevelXpStart: number;
  levelProgress: number; // 0..1
}

export interface OfflineEarningsSummary {
  elapsedSeconds: number;
  earnedBitocoins: number;
  electricityAccruedUsd: number;
  hashesComputedMhs: number;
  completedStakesCount: number;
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
