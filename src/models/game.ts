export type RigSpriteKey =
  | 'rig_pc_gamer'
  | 'rig_gpu_starter'
  | 'rig_gpu_pro'
  | 'rig_asic_rack'
  | 'rig_asic_cluster'
  | 'rig_quantum_cryo';

export type MainNavTab = 'farm' | 'map' | 'market' | 'shop' | 'minigames';

export type MinigameType = 'circuit_repair' | 'mining_puzzle' | 'pixel_arcade';

export type DecorAnimationStyle =
  | 'sway'
  | 'water'
  | 'neon_pulse'
  | 'terminal_blink'
  | 'float_glow';

export interface DecorationStyleTier {
  level: number;
  name: string;
  minPoints: number;
  discountPct: number;
  accentColor: string;
}

export type RoomTierId = 'gamer_room' | 'tech_garage' | 'mining_warehouse' | 'cryo_datacenter';

export type MapZoneId =
  | 'suburbio_inicial'
  | 'valle_frio'
  | 'parque_industrial'
  | 'distrito_central';

export type PropertyKind = 'casa' | 'local' | 'deposito';

export type MarketRegime = 'BULL' | 'MOON' | 'NEUTRAL' | 'BEAR' | 'CRASH';

export type PositionSide = 'LONG' | 'SHORT';
export type LeverageOption = 2 | 5 | 10 | 20;

export type LeaderboardCategory = 'points' | 'usd' | 'bto' | 'level';

export type RewardedAdKind = 'cool' | 'harvest_boost' | 'extra_energy';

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

/**
 * Investor tier & Top Inversores ranking models (Google Play compliant:
 * displays "Nivel de Inversor" / "Aporte Total" rather than real-money wagering terms).
 */
export interface InvestorTierDef {
  level: number;
  name: string;
  badgeCode: string;
  minAporteTotal: number;
  accentColor: string;
  bgColor: string;
  perkLabel: string;
}

