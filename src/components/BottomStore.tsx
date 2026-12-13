import React, { useState } from 'react';
import {
  COOLING_CATALOG,
  COSMETICS_CATALOG,
  HARDWARE_CATALOG,
  IAP_PACKAGES,
} from '../data/catalog';
import { REGIME_PROFILES } from '../engine/marketEngine';
import {
  getCoolingUnitCostUsd,
  getHardwareUnitCostUsd,
  getHardwareUpgradeCostUsd,
} from '../engine/miningEngine';
import type { GameState } from '../models/game';
import { formatBto, formatHashrate, formatUsd, formatWatts } from '../utils/format';

export type StoreTabId = 'hardware' | 'market' | 'shop';

interface BottomStoreProps {
  activeTab: StoreTabId;
  onChangeTab: (tab: StoreTabId) => void;
  state: GameState;
  purchasingSku: string | null;
  onBuyHardware: (id: string) => void;
  onUpgradeHardware: (id: string) => void;
  onBuyCooling: (id: string) => void;
  onSellBto: (btoAmount: number) => void;
  onBuyBto: (usdAmount: number) => void;
  onPurchaseIap: (sku: string) => void;
  onBuyOrToggleCosmetic: (id: string, payWith: 'gems' | 'usd') => void;
}

export const BottomStore: React.FC<BottomStoreProps> = ({
  activeTab,
  onChangeTab,
  state,
  purchasingSku,
  onBuyHardware,
  onUpgradeHardware,
  onBuyCooling,
  onSellBto,
  onBuyBto,
  onPurchaseIap,
  onBuyOrToggleCosmetic,
}) => {
  const [tradeMode, setTradeMode] = useState<'sell' | 'buy'>('sell');

  const market = state.market;
  const regimeProfile = REGIME_PROFILES[market.regime];
  const priceDelta = market.priceUsd - market.previousPriceUsd;
  const deltaPct =
    market.previousPriceUsd > 0 ? (priceDelta / market.previousPriceUsd) * 100 : 0;
  const isUp = priceDelta >= 0;

  // Build crisp SVG polyline points for the live BTO/USD market chart
  const chartW = 320;
  const chartH = 74;
  const history = market.history.length >= 2 ? market.history : [market.priceUsd, market.priceUsd];
  const minVal = Math.min(...history) * 0.94;
  const maxVal = Math.max(...history) * 1.06;
  const range = Math.max(0.08, maxVal - minVal);

  const chartPoints = history
    .map((val, idx) => {
      const x = (idx / Math.max(1, history.length - 1)) * chartW;
      const y = chartH - ((val - minVal) / range) * (chartH - 10) - 5;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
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

  return (
    <section
      aria-label="Panel inferior de Hardware, Mercado y Tienda"
      className="pixel-panel relative z-20 flex h-[44%] min-h-[250px] max-h-[355px] flex-col overflow-hidden"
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
        {/* TAB 1: HARDWARE & COOLING (PRICED IN USD!) */}
        {activeTab === 'hardware' && (
          <>
            <div className="flex items-center justify-between px-0.5">
              <span className="font-pixel-ui text-[10px] text-[#12d6f5]">
                PLACAS Y RIGS (SE COMPRAN EN USD)
              </span>
              <span className="font-pixel-ui text-[9px] text-[#24f58c]">
                SALDO {formatUsd(state.usd, 2)}
              </span>
            </div>

            {HARDWARE_CATALOG.map((hw) => {
              const owned = state.ownedHardware[hw.id] ?? 0;
              const upgLvl = state.hardwareUpgrades[hw.id] ?? 0;
              const unitCostUsd = getHardwareUnitCostUsd(hw.id, owned);
              const upgCostUsd = getHardwareUpgradeCostUsd(hw.id, upgLvl);
              const unlocked = state.level >= hw.unlockLevel;
              const canBuy = unlocked && state.usd >= unitCostUsd;
              const canUpg = owned > 0 && state.usd >= upgCostUsd;
              const unitHash = hw.baseHashrateMhs * (1 + upgLvl * 0.22);

              return (
                <div
                  key={hw.id}
                  className={`border-2 p-2 ${
                    unlocked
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
                        <span className="truncate font-pixel-ui text-[11px] text-[#e6f7ff]">
                          {hw.name}
                        </span>
                        <span className="shrink-0 bg-[#172345] px-1.5 py-0.5 font-pixel-ui text-[9px] text-[#99f6ff]">
                          x{owned}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[9px] leading-snug text-[#8da3cc]">
                        +{formatHashrate(unitHash)} ·{' '}
                        <span className="text-[#ffe45e]">{formatWatts(hw.powerWatts)}</span> · Calor +
                        {hw.baseHeatPerSec.toFixed(1)}
                      </p>

                      {unlocked ? (
                        <div className="mt-1.5 flex items-center gap-1.5">
                          <button
                            id={`buy-hw-${hw.id}`}
                            type="button"
                            disabled={!canBuy}
                            onClick={() => onBuyHardware(hw.id)}
                            className="pixel-btn flex-1 bg-[#146e48] py-1 font-pixel-ui text-[9px] text-[#e6fff2] hover:bg-[#198c5c]"
                          >
                            COMPRAR · {formatUsd(unitCostUsd, 0)}
                          </button>

                          {owned > 0 && (
                            <button
                              id={`upg-hw-${hw.id}`}
                              type="button"
                              disabled={!canUpg}
                              onClick={() => onUpgradeHardware(hw.id)}
                              className="pixel-btn bg-[#24366b] px-2 py-1 font-pixel-ui text-[9px] text-[#99f6ff] hover:bg-[#314a91]"
                              title="+22% Hashrate a todas las unidades de este rig"
                            >
                              BIOS v{upgLvl + 2} · {formatUsd(upgCostUsd, 0)}
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="mt-1.5 border border-[#243052] bg-[#060812] px-2 py-1 font-pixel-ui text-[9px] text-[#f5aa14]">
                          BLOQUEADO · ALCANZÁ NIVEL {hw.unlockLevel}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Cooling Systems Section (PRICED IN USD!) */}
            <div className="flex items-center justify-between px-0.5 pt-2">
              <span className="font-pixel-ui text-[10px] text-[#99f6ff]">
                REFRIGERACIÓN Y VENTILADORES (USD)
              </span>
              <span className="font-pixel-ui text-[9px] text-[#5f75a6]">
                EVITA &gt;80°C
              </span>
            </div>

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
                      <span className="truncate font-pixel-ui text-[11px] text-[#e6f7ff]">
                        {cool.name}
                      </span>
                      <span className="bg-[#0e324a] px-1.5 py-0.5 font-pixel-ui text-[9px] text-[#99f6ff]">
                        x{owned}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[9px] text-[#8da3cc]">
                      Enfría -{cool.coolingPerSec.toFixed(1)}/s ·{' '}
                      <span className="text-[#ffe45e]">{formatWatts(cool.powerWatts)}</span> · Toque -
                      {cool.tapCoolBonus}°C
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
          </>
        )}

        {/* TAB 2: LIVE BTO / USD EXCHANGE MARKET */}
        {activeTab === 'market' && (
          <div className="space-y-2.5">
            {/* Price Header + Regime Pill */}
            <div className="border-2 border-[#243359] bg-[#080d1d] p-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-pixel-ui text-[9px] text-[#8da3cc]">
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
                    className="inline-block border px-2 py-0.5 font-pixel-title text-[8px]"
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

              {/* Retro 16-bit Price Chart */}
              <div className="mt-2 border border-[#1d2b4f] bg-[#040712] p-1">
                <svg
                  viewBox={`0 0 ${chartW} ${chartH}`}
                  className="h-[72px] w-full overflow-visible"
                  role="img"
                  aria-label="Gráfico en tiempo real de precio BTO en USD"
                >
                  <line x1="0" y1="18" x2={chartW} y2="18" stroke="#141f3d" strokeDasharray="3 3" />
                  <line x1="0" y1="38" x2={chartW} y2="38" stroke="#141f3d" strokeDasharray="3 3" />
                  <line x1="0" y1="58" x2={chartW} y2="58" stroke="#141f3d" strokeDasharray="3 3" />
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

              {/* Market News Headline */}
              <p className="mt-1.5 truncate border-l-2 pl-2 font-pixel-ui text-[9px] text-[#cde6ff]" style={{ borderColor: regimeProfile.color }}>
                {market.headline}
              </p>
            </div>

            {/* Exchange Controls: Sell BTO -> USD or Buy BTO <- USD */}
            <div className="border-2 border-[#2c3e6b] bg-[#0a0f22] p-2.5">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  id="market-mode-sell"
                  type="button"
                  onClick={() => setTradeMode('sell')}
                  className={`pixel-btn py-1.5 font-pixel-ui text-[10px] ${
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
                  className={`pixel-btn py-1.5 font-pixel-ui text-[10px] ${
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
                      Disponible: <strong className="text-[#ffe45e]">{formatBto(state.bitocoins, 2)} BTO</strong>
                    </span>
                    <span className="text-[#24f58c]">
                      Valor total: {formatUsd(state.bitocoins * market.priceUsd, 2)}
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
                      Disponible: <strong className="text-[#24f58c]">{formatUsd(state.usd, 2)}</strong>
                    </span>
                    <span className="text-[#ffe45e]">
                      Comprá barato en mercado bajista
                    </span>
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
          </div>
        )}

        {/* TAB 3: IAP STORE & ROOM COSMETICS */}
        {activeTab === 'shop' && (
          <>
            <div className="flex items-center justify-between px-0.5">
              <span className="font-pixel-ui text-[10px] text-[#ffe45e]">
                PAQUETES IAP (GOOGLE PLAY SIMULADO)
              </span>
              <span className="font-pixel-ui text-[9px] text-[#8da3cc]">$1 – $20 USD</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {IAP_PACKAGES.map((pkg) => {
                const isBuying = purchasingSku === pkg.sku;
                return (
                  <div
                    key={pkg.sku}
                    className="relative flex flex-col justify-between border-2 border-[#4d3910] bg-[#141009] p-2"
                  >
                    {pkg.badge && (
                      <span className="mb-1 inline-block self-start bg-[#f5aa14] px-1.5 py-0.5 font-pixel-title text-[7px] text-[#060812]">
                        {pkg.badge}
                      </span>
                    )}
                    <div>
                      <div className="font-pixel-ui text-[10px] text-[#ffe45e]">{pkg.name}</div>
                      <ul className="mt-1 space-y-0.5 text-[9px] text-[#d9e5ff]">
                        <li className="text-[#24f58c]">+{formatUsd(pkg.rewardUsd, 0)} USD</li>
                        <li className="text-[#99f6ff]">+{pkg.rewardGems} Gemas Neón</li>
                        <li className="text-[#ffe45e]">+{pkg.rewardCryoCharges} Cryo-Cool</li>
                      </ul>
                    </div>

                    <button
                      id={`buy-iap-${pkg.sku}`}
                      type="button"
                      disabled={purchasingSku !== null}
                      onClick={() => onPurchaseIap(pkg.sku)}
                      className="pixel-btn mt-2 w-full bg-[#f5aa14] py-1.5 font-pixel-title text-[9px] text-[#060812] hover:bg-[#ffbe3b]"
                    >
                      {isBuying ? 'PROCESANDO...' : pkg.priceLabel}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Purely Decorative Room Cosmetics */}
            <div className="flex items-center justify-between px-0.5 pt-2">
              <span className="font-pixel-ui text-[10px] text-[#99f6ff]">
                COSMÉTICOS DE SALA (SOLO ESTÉTICO)
              </span>
              <span className="font-pixel-ui text-[9px] text-[#24f58c]">0% PAY-TO-WIN</span>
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
          </>
        )}
      </div>
    </section>
  );
};
