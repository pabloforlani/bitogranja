import type {
  CoolingItemDef,
  CosmeticDef,
  DailyGoalsState,
  DecorationStyleTier,
  HardwareItemDef,
  IapPackageDef,
  InvestorTierDef,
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

/** Offline mining base cap (2h) + tiered +1h upgrades up to 24h */
export const BASE_OFFLINE_HOURS = 2;
export const MAX_OFFLINE_HOURS_LEVEL = 22; // 2h + 22h = 24h max

export const AMBIENT_TEMP_C = 28;
export const OVERHEAT_THRESHOLD_C = 80;
export const MAX_TEMP_C = 100;

/** Interstitial ad cooldown when switching between Map <-> Market tabs (3 minutes) */
export const MAP_MARKET_INTERSTITIAL_COOLDOWN_MS = 180_000;

/** Virtual USD cost to activate Automatic Electricity Maintenance without IAP */
export const AUTOPAY_POWER_VIRTUAL_USD_COST = 18500;

/**
 * Progressive Decoration Style Tiers: tapping decorations (+10 Pts) and playing
 * minigames fills this bar to unlock automatic store discounts (up to -25%).
 */
export const DECORATION_STYLE_TIERS: DecorationStyleTier[] = [
  { level: 0, name: 'Estilo Base', minPoints: 0, discountPct: 0, accentColor: '#8da3cc' },
  { level: 1, name: 'Toque Neón', minPoints: 50, discountPct: 5, accentColor: '#24f58c' },
  { level: 2, name: 'Sala Retro', minPoints: 150, discountPct: 10, accentColor: '#12d6f5' },
  { level: 3, name: 'Estudio 2.5D', minPoints: 350, discountPct: 15, accentColor: '#ffe45e' },
  { level: 4, name: 'Galería Cyber', minPoints: 700, discountPct: 20, accentColor: '#ff70e0' },
  { level: 5, name: 'Ícono Pixel', minPoints: 1200, discountPct: 25, accentColor: '#24f58c' },
];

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
 * Investor Tiers (Nivel de Inversor) computed from server-verified `totalAportes`.
 * Google Play compliant nomenclature ("Nivel de Inversor" / "Aporte Total").
 */
export const INVESTOR_TIERS_CATALOG: InvestorTierDef[] = [
  {
    level: 0,
    name: 'Explorador',
    badgeCode: 'BASE',
    minAporteTotal: 0,
    accentColor: '#8da3cc',
    bgColor: '#161f38',
    perkLabel: 'Acceso completo al simulador',
  },
  {
    level: 1,
    name: 'Inversor Bronce',
    badgeCode: 'BRONCE',
    minAporteTotal: 0.5,
    accentColor: '#e59a5e',
    bgColor: '#2b1b10',
    perkLabel: 'Insignia Bronce en Top Inversores',
  },
  {
    level: 2,
    name: 'Inversor Plata',
    badgeCode: 'PLATA',
    minAporteTotal: 3.0,
    accentColor: '#d9e7ff',
    bgColor: '#1e273d',
    perkLabel: 'Insignia Plata + Marco Metálico',
  },
  {
    level: 3,
    name: 'Inversor Oro',
    badgeCode: 'ORO',
    minAporteTotal: 10.0,
    accentColor: '#ffe45e',
    bgColor: '#2e2409',
    perkLabel: 'Desbloquea Skin Ciudadela Dorada VIP',
  },
  {
    level: 4,
    name: 'Inversor Platino',
    badgeCode: 'PLATINO',
    minAporteTotal: 25.0,
    accentColor: '#99f6ff',
    bgColor: '#0c2938',
    perkLabel: 'Insignia Platino Neón en Ranking',
  },
  {
    level: 5,
    name: 'Inversor Diamante',
    badgeCode: 'DIAMANTE',
    minAporteTotal: 60.0,
    accentColor: '#ff70e0',
    bgColor: '#301036',
    perkLabel: 'Insignia Diamante + Corona Top',
  },
  {
    level: 6,
    name: 'Fundador Leyenda',
    badgeCode: 'LEYENDA',
    minAporteTotal: 120.0,
    accentColor: '#24f58c',
    bgColor: '#0a2e1f',
    perkLabel: 'Emblema Leyenda Máxima de la Red',
  },
];

/**
 * 4 Interactive Real-Estate Map Districts (Level 1 2.5D Overview -> Level 2 3/4 Isometric Zoom).
 */
export const MAP_ZONES_CATALOG: MapZoneDef[] = [
  {
    id: 'suburbio_inicial',
    name: 'Suburbio Inicial',
    shortName: 'SUBURBIO',
    unlockLevel: 1,
    pinX: 27,
    pinY: 70,
    districtMapPath: './assets/map/iso_suburbio.png',
    accentColor: '#24f58c',
    pros: ['Casas solares y huertos accesibles', 'Sin penalización de calor ni tarifa'],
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
    pinX: 27,
    pinY: 28,
    districtMapPath: './assets/map/iso_valle_frio.png',
    accentColor: '#99f6ff',
    pros: ['Clima helado natural (-28% calor en rigs)', 'Ductos criogénicos y menor desgaste'],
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
    pinX: 73,
    pinY: 71,
    districtMapPath: './assets/map/iso_parque_industrial.png',
    accentColor: '#f5aa14',
    pros: ['Energía industrial subsidiada (-28% luz)', 'Naves y transformadores de alta carga'],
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
    pinX: 73,
    pinY: 27,
    districtMapPath: './assets/map/iso_distrito_central.png',
    accentColor: '#ff33c4',
    pros: ['Fibra óptica directa (+15% Hashrate global)', 'Altísima renta al alquilar a jugadores'],
    contras: ['Tarifa eléctrica premium (+22% luz)', 'Inversión inmobiliaria muy alta'],
    heatMultiplier: 1.04,
    powerCostMultiplier: 1.22,
    hashMultiplier: 1.15,
  },
];

/**
 * Pixel art buildings positioned on the 4 paved aerial lots per district:
 * NW (28, 27), NE (72, 27), SW (28, 72), SE (72, 72).
 * Note: Suburbio NW (28, 27) holds the player's permanent Starter HQ (10 base slots).
 */
export const PROPERTIES_CATALOG: PropertyDef[] = [
  // SUBURBIO INICIAL (3 purchasable lots + Starter HQ at NW)
  {
    id: 'prop_casa_suburbio',
    zoneId: 'suburbio_inicial',
    kind: 'casa',
    name: 'Casa Suburbana',
    description: 'Vivienda con garage adaptado para tus primeros rigs adicionales.',
    spritePath: './assets/map/bldg_casa.png',
    lotX: 72,
    lotY: 27,
    energyCapacityKw: 4.5,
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
    spritePath: './assets/map/bldg_deposito.png',
    lotX: 28,
    lotY: 72,
    energyCapacityKw: 8.0,
    extraMachineSlots: 10,
    buyCostUsd: 1850,
    rentCostUsd: 380,
    p2pDailyRentIncomeUsd: 32,
  },
  {
    id: 'prop_local_suburbio',
    zoneId: 'suburbio_inicial',
    kind: 'local',
    name: 'Local Esquina Tech',
    description: 'Local comercial barrial con ventilación cruzada y medidor dedicado.',
    spritePath: './assets/map/bldg_local_industrial.png',
    lotX: 72,
    lotY: 72,
    energyCapacityKw: 6.5,
    extraMachineSlots: 8,
    buyCostUsd: 1320,
    rentCostUsd: 275,
    p2pDailyRentIncomeUsd: 24,
  },

  // VALLE FRÍO (4 lots)
  {
    id: 'prop_casa_alpina',
    zoneId: 'valle_frio',
    kind: 'casa',
    name: 'Casa Alpina Térmica',
    description: 'Construcción de montaña con ventilación natural bajo cero.',
    spritePath: './assets/map/bldg_casa_alpina.png',
    lotX: 28,
    lotY: 27,
    energyCapacityKw: 9.5,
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
    spritePath: './assets/map/bldg_deposito_frio.png',
    lotX: 72,
    lotY: 27,
    energyCapacityKw: 15.0,
    extraMachineSlots: 14,
    buyCostUsd: 15500,
    rentCostUsd: 2950,
    p2pDailyRentIncomeUsd: 260,
  },
  {
    id: 'prop_cabana_frio',
    zoneId: 'valle_frio',
    kind: 'casa',
    name: 'Refugio Nieve Norte',
    description: 'Cabaña equipada con intercambiador de aire helado exterior.',
    spritePath: './assets/map/bldg_casa_alpina.png',
    lotX: 28,
    lotY: 72,
    energyCapacityKw: 12.0,
    extraMachineSlots: 12,
    buyCostUsd: 10900,
    rentCostUsd: 2150,
    p2pDailyRentIncomeUsd: 185,
  },
  {
    id: 'prop_boveda_frio',
    zoneId: 'valle_frio',
    kind: 'deposito',
    name: 'Bóveda Glacial Sur',
    description: 'Depósito subterráneo de hielo seco para granjas de alto voltaje.',
    spritePath: './assets/map/bldg_deposito_frio.png',
    lotX: 72,
    lotY: 72,
    energyCapacityKw: 18.5,
    extraMachineSlots: 16,
    buyCostUsd: 22400,
    rentCostUsd: 4300,
    p2pDailyRentIncomeUsd: 375,
  },

  // PARQUE INDUSTRIAL (4 lots)
  {
    id: 'prop_local_industrial',
    zoneId: 'parque_industrial',
    kind: 'local',
    name: 'Local Eléctrico 380V',
    description: 'Local técnico con medidor industrial y tarifa reducida.',
    spritePath: './assets/map/bldg_local_industrial.png',
    lotX: 28,
    lotY: 27,
    energyCapacityKw: 22.0,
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
    spritePath: './assets/map/bldg_nave_industrial.png',
    lotX: 72,
    lotY: 27,
    energyCapacityKw: 38.0,
    extraMachineSlots: 20,
    buyCostUsd: 92000,
    rentCostUsd: 17500,
    p2pDailyRentIncomeUsd: 1450,
  },
  {
    id: 'prop_subestacion_ind',
    zoneId: 'parque_industrial',
    kind: 'local',
    name: 'Taller Subestación Sur',
    description: 'Módulo conectado directo al transformador principal del parque.',
    spritePath: './assets/map/bldg_local_industrial.png',
    lotX: 28,
    lotY: 72,
    energyCapacityKw: 28.0,
    extraMachineSlots: 16,
    buyCostUsd: 59000,
    rentCostUsd: 11200,
    p2pDailyRentIncomeUsd: 940,
  },
  {
    id: 'prop_galpon_ind',
    zoneId: 'parque_industrial',
    kind: 'deposito',
    name: 'Galpón Clúster Oeste',
    description: 'Hangar reforzado con 4 turbinas industriales de extracción.',
    spritePath: './assets/map/bldg_nave_industrial.png',
    lotX: 72,
    lotY: 72,
    energyCapacityKw: 46.0,
    extraMachineSlots: 22,
    buyCostUsd: 128000,
    rentCostUsd: 24000,
    p2pDailyRentIncomeUsd: 2050,
  },

  // DISTRITO CENTRAL (4 lots)
  {
    id: 'prop_local_central',
    zoneId: 'distrito_central',
    kind: 'local',
    name: 'Local Tech Fibra 10G',
    description: 'Oficina tecnológica en el centro con latencia cero.',
    spritePath: './assets/map/bldg_local_central.png',
    lotX: 28,
    lotY: 27,
    energyCapacityKw: 35.0,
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
    spritePath: './assets/map/bldg_torre_central.png',
    lotX: 72,
    lotY: 27,
    energyCapacityKw: 65.0,
    extraMachineSlots: 24,
    buyCostUsd: 610000,
    rentCostUsd: 110000,
    p2pDailyRentIncomeUsd: 8900,
  },
  {
    id: 'prop_oficina_central',
    zoneId: 'distrito_central',
    kind: 'local',
    name: 'Hub Cripto Avenida',
    description: 'Sede vidriada con enlace de fibra redundante y alta plusvalía.',
    spritePath: './assets/map/bldg_local_central.png',
    lotX: 28,
    lotY: 72,
    energyCapacityKw: 44.0,
    extraMachineSlots: 20,
    buyCostUsd: 345000,
    rentCostUsd: 63000,
    p2pDailyRentIncomeUsd: 5100,
  },
  {
    id: 'prop_rascacielos_central',
    zoneId: 'distrito_central',
    kind: 'deposito',
    name: 'Rascacielos Génesis',
    description: 'La joya del Distrito Central: capacidad masiva y renta récord.',
    spritePath: './assets/map/bldg_torre_central.png',
    lotX: 72,
    lotY: 72,
    energyCapacityKw: 90.0,
    extraMachineSlots: 28,
    buyCostUsd: 920000,
    rentCostUsd: 165000,
    p2pDailyRentIncomeUsd: 13400,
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
        rewardUsd: 85,
        rewardXp: 55,
        claimed: false,
      },
      {
        id: 'trade_ops',
        title: 'Realizar 2 operaciones en Mercado',
        target: 2,
        progress: 0,
        rewardUsd: 130,
        rewardXp: 70,
        claimed: false,
      },
      {
        id: 'upgrade_infra',
        title: 'Comprar/mejorar 1 equipo o inmueble',
        target: 1,
        progress: 0,
        rewardUsd: 175,
        rewardXp: 95,
        claimed: false,
      },
    ],
  };
}

