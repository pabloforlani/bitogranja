import React, { useState } from 'react';
import {
  computeLiquidationPrice,
  computePositionPnl,
  REGIME_PROFILES,
} from '../../engine/marketEngine';
import type { GameState, LeverageOption, PositionSide } from '../../models/game';
import { formatBto, formatUsd } from '../../utils/format';

interface MarketTabProps {
  state: GameState;
  onSellBto: (btoAmount: number) => void;
  onBuyBto: (usdAmount: number) => void;
  onOpenPosition: (side: PositionSide, leverage: LeverageOption, marginUsd: number) => void;
  onClosePosition: (positionId: string) => void;
}

const LEVERAGE_OPTIONS: LeverageOption[] = [2, 5, 10, 20];

export const MarketTab: React.FC<MarketTabProps> = ({
  state,
  onSellBto,
  onBuyBto,
  onOpenPosition,
  onClosePosition,
}) => {
  const [subTab, setSubTab] = useState<'spot' | 'futures'>('spot');
  const [tradeMode, setTradeMode] = useState<'sell' | 'buy'>('sell');
  const [futuresSide, setFuturesSide] = useState<PositionSide>('LONG');
  const [leverage, setLeverage] = useState<LeverageOption>(5);
  const [marginFraction, setMarginFraction] = useState<number>(0.25);

  const market = state.market;
  const regimeProfile = REGIME_PROFILES[market.regime];
  const priceDelta = market.priceUsd - market.previousPriceUsd;
  const deltaPct =
    market.previousPriceUsd > 0 ? (priceDelta / market.previousPriceUsd) * 100 : 0;
  const isUp = priceDelta >= 0;

  const chartW = 340;
  const chartH = 110;
  const history = market.history.length >= 2 ? market.history : [market.priceUsd, market.priceUsd];
  const minVal = Math.min(...history) * 0.94;
  const maxVal = Math.max(...history) * 1.06;
  const range = Math.max(0.08, maxVal - minVal);

  const priceToY = (val: number) =>
    Math.min(chartH - 5, Math.max(5, chartH - ((val - minVal) / range) * (chartH - 14) - 7));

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

  return (
    <div id="tab-view-market" className="flex flex-1 flex-col overflow-hidden bg-[#070a16]">
      {/* Dedicated Exchange Header & Large Retro Chart */}
      <div className="border-b-2 border-[#2c3e6b] bg-[#080d1d] p-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="font-pixel-ui text-[9px] text-[#8da3cc]">EXCHANGE · BTO / USD</div>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span
                id="market-price-value"
                className="font-pixel-title text-base text-[#ffe45e]"
              >
                {formatUsd(market.priceUsd, 2)}
              </span>
              <span
                className="font-pixel-ui text-[11px]"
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

        <div className="mt-2 border-2 border-[#1d2b4f] bg-[#040712] p-1.5">
          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="h-[108px] w-full overflow-visible"
            role="img"
            aria-label="Gráfico en vivo del mercado BTO/USD"
          >
            <line x1="0" y1="26" x2={chartW} y2="26" stroke="#141f3d" strokeDasharray="3 3" />
            <line x1="0" y1="56" x2={chartW} y2="56" stroke="#141f3d" strokeDasharray="3 3" />
            <line x1="0" y1="86" x2={chartW} y2="86" stroke="#141f3d" strokeDasharray="3 3" />

            {state.openPositions.map((pos) => (
              <line
                key={pos.id}
                x1="0"
                y1={priceToY(pos.entryPrice)}
                x2={chartW}
                y2={priceToY(pos.entryPrice)}
                stroke={pos.side === 'LONG' ? '#24f58c' : '#ff3355'}
                strokeOpacity="0.65"
                strokeDasharray="4 2"
              />
            ))}

            <polygon points={areaPoints} fill={lineColor} fillOpacity="0.16" />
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
          className="mt-1.5 truncate border-l-2 pl-2 font-pixel-ui text-[9px] text-[#cde6ff]"
          style={{ borderColor: regimeProfile.color }}
        >
          {market.headline}
        </p>
      </div>

      {/* 2 Exclusive Sub-Tabs: Spot | Futuros */}
      <div className="grid grid-cols-2 border-b-2 border-[#243052] bg-[#080c1a]">
        <button
          id="market-subtab-spot"
          type="button"
          onClick={() => setSubTab('spot')}
          className={`border-r border-[#243052] py-2.5 font-pixel-title text-[9px] cursor-pointer ${
            subTab === 'spot'
              ? 'bg-[#12263d] text-[#12d6f5] shadow-[inset_0_-3px_0_#12d6f5]'
              : 'text-[#8da3cc]'
          }`}
        >
          SPOT
        </button>
        <button
          id="market-subtab-futures"
          type="button"
          onClick={() => setSubTab('futures')}
          className={`py-2.5 font-pixel-title text-[9px] cursor-pointer ${
            subTab === 'futures'
              ? 'bg-[#2e1538] text-[#ffabf0] shadow-[inset_0_-3px_0_#ff33c4]'
              : 'text-[#8da3cc]'
          }`}
        >
          FUTUROS ({state.openPositions.length})
        </button>
      </div>

      {/* Scrollable Trading Panel */}
      <div className="pixel-scroll flex-1 space-y-3 overflow-y-auto p-3">
        {subTab === 'spot' && (
          <div className="border-2 border-[#2c3e6b] bg-[#0a0f22] p-3 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <button
                id="market-mode-sell"
                type="button"
                onClick={() => setTradeMode('sell')}
                className={`pixel-btn py-2 font-pixel-ui text-[10px] ${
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
                className={`pixel-btn py-2 font-pixel-ui text-[10px] ${
                  tradeMode === 'buy'
                    ? 'bg-[#99680b] text-[#fff7bd]'
                    : 'bg-[#141c36] text-[#8da3cc]'
                }`}
              >
                COMPRAR BTO ← USD
              </button>
            </div>

            {tradeMode === 'sell' ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-[#8da3cc]">
                    BTO en billetera:{' '}
                    <strong className="text-[#ffe45e]">{formatBto(state.bitocoins, 2)}</strong>
                  </span>
                  <span className="text-[#24f58c]">
                    ≈ {formatUsd(state.bitocoins * market.priceUsd, 2)}
                  </span>
                </div>
                {state.uncollectedBto >= 0.1 && (
                  <p className="text-[8px] text-[#99f6ff]">
                    Tip: Tenés +{formatBto(state.uncollectedBto, 2)} BTO listos para cosechar en Granja.
                  </p>
                )}
                <div className="grid grid-cols-4 gap-2">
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
                        className="pixel-btn flex flex-col items-center bg-[#0f5438] py-2.5 text-[#e6fff2] hover:bg-[#16734d]"
                      >
                        <span className="font-pixel-title text-[9px]">
                          {Math.round(frac * 100)}%
                        </span>
                        <span className="mt-1 font-pixel-ui text-[8px] text-[#a8ffd4]">
                          +{formatUsd(usdOut, 1)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-[#8da3cc]">
                    USD disponibles:{' '}
                    <strong className="text-[#24f58c]">{formatUsd(state.usd, 2)}</strong>
                  </span>
                  <span className="text-[#ffe45e]">Comprá barato en caídas</span>
                </div>
                <div className="grid grid-cols-4 gap-2">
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
                        className="pixel-btn flex flex-col items-center bg-[#7a5009] py-2.5 text-[#fff7bd] hover:bg-[#9c670d]"
                      >
                        <span className="font-pixel-title text-[9px]">
                          {Math.round(frac * 100)}%
                        </span>
                        <span className="mt-1 font-pixel-ui text-[8px] text-[#ffe45e]">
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

        {subTab === 'futures' && (
          <div className="space-y-3">
            <div className="border-2 border-[#3f2459] bg-[#100a1f] p-3 space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <button
                  id="futures-side-long"
                  type="button"
                  onClick={() => setFuturesSide('LONG')}
                  className={`pixel-btn py-2 font-pixel-title text-[9px] ${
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
                  className={`pixel-btn py-2 font-pixel-title text-[9px] ${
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
                      type="button"
                      onClick={() => setLeverage(lev)}
                      className={`border py-1.5 font-pixel-title text-[9px] cursor-pointer ${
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
                  <span>MARGEN USD ({formatUsd(state.usd, 2)})</span>
                  <span className="text-[#99f6ff]">POSICIÓN {formatUsd(previewNotional, 1)}</span>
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

              <div className="flex items-center justify-between border-t border-[#243052] pt-2 text-[9px]">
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
                className={`pixel-btn w-full py-2.5 font-pixel-title text-[9px] ${
                  futuresSide === 'LONG'
                    ? 'bg-[#199e5e] text-[#05120b]'
                    : 'bg-[#cf2144] text-white'
                }`}
              >
                {previewMargin < 2
                  ? 'MÍNIMO $2.00 USD DE MARGEN'
                  : `ABRIR ${futuresSide} ${leverage}x · ${formatUsd(previewMargin, 2)}`}
              </button>
            </div>

            <div className="space-y-2">
              <div className="font-pixel-ui text-[9px] text-[#8da3cc]">
                POSICIONES ABIERTAS ({state.openPositions.length}/5)
              </div>
              {state.openPositions.length === 0 ? (
                <div className="border border-dashed border-[#2c3e6b] bg-[#080b18] p-3 text-center font-pixel-ui text-[9px] text-[#5f75a6]">
                  Sin posiciones abiertas. Ganar suma puntos en el ranking; perder resta.
                </div>
              ) : (
                state.openPositions.map((pos) => {
                  const snap = computePositionPnl(pos, market.priceUsd);
                  const isProfit = snap.pnlUsd >= 0;
                  return (
                    <div key={pos.id} className="border-2 border-[#243359] bg-[#090e21] p-2.5">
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

                      <div className="mt-2 flex items-center justify-between gap-2 text-[8px]">
                        <span className="text-[#8da3cc]">
                          ENT {formatUsd(pos.entryPrice, 2)} ·{' '}
                          <span className="text-[#ff99aa]">LIQ {formatUsd(pos.liquidationPrice, 2)}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => onClosePosition(pos.id)}
                          className={`pixel-btn px-2.5 py-1 font-pixel-title text-[7px] ${
                            isProfit ? 'bg-[#24f58c] text-[#060812]' : 'bg-[#4d1828] text-[#ff99aa]'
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
    </div>
  );
};
