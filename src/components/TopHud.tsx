import React from 'react';
import { REGIME_PROFILES } from '../engine/marketEngine';
import type { GameMetrics, GameState } from '../models/game';
import { formatBto, formatHashrate, formatUsd } from '../utils/format';

interface TopHudProps {
  state: GameState;
  metrics: GameMetrics;
  muted: boolean;
  readyStakesCount: number;
  onToggleMute: () => void;
  onOpenStaking: () => void;
  onOpenLeaderboard: () => void;
  onOpenSystemInfo: () => void;
  onOpenMarketTab: () => void;
}

export const TopHud: React.FC<TopHudProps> = ({
  state,
  metrics,
  muted,
  readyStakesCount,
  onToggleMute,
  onOpenStaking,
  onOpenLeaderboard,
  onOpenSystemInfo,
  onOpenMarketTab,
}) => {
  const activeStakesCount = state.activeStakes.length;
  const regimeProfile = REGIME_PROFILES[state.market.regime];
  const priceDelta = state.market.priceUsd - state.market.previousPriceUsd;
  const isUp = priceDelta >= 0;

  return (
    <header className="pixel-panel relative z-30 flex flex-col gap-1.5 px-3 py-2">
      {/* Row 1: Dual Balances (BTO + USD) & Quick Actions */}
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-2.5 min-w-0">
          {/* BTO Balance */}
          <div className="flex items-center gap-1.5 min-w-0">
            <img
              src="./assets/icons/bitocoin.png"
              alt="Bitocoin"
              className="pixelated h-7 w-7 shrink-0"
            />
            <div className="min-w-0 leading-tight">
              <div className="flex items-baseline gap-1">
                <span
                  id="hud-bto-balance"
                  className="font-pixel-title text-[10px] text-[#ffe45e] truncate"
                >
                  {formatBto(state.bitocoins, 1)}
                </span>
                <span className="font-pixel-ui text-[8px] text-[#f5aa14]">BTO</span>
              </div>
              <div className="font-pixel-ui text-[8px] text-[#12d6f5]">
                {state.isPowerCut ? 'APAGADO' : `+${formatBto(metrics.bitocoinsPerSec, 2)}/s`}
              </div>
            </div>
          </div>

          {/* USD Balance */}
          <div className="flex items-center gap-1.5 min-w-0 border-l border-[#243052] pl-2">
            <img
              src="./assets/icons/usd.png"
              alt="Dólares USD"
              className="pixelated h-6 w-6 shrink-0"
            />
            <div className="min-w-0 leading-tight">
              <div
                id="hud-usd-balance"
                className="font-pixel-title text-[10px] text-[#24f58c] truncate"
              >
                {formatUsd(state.usd, 2)}
              </div>
              <div className="flex items-center gap-1 font-pixel-ui text-[8px] text-[#99f6ff]">
                <img src="./assets/icons/shop_gem.png" alt="" className="pixelated h-2.5 w-2.5" />
                <span>{state.neonGems}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons: Leaderboard, Staking, Audio Mute, Profile */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            id="open-leaderboard-btn"
            type="button"
            onClick={onOpenLeaderboard}
            className="pixel-btn flex items-center gap-1 bg-[#292010] px-1.5 py-1.5 text-[8px] text-[#ffe45e] hover:bg-[#3d2f16]"
            title="Tabla de Líderes"
          >
            <img src="./assets/cosmetics/cosmetic_trophy.png" alt="" className="pixelated h-3.5 w-3.5" />
            <span className="font-pixel-ui">TOP</span>
          </button>

          <button
            id="open-staking-btn"
            type="button"
            onClick={onOpenStaking}
            className="pixel-btn relative flex items-center bg-[#1b2747] p-1.5 hover:bg-[#25355e]"
            title="Staking de Bitocoins"
          >
            <img src="./assets/icons/staking_lock.png" alt="" className="pixelated h-3.5 w-3.5" />
            {readyStakesCount > 0 ? (
              <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center bg-[#24f58c] px-1 font-pixel-title text-[8px] text-[#060812]">
                {readyStakesCount}
              </span>
            ) : activeStakesCount > 0 ? (
              <span className="ml-1 font-pixel-ui text-[8px] text-[#12d6f5]">
                {activeStakesCount}
              </span>
            ) : null}
          </button>

          <button
            id="hud-mute-btn"
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
            className="pixel-btn bg-[#161d36] p-1.5 hover:bg-[#243052]"
          >
            <img
              src={muted ? './assets/icons/sound_off.png' : './assets/icons/sound_on.png'}
              alt=""
              className="pixelated h-3.5 w-3.5"
            />
          </button>

          <button
            id="hud-system-btn"
            type="button"
            onClick={onOpenSystemInfo}
            aria-label="Perfil y estadísticas"
            className="pixel-btn bg-[#161d36] px-1.5 py-1.5 font-pixel-ui text-[8px] text-[#99f6ff] hover:bg-[#243052]"
          >
            NV.{state.level}
          </button>
        </div>
      </div>

      {/* Row 2: Live BTO/USD Market Ticker + Hashrate + XP Bar */}
      <div className="flex items-center gap-2">
        <button
          id="hud-market-ticker"
          type="button"
          onClick={onOpenMarketTab}
          title="Abrir Mercado BTO/USD"
          className="flex items-center gap-1 border border-[#243052] bg-[#080c1a] px-2 py-0.5 shrink-0 cursor-pointer hover:border-[#12d6f5]"
        >
          <span className="font-pixel-ui text-[9px] text-[#ffe45e]">
            BTO {formatUsd(state.market.priceUsd, 2)}
          </span>
          <span
            className="font-pixel-ui text-[8px]"
            style={{ color: isUp ? '#24f58c' : '#ff3355' }}
          >
            {isUp ? '▲' : '▼'}
          </span>
          <span
            className="px-1 font-pixel-ui text-[8px]"
            style={{
              backgroundColor: regimeProfile.bgColor,
              color: regimeProfile.color,
            }}
          >
            {regimeProfile.shortLabel}
          </span>
        </button>

        <div className="flex flex-1 flex-col gap-0.5 min-w-0">
          <div className="flex items-center justify-between text-[8px] text-[#8da3cc]">
            <span className="truncate">{formatHashrate(metrics.effectiveHashrateMhs)}</span>
            <span>{Math.floor(metrics.levelProgress * 100)}% XP</span>
          </div>
          <div className="h-2 w-full border border-[#243052] bg-[#060812] p-[1px]">
            <div
              className="h-full bg-[#12d6f5] transition-all duration-200"
              style={{ width: `${Math.max(4, Math.round(metrics.levelProgress * 100))}%` }}
            />
          </div>
        </div>
      </div>
    </header>
  );
};