/**
 * Room skins — unified under Virtual USD (plus exclusive Top Inversores prestige skin).
 */
export const ROOM_SKINS_CATALOG: RoomSkinDef[] = [
  {
    id: 'skin_investor_citadel',
    name: 'Ciudadela Dorada VIP',
    themeTag: 'TOP INVERSORES',
    description:
      'Bóveda penthouse de mármol obsidiana y pilares dorados neón. Exclusiva para Inversor Oro+ o Top 3 del Ranking.',
    backgroundPath: './assets/skins/skin_investor_citadel.png',
    accentColor: '#ffe45e',
    costUsd: 0,
    minInvestorLevel: 3,
    exclusiveTopRank: 3,
  },
  {
    id: 'skin_cyber_tokyo',
    name: 'Cyber Tokio 2099',
    themeTag: 'CYBERPUNK',
    description: 'Penthouse futurista bajo lluvia neón fucsia y cian con vista a rascacielos holográficos.',
    backgroundPath: './assets/skins/skin_cyber_tokyo.png',
    accentColor: '#ff33c4',
    costUsd: 1450,
  },
  {
    id: 'skin_matrix_code',
    name: 'Bóveda Código Matrix',
    themeTag: 'MATRIX',
    description: 'Sala oscura de servidores rodeada por cascadas digitales de código verde fosforescente.',
    backgroundPath: './assets/skins/skin_matrix_code.png',
    accentColor: '#24f58c',
    costUsd: 2600,
  },
  {
    id: 'skin_moon_base',
    name: 'Base Lunar "To The Moon"',
    themeTag: 'ESPACIAL',
    description: 'Estación minera en la Luna con ventanal panorámico hacia los cráteres y la Tierra.',
    backgroundPath: './assets/skins/skin_moon_base.png',
    accentColor: '#99f6ff',
    costUsd: 4800,
  },
  {
    id: 'skin_retro_arcade',
    name: 'Salón Arcade 80s',
    themeTag: 'SYNTHWAVE',
    description: 'Galería retro ochentosa con cabinas arcade clásicas, tubos neón y suelo cuadriculado.',
    backgroundPath: './assets/skins/skin_retro_arcade.png',
    accentColor: '#ff33c4',
    costUsd: 7900,
  },
  {
    id: 'skin_dragon_dojo',
    name: 'Dojo Cyber-Samurái',
    themeTag: 'ANIME DOJO',
    description: 'Santuario futurista en las montañas con linternas doradas, katanas neón y tatami.',
    backgroundPath: './assets/skins/skin_dragon_dojo.png',
    accentColor: '#ffe45e',
    costUsd: 12500,
  },
  {
    id: 'skin_emerald_craft',
    name: 'Mina Voxel Esmeralda',
    themeTag: 'VOXEL CRAFT',
    description: 'Cueva subterránea de bloques con vetas de cristal, esmeraldas y cascada de lava.',
    backgroundPath: './assets/skins/skin_emerald_craft.png',
    accentColor: '#12d6f5',
    costUsd: 19000,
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
    name: 'Rack 6x GPU Pro',
    description: 'Estantería profesional de 6 GPUs con refrigeración reforzada.',
    spriteKey: 'rig_gpu_pro',
    spritePath: './assets/sprites/rig_gpu_pro.png',
    baseHashrateMhs: 620,
    baseHeatPerSec: 2.35,
    powerWatts: 1380,
    baseCostUsd: 1650,
    costMultiplier: 1.5,
    unlockLevel: 6,
    xpPerPurchase: 260,
  },
  {
    id: 'asic_rack',
    name: 'Torre ASIC S19-Bit',
    description: 'Equipo dedicado de alta densidad. Exige controlar la temperatura y la luz.',
    spriteKey: 'rig_asic_rack',
    spritePath: './assets/sprites/rig_asic_rack.png',
    baseHashrateMhs: 3900,
    baseHeatPerSec: 4.8,
    powerWatts: 3450,
    baseCostUsd: 11500,
    costMultiplier: 1.52,
    unlockLevel: 10,
    xpPerPurchase: 620,
  },
  {
    id: 'asic_cluster',
    name: 'Clúster Blade Industrial',
    description: 'Gabinete industrial con ventiladores de alta presión para escala GH/s.',
    spriteKey: 'rig_asic_cluster',
    spritePath: './assets/sprites/rig_asic_cluster.png',
    baseHashrateMhs: 28000,
    baseHeatPerSec: 9.2,
    powerWatts: 8600,
    baseCostUsd: 88000,
    costMultiplier: 1.54,
    unlockLevel: 14,
    xpPerPurchase: 1600,
  },
  {
    id: 'quantum_cryo',
    name: 'Núcleo Cryo-Quantum',
    description: 'Procesador cuántico refrigerado por nitrógeno líquido a escala TH/s.',
    spriteKey: 'rig_quantum_cryo',
    spritePath: './assets/sprites/rig_quantum_cryo.png',
    baseHashrateMhs: 240000,
    baseHeatPerSec: 17.5,
    powerWatts: 21000,
    baseCostUsd: 740000,
    costMultiplier: 1.56,
    unlockLevel: 18,
    xpPerPurchase: 4800,
  },
];

