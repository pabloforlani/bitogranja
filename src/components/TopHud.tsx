import React from 'react';
import type { GameMetrics, GameState } from '../models/game';
import { formatBto, formatHashrate } from '../utils/format';

interface TopHudProps {
  state: GameState;
  metrics: GameMetrics;
  muted: boolean;
  readyStakesCount: number;
  onToggleMute: () => void;
  onOpenStaking: () => void;
  onOpenSystemInfo: () => void;
}

export const TopHud: React.FC<TopHudProps> = ({
  state,
  metrics,
  muted,
  readyStakesCount,
  onToggleMute,
  onOpenStaking,
  onOpenSystemInfo,
}) => {
  const activeStakesCount = state.activeStakes.length;

  return (
    <header className="pixel-panel relative z-30 flex flex-col gap-2 px-3 py-2">
      {/* Row 1: Balance, Level/XP, Quick Actions */}
      <div className="flex items-center justify-between gap-2">
        {/* Bitocoin Balance */}
        <div className="flex items-center gap-2 min-w-0">
          <img
            src="./assets/icons/bitocoin.png"
            alt="Bitocoin"
            className="pixelated h-8 w-8 shrink-0"
          />
          <div className="min-w-0">
            <div className="flex items-baseline gap-1.5">
              <span
                id="hud-bto-balance"
                className="font-pixel-title text-sm text-[#ffe45e] truncate"
              >
                {formatBto(state.bitocoins, 1)}
              </span>
              <span className="font-pixel-ui text-[10px] text-[#f5aa14]">BTO</span>
            </div>
            <div className="flex items-center gap-2 text-[10px] text-[#24f58c]">
              <span>+{formatBto(metrics.bitocoinsPerSec, 2)}/s</span>
              <span className="text-[#5f75a6]">·</span>
              <span className="flex items-center gap-0.5 text-[#99f6ff]">
                <img src="./assets/icons/shop_gem.png" alt="" className="pixelated h-3 w-3" />
                {state.neonGems}
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons: Staking, Audio Mute, Cloud/Profile */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            id="open-staking-btn"
            type="button"
            onClick={onOpenStaking}
            className="pixel-btn relative flex items-center gap-1 bg-[#1b2747] px-2 py-1.5 text-[10px] text-[#ffe45e] hover:bg-[#25355e]"
            title="Abrir Staking de Bitocoins"
          >
            <img src="./assets/icons/staking_lock.png" alt="" className="pixelated h-4 w-4" />
            <span className="font-pixel-ui">STAKING</span>
            {readyStakesCount > 0 ? (
              <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center bg-[#24f58c] px-1 font-pixel-title text-[8px] text-[#060812]">
                {readyStakesCount}
              </span>
            ) : activeStakesCount > 0 ? (
              <span className="bg-[#12d6f5]/20 px-1 font-pixel-ui text-[9px] text-[#12d6f5]">
                {activeStakesCount}
              </span>
            ) : null}
          </button>

          <button
            id="hud-mute-btn"
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Activar música y efectos' : 'Silenciar audio'}
            className="pixel-btn bg-[#161d36] p-1.5 hover:bg-[#243052]"
          >
            <img
              src={muted ? './assets/icons/sound_off.png' : './assets/icons/sound_on.png'}
              alt=""
              className="pixelated h-4 w-4"
            />
          </button>

          <button
            id="hud-system-btn"
            type="button"
            onClick={onOpenSystemInfo}
            aria-label="Estado de cuenta y guardado"
            className="pixel-btn bg-[#161d36] px-2 py-1.5 font-pixel-ui text-[10px] text-[#99f6ff] hover:bg-[#243052]"
          >
            NV.{state.level}
          </button>
        </div>
      </div>

      {/* Row 2: Hashrate Telemetry + Level Evolution XP Bar */}
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1.5 border border-[#243052] bg-[#080c1a] px-2 py-1 shrink-0">
          <img src="./assets/icons/hash.png" alt="" className="pixelated h-3.5 w-3.5" />
          <span id="hud-hashrate" className="font-pixel-ui text-[10px] text-[#12d6f5]">
            {formatHashrate(metrics.effectiveHashrateMhs)}
          </span>
        </div>

        <div className="flex flex-1 flex-col gap-0.5 min-w-0">
          <div className="flex items-center justify-between text-[9px] text-[#8da3cc]">
            <span className="truncate">NIV.{state.level} · {metrics.roomTier.name}</span>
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
