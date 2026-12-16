import React, { useEffect, useState } from 'react';
import {
  COOLING_CATALOG,
  COSMETICS_CATALOG,
  FARM_SITES_CATALOG,
  GEM_MINI_PACKAGES,
  HARDWARE_CATALOG,
  IAP_PACKAGES,
  MAX_BIOS_UPGRADES_PER_TYPE,
  REMOVE_ADS_PACKAGE,
  ROOM_SKINS_CATALOG,
} from '../data/catalog';
import {
  computeLiquidationPrice,
  computePositionPnl,
  REGIME_PROFILES,
} from '../engine/marketEngine';
import {
  getCoolingUnitCostUsd,
  getHardwareUnitCostUsd,
  getHardwareUpgradeCostUsd,
  getRepairQuote,
} from '../engine/miningEngine';
import type { GameMetrics, GameState, LeverageOption, PositionSide } from '../models/game';
import { formatBto, formatDuration, formatHashrate, formatUsd, formatWatts } from '../utils/format';

export type StoreTabId = 'hardware' | 'market' | 'shop';

interface BottomStoreProps {
  activeTab: StoreTabId;
  onChangeTab: (tab: StoreTabId) => void;
  state: GameState;
  metrics: GameMetrics;
  purchasingSku: string | null;
  onBuyHardware: (id: string) => void;
  onSellHardware: (id: string) => void;
  onRepairHardware: (id: string) => void;
  onUpgradeHardware: (id: string) => void;
  onBuyCooling: (id: string) => void;
  onBuySite: (siteId: string) => void;
  onRentSite: (siteId: string) => void;
  onSellBto: (btoAmount: number) => void;
  onBuyBto: (usdAmount: number) => void;
  onOpenPosition: (side: PositionSide, leverage: LeverageOption, marginUsd: number) => void;
  onClosePosition: (positionId: string) => void;
  onPurchaseIap: (sku: string) => void;
  onBuyOrEquipSkin: (skinId: string | null) => void;
  onBuyOrToggleCosmetic: (id: string, payWith: 'gems' | 'usd') => void;
}

const LEVERAGE_OPTIONS: LeverageOption[] = [2, 5, 10, 20];