export const COOLING_CATALOG: CoolingItemDef[] = [
  {
    id: 'fan_desk',
    name: 'Ventilador Turbo',
    description: 'Disipación activa básica para evitar subas de temperatura iniciales.',
    iconPath: './assets/icons/fan_cooling.png',
    coolingPerSec: 1.0,
    powerWatts: 75,
    baseCostUsd: 35,
    costMultiplier: 1.48,
    unlockLevel: 1,
    xpPerPurchase: 35,
  },
  {
    id: 'airflow_duct',
    name: 'Extractor Industrial',
    description: 'Flujo de aire forzado para controlar racks multi-GPU.',
    iconPath: './assets/icons/fan_cooling.png',
    coolingPerSec: 3.1,
    powerWatts: 210,
    baseCostUsd: 290,
    costMultiplier: 1.5,
    unlockLevel: 4,
    xpPerPurchase: 110,
  },
  {
    id: 'liquid_loop',
    name: 'Circuito Líquido Neon',
    description: 'Radiador cerrado con refrigerante neón para granjas medianas.',
    iconPath: './assets/icons/fan_cooling.png',
    coolingPerSec: 9.0,
    powerWatts: 520,
    baseCostUsd: 2400,
    costMultiplier: 1.52,
    unlockLevel: 8,
    xpPerPurchase: 320,
  },
  {
    id: 'cryo_chiller',
    name: 'Chiller Criogénico N2',
    description: 'Sistema industrial de frío extremo para clústers ASIC y cuánticos.',
    iconPath: './assets/icons/fan_cooling.png',
    coolingPerSec: 26.0,
    powerWatts: 1350,
    baseCostUsd: 24500,
    costMultiplier: 1.55,
    unlockLevel: 14,
    xpPerPurchase: 950,
  },
];

