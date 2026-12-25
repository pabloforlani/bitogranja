import React, { useEffect, useState } from 'react';
import { INVESTOR_TIERS_CATALOG, ROOM_SKINS_CATALOG } from '../data/catalog';
import { computeInvestorTier } from '../engine/miningEngine';
import type { GameMetrics, GameState, InvestorRankingEntry } from '../models/game';
import { services } from '../services';

interface InvestorRankingModalProps {
  open: boolean;
  state: GameState;
  metrics: GameMetrics;
  onClose: () => void;
  onGoToShop?: () => void;
}

const RANK_TITLE_BADGES: Record<number, { label: string; color: string }> = {
  1: { label: '👑 FUNDADOR #1', color: '#ffe45e' },
  2: { label: '⚡ MAGNATE #2', color: '#d9e7ff' },
  3: { label: '🔥 PIONERO #3', color: '#e59a5e' },
};

/**
 * Formats the server-verified cumulative contribution into Google Play-compliant
 * "Aporte Total" points (1.00 aporte = 100 pts de apoyo al proyecto).
 */
function formatAportePoints(totalAportes: number): string {
  return `${Math.round(totalAportes * 100).toLocaleString('es-AR')} PTS`;
}

export const InvestorRankingModal: React.FC<InvestorRankingModalProps> = ({
  open,
  state,
  metrics,
  onClose,
  onGoToShop,
}) => {
  const [entries, setEntries] = useState<InvestorRankingEntry[]>([]);
  const [rank, setRank] = useState<number>(0);
  const [fromCache, setFromCache] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const loadRanking = async (forceRefresh = false) => {
    setRefreshing(true);
    try {
      const res = await services.investorRanking.getInvestorRankings(
        {
          uid: state.playerId,
          name: state.playerName,
          totalAportes: state.totalAportes,
          nivelInversor: state.nivelInversor,
        },
        forceRefresh
      );
      setEntries(res.entries);
      setRank(res.currentUserRank);
      setFromCache(res.fromCache);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    void loadRanking(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, state.playerId, state.playerName, state.totalAportes, state.nivelInversor]);

  if (!open) return null;

  const { investorTier, nextInvestorTier } = metrics;
  const vipSkin = ROOM_SKINS_CATALOG.find((s) => s.id === 'skin_investor_citadel');
  const progressToNext = nextInvestorTier
    ? Math.min(
        100,
        Math.round(
          ((state.totalAportes - investorTier.minAporteTotal) /
            Math.max(0.01, nextInvestorTier.minAporteTotal - investorTier.minAporteTotal)) *
            100
        )
      )
    : 100;

  return (
    <div
      id="investor-ranking-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Top Inversores"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="pixel-panel flex max-h-[88dvh] w-full max-w-[410px] flex-col overflow-hidden border-[#ffe45e]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-[#4d3c14] bg-[#1f1809] px-3 py-2.5">
          <div className="flex items-center gap-2">
            <img
              src="./assets/icons/investor_trophy.png"
              alt=""
              className="pixelated h-7 w-7 animate-float-slow"
            />
            <div>
              <h2 className="font-pixel-title text-xs text-[#ffe45e]">TOP INVERSORES</h2>
              <p className="font-pixel-ui text-[8px] text-[#f0dca0]">
                Tu puesto: #{rank || '-'} · Nivel de Inversor: {investorTier.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={refreshing}
              onClick={() => void loadRanking(true)}
              title="Actualizar desde servidor"
              className="pixel-btn bg-[#243359] px-2 py-1 font-pixel-ui text-[8px] text-[#99f6ff]"
            >
              {refreshing ? '...' : '↻'}
            </button>
            <button
              id="close-investor-ranking-btn"
              type="button"
              onClick={onClose}
              className="pixel-btn bg-[#381426] px-2.5 py-1 font-pixel-title text-[9px] text-[#ff99aa]"
            >
              X
            </button>
          </div>
        </div>

        {/* Current User Investor Level & Next Badge Progress */}
        <div className="border-b-2 border-[#243052] bg-[#0b1024] p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className="border px-2 py-0.5 font-pixel-title text-[7px]"
                style={{
                  borderColor: investorTier.accentColor,
                  backgroundColor: investorTier.bgColor,
                  color: investorTier.accentColor,
                }}
              >
                NV.{investorTier.level} · {investorTier.badgeCode}
              </span>
              <span className="font-pixel-ui text-[9px] text-[#e6f7ff]">{state.playerName}</span>
            </div>
            <div className="text-right">
              <div className="font-pixel-ui text-[7px] text-[#8da3cc]">APORTE TOTAL</div>
              <div className="font-pixel-title text-[9px] text-[#ffe45e]">
                {formatAportePoints(state.totalAportes)}
              </div>
            </div>
          </div>

          <div className="mt-2">
            <div className="mb-1 flex items-center justify-between font-pixel-ui text-[8px]">
              <span className="text-[#99f6ff]">{investorTier.perkLabel}</span>
              {nextInvestorTier ? (
                <span className="text-[#ffe45e]">Próx: {nextInvestorTier.name}</span>
              ) : (
                <span className="text-[#24f58c]">¡RANGO MÁXIMO!</span>
              )}
            </div>
            <div className="h-2.5 w-full border border-[#2c3e6b] bg-[#050712] p-[1px]">
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${Math.max(4, progressToNext)}%`,
                  backgroundColor: investorTier.accentColor,
                }}
              />
            </div>
          </div>

          {/* Exclusive VIP Skin Preview for Top Inversores */}
          {vipSkin && (
            <div className="mt-2.5 flex items-center gap-2 border border-[#f5aa14]/50 bg-[#1a1307] p-2">
              <img
                src={vipSkin.backgroundPath}
                alt={vipSkin.name}
                className="pixelated h-10 w-16 shrink-0 border border-[#ffe45e] object-cover"
              />
              <div className="min-w-0 flex-1">
                <div className="font-pixel-title text-[7px] text-[#ffe45e]">
                  RECOMPENSA TOP · {vipSkin.name}
                </div>
                <div className="mt-0.5 font-pixel-ui text-[8px] text-[#d9c79e]">
                  {investorTier.level >= 3
                    ? '✓ ¡Desbloqueada! Equipala desde Tienda → Skins.'
                    : 'Alcanzá Nivel de Inversor Oro (Nv.3) o Top 3 para desbloquear esta skin exclusiva.'}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Investor Tier Badges Strip */}
        <div className="flex items-center gap-1 overflow-x-auto border-b border-[#243052] bg-[#070b18] px-3 py-1.5">
          {INVESTOR_TIERS_CATALOG.slice(1).map((tier) => {
            const reached = state.nivelInversor >= tier.level;
            return (
              <span
                key={tier.level}
                className={`shrink-0 border px-1.5 py-0.5 font-pixel-title text-[6px] ${
                  reached ? 'opacity-100' : 'opacity-45'
                }`}
                style={{
                  borderColor: tier.accentColor,
                  backgroundColor: tier.bgColor,
                  color: tier.accentColor,
                }}
              >
                {reached ? '✓ ' : ''}
                {tier.badgeCode}
              </span>
            );
          })}
        </div>

        {/* Rankings List */}
        <div className="pixel-scroll flex-1 space-y-1.5 overflow-y-auto p-3">
          {entries.map((entry, idx) => {
            const pos = idx + 1;
            const tier = computeInvestorTier(entry.totalAportes);
            const podiumBadge = RANK_TITLE_BADGES[pos];

            return (
              <div
                key={entry.uid}
                className={`flex items-center justify-between gap-2 border-2 px-2.5 py-2 ${
                  entry.isCurrentUser
                    ? 'border-[#24f58c] bg-[#0b261c]'
                    : pos <= 3
                      ? 'border-[#594416] bg-[#141008]'
                      : 'border-[#202d52] bg-[#090e20]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="w-6 shrink-0 text-center font-pixel-title text-[10px]"
                    style={{
                      color:
                        pos === 1
                          ? '#ffe45e'
                          : pos === 2
                            ? '#d9e7ff'
                            : pos === 3
                              ? '#e59a5e'
                              : '#5f75a6',
                    }}
                  >
                    #{pos}
                  </span>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="truncate font-pixel-ui text-[10px] text-[#e6f7ff]">
                        {entry.name}
                      </span>
                      {entry.isCurrentUser && (
                        <span className="bg-[#24f58c] px-1 font-pixel-title text-[6px] text-[#060812]">
                          TÚ
                        </span>
                      )}
                      {podiumBadge && (
                        <span
                          className="border border-current/40 bg-black/40 px-1 py-0.5 font-pixel-title text-[6px]"
                          style={{ color: podiumBadge.color }}
                        >
                          {podiumBadge.label}
                        </span>
                      )}
                    </div>

                    <div className="mt-0.5 flex items-center gap-1.5 text-[7px]">
                      <span
                        className="px-1 py-0.5 font-pixel-title text-[6px]"
                        style={{
                          backgroundColor: tier.bgColor,
                          color: tier.accentColor,
                        }}
                      >
                        NV.{tier.level} {tier.badgeCode}
                      </span>
                      {entry.exclusiveSkinId && (
                        <span className="text-[#ffe45e]">★ Skin VIP</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <div className="font-pixel-title text-[8px] text-[#ffe45e]">
                    {formatAportePoints(entry.totalAportes)}
                  </div>
                  <div className="font-pixel-ui text-[7px] text-[#8da3cc]">APORTE TOTAL</div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer: Firestore Security Notice + CTA to Shop */}
        <div className="flex items-center justify-between gap-2 border-t-2 border-[#243052] bg-[#080c1a] px-3 py-2">
          <span className="font-pixel-ui text-[7px] text-[#7a92bd]">
            {fromCache ? '⚡ Caché local activa' : '✓ Sincronizado'} · Validado en servidor
          </span>
          {onGoToShop && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onGoToShop();
              }}
              className="pixel-btn shrink-0 bg-[#f5aa14] px-2.5 py-1 font-pixel-title text-[7px] text-[#060812]"
            >
              IR A TIENDA
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
