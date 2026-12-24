import type {
  CoolingItemDef,
  CosmeticDef,
  DailyGoalsState,
  HardwareItemDef,
  IapPackageDef,
  MapZoneDef,
  P2PPropertyListing,
  PropertyDef,
  RoomSkinDef,
  RoomTierDef,
  StakingPoolDef,
} from '../models/game';

export const BTO_PER_MH_PER_SEC = 0.00055;
export const ELECTRICITY_USD_PER_KW_PER_SEC = 0.0115;

/** 1 real minute = 1 game day; electricity bill is charged every 30 game days */
export const SECONDS_PER_GAME_DAY = 60;
export const BILLING_CYCLE_DAYS = 30;
export const BILLING_CYCLE_SECONDS = SECONDS_PER_GAME_DAY * BILLING_CYCLE_DAYS;

/** Hard limits per site & per hardware type */
export const BASE_SITE_MACHINE_SLOTS = 10;
export const MAX_MACHINES_PER_TYPE_PER_SITE = 10;
export const MAX_BIOS_UPGRADES_PER_TYPE = 10;

/** Offline mining base cap (2h) + tiered +1h Google Play Billing upgrades up to 24h */
export const BASE_OFFLINE_HOURS = 2;
export const MAX_OFFLINE_HOURS_LEVEL = 22; // 2h + 22h = 24h max

export const AMBIENT_TEMP_C = 28;
export const OVERHEAT_THRESHOLD_C = 80;
export const MAX_TEMP_C = 100;

/** Interstitial ad cooldown when switching between Map <-> Market tabs (3 minutes) */
export const MAP_MARKET_INTERSTITIAL_COOLDOWN_MS = 180_000;

export const ROOM_TIERS: RoomTierDef[] = [
  {
    id: 'gamer_room',
    name: 'Habitación Gamer',
    subtitle: 'Nivel 1–5 · Sede Inicial',
    minLevel: 1,
    backgroundPath: './assets/backgrounds/bg_tier1_gamer.png',
    accentColor: '#12d6f5',
  },
  {
    id: 'tech_garage',
    name: 'Sótano Tech',
    subtitle: 'Nivel 6–11 · Taller de Rigs',
    minLevel: 6,
    backgroundPath: './assets/backgrounds/bg_tier2_garage.png',
    accentColor: '#24f58c',
  },
  {
    id: 'mining_warehouse',
    name: 'Nave de Minado',
    subtitle: 'Nivel 12–17 · Escala Industrial',
    minLevel: 12,
    backgroundPath: './assets/backgrounds/bg_tier3_warehouse.png',
    accentColor: '#f5aa14',
  },
  {
    id: 'cryo_datacenter',
    name: 'Granja Cryo-Industrial',
    subtitle: 'Nivel 18+ · Megacentro de Datos',
    minLevel: 18,
    backgroundPath: './assets/backgrounds/bg_tier4_datacenter.png',
    accentColor: '#99f6ff',
  },
];

/**
 * 4 Interactive Real-Estate Map Zones with distinct pros, cons, and level unlocks.
 */
