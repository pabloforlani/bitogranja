import React, { useEffect, useState } from 'react';
import { REMOVE_ADS_PACKAGE } from '../data/catalog';
import { simulatedAdBus, type SimulatedAdRequest } from '../services/billingService';

interface SimulatedAdModalProps {
  adsRemoved: boolean;
  purchasingSku: string | null;
  onRemoveAds: () => void;
}

const TEST_CREATIVES = [
  {
    brand: 'BITO CLOUD NODE 16-BIT',
    headline: 'Servidores Criogénicos de Alta Velocidad',
    cta: 'ESPACIO PUBLICITARIO DE PRUEBA (320×250)',
    accent: '#12d6f5',
  },
  {
    brand: 'PIXEL ARCADE NETWORK',
    headline: 'Aventuras Retro 2.5D en tu Android',
    cta: 'VISTA PREVIA ADMOB TEST CREATIVE',
    accent: '#24f58c',
  },
  {
    brand: 'CYBER GUARD VPN',
    headline: 'Protegé tus billeteras y nodos 24/7',
    cta: 'ANUNCIO SIMULADO · MODO DESARROLLO',
    accent: '#ffe45e',
  },
];

/**
 * Global Test-Mode Simulated Ad Modal.
 * Automatically mounts whenever any code calls `services.ads.showRewardedVideo()`
 * or `services.ads.showInterstitial()`, displaying the ad slot preview, test unit ID,
 * progress bar, and a close button gated by a live countdown timer.
 */
