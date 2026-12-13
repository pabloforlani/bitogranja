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
          Tus rigs trabajaron mientras estuviste ausente ({formatDuration(summary.elapsedSeconds)}).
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
              <span className="text-[#e6f7ff]">{user?.displayName ?? 'Invitado'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8da3cc]">Nivel / Sala:</span>
              <span className="text-[#24f58c]">
                Nv.{state.level} ({metrics.roomTier.name})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8da3cc]">Total BTO Minados:</span>
              <span className="text-[#ffe45e]">{formatBto(state.totalBitocoinsEarned, 1)} BTO</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8da3cc]">Total USD Generados:</span>
              <span className="text-[#24f58c]">{formatUsd(state.totalUsdEarned, 2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8da3cc]">Consumo Eléctrico:</span>
              <span className="text-[#ffe45e]">{formatWatts(metrics.totalPowerWatts)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8da3cc]">Total Luz Pagada:</span>
              <span className="text-[#ff99aa]">{formatUsd(state.totalPowerPaidUsd, 2)}</span>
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
            <div className="text-[#8da3cc]">• Auth: {services.auth.providerName}</div>
            <div className="text-[#8da3cc]">• Persistencia: {services.persistence.backendName}</div>
            <div className="text-[#8da3cc]">• Compras IAP: {services.billing.providerName}</div>
            <div className="text-[#8da3cc]">• Anuncios AdMob: {services.ads.providerName}</div>
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                if (window.confirm('¿Reiniciar todo tu progreso local de Bitogranja?')) {
                  onReset();
                  onClose();
                }
              }}
              className="pixel-btn flex-1 bg-[#4d1020] py-2 font-pixel-ui text-[9px] text-[#ff99aa]"
            >
              REINICIAR PARTIDA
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