export interface InvestorRankingEntry {
  uid: string;
  name: string;
  totalAportes: number;
  nivelInversor: number;
  badgeLabel: string;
  exclusiveSkinId?: string;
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

export interface MapZoneDef {
  id: MapZoneId;
  name: string;
  shortName: string;
  unlockLevel: number;
  pinX: number; // % left on city_map.png
  pinY: number; // % top on city_map.png
  districtMapPath: string; // Top-down aerial pixel art map for Level 2 zoom
  accentColor: string;
  pros: string[];
  contras: string[];
  /** Modifiers applied when player operates properties in this zone */
  heatMultiplier: number; // < 1 cooler, > 1 hotter
  powerCostMultiplier: number; // < 1 cheaper electricity, > 1 costlier
  hashMultiplier: number; // > 1 bonus fiber hash speed
}

export interface PropertyDef {
  id: string;
  zoneId: MapZoneId;
  kind: PropertyKind;
  name: string;
  description: string;
  spritePath: string;
  /** Lot center coordinates (%) inside the Level 2 zoomed aerial district map */
  lotX: number;
  lotY: number;
  energyCapacityKw: number;
  extraMachineSlots: number;
  buyCostUsd: number;
  rentCostUsd: number; // 30-day monthly rent in Virtual USD
  p2pDailyRentIncomeUsd: number; // Income per game day if rented out to another player
}

export interface OwnedProperty {
  id: string;
  defId: string;
  zoneId: MapZoneId;
  acquiredAt: number;
  /** 'mining' expands your own farm; 'rented_out' earns daily Virtual USD rent from another player */
  usage: 'mining' | 'rented_out';
  tenantName?: string;
}

export interface ActivePropertyRental {
  id: string;
  defId: string;
  zoneId: MapZoneId;
  landlordName: string;
  startedAt: number;
  daysRemaining: number;
  monthlyRentUsd: number;
}

export interface P2PPropertyListing {
  id: string;
  defId: string;
  zoneId: MapZoneId;
  sellerName: string;
  listingType: 'buy' | 'rent';
  priceUsd: number;
  discountPct: number;
}

export interface DailyGoalItem {
  id: 'harvest_bto' | 'trade_ops' | 'upgrade_infra';
  title: string;
  target: number;
  progress: number;
  rewardUsd: number;
  rewardXp: number;
  claimed: boolean;
}

export interface DailyGoalsState {
  dateKey: string; // YYYY-MM-DD
  goals: DailyGoalItem[];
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
  /** Virtual USD cost (0 if exclusively unlocked via Top Investor rank/tier) */
  costUsd: number;
  /** Optional minimum Investor Level required or Top Rank badge unlock */
  minInvestorLevel?: number;
  exclusiveTopRank?: number;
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

export type IapProductKind = 'remove_ads' | 'autopay_power' | 'offline_hour' | 'usd_pack';

export interface IapPackageDef {
  sku: string;
  kind: IapProductKind;
  name: string;
  description: string;
  priceUsd: number;
  priceLabel: string;
  /** Virtual USD credited upon server-validated purchase */
  rewardUsd: number;
  rewardCryoCharges: number;
  removesAds?: boolean;
  unlocksAutoPay?: boolean;
  addsOfflineHours?: number;
  badge?: string;
}

export interface CosmeticDef {
  id: string;
  name: string;
  description: string;
  imagePath: string;
  costUsd: number;
  slot:
    | 'wall_left'
    | 'wall_right'
    | 'shelf_left'
    | 'shelf_right'
    | 'floor_left'
    | 'floor_right'
    | 'center_left'
    | 'center_right';
  animationStyle: DecorAnimationStyle;
  pointsOnTap: number;
  minigameType?: MinigameType;
  minigameLabel?: string;
}

export interface GameState {
  version: number;
  playerId: string;
  playerName: string;
  bitocoins: number;
  /** Newly mined BTO ready to be harvested with particle effects in the Farm tab */
  uncollectedBto: number;
  /** Unified Virtual USD balance (server-protected in Firestore) */
  usd: number;
  totalBitocoinsEarned: number;
  totalUsdEarned: number;
  /** Cumulative validated IAP contributions (server-only write in Firestore) */
  totalAportes: number;
  /** Derived Investor Level (0..6, server-only write in Firestore) */
  nivelInversor: number;
  /** Accumulated style points from interacting with 2.5D decorations & minigames */
  decorationPoints: number;
  /** Temporary +50% mining bonus from completing interactive decor minigames */
  minigameBoostUntil: number;
  totalPowerPaidUsd: number;
  electricityBillUsd: number;
  overdueBillUsd: number;
  billingCycleElapsedSec: number;
  totalGameDaysElapsed: number;
  isPowerCut: boolean;
  /** Option A IAP: removes forced banner & interstitial ads (keeps optional rewarded videos) */
  adsRemoved: boolean;
  /** Option B IAP: unlocks automatic electricity bill debit using Virtual USD */
  autoPayPowerUnlocked: boolean;
  autoPayPowerEnabled: boolean;
  /** Option C IAP / Virtual USD upgrade: tiered +1h offline mining cap (base 2h + offlineHoursLevel) */
  offlineHoursLevel: number;
  /** Optional rewarded video temporary boosts (timestamps in ms) */
  harvestBoostUntil: number;
  energyBoostUntil: number;
  cryoCharges: number;
  xp: number;
  level: number;
  tradingScore: number;
  temperature: number;
  ownedHardware: Record<string, number>;
  brokenHardware: Record<string, number>;
  thermalStress: Record<string, number>;
  activeRepairs: RepairJob[];
  hardwareUpgrades: Record<string, number>;
  ownedCooling: Record<string, number>;
  /** Real estate portfolio across the 4 map zones */
  ownedProperties: OwnedProperty[];
  rentedProperties: ActivePropertyRental[];
  p2pListings: P2PPropertyListing[];
  dailyGoals: DailyGoalsState;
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
  zoneHashMultiplier: number;
  zoneHeatMultiplier: number;
  zonePowerCostMultiplier: number;
  harvestBoostActive: boolean;
  energyBoostActive: boolean;
  minigameBoostActive: boolean;
  thermalEfficiency: number;
  isOverheating: boolean;
  isPowerCut: boolean;
  /** Signed dynamic thermal balance (e.g. -5 deficit, +2 surplus) shown in minimalist Top HUD */
  coolingBalancePoints: number;
  /** Progressive automatic shop discount percentage (0%..25%) from Decoration Style Points */
  shopDiscountPct: number;
  decorStyleTier: DecorationStyleTier;
  nextDecorStyleTier: DecorationStyleTier | null;
  decorStyleProgress: number;
  bitocoinsPerSec: number;
  estimatedUsdPerSec: number;
  netProfitUsdPerSec: number;
  totalPowerWatts: number;
  electricityCostPerSecUsd: number;
  billingDay: number;
  dayProgress: number;
  monthProgress: number;
  totalMachinesOwned: number;
  totalBrokenMachines: number;
  activeSitesCount: number;
  maxTotalMachineSlots: number;
  maxUnitsPerHardwareType: number;
  monthlyRentDueUsd: number;
  dailyP2PRentIncomeUsd: number;
  offlineHoursCap: number;
  leaderboardPoints: number;
  investorTier: InvestorTierDef;
  nextInvestorTier: InvestorTierDef | null;
  heatGenerationPerSec: number;
  coolingPowerPerSec: number;
  netTempDeltaPerSec: number;
  roomTier: RoomTierDef;
  nextLevelXp: number;
  currentLevelXpStart: number;
  levelProgress: number;
  nextUnlockLabel: string;
}

export interface OfflineEarningsSummary {
  elapsedSeconds: number;
  cappedHours: number;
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
  /** Server-validated contribution value recorded in totalAportes */
  validatedAporte?: number;
  errorMessage?: string;
}