export const MAP_ZONES_CATALOG: MapZoneDef[] = [
  {
    id: 'suburbio_inicial',
    name: 'Suburbio Inicial',
    shortName: 'SUBURBIO',
    unlockLevel: 1,
    pinX: 25,
    pinY: 75,
    accentColor: '#24f58c',
    pros: ['Propiedades accesibles para empezar', 'Sin penalización de calor ni tarifa'],
    contras: ['Capacidad moderada por inmueble', 'Sin bonificación de hashrate'],
    heatMultiplier: 1.0,
    powerCostMultiplier: 1.0,
    hashMultiplier: 1.0,
  },
  {
    id: 'valle_frio',
    name: 'Valle Frío',
    shortName: 'VALLE FRÍO',
    unlockLevel: 5,
    pinX: 24,
    pinY: 30,
    accentColor: '#99f6ff',
    pros: ['Clima helado natural (-28% calor en rigs)', 'Menor riesgo de rotura térmica'],
    contras: ['Tarifa eléctrica +12% por zona serrana', 'Inmuebles más caros que el suburbio'],
    heatMultiplier: 0.72,
    powerCostMultiplier: 1.12,
    hashMultiplier: 1.0,
  },
  {
    id: 'parque_industrial',
    name: 'Parque Industrial',
    shortName: 'INDUSTRIAL',
    unlockLevel: 10,
    pinX: 74,
    pinY: 73,
    accentColor: '#f5aa14',
    pros: ['Energía industrial subsidiada (-28% luz)', 'Grandes depósitos de alta capacidad'],
    contras: ['Ambiente caluroso (+16% calor en rigs)', 'Exige buena refrigeración instalada'],
    heatMultiplier: 1.16,
    powerCostMultiplier: 0.72,
    hashMultiplier: 1.02,
  },
  {
    id: 'distrito_central',
    name: 'Distrito Central',
    shortName: 'CENTRAL',
    unlockLevel: 15,
    pinX: 74,
    pinY: 28,
    accentColor: '#ff33c4',
    pros: ['Fibra óptica directa (+15% Hashrate global)', 'Altísima renta al alquilar a jugadores'],
    contras: ['Tarifa eléctrica premium (+22% luz)', 'Inversión inmobiliaria muy alta'],
    heatMultiplier: 1.04,
    powerCostMultiplier: 1.22,
    hashMultiplier: 1.15,
  },
];

/**
 * Houses, shops/locales, and warehouses across the 4 zones.
 */
export const PROPERTIES_CATALOG: PropertyDef[] = [
  {
    id: 'prop_casa_suburbio',
    zoneId: 'suburbio_inicial',
    kind: 'casa',
    name: 'Casa Suburbana',
    description: 'Vivienda con garage adaptado para tus primeros rigs adicionales.',
    extraMachineSlots: 6,
    buyCostUsd: 750,
    rentCostUsd: 160,
    p2pDailyRentIncomeUsd: 14,
  },
  {
    id: 'prop_deposito_suburbio',
    zoneId: 'suburbio_inicial',
    kind: 'deposito',
    name: 'Depósito Barrial',
    description: 'Galpón chico con tablero reforzado para expandir la granja inicial.',
    extraMachineSlots: 10,
    buyCostUsd: 1850,
    rentCostUsd: 380,
    p2pDailyRentIncomeUsd: 32,
  },
  {
    id: 'prop_casa_alpina',
    zoneId: 'valle_frio',
    kind: 'casa',
    name: 'Casa Alpina Térmica',
    description: 'Construcción de montaña con ventilación natural bajo cero.',
    extraMachineSlots: 10,
    buyCostUsd: 6800,
    rentCostUsd: 1350,
    p2pDailyRentIncomeUsd: 115,
  },
  {
    id: 'prop_deposito_frio',
    zoneId: 'valle_frio',
    kind: 'deposito',
    name: 'Depósito Criogénico',
    description: 'Bodega fría ideal para racks overclockeados sin sufrir calor.',
    extraMachineSlots: 14,
    buyCostUsd: 15500,
    rentCostUsd: 2950,
    p2pDailyRentIncomeUsd: 260,
  },
  {
    id: 'prop_local_industrial',
    zoneId: 'parque_industrial',
    kind: 'local',
    name: 'Local Eléctrico 380V',
    description: 'Local técnico con medidor industrial y tarifa reducida.',
    extraMachineSlots: 14,
    buyCostUsd: 38000,
    rentCostUsd: 7200,
    p2pDailyRentIncomeUsd: 620,
  },
  {
    id: 'prop_nave_industrial',
    zoneId: 'parque_industrial',
    kind: 'deposito',
    name: 'Nave Logística Minera',
    description: 'Gran depósito industrial para clústers ASIC con luz barata.',
    extraMachineSlots: 20,
    buyCostUsd: 92000,
    rentCostUsd: 17500,
    p2pDailyRentIncomeUsd: 1450,
  },
  {
    id: 'prop_local_central',
    zoneId: 'distrito_central',
    kind: 'local',
    name: 'Local Tech Fibra 10G',
    description: 'Oficina tecnológica en el centro con latencia cero.',
    extraMachineSlots: 18,
    buyCostUsd: 225000,
    rentCostUsd: 41000,
    p2pDailyRentIncomeUsd: 3400,
  },
  {
    id: 'prop_torre_central',
    zoneId: 'distrito_central',
    kind: 'deposito',
    name: 'Torre Data Center',
    description: 'Piso completo en rascacielos neón para megagranjas TH/s.',
    extraMachineSlots: 24,
    buyCostUsd: 610000,
    rentCostUsd: 110000,
    p2pDailyRentIncomeUsd: 8900,
  },
];