export const BottomStore: React.FC<BottomStoreProps> = ({
  activeTab,
  onChangeTab,
  state,
  metrics,
  purchasingSku,
  onBuyHardware,
  onSellHardware,
  onRepairHardware,
  onUpgradeHardware,
  onBuyCooling,
  onBuySite,
  onRentSite,
  onSellBto,
  onBuyBto,
  onOpenPosition,
  onClosePosition,
  onPurchaseIap,
  onBuyOrEquipSkin,
  onBuyOrToggleCosmetic,
}) => {
  const [hwSection, setHwSection] = useState<'rigs' | 'cooling' | 'sites'>('rigs');
  const [marketView, setMarketView] = useState<'spot' | 'futures'>('spot');
  const [tradeMode, setTradeMode] = useState<'sell' | 'buy'>('sell');
  const [futuresSide, setFuturesSide] = useState<PositionSide>('LONG');
  const [leverage, setLeverage] = useState<LeverageOption>(5);
  const [marginFraction, setMarginFraction] = useState<number>(0.25);
  const [shopSection, setShopSection] = useState<'skins' | 'gems' | 'cosmetics'>('skins');
  const [nowMs, setNowMs] = useState(() => Date.now());

  // 1s clock for live repair countdowns
  useEffect(() => {
    if (state.activeRepairs.length === 0) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [state.activeRepairs.length]);

  const market = state.market;
  const regimeProfile = REGIME_PROFILES[market.regime];
  const priceDelta = market.priceUsd - market.previousPriceUsd;
  const deltaPct =
    market.previousPriceUsd > 0 ? (priceDelta / market.previousPriceUsd) * 100 : 0;
  const isUp = priceDelta >= 0;

  const chartW = 320;
  const chartH = 70;
  const history = market.history.length >= 2 ? market.history : [market.priceUsd, market.priceUsd];
  const minVal = Math.min(...history) * 0.94;
  const maxVal = Math.max(...history) * 1.06;
  const range = Math.max(0.08, maxVal - minVal);

  const priceToY = (val: number) =>
    Math.min(chartH - 3, Math.max(3, chartH - ((val - minVal) / range) * (chartH - 10) - 5));

  const chartPoints = history
    .map((val, idx) => {
      const x = (idx / Math.max(1, history.length - 1)) * chartW;
      return `${x.toFixed(1)},${priceToY(val).toFixed(1)}`;
    })
    .join(' ');

  const areaPoints = `0,${chartH} ${chartPoints} ${chartW},${chartH}`;
  const lineColor =
    market.regime === 'BULL'
      ? '#24f58c'
      : market.regime === 'MOON'
        ? '#ffe45e'
        : market.regime === 'BEAR' || market.regime === 'CRASH'
          ? '#ff3355'
          : '#12d6f5';

  const previewMargin = Number((state.usd * marginFraction).toFixed(2));
  const previewNotional = previewMargin * leverage;
  const previewLiq = computeLiquidationPrice(futuresSide, market.priceUsd, leverage);
  const canOpenFutures = previewMargin >= 2 && state.openPositions.length < 5;

  const farmIsFull = metrics.totalMachinesOwned >= metrics.maxTotalMachineSlots;

  return (
    <section
      aria-label="Panel inferior de Hardware, Mercado y Tienda"
      className="pixel-panel relative z-20 flex h-[45%] min-h-[245px] max-h-[365px] flex-col overflow-hidden"
    >
      {/* 3 Bottom Tabs: HARDWARE · MERCADO · TIENDA */}
      <nav className="grid grid-cols-3 border-b-2 border-[#2c3e6b] bg-[#080c1a]" role="tablist">
        <button
          id="tab-hardware"
          role="tab"
          aria-selected={activeTab === 'hardware'}
          type="button"
          onClick={() => onChangeTab('hardware')}
          className={`flex items-center justify-center gap-1.5 border-r border-[#243052] py-2 font-pixel-ui text-[10px] transition-colors cursor-pointer ${
            activeTab === 'hardware'
              ? 'bg-[#172345] text-[#12d6f5] shadow-[inset_0_-3px_0_#12d6f5]'
              : 'text-[#8da3cc] hover:bg-[#101730]'
          }`}
        >
          <img src="./assets/icons/hardware_gpu.png" alt="" className="pixelated h-4 w-4" />
          <span>HARDWARE</span>
          {metrics.totalBrokenMachines > 0 && (
            <span className="bg-[#ff3355] px-1 text-[8px] text-white">
              {metrics.totalBrokenMachines}
            </span>
          )}
        </button>

        <button
          id="tab-market"
          role="tab"
          aria-selected={activeTab === 'market'}
          type="button"
          onClick={() => onChangeTab('market')}
          className={`flex items-center justify-center gap-1.5 border-r border-[#243052] py-2 font-pixel-ui text-[10px] transition-colors cursor-pointer ${
            activeTab === 'market'
              ? 'bg-[#0e2620] text-[#24f58c] shadow-[inset_0_-3px_0_#24f58c]'
              : 'text-[#8da3cc] hover:bg-[#101730]'
          }`}
        >
          <img src="./assets/icons/market_chart.png" alt="" className="pixelated h-4 w-4" />
          <span>MERCADO</span>
          {state.openPositions.length > 0 && (
            <span className="bg-[#ffe45e] px-1 text-[8px] text-[#060812]">
              {state.openPositions.length}
            </span>
          )}
        </button>

        <button
          id="tab-shop"
          role="tab"
          aria-selected={activeTab === 'shop'}
          type="button"
          onClick={() => onChangeTab('shop')}
          className={`flex items-center justify-center gap-1.5 py-2 font-pixel-ui text-[10px] transition-colors cursor-pointer ${
            activeTab === 'shop'
              ? 'bg-[#292010] text-[#ffe45e] shadow-[inset_0_-3px_0_#f5aa14]'
              : 'text-[#8da3cc] hover:bg-[#101730]'
          }`}
        >
          <img src="./assets/icons/shop_gem.png" alt="" className="pixelated h-4 w-4" />
          <span>TIENDA</span>
        </button>
      </nav>

      {/* Scrollable Tab Content */}
      <div className="pixel-scroll flex-1 overflow-y-auto p-2.5 space-y-2.5">
        {/* TAB 1: HARDWARE, COOLING & FARM SITES */}
        {activeTab === 'hardware' && (
          <>
            {/* Farm Capacity Strip + Sub-tabs */}
            <div
              className={`flex items-center justify-between border px-2 py-1 text-[9px] ${
                farmIsFull
                  ? 'border-[#f5aa14] bg-[#291b06] text-[#ffe45e]'
                  : 'border-[#243052] bg-[#080c1a] text-[#99f6ff]'
              }`}
            >
              <span>
                LUGAR: <strong>{metrics.totalMachinesOwned}/{metrics.maxTotalMachineSlots}</strong> MÁQ. · {metrics.activeSitesCount} SEDE(S)
              </span>
              {farmIsFull && (
                <button
                  type="button"
                  onClick={() => setHwSection('sites')}
                  className="bg-[#f5aa14] px-1.5 py-0.5 font-pixel-title text-[7px] text-[#060812] cursor-pointer"
                >
                  EXPANDIR +
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-1">
              <button
                id="hw-subtab-rigs"
                type="button"
                onClick={() => setHwSection('rigs')}
                className={`pixel-btn py-1.5 font-pixel-ui text-[9px] ${
                  hwSection === 'rigs'
                    ? 'bg-[#173659] text-[#99f6ff]'
                    : 'bg-[#101730] text-[#8da3cc]'
                }`}
              >
                MÁQUINAS
              </button>
              <button
                id="hw-subtab-cooling"
                type="button"
                onClick={() => setHwSection('cooling')}
                className={`pixel-btn py-1.5 font-pixel-ui text-[9px] ${
                  hwSection === 'cooling'
                    ? 'bg-[#0e4259] text-[#99f6ff]'
                    : 'bg-[#101730] text-[#8da3cc]'
                }`}
              >
                REFRIG.
              </button>
              <button
                id="hw-subtab-sites"
                type="button"
                onClick={() => setHwSection('sites')}
                className={`pixel-btn py-1.5 font-pixel-ui text-[9px] ${
                  hwSection === 'sites'
                    ? 'bg-[#3b2910] text-[#ffe45e]'
                    : 'bg-[#101730] text-[#8da3cc]'
                }`}
              >
                LUGARES (+10)
              </button>
            </div>

            {/* SUB-TAB 1A: MINING MACHINES (MAX 10/TYPE/SITE, MAX 10 BIOS, REPAIRS) */}
            {hwSection === 'rigs' && (
              <div className="space-y-2">
                {HARDWARE_CATALOG.map((hw) => {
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

                          <p className="mt-0.5 text-[8px] leading-snug text-[#8da3cc]">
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
                                className="pixel-btn flex-1 bg-[#146e48] py-1 px-1.5 font-pixel-ui text-[8px] text-[#e6fff2] hover:bg-[#198c5c]"
                              >
                                {farmIsFull
                                  ? 'LUGAR LLENO'
                                  : typeAtCap
                                    ? `MÁX ${metrics.maxUnitsPerHardwareType}/${metrics.maxUnitsPerHardwareType}`
                                    : `COMPRAR · ${formatUsd(unitCostUsd, 0)}`}
                              </button>

                              {owned > 0 && (
                                <button
                                  id={`upg-hw-${hw.id}`}
                                  type="button"
                                  disabled={!canUpg}
                                  onClick={() => onUpgradeHardware(hw.id)}
                                  className="pixel-btn bg-[#24366b] px-1.5 py-1 font-pixel-ui text-[8px] text-[#99f6ff] hover:bg-[#314a91]"
                                >
                                  {biosAtCap
                                    ? 'BIOS MÁX'
                                    : `BIOS +1 · ${formatUsd(upgCostUsd, 0)}`}
                                </button>
                              )}

                              {owned > 0 && metrics.totalMachinesOwned > 1 && (
                                <button
                                  type="button"
                                  onClick={() => onSellHardware(hw.id)}
                                  className="pixel-btn bg-[#381822] px-1.5 py-1 font-pixel-ui text-[8px] text-[#ff99aa]"
                                  title="Vender 1 unidad usada al 50% en USD"
                                >
                                  VENDER +{formatUsd(sellRefund, 0)}
                                </button>
                              )}
                            </div>
                          ) : (
                            <div className="mt-1.5 border border-[#243052] bg-[#060812] px-2 py-1 font-pixel-ui text-[8px] text-[#f5aa14]">
                              BLOQUEADO · ALCANZÁ NIVEL {hw.unlockLevel}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Broken / Repair Controls */}
                      {broken > 0 && (
                        <div className="mt-2 space-y-1 border-t border-[#ff3355]/40 pt-1.5">
                          <div className="flex items-center justify-between gap-2 text-[8px]">
                            <span className="font-pixel-title text-[#ff6677]">
                              ⚠ {broken} UNIDAD(ES) DAÑADA(S)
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
                            return (
                              <div key={job.id} className="flex items-center gap-2 text-[8px]">
                                <span className="text-[#ffe45e] shrink-0">🔧 {formatDuration(remSec)}</span>
                                <div className="h-2 flex-1 border border-[#243052] bg-[#060812]">
                                  <div
                                    className="h-full bg-[#ffe45e] transition-all"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* SUB-TAB 1B: COOLING SYSTEMS */}
            {hwSection === 'cooling' && (
              <div className="space-y-2">
                <p className="px-0.5 text-[8px] text-[#99f6ff]">
                  Mantené la temperatura debajo de 80°C para evitar pérdida de hash y rotura de equipos.
                </p>
                {COOLING_CATALOG.map((cool) => {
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
                            className="pixel-btn mt-1.5 w-full bg-[#0e5673] py-1 font-pixel-ui text-[9px] text-[#e6f9ff] hover:bg-[#147299]"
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
            )}

            {/* SUB-TAB 1C: EXPAND FARM SITES (BUY PERMANENT OR RENT 30 DAYS) */}
            {hwSection === 'sites' && (
              <div className="space-y-2">
                <div className="border border-[#243359] bg-[#080c1a] p-2 text-[9px] text-[#99f6ff]">
                  Cada lugar suma <strong>+10 espacios de máquinas</strong> y amplía en +10 el cupo por tipo.
                  Podés <strong>alquilar</strong> (se cobra cada 30 días junto a la luz) o <strong>comprar</strong> para siempre.
                </div>

                {state.rentedSites.length > 0 && (
                  <div className="border border-[#f5aa14]/60 bg-[#241908] p-2 space-y-1">
                    <div className="font-pixel-ui text-[9px] text-[#ffe45e]">
                      LUGARES ALQUILADOS ACTIVOS ({state.rentedSites.length})
                    </div>
                    {state.rentedSites.map((rent) => {
                      const def = FARM_SITES_CATALOG.find((s) => s.id === rent.siteDefId);
                      return (
                        <div key={rent.id} className="flex justify-between text-[8px] text-[#e6f7ff]">
                          <span>{def?.name ?? 'Sede'} (+10 slots)</span>
                          <span className="text-[#ffe45e]">
                            {formatUsd(rent.monthlyRentUsd, 0)}/mes · {rent.daysRemaining}d
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {FARM_SITES_CATALOG.map((site) => {
                  const ownedQty = state.ownedSites[site.id] ?? 0;
                  const unlocked = state.level >= site.unlockLevel;
                  const canBuy = unlocked && state.usd >= site.buyCostUsd;
                  const canRent = unlocked && state.usd >= site.rentCostUsd;

                  return (
                    <div
                      key={site.id}
                      className={`border-2 p-2 ${
                        unlocked
                          ? 'border-[#3b2e16] bg-[#120f08]'
                          : 'border-[#1a223d] bg-[#070a17] opacity-75'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-pixel-ui text-[10px] text-[#ffe45e]">
                          {site.name}
                        </span>
                        <span className="bg-[#292010] px-1.5 py-0.5 font-pixel-ui text-[8px] text-[#24f58c]">
                          +{site.extraMachineSlots} MÁQ · PROPIOS: {ownedQty}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[8px] text-[#b8c4db]">{site.description}</p>

                      {unlocked ? (
                        <div className="mt-2 grid grid-cols-2 gap-1.5">
                          <button
                            id={`rent-site-${site.id}`}
                            type="button"
                            disabled={!canRent}
                            onClick={() => onRentSite(site.id)}
                            className="pixel-btn bg-[#7a4f0a] py-1.5 font-pixel-ui text-[8px] text-[#fff7bd]"
                          >
                            ALQUILAR · {formatUsd(site.rentCostUsd, 0)}/30d
                          </button>
                          <button
                            id={`buy-site-${site.id}`}
                            type="button"
                            disabled={!canBuy}
                            onClick={() => onBuySite(site.id)}
                            className="pixel-btn bg-[#146e48] py-1.5 font-pixel-ui text-[8px] text-[#e6fff2]"
                          >
                            COMPRAR · {formatUsd(site.buyCostUsd, 0)}
                          </button>
                        </div>
                      ) : (
                        <div className="mt-1.5 border border-[#243052] bg-[#060812] px-2 py-1 font-pixel-ui text-[8px] text-[#f5aa14]">
                          BLOQUEADO · REQUIERE NIVEL {site.unlockLevel}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* TAB 2: LIVE BTO / USD EXCHANGE + LEVERAGED LONG/SHORT FUTURES */}
        {activeTab === 'market' && (
          <div className="space-y-2.5">
            <div className="border-2 border-[#243359] bg-[#080d1d] p-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-pixel-ui text-[8px] text-[#8da3cc]">
                    COTIZACIÓN EN VIVO · BTO / USD
                  </div>
                  <div className="mt-0.5 flex items-baseline gap-2">
                    <span
                      id="market-price-value"
                      className="font-pixel-title text-sm text-[#ffe45e]"
                    >
                      {formatUsd(market.priceUsd, 2)}
                    </span>
                    <span
                      className="font-pixel-ui text-[10px]"
                      style={{ color: isUp ? '#24f58c' : '#ff3355' }}
                    >
                      {isUp ? '▲' : '▼'} {Math.abs(deltaPct).toFixed(1)}%
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <span
                    className="inline-block border px-1.5 py-0.5 font-pixel-title text-[7px]"
                    style={{
                      borderColor: regimeProfile.color,
                      backgroundColor: regimeProfile.bgColor,
                      color: regimeProfile.color,
                    }}
                  >
                    {regimeProfile.label}
                  </span>
                  <div className="mt-1 font-pixel-ui text-[8px] text-[#8da3cc]">
                    MÁX {formatUsd(market.sessionHigh, 2)} · MÍN {formatUsd(market.sessionLow, 2)}
                  </div>
                </div>
              </div>

              <div className="mt-1.5 border border-[#1d2b4f] bg-[#040712] p-1">
                <svg
                  viewBox={`0 0 ${chartW} ${chartH}`}
                  className="h-[66px] w-full overflow-visible"
                  role="img"
                  aria-label="Gráfico en tiempo real de precio BTO en USD"
                >
                  <line x1="0" y1="18" x2={chartW} y2="18" stroke="#141f3d" strokeDasharray="3 3" />
                  <line x1="0" y1="36" x2={chartW} y2="36" stroke="#141f3d" strokeDasharray="3 3" />
                  <line x1="0" y1="54" x2={chartW} y2="54" stroke="#141f3d" strokeDasharray="3 3" />

                  {state.openPositions.map((pos) => (
                    <line
                      key={pos.id}
                      x1="0"
                      y1={priceToY(pos.entryPrice)}
                      x2={chartW}
                      y2={priceToY(pos.entryPrice)}
                      stroke={pos.side === 'LONG' ? '#24f58c' : '#ff3355'}
                      strokeOpacity="0.55"
                      strokeDasharray="4 2"
                    />
                  ))}

                  <polygon points={areaPoints} fill={lineColor} fillOpacity="0.14" />
                  <polyline
                    fill="none"
                    stroke={lineColor}
                    strokeWidth="2.5"
                    strokeLinejoin="miter"
                    points={chartPoints}
                  />
                </svg>
              </div>

              <p
                className="mt-1 truncate border-l-2 pl-2 font-pixel-ui text-[8px] text-[#cde6ff]"
                style={{ borderColor: regimeProfile.color }}
              >
                {market.headline}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                id="market-subtab-spot"
                type="button"
                onClick={() => setMarketView('spot')}
                className={`pixel-btn py-1.5 font-pixel-title text-[8px] ${
                  marketView === 'spot'
                    ? 'bg-[#173659] text-[#99f6ff]'
                    : 'bg-[#101730] text-[#8da3cc]'
                }`}
              >
                SPOT (CAMBIO)
              </button>
              <button
                id="market-subtab-futures"
                type="button"
                onClick={() => setMarketView('futures')}
                className={`pixel-btn py-1.5 font-pixel-title text-[8px] ${
                  marketView === 'futures'
                    ? 'bg-[#3b1b47] text-[#ffabf0]'
                    : 'bg-[#101730] text-[#8da3cc]'
                }`}
              >
                LONG / SHORT ({state.openPositions.length})
              </button>
            </div>

            {marketView === 'spot' && (
              <div className="border-2 border-[#2c3e6b] bg-[#0a0f22] p-2.5">
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    id="market-mode-sell"
                    type="button"
                    onClick={() => setTradeMode('sell')}
                    className={`pixel-btn py-1.5 font-pixel-ui text-[9px] ${
                      tradeMode === 'sell'
                        ? 'bg-[#146e48] text-[#e6fff2]'
                        : 'bg-[#141c36] text-[#8da3cc]'
                    }`}
                  >
                    VENDER BTO → USD
                  </button>
                  <button
                    id="market-mode-buy"
                    type="button"
                    onClick={() => setTradeMode('buy')}
                    className={`pixel-btn py-1.5 font-pixel-ui text-[9px] ${
                      tradeMode === 'buy'
                        ? 'bg-[#99680b] text-[#fff7bd]'
                        : 'bg-[#141c36] text-[#8da3cc]'
                    }`}
                  >
                    COMPRAR BTO ← USD
                  </button>
                </div>

                {tradeMode === 'sell' ? (
                  <div className="mt-2.5 space-y-2">
                    <div className="flex items-center justify-between text-[9px]">
                      <span className="text-[#8da3cc]">
                        Tenés: <strong className="text-[#ffe45e]">{formatBto(state.bitocoins, 2)} BTO</strong>
                      </span>
                      <span className="text-[#24f58c]">
                        Valor: {formatUsd(state.bitocoins * market.priceUsd, 2)}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[0.25, 0.5, 0.75, 1].map((frac) => {
                        const amt = state.bitocoins * frac;
                        const usdOut = amt * market.priceUsd;
                        return (
                          <button
                            key={frac}
                            id={`sell-bto-${Math.round(frac * 100)}`}
                            type="button"
                            disabled={amt < 0.05}
                            onClick={() => onSellBto(amt)}
                            className="pixel-btn flex flex-col items-center bg-[#0f5438] py-1.5 text-[#e6fff2] hover:bg-[#16734d]"
                          >
                            <span className="font-pixel-title text-[8px]">
                              {Math.round(frac * 100)}%
                            </span>
                            <span className="mt-0.5 font-pixel-ui text-[8px] text-[#a8ffd4]">
                              +{formatUsd(usdOut, 1)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="mt-2.5 space-y-2">
                    <div className="flex items-center justify-between text-[9px]">
                      <span className="text-[#8da3cc]">
                        Tenés: <strong className="text-[#24f58c]">{formatUsd(state.usd, 2)}</strong>
                      </span>
                      <span className="text-[#ffe45e]">Comprá barato en caídas</span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[0.25, 0.5, 0.75, 1].map((frac) => {
                        const spendUsd = state.usd * frac;
                        const btoOut = spendUsd / market.priceUsd;
                        return (
                          <button
                            key={frac}
                            id={`buy-bto-${Math.round(frac * 100)}`}
                            type="button"
                            disabled={spendUsd < 0.5}
                            onClick={() => onBuyBto(spendUsd)}
                            className="pixel-btn flex flex-col items-center bg-[#7a5009] py-1.5 text-[#fff7bd] hover:bg-[#9c670d]"
                          >
                            <span className="font-pixel-title text-[8px]">
                              {Math.round(frac * 100)}%
                            </span>
                            <span className="mt-0.5 font-pixel-ui text-[8px] text-[#ffe45e]">
                              +{formatBto(btoOut, 1)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {marketView === 'futures' && (
              <div className="space-y-2.5">
                <div className="border-2 border-[#3f2459] bg-[#100a1f] p-2.5 space-y-2">
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      id="futures-side-long"
                      type="button"
                      onClick={() => setFuturesSide('LONG')}
                      className={`pixel-btn py-1.5 font-pixel-title text-[9px] ${
                        futuresSide === 'LONG'
                          ? 'bg-[#127a48] text-[#e6fff2]'
                          : 'bg-[#151a30] text-[#8da3cc]'
                      }`}
                    >
                      LONG ▲ (SUBE)
                    </button>
                    <button
                      id="futures-side-short"
                      type="button"
                      onClick={() => setFuturesSide('SHORT')}
                      className={`pixel-btn py-1.5 font-pixel-title text-[9px] ${
                        futuresSide === 'SHORT'
                          ? 'bg-[#9c1732] text-[#ffe6eb]'
                          : 'bg-[#151a30] text-[#8da3cc]'
                      }`}
                    >
                      SHORT ▼ (BAJA)
                    </button>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between text-[8px] text-[#8da3cc]">
                      <span>APALANCAMIENTO</span>
                      <span className={leverage >= 10 ? 'text-[#ff6677]' : 'text-[#ffe45e]'}>
                        {leverage === 20
                          ? 'RIESGO EXTREMO'
                          : leverage === 10
                            ? 'RIESGO ALTO'
                            : leverage === 5
                              ? 'RIESGO MEDIO'
                              : 'CONSERVADOR'}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {LEVERAGE_OPTIONS.map((lev) => (
                        <button
                          key={lev}
                          id={`futures-lev-${lev}x`}
                          type="button"
                          onClick={() => setLeverage(lev)}
                          className={`border py-1 font-pixel-title text-[8px] cursor-pointer ${
                            leverage === lev
                              ? 'border-[#ffe45e] bg-[#ffe45e]/20 text-[#ffe45e]'
                              : 'border-[#243052] bg-[#0b1024] text-[#8da3cc]'
                          }`}
                        >
                          {lev}x
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between text-[8px] text-[#8da3cc]">
                      <span>MARGEN EN USD (SALDO {formatUsd(state.usd, 2)})</span>
                      <span className="text-[#99f6ff]">
                        POSICIÓN {formatUsd(previewNotional, 1)}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[0.25, 0.5, 0.75, 1].map((frac) => (
                        <button
                          key={frac}
                          type="button"
                          onClick={() => setMarginFraction(frac)}
                          className={`border py-1 font-pixel-ui text-[9px] cursor-pointer ${
                            marginFraction === frac
                              ? 'border-[#12d6f5] bg-[#12d6f5]/20 text-[#99f6ff]'
                              : 'border-[#243052] bg-[#0b1024] text-[#8da3cc]'
                          }`}
                        >
                          {Math.round(frac * 100)}%
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-[#243052] pt-1.5 text-[9px]">
                    <span className="text-[#8da3cc]">
                      Margen: <strong className="text-[#24f58c]">{formatUsd(previewMargin, 2)}</strong>
                    </span>
                    <span className="text-[#ff99aa]">
                      LIQ: <strong>{formatUsd(previewLiq, 2)}</strong>
                    </span>
                  </div>

                  <button
                    id="open-futures-btn"
                    type="button"
                    disabled={!canOpenFutures}
                    onClick={() => onOpenPosition(futuresSide, leverage, previewMargin)}
                    className={`pixel-btn w-full py-2 font-pixel-title text-[9px] ${
                      futuresSide === 'LONG'
                        ? 'bg-[#199e5e] text-[#05120b] hover:bg-[#24bf75]'
                        : 'bg-[#cf2144] text-white hover:bg-[#eb2d53]'
                    }`}
                  >
                    {previewMargin < 2
                      ? 'MÍNIMO $2.00 USD DE MARGEN'
                      : `ABRIR ${futuresSide} ${leverage}x · ${formatUsd(previewMargin, 2)}`}
                  </button>
                </div>

                <div className="space-y-1.5">
                  <div className="font-pixel-ui text-[9px] text-[#8da3cc]">
                    POSICIONES ABIERTAS ({state.openPositions.length}/5) · GANAR SUMA PUNTOS, PERDER RESTA
                  </div>
                  {state.openPositions.length === 0 ? (
                    <div className="border border-dashed border-[#2c3e6b] bg-[#080b18] p-2.5 text-center font-pixel-ui text-[9px] text-[#5f75a6]">
                      No tenés operaciones activas. Usá LONG en mercados alcistas o SHORT en caídas.
                    </div>
                  ) : (
                    state.openPositions.map((pos) => {
                      const snap = computePositionPnl(pos, market.priceUsd);
                      const isProfit = snap.pnlUsd >= 0;

                      return (
                        <div
                          key={pos.id}
                          className="border-2 border-[#243359] bg-[#090e21] p-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`px-1.5 py-0.5 font-pixel-title text-[7px] ${
                                  pos.side === 'LONG'
                                    ? 'bg-[#24f58c]/20 text-[#24f58c]'
                                    : 'bg-[#ff3355]/25 text-[#ff99aa]'
                                }`}
                              >
                                {pos.side} {pos.leverage}x
                              </span>
                              <span className="font-pixel-ui text-[9px] text-[#e6f7ff]">
                                {formatUsd(pos.marginUsd, 2)}
                              </span>
                            </div>

                            <div className="text-right">
                              <span
                                className={`font-pixel-title text-[9px] ${
                                  isProfit ? 'text-[#24f58c]' : 'text-[#ff3355]'
                                }`}
                              >
                                {isProfit ? '+' : ''}
                                {formatUsd(snap.pnlUsd, 2)} ({isProfit ? '+' : ''}
                                {snap.roePct.toFixed(0)}%)
                              </span>
                            </div>
                          </div>

                          <div className="mt-1.5 flex items-center justify-between gap-2 text-[8px]">
                            <span className="text-[#8da3cc]">
                              ENT {formatUsd(pos.entryPrice, 2)} ·{' '}
                              <span className="text-[#ff99aa]">
                                LIQ {formatUsd(pos.liquidationPrice, 2)}
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={() => onClosePosition(pos.id)}
                              className={`pixel-btn px-2.5 py-1 font-pixel-title text-[7px] ${
                                isProfit
                                  ? 'bg-[#24f58c] text-[#060812]'
                                  : 'bg-[#4d1828] text-[#ff99aa]'
                              }`}
                            >
                              CERRAR ({formatUsd(snap.equityUsd, 2)})
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: SKINS (GEMS), REMOVE ADS $0.50, GEM MINI-PURCHASES & COSMETICS */}
        {activeTab === 'shop' && (
          <div className="space-y-2.5">
            {state.adsRemoved ? (
              <div className="flex items-center justify-between border-2 border-[#24f58c]/60 bg-[#092117] px-2.5 py-1.5">
                <span className="font-pixel-ui text-[9px] text-[#a8ffd4]">
                  ✓ SIN PUBLICIDAD ACTIVO · CRYO INSTANTÁNEO
                </span>
                <span className="font-pixel-title text-[8px] text-[#24f58c]">VIP</span>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 border-2 border-[#f5aa14] bg-[#211606] p-2">
                <div className="min-w-0">
                  <div className="font-pixel-title text-[8px] text-[#ffe45e]">
                    ELIMINAR PUBLICIDAD PARA SIEMPRE
                  </div>
                  <div className="mt-0.5 font-pixel-ui text-[8px] text-[#d9c79e]">
                    Sin banners ni anuncios + Cryo sin espera + 25 Gemas
                  </div>
                </div>
                <button
                  id="shop-remove-ads-btn"
                  type="button"
                  disabled={purchasingSku !== null}
                  onClick={() => onPurchaseIap(REMOVE_ADS_PACKAGE.sku)}
                  className="pixel-btn shrink-0 bg-[#f5aa14] px-2.5 py-1.5 font-pixel-title text-[8px] text-[#060812] hover:bg-[#ffbe3b]"
                >
                  {purchasingSku === REMOVE_ADS_PACKAGE.sku ? '...' : '$0.50'}
                </button>
              </div>
            )}

            <div className="grid grid-cols-3 gap-1">
              <button
                id="shop-subtab-skins"
                type="button"
                onClick={() => setShopSection('skins')}
                className={`pixel-btn py-1.5 font-pixel-ui text-[9px] ${
                  shopSection === 'skins'
                    ? 'bg-[#361947] text-[#ffabf0]'
                    : 'bg-[#101730] text-[#8da3cc]'
                }`}
              >
                SKINS
              </button>
              <button
                id="shop-subtab-gems"
                type="button"
                onClick={() => setShopSection('gems')}
                className={`pixel-btn py-1.5 font-pixel-ui text-[9px] ${
                  shopSection === 'gems'
                    ? 'bg-[#0e4259] text-[#99f6ff]'
                    : 'bg-[#101730] text-[#8da3cc]'
                }`}
              >
                GEMAS ($)
              </button>
              <button
                id="shop-subtab-cosmetics"
                type="button"
                onClick={() => setShopSection('cosmetics')}
                className={`pixel-btn py-1.5 font-pixel-ui text-[9px] ${
                  shopSection === 'cosmetics'
                    ? 'bg-[#2e2410] text-[#ffe45e]'
                    : 'bg-[#101730] text-[#8da3cc]'
                }`}
              >
                DECORAR
              </button>
            </div>

            {shopSection === 'skins' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between px-0.5">
                  <span className="font-pixel-ui text-[9px] text-[#ffabf0]">
                    SKINS DE SALA (SOLO CON GEMAS)
                  </span>
                  <span className="flex items-center gap-1 font-pixel-ui text-[9px] text-[#99f6ff]">
                    <img src="./assets/icons/shop_gem.png" alt="" className="pixelated h-3 w-3" />
                    {state.neonGems} GEM
                  </span>
                </div>

                {state.equippedSkinId && (
                  <button
                    type="button"
                    onClick={() => onBuyOrEquipSkin(null)}
                    className="pixel-btn w-full bg-[#1a2647] py-1 font-pixel-ui text-[9px] text-[#99f6ff]"
                  >
                    USAR FONDO EVOLUTIVO POR NIVEL (ACTUAL: SKIN CUSTOM)
                  </button>
                )}

                <div className="grid grid-cols-2 gap-2">
                  {ROOM_SKINS_CATALOG.map((skin) => {
                    const owned = state.ownedSkins.includes(skin.id);
                    const equipped = state.equippedSkinId === skin.id;
                    const canAfford = state.neonGems >= skin.costGems;

                    return (
                      <div
                        key={skin.id}
                        className={`flex flex-col justify-between border-2 p-1.5 ${
                          equipped
                            ? 'border-[#24f58c] bg-[#092119]'
                            : 'border-[#243359] bg-[#0a0f22]'
                        }`}
                      >
                        <div>
                          <div className="relative h-20 w-full overflow-hidden border border-[#243052] bg-[#060812]">
                            <img
                              src={skin.backgroundPath}
                              alt={skin.name}
                              className="pixelated h-full w-full object-cover object-center"
                            />
                            <span
                              className="absolute left-1 top-1 bg-[#060812]/90 px-1 py-0.5 font-pixel-title text-[6px]"
                              style={{ color: skin.accentColor }}
                            >
                              {skin.themeTag}
                            </span>
                          </div>
                          <div className="mt-1.5 font-pixel-ui text-[9px] leading-tight text-[#e6f7ff]">
                            {skin.name}
                          </div>
                        </div>

                        {owned ? (
                          <button
                            id={`equip-skin-${skin.id}`}
                            type="button"
                            onClick={() => onBuyOrEquipSkin(skin.id)}
                            className={`pixel-btn mt-1.5 w-full py-1 font-pixel-ui text-[8px] ${
                              equipped
                                ? 'bg-[#24f58c] text-[#060812]'
                                : 'bg-[#24366b] text-[#e6f7ff]'
                            }`}
                          >
                            {equipped ? '✓ ACTIVA (QUITAR)' : 'EQUIPAR SKIN'}
                          </button>
                        ) : (
                          <button
                            id={`buy-skin-${skin.id}`}
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onBuyOrEquipSkin(skin.id)}
                            className="pixel-btn mt-1.5 flex w-full items-center justify-center gap-1 bg-[#0e5573] py-1 font-pixel-ui text-[8px] text-[#99f6ff] hover:bg-[#147299]"
                          >
                            <img src="./assets/icons/shop_gem.png" alt="" className="pixelated h-3 w-3" />
                            <span>{skin.costGems} GEMAS</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {shopSection === 'gems' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between px-0.5">
                  <span className="font-pixel-ui text-[9px] text-[#99f6ff]">
                    MINI COMPRAS DE GEMAS (DINERO REAL SIM.)
                  </span>
                  <span className="font-pixel-ui text-[8px] text-[#8da3cc]">$0.50 – $4.99</span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {GEM_MINI_PACKAGES.map((pkg) => {
                    const isBuying = purchasingSku === pkg.sku;
                    return (
                      <div
                        key={pkg.sku}
                        className="flex flex-col justify-between border-2 border-[#164d69] bg-[#081524] p-2"
                      >
                        <div>
                          {pkg.badge && (
                            <span className="mb-1 inline-block bg-[#12d6f5] px-1.5 py-0.5 font-pixel-title text-[6px] text-[#060812]">
                              {pkg.badge}
                            </span>
                          )}
                          <div className="flex items-center gap-1.5">
                            <img src="./assets/icons/shop_gem.png" alt="" className="pixelated h-5 w-5" />
                            <span className="font-pixel-title text-[10px] text-[#99f6ff]">
                              +{pkg.rewardGems}
                            </span>
                          </div>
                          <div className="mt-0.5 font-pixel-ui text-[9px] text-[#e6f7ff]">
                            {pkg.name}
                          </div>
                        </div>

                        <button
                          id={`buy-iap-${pkg.sku}`}
                          type="button"
                          disabled={purchasingSku !== null}
                          onClick={() => onPurchaseIap(pkg.sku)}
                          className="pixel-btn mt-2 w-full bg-[#12d6f5] py-1.5 font-pixel-title text-[8px] text-[#060812] hover:bg-[#5ce5fa]"
                        >
                          {isBuying ? 'PROCESANDO...' : pkg.priceLabel}
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between px-0.5 pt-1">
                  <span className="font-pixel-ui text-[9px] text-[#ffe45e]">
                    PAQUETES DE CAPITAL USD + CRYO
                  </span>
                  <span className="font-pixel-ui text-[8px] text-[#8da3cc]">GOOGLE PLAY SIM.</span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {IAP_PACKAGES.map((pkg) => {
                    const isBuying = purchasingSku === pkg.sku;
                    return (
                      <div
                        key={pkg.sku}
                        className="flex flex-col justify-between border-2 border-[#4d3910] bg-[#141009] p-2"
                      >
                        <div>
                          {pkg.badge && (
                            <span className="mb-1 inline-block bg-[#f5aa14] px-1.5 py-0.5 font-pixel-title text-[6px] text-[#060812]">
                              {pkg.badge}
                            </span>
                          )}
                          <div className="font-pixel-ui text-[9px] text-[#ffe45e]">{pkg.name}</div>
                          <ul className="mt-1 space-y-0.5 text-[8px] text-[#d9e5ff]">
                            <li className="text-[#24f58c]">+{formatUsd(pkg.rewardUsd, 0)} USD</li>
                            <li className="text-[#99f6ff]">+{pkg.rewardGems} Gemas</li>
                            <li className="text-[#ffe45e]">+{pkg.rewardCryoCharges} Cryo</li>
                          </ul>
                        </div>

                        <button
                          id={`buy-iap-${pkg.sku}`}
                          type="button"
                          disabled={purchasingSku !== null}
                          onClick={() => onPurchaseIap(pkg.sku)}
                          className="pixel-btn mt-2 w-full bg-[#f5aa14] py-1.5 font-pixel-title text-[8px] text-[#060812] hover:bg-[#ffbe3b]"
                        >
                          {isBuying ? 'PROCESANDO...' : pkg.priceLabel}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {shopSection === 'cosmetics' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between px-0.5">
                  <span className="font-pixel-ui text-[9px] text-[#ffe45e]">
                    DECORACIONES DE SALA (SOLO ESTÉTICO)
                  </span>
                  <span className="font-pixel-ui text-[8px] text-[#24f58c]">0% PAY-TO-WIN</span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {COSMETICS_CATALOG.map((item) => {
                    const owned = state.ownedCosmetics.includes(item.id);
                    const equipped = state.equippedCosmetics.includes(item.id);
                    const canBuyUsd = state.usd >= item.costUsd;
                    const canBuyGems = state.neonGems >= item.costGems;

                    return (
                      <div
                        key={item.id}
                        className={`flex flex-col justify-between border-2 p-2 ${
                          equipped
                            ? 'border-[#24f58c] bg-[#0a1c19]'
                            : 'border-[#243359] bg-[#0a0f22]'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <img
                            src={item.imagePath}
                            alt={item.name}
                            className="pixelated h-10 w-10 shrink-0 border border-[#243052] bg-[#060812]"
                          />
                          <div className="min-w-0">
                            <div className="font-pixel-ui text-[9px] leading-tight text-[#e6f7ff]">
                              {item.name}
                            </div>
                            <div className="mt-0.5 text-[8px] text-[#8da3cc]">Decoración sala</div>
                          </div>
                        </div>

                        {owned ? (
                          <button
                            type="button"
                            onClick={() => onBuyOrToggleCosmetic(item.id, 'usd')}
                            className={`pixel-btn mt-2 w-full py-1 font-pixel-ui text-[9px] ${
                              equipped
                                ? 'bg-[#24f58c] text-[#060812]'
                                : 'bg-[#243359] text-[#e6f7ff]'
                            }`}
                          >
                            {equipped ? 'EQUIPADO (QUITAR)' : 'COLOCAR EN SALA'}
                          </button>
                        ) : (
                          <div className="mt-2 grid grid-cols-2 gap-1">
                            <button
                              type="button"
                              disabled={!canBuyUsd}
                              onClick={() => onBuyOrToggleCosmetic(item.id, 'usd')}
                              className="pixel-btn bg-[#145238] py-1 font-pixel-ui text-[8px] text-[#a8ffd4]"
                            >
                              {formatUsd(item.costUsd, 0)}
                            </button>
                            <button
                              type="button"
                              disabled={!canBuyGems}
                              onClick={() => onBuyOrToggleCosmetic(item.id, 'gems')}
                              className="pixel-btn bg-[#0e4d66] py-1 font-pixel-ui text-[8px] text-[#99f6ff]"
                            >
                              {item.costGems} GEM
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
