import React, { useState } from 'react';
import { REGIME_PROFILES } from '../engine/marketEngine';
import type { GameMetrics, GameState } from '../models/game';
import { formatHashrate, formatUsd, formatWatts } from '../utils/format';

interface TopHudProps {
  state: GameState;
  metrics: GameMetrics;
  muted: boolean;
  readyStakesCount: number;
  onToggleMute: () => void;
  onOpenStaking: () => void;
  onOpenLeaderboard: () => void;
  onOpenInvestorRanking: () => void;
  onOpenSystemInfo: () => void;
  onOpenMarketTab: () => void;
}

function formatCompactCrypto(amount: number): string {
  if (amount >= 10000) return `${(amount / 1000).toFixed(2)}K`;
  if (amount >= 100) return amount.toFixed(2);
  if (amount >= 1) return amount.toFixed(4);
  return amount.toFixed(5);
}

export const TopHud: React.FC<TopHudProps> = ({
  state,
  metrics,
  muted,
  readyStakesCount,
  onToggleMute,
  onOpenStaking,
  onOpenLeaderboard,
  onOpenInvestorRanking,
  onOpenSystemInfo,
  onOpenMarketTab,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);

  const regimeProfile = REGIME_PROFILES[state.market.regime];
  const priceDelta = state.market.priceUsd - state.market.previousPriceUsd;
  const isUp = priceDelta >= 0;

  const coolBal = metrics.coolingBalancePoints;
  const isCoolDeficit = coolBal < 0;
  const tempRounded = Math.round(state.temperature);
  const coolBadgeText = `${coolBal >= 0 ? '+' : ''}${coolBal}`;

  return (
    <header
      id="minimalist-top-hud"
      className="relative z-40 border-b-2 border-[#12d6f5]/45 bg-[#060914]/90 px-2.5 py-1.5 shadow-[0_6px_20px_rgba(0,0,0,0.65)] backdrop-blur-md"
    >
      {/* Row 1: Compact Balances (₿ BTC/BTO + $ USD) & Highlighted TOP INVERSORES + Menu ☰ */}
      <div className="flex items-center justify-between gap-1.5">
        {/* Balances Cluster (tapping opens live Market) */}
        <button
          id="hud-balances-market-btn"
          type="button"
          onClick={onOpenMarketTab}
          title="Abrir Mercado BTO / USD"
          className="flex min-w-0 flex-1 items-center gap-2 border border-[#1d2c52] bg-[#090f22]/90 px-2 py-1 text-left transition-colors hover:border-[#12d6f5] cursor-pointer"
        >
          {/* Golden Bitcoin/Bitocoin Balance */}
          <div className="flex min-w-0 items-center gap-1">
            <img
              src="./assets/icons/bitocoin.png"
              alt="Bitocoin"
              className="pixelated h-5 w-5 shrink-0 drop-shadow-[0_0_6px_rgba(255,228,94,0.75)]"
            />
            <div className="min-w-0 leading-tight">
              <div
                id="hud-bto-balance"
                className="truncate font-pixel-title text-[8px] text-[#ffe45e]"
              >
                ₿ {formatCompactCrypto(state.bitocoins)}
              </div>
              <div className="font-pixel-ui text-[6px] text-[#f5aa14]">
                BTO · {formatUsd(state.market.priceUsd, 2)}
              </div>
            </div>
          </div>

          <span className="h-5 w-[1px] shrink-0 bg-[#243359]" />

          {/* Green Virtual USD Balance */}
          <div className="flex min-w-0 items-center gap-1">
            <img
              src="./assets/icons/usd.png"
              alt="Dólar Virtual"
              className="pixelated h-5 w-5 shrink-0 drop-shadow-[0_0_5px_rgba(36,245,140,0.65)]"
            />
            <div className="min-w-0 leading-tight">
              <div
                id="hud-usd-balance"
                className="truncate font-pixel-title text-[8px] text-[#24f58c]"
              >
                {formatUsd(state.usd, 2)}
              </div>
              <div className="font-pixel-ui text-[6px] text-[#8da3cc]">USD VIRTUAL</div>
            </div>
          </div>
        </button>

        {/* Highlighted Golden Crown/Medal TOP INVERSORES Button */}
        <button
          id="hud-top-investors-btn"
          type="button"
          onClick={onOpenInvestorRanking}
          title="Ranking Top Inversores"
          className="pixel-btn flex shrink-0 items-center gap-1 border-[#ffe45e] bg-gradient-to-b from-[#4a3609] to-[#291d05] px-2 py-1 shadow-[0_0_12px_rgba(245,170,20,0.38)] hover:brightness-110"
        >
          <img
            src="./assets/icons/investor_trophy.png"
            alt=""
            className="pixelated h-4 w-4 shrink-0"
          />
          <div className="leading-none text-left">
            <div className="font-pixel-title text-[6px] text-[#ffe45e]">TOP</div>
            <div className="mt-0.5 font-pixel-ui text-[6px] text-[#fff4ba]">INVERSORES</div>
          </div>
        </button>

        {/* Hamburger Menu Button ☰ */}
        <button
          id="hud-hamburger-btn"
          type="button"
          aria-expanded={menuOpen}
          aria-label="Abrir menú técnico"
          onClick={() => setMenuOpen((prev) => !prev)}
          className={`pixel-btn shrink-0 px-2.5 py-1.5 font-pixel-title text-[10px] ${
            menuOpen
              ? 'border-[#12d6f5] bg-[#123052] text-[#99f6ff]'
              : 'bg-[#121a33] text-[#e6f7ff] hover:bg-[#1c284d]'
          }`}
        >
          {menuOpen ? '✕' : '☰'}
        </button>
      </div>

      {/* Row 2: Dynamic Thermal / Cooling Balance Bar (❄️ -5 / +2 + °C + Spinning Fan) & Active Style Discount */}
      <div className="mt-1.5 flex items-center justify-between gap-2">
        <div
          id="hud-thermal-balance"
          className={`flex items-center gap-1.5 border px-2 py-0.5 font-pixel-ui text-[8px] ${
            isCoolDeficit
              ? 'border-[#ff4d4d]/75 bg-[#2e0c14]/90 text-[#ff99aa]'
              : 'border-[#24f58c]/65 bg-[#082418]/90 text-[#a8ffd4]'
          }`}
        >
          <img
            src="./assets/icons/fan_cooling.png"
            alt=""
            className="pixelated h-3.5 w-3.5 animate-spin"
            style={{ animationDuration: isCoolDeficit ? '0.6s' : '2.2s' }}
          />
          <span
            className={`font-pixel-title text-[8px] ${
              isCoolDeficit ? 'text-[#ff6b4a]' : 'text-[#24f58c]'
            }`}
          >
            ❄️ {coolBadgeText}
          </span>
          <span className="text-[#5f75a6]">·</span>
          <span
            className={`font-pixel-title text-[8px] ${
              metrics.isOverheating
                ? 'animate-pulse text-[#ff3355]'
                : tempRounded >= 65
                  ? 'text-[#ffe45e]'
                  : 'text-[#99f6ff]'
            }`}
          >
            {tempRounded}°C
          </span>
        </div>

        {/* Right compact status pills: Style Discount or Market/Level indicator */}
        <div className="flex items-center gap-1.5 min-w-0">
          {metrics.shopDiscountPct > 0 && (
            <span className="shrink-0 border border-[#ffe45e]/80 bg-[#2e2206] px-1.5 py-0.5 font-pixel-title text-[6px] text-[#ffe45e]">
              -{metrics.shopDiscountPct}% TIENDA
            </span>
          )}
          <span className="truncate border border-[#243359] bg-[#080e1f] px-1.5 py-0.5 font-pixel-ui text-[7px] text-[#99f6ff]">
            NV.{state.level} · {metrics.isPowerCut ? 'SIN LUZ' : formatHashrate(metrics.effectiveHashrateMhs)}
          </span>
        </div>
      </div>

      {/* Collapsible Compact Technical Drawer (☰) */}
      {menuOpen && (
        <div
          id="hud-technical-drawer"
          className="animate-sheet-up absolute inset-x-2 top-full z-50 mt-1.5 border-2 border-[#12d6f5] bg-[#070c1c]/98 p-3 shadow-[0_12px_32px_rgba(0,0,0,0.9)]"
        >
          <div className="mb-2 flex items-center justify-between border-b border-[#243359] pb-1.5">
            <span className="font-pixel-title text-[8px] text-[#99f6ff]">
              TELEMETRÍA DE RED & ACCESOS
            </span>
            <span className="font-pixel-ui text-[7px] text-[#ffe45e]">
              DÍA {metrics.billingDay}/30 · INV. {metrics.investorTier.badgeCode}
            </span>
          </div>

          {/* Secondary Technical Stats Grid */}
          <div className="grid grid-cols-2 gap-1.5 font-pixel-ui text-[8px]">
            <div className="border border-[#243052] bg-[#0a1024] p-1.5">
              <div className="text-[7px] text-[#8da3cc]">HASHRATE TOTAL</div>
              <div className="mt-0.5 font-pixel-title text-[8px] text-[#12d6f5]">
                {formatHashrate(metrics.effectiveHashrateMhs)}
              </div>
            </div>
            <div className="border border-[#243052] bg-[#0a1024] p-1.5">
              <div className="text-[7px] text-[#8da3cc]">CONSUMO / TARIFA</div>
              <div className="mt-0.5 font-pixel-title text-[8px] text-[#ffe45e]">
                {formatWatts(metrics.totalPowerWatts)} · {Math.round(metrics.zonePowerCostMultiplier * 100)}%
              </div>
            </div>
            <div className="border border-[#243052] bg-[#0a1024] p-1.5">
              <div className="text-[7px] text-[#8da3cc]">ESTADO DE LA RED</div>
              <div
                className={`mt-0.5 font-pixel-title text-[8px] ${
                  metrics.isPowerCut
                    ? 'text-[#ff3355]'
                    : metrics.isOverheating
                      ? 'text-[#f5aa14]'
                      : 'text-[#24f58c]'
                }`}
              >
                {metrics.isPowerCut
                  ? 'CORTE ELÉCTRICO'
                  : metrics.isOverheating
                    ? 'ALERTA TÉRMICA'
                    : `${metrics.activeSitesCount} SEDES ONLINE`}
              </div>
            </div>
            <div className="border border-[#243052] bg-[#0a1024] p-1.5">
              <div className="text-[7px] text-[#8da3cc]">MERCADO BTO/USD</div>
              <div className="mt-0.5 flex items-center gap-1 font-pixel-title text-[8px]">
                <span className="text-[#ffe45e]">{formatUsd(state.market.priceUsd, 2)}</span>
                <span style={{ color: isUp ? '#24f58c' : '#ff3355' }}>{isUp ? '▲' : '▼'}</span>
                <span style={{ color: regimeProfile.color }} className="text-[6px]">
                  {regimeProfile.shortLabel}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Secondary Action Buttons */}
          <div className="mt-2.5 grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenMarketTab();
              }}
              className="pixel-btn bg-[#29200a] py-1.5 font-pixel-ui text-[8px] text-[#ffe45e]"
            >
              📈 MERCADO
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenStaking();
              }}
              className="pixel-btn relative bg-[#15284d] py-1.5 font-pixel-ui text-[8px] text-[#99f6ff]"
            >
              🔒 STAKING
              {readyStakesCount > 0 && (
                <span className="ml-1 bg-[#24f58c] px-1 font-pixel-title text-[6px] text-[#060812]">
                  {readyStakesCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenLeaderboard();
              }}
              className="pixel-btn bg-[#1f2947] py-1.5 font-pixel-ui text-[8px] text-[#e6f7ff]"
            >
              🏆 LÍDERES
            </button>
          </div>

          <div className="mt-1.5 grid grid-cols-2 gap-1.5">
            <button
              id="hud-mute-btn"
              type="button"
              onClick={onToggleMute}
              className="pixel-btn flex items-center justify-center gap-1.5 bg-[#121c36] py-1.5 font-pixel-ui text-[8px] text-[#99f6ff]"
            >
              <img
                src={muted ? './assets/icons/sound_off.png' : './assets/icons/sound_on.png'}
                alt=""
                className="pixelated h-3.5 w-3.5"
              />
              <span>{muted ? 'SONIDO: OFF' : 'SONIDO: ON'}</span>
            </button>
            <button
              id="hud-system-btn"
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenSystemInfo();
              }}
              className="pixel-btn bg-[#121c36] py-1.5 font-pixel-ui text-[8px] text-[#e6f7ff]"
            >
              ⚙ SISTEMA / PERFIL
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
