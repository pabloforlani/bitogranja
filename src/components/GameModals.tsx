import React from 'react';
import type { AuthUser, GameMetrics, GameState, OfflineEarningsSummary } from '../models/game';
import { services } from '../services';
import { formatBto, formatDuration, formatHashrate, formatUsd, formatWatts } from '../utils/format';

interface OfflineModalProps {
  summary: OfflineEarningsSummary | null;
  onClaim: () => void;
}

export const OfflineModal: React.FC<OfflineModalProps> = ({ summary, onClaim }) => {
  if (!summary) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Resumen de minado offline"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
    >
      <div className="pixel-panel w-full max-w-[360px] p-4 text-center">
        <img
          src="./assets/icons/bitocoin.png"
          alt="Bitocoin"
          className="pixelated mx-auto mb-2 h-12 w-12"
        />
        <h2 className="font-pixel-title text-xs text-[#ffe45e]">¡MINADO OFFLINE!</h2>
        <p className="mt-1.5 font-pixel-ui text-[10px] text-[#8da3cc]">
          Tus rigs trabajaron mientras estuviste ausente ({formatDuration(summary.elapsedSeconds)} ·
          tope actual {summary.cappedHours}h).
        </p>

        <div className="my-3 border-2 border-[#243359] bg-[#080c1a] p-3 space-y-1">
          <div className="font-pixel-title text-base text-[#24f58c]">
            +{formatBto(summary.earnedBitocoins, 2)} BTO
          </div>
          <div className="font-pixel-ui text-[10px] text-[#12d6f5]">
            Cómputo: {formatHashrate(summary.hashesComputedMhs)} totales
          </div>
          <div className="font-pixel-ui text-[10px] text-[#ff99aa]">
            Luz acumulada: +{formatUsd(summary.electricityAccruedUsd, 2)} USD
          </div>
          {summary.completedStakesCount > 0 && (
            <div className="font-pixel-ui text-[10px] text-[#ffe45e]">
              ¡Tenés {summary.completedStakesCount} pool(s) de Staking listos para cobrar!
            </div>
          )}
          {summary.completedRepairsCount > 0 && (
            <div className="font-pixel-ui text-[10px] text-[#24f58c]">
              ¡{summary.completedRepairsCount} equipo(s) terminaron de repararse!
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onClaim}
          className="pixel-btn w-full bg-[#f5aa14] py-2.5 font-pixel-title text-[10px] text-[#060812]"
        >
          RECOLECTAR RECOMPENSA
        </button>
      </div>
    </div>
  );
};

interface SystemInfoModalProps {
  open: boolean;
  user: AuthUser | null;
  state: GameState;
  metrics: GameMetrics;
  onClose: () => void;
  onReset: () => void;
}

export const SystemInfoModal: React.FC<SystemInfoModalProps> = ({
  open,
  user,
  state,
  metrics,
  onClose,
  onReset,
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Perfil y arquitectura de servicios"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
    >
      <div className="pixel-panel w-full max-w-[380px] overflow-hidden">
        <div className="flex items-center justify-between border-b-2 border-[#2c3e6b] bg-[#141c36] px-3 py-2">
          <h2 className="font-pixel-title text-[10px] text-[#99f6ff]">SISTEMA Y ECONOMÍA</h2>
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn bg-[#381426] px-2 py-1 font-pixel-title text-[9px] text-[#ff99aa]"
          >
            X
          </button>
        </div>

        <div className="space-y-2.5 p-3 font-pixel-ui text-[10px]">
          <div className="border border-[#243052] bg-[#080c1a] p-2.5 space-y-1">
            <div className="flex justify-between">
              <span className="text-[#8da3cc]">Operador:</span>
              <span className="text-[#e6f7ff]">{state.playerName || user?.displayName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8da3cc]">Puntos Ranking:</span>
              <span className="text-[#ffe45e]">
                {metrics.leaderboardPoints.toLocaleString('es-AR')} PTS
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8da3cc]">Trading Score:</span>
              <span className={state.tradingScore >= 0 ? 'text-[#24f58c]' : 'text-[#ff3355]'}>
                {state.tradingScore >= 0 ? '+' : ''}
                {Math.round(state.tradingScore)} pts
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8da3cc]">Sedes / Capacidad:</span>
              <span className="text-[#99f6ff]">
                {metrics.activeSitesCount} ({metrics.totalMachinesOwned}/{metrics.maxTotalMachineSlots})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8da3cc]">Consumo Eléctrico:</span>
              <span className="text-[#ffe45e]">{formatWatts(metrics.totalPowerWatts)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8da3cc]">Débito Auto Luz:</span>
              <span className={state.autoPayPowerUnlocked && state.autoPayPowerEnabled ? 'text-[#24f58c]' : 'text-[#8da3cc]'}>
                {state.autoPayPowerUnlocked
                  ? state.autoPayPowerEnabled
                    ? 'ACTIVO (USD virtual)'
                    : 'PAUSADO'
                  : 'NO ACTIVADO'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8da3cc]">Tope Minado Offline:</span>
              <span className="text-[#12d6f5]">{metrics.offlineHoursCap} horas</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8da3cc]">Total Luz Pagada:</span>
              <span className="text-[#ff99aa]">{formatUsd(state.totalPowerPaidUsd, 2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8da3cc]">Nivel de Inversor:</span>
              <span style={{ color: metrics.investorTier.accentColor }}>
                Nv.{metrics.investorTier.level} · {metrics.investorTier.name}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8da3cc]">Aporte Total:</span>
              <span className="text-[#ffe45e]">
                {Math.round(state.totalAportes * 100).toLocaleString('es-AR')} PTS
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8da3cc]">XP Próximo Nivel:</span>
              <span className="text-[#12d6f5]">
                {Math.floor(state.xp)} / {metrics.nextLevelXp}
              </span>
            </div>
          </div>

          <div className="border border-[#243052] bg-[#080c1a] p-2.5 space-y-1 text-[9px]">
            <div className="font-bold text-[#99f6ff]">ARQUITECTURA CLOUD / ANDROID READY</div>
            <div className="text-[#8da3cc]">• UID: {state.playerId}</div>
            <div className="text-[#8da3cc]">• Auth: {services.auth.providerName}</div>
            <div className="text-[#8da3cc]">• Persistencia: {services.persistence.backendName}</div>
            <div className="text-[#8da3cc]">• Publicidad: {services.ads.providerName}</div>
            <div className="text-[#8da3cc]">• Top Inversores: {services.investorRanking.providerName}</div>
            <div className="text-[#8da3cc]">• Compras IAP: {services.billing.providerName}</div>
          </div>

          <div className="flex gap-2 pt-1">
            <button
              id="admin-reset-level1-btn"
              type="button"
              onClick={() => {
                if (
                  window.confirm(
                    '¿Reiniciar completamente tu usuario a Nivel 1 y valores por defecto (caché local + Firebase Admin si está conectado)?'
                  )
                ) {
                  onReset();
                  onClose();
                }
              }}
              className="pixel-btn flex-1 bg-[#4d1020] py-2 font-pixel-ui text-[9px] text-[#ff99aa]"
            >
              RESET NV.1 (TEST)
            </button>
            <button
              type="button"
              onClick={onClose}
              className="pixel-btn flex-1 bg-[#172b52] py-2 font-pixel-ui text-[9px] text-[#e6f7ff]"
            >
              CERRAR
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