export const STAKING_POOLS: StakingPoolDef[] = [
  {
    id: 'pool_flash',
    name: 'Pool Relámpago 5m',
    description: 'Bloqueo rápido de 5 min con +8% de interés BTO y +15% de Hashrate.',
    durationSec: 5 * 60,
    interestRate: 0.08,
    hashMultiplier: 1.15,
    minAmountBto: 25,
    badgeColor: '#12d6f5',
  },
  {
    id: 'pool_turbo',
    name: 'Bóveda Neón 1h',
    description: 'Bloqueo de 1 hora que otorga +24% en BTO y +30% de Hashrate.',
    durationSec: 60 * 60,
    interestRate: 0.24,
    hashMultiplier: 1.3,
    minAmountBto: 250,
    badgeColor: '#24f58c',
  },
  {
    id: 'pool_vault',
    name: 'Cámara Cuántica 6h',
    description: 'Bloqueo de 6 horas con +65% de rendimiento BTO y +55% de Hashrate.',
    durationSec: 6 * 60 * 60,
    interestRate: 0.65,
    hashMultiplier: 1.55,
    minAmountBto: 1500,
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
 * 3 Core Google Play Billing Real-Money Upgrades (all contribute to Investor Level / totalAportes):
 * (a) Remove Forced Ads Pass ($0.50 USD) — keeps optional rewarded videos!
 * (b) Automatic Electricity Bill Debit ($1.99 USD) — pays power automatically from Virtual USD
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
  rewardUsd: 250,
  rewardCryoCharges: 0,
  removesAds: true,
  badge: 'PAGO ÚNICO',
};

export const AUTOPAY_POWER_PACKAGE: IapPackageDef = {
  sku: 'bitogranja_autopay_power_199',
  kind: 'autopay_power',
  name: 'Débito Automático de Luz',
  description:
    'Paga automáticamente tu factura eléctrica y reconecta usando Dólar Virtual apenas haya saldo, evitando cortes de suministro.',
  priceUsd: 1.99,
  priceLabel: '$1.99 USD',
  rewardUsd: 650,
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
    rewardUsd: Math.round(180 * (clamped + 1)),
    rewardCryoCharges: 0,
    addsOfflineHours: 1,
    badge: `→ ${nextHours}H OFFLINE`,
  };
}