export const P2P_TRADER_NAMES = [
  'CyberGaucho',
  'NeonWhale_AR',
  'RigMaster_BA',
  'CryoMiner99',
  'HODL_Lucia',
  'Overclock_Fede',
  'PixelHash_0x',
];

export function generateInitialP2PListings(): P2PPropertyListing[] {
  return [
    {
      id: 'p2p_1',
      defId: 'prop_casa_suburbio',
      zoneId: 'suburbio_inicial',
      sellerName: 'HODL_Lucia',
      listingType: 'buy',
      priceUsd: 660,
      discountPct: 12,
    },
    {
      id: 'p2p_2',
      defId: 'prop_deposito_suburbio',
      zoneId: 'suburbio_inicial',
      sellerName: 'Overclock_Fede',
      listingType: 'rent',
      priceUsd: 330,
      discountPct: 13,
    },
    {
      id: 'p2p_3',
      defId: 'prop_casa_alpina',
      zoneId: 'valle_frio',
      sellerName: 'CryoMiner99',
      listingType: 'buy',
      priceUsd: 5980,
      discountPct: 12,
    },
    {
      id: 'p2p_4',
      defId: 'prop_local_industrial',
      zoneId: 'parque_industrial',
      sellerName: 'RigMaster_BA',
      listingType: 'rent',
      priceUsd: 6200,
      discountPct: 14,
    },
    {
      id: 'p2p_5',
      defId: 'prop_local_central',
      zoneId: 'distrito_central',
      sellerName: 'NeonWhale_AR',
      listingType: 'buy',
      priceUsd: 198000,
      discountPct: 12,
    },
  ];
}

