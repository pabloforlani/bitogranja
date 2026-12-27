#!/usr/bin/env node
/**
 * Bitogranja — Script Administrativo de Reinicio de Usuario en Firebase Firestore
 *
 * Reinicia por completo el documento `/users/{uid}` (y sus entradas asociadas en
 * `/leaderboard/{uid}` y `/investor_rankings/{uid}`) a Nivel 1 y valores por defecto
 * para testear el flujo inicial desde cero.
 *
 * Requisitos previos:
 *   1. Instalar firebase-admin (en entorno backend/CLI): `npm i -D firebase-admin`
 *   2. Configurar credenciales del proyecto Firebase:
 *      export GOOGLE_APPLICATION_CREDENTIALS="/ruta/serviceAccountKey.json"
 *      (o FIREBASE_SERVICE_ACCOUNT_JSON con el JSON en línea)
 *
 * Uso:
 *   npm run reset:firebase-user -- --uid <FIREBASE_UID> --dry-run
 *   npm run reset:firebase-user -- --uid <FIREBASE_UID> --confirm
 *   npm run reset:firebase-user -- --uid <FIREBASE_UID> --name "Minero Test" --confirm
 */

import process from 'node:process';

function parseArgs(argv) {
  const args = {
    uid: process.env.TARGET_UID || '',
    name: 'Minero Retro',
    confirm: false,
    dryRun: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--uid' && argv[i + 1]) {
      args.uid = argv[++i];
    } else if (token === '--name' && argv[i + 1]) {
      args.name = argv[++i].trim().slice(0, 16) || 'Minero Retro';
    } else if (token === '--confirm') {
      args.confirm = true;
    } else if (token === '--dry-run') {
      args.dryRun = true;
    }
  }
  return args;
}

function getTodayDateKey(nowMs) {
  const d = new Date(nowMs);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Genera el documento exacto de Nivel 1 compatible con `src/engine/miningEngine.ts`
 * y las reglas de validación inicial en `firestore.rules`.
 */
export function buildDefaultLevelOneUserDoc(uid, playerName = 'Minero Retro', now = Date.now()) {
  const dateKey = getTodayDateKey(now);
  return {
    version: 5,
    playerId: uid,
    playerName,
    bitocoins: 15,
    uncollectedBto: 0,
    usd: 120,
    totalBitocoinsEarned: 15,
    totalUsdEarned: 120,
    totalAportes: 0,
    nivelInversor: 0,
    decorationPoints: 0,
    minigameBoostUntil: 0,
    totalPowerPaidUsd: 0,
    electricityBillUsd: 0,
    overdueBillUsd: 0,
    billingCycleElapsedSec: 0,
    totalGameDaysElapsed: 0,
    isPowerCut: false,
    adsRemoved: false,
    autoPayPowerUnlocked: false,
    autoPayPowerEnabled: false,
    offlineHoursLevel: 0,
    harvestBoostUntil: 0,
    energyBoostUntil: 0,
    cryoCharges: 2,
    xp: 0,
    level: 1,
    tradingScore: 0,
    temperature: 28,
    ownedHardware: {
      pc_gamer: 1,
    },
    brokenHardware: {},
    thermalStress: {},
    activeRepairs: [],
    hardwareUpgrades: {},
    ownedCooling: {},
    ownedProperties: [],
    rentedProperties: [],
    p2pListings: [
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
    ],
    dailyGoals: {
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
    },
    activeStakes: [],
    openPositions: [],
    ownedSkins: [],
    equippedSkinId: null,
    ownedCosmetics: ['cosmetic_plant'],
    equippedCosmetics: ['cosmetic_plant'],
    totalHashesComputed: 0,
    market: {
      priceUsd: 1.85,
      previousPriceUsd: 1.85,
      regime: 'NEUTRAL',
      ticksRemainingInRegime: 8,
      headline: 'Mercado en calma inicial',
      history: [1.82, 1.84, 1.83, 1.85],
      sessionHigh: 1.85,
      sessionLow: 1.82,
      lastUpdatedAt: now,
    },
    lastSavedAt: now,
    createdAt: now,
    resetByAdminAt: now,
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (!args.uid) {
    console.error('Error: debés indicar el UID del usuario con --uid <FIREBASE_UID>');
    console.error('Ejemplo: npm run reset:firebase-user -- --uid abc123XYZ --confirm');
    process.exit(1);
  }

  const now = Date.now();
  const freshUserDoc = buildDefaultLevelOneUserDoc(args.uid, args.name, now);
  const freshLeaderboardDoc = {
    uid: args.uid,
    name: args.name,
    usd: freshUserDoc.usd,
    bto: freshUserDoc.bitocoins,
    level: 1,
    tradingScore: 0,
    points: 328,
    updatedAt: now,
  };
  const freshInvestorDoc = {
    uid: args.uid,
    name: args.name,
    totalAportes: 0,
    nivelInversor: 0,
    badgeLabel: 'BASE',
    updatedAt: now,
  };

  if (args.dryRun || !args.confirm) {
    console.log('=== DRY RUN — REINICIO ADMINISTRATIVO FIREBASE ===');
    console.log(`Target UID: ${args.uid}`);
    console.log('Documentos que se sobrescribirán a Nivel 1:');
    console.log(`  • /users/${args.uid}`);
    console.log(`  • /leaderboard/${args.uid}`);
    console.log(`  • /investor_rankings/${args.uid}`);
    console.log('Valores base:', {
      level: freshUserDoc.level,
      xp: freshUserDoc.xp,
      usd: freshUserDoc.usd,
      bitocoins: freshUserDoc.bitocoins,
      totalAportes: freshUserDoc.totalAportes,
      nivelInversor: freshUserDoc.nivelInversor,
      decorationPoints: freshUserDoc.decorationPoints,
      ownedHardware: freshUserDoc.ownedHardware,
      ownedCosmetics: freshUserDoc.ownedCosmetics,
    });
    if (!args.confirm) {
      console.log('\nAgregá --confirm para ejecutar el reinicio real en Cloud Firestore.');
    }
    return;
  }

  let adminApp;
  let firestoreModule;
  try {
    adminApp = await import('firebase-admin/app');
    firestoreModule = await import('firebase-admin/firestore');
  } catch {
    console.error(
      'No se encontró el paquete "firebase-admin". Instalalo antes de ejecutar contra Firestore:\n  npm install --save-dev firebase-admin'
    );
    process.exit(1);
  }

  if (adminApp.getApps().length === 0) {
    const inlineJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    if (inlineJson) {
      adminApp.initializeApp({
        credential: adminApp.cert(JSON.parse(inlineJson)),
      });
    } else {
      // Usa automáticamente GOOGLE_APPLICATION_CREDENTIALS o ADC del entorno
      adminApp.initializeApp({
        credential: adminApp.applicationDefault(),
      });
    }
  }

  const db = firestoreModule.getFirestore();
  const batch = db.batch();

  // Escritura atómica completa (merge: false) para eliminar cualquier progreso anterior
  batch.set(db.collection('users').doc(args.uid), freshUserDoc, { merge: false });
  batch.set(db.collection('leaderboard').doc(args.uid), freshLeaderboardDoc, { merge: false });
  batch.set(db.collection('investor_rankings').doc(args.uid), freshInvestorDoc, { merge: false });

  await batch.commit();

  console.log(`✓ Usuario "${args.uid}" reiniciado por completo a Nivel 1 y valores por defecto en Firestore.`);
}

// Ejecutar CLI solo si se invoca directamente
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error('Error ejecutando el reinicio en Firebase:', err);
    process.exit(1);
  });
}