/**
 * Virtual USD booster packs via Google Play Billing (replacing legacy secondary currency).
 * Each purchase also increments the server-verified `totalAportes` counter for Top Inversores.
 */
export const USD_VIRTUAL_PACKAGES: IapPackageDef[] = [
  {
    sku: 'bitogranja_usd_pack_050',
    kind: 'usd_pack',
    name: 'Inyección Inicial USD',
    description: 'Aporte rápido de Dólar Virtual para propiedades, skins y aceleración.',
    priceUsd: 0.5,
    priceLabel: '$0.50 USD',
    rewardUsd: 1200,
    rewardCryoCharges: 1,
    badge: 'INICIAL',
  },
  {
    sku: 'bitogranja_usd_pack_099',
    kind: 'usd_pack',
    name: 'Capital Minero USD',
    description: 'Impulso de Dólar Virtual para expandir inmuebles o adquirir tu primera skin.',
    priceUsd: 0.99,
    priceLabel: '$0.99 USD',
    rewardUsd: 3400,
    rewardCryoCharges: 2,
    badge: 'POPULAR',
  },
  {
    sku: 'bitogranja_usd_pack_249',
    kind: 'usd_pack',
    name: 'Fondo Industrial USD',
    description: 'Reserva amplia de Dólar Virtual para escalar tu red de minado y acelerar tiempos.',
    priceUsd: 2.49,
    priceLabel: '$2.49 USD',
    rewardUsd: 11500,
    rewardCryoCharges: 4,
  },
  {
    sku: 'bitogranja_usd_pack_499',
    kind: 'usd_pack',
    name: 'Tesorería Corporativa',
    description: 'Gran respaldo en Dólar Virtual + fuerte avance en tu Nivel de Inversor.',
    priceUsd: 4.99,
    priceLabel: '$4.99 USD',
    rewardUsd: 32000,
    rewardCryoCharges: 8,
    badge: 'MEJOR VALOR',
  },
];

