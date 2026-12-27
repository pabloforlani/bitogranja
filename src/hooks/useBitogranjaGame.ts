import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { retroAudio } from '../audio/retroAudio';
import {
  ALL_STATIC_IAP_PRODUCTS,
  AMBIENT_TEMP_C,
  AUTOPAY_POWER_VIRTUAL_USD_COST,
  BASE_OFFLINE_HOURS,
  BILLING_CYCLE_DAYS,
  COOLING_CATALOG,
  COSMETICS_CATALOG,
  createDailyGoalsForDate,
  getOfflineUpgradePackage,
  getTodayDateKey,
  HARDWARE_CATALOG,
  MAP_MARKET_INTERSTITIAL_COOLDOWN_MS,
  MAP_ZONES_CATALOG,
  MAX_BIOS_UPGRADES_PER_TYPE,
  MAX_OFFLINE_HOURS_LEVEL,
  OVERHEAT_THRESHOLD_C,
  P2P_TRADER_NAMES,
  PROPERTIES_CATALOG,
  ROOM_SKINS_CATALOG,
  STAKING_POOLS,
} from '../data/catalog';
import {
  computeLiquidationPrice,
  computePositionPnl,
  MARKET_TICK_MS,
  REGIME_PROFILES,
  stepMarketTick,
} from '../engine/marketEngine';
import {
  applyShopDiscount,
  computeDecorationStyleMetrics,
  computeGameMetrics,
  computeInvestorTier,
  computeLevelFromXp,
  createInitialGameState,
  evaluateThermalDamageTick,
  getCoolingUnitCostUsd,
  getHardwareUnitCostUsd,
  getHardwareUpgradeCostUsd,
  getOfflineHourVirtualUsdCost,
  getRepairQuote,
  getRepairSpeedUpCostUsd,
  stepSimulation,
} from '../engine/miningEngine';
import type {
  ActivePropertyRental,
  ActiveStake,
  AuthUser,
  DailyGoalItem,
  GameState,
  IapPackageDef,
  LeverageOption,
  LeveragedPosition,
  MainNavTab,
  MinigameType,
  OfflineEarningsSummary,
  OwnedProperty,
  P2PPropertyListing,
  PositionSide,
  RepairJob,
  RewardedAdKind,
} from '../models/game';
import { services } from '../services';
import { resetCurrentUserToLevelOne } from '../services/firebaseAdminReset';
import { formatBto, formatDuration, formatUsd } from '../utils/format';

export interface ToastNotice {
  id: number;
  message: string;
  tone: 'info' | 'success' | 'warning' | 'error';
}

const THERMAL_DAMAGE_CHECK_MS = 5000;
const BOOST_DURATION_MS = 180_000; // 3 minutes for optional rewarded video boosts

function advanceDailyGoal(
  state: GameState,
  goalId: DailyGoalItem['id'],
  delta: number
): GameState['dailyGoals'] {
  const today = getTodayDateKey();
  const base =
    state.dailyGoals.dateKey === today ? state.dailyGoals : createDailyGoalsForDate(today);
  return {
    dateKey: today,
    goals: base.goals.map((g) =>
      g.id === goalId ? { ...g, progress: Math.min(g.target, g.progress + delta) } : g
    ),
  };
}