export const SimulatedAdModal: React.FC<SimulatedAdModalProps> = ({
  adsRemoved,
  purchasingSku,
  onRemoveAds,
}) => {
  const [request, setRequest] = useState<SimulatedAdRequest | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [creativeIdx, setCreativeIdx] = useState<number>(0);

  useEffect(() => {
    return simulatedAdBus.subscribe((nextReq) => {
      setRequest(nextReq);
      if (nextReq) {
        setSecondsLeft(nextReq.durationSec);
        setCreativeIdx((prev) => (prev + 1) % TEST_CREATIVES.length);
        nextReq.onTick?.(nextReq.durationSec);
      }
    });
  }, []);

  useEffect(() => {
    if (!request) return;
    if (secondsLeft <= 0) {
      request.onTick?.(0);
      return;
    }

    const timer = window.setTimeout(() => {
      const next = Math.max(0, secondsLeft - 1);
      setSecondsLeft(next);
      request.onTick?.(next);
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [request, secondsLeft]);

  if (!request) return null;

  const isRewarded = request.format === 'rewarded';
  const canCloseWithReward = secondsLeft <= 0;
  const elapsedPct = Math.min(
    100,
    Math.round(((request.durationSec - secondsLeft) / Math.max(1, request.durationSec)) * 100)
  );
  const creative = TEST_CREATIVES[creativeIdx];
  const isBuyingRemoveAds = purchasingSku === REMOVE_ADS_PACKAGE.sku;

  return (
    <div
      id="simulated-ad-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Vista previa de anuncio simulado"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/92 p-3 backdrop-blur-sm"
    >
      <div className="pixel-panel flex w-full max-w-[390px] flex-col overflow-hidden border-[#ffe45e]">
        {/* Top Bar: Test Mode Badge + Countdown Close Button */}
        <div className="flex items-center justify-between gap-2 border-b-2 border-[#2c3e6b] bg-[#141c36] px-3 py-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="shrink-0 border border-[#ffe45e] bg-[#2b1e06] px-1.5 py-0.5 font-pixel-title text-[7px] text-[#ffe45e]">
              TEST AD · {isRewarded ? 'REWARDED' : 'INTERSTITIAL'}
            </span>
          </div>

          <button
            id="simulated-ad-close-btn"
            type="button"
            disabled={!canCloseWithReward}
            onClick={() => request.finish(true)}
            className={`pixel-btn shrink-0 px-2.5 py-1 font-pixel-title text-[7.5px] ${
              canCloseWithReward
                ? 'bg-[#24f58c] text-[#060812]'
                : 'bg-[#243052] text-[#9cb0d4]'
            }`}
          >
            {canCloseWithReward
              ? isRewarded
                ? '✓ COBRAR Y CERRAR'
                : '✕ CERRAR'
              : `CERRAR EN ${secondsLeft}s`}
          </button>
        </div>

        {/* Simulated Ad Slot Preview Body */}
        <div className="p-3.5 space-y-3">
          <div className="flex items-center justify-between font-pixel-ui text-[7.5px] text-[#8da3cc]">
            <span className="truncate">{request.placementLabel}</span>
            <span className="shrink-0 text-[#99f6ff]">{elapsedPct}%</span>
          </div>

          {/* 16:9 Ad Space Preview Frame */}
          <div
            className="relative flex aspect-video w-full flex-col items-center justify-center overflow-hidden border-2 bg-[#060916] p-4 text-center"
            style={{ borderColor: creative.accent }}
          >
            <div
              className="pointer-events-none absolute inset-0 opacity-15"
              style={{
                backgroundImage:
                  'linear-gradient(to right, #12d6f5 1px, transparent 1px), linear-gradient(to bottom, #12d6f5 1px, transparent 1px)',
                backgroundSize: '20px 20px',
              }}
            />
            <span className="relative border border-white/25 bg-black/70 px-2 py-0.5 font-pixel-title text-[6.5px] text-[#ffe45e]">
              ESPACIO ADMOB · MODO PRUEBA
            </span>
            <img
              src={isRewarded ? './assets/icons/fan_cooling.png' : './assets/icons/usd.png'}
              alt=""
              className={`pixelated relative my-2.5 h-12 w-12 ${
                isRewarded ? 'animate-spin' : 'animate-float-slow'
              }`}
              style={isRewarded ? { animationDuration: '2.4s' } : undefined}
            />
            <div
              className="relative font-pixel-title text-[9.5px]"
              style={{ color: creative.accent }}
            >
              {creative.brand}
            </div>
            <p className="relative mt-1 font-pixel-ui text-[8.5px] text-[#e6f7ff]">
              {creative.headline}
            </p>
            <div className="relative mt-2 border border-[#243359] bg-[#0a1024]/90 px-2 py-0.5 font-pixel-ui text-[7px] text-[#8da3cc]">
              {creative.cta}
            </div>
          </div>

          {/* Live Timer Progress Bar */}
          <div className="space-y-1">
            <div className="h-2.5 w-full border border-[#2c3e6b] bg-[#04060f] p-[1px]">
              <div
                className="h-full transition-all duration-500"
                style={{
                  width: `${Math.max(4, elapsedPct)}%`,
                  backgroundColor: canCloseWithReward ? '#24f58c' : '#ffe45e',
                }}
              />
            </div>
            <div className="flex items-center justify-between font-pixel-ui text-[7px] text-[#7a92bd]">
              <span>Unit ID: {request.adUnitId}</span>
              <span>
                {canCloseWithReward ? 'Temporizador completado' : `Restan ${secondsLeft}s`}
              </span>
            </div>
          </div>

          {/* Reward info or Optional Remove Forced Ads CTA */}
          {isRewarded && request.rewardLabel && (
            <div className="border border-[#24f58c]/50 bg-[#082418] px-2.5 py-2 font-pixel-ui text-[8.5px] text-[#a8ffd4]">
              <strong>Recompensa al completar:</strong> {request.rewardLabel}
            </div>
          )}

          {/* Action Footer */}
          <div className="flex flex-col gap-1.5">
            {canCloseWithReward ? (
              <button
                id="simulated-ad-confirm-btn"
                type="button"
                onClick={() => request.finish(true)}
                className="pixel-btn w-full bg-[#24f58c] py-2 font-pixel-title text-[8.5px] text-[#060812]"
              >
                {isRewarded ? '✓ RECLAMAR RECOMPENSA Y VOLVER' : '✓ CONTINUAR AL JUEGO'}
              </button>
            ) : (
              isRewarded && (
                <button
                  id="simulated-ad-skip-btn"
                  type="button"
                  onClick={() => request.finish(false)}
                  className="pixel-btn w-full bg-[#2c1522] py-1.5 font-pixel-ui text-[8px] text-[#ff99aa]"
                >
                  Saltar anuncio ahora (sin recompensa)
                </button>
              )
            )}

            {!isRewarded && !adsRemoved && (
              <button
                id="simulated-ad-remove-ads-btn"
                type="button"
                disabled={purchasingSku !== null}
                onClick={() => {
                  request.finish(true);
                  onRemoveAds();
                }}
                className="pixel-btn w-full bg-[#f5aa14] py-2 font-pixel-title text-[8px] text-[#060812]"
              >
                {isBuyingRemoveAds
                  ? 'PROCESANDO...'
                  : 'QUITAR PUBLICIDAD FORZADA · $0.50 USD'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
