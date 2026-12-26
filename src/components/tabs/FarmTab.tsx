import React, { useEffect, useState } from 'react';
import {
  AMBIENT_TEMP_C,
  BILLING_CYCLE_DAYS,
  COOLING_CATALOG,
  HARDWARE_CATALOG,
  MAX_BIOS_UPGRADES_PER_TYPE,
  MAX_TEMP_C,
  OVERHEAT_THRESHOLD_C,
} from '../../data/catalog';
import {
  computeThermalBreakChance,
  getCoolingUnitCostUsd,
  getHardwareUnitCostUsd,
  getHardwareUpgradeCostUsd,
  getRepairQuote,
  getRepairSpeedUpCostUsd,
} from '../../engine/miningEngine';
import type {
  DailyGoalItem,
  GameMetrics,
  GameState,
  MinigameType,
  RewardedAdKind,
} from '../../models/game';
import { formatBto, formatDuration, formatHashrate, formatUsd, formatWatts } from '../../utils/format';
import { MiningRoomStage, type HarvestParticle } from '../MiningRoomStage';

interface FarmTabProps {
  state: GameState;
  metrics: GameMetrics;
  rewardedAdStatus: { kind: RewardedAdKind; remainingSec: number } | null;
  onHarvest: () => number;
  onWatchRewardedVideo: (kind: RewardedAdKind) => void;
  onUseCryoCharge: () => void;
  onPayElectricity: () => void;
  onClaimDailyGoal: (goalId: DailyGoalItem['id']) => void;
  onBuyHardware: (id: string) => void;
  onSellHardware: (id: string) => void;
  onRepairHardware: (id: string) => void;
  onSpeedUpRepair: (repairJobId: string) => void;
  onUpgradeHardware: (id: string) => void;
  onBuyCooling: (id: string) => void;
  onGoToMap: () => void;
  onInteractDecoration: (
    cosmeticId: string
  ) => {
    pointsAwarded: number;
    minigameType?: MinigameType;
    unlockedDiscountPct?: number;
  };
  onLaunchMinigame: (type: MinigameType) => void;
}

