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

export interface LeveragedPosition {
  id: string;
  side: PositionSide;
  leverage: LeverageOption;
  marginUsd: number;
  entryPrice: number;
  liquidationPrice: number;
  openedAt: number;
}

export interface MarketState {
  priceUsd: number;
  previousPriceUsd: number;
  regime: MarketRegime;
  ticksRemainingInRegime: number;
  headline: string;
  history: number[]; // Recent BTO/USD price samples (up to 36)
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
  tapCoolBonus: number;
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
  bitocoins: number;
  usd: number;
  totalBitocoinsEarned: number;
  totalUsdEarned: number;
  totalPowerPaidUsd: number;
  electricityBillUsd: number;
  isPowerCut: boolean;
  adsRemoved: boolean;
  neonGems: number;
  cryoCharges: number;
  xp: number;
  level: number;
  temperature: number;
  ownedHardware: Record<string, number>;
  hardwareUpgrades: Record<string, number>;
  ownedCooling: Record<string, number>;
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
  maxUnpaidBillUsd: number;
  billRatio: number;
  heatGenerationPerSec: number;
  coolingPowerPerSec: number;
  netTempDeltaPerSec: number;
  tapCoolPower: number;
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