export const ALL_STATIC_IAP_PRODUCTS: IapPackageDef[] = [
  REMOVE_ADS_PACKAGE,
  AUTOPAY_POWER_PACKAGE,
  ...USD_VIRTUAL_PACKAGES,
];

export const COSMETICS_CATALOG: CosmeticDef[] = [
  {
    id: 'cosmetic_plant',
    name: 'Bonsái Neón',
    description: 'Planta bioluminiscente mecida por el viento. Tocá para sumar +10 Pts Decoración.',
    imagePath: './assets/cosmetics/cosmetic_plant.png',
    costUsd: 120,
    slot: 'shelf_left',
    animationStyle: 'sway',
    pointsOnTap: 10,
  },
  {
    id: 'cosmetic_fountain',
    name: 'Fuente Cibernética',
    description: 'Fuente isométrica con cascada de agua neón y reflejos animados en bucle.',
    imagePath: './assets/cosmetics/cosmetic_fountain.png',
    costUsd: 260,
    slot: 'floor_left',
    animationStyle: 'water',
    pointsOnTap: 10,
  },
  {
    id: 'cosmetic_poster',
    name: 'Póster "To The Moon"',
    description: 'Afiche retro de 16 bits con cohete pixelado y marco brillante.',
    imagePath: './assets/cosmetics/cosmetic_poster.png',
    costUsd: 350,
    slot: 'wall_left',
    animationStyle: 'float_glow',
    pointsOnTap: 10,
  },
  {
    id: 'cosmetic_circuit_board',
    name: 'Panel de Circuitos',
    description: 'Tablero de pruebas eléctrico interactivo. ¡Abre el minijuego Reparación de Circuitos!',
    imagePath: './assets/cosmetics/cosmetic_circuit_board.png',
    costUsd: 650,
    slot: 'wall_right',
    animationStyle: 'terminal_blink',
    pointsOnTap: 10,
    minigameType: 'circuit_repair',
    minigameLabel: 'Reparar Circuitos',
  },
  {
    id: 'cosmetic_cat',
    name: 'Gato Cyber de la Suerte',
    description: 'Maneki-neko con visor neón que vigila tus rigs con movimiento suave.',
    imagePath: './assets/cosmetics/cosmetic_cat.png',
    costUsd: 1100,
    slot: 'shelf_right',
    animationStyle: 'sway',
    pointsOnTap: 10,
  },
  {
    id: 'cosmetic_terminal',
    name: 'Terminal Holográfica',
    description: 'Consola de telemetría con datos parpadeantes en bucle y volumen 2.5D.',
    imagePath: './assets/cosmetics/cosmetic_terminal.png',
    costUsd: 1650,
    slot: 'center_left',
    animationStyle: 'terminal_blink',
    pointsOnTap: 10,
  },
  {
    id: 'cosmetic_console',
    name: 'Consola 16-Bit Pro',
    description: 'Estación gamer CRT interactiva. ¡Abre el minijuego Puzzle de Minería!',
    imagePath: './assets/cosmetics/cosmetic_console.png',
    costUsd: 2400,
    slot: 'center_right',
    animationStyle: 'neon_pulse',
    pointsOnTap: 10,
    minigameType: 'mining_puzzle',
    minigameLabel: 'Puzzle Minería',
  },
  {
    id: 'cosmetic_led_sign',
    name: 'Cartel Neón HODL',
    description: 'Letrero luminoso pixelado con destellos neón para tu sala principal.',
    imagePath: './assets/cosmetics/cosmetic_led_sign.png',
    costUsd: 3400,
    slot: 'wall_left',
    animationStyle: 'neon_pulse',
    pointsOnTap: 10,
  },
  {
    id: 'cosmetic_billiards',
    name: 'Mesa de Billar Neón',
    description: 'Mesa isométrica VIP de billar cripto. ¡Abre el minijuego Arcade de Precisión!',
    imagePath: './assets/cosmetics/cosmetic_billiards.png',
    costUsd: 6800,
    slot: 'floor_left',
    animationStyle: 'float_glow',
    pointsOnTap: 10,
    minigameType: 'pixel_arcade',
    minigameLabel: 'Arcade Pixel',
  },
  {
    id: 'cosmetic_trophy',
    name: 'Trofeo Bloque Génesis',
    description: 'Copa dorada conmemorativa con aura luminosa permanente.',
    imagePath: './assets/cosmetics/cosmetic_trophy.png',
    costUsd: 11500,
    slot: 'shelf_right',
    animationStyle: 'float_glow',
    pointsOnTap: 10,
  },
  {
    id: 'cosmetic_arcade',
    name: 'Mini Arcade Retro',
    description: 'Maquinita arcade clásica 16-bit. ¡Abre el minijuego Hash Catcher Arcade!',
    imagePath: './assets/cosmetics/cosmetic_arcade.png',
    costUsd: 14500,
    slot: 'floor_right',
    animationStyle: 'neon_pulse',
    pointsOnTap: 10,
    minigameType: 'pixel_arcade',
    minigameLabel: 'Hash Catcher',
  },
];