export const FarmTab: React.FC<FarmTabProps> = ({
  state,
  metrics,
  rewardedAdStatus,
  onHarvest,
  onWatchRewardedVideo,
  onUseCryoCharge,
  onPayElectricity,
  onClaimDailyGoal,
  onBuyHardware,
  onSellHardware,
  onRepairHardware,
  onSpeedUpRepair,
  onUpgradeHardware,
  onBuyCooling,
  onGoToMap,
  onInteractDecoration,
  onLaunchMinigame,
}) => {
  const [drawerOpen, setDrawerOpen] = useState<'none' | 'hardware' | 'goals'>('none');
  const [hwSubTab, setHwSubTab] = useState<'rigs' | 'cooling'>('rigs');
  const [particles, setParticles] = useState<HarvestParticle[]>([]);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const handleHarvestClick = () => {
    const harvested = onHarvest();
    if (harvested <= 0) return;

    const baseId = Date.now();
    const burst: HarvestParticle[] = [
      {
        id: baseId,
        xPct: 50,
        yPct: 58,
        label: `+${formatBto(harvested, 2)} BTO`,
        isCoin: false,
      },
      ...Array.from({ length: 6 }).map((_, i) => ({
        id: baseId + i + 1,
        xPct: 24 + i * 10 + (Math.random() * 6 - 3),
        yPct: 52 + (Math.random() * 14 - 7),
        label: '',
        isCoin: true,
      })),
    ];

    setParticles((prev) => [...prev.slice(-10), ...burst]);
    window.setTimeout(() => {
      setParticles((prev) => prev.filter((p) => p.id < baseId || p.id > baseId + 10));
    }, 950);
  };

  const temp = state.temperature;
  const tempPct = Math.min(
    100,
    Math.max(0, ((temp - AMBIENT_TEMP_C) / (MAX_TEMP_C - AMBIENT_TEMP_C)) * 100)
  );
  const thresholdPct =
    ((OVERHEAT_THRESHOLD_C - AMBIENT_TEMP_C) / (MAX_TEMP_C - AMBIENT_TEMP_C)) * 100;
  const tempColor = metrics.isOverheating ? '#ff3355' : temp >= 60 ? '#f5aa14' : '#12d6f5';
  const maxStress = Math.max(0, ...Object.values(state.thermalStress));
  const breakRiskPct = metrics.isOverheating
    ? Math.round(computeThermalBreakChance(temp, maxStress) * 100)
    : 0;

  const harvestBoostRemSec = Math.max(0, Math.ceil((state.harvestBoostUntil - nowMs) / 1000));
  const energyBoostRemSec = Math.max(0, Math.ceil((state.energyBoostUntil - nowMs) / 1000));

  const dailyGoals = state.dailyGoals.goals;
  const claimableGoals = dailyGoals.filter((g) => !g.claimed && g.progress >= g.target);
  const activeGoal =
    claimableGoals[0] ?? dailyGoals.find((g) => !g.claimed) ?? dailyGoals[dailyGoals.length - 1];

  const totalDue = state.overdueBillUsd + state.electricityBillUsd + metrics.monthlyRentDueUsd;
  const canPayPower = state.overdueBillUsd + state.electricityBillUsd > 0.005 && state.usd > 0.01;
  const farmIsFull = metrics.totalMachinesOwned >= metrics.maxTotalMachineSlots;

  return (
    <div id="tab-view-farm" className="relative flex flex-1 flex-col overflow-hidden">
      {/* Level Progress & Retention Milestone Bar */}
      <div className="border-b-2 border-[#243052] bg-[#090f24] px-3 py-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="bg-[#12d6f5] px-1.5 py-0.5 font-pixel-title text-[8px] text-[#060812] shrink-0">
              NV.{state.level}
            </span>
            <span className="truncate font-pixel-ui text-[9px] text-[#ffe45e]">
              {metrics.nextUnlockLabel}
            </span>
          </div>
          <span className="font-pixel-ui text-[8px] text-[#99f6ff] shrink-0">
            {Math.floor(metrics.levelProgress * 100)}% XP
          </span>
        </div>

        <div className="mt-1 grid grid-cols-2 gap-2">
          <div className="h-2.5 w-full border border-[#243052] bg-[#050712] p-[1px]">
            <div
              className="h-full bg-gradient-to-r from-[#12d6f5] to-[#24f58c] transition-all duration-300"
              style={{ width: `${Math.max(4, Math.round(metrics.levelProgress * 100))}%` }}
            />
          </div>
          <div className="flex items-center gap-1">
            <div className="h-2.5 flex-1 border border-[#4d3c14] bg-[#050712] p-[1px]">
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${Math.max(5, Math.round(metrics.decorStyleProgress * 100))}%`,
                  backgroundColor: metrics.decorStyleTier.accentColor,
                }}
              />
            </div>
            <span className="shrink-0 font-pixel-title text-[6px] text-[#ffe45e]">
              ✨{state.decorationPoints}
              {metrics.shopDiscountPct > 0 ? ` (-${metrics.shopDiscountPct}%)` : ''}
            </span>
          </div>
        </div>

        {/* Compact Daily Micro-Goal Strip */}
        {activeGoal && (
          <div className="mt-1.5 flex items-center justify-between gap-2 border border-[#1d2d54] bg-[#060a18] px-2 py-1">
            <button
              id="open-daily-goals-btn"
              type="button"
              onClick={() => setDrawerOpen('goals')}
              className="flex min-w-0 flex-1 items-center gap-1.5 text-left cursor-pointer"
            >
              <span className="shrink-0 bg-[#24f58c]/20 px-1 py-0.5 font-pixel-title text-[7px] text-[#24f58c]">
                DIARIO
              </span>
              <span className="truncate font-pixel-ui text-[8px] text-[#e6f7ff]">
                {activeGoal.title} ({Math.floor(activeGoal.progress)}/{activeGoal.target})
              </span>
            </button>
            {activeGoal.progress >= activeGoal.target && !activeGoal.claimed ? (
              <button
                id={`quick-claim-${activeGoal.id}`}
                type="button"
                onClick={() => onClaimDailyGoal(activeGoal.id)}
                className="pixel-btn shrink-0 bg-[#24f58c] px-2 py-0.5 font-pixel-title text-[7px] text-[#060812]"
              >
                COBRAR
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setDrawerOpen('goals')}
                className="shrink-0 font-pixel-ui text-[8px] text-[#99f6ff] cursor-pointer"
              >
                VER {dailyGoals.filter((g) => g.claimed).length}/3 ▸
              </button>
            )}
          </div>
        )}
      </div>

      {/* Full-Screen Animated Mining Stage with Interactive 2.5D Decorations & Harvest Particles */}
      <MiningRoomStage
        state={state}
        metrics={metrics}
        particles={particles}
        onInteractDecoration={onInteractDecoration}
        onLaunchMinigame={onLaunchMinigame}
      />

      {/* Harvest Action + Compact Telemetry & Optional Rewarded Video Boosts */}
      <div className="pixel-panel relative z-20 flex flex-col gap-2 px-3 py-2">
        {/* Primary Harvest Button + Manage Hardware Drawer Button */}
        <div className="grid grid-cols-5 gap-2">
          <button
            id="harvest-bto-btn"
            type="button"
            disabled={state.uncollectedBto < 0.01}
            onClick={handleHarvestClick}
            className="pixel-btn col-span-3 flex items-center justify-center gap-1.5 bg-[#f5aa14] py-2 font-pixel-title text-[9px] text-[#060812] hover:bg-[#ffbe3b]"
          >
            <img src="./assets/icons/bitocoin.png" alt="" className="pixelated h-4 w-4" />
            <span>COSECHAR +{formatBto(state.uncollectedBto, 2)} BTO</span>
          </button>

          <button
            id="open-farm-hardware-btn"
            type="button"
            onClick={() => setDrawerOpen('hardware')}
            className="pixel-btn relative col-span-2 flex items-center justify-center gap-1 bg-[#173659] py-2 font-pixel-ui text-[9px] text-[#99f6ff] hover:bg-[#204978]"
          >
            <img src="./assets/icons/hardware_gpu.png" alt="" className="pixelated h-4 w-4" />
            <span>EQUIPOS</span>
            {metrics.totalBrokenMachines > 0 && (
              <span className="absolute -right-1 -top-1.5 bg-[#ff3355] px-1 font-pixel-title text-[7px] text-white">
                ⚠{metrics.totalBrokenMachines}
              </span>
            )}
          </button>
        </div>

        {/* Thermal + 30-Day Monthly Power Strip */}
        <div className="grid grid-cols-2 gap-2 border-t border-[#243052]/80 pt-1.5">
          {/* Thermal mini panel */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[8px]">
              <span className="flex items-center gap-1 font-pixel-title" style={{ color: tempColor }}>
                <img src="./assets/icons/thermometer.png" alt="" className="pixelated h-3.5 w-3.5" />
                {temp.toFixed(1)}°C
              </span>
              <span className={metrics.isOverheating ? 'text-[#ff6677]' : 'text-[#8da3cc]'}>
                {metrics.isOverheating ? `ROTURA ${breakRiskPct}%` : `${metrics.netTempDeltaPerSec >= 0 ? '+' : ''}${metrics.netTempDeltaPerSec.toFixed(1)}°/s`}
              </span>
            </div>
            <div className="relative h-2.5 w-full border border-[#060812] bg-[#080b18] p-[1px]">
              <div
                className="h-full transition-all"
                style={{ width: `${Math.max(4, tempPct)}%`, backgroundColor: tempColor }}
              />
              <div
                className="pointer-events-none absolute top-0 bottom-0 w-[2px] bg-[#ff3355]"
                style={{ left: `${thresholdPct}%` }}
              />
            </div>
          </div>

          {/* 30-day power bill mini panel */}
          <div className="flex items-center justify-between gap-1.5 border-l border-[#243052] pl-2">
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-1 font-pixel-title text-[8px] text-[#ffe45e]">
                <img src="./assets/icons/power_bill.png" alt="" className="pixelated h-3.5 w-3.5" />
                <span>{formatUsd(state.isPowerCut ? state.overdueBillUsd : totalDue, 2)}</span>
              </div>
              <div className="mt-0.5 truncate font-pixel-ui text-[7px] text-[#8da3cc]">
                {state.isPowerCut
                  ? '¡SIN LUZ!'
                  : `DÍA ${metrics.billingDay}/${BILLING_CYCLE_DAYS} · ${formatWatts(metrics.totalPowerWatts)}`}
              </div>
            </div>
            <button
              id="pay-electricity-btn"
              type="button"
              disabled={!canPayPower}
              onClick={onPayElectricity}
              className={`pixel-btn shrink-0 px-1.5 py-1 font-pixel-title text-[7px] ${
                state.isPowerCut
                  ? 'animate-pulse bg-[#ff3355] text-white'
                  : 'bg-[#174a38] text-[#a8ffd4]'
              }`}
            >
              {state.isPowerCut ? 'PAGAR' : 'LUZ'}
            </button>
          </div>
        </div>

        {/* 3 Optional AdMob Rewarded Video Boosts (always optional, never forced!) */}
        <div className="grid grid-cols-3 gap-1.5 border-t border-[#243052]/80 pt-1.5">
          {state.cryoCharges > 0 ? (
            <button
              id="cryo-charge-btn"
              type="button"
              onClick={onUseCryoCharge}
              className="pixel-btn bg-[#0e5746] py-1 font-pixel-ui text-[8px] text-[#a8ffd4]"
            >
              ❄ CRYO ({state.cryoCharges})
            </button>
          ) : (
            <button
              id="rewarded-cool-btn"
              type="button"
              disabled={rewardedAdStatus !== null}
              onClick={() => onWatchRewardedVideo('cool')}
              className={`pixel-btn py-1 font-pixel-ui text-[8px] ${
                metrics.isOverheating
                  ? 'animate-pulse bg-[#9e1d5e] text-white'
                  : 'bg-[#1a3352] text-[#99f6ff]'
              }`}
              title="Video opcional para enfriar equipos a 28°C"
            >
              {rewardedAdStatus?.kind === 'cool'
                ? `AD ${rewardedAdStatus.remainingSec}s`
                : '▶ ENFRIAR'}
            </button>
          )}

          <button
            id="rewarded-harvest-btn"
            type="button"
            disabled={rewardedAdStatus !== null}
            onClick={() => onWatchRewardedVideo('harvest_boost')}
            className={`pixel-btn py-1 font-pixel-ui text-[8px] ${
              harvestBoostRemSec > 0
                ? 'bg-[#146e48] text-[#e6fff2]'
                : 'bg-[#2e2047] text-[#ffabf0]'
            }`}
            title="Video opcional para acelerar recolección x2 por 3 minutos"
          >
            {rewardedAdStatus?.kind === 'harvest_boost'
              ? `AD ${rewardedAdStatus.remainingSec}s`
              : harvestBoostRemSec > 0
                ? `x2 ${formatDuration(harvestBoostRemSec)}`
                : '▶ x2 HASH'}
          </button>

          <button
            id="rewarded-energy-btn"
            type="button"
            disabled={rewardedAdStatus !== null}
            onClick={() => onWatchRewardedVideo('extra_energy')}
            className={`pixel-btn py-1 font-pixel-ui text-[8px] ${
              energyBoostRemSec > 0
                ? 'bg-[#6b520c] text-[#fff7bd]'
                : 'bg-[#2b2410] text-[#ffe45e]'
            }`}
            title="Video opcional para reducir 60% el consumo eléctrico por 3 minutos"
          >
            {rewardedAdStatus?.kind === 'extra_energy'
              ? `AD ${rewardedAdStatus.remainingSec}s`
              : energyBoostRemSec > 0
                ? `⚡ ${formatDuration(energyBoostRemSec)}`
                : '▶ ENERGÍA'}
          </button>
        </div>
      </div>

      {/* Overlay Drawer: Hardware, Cooling & Repairs */}
      {drawerOpen === 'hardware' && (
        <div
          id="farm-hardware-drawer"
          className="absolute inset-0 z-40 flex flex-col bg-[#070a18]/98"
        >
          <div className="flex items-center justify-between border-b-2 border-[#2c3e6b] bg-[#141c36] px-3 py-2">
            <div>
              <h2 className="font-pixel-title text-[10px] text-[#12d6f5]">
                EQUIPOS Y REFRIGERACIÓN
              </h2>
              <p className="font-pixel-ui text-[8px] text-[#99f6ff]">
                Capacidad: {metrics.totalMachinesOwned}/{metrics.maxTotalMachineSlots} máq. · Saldo{' '}
                {formatUsd(state.usd, 2)}
              </p>
            </div>
            <button
              id="close-farm-hardware-btn"
              type="button"
              onClick={() => setDrawerOpen('none')}
              className="pixel-btn bg-[#381426] px-2.5 py-1 font-pixel-title text-[9px] text-[#ff99aa]"
            >
              X
            </button>
          </div>

          <div className="grid grid-cols-2 border-b border-[#243052] bg-[#080c1a]">
            <button
              type="button"
              onClick={() => setHwSubTab('rigs')}
              className={`py-2 font-pixel-ui text-[10px] cursor-pointer ${
                hwSubTab === 'rigs'
                  ? 'bg-[#172345] text-[#12d6f5] shadow-[inset_0_-3px_0_#12d6f5]'
                  : 'text-[#8da3cc]'
              }`}
            >
              MÁQUINAS ({metrics.totalMachinesOwned}/{metrics.maxTotalMachineSlots})
            </button>
            <button
              type="button"
              onClick={() => setHwSubTab('cooling')}
              className={`py-2 font-pixel-ui text-[10px] cursor-pointer ${
                hwSubTab === 'cooling'
                  ? 'bg-[#0e324a] text-[#99f6ff] shadow-[inset_0_-3px_0_#99f6ff]'
                  : 'text-[#8da3cc]'
              }`}
            >
              REFRIGERACIÓN
            </button>
          </div>

          <div className="pixel-scroll flex-1 space-y-2 overflow-y-auto p-3">
            {farmIsFull && hwSubTab === 'rigs' && (
              <div className="flex items-center justify-between border-2 border-[#f5aa14] bg-[#291b06] px-2.5 py-1.5 text-[9px] text-[#ffe45e]">
                <span>¡Capacidad máxima alcanzada!</span>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen('none');
                    onGoToMap();
                  }}
                  className="pixel-btn bg-[#f5aa14] px-2 py-1 font-pixel-title text-[7px] text-[#060812]"
                >
                  IR AL MAPA
                </button>
              </div>
            )}

            {hwSubTab === 'rigs' &&
              HARDWARE_CATALOG.map((hw) => {
                const owned = state.ownedHardware[hw.id] ?? 0;
                const broken = Math.min(owned, state.brokenHardware[hw.id] ?? 0);
                const upgLvl = state.hardwareUpgrades[hw.id] ?? 0;
                const stress = state.thermalStress[hw.id] ?? 0;
                const activeHwRepairs = state.activeRepairs.filter((r) => r.hardwareId === hw.id);
                const unqueuedBroken = Math.max(0, broken - activeHwRepairs.length);
                const repairQuote = getRepairQuote(hw.id);

                const unitCostUsd = getHardwareUnitCostUsd(hw.id, owned);
                const upgCostUsd = getHardwareUpgradeCostUsd(hw.id, upgLvl);
                const sellRefund = Math.max(15, Math.round(hw.baseCostUsd * 0.5));

                const unlocked = state.level >= hw.unlockLevel;
                const typeAtCap = owned >= metrics.maxUnitsPerHardwareType;
                const biosAtCap = upgLvl >= MAX_BIOS_UPGRADES_PER_TYPE;

                const canBuy = unlocked && !farmIsFull && !typeAtCap && state.usd >= unitCostUsd;
                const canUpg = owned > 0 && !biosAtCap && state.usd >= upgCostUsd;
                const unitHash = hw.baseHashrateMhs * (1 + upgLvl * 0.22);

                return (
                  <div
                    key={hw.id}
                    className={`border-2 p-2 ${
                      broken > 0
                        ? 'border-[#ff3355] bg-[#1c0912]'
                        : unlocked
                          ? 'border-[#243359] bg-[#0a0f22]'
                          : 'border-[#1a223d] bg-[#070a17] opacity-75'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className="pixelated h-12 w-12 shrink-0 border border-[#243052] bg-[#060812]"
                        style={{
                          backgroundImage: `url(${hw.spritePath})`,
                          backgroundRepeat: 'no-repeat',
                          backgroundSize: '192px 48px',
                          backgroundPosition: '0px 0px',
                        }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate font-pixel-ui text-[10px] text-[#e6f7ff]">
                            {hw.name}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="bg-[#172345] px-1.5 py-0.5 font-pixel-ui text-[8px] text-[#99f6ff]">
                              {owned}/{metrics.maxUnitsPerHardwareType}
                            </span>
                            <span className="bg-[#241b40] px-1 py-0.5 font-pixel-ui text-[8px] text-[#ffabf0]">
                              BIOS {upgLvl}/{MAX_BIOS_UPGRADES_PER_TYPE}
                            </span>
                          </div>
                        </div>

                        <p className="mt-0.5 text-[8px] text-[#8da3cc]">
                          +{formatHashrate(unitHash)} ·{' '}
                          <span className="text-[#ffe45e]">{formatWatts(hw.powerWatts)}</span> · Calor +
                          {hw.baseHeatPerSec.toFixed(1)}
                          {stress > 0 && (
                            <span className="ml-1 text-[#ff99aa]">· Desgaste {stress}</span>
                          )}
                        </p>

                        {unlocked ? (
                          <div className="mt-1.5 flex flex-wrap items-center gap-1">
                            <button
                              id={`buy-hw-${hw.id}`}
                              type="button"
                              disabled={!canBuy}
                              onClick={() => onBuyHardware(hw.id)}
                              className="pixel-btn flex-1 bg-[#146e48] py-1 px-1.5 font-pixel-ui text-[8px] text-[#e6fff2]"
                            >
                              {farmIsFull
                                ? 'EXPANDÍ EN MAPA'
                                : typeAtCap
                                  ? `MÁX ${metrics.maxUnitsPerHardwareType}`
                                  : `COMPRAR · ${formatUsd(unitCostUsd, 0)}`}
                            </button>

                            {owned > 0 && (
                              <button
                                id={`upg-hw-${hw.id}`}
                                type="button"
                                disabled={!canUpg}
                                onClick={() => onUpgradeHardware(hw.id)}
                                className="pixel-btn bg-[#24366b] px-1.5 py-1 font-pixel-ui text-[8px] text-[#99f6ff]"
                              >
                                {biosAtCap ? 'BIOS MÁX' : `BIOS · ${formatUsd(upgCostUsd, 0)}`}
                              </button>
                            )}

                            {owned > 0 && metrics.totalMachinesOwned > 1 && (
                              <button
                                type="button"
                                onClick={() => onSellHardware(hw.id)}
                                className="pixel-btn bg-[#381822] px-1.5 py-1 font-pixel-ui text-[8px] text-[#ff99aa]"
                              >
                                +{formatUsd(sellRefund, 0)}
                              </button>
                            )}
                          </div>
                        ) : (
                          <div className="mt-1.5 border border-[#243052] bg-[#060812] px-2 py-1 font-pixel-ui text-[8px] text-[#f5aa14]">
                            BLOQUEADO · NIVEL {hw.unlockLevel}
                          </div>
                        )}
                      </div>
                    </div>

                    {broken > 0 && (
                      <div className="mt-2 space-y-1 border-t border-[#ff3355]/40 pt-1.5">
                        <div className="flex items-center justify-between gap-2 text-[8px]">
                          <span className="font-pixel-title text-[#ff6677]">
                            ⚠ {broken} ROTO(S)
                          </span>
                          {unqueuedBroken > 0 && (
                            <button
                              id={`repair-hw-${hw.id}`}
                              type="button"
                              disabled={state.usd < repairQuote.costUsd}
                              onClick={() => onRepairHardware(hw.id)}
                              className="pixel-btn bg-[#d97c14] px-2 py-1 font-pixel-title text-[7px] text-[#060812]"
                            >
                              REPARAR · {formatUsd(repairQuote.costUsd, 0)} (
                              {formatDuration(repairQuote.durationSec)})
                            </button>
                          )}
                        </div>
                        {activeHwRepairs.map((job) => {
                          const remSec = Math.max(0, Math.ceil((job.finishesAt - nowMs) / 1000));
                          const totalSec = Math.max(1, (job.finishesAt - job.startedAt) / 1000);
                          const pct = Math.min(100, Math.max(4, ((totalSec - remSec) / totalSec) * 100));
                          const speedCost = getRepairSpeedUpCostUsd(remSec, job.costUsd);
                          return (
                            <div key={job.id} className="flex items-center gap-1.5 text-[8px]">
                              <span className="text-[#ffe45e] shrink-0">🔧 {formatDuration(remSec)}</span>
                              <div className="h-2 flex-1 border border-[#243052] bg-[#060812]">
                                <div className="h-full bg-[#ffe45e]" style={{ width: `${pct}%` }} />
                              </div>
                              <button
                                type="button"
                                disabled={state.usd < speedCost}
                                onClick={() => onSpeedUpRepair(job.id)}
                                className="pixel-btn shrink-0 bg-[#146e48] px-1.5 py-0.5 font-pixel-title text-[6px] text-[#e6fff2]"
                              >
                                ⚡ {formatUsd(speedCost, 0)}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}

            {hwSubTab === 'cooling' &&
              COOLING_CATALOG.map((cool) => {
                const owned = state.ownedCooling[cool.id] ?? 0;
                const costUsd = getCoolingUnitCostUsd(cool.id, owned);
                const unlocked = state.level >= cool.unlockLevel;
                const canBuy = unlocked && state.usd >= costUsd;

                return (
                  <div
                    key={cool.id}
                    className={`flex items-center gap-2.5 border-2 p-2 ${
                      unlocked
                        ? 'border-[#1d3b54] bg-[#091224]'
                        : 'border-[#1a223d] bg-[#070a17] opacity-75'
                    }`}
                  >
                    <img
                      src={cool.iconPath}
                      alt=""
                      className="pixelated h-10 w-10 shrink-0 border border-[#1d3b54] bg-[#060812] p-1"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <span className="truncate font-pixel-ui text-[10px] text-[#e6f7ff]">
                          {cool.name}
                        </span>
                        <span className="bg-[#0e324a] px-1.5 py-0.5 font-pixel-ui text-[9px] text-[#99f6ff]">
                          x{owned}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[9px] text-[#8da3cc]">
                        Disipación -{cool.coolingPerSec.toFixed(1)}/s ·{' '}
                        <span className="text-[#ffe45e]">{formatWatts(cool.powerWatts)}</span>
                      </p>
                      {unlocked ? (
                        <button
                          id={`buy-cool-${cool.id}`}
                          type="button"
                          disabled={!canBuy}
                          onClick={() => onBuyCooling(cool.id)}
                          className="pixel-btn mt-1.5 w-full bg-[#0e5673] py-1 font-pixel-ui text-[9px] text-[#e6f9ff]"
                        >
                          INSTALAR · {formatUsd(costUsd, 0)}
                        </button>
                      ) : (
                        <div className="mt-1 border border-[#243052] bg-[#060812] px-2 py-0.5 font-pixel-ui text-[9px] text-[#f5aa14]">
                          REQUIERE NIVEL {cool.unlockLevel}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* Overlay Drawer: Daily Micro-Goals */}
      {drawerOpen === 'goals' && (
        <div
          id="daily-goals-drawer"
          className="absolute inset-0 z-40 flex flex-col bg-[#070a18]/98"
        >
          <div className="flex items-center justify-between border-b-2 border-[#2c3e6b] bg-[#141c36] px-3 py-2">
            <div>
              <h2 className="font-pixel-title text-[10px] text-[#24f58c]">
                MICROOBJETIVOS DIARIOS
              </h2>
              <p className="font-pixel-ui text-[8px] text-[#99f6ff]">
                Completá misiones cada día para acelerar tu nivel y sumar Dólar Virtual
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen('none')}
              className="pixel-btn bg-[#381426] px-2.5 py-1 font-pixel-title text-[9px] text-[#ff99aa]"
            >
              X
            </button>
          </div>

          <div className="pixel-scroll flex-1 space-y-2.5 overflow-y-auto p-3">
            {dailyGoals.map((goal) => {
              const pct = Math.min(100, Math.round((goal.progress / goal.target) * 100));
              const ready = goal.progress >= goal.target && !goal.claimed;
              return (
                <div
                  key={goal.id}
                  className={`border-2 p-3 ${
                    goal.claimed
                      ? 'border-[#1d3b32] bg-[#081712] opacity-70'
                      : ready
                        ? 'border-[#24f58c] bg-[#0b261c]'
                        : 'border-[#243359] bg-[#0a0f22]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-pixel-ui text-[10px] text-[#e6f7ff]">{goal.title}</span>
                    <span className="font-pixel-title text-[8px] text-[#12d6f5]">
                      {Math.floor(goal.progress)}/{goal.target}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 w-full border border-[#243052] bg-[#050712]">
                    <div
                      className="h-full bg-[#24f58c] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="font-pixel-ui text-[9px] text-[#ffe45e]">
                      +{formatUsd(goal.rewardUsd, 0)} USD · +{goal.rewardXp} XP
                    </span>
                    {goal.claimed ? (
                      <span className="font-pixel-title text-[8px] text-[#24f58c]">✓ COBRADO</span>
                    ) : (
                      <button
                        type="button"
                        disabled={!ready}
                        onClick={() => onClaimDailyGoal(goal.id)}
                        className="pixel-btn bg-[#24f58c] px-3 py-1 font-pixel-title text-[8px] text-[#060812]"
                      >
                        COBRAR
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