export function getTodayDateKey(nowMs: number = Date.now()): string {
  const d = new Date(nowMs);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function createDailyGoalsForDate(dateKey: string = getTodayDateKey()): DailyGoalsState {
  return {
    dateKey,
    goals: [
      {
        id: 'harvest_bto',
        title: 'Cosechar 10 BTO en Granja',
        target: 10,
        progress: 0,
        rewardUsd: 45,
        rewardXp: 55,
        rewardGems: 5,
        claimed: false,
      },
      {
        id: 'trade_ops',
        title: 'Realizar 2 operaciones en Mercado',
        target: 2,
        progress: 0,
        rewardUsd: 65,
        rewardXp: 70,
        rewardGems: 8,
        claimed: false,
      },
      {
        id: 'upgrade_infra',
        title: 'Comprar/mejorar 1 equipo o inmueble',
        target: 1,
        progress: 0,
        rewardUsd: 90,
        rewardXp: 95,
        rewardGems: 10,
        claimed: false,
      },
    ],
  };
}

export const ROOM_SKINS_CATALOG: RoomSkinDef[] = [
  {
    id: 'skin_cyber_tokyo',
    name: 'Cyber Tokio 2099',
    themeTag: 'CYBERPUNK',
    description: 'Penthouse futurista bajo lluvia neón fucsia y cian con vista a rascacielos holográficos.',
    backgroundPath: './assets/skins/skin_cyber_tokyo.png',
    accentColor: '#ff33c4',
    costGems: 120,
  },
  {
    id: 'skin_matrix_code',
    name: 'Bóveda Código Matrix',
    themeTag: 'MATRIX',
    description: 'Sala oscura de servidores rodeada por cascadas digitales de código verde fosforescente.',
    backgroundPath: './assets/skins/skin_matrix_code.png',
    accentColor: '#24f58c',
    costGems: 150,
  },
  {
    id: 'skin_moon_base',
    name: 'Base Lunar "To The Moon"',
    themeTag: 'ESPACIAL',
    description: 'Estación minera en la Luna con ventanal panorámico hacia los cráteres y la Tierra.',
    backgroundPath: './assets/skins/skin_moon_base.png',
    accentColor: '#99f6ff',
    costGems: 220,
  },
  {
    id: 'skin_retro_arcade',
    name: 'Salón Arcade 80s',
    themeTag: 'SYNTHWAVE',
    description: 'Galería retro ochentosa con cabinas arcade clásicas, tubos neón y suelo cuadriculado.',
    backgroundPath: './assets/skins/skin_retro_arcade.png',
    accentColor: '#ff33c4',
    costGems: 260,
  },
  {
    id: 'skin_dragon_dojo',
    name: 'Dojo Cyber-Samurái',
    themeTag: 'ANIME DOJO',
    description: 'Santuario futurista en las montañas con linternas doradas, katanas neón y tatami.',
    backgroundPath: './assets/skins/skin_dragon_dojo.png',
    accentColor: '#ffe45e',
    costGems: 320,
  },
  {
    id: 'skin_emerald_craft',
    name: 'Mina Voxel Diamante',
    themeTag: 'VOXEL CRAFT',
    description: 'Cueva subterránea de bloques con vetas de diamante, esmeraldas y cascada de lava.',
    backgroundPath: './assets/skins/skin_emerald_craft.png',
    accentColor: '#12d6f5',
    costGems: 380,
  },
];

export const HARDWARE_CATALOG: HardwareItemDef[] = [
  {
    id: 'pc_gamer',
    name: 'PC Gamer 1x GPU',
    description: 'Tu primera PC modificada para minar BTO con bajo consumo eléctrico.',
    spriteKey: 'rig_pc_gamer',
    spritePath: './assets/sprites/rig_pc_gamer.png',
    baseHashrateMhs: 28,
    baseHeatPerSec: 0.42,
    powerWatts: 260,
    baseCostUsd: 45,
    costMultiplier: 1.46,
    unlockLevel: 1,
    xpPerPurchase: 45,
  },
  {
    id: 'gpu_starter',
    name: 'Rig Dual-GPU Retro',
    description: 'Chasis abierto con 2 placas overclockeadas. Buen equilibrio W/Hash.',
    spriteKey: 'rig_gpu_starter',
    spritePath: './assets/sprites/rig_gpu_starter.png',
    baseHashrateMhs: 115,
    baseHeatPerSec: 1.05,
    powerWatts: 560,
    baseCostUsd: 260,
    costMultiplier: 1.48,
    unlockLevel: 3,
    xpPerPurchase: 110,
  },
  {
    id: 'gpu_pro',
    name: 'Rack 6x GPU Neon',
    description: 'Bastidor de 6 placas sincronizadas con barra LED y triple ventilación.',
    spriteKey: 'rig_gpu_pro',
    spritePath: './assets/sprites/rig_gpu_pro.png',
    baseHashrateMhs: 620,
    baseHeatPerSec: 2.6,
    powerWatts: 1550,
    baseCostUsd: 1650,
    costMultiplier: 1.5,
    unlockLevel: 6,
    xpPerPurchase: 290,
  },
  {
    id: 'asic_rack',
    name: 'Torre ASIC Industrial',
    description: 'Servidor blade dedicado de alta densidad. Salta a escala GH/s.',
    spriteKey: 'rig_asic_rack',
    spritePath: './assets/sprites/rig_asic_rack.png',
    baseHashrateMhs: 4800,
    baseHeatPerSec: 5.8,
    powerWatts: 3800,
    baseCostUsd: 11500,
    costMultiplier: 1.52,
    unlockLevel: 10,
    xpPerPurchase: 720,
  },
  {
    id: 'asic_cluster',
    name: 'Clúster Blade 16-Bit',
    description: 'Gabinete industrial cuádruple de alto voltaje para granjas masivas.',
    spriteKey: 'rig_asic_cluster',
    spritePath: './assets/sprites/rig_asic_cluster.png',
    baseHashrateMhs: 36000,
    baseHeatPerSec: 11.5,
    powerWatts: 9600,
    baseCostUsd: 78000,
    costMultiplier: 1.54,
    unlockLevel: 14,
    xpPerPurchase: 1900,
  },
  {
    id: 'quantum_cryo',
    name: 'Núcleo Cryo-Quantum',
    description: 'Procesador cuántico sumergido en fluido criogénico. Escala a TH/s.',
    spriteKey: 'rig_quantum_cryo',
    spritePath: './assets/sprites/rig_quantum_cryo.png',
    baseHashrateMhs: 320000,
    baseHeatPerSec: 21.0,
    powerWatts: 24000,
    baseCostUsd: 520000,
    costMultiplier: 1.56,
    unlockLevel: 18,
    xpPerPurchase: 5400,
  },
];

export const COOLING_CATALOG: CoolingItemDef[] = [
  {
    id: 'fan_turbo',
    name: 'Ventilador Turbo 16-Bit',
    description: 'Flujo de aire directo para mantener tus primeras placas debajo de 80°C.',
    iconPath: './assets/icons/fan_cooling.png',
    coolingPerSec: 0.72,
    powerWatts: 65,
    baseCostUsd: 24,
    costMultiplier: 1.48,
    unlockLevel: 1,
    xpPerPurchase: 32,
  },
  {
    id: 'duct_extractor',
    name: 'Extractor de Aire Industrial',
    description: 'Evacúa el aire caliente del cuarto hacia el exterior.',
    iconPath: './assets/icons/fan_cooling.png',
    coolingPerSec: 2.5,
    powerWatts: 240,
    baseCostUsd: 210,
    costMultiplier: 1.5,
    unlockLevel: 4,
    xpPerPurchase: 115,
  },
  {
    id: 'liquid_loop',
    name: 'Circuito Líquido Neon',
    description: 'Radiadores con refrigerante conductor para cargas de sótano y nave.',
    iconPath: './assets/icons/fan_cooling.png',
    coolingPerSec: 7.8,
    powerWatts: 720,
    baseCostUsd: 2400,
    costMultiplier: 1.52,
    unlockLevel: 8,
    xpPerPurchase: 380,
  },
  {
    id: 'cryo_chiller',
    name: 'Chiller Criogénico N2',
    description: 'Unidad térmica de data center para soportar múltiples TH/s sin roturas.',
    iconPath: './assets/icons/fan_cooling.png',
    coolingPerSec: 24.0,
    powerWatts: 2100,
    baseCostUsd: 34000,
    costMultiplier: 1.55,
    unlockLevel: 14,
    xpPerPurchase: 1400,
  },
];

export const STAKING_POOLS: StakingPoolDef[] = [
  {
    id: 'pool_flash',
    name: 'Pool Relámpago',
    description: 'Bloqueo corto (3 min). Ideal para multiplicar tu hashrate mientras jugás.',
    durationSec: 180,
    interestRate: 0.08,
    hashMultiplier: 1.15,
    minAmountBto: 20,
    badgeColor: '#12d6f5',
  },
  {
    id: 'pool_neon',
    name: 'Bóveda Neón',
    description: 'Bloqueo de 20 min con +22% de interés en BTO y +25% Hash activo.',
    durationSec: 20 * 60,
    interestRate: 0.22,
    hashMultiplier: 1.25,
    minAmountBto: 150,
    badgeColor: '#24f58c',
  },
  {
    id: 'pool_whale',
    name: 'Pool Ballena 16-Bit',
    description: 'Bloqueo de 2 horas. Gran interés pasivo (+55%) y +45% potencia global.',
    durationSec: 2 * 60 * 60,
    interestRate: 0.55,
    hashMultiplier: 1.45,
    minAmountBto: 1200,
    badgeColor: '#f5aa14',
  },
  {
    id: 'pool_genesis',
    name: 'Núcleo Génesis 24h',
    description: 'Bloqueo de 24 horas para ingresos pasivos masivos (+140%) y +85% Hash.',
    durationSec: 24 * 60 * 60,
    interestRate: 1.4,
    hashMultiplier: 1.85,
    minAmountBto: 8000,
    badgeColor: '#ff33c4',
  },
];

/**
 * 3 Core Google Play Billing Real-Money Upgrades requested in Shop Tab:
 * (a) Remove Forced Ads Pass ($0.50 USD) — keeps optional rewarded videos!
 * (b) Automatic Electricity Bill Debit ($1.99 USD) — pays power automatically from virtual USD
 * (c) Tiered +1h Offline Mining Upgrade — progressively higher USD price per level
 */
export const REMOVE_ADS_PACKAGE: IapPackageDef = {
  sku: 'bitogranja_remove_ads_050',
  kind: 'remove_ads',
  name: 'Pase Sin Publicidad Forzada',
  description:
    'Elimina para siempre el banner inferior y los intersticiales entre Mapa y Mercado. Los videos con recompensa siguen disponibles como opción.',
  priceUsd: 0.5,
  priceLabel: '$0.50 USD',
  rewardUsd: 0,
  rewardGems: 25,
  rewardCryoCharges: 0,
  removesAds: true,
  badge: 'PAGO ÚNICO',
};

export const AUTOPAY_POWER_PACKAGE: IapPackageDef = {
  sku: 'bitogranja_autopay_power_199',
  kind: 'autopay_power',
  name: 'Débito Automático de Luz',
  description:
    'Paga automáticamente tu factura eléctrica y reconecta usando USD virtual apenas haya saldo, evitando cortes de suministro.',
  priceUsd: 1.99,
  priceLabel: '$1.99 USD',
  rewardUsd: 0,
  rewardGems: 40,
  rewardCryoCharges: 0,
  unlocksAutoPay: true,
  badge: 'AUTOMATIZACIÓN',
};

export function getOfflineUpgradePackage(currentLevel: number): IapPackageDef {
  const clamped = Math.min(MAX_OFFLINE_HOURS_LEVEL - 1, Math.max(0, currentLevel));
  // Progressively higher cost per +1h level: $0.99, $1.49, $2.29, $3.29, $4.49, $5.99...
  const rawPrice = 0.99 + clamped * 0.55 + clamped * clamped * 0.16;
  const priceUsd = Math.round(rawPrice * 100) / 100;
  const nextHours = BASE_OFFLINE_HOURS + clamped + 1;

  return {
    sku: `bitogranja_offline_hour_lvl_${clamped + 1}`,
    kind: 'offline_hour',
    name: `+1 Hora Minado Offline (Nv.${clamped + 1})`,
    description: `Extiende el límite de recolección offline de ${nextHours - 1}h a ${nextHours}h acumulables.`,
    priceUsd,
    priceLabel: `$${priceUsd.toFixed(2)} USD`,
    rewardUsd: 0,
    rewardGems: 15,
    rewardCryoCharges: 0,
    addsOfflineHours: 1,
    badge: `→ ${nextHours}H OFFLINE`,
  };
}

export const GEM_MINI_PACKAGES: IapPackageDef[] = [
  {
    sku: 'bitogranja_gems_050',
    kind: 'gems',
    name: 'Puñado de Gemas',
    description: 'Mini compra directa de Gemas Neón para skins y cosméticos.',
    priceUsd: 0.5,
    priceLabel: '$0.50 USD',
    rewardUsd: 0,
    rewardGems: 80,
    rewardCryoCharges: 0,
    badge: 'MINI',
  },
  {
    sku: 'bitogranja_gems_099',
    kind: 'gems',
    name: 'Bolsa de Gemas',
    description: 'Desbloqueá tu primera skin temática al instante.',
    priceUsd: 0.99,
    priceLabel: '$0.99 USD',
    rewardUsd: 0,
    rewardGems: 200,
    rewardCryoCharges: 0,
    badge: 'POPULAR',
  },
  {
    sku: 'bitogranja_gems_249',
    kind: 'gems',
    name: 'Cofre de Gemas',
    description: 'Ideal para coleccionar múltiples skins famosas de sala.',
    priceUsd: 2.49,
    priceLabel: '$2.49 USD',
    rewardUsd: 0,
    rewardGems: 550,
    rewardCryoCharges: 0,
  },
  {
    sku: 'bitogranja_gems_499',
    kind: 'gems',
    name: 'Tesoro Neón',
    description: 'Reserva gigante de Gemas Neón con el mejor valor por gema.',
    priceUsd: 4.99,
    priceLabel: '$4.99 USD',
    rewardUsd: 0,
    rewardGems: 1400,
    rewardCryoCharges: 0,
    badge: 'MEJOR VALOR',
  },
];

export const ALL_STATIC_IAP_PRODUCTS: IapPackageDef[] = [
  REMOVE_ADS_PACKAGE,
  AUTOPAY_POWER_PACKAGE,
  ...GEM_MINI_PACKAGES,
];

export const COSMETICS_CATALOG: CosmeticDef[] = [
  {
    id: 'cosmetic_plant',
    name: 'Bonsái Neón',
    description: 'Planta bioluminiscente para darle vida a tu cuarto de minado. 100% estético.',
    imagePath: './assets/cosmetics/cosmetic_plant.png',
    costGems: 30,
    costUsd: 140,
    slot: 'shelf_left',
  },
  {
    id: 'cosmetic_poster',
    name: 'Póster "To The Moon"',
    description: 'Afiche retro de 16 bits con cohete pixelado. Sin ventajas de juego.',
    imagePath: './assets/cosmetics/cosmetic_poster.png',
    costGems: 40,
    costUsd: 350,
    slot: 'wall_left',
  },
  {
    id: 'cosmetic_cat',
    name: 'Gato Cyber de la Suerte',
    description: 'Maneki-neko con visor neón que vigila tus rigs día y noche.',
    imagePath: './assets/cosmetics/cosmetic_cat.png',
    costGems: 65,
    costUsd: 1200,
    slot: 'shelf_right',
  },
  {
    id: 'cosmetic_led_sign',
    name: 'Cartel Neón HODL',
    description: 'Letrero luminoso pixelado para la pared principal de la granja.',
    imagePath: './assets/cosmetics/cosmetic_led_sign.png',
    costGems: 90,
    costUsd: 3200,
    slot: 'wall_right',
  },
  {
    id: 'cosmetic_trophy',
    name: 'Trofeo Bloque Génesis',
    description: 'Copa dorada conmemorativa para presumir tu granja.',
    imagePath: './assets/cosmetics/cosmetic_trophy.png',
    costGems: 140,
    costUsd: 14000,
    slot: 'floor_left',
  },
  {
    id: 'cosmetic_arcade',
    name: 'Mini Arcade Retro',
    description: 'Máquina arcade clásica en la esquina del cuarto mientras minás.',
    imagePath: './assets/cosmetics/cosmetic_arcade.png',
    costGems: 180,
    costUsd: 38000,
    slot: 'floor_right',
  },
];
