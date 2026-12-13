import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { retroAudio } from '../audio/retroAudio';
import {
  AMBIENT_TEMP_C,
  COOLING_CATALOG,
  COSMETICS_CATALOG,
  HARDWARE_CATALOG,
  IAP_PACKAGES,
  OVERHEAT_THRESHOLD_C,
  STAKING_POOLS,
} from '../data/catalog';
import {
  MARKET_TICK_MS,
  REGIME_PROFILES,
  stepMarketTick,
} from '../engine/marketEngine';
import {
  computeGameMetrics,
  computeLevelFromXp,
  createInitialGameState,
  getCoolingUnitCostUsd,
  getHardwareUnitCostUsd,
  getHardwareUpgradeCostUsd,
  stepSimulation,
} from '../engine/miningEngine';
import type {
  ActiveStake,
  AuthUser,
  GameState,
  OfflineEarningsSummary,
} from '../models/game';
import { services } from '../services';
import { formatBto, formatUsd } from '../utils/format';

export interface ToastNotice {
  id: number;
  message: string;
  tone: 'info' | 'success' | 'warning' | 'error';
}

export function useBitogranjaGame(simulationActive: boolean) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [state, setState] = useState<GameState>(() => createInitialGameState());
  const [hydrated, setHydrated] = useState(false);
  const [offlineSummary, setOfflineSummary] = useState<OfflineEarningsSummary | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const [adCoolingProgress, setAdCoolingProgress] = useState<number | null>(null);
  const [purchasingSku, setPurchasingSku] = useState<string | null>(null);

  const stateRef = useRef<GameState>(state);
  stateRef.current = state;

  const prevOverheatRef = useRef<boolean>(false);
  const prevPowerCutRef = useRef<boolean>(false);
  const prevRoomTierIdRef = useRef<string>('gamer_room');

  const notify = useCallback((message: string, tone: ToastNotice['tone'] = 'info') => {
    const id = Date.now() + Math.random();
    setToast({ id, message, tone });
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3400);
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
      if (loaded.offlineSummary && loaded.offlineSummary.earnedBitocoins >= 0.25) {
        setOfflineSummary(loaded.offlineSummary);
      }
      setHydrated(true);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Main 10Hz mining + thermal + electricity billing loop
  useEffect(() => {
    if (!hydrated || !simulationActive) return;

    let lastTick = performance.now();
    const tickId = window.setInterval(() => {
      const nowPerf = performance.now();
      const deltaSec = Math.min(1.0, (nowPerf - lastTick) / 1000);
      lastTick = nowPerf;
      setState((prev) => stepSimulation(prev, deltaSec, Date.now()));
    }, 100);

    return () => window.clearInterval(tickId);
  }, [hydrated, simulationActive]);

  // Live BTO/USD Market simulation loop (random bull/bear/crash/moon cycles)
  useEffect(() => {
    if (!hydrated || !simulationActive) return;

    const marketId = window.setInterval(() => {
      let changedTo: string | null = null;
      let changedTone: ToastNotice['tone'] = 'info';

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
        return {
          ...prev,
          market: nextMarket,
        };
      });

      if (changedTo) {
        notify(changedTo, changedTone);
      }
    }, MARKET_TICK_MS);

    return () => window.clearInterval(marketId);
  }, [hydrated, simulationActive, notify]);

  // Automatic localStorage save every 4 seconds & on visibilitychange/unload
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

  // Alert SFX & notification on overheat, power cut, or room tier evolution
  useEffect(() => {
    if (!simulationActive) return;
    if (metrics.isOverheating && !prevOverheatRef.current) {
      retroAudio.playOverheatAlert();
      notify('¡Temperatura >80°C! Rendimiento reducido. Enfriá los rigs.', 'warning');
    }
    prevOverheatRef.current = metrics.isOverheating;

    if (state.isPowerCut && !prevPowerCutRef.current) {
      retroAudio.playOverheatAlert();
      notify('¡CORTE DE LUZ! Vendé BTO en el Mercado y pagá la factura en USD.', 'error');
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

  const tapRoom = useCallback((): { cooledC: number; bonusBto: number; dynamoMode: boolean } => {
    const curr = stateRef.current;
    const currMetrics = computeGameMetrics(curr);

    // Emergency hand-crank dynamo when power is cut so the player can never soft-lock
    if (curr.isPowerCut) {
      const emergencyBto = 0.35;
      retroAudio.playClick();
      setState((prev) => ({
        ...prev,
        bitocoins: prev.bitocoins + emergencyBto,
        totalBitocoinsEarned: prev.totalBitocoinsEarned + emergencyBto,
      }));
      return { cooledC: 0, bonusBto: emergencyBto, dynamoMode: true };
    }

    const coolAmount = Math.min(curr.temperature - AMBIENT_TEMP_C, currMetrics.tapCoolPower);
    const bonusBto = Math.max(0.06, currMetrics.bitocoinsPerSec * 0.25);

    if (coolAmount > 0.3) {
      retroAudio.playCool(false);
    } else {
      retroAudio.playClick();
    }

    setState((prev) => {
      const nextXp = prev.xp + 0.25;
      return {
        ...prev,
        temperature: Math.max(AMBIENT_TEMP_C, prev.temperature - currMetrics.tapCoolPower),
        bitocoins: prev.bitocoins + bonusBto,
        totalBitocoinsEarned: prev.totalBitocoinsEarned + bonusBto,
        xp: nextXp,
        level: computeLevelFromXp(nextXp),
      };
    });

    return { cooledC: Math.max(0, coolAmount), bonusBto, dynamoMode: false };
  }, []);

  const triggerCryoCooldown = useCallback(
    async (useRewardedAd: boolean) => {
      const curr = stateRef.current;
      if (!useRewardedAd) {
        if (curr.cryoCharges <= 0) {
          retroAudio.playError();
          notify('Sin cargas Cryo. Usá el enfriamiento por anuncio o la tienda.', 'error');
          return;
        }
        retroAudio.playCool(true);
        setState((prev) => ({
          ...prev,
          cryoCharges: Math.max(0, prev.cryoCharges - 1),
          temperature: AMBIENT_TEMP_C,
        }));
        notify('¡Enfriamiento Criogénico aplicado! Rigs a 28°C.', 'success');
        return;
      }

      if (adCoolingProgress !== null) return;
      retroAudio.playClick();
      const completed = await services.ads.showCoolingRewardedAd((sec) => {
        setAdCoolingProgress(sec > 0 ? sec : null);
      });

      if (completed) {
        retroAudio.playCool(true);
        setState((prev) => ({
          ...prev,
          temperature: AMBIENT_TEMP_C,
        }));
        notify('¡Anuncio completado! Temperatura restaurada a 28°C.', 'success');
      }
    },
    [adCoolingProgress, notify]
  );

  const payElectricityBill = useCallback(() => {
    const curr = stateRef.current;
    if (curr.electricityBillUsd <= 0.005) {
      retroAudio.playClick();
      notify('Tu factura eléctrica ya está al día.', 'info');
      return;
    }
    if (curr.usd <= 0.01) {
      retroAudio.playError();
      notify('No tenés USD. Cambiá BTO por USD en la pestaña MERCADO.', 'error');
      return;
    }

    const currMetrics = computeGameMetrics(curr);
    const payment = Math.min(curr.usd, curr.electricityBillUsd);
    const remainingBill = Math.max(0, curr.electricityBillUsd - payment);
    const restoredPower =
      curr.isPowerCut && remainingBill <= currMetrics.maxUnpaidBillUsd * 0.85;

    retroAudio.playCoinPlin();
    setState((prev) => {
      const nextBill = Math.max(0, prev.electricityBillUsd - payment);
      const nextCut = prev.isPowerCut ? nextBill > currMetrics.maxUnpaidBillUsd * 0.85 : false;
      return {
        ...prev,
        usd: Math.max(0, prev.usd - payment),
        electricityBillUsd: nextBill,
        totalPowerPaidUsd: prev.totalPowerPaidUsd + payment,
        isPowerCut: nextCut,
      };
    });

    if (restoredPower) {
      notify(`¡Luz reconectada! Pagaste ${formatUsd(payment)} USD.`, 'success');
    } else if (remainingBill <= 0.01) {
      notify(`Factura de luz pagada (${formatUsd(payment)} USD).`, 'success');
    } else {
      notify(
        `Pago parcial de ${formatUsd(payment)} USD. Restan ${formatUsd(remainingBill)}.`,
        'warning'
      );
    }
  }, [notify]);

  const sellBtoForUsd = useCallback(
    (btoAmount: number) => {
      const curr = stateRef.current;
      const amount = Math.min(curr.bitocoins, Math.max(0, btoAmount));
      if (amount < 0.05) {
        retroAudio.playError();
        notify('No tenés suficientes BTO para vender.', 'error');
        return;
      }

      const usdReceived = amount * curr.market.priceUsd;
      retroAudio.playCoinPlin();
      setState((prev) => ({
        ...prev,
        bitocoins: Math.max(0, prev.bitocoins - amount),
        usd: prev.usd + usdReceived,
        totalUsdEarned: prev.totalUsdEarned + usdReceived,
      }));
      notify(
        `Vendiste ${formatBto(amount, 2)} BTO a ${formatUsd(curr.market.priceUsd)} → +${formatUsd(usdReceived)} USD`,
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
      }));
      notify(
        `Compraste ${formatBto(btoReceived, 2)} BTO a ${formatUsd(curr.market.priceUsd)} (-${formatUsd(spend)} USD)`,
        'info'
      );
    },
    [notify]
  );

  const buyHardware = useCallback(
    (defId: string) => {
      const def = HARDWARE_CATALOG.find((h) => h.id === defId);
      if (!def) return;
      const curr = stateRef.current;
      if (curr.level < def.unlockLevel) {
        retroAudio.playError();
        notify(`Requiere Nivel ${def.unlockLevel} para desbloquear.`, 'error');
        return;
      }
      const owned = curr.ownedHardware[defId] ?? 0;
      const costUsd = getHardwareUnitCostUsd(defId, owned);
      if (curr.usd < costUsd) {
        retroAudio.playError();
        notify('USD insuficientes. Vendé BTO en la pestaña MERCADO.', 'error');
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
        };
      });
      notify(`Compraste ${def.name} por ${formatUsd(costUsd)} (+${def.xpPerPurchase} XP).`, 'success');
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
      const costUsd = getHardwareUpgradeCostUsd(defId, upgLvl);
      if (curr.usd < costUsd) {
        retroAudio.playError();
        notify('USD insuficientes para overclock BIOS.', 'error');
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
        };
      });
      notify(`BIOS v${upgLvl + 2} instalado en ${def.name} (+22% Hash).`, 'success');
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
        notify('USD insuficientes. Vendé BTO en el Mercado.', 'error');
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
          temperature: Math.max(AMBIENT_TEMP_C, prev.temperature - 8),
          xp: nextXp,
          level: computeLevelFromXp(nextXp),
        };
      });
      notify(`Instalaste ${def.name} por ${formatUsd(costUsd)}.`, 'success');
    },
    [notify]
  );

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
        notify('No tenés suficientes Bitocoins disponibles.', 'error');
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
      notify(`Bloqueaste ${amount} BTO en ${pool.name} (x${pool.hashMultiplier} Hash activo).`, 'success');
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
      notify(`¡Recompensa cobrada! +${payout.toFixed(1)} BTO.`, 'success');
    },
    [notify]
  );

  const purchaseIapPackage = useCallback(
    async (sku: string) => {
      if (purchasingSku) return;
      const pkg = IAP_PACKAGES.find((p) => p.sku === sku);
      if (!pkg) return;

      setPurchasingSku(sku);
      retroAudio.playClick();
      const result = await services.billing.purchaseProduct(sku);
      setPurchasingSku(null);

      if (!result.success) {
        retroAudio.playError();
        notify(result.errorMessage ?? 'Error al procesar compra.', 'error');
        return;
      }

      retroAudio.playCoinPlin();
      setState((prev) => ({
        ...prev,
        usd: prev.usd + pkg.rewardUsd,
        totalUsdEarned: prev.totalUsdEarned + pkg.rewardUsd,
        neonGems: prev.neonGems + pkg.rewardGems,
        cryoCharges: prev.cryoCharges + pkg.rewardCryoCharges,
      }));
      notify(`Compra simulada OK (${pkg.name}) · +${formatUsd(pkg.rewardUsd)}`, 'success');
    },
    [purchasingSku, notify]
  );

  const buyOrToggleCosmetic = useCallback(
    (cosmeticId: string, payWith: 'gems' | 'usd' = 'usd') => {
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

      if (payWith === 'gems') {
        if (curr.neonGems < def.costGems) {
          retroAudio.playError();
          notify('Gemas Neón insuficientes.', 'error');
          return;
        }
        retroAudio.playCoinPlin();
        setState((prev) => ({
          ...prev,
          neonGems: prev.neonGems - def.costGems,
          ownedCosmetics: [...prev.ownedCosmetics, cosmeticId],
          equippedCosmetics: [...prev.equippedCosmetics, cosmeticId],
        }));
        notify(`¡Desbloqueaste y equipaste ${def.name}!`, 'success');
      } else {
        if (curr.usd < def.costUsd) {
          retroAudio.playError();
          notify('USD insuficientes.', 'error');
          return;
        }
        retroAudio.playCoinPlin();
        setState((prev) => ({
          ...prev,
          usd: prev.usd - def.costUsd,
          ownedCosmetics: [...prev.ownedCosmetics, cosmeticId],
          equippedCosmetics: [...prev.equippedCosmetics, cosmeticId],
        }));
        notify(`¡Desbloqueaste y equipaste ${def.name}!`, 'success');
      }
    },
    [notify]
  );

  const dismissOfflineSummary = useCallback(() => {
    retroAudio.playCoinPlin();
    setOfflineSummary(null);
  }, []);

  const resetProgress = useCallback(async () => {
    const uid = user?.uid ?? 'guest_local';
    const fresh = await services.persistence.resetState(uid);
    setState(fresh);
    prevRoomTierIdRef.current = computeGameMetrics(fresh).roomTier.id;
    prevPowerCutRef.current = false;
    notify('Partida reiniciada desde cero.', 'info');
  }, [user, notify]);

  return {
    user,
    state,
    metrics,
    hydrated,
    offlineSummary,
    toast,
    adCoolingProgress,
    purchasingSku,
    overheatThreshold: OVERHEAT_THRESHOLD_C,
    tapRoom,
    triggerCryoCooldown,
    payElectricityBill,
    sellBtoForUsd,
    buyBtoWithUsd,
    buyHardware,
    upgradeHardwareFirmware,
    buyCooling,
    createStake,
    claimStake,
    purchaseIapPackage,
    buyOrToggleCosmetic,
    dismissOfflineSummary,
    resetProgress,
  };
}
