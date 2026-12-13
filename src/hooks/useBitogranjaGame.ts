import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { retroAudio } from '../audio/retroAudio';
import {
  AMBIENT_TEMP_C,
  ASIC_RENTAL_CATALOG,
  COOLING_CATALOG,
  COSMETICS_CATALOG,
  HARDWARE_CATALOG,
  IAP_PACKAGES,
  OVERHEAT_THRESHOLD_C,
  STAKING_POOLS,
} from '../data/catalog';
import {
  computeGameMetrics,
  computeLevelFromXp,
  createInitialGameState,
  getCoolingUnitCost,
  getHardwareUnitCost,
  getHardwareUpgradeCost,
  stepSimulation,
} from '../engine/miningEngine';
import type {
  ActiveAsicRental,
  ActiveStake,
  AuthUser,
  GameState,
  OfflineEarningsSummary,
} from '../models/game';
import { services } from '../services';
import { getTodayDateKey } from '../utils/format';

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
  const prevRoomTierIdRef = useRef<string>('gamer_room');

  const notify = useCallback((message: string, tone: ToastNotice['tone'] = 'info') => {
    const id = Date.now() + Math.random();
    setToast({ id, message, tone });
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3200);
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
      if (loaded.offlineSummary && loaded.offlineSummary.earnedBitocoins >= 0.5) {
        setOfflineSummary(loaded.offlineSummary);
      }
      setHydrated(true);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Main 10Hz mining simulation loop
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

  // Alert SFX & notification on overheat transition or room tier evolution
  useEffect(() => {
    if (!simulationActive) return;
    if (metrics.isOverheating && !prevOverheatRef.current) {
      retroAudio.playOverheatAlert();
      notify('¡Temperatura >80°C! Rendimiento reducido. Enfriá los rigs.', 'warning');
    }
    prevOverheatRef.current = metrics.isOverheating;

    if (hydrated && metrics.roomTier.id !== prevRoomTierIdRef.current) {
      prevRoomTierIdRef.current = metrics.roomTier.id;
      retroAudio.playUpgrade();
      notify(`¡Evolucionaste a: ${metrics.roomTier.name}!`, 'success');
    }
  }, [metrics.isOverheating, metrics.roomTier.id, metrics.roomTier.name, simulationActive, hydrated, notify]);

  const tapRoom = useCallback((): { cooledC: number; bonusBto: number } => {
    const curr = stateRef.current;
    const currMetrics = computeGameMetrics(curr);
    const coolAmount = Math.min(curr.temperature - AMBIENT_TEMP_C, currMetrics.tapCoolPower);
    // Manual hash click yields a crisp instant Bitocoin bonus scaled with production
    const bonusBto = Math.max(0.35, currMetrics.bitocoinsPerSec * 0.45);

    if (coolAmount > 0.3) {
      retroAudio.playCool(false);
    } else {
      retroAudio.playClick();
    }

    setState((prev) => {
      const nextXp = prev.xp + 0.8;
      return {
        ...prev,
        temperature: Math.max(AMBIENT_TEMP_C, prev.temperature - currMetrics.tapCoolPower),
        bitocoins: prev.bitocoins + bonusBto,
        totalBitocoinsEarned: prev.totalBitocoinsEarned + bonusBto,
        xp: nextXp,
        level: computeLevelFromXp(nextXp),
      };
    });

    return { cooledC: Math.max(0, coolAmount), bonusBto };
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
      const cost = getHardwareUnitCost(defId, owned);
      if (curr.bitocoins < cost) {
        retroAudio.playError();
        notify('Bitocoins insuficientes.', 'error');
        return;
      }

      retroAudio.playUpgrade();
      setState((prev) => {
        const nextXp = prev.xp + def.xpPerPurchase;
        return {
          ...prev,
          bitocoins: prev.bitocoins - cost,
          ownedHardware: {
            ...prev.ownedHardware,
            [defId]: (prev.ownedHardware[defId] ?? 0) + 1,
          },
          xp: nextXp,
          level: computeLevelFromXp(nextXp),
        };
      });
      notify(`Compraste ${def.name} (+${def.xpPerPurchase} XP).`, 'success');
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
      const cost = getHardwareUpgradeCost(defId, upgLvl);
      if (curr.bitocoins < cost) {
        retroAudio.playError();
        notify('Bitocoins insuficientes para overclock.', 'error');
        return;
      }

      retroAudio.playUpgrade();
      setState((prev) => {
        const nextXp = prev.xp + Math.round(def.xpPerPurchase * 0.8);
        return {
          ...prev,
          bitocoins: prev.bitocoins - cost,
          hardwareUpgrades: {
            ...prev.hardwareUpgrades,
            [defId]: (prev.hardwareUpgrades[defId] ?? 0) + 1,
          },
          xp: nextXp,
          level: computeLevelFromXp(nextXp),
        };
      });
      notify(`Overclock BIOS v${upgLvl + 2} instalado en ${def.name} (+25% Hash).`, 'success');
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
      const cost = getCoolingUnitCost(defId, owned);
      if (curr.bitocoins < cost) {
        retroAudio.playError();
        notify('Bitocoins insuficientes.', 'error');
        return;
      }

      retroAudio.playCool(true);
      setState((prev) => {
        const nextXp = prev.xp + def.xpPerPurchase;
        return {
          ...prev,
          bitocoins: prev.bitocoins - cost,
          ownedCooling: {
            ...prev.ownedCooling,
            [defId]: (prev.ownedCooling[defId] ?? 0) + 1,
          },
          temperature: Math.max(AMBIENT_TEMP_C, prev.temperature - 8),
          xp: nextXp,
          level: computeLevelFromXp(nextXp),
        };
      });
      notify(`Instalaste ${def.name}.`, 'success');
    },
    [notify]
  );

  const rentAsic = useCallback(
    (rentalId: string) => {
      const def = ASIC_RENTAL_CATALOG.find((r) => r.id === rentalId);
      if (!def) return;
      const nowMs = Date.now();
      const todayKey = getTodayDateKey(nowMs);
      const curr = stateRef.current;

      if (curr.level < def.unlockLevel) {
        retroAudio.playError();
        notify(`Requiere Nivel ${def.unlockLevel}.`, 'error');
        return;
      }

      const counts = curr.dailyRentalUsage.dateKey === todayKey ? curr.dailyRentalUsage.counts : {};
      const usedToday = counts[rentalId] ?? 0;
      if (usedToday >= def.dailyLimit) {
        retroAudio.playError();
        notify(`Límite diario alcanzado (${def.dailyLimit}/${def.dailyLimit}). Volvé mañana.`, 'warning');
        return;
      }

      if (curr.bitocoins < def.costBto) {
        retroAudio.playError();
        notify('Bitocoins insuficientes para alquilar este ASIC.', 'error');
        return;
      }

      retroAudio.playUpgrade();
      const rental: ActiveAsicRental = {
        instanceId: `rent_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
        defId: def.id,
        startedAt: nowMs,
        expiresAt: nowMs + def.durationSec * 1000,
      };

      setState((prev) => {
        const prevCounts =
          prev.dailyRentalUsage.dateKey === todayKey ? prev.dailyRentalUsage.counts : {};
        const nextXp = prev.xp + 65;
        return {
          ...prev,
          bitocoins: prev.bitocoins - def.costBto,
          activeRentals: [...prev.activeRentals, rental],
          dailyRentalUsage: {
            dateKey: todayKey,
            counts: {
              ...prevCounts,
              [rentalId]: (prevCounts[rentalId] ?? 0) + 1,
            },
          },
          xp: nextXp,
          level: computeLevelFromXp(nextXp),
        };
      });
      notify(`¡${def.name} activado por 24 horas!`, 'success');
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
        bitocoins: prev.bitocoins + pkg.rewardBto,
        totalBitocoinsEarned: prev.totalBitocoinsEarned + pkg.rewardBto,
        neonGems: prev.neonGems + pkg.rewardGems,
        cryoCharges: prev.cryoCharges + pkg.rewardCryoCharges,
      }));
      notify(`Compra simulada OK (${pkg.name}) · ID ${result.transactionId?.slice(-6)}`, 'success');
    },
    [purchasingSku, notify]
  );

  const buyOrToggleCosmetic = useCallback(
    (cosmeticId: string, payWith: 'gems' | 'bto' = 'bto') => {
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
        if (curr.bitocoins < def.costBto) {
          retroAudio.playError();
          notify('Bitocoins insuficientes.', 'error');
          return;
        }
        retroAudio.playCoinPlin();
        setState((prev) => ({
          ...prev,
          bitocoins: prev.bitocoins - def.costBto,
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
    buyHardware,
    upgradeHardwareFirmware,
    buyCooling,
    rentAsic,
    createStake,
    claimStake,
    purchaseIapPackage,
    buyOrToggleCosmetic,
    dismissOfflineSummary,
    resetProgress,
  };
}
