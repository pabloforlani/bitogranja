export type RigSpriteKey =
  | 'rig_gpu_starter'
  | 'rig_gpu_pro'
  | 'rig_asic_rack'
  | 'rig_quantum_cryo'
  | 'rig_asic_rental';

export type RoomTierId = 'gamer_room' | 'tech_garage' | 'mining_warehouse' | 'cryo_datacenter';

export interface RoomTierDef {
  id: RoomTierId;
  name: string;
  subtitle: string;
  minLevel: number;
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
  baseCostBto: number;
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
  baseCostBto: number;
  costMultiplier: number;
  unlockLevel: number;
  xpPerPurchase: number;
}

export interface AsicRentalDef {
  id: string;
  name: string;
  description: string;
  spritePath: string;
  hashrateMhs: number;
  heatPerSec: number;
  durationSec: number; // 24 hours = 86400
  costBto: number;
  dailyLimit: number;
  unlockLevel: number;
}

export interface ActiveAsicRental {
  instanceId: string;
  defId: string;
  startedAt: number;
  expiresAt: number;
}

export interface StakingPoolDef {
  id: string;
  name: string;
  description: string;
  durationSec: number;
  interestRate: number; // e.g., 0.12 = +12% return on principal
  hashMultiplier: number; // e.g., 1.20 = +20% global hash bonus while locked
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
  rewardBto: number;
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
  costBto: number;
  slot: 'wall_left' | 'wall_right' | 'shelf_left' | 'shelf_right' | 'floor_left' | 'floor_right';
}

export interface GameState {
  version: number;
  playerId: string;
  bitocoins: number;
  totalBitocoinsEarned: number;
  neonGems: number;
  cryoCharges: number;
  xp: number;
  level: number;
  temperature: number; // 25°C ambient up to 100°C
  ownedHardware: Record<string, number>; // id -> quantity
  hardwareUpgrades: Record<string, number>; // id -> upgrade level (0+)
  ownedCooling: Record<string, number>; // id -> quantity
  activeRentals: ActiveAsicRental[];
  dailyRentalUsage: {
    dateKey: string; // YYYY-MM-DD
    counts: Record<string, number>; // rentalId -> used today
  };
  activeStakes: ActiveStake[];
  ownedCosmetics: string[];
  equippedCosmetics: string[];
  totalHashesComputed: number; // in MH
  lastSavedAt: number;
  createdAt: number;
}

export interface GameMetrics {
  rawHashrateMhs: number;
  effectiveHashrateMhs: number;
  stakingHashMultiplier: number;
  thermalEfficiency: number; // 1.0 normal, drops below 1.0 when > 80°C
  isOverheating: boolean;
  bitocoinsPerSec: number;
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