function buildReplacementP2PListing(defId: string): P2PPropertyListing {
  const pool = PROPERTIES_CATALOG;
  const def = pool[Math.floor(Math.random() * pool.length)] ?? pool.find((p) => p.id === defId) ?? pool[0];
  const listingType: 'buy' | 'rent' = Math.random() < 0.55 ? 'buy' : 'rent';
  const discountPct = 8 + Math.floor(Math.random() * 10);
  const basePrice = listingType === 'buy' ? def.buyCostUsd : def.rentCostUsd;
  const priceUsd = Math.round(basePrice * (1 - discountPct / 100));
  const sellerName = P2P_TRADER_NAMES[Math.floor(Math.random() * P2P_TRADER_NAMES.length)];

  return {
    id: `p2p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    defId: def.id,
    zoneId: def.zoneId,
    sellerName,
    listingType,
    priceUsd,
    discountPct,
  };
}

export function useBitogranjaGame(simulationActive: boolean) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [state, setState] = useState<GameState>(() => createInitialGameState());
  const [hydrated, setHydrated] = useState(false);
  const [offlineSummary, setOfflineSummary] = useState<OfflineEarningsSummary | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const [rewardedAdStatus, setRewardedAdStatus] = useState<{
    kind: RewardedAdKind;
    remainingSec: number;
  } | null>(null);
  const [purchasingSku, setPurchasingSku] = useState<string | null>(null);
  const [interstitialOpen, setInterstitialOpen] = useState(false);

  const stateRef = useRef<GameState>(state);
  stateRef.current = state;

  const prevOverheatRef = useRef<boolean>(false);
  const prevPowerCutRef = useRef<boolean>(false);
  const prevRoomTierIdRef = useRef<string>('gamer_room');
  const lastInterstitialAtRef = useRef<number>(0);

  const notify = useCallback((message: string, tone: ToastNotice['tone'] = 'info') => {
    const id = Date.now() + Math.random();
    setToast({ id, message, tone });
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3600);
  }, []);

  // Hydrate auth + persisted state on mount
  useEffect(() => {
    let mounted = true;
    (async () => {
      const currentUser = await services.auth.getCurrentUser();
      const loaded = await services.persistence.loadState(currentUser.uid);
      if (!mounted) return;
      setUser(currentUser);
      setState(loaded.state);
      prevRoomTierIdRef.current = computeGameMetrics(loaded.state).roomTier.id;
      prevPowerCutRef.current = loaded.state.isPowerCut;
      if (
        loaded.offlineSummary &&
        (loaded.offlineSummary.earnedBitocoins >= 0.25 ||
          loaded.offlineSummary.completedRepairsCount > 0)
      ) {
        setOfflineSummary(loaded.offlineSummary);
      }
      setHydrated(true);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Main 10Hz mining + thermal + 30-day billing + auto-pay + repairs loop
  useEffect(() => {
    if (!hydrated || !simulationActive) return;

    let lastTick = performance.now();
    const tickId = window.setInterval(() => {
      const nowPerf = performance.now();
      const deltaSec = Math.min(1.0, (nowPerf - lastTick) / 1000);
      lastTick = nowPerf;

      let billNotice: { msg: string; tone: ToastNotice['tone'] } | null = null;
      let repairNotice: string | null = null;
      let autoReconnectMsg: string | null = null;

      setState((prev) => {
        const res = stepSimulation(prev, deltaSec, Date.now());
        if (res.monthlyBillEvent) {
          if (res.monthlyBillEvent.powerCutTriggered) {
            billNotice = {
              msg: `¡DÍA 30! Boleta de ${formatUsd(res.monthlyBillEvent.totalDueUsd)} impaga. ¡CORTE DE LUZ!`,
              tone: 'error',
            };
          } else {
            billNotice = {
              msg: res.monthlyBillEvent.paidViaAutoDebit
                ? `¡DÍA 30! Débito Automático pagó tu boleta: -${formatUsd(res.monthlyBillEvent.paidUsd)}`
                : `¡DÍA 30! Boleta mensual cobrada: -${formatUsd(res.monthlyBillEvent.paidUsd)}`,
              tone: 'info',
            };
          }
        }
        if (res.autoReconnectedAmountUsd) {
          autoReconnectMsg = `Débito Automático saldó ${formatUsd(res.autoReconnectedAmountUsd)} y reconectó la luz.`;
        }
        if (res.completedRepairHardwareIds.length > 0) {
          const hw = HARDWARE_CATALOG.find((h) => h.id === res.completedRepairHardwareIds[0]);
          repairNotice = `¡Reparación lista! ${hw?.name ?? 'Equipo'} volvió a minar.`;
        }
        return res.nextState;
      });

      if (billNotice) {
        const bn = billNotice as { msg: string; tone: ToastNotice['tone'] };
        if (bn.tone === 'error') {
          retroAudio.playOverheatAlert();
        } else {
          retroAudio.playCoinPlin();
        }
        notify(bn.msg, bn.tone);
      } else if (autoReconnectMsg) {
        retroAudio.playCoinPlin();
        notify(autoReconnectMsg, 'success');
      } else if (repairNotice) {
        retroAudio.playUpgrade();
        notify(repairNotice, 'success');
      }
    }, 100);

    return () => window.clearInterval(tickId);
  }, [hydrated, simulationActive, notify]);

  // Thermal Damage evaluation every 5 seconds while temperature >= 80°C
  useEffect(() => {
    if (!hydrated || !simulationActive) return;

    const dmgId = window.setInterval(() => {
      if (stateRef.current.isPowerCut || stateRef.current.temperature < OVERHEAT_THRESHOLD_C) {
        return;
      }

      let brokenNames: string[] = [];
      setState((prev) => {
        const res = evaluateThermalDamageTick(prev);
        brokenNames = res.newlyBrokenNames;
        return res.nextState;
      });

      if (brokenNames.length > 0) {
        retroAudio.playOverheatAlert();
        notify(
          `¡EQUIPO DAÑADO POR CALOR! ${brokenNames[0]} se rompió. Reparalo en Equipos.`,
          'error'
        );
      }
    }, THERMAL_DAMAGE_CHECK_MS);

    return () => window.clearInterval(dmgId);
  }, [hydrated, simulationActive, notify]);

  // Live BTO/USD Market simulation loop + automatic liquidation checks
  useEffect(() => {
    if (!hydrated || !simulationActive) return;

    const marketId = window.setInterval(() => {
      let changedTo: string | null = null;
      let changedTone: ToastNotice['tone'] = 'info';
      let liquidatedMsg: string | null = null;

      setState((prev) => {
        const { nextMarket, regimeChanged } = stepMarketTick(prev.market, Date.now());
        if (regimeChanged) {
          const prof = REGIME_PROFILES[nextMarket.regime];
          changedTo = `${prof.label}: ${nextMarket.headline}`;
          changedTone =
            nextMarket.regime === 'BULL' || nextMarket.regime === 'MOON'
              ? 'success'
              : nextMarket.regime === 'CRASH' || nextMarket.regime === 'BEAR'
                ? 'warning'
                : 'info';
        }

        const surviving: LeveragedPosition[] = [];
        const liquidated: LeveragedPosition[] = [];
        let liqPointsPenalty = 0;

        for (const pos of prev.openPositions) {
          const snap = computePositionPnl(pos, nextMarket.priceUsd);
          if (snap.isLiquidated) {
            liquidated.push(pos);
            liqPointsPenalty += Math.round(pos.marginUsd * 3.0);
          } else {
            surviving.push(pos);
          }
        }

        if (liquidated.length > 0) {
          const first = liquidated[0];
          liquidatedMsg =
            liquidated.length === 1
              ? `¡LIQUIDADO! ${first.side} ${first.leverage}x (-${formatUsd(first.marginUsd)}, -${liqPointsPenalty} pts)`
              : `¡LIQUIDADO! ${liquidated.length} posiciones liquidadas (-${liqPointsPenalty} pts)`;
        }

        return {
          ...prev,
          market: nextMarket,
          openPositions: surviving,
          tradingScore: prev.tradingScore - liqPointsPenalty,
        };
      });

      if (liquidatedMsg) {
        retroAudio.playOverheatAlert();
        notify(liquidatedMsg, 'error');
      } else if (changedTo) {
        notify(changedTo, changedTone);
      }
    }, MARKET_TICK_MS);

    return () => window.clearInterval(marketId);
  }, [hydrated, simulationActive, notify]);

  // Auto-save every 4s & on page unload/hide
  useEffect(() => {
    if (!hydrated) return;

    const saveNow = () => {
      void services.persistence.saveState(stateRef.current);
    };

    const saveId = window.setInterval(saveNow, 4000);
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') saveNow();
    };
    window.addEventListener('beforeunload', saveNow);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(saveId);
      window.removeEventListener('beforeunload', saveNow);
      document.removeEventListener('visibilitychange', handleVisibility);
      saveNow();
    };
  }, [hydrated]);

  const metrics = useMemo(() => computeGameMetrics(state), [state]);

  // Overheat & evolution alerts
  useEffect(() => {
    if (!simulationActive) return;
    if (metrics.isOverheating && !prevOverheatRef.current) {
      retroAudio.playOverheatAlert();
      notify('¡Temperatura >80°C! Riesgo de rotura. Usá refrigeración o video de enfriamiento.', 'warning');
    }
    prevOverheatRef.current = metrics.isOverheating;

    if (state.isPowerCut && !prevPowerCutRef.current) {
      retroAudio.playOverheatAlert();
    }
    prevPowerCutRef.current = state.isPowerCut;

    if (hydrated && metrics.roomTier.id !== prevRoomTierIdRef.current) {
      prevRoomTierIdRef.current = metrics.roomTier.id;
      retroAudio.playUpgrade();
      notify(`¡Evolucionaste a: ${metrics.roomTier.name}!`, 'success');
    }
  }, [
    metrics.isOverheating,
    state.isPowerCut,
    metrics.roomTier.id,
    metrics.roomTier.name,
    simulationActive,
    hydrated,
    notify,
  ]);

  /**
   * Interstitial Ads: ONLY shown when switching directly between Map <-> Market tabs,
   * respecting a 3-minute cooldown and disabled permanently if Remove Forced Ads was purchased.
   */
  const maybeTriggerMapMarketInterstitial = useCallback(
    (fromTab: MainNavTab, toTab: MainNavTab) => {
      if (stateRef.current.adsRemoved) return;
      const isMapMarketSwitch =
        (fromTab === 'map' && toTab === 'market') || (fromTab === 'market' && toTab === 'map');
      if (!isMapMarketSwitch) return;

      const now = Date.now();
      if (now - lastInterstitialAtRef.current < MAP_MARKET_INTERSTITIAL_COOLDOWN_MS) return;

      lastInterstitialAtRef.current = now;
      void services.ads.showInterstitial('Transición Mapa ↔ Mercado');
    },
    []
  );

  /**
   * Harvest accumulated uncollected BTO into the player's wallet with coin plin + daily goal credit.
   */
  const harvestBitocoins = useCallback((): number => {
    const amount = stateRef.current.uncollectedBto;
    if (amount < 0.01) {
      retroAudio.playClick();
      return 0;
    }

    retroAudio.playCoinPlin();
    setState((prev) => ({
      ...prev,
      bitocoins: prev.bitocoins + prev.uncollectedBto,
      uncollectedBto: 0,
      dailyGoals: advanceDailyGoal(prev, 'harvest_bto', prev.uncollectedBto),
    }));
    return amount;
  }, []);

  /**
   * Optional AdMob Rewarded Videos (always available, even if forced ads were removed!).
   */
  const watchRewardedVideo = useCallback(
    async (kind: RewardedAdKind) => {
      if (rewardedAdStatus !== null) return;
      retroAudio.playClick();
      const completed = await services.ads.showRewardedVideo(kind, (remainingSec) => {
        setRewardedAdStatus(remainingSec > 0 ? { kind, remainingSec } : null);
      });
      if (!completed) {
        notify('Anuncio cerrado antes de finalizar el temporizador (sin recompensa).', 'info');
        return;
      }

      const now = Date.now();
      if (kind === 'cool') {
        retroAudio.playCool(true);
        setState((prev) => ({
          ...prev,
          temperature: AMBIENT_TEMP_C,
        }));
        notify('¡Video completado! Rigs enfriados a 28°C.', 'success');
      } else if (kind === 'harvest_boost') {
        retroAudio.playUpgrade();
        setState((prev) => ({
          ...prev,
          harvestBoostUntil: Math.max(prev.harvestBoostUntil, now) + BOOST_DURATION_MS,
        }));
        notify('¡Acelerador x2 activado por 3 minutos!', 'success');
      } else if (kind === 'extra_energy') {
        retroAudio.playCoinPlin();
        setState((prev) => ({
          ...prev,
          energyBoostUntil: Math.max(prev.energyBoostUntil, now) + BOOST_DURATION_MS,
          electricityBillUsd: Math.max(0, prev.electricityBillUsd - 2),
        }));
        notify('¡Energía Extra activa! -60% costo eléctrico por 3 min.', 'success');
      }
    },
    [rewardedAdStatus, notify]
  );

  const useCryoCharge = useCallback(() => {
    const curr = stateRef.current;
    if (curr.cryoCharges <= 0) {
      retroAudio.playError();
      notify('Sin cargas Cryo. Usá el video opcional de enfriamiento o instalá refrigeración.', 'error');
      return;
    }
    retroAudio.playCool(true);
    setState((prev) => ({
      ...prev,
      cryoCharges: Math.max(0, prev.cryoCharges - 1),
      temperature: AMBIENT_TEMP_C,
    }));
    notify('¡Carga Cryo aplicada! Temperatura restaurada a 28°C.', 'success');
  }, [notify]);

  const claimDailyGoal = useCallback(
    (goalId: DailyGoalItem['id']) => {
      const curr = stateRef.current;
      const goal = curr.dailyGoals.goals.find((g) => g.id === goalId);
      if (!goal || goal.claimed || goal.progress < goal.target) return;

      retroAudio.playCoinPlin();
      setState((prev) => {
        const nextXp = prev.xp + goal.rewardXp;
        return {
          ...prev,
          usd: prev.usd + goal.rewardUsd,
          totalUsdEarned: prev.totalUsdEarned + goal.rewardUsd,
          xp: nextXp,
          level: computeLevelFromXp(nextXp),
          dailyGoals: {
            ...prev.dailyGoals,
            goals: prev.dailyGoals.goals.map((g) =>
              g.id === goalId ? { ...g, claimed: true } : g
            ),
          },
        };
      });
      notify(
        `¡Objetivo completado! +${formatUsd(goal.rewardUsd, 0)} USD · +${goal.rewardXp} XP`,
        'success'
      );
    },
    [notify]
  );

  const payElectricityBill = useCallback(() => {
    const curr = stateRef.current;
    const totalOwed = curr.overdueBillUsd + curr.electricityBillUsd;
    if (totalOwed <= 0.005) {
      retroAudio.playClick();
      notify('No tenés saldo de luz pendiente.', 'info');
      return;
    }
    if (curr.usd <= 0.01) {
      retroAudio.playError();
      notify('No tenés USD. Vendé BTO en MERCADO (o liquidá un equipo usado).', 'error');
      return;
    }

    const payOverdue = Math.min(curr.usd, curr.overdueBillUsd);
    const usdLeftAfterOverdue = Math.max(0, curr.usd - payOverdue);
    const payCurrent = Math.min(usdLeftAfterOverdue, curr.electricityBillUsd);
    const totalPaid = payOverdue + payCurrent;
    const remainingOverdue = Math.max(0, curr.overdueBillUsd - payOverdue);
    const powerRestored = curr.isPowerCut && remainingOverdue <= 0.01;

    retroAudio.playCoinPlin();
    setState((prev) => ({
      ...prev,
      usd: Math.max(0, prev.usd - totalPaid),
      overdueBillUsd: remainingOverdue,
      electricityBillUsd: Math.max(0, prev.electricityBillUsd - payCurrent),
      totalPowerPaidUsd: prev.totalPowerPaidUsd + totalPaid,
      isPowerCut: remainingOverdue > 0.01,
      rentedProperties: powerRestored
        ? prev.rentedProperties.map((r) => ({
            ...r,
            daysRemaining: Math.max(r.daysRemaining, BILLING_CYCLE_DAYS),
          }))
        : prev.rentedProperties,
    }));

    if (powerRestored) {
      notify(`¡Deuda saldada (${formatUsd(totalPaid)})! Luz reconectada.`, 'success');
    } else if (remainingOverdue > 0.01) {
      notify(
        `Abonaste ${formatUsd(totalPaid)}. Faltan ${formatUsd(remainingOverdue)} para reconectar.`,
        'warning'
      );
    } else {
      notify(`Adelantaste ${formatUsd(totalPaid)} de la boleta del mes.`, 'success');
    }
  }, [notify]);

  const sellBtoForUsd = useCallback(
    (btoAmount: number) => {
      const curr = stateRef.current;
      const amount = Math.min(curr.bitocoins, Math.max(0, btoAmount));
      if (amount < 0.05) {
        retroAudio.playError();
        notify('Cosechá tus BTO en la Granja o esperá a juntar más para vender.', 'error');
        return;
      }

      const usdReceived = amount * curr.market.priceUsd;
      let spotTradePoints = 0;
      if (curr.market.priceUsd >= 1.2) {
        spotTradePoints = Math.round((curr.market.priceUsd - 1.15) * amount * 1.1);
      } else if (curr.market.priceUsd <= 0.72) {
        spotTradePoints = -Math.round((0.75 - curr.market.priceUsd) * amount * 0.8);
      }

      retroAudio.playCoinPlin();
      setState((prev) => ({
        ...prev,
        bitocoins: Math.max(0, prev.bitocoins - amount),
        usd: prev.usd + usdReceived,
        totalUsdEarned: prev.totalUsdEarned + usdReceived,
        tradingScore: prev.tradingScore + spotTradePoints,
        dailyGoals: advanceDailyGoal(prev, 'trade_ops', 1),
      }));
      notify(
        `Vendiste ${formatBto(amount, 2)} BTO → +${formatUsd(usdReceived)}${
          spotTradePoints !== 0 ? ` (${spotTradePoints > 0 ? '+' : ''}${spotTradePoints} pts)` : ''
        }`,
        'success'
      );
    },
    [notify]
  );

  const buyBtoWithUsd = useCallback(
    (usdAmount: number) => {
      const curr = stateRef.current;
      const spend = Math.min(curr.usd, Math.max(0, usdAmount));
      if (spend < 0.5) {
        retroAudio.playError();
        notify('Necesitás al menos $0.50 USD para comprar BTO.', 'error');
        return;
      }

      const btoReceived = spend / curr.market.priceUsd;
      retroAudio.playUpgrade();
      setState((prev) => ({
        ...prev,
        usd: Math.max(0, prev.usd - spend),
        bitocoins: prev.bitocoins + btoReceived,
        dailyGoals: advanceDailyGoal(prev, 'trade_ops', 1),
      }));
      notify(
        `Compraste ${formatBto(btoReceived, 2)} BTO a ${formatUsd(curr.market.priceUsd)} (-${formatUsd(spend)})`,
        'info'
      );
    },
    [notify]
  );

  const openLeveragedPosition = useCallback(
    (side: PositionSide, leverage: LeverageOption, marginUsd: number) => {
      const curr = stateRef.current;
      if (curr.openPositions.length >= 5) {
        retroAudio.playError();
        notify('Máximo 5 posiciones abiertas en simultáneo.', 'warning');
        return;
      }
      const margin = Number(Math.min(curr.usd, Math.max(0, marginUsd)).toFixed(2));
      if (margin < 2) {
        retroAudio.playError();
        notify('Margen mínimo para operar Futuros: $2.00 USD.', 'error');
        return;
      }

      const entryPrice = curr.market.priceUsd;
      const liquidationPrice = computeLiquidationPrice(side, entryPrice, leverage);
      const pos: LeveragedPosition = {
        id: `pos_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        side,
        leverage,
        marginUsd: margin,
        entryPrice,
        liquidationPrice,
        openedAt: Date.now(),
      };

      retroAudio.playStakingLock();
      setState((prev) => ({
        ...prev,
        usd: Math.max(0, prev.usd - margin),
        openPositions: [pos, ...prev.openPositions],
        dailyGoals: advanceDailyGoal(prev, 'trade_ops', 1),
      }));
      notify(
        `Abriste ${side} ${leverage}x (${formatUsd(margin)}) · LIQ ${formatUsd(liquidationPrice)}`,
        side === 'LONG' ? 'success' : 'warning'
      );
    },
    [notify]
  );

  const closeLeveragedPosition = useCallback(
    (positionId: string) => {
      const curr = stateRef.current;
      const target = curr.openPositions.find((p) => p.id === positionId);
      if (!target) return;

      const snap = computePositionPnl(target, curr.market.priceUsd);
      const pointsDelta = Math.round(snap.pnlUsd * 2.5);

      if (snap.pnlUsd >= 0) {
        retroAudio.playCoinPlin();
      } else {
        retroAudio.playClick();
      }

      setState((prev) => {
        const nextXp = prev.xp + (snap.pnlUsd > 0 ? Math.min(80, Math.round(snap.pnlUsd * 0.4)) : 4);
        return {
          ...prev,
          usd: prev.usd + snap.equityUsd,
          totalUsdEarned:
            snap.pnlUsd > 0 ? prev.totalUsdEarned + snap.pnlUsd : prev.totalUsdEarned,
          tradingScore: prev.tradingScore + pointsDelta,
          openPositions: prev.openPositions.filter((p) => p.id !== positionId),
          xp: nextXp,
          level: computeLevelFromXp(nextXp),
        };
      });

      notify(
        `Cerraste ${target.side} ${target.leverage}x: ${snap.pnlUsd >= 0 ? '+' : ''}${formatUsd(snap.pnlUsd)} (${pointsDelta >= 0 ? '+' : ''}${pointsDelta} pts)`,
        snap.pnlUsd >= 0 ? 'success' : 'warning'
      );
    },
    [notify]
  );

  // Hardware & Cooling
  const buyHardware = useCallback(
    (defId: string) => {
      const def = HARDWARE_CATALOG.find((h) => h.id === defId);
      if (!def) return;
      const curr = stateRef.current;
      const currMetrics = computeGameMetrics(curr);

      if (curr.level < def.unlockLevel) {
        retroAudio.playError();
        notify(`Requiere Nivel ${def.unlockLevel} para desbloquear.`, 'error');
        return;
      }
      if (currMetrics.totalMachinesOwned >= currMetrics.maxTotalMachineSlots) {
        retroAudio.playError();
        notify(
          `¡Sin espacio (${currMetrics.totalMachinesOwned}/${currMetrics.maxTotalMachineSlots})! Comprá o alquilá inmuebles en MAPA.`,
          'warning'
        );
        return;
      }

      const owned = curr.ownedHardware[defId] ?? 0;
      if (owned >= currMetrics.maxUnitsPerHardwareType) {
        retroAudio.playError();
        notify(
          `Tope de ${currMetrics.maxUnitsPerHardwareType} para ${def.name}. Expandí en MAPA.`,
          'warning'
        );
        return;
      }

      const costUsd = getHardwareUnitCostUsd(defId, owned);
      if (curr.usd < costUsd) {
        retroAudio.playError();
        notify('USD insuficientes. Vendé BTO en MERCADO.', 'error');
        return;
      }

      retroAudio.playUpgrade();
      setState((prev) => {
        const nextXp = prev.xp + def.xpPerPurchase;
        return {
          ...prev,
          usd: prev.usd - costUsd,
          ownedHardware: {
            ...prev.ownedHardware,
            [defId]: (prev.ownedHardware[defId] ?? 0) + 1,
          },
          xp: nextXp,
          level: computeLevelFromXp(nextXp),
          dailyGoals: advanceDailyGoal(prev, 'upgrade_infra', 1),
        };
      });
      notify(`Compraste ${def.name} por ${formatUsd(costUsd)} (+${def.xpPerPurchase} XP).`, 'success');
    },
    [notify]
  );

  const sellHardwareUnit = useCallback(
    (defId: string) => {
      const def = HARDWARE_CATALOG.find((h) => h.id === defId);
      if (!def) return;
      const curr = stateRef.current;
      const currMetrics = computeGameMetrics(curr);
      const owned = curr.ownedHardware[defId] ?? 0;
      const broken = curr.brokenHardware[defId] ?? 0;
      const inRepairCount = curr.activeRepairs.filter((r) => r.hardwareId === defId).length;

      if (owned <= 0) return;
      if (currMetrics.totalMachinesOwned <= 1) {
        retroAudio.playError();
        notify('No podés vender tu última máquina.', 'warning');
        return;
      }
      if (owned <= inRepairCount) {
        retroAudio.playError();
        notify('Esperá a que termine la reparación antes de vender.', 'warning');
        return;
      }

      const refundUsd = Math.max(15, Math.round(def.baseCostUsd * 0.5));
      retroAudio.playCoinPlin();
      setState((prev) => {
        const nextOwned = Math.max(0, (prev.ownedHardware[defId] ?? 1) - 1);
        return {
          ...prev,
          usd: prev.usd + refundUsd,
          ownedHardware: { ...prev.ownedHardware, [defId]: nextOwned },
          brokenHardware: { ...prev.brokenHardware, [defId]: Math.min(nextOwned, broken) },
        };
      });
      notify(`Vendiste 1x ${def.name} usada por +${formatUsd(refundUsd)} USD.`, 'info');
    },
    [notify]
  );

  const startRepairHardware = useCallback(
    (defId: string) => {
      const def = HARDWARE_CATALOG.find((h) => h.id === defId);
      if (!def) return;
      const curr = stateRef.current;
      const broken = curr.brokenHardware[defId] ?? 0;
      const alreadyRepairing = curr.activeRepairs.filter((r) => r.hardwareId === defId).length;

      if (broken <= alreadyRepairing) {
        retroAudio.playClick();
        notify('Las unidades dañadas ya están en reparación.', 'info');
        return;
      }

      const quote = getRepairQuote(defId);
      if (curr.usd < quote.costUsd) {
        retroAudio.playError();
        notify(`Necesitás ${formatUsd(quote.costUsd)} USD para reparar ${def.name}.`, 'error');
        return;
      }

      const nowMs = Date.now();
      const job: RepairJob = {
        id: `rep_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
        hardwareId: defId,
        startedAt: nowMs,
        finishesAt: nowMs + quote.durationSec * 1000,
        costUsd: quote.costUsd,
      };

      retroAudio.playClick();
      setState((prev) => ({
        ...prev,
        usd: prev.usd - quote.costUsd,
        activeRepairs: [...prev.activeRepairs, job],
      }));
      notify(
        `Reparando ${def.name} (-${formatUsd(quote.costUsd)}, demora ${formatDuration(quote.durationSec)}).`,
        'info'
      );
    },
    [notify]
  );

  const upgradeHardwareFirmware = useCallback(
    (defId: string) => {
      const def = HARDWARE_CATALOG.find((h) => h.id === defId);
      if (!def) return;
      const curr = stateRef.current;
      const owned = curr.ownedHardware[defId] ?? 0;
      if (owned <= 0) {
        retroAudio.playError();
        notify('Primero comprá al menos 1 unidad de este rig.', 'error');
        return;
      }
      const upgLvl = curr.hardwareUpgrades[defId] ?? 0;
      if (upgLvl >= MAX_BIOS_UPGRADES_PER_TYPE) {
        retroAudio.playError();
        notify(`BIOS al máximo (${MAX_BIOS_UPGRADES_PER_TYPE}/${MAX_BIOS_UPGRADES_PER_TYPE}).`, 'info');
        return;
      }

      const costUsd = getHardwareUpgradeCostUsd(defId, upgLvl);
      if (curr.usd < costUsd) {
        retroAudio.playError();
        notify('USD insuficientes para actualizar BIOS.', 'error');
        return;
      }

      retroAudio.playUpgrade();
      setState((prev) => {
        const nextXp = prev.xp + Math.round(def.xpPerPurchase * 0.75);
        return {
          ...prev,
          usd: prev.usd - costUsd,
          hardwareUpgrades: {
            ...prev.hardwareUpgrades,
            [defId]: (prev.hardwareUpgrades[defId] ?? 0) + 1,
          },
          xp: nextXp,
          level: computeLevelFromXp(nextXp),
          dailyGoals: advanceDailyGoal(prev, 'upgrade_infra', 1),
        };
      });
      notify(`BIOS ${upgLvl + 1}/${MAX_BIOS_UPGRADES_PER_TYPE} instalado en ${def.name}.`, 'success');
    },
    [notify]
  );

  const buyCooling = useCallback(
    (defId: string) => {
      const def = COOLING_CATALOG.find((c) => c.id === defId);
      if (!def) return;
      const curr = stateRef.current;
      if (curr.level < def.unlockLevel) {
        retroAudio.playError();
        notify(`Requiere Nivel ${def.unlockLevel}.`, 'error');
        return;
      }
      const owned = curr.ownedCooling[defId] ?? 0;
      const costUsd = getCoolingUnitCostUsd(defId, owned);
      if (curr.usd < costUsd) {
        retroAudio.playError();
        notify('USD insuficientes.', 'error');
        return;
      }

      retroAudio.playCool(true);
      setState((prev) => {
        const nextXp = prev.xp + def.xpPerPurchase;
        return {
          ...prev,
          usd: prev.usd - costUsd,
          ownedCooling: {
            ...prev.ownedCooling,
            [defId]: (prev.ownedCooling[defId] ?? 0) + 1,
          },
          temperature: Math.max(AMBIENT_TEMP_C, prev.temperature - 6),
          xp: nextXp,
          level: computeLevelFromXp(nextXp),
          dailyGoals: advanceDailyGoal(prev, 'upgrade_infra', 1),
        };
      });
      notify(`Instalaste ${def.name} por ${formatUsd(costUsd)}.`, 'success');
    },
    [notify]
  );

  // Real Estate Map Actions (Buy, Rent, Sell, Rent-out to Players, P2P Deals)
  const buyProperty = useCallback(
    (defId: string) => {
      const def = PROPERTIES_CATALOG.find((p) => p.id === defId);
      if (!def) return;
      const zone = MAP_ZONES_CATALOG.find((z) => z.id === def.zoneId);
      const curr = stateRef.current;
      if (zone && curr.level < zone.unlockLevel) {
        retroAudio.playError();
        notify(`Desbloqueá ${zone.name} en Nivel ${zone.unlockLevel}.`, 'error');
        return;
      }
      if (curr.usd < def.buyCostUsd) {
        retroAudio.playError();
        notify(`Necesitás ${formatUsd(def.buyCostUsd)} USD para comprar ${def.name}.`, 'error');
        return;
      }

      const newProp: OwnedProperty = {
        id: `prop_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        defId: def.id,
        zoneId: def.zoneId,
        acquiredAt: Date.now(),
        usage: 'mining',
      };

      retroAudio.playUpgrade();
      setState((prev) => {
        const nextXp = prev.xp + 220;
        return {
          ...prev,
          usd: prev.usd - def.buyCostUsd,
          ownedProperties: [newProp, ...prev.ownedProperties],
          xp: nextXp,
          level: computeLevelFromXp(nextXp),
          dailyGoals: advanceDailyGoal(prev, 'upgrade_infra', 1),
        };
      });
      notify(`¡Compraste ${def.name} (+${def.extraMachineSlots} slots en ${zone?.shortName})!`, 'success');
    },
    [notify]
  );

  const rentProperty = useCallback(
    (defId: string) => {
      const def = PROPERTIES_CATALOG.find((p) => p.id === defId);
      if (!def) return;
      const zone = MAP_ZONES_CATALOG.find((z) => z.id === def.zoneId);
      const curr = stateRef.current;
      if (zone && curr.level < zone.unlockLevel) {
        retroAudio.playError();
        notify(`Desbloqueá ${zone.name} en Nivel ${zone.unlockLevel}.`, 'error');
        return;
      }
      if (curr.usd < def.rentCostUsd) {
        retroAudio.playError();
        notify(`Necesitás ${formatUsd(def.rentCostUsd)} USD para alquilar ${def.name}.`, 'error');
        return;
      }

      const rental: ActivePropertyRental = {
        id: `rent_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        defId: def.id,
        zoneId: def.zoneId,
        landlordName: 'Inmobiliaria Municipal',
        startedAt: Date.now(),
        daysRemaining: BILLING_CYCLE_DAYS,
        monthlyRentUsd: def.rentCostUsd,
      };

      retroAudio.playUpgrade();
      setState((prev) => {
        const nextXp = prev.xp + 110;
        return {
          ...prev,
          usd: prev.usd - def.rentCostUsd,
          rentedProperties: [rental, ...prev.rentedProperties],
          xp: nextXp,
          level: computeLevelFromXp(nextXp),
          dailyGoals: advanceDailyGoal(prev, 'upgrade_infra', 1),
        };
      });
      notify(`¡Alquilaste ${def.name} por 30 días (+${def.extraMachineSlots} slots)!`, 'success');
    },
    [notify]
  );

  const acceptP2PListing = useCallback(
    (listingId: string) => {
      const curr = stateRef.current;
      const listing = curr.p2pListings.find((l) => l.id === listingId);
      if (!listing) return;
      const def = PROPERTIES_CATALOG.find((p) => p.id === listing.defId);
      const zone = MAP_ZONES_CATALOG.find((z) => z.id === listing.zoneId);
      if (!def || !zone) return;

      if (curr.level < zone.unlockLevel) {
        retroAudio.playError();
        notify(`Requiere Nivel ${zone.unlockLevel} (${zone.name}).`, 'error');
        return;
      }
      if (curr.usd < listing.priceUsd) {
        retroAudio.playError();
        notify(`Necesitás ${formatUsd(listing.priceUsd)} USD para esta oferta P2P.`, 'error');
        return;
      }

      retroAudio.playCoinPlin();
      const replacement = buildReplacementP2PListing(def.id);

      setState((prev) => {
        const nextListings = [
          ...prev.p2pListings.filter((l) => l.id !== listingId),
          replacement,
        ];
        const nextXp = prev.xp + 180;

        if (listing.listingType === 'buy') {
          const newProp: OwnedProperty = {
            id: `prop_p2p_${Date.now()}`,
            defId: def.id,
            zoneId: def.zoneId,
            acquiredAt: Date.now(),
            usage: 'mining',
          };
          return {
            ...prev,
            usd: prev.usd - listing.priceUsd,
            ownedProperties: [newProp, ...prev.ownedProperties],
            p2pListings: nextListings,
            xp: nextXp,
            level: computeLevelFromXp(nextXp),
            dailyGoals: advanceDailyGoal(prev, 'upgrade_infra', 1),
          };
        }

        const rental: ActivePropertyRental = {
          id: `rent_p2p_${Date.now()}`,
          defId: def.id,
          zoneId: def.zoneId,
          landlordName: listing.sellerName,
          startedAt: Date.now(),
          daysRemaining: BILLING_CYCLE_DAYS,
          monthlyRentUsd: listing.priceUsd,
        };
        return {
          ...prev,
          usd: prev.usd - listing.priceUsd,
          rentedProperties: [rental, ...prev.rentedProperties],
          p2pListings: nextListings,
          xp: nextXp,
          level: computeLevelFromXp(nextXp),
          dailyGoals: advanceDailyGoal(prev, 'upgrade_infra', 1),
        };
      });

      notify(
        listing.listingType === 'buy'
          ? `¡Compraste ${def.name} a ${listing.sellerName} (-${listing.discountPct}% oferta P2P)!`
          : `¡Alquilaste ${def.name} a ${listing.sellerName} por 30 días!`,
        'success'
      );
    },
    [notify]
  );

  const togglePropertyRentOut = useCallback(
    (ownedPropId: string) => {
      const curr = stateRef.current;
      const target = curr.ownedProperties.find((p) => p.id === ownedPropId);
      if (!target) return;
      const def = PROPERTIES_CATALOG.find((p) => p.id === target.defId);
      if (!def) return;

      const currMetrics = computeGameMetrics(curr);
      if (
        target.usage === 'mining' &&
        currMetrics.totalMachinesOwned > currMetrics.maxTotalMachineSlots - def.extraMachineSlots
      ) {
        retroAudio.playError();
        notify('No podés alquilar este inmueble: necesitás sus espacios para tus máquinas actuales.', 'warning');
        return;
      }

      const tenant = P2P_TRADER_NAMES[Math.floor(Math.random() * P2P_TRADER_NAMES.length)];
      const nextUsage: OwnedProperty['usage'] = target.usage === 'mining' ? 'rented_out' : 'mining';

      retroAudio.playClick();
      setState((prev) => ({
        ...prev,
        ownedProperties: prev.ownedProperties.map((p) =>
          p.id === ownedPropId
            ? { ...p, usage: nextUsage, tenantName: nextUsage === 'rented_out' ? tenant : undefined }
            : p
        ),
      }));

      notify(
        nextUsage === 'rented_out'
          ? `Alquilaste ${def.name} a ${tenant} (+${formatUsd(def.p2pDailyRentIncomeUsd, 0)}/día).`
          : `${def.name} volvió a tu red propia de minado (+${def.extraMachineSlots} slots).`,
        'info'
      );
    },
    [notify]
  );

  const sellOwnedProperty = useCallback(
    (ownedPropId: string) => {
      const curr = stateRef.current;
      const target = curr.ownedProperties.find((p) => p.id === ownedPropId);
      if (!target) return;
      const def = PROPERTIES_CATALOG.find((p) => p.id === target.defId);
      if (!def) return;

      const currMetrics = computeGameMetrics(curr);
      if (
        target.usage === 'mining' &&
        currMetrics.totalMachinesOwned > currMetrics.maxTotalMachineSlots - def.extraMachineSlots
      ) {
        retroAudio.playError();
        notify('Liberá máquinas primero: estás usando los espacios de este inmueble.', 'warning');
        return;
      }

      const salePriceUsd = Math.round(def.buyCostUsd * 0.85);
      const buyer = P2P_TRADER_NAMES[Math.floor(Math.random() * P2P_TRADER_NAMES.length)];
      retroAudio.playCoinPlin();
      setState((prev) => ({
        ...prev,
        usd: prev.usd + salePriceUsd,
        totalUsdEarned: prev.totalUsdEarned + salePriceUsd,
        ownedProperties: prev.ownedProperties.filter((p) => p.id !== ownedPropId),
      }));
      notify(`Vendiste ${def.name} a ${buyer} por +${formatUsd(salePriceUsd, 0)} USD.`, 'success');
    },
    [notify]
  );

  // Staking
  const createStake = useCallback(
    (poolId: string, amountBto: number) => {
      const pool = STAKING_POOLS.find((p) => p.id === poolId);
      if (!pool) return;
      const curr = stateRef.current;
      const amount = Math.floor(amountBto);

      if (amount < pool.minAmountBto) {
        retroAudio.playError();
        notify(`Mínimo para ${pool.name}: ${pool.minAmountBto} BTO.`, 'error');
        return;
      }
      if (curr.bitocoins < amount) {
        retroAudio.playError();
        notify('No tenés suficientes Bitocoins cosechados disponibles.', 'error');
        return;
      }

      const nowMs = Date.now();
      const rewardBto = amount * pool.interestRate;
      const stake: ActiveStake = {
        id: `stk_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
        poolId: pool.id,
        principalBto: amount,
        rewardBto,
        hashMultiplier: pool.hashMultiplier,
        startedAt: nowMs,
        unlocksAt: nowMs + pool.durationSec * 1000,
      };

      retroAudio.playStakingLock();
      setState((prev) => {
        const nextXp = prev.xp + 30;
        return {
          ...prev,
          bitocoins: prev.bitocoins - amount,
          activeStakes: [stake, ...prev.activeStakes],
          xp: nextXp,
          level: computeLevelFromXp(nextXp),
        };
      });
      notify(`Bloqueaste ${amount} BTO en ${pool.name} (x${pool.hashMultiplier} Hash).`, 'success');
    },
    [notify]
  );

  const claimStake = useCallback(
    (stakeId: string) => {
      const curr = stateRef.current;
      const target = curr.activeStakes.find((s) => s.id === stakeId);
      if (!target) return;
      if (Date.now() < target.unlocksAt) {
        retroAudio.playError();
        notify('Este pool todavía está bloqueado.', 'warning');
        return;
      }

      const payout = target.principalBto + target.rewardBto;
      retroAudio.playCoinPlin();
      setState((prev) => {
        const nextXp = prev.xp + 45;
        return {
          ...prev,
          bitocoins: prev.bitocoins + payout,
          totalBitocoinsEarned: prev.totalBitocoinsEarned + target.rewardBto,
          activeStakes: prev.activeStakes.filter((s) => s.id !== stakeId),
          xp: nextXp,
          level: computeLevelFromXp(nextXp),
        };
      });
      notify(`¡Staking cobrado! +${payout.toFixed(1)} BTO.`, 'success');
    },
    [notify]
  );

  // Google Play Billing IAPs
  const purchaseIapPackage = useCallback(
    async (sku: string) => {
      if (purchasingSku) return;
      const curr = stateRef.current;

      let pkg: IapPackageDef | undefined = ALL_STATIC_IAP_PRODUCTS.find((p) => p.sku === sku);
      if (!pkg && sku.startsWith('bitogranja_offline_hour_lvl_')) {
        if (curr.offlineHoursLevel >= MAX_OFFLINE_HOURS_LEVEL) {
          notify('Ya alcanzaste el límite máximo de 24h de minado offline.', 'info');
          return;
        }
        pkg = getOfflineUpgradePackage(curr.offlineHoursLevel);
      }
      if (!pkg) return;

      if (pkg.removesAds && curr.adsRemoved) {
        notify('Ya tenés el Pase Sin Publicidad Forzada activo.', 'info');
        return;
      }
      if (pkg.unlocksAutoPay && curr.autoPayPowerUnlocked) {
        notify('Ya tenés el Débito Automático de Luz desbloqueado.', 'info');
        return;
      }

      setPurchasingSku(sku);
      retroAudio.playClick();
      const result = await services.billing.purchaseProduct(pkg.sku);
      setPurchasingSku(null);

      if (!result.success) {
        retroAudio.playError();
        notify(result.errorMessage ?? 'Error al procesar pago.', 'error');
        return;
      }

      retroAudio.playCoinPlin();
      if (pkg.removesAds) {
        setInterstitialOpen(false);
      }

      const aporteDelta = result.validatedAporte ?? pkg.priceUsd;
      const nextAportes = Number((curr.totalAportes + aporteDelta).toFixed(2));
      const nextTier = computeInvestorTier(nextAportes);
      const unlockedVipSkin =
        nextTier.level >= 3 && !curr.ownedSkins.includes('skin_investor_citadel');

      setState((prev) => {
        const updatedAportes = Number((prev.totalAportes + aporteDelta).toFixed(2));
        const derivedTier = computeInvestorTier(updatedAportes);
        const nextSkins =
          derivedTier.level >= 3 && !prev.ownedSkins.includes('skin_investor_citadel')
            ? [...prev.ownedSkins, 'skin_investor_citadel']
            : prev.ownedSkins;

        return {
          ...prev,
          usd: prev.usd + pkg.rewardUsd,
          totalUsdEarned: prev.totalUsdEarned + pkg.rewardUsd,
          totalAportes: updatedAportes,
          nivelInversor: derivedTier.level,
          cryoCharges: prev.cryoCharges + pkg.rewardCryoCharges,
          adsRemoved: prev.adsRemoved || Boolean(pkg.removesAds),
          autoPayPowerUnlocked: prev.autoPayPowerUnlocked || Boolean(pkg.unlocksAutoPay),
          autoPayPowerEnabled: prev.autoPayPowerEnabled || Boolean(pkg.unlocksAutoPay),
          offlineHoursLevel: prev.offlineHoursLevel + (pkg.addsOfflineHours ?? 0),
          ownedSkins: nextSkins,
        };
      });

      // Invalidate client ranking cache so Top Inversores reflects the updated contribution
      services.investorRanking.invalidateCache();

      if (unlockedVipSkin) {
        notify(
          `¡Subiste a ${nextTier.name}! Desbloqueaste la Skin exclusiva Ciudadela Dorada VIP.`,
          'success'
        );
      } else if (pkg.removesAds) {
        notify(
          `¡Publicidad forzada eliminada! +${formatUsd(pkg.rewardUsd, 0)} USD virtuales acreditados.`,
          'success'
        );
      } else if (pkg.unlocksAutoPay) {
        notify(
          `¡Débito Automático de Luz activado! +${formatUsd(pkg.rewardUsd, 0)} USD virtuales.`,
          'success'
        );
      } else if (pkg.addsOfflineHours) {
        notify(
          `¡Recolección offline ampliada a ${BASE_OFFLINE_HOURS + curr.offlineHoursLevel + pkg.addsOfflineHours}h!`,
          'success'
        );
      } else {
        notify(
          `¡Aporte acreditado! +${formatUsd(pkg.rewardUsd, 0)} USD virtuales · Nivel ${nextTier.name}.`,
          'success'
        );
      }
    },
    [purchasingSku, notify]
  );

  /** Speed up an active repair immediately using Virtual USD */
  const speedUpRepair = useCallback(
    (repairJobId: string) => {
      const curr = stateRef.current;
      const job = curr.activeRepairs.find((r) => r.id === repairJobId);
      if (!job) return;
      const remainingSec = Math.max(1, Math.ceil((job.finishesAt - Date.now()) / 1000));
      const speedCost = getRepairSpeedUpCostUsd(remainingSec, job.costUsd);
      if (curr.usd < speedCost) {
        retroAudio.playError();
        notify(`Necesitás ${formatUsd(speedCost, 0)} USD virtuales para acelerar esta reparación.`, 'error');
        return;
      }

      retroAudio.playUpgrade();
      setState((prev) => {
        const nextBroken = { ...prev.brokenHardware };
        const currentBroken = nextBroken[job.hardwareId] ?? 0;
        if (currentBroken > 0) {
          nextBroken[job.hardwareId] = currentBroken - 1;
        }
        return {
          ...prev,
          usd: prev.usd - speedCost,
          brokenHardware: nextBroken,
          activeRepairs: prev.activeRepairs.filter((r) => r.id !== repairJobId),
        };
      });
      notify(`¡Reparación acelerada al instante por ${formatUsd(speedCost, 0)} USD!`, 'success');
    },
    [notify]
  );

  /** Unlock automatic electricity payment directly with Virtual USD */
  const unlockAutoPayWithVirtualUsd = useCallback(() => {
    const curr = stateRef.current;
    if (curr.autoPayPowerUnlocked) {
      notify('Ya tenés el Débito Automático de Luz desbloqueado.', 'info');
      return;
    }
    if (curr.usd < AUTOPAY_POWER_VIRTUAL_USD_COST) {
      retroAudio.playError();
      notify(
        `Necesitás ${formatUsd(AUTOPAY_POWER_VIRTUAL_USD_COST, 0)} USD virtuales para activar el débito automático.`,
        'error'
      );
      return;
    }
    retroAudio.playUpgrade();
    setState((prev) => ({
      ...prev,
      usd: prev.usd - AUTOPAY_POWER_VIRTUAL_USD_COST,
      autoPayPowerUnlocked: true,
      autoPayPowerEnabled: true,
    }));
    notify('¡Débito Automático de Luz activado con Dólar Virtual!', 'success');
  }, [notify]);

  /** Extend offline mining duration by +1h directly with Virtual USD */
  const upgradeOfflineHourWithVirtualUsd = useCallback(() => {
    const curr = stateRef.current;
    if (curr.offlineHoursLevel >= MAX_OFFLINE_HOURS_LEVEL) {
      notify('Ya alcanzaste el tope máximo de 24h de minado offline.', 'info');
      return;
    }
    const costUsd = getOfflineHourVirtualUsdCost(curr.offlineHoursLevel);
    if (curr.usd < costUsd) {
      retroAudio.playError();
      notify(`Necesitás ${formatUsd(costUsd, 0)} USD virtuales para sumar +1 hora offline.`, 'error');
      return;
    }
    retroAudio.playUpgrade();
    setState((prev) => ({
      ...prev,
      usd: prev.usd - costUsd,
      offlineHoursLevel: prev.offlineHoursLevel + 1,
    }));
    notify(
      `¡Minado offline ampliado a ${BASE_OFFLINE_HOURS + curr.offlineHoursLevel + 1}h con Dólar Virtual!`,
      'success'
    );
  }, [notify]);

  const toggleAutoPayPower = useCallback(() => {
    const curr = stateRef.current;
    if (!curr.autoPayPowerUnlocked) return;
    retroAudio.playClick();
    const next = !curr.autoPayPowerEnabled;
    setState((prev) => ({ ...prev, autoPayPowerEnabled: next }));
    notify(
      next ? 'Débito automático de luz ACTIVADO.' : 'Débito automático de luz PAUSADO.',
      'info'
    );
  }, [notify]);

  const buyOrEquipSkin = useCallback(
    (skinId: string | null) => {
      if (skinId === null) {
        retroAudio.playClick();
        setState((prev) => ({ ...prev, equippedSkinId: null }));
        notify('Volviste a los fondos evolutivos automáticos por nivel.', 'info');
        return;
      }

      const skin = ROOM_SKINS_CATALOG.find((s) => s.id === skinId);
      if (!skin) return;
      const curr = stateRef.current;
      const isVipUnlocked =
        skin.minInvestorLevel !== undefined && curr.nivelInversor >= skin.minInvestorLevel;

      if (curr.ownedSkins.includes(skinId) || isVipUnlocked) {
        retroAudio.playClick();
        const nextEquipped = curr.equippedSkinId === skinId ? null : skinId;
        setState((prev) => ({
          ...prev,
          ownedSkins: prev.ownedSkins.includes(skinId)
            ? prev.ownedSkins
            : [...prev.ownedSkins, skinId],
          equippedSkinId: nextEquipped,
        }));
        notify(
          nextEquipped ? `Skin activada: ${skin.name}` : 'Volviste al fondo evolutivo por nivel.',
          'info'
        );
        return;
      }

      if (skin.minInvestorLevel !== undefined) {
        retroAudio.playError();
        notify(
          `Exclusiva de Nivel de Inversor ${skin.minInvestorLevel} (Oro) o Top 3 del Ranking.`,
          'warning'
        );
        return;
      }

      const discountPct = computeDecorationStyleMetrics(curr.decorationPoints ?? 0).discountPct;
      const finalSkinCost = applyShopDiscount(skin.costUsd, discountPct);

      if (curr.usd < finalSkinCost) {
        retroAudio.playError();
        notify(`Necesitás ${formatUsd(finalSkinCost, 0)} USD virtuales.`, 'error');
        return;
      }

      retroAudio.playCoinPlin();
      setState((prev) => ({
        ...prev,
        usd: prev.usd - finalSkinCost,
        ownedSkins: [...prev.ownedSkins, skinId],
        equippedSkinId: skinId,
      }));
      notify(
        discountPct > 0
          ? `¡Desbloqueaste ${skin.name} con -${discountPct}% de descuento!`
          : `¡Desbloqueaste y equipaste la skin ${skin.name}!`,
        'success'
      );
    },
    [notify]
  );

  const buyOrToggleCosmetic = useCallback(
    (cosmeticId: string) => {
      const def = COSMETICS_CATALOG.find((c) => c.id === cosmeticId);
      if (!def) return;
      const curr = stateRef.current;

      if (curr.ownedCosmetics.includes(cosmeticId)) {
        retroAudio.playClick();
        const isEquipped = curr.equippedCosmetics.includes(cosmeticId);
        setState((prev) => ({
          ...prev,
          equippedCosmetics: isEquipped
            ? prev.equippedCosmetics.filter((id) => id !== cosmeticId)
            : [...prev.equippedCosmetics, cosmeticId],
        }));
        notify(isEquipped ? `Guardaste ${def.name}.` : `Colocaste ${def.name} en tu sala.`, 'info');
        return;
      }

      const discountPct = computeDecorationStyleMetrics(curr.decorationPoints ?? 0).discountPct;
      const finalCost = applyShopDiscount(def.costUsd, discountPct);

      if (curr.usd < finalCost) {
        retroAudio.playError();
        notify(`Necesitás ${formatUsd(finalCost, 0)} USD virtuales.`, 'error');
        return;
      }

      retroAudio.playCoinPlin();
      setState((prev) => ({
        ...prev,
        usd: prev.usd - finalCost,
        ownedCosmetics: [...prev.ownedCosmetics, cosmeticId],
        equippedCosmetics: [...prev.equippedCosmetics, cosmeticId],
        decorationPoints: (prev.decorationPoints ?? 0) + 15,
      }));
      notify(
        def.minigameType
          ? `¡Compraste ${def.name} (+15 Pts Estilo) y desbloqueaste su Minijuego!`
          : `¡Desbloqueaste ${def.name} (+15 Pts Estilo)!`,
        'success'
      );
    },
    [notify]
  );

  /** Interactive 2.5D decoration tap: grants +10 Pts Decoración and opens minigame if supported */
  const decorTapCooldownsRef = useRef<Record<string, number>>({});
  const interactWithDecoration = useCallback(
    (
      cosmeticId: string
    ): {
      pointsAwarded: number;
      minigameType?: MinigameType;
      unlockedDiscountPct?: number;
    } => {
      const def = COSMETICS_CATALOG.find((c) => c.id === cosmeticId);
      if (!def) return { pointsAwarded: 0 };

      const now = Date.now();
      const lastTap = decorTapCooldownsRef.current[cosmeticId] ?? 0;
      const onCooldown = now - lastTap < 4000;

      let pointsAwarded = 0;
      let unlockedDiscountPct: number | undefined;

      if (!onCooldown) {
        decorTapCooldownsRef.current[cosmeticId] = now;
        pointsAwarded = def.pointsOnTap;
        const curr = stateRef.current;
        const prevDiscount = computeDecorationStyleMetrics(curr.decorationPoints ?? 0).discountPct;
        const nextPoints = (curr.decorationPoints ?? 0) + pointsAwarded;
        const nextDiscount = computeDecorationStyleMetrics(nextPoints).discountPct;

        retroAudio.playCoinPlin();
        setState((prev) => ({
          ...prev,
          decorationPoints: (prev.decorationPoints ?? 0) + pointsAwarded,
        }));

        if (nextDiscount > prevDiscount) {
          unlockedDiscountPct = nextDiscount;
          notify(
            `¡Nuevo nivel de estilo! -${nextDiscount}% DESCUENTO EN TIENDA activado.`,
            'success'
          );
        }
      } else {
        retroAudio.playClick();
      }

      return {
        pointsAwarded,
        minigameType: def.minigameType,
        unlockedDiscountPct,
      };
    },
    [notify]
  );

  /** Rewards from completing a fast decorative minigame (Circuit Repair, Mining Puzzle, Pixel Arcade) */
  const completeMinigame = useCallback(
    (type: MinigameType, score: number) => {
      const clampedScore = Math.max(1, Math.min(100, Math.round(score)));
      const bonusPoints = Math.round(30 + clampedScore * 0.45);
      const curr = stateRef.current;
      const rewardUsd = Math.max(45, Math.round((35 + curr.level * 18) * (0.7 + clampedScore / 100)));
      const rewardXp = Math.round(35 + clampedScore * 0.6);
      const prevDiscount = computeDecorationStyleMetrics(curr.decorationPoints ?? 0).discountPct;
      const nextDiscount = computeDecorationStyleMetrics(
        (curr.decorationPoints ?? 0) + bonusPoints
      ).discountPct;

      retroAudio.playUpgrade();
      setState((prev) => {
        const nextXp = prev.xp + rewardXp;
        return {
          ...prev,
          usd: prev.usd + rewardUsd,
          totalUsdEarned: prev.totalUsdEarned + rewardUsd,
          xp: nextXp,
          level: computeLevelFromXp(nextXp),
          decorationPoints: (prev.decorationPoints ?? 0) + bonusPoints,
          minigameBoostUntil: Date.now() + 120_000, // +50% hashrate for 2 min
        };
      });

      const titleMap: Record<MinigameType, string> = {
        circuit_repair: 'Reparación de Circuitos',
        mining_puzzle: 'Puzzle de Minería',
        pixel_arcade: 'Arcade Pixel',
      };

      if (nextDiscount > prevDiscount) {
        notify(
          `¡${titleMap[type]} superado! +${bonusPoints} Pts · +${formatUsd(rewardUsd, 0)} · -${nextDiscount}% TIENDA +50% Hash (2m)`,
          'success'
        );
      } else {
        notify(
          `¡${titleMap[type]} superado! +${bonusPoints} Pts Decoración · +${formatUsd(rewardUsd, 0)} · +50% Hash (2m)`,
          'success'
        );
      }
    },
    [notify]
  );

  const updatePlayerName = useCallback(
    (name: string) => {
      const clean = name.trim().slice(0, 16);
      if (!clean) return;
      setState((prev) => ({ ...prev, playerName: clean }));
      notify(`Apodo actualizado a "${clean}".`, 'info');
    },
    [notify]
  );

  const dismissOfflineSummary = useCallback(() => {
    retroAudio.playCoinPlin();
    setOfflineSummary(null);
  }, []);

  const closeInterstitial = useCallback(() => {
    retroAudio.playClick();
    setInterstitialOpen(false);
  }, []);

  const resetProgress = useCallback(async () => {
    const uid = user?.uid ?? stateRef.current.playerId ?? 'guest_local';
    const result = await resetCurrentUserToLevelOne(uid, 'Minero Retro');
    setState(result.freshState);
    prevRoomTierIdRef.current = computeGameMetrics(result.freshState).roomTier.id;
    prevPowerCutRef.current = false;
    notify(result.message, 'info');
  }, [user, notify]);

  return {
    user,
    state,
    metrics,
    hydrated,
    offlineSummary,
    toast,
    rewardedAdStatus,
    purchasingSku,
    interstitialOpen,
    overheatThreshold: OVERHEAT_THRESHOLD_C,
    maybeTriggerMapMarketInterstitial,
    harvestBitocoins,
    watchRewardedVideo,
    useCryoCharge,
    claimDailyGoal,
    payElectricityBill,
    toggleAutoPayPower,
    unlockAutoPayWithVirtualUsd,
    upgradeOfflineHourWithVirtualUsd,
    sellBtoForUsd,
    buyBtoWithUsd,
    openLeveragedPosition,
    closeLeveragedPosition,
    buyHardware,
    sellHardwareUnit,
    startRepairHardware,
    speedUpRepair,
    upgradeHardwareFirmware,
    buyCooling,
    buyProperty,
    rentProperty,
    acceptP2PListing,
    togglePropertyRentOut,
    sellOwnedProperty,
    createStake,
    claimStake,
    purchaseIapPackage,
    buyOrEquipSkin,
    buyOrToggleCosmetic,
    interactWithDecoration,
    completeMinigame,
    updatePlayerName,
    dismissOfflineSummary,
    closeInterstitial,
    resetProgress,
  };
}
