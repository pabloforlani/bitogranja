import React, { useEffect, useState } from 'react';
import { STAKING_POOLS } from '../data/catalog';
import type { GameState } from '../models/game';
import { formatBto, formatDuration } from '../utils/format';

interface StakingModalProps {
  open: boolean;
  state: GameState;
  onClose: () => void;
  onCreateStake: (poolId: string, amountBto: number) => void;
  onClaimStake: (stakeId: string) => void;
}

export const StakingModal: React.FC<StakingModalProps> = ({
  open,
  state,
  onClose,
  onCreateStake,
  onClaimStake,
}) => {
  const [selectedPoolId, setSelectedPoolId] = useState(STAKING_POOLS[0].id);
  const [stakeFraction, setStakeFraction] = useState<number>(0.5);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!open) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [open]);

  if (!open) return null;

  const selectedPool = STAKING_POOLS.find((p) => p.id === selectedPoolId) ?? STAKING_POOLS[0];
  const computedAmount = Math.max(
    selectedPool.minAmountBto,
    Math.floor(state.bitocoins * stakeFraction)
  );
  const canStake = state.bitocoins >= selectedPool.minAmountBto && computedAmount <= state.bitocoins;
  const projectedReward = computedAmount * selectedPool.interestRate;

  return (
    <div
      id="staking-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Bóveda de Staking de Bitocoins"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-[2px]"
    >
      <div className="pixel-panel flex max-h-[88dvh] w-full max-w-[410px] flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-[#2c3e6b] bg-[#141c36] px-3 py-2.5">
          <div className="flex items-center gap-2">
            <img src="./assets/icons/staking_lock.png" alt="" className="pixelated h-6 w-6" />
            <div>
              <h2 className="font-pixel-title text-xs text-[#ffe45e]">STAKING DE BITOCOINS</h2>
              <p className="font-pixel-ui text-[9px] text-[#99f6ff]">
                Bloqueá BTO · Ganá interés + multiplicador Hash
              </p>
            </div>
          </div>
          <button
            id="close-staking-btn"
            type="button"
            onClick={onClose}
            className="pixel-btn bg-[#381426] px-2.5 py-1 font-pixel-title text-[10px] text-[#ff99aa] hover:bg-[#521d38]"
          >
            X
          </button>
        </div>

        {/* Body */}
        <div className="pixel-scroll flex-1 space-y-3 overflow-y-auto p-3">
          {/* Active Locked Pools */}
          <div>
            <h3 className="mb-1.5 font-pixel-ui text-[10px] text-[#8da3cc]">
              DEPÓSITOS ACTIVOS ({state.activeStakes.length})
            </h3>
            {state.activeStakes.length === 0 ? (
              <div className="border border-dashed border-[#2c3e6b] bg-[#080b18] p-3 text-center font-pixel-ui text-[10px] text-[#5f75a6]">
                Todavía no bloqueaste Bitocoins. Elegí un pool abajo para multiplicar tu potencia.
              </div>
            ) : (
              <div className="space-y-2">
                {state.activeStakes.map((stake) => {
                  const pool = STAKING_POOLS.find((p) => p.id === stake.poolId);
                  const remainingSec = Math.max(0, Math.ceil((stake.unlocksAt - nowMs) / 1000));
                  const isReady = remainingSec <= 0;
                  const totalSec = Math.max(1, (stake.unlocksAt - stake.startedAt) / 1000);
                  const pct = Math.min(100, Math.max(0, ((totalSec - remainingSec) / totalSec) * 100));

                  return (
                    <div
                      key={stake.id}
                      className="border-2 border-[#243359] bg-[#090e1f] p-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-pixel-ui text-[11px] text-[#e6f7ff]">
                          {pool?.name ?? 'Pool'}
                        </span>
                        <span className="bg-[#24f58c]/20 px-1.5 py-0.5 font-pixel-ui text-[9px] text-[#24f58c]">
                          x{stake.hashMultiplier.toFixed(2)} HASH
                        </span>
                      </div>

                      <div className="mt-1 flex items-center justify-between text-[10px]">
                        <span className="text-[#8da3cc]">
                          Bloqueado: <strong className="text-[#ffe45e]">{formatBto(stake.principalBto, 0)}</strong>
                        </span>
                        <span className="text-[#24f58c]">
                          Interés: +{formatBto(stake.rewardBto, 1)} BTO
                        </span>
                      </div>

                      <div className="mt-2 flex items-center gap-2">
                        <div className="h-2.5 flex-1 border border-[#243052] bg-[#050712]">
                          <div
                            className="h-full bg-[#24f58c] transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        {isReady ? (
                          <button
                            type="button"
                            onClick={() => onClaimStake(stake.id)}
                            className="pixel-btn bg-[#24f58c] px-2.5 py-1 font-pixel-title text-[9px] text-[#060812] hover:bg-[#52ffaa]"
                          >
                            COBRAR
                          </button>
                        ) : (
                          <span className="font-pixel-ui text-[10px] text-[#12d6f5]">
                            {formatDuration(remainingSec)}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Pool Selector */}
          <div>
            <h3 className="mb-1.5 font-pixel-ui text-[10px] text-[#8da3cc]">
              ELEGÍ UN POOL DE STAKING
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {STAKING_POOLS.map((pool) => {
                const selected = pool.id === selectedPool.id;
                return (
                  <button
                    key={pool.id}
                    type="button"
                    onClick={() => setSelectedPoolId(pool.id)}
                    className={`border-2 p-2 text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#ffe45e] bg-[#1a2547]'
                        : 'border-[#243052] bg-[#0a0f21] hover:border-[#3b4d78]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className="font-pixel-ui text-[10px] font-bold"
                        style={{ color: pool.badgeColor }}
                      >
                        {pool.name}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[10px] text-[#e6f7ff]">
                      <span>+{Math.round(pool.interestRate * 100)}% BTO</span>
                      <span className="text-[#24f58c]">x{pool.hashMultiplier.toFixed(2)}</span>
                    </div>
                    <div className="mt-0.5 text-[9px] text-[#8da3cc]">
                      Plazo: {formatDuration(pool.durationSec)} · Mín {pool.minAmountBto}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Lock Amount Controls */}
          <div className="border-2 border-[#2c3e6b] bg-[#0a0f21] p-3">
            <p className="text-[10px] text-[#99f6ff]">{selectedPool.description}</p>

            <div className="mt-2.5 flex items-center justify-between text-[10px]">
              <span className="text-[#8da3cc]">Saldo libre:</span>
              <span className="text-[#ffe45e]">{formatBto(state.bitocoins, 1)} BTO</span>
            </div>

            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {[0.25, 0.5, 0.75, 1].map((frac) => (
                <button
                  key={frac}
                  type="button"
                  onClick={() => setStakeFraction(frac)}
                  className={`border py-1 font-pixel-ui text-[10px] cursor-pointer ${
                    stakeFraction === frac
                      ? 'border-[#12d6f5] bg-[#12d6f5]/25 text-[#99f6ff]'
                      : 'border-[#243052] bg-[#101730] text-[#8da3cc]'
                  }`}
                >
                  {Math.round(frac * 100)}%
                </button>
              ))}
            </div>

            <div className="mt-2.5 flex items-center justify-between border-t border-[#243052] pt-2 text-[10px]">
              <div>
                <div className="text-[#8da3cc]">Bloquear:</div>
                <div className="font-pixel-title text-xs text-[#ffe45e]">
                  {formatBto(computedAmount, 0)} BTO
                </div>
              </div>
              <div className="text-right">
                <div className="text-[#8da3cc]">Retorno total:</div>
                <div className="font-pixel-title text-xs text-[#24f58c]">
                  +{formatBto(projectedReward, 1)} BTO
                </div>
              </div>
            </div>

            <button
              id="confirm-stake-btn"
              type="button"
              disabled={!canStake}
              onClick={() => onCreateStake(selectedPool.id, computedAmount)}
              className="pixel-btn mt-3 flex w-full items-center justify-center gap-2 bg-[#f5aa14] py-2.5 font-pixel-title text-[10px] text-[#060812] hover:bg-[#ffc13b]"
            >
              <img src="./assets/icons/staking_lock.png" alt="" className="pixelated h-4 w-4" />
              <span>
                {canStake
                  ? `BLOQUEAR ${formatBto(computedAmount, 0)} BTO`
                  : `NECESITÁS MÍN. ${selectedPool.minAmountBto} BTO`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
