import React, { useEffect, useState } from 'react';
import { REMOVE_ADS_PACKAGE } from '../data/catalog';

const SIMULATED_AD_SLIDES = [
  {
    tag: 'ANUNCIO',
    title: 'CRYPTO VPN 16-BIT · Protegé tus nodos',
    subtitle: 'Anuncio simulado AdMob · Tocá para quitar anuncios',
  },
  {
    tag: 'ANUNCIO',
    title: 'PIXEL ARCADE CLUB · Nuevos juegos retro',
    subtitle: 'Sin anuncios para siempre por solo $0.50 USD',
  },
  {
    tag: 'ANUNCIO',
    title: 'TURBO CLOUD HOST · Servidores 99.9% uptime',
    subtitle: 'Publicidad integrada · Removela por $0.50 USD',
  },
];

interface AdBannerBarProps {
  adsRemoved: boolean;
  purchasingSku: string | null;
  onRemoveAds: () => void;
}

export const AdBannerBar: React.FC<AdBannerBarProps> = ({
  adsRemoved,
  purchasingSku,
  onRemoveAds,
}) => {
  const [slideIdx, setSlideIdx] = useState(0);

  useEffect(() => {
    if (adsRemoved) return;
    const id = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % SIMULATED_AD_SLIDES.length);
    }, 12000);
    return () => window.clearInterval(id);
  }, [adsRemoved]);

  if (adsRemoved) return null;

  const slide = SIMULATED_AD_SLIDES[slideIdx];
  const isBuying = purchasingSku === REMOVE_ADS_PACKAGE.sku;

  return (
    <aside
      id="ad-banner-bar"
      aria-label="Banner publicitario"
      className="relative z-30 flex items-center justify-between gap-2 border-t-2 border-[#2c3e6b] bg-[#04060f] px-2.5 py-1.5"
    >
      <div className="flex min-w-0 items-center gap-2">
        <span className="shrink-0 border border-[#f5aa14]/70 bg-[#2b1e06] px-1 py-0.5 font-pixel-title text-[7px] text-[#ffe45e]">
          {slide.tag}
        </span>
        <div className="min-w-0 leading-tight">
          <div className="truncate font-pixel-ui text-[9px] text-[#d9e7ff]">{slide.title}</div>
          <div className="truncate font-pixel-ui text-[7px] text-[#5f75a6]">{slide.subtitle}</div>
        </div>
      </div>

      <button
        id="banner-remove-ads-btn"
        type="button"
        disabled={purchasingSku !== null}
        onClick={onRemoveAds}
        className="pixel-btn shrink-0 bg-[#f5aa14] px-2 py-1 font-pixel-title text-[7px] text-[#060812] hover:bg-[#ffbe3b]"
      >
        {isBuying ? '...' : 'SIN ADS $0.50'}
      </button>
    </aside>
  );
};

interface InterstitialAdModalProps {
  open: boolean;
  purchasingSku: string | null;
  onClose: () => void;
  onRemoveAds: () => void;
}

export const InterstitialAdModal: React.FC<InterstitialAdModalProps> = ({
  open,
  purchasingSku,
  onClose,
  onRemoveAds,
}) => {
  const [countdown, setCountdown] = useState(3);

  useEffect(() => {
    if (!open) return;
    setCountdown(3);
    const id = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [open]);

  if (!open) return null;

  const isBuying = purchasingSku === REMOVE_ADS_PACKAGE.sku;

  return (
    <div
      id="interstitial-ad-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Anuncio publicitario"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-[2px]"
    >
      <div className="pixel-panel flex w-full max-w-[360px] flex-col overflow-hidden border-[#f5aa14]">
        <div className="flex items-center justify-between border-b-2 border-[#2c3e6b] bg-[#141c36] px-3 py-2">
          <span className="border border-[#f5aa14] bg-[#2b1e06] px-1.5 py-0.5 font-pixel-title text-[8px] text-[#ffe45e]">
            PUBLICIDAD · ADMOB SIM
          </span>
          <button
            id="close-interstitial-btn"
            type="button"
            disabled={countdown > 0}
            onClick={onClose}
            className="pixel-btn bg-[#243052] px-2 py-1 font-pixel-ui text-[9px] text-[#e6f7ff]"
          >
            {countdown > 0 ? `ESPERÁ ${countdown}s` : 'CERRAR X'}
          </button>
        </div>

        <div className="flex flex-col items-center p-5 text-center">
          <img
            src="./assets/icons/usd.png"
            alt=""
            className="pixelated mb-3 h-14 w-14 animate-float-slow"
          />
          <h2 className="font-pixel-title text-xs text-[#99f6ff]">
            ¿QUITAR PUBLICIDAD FORZADA?
          </h2>
          <p className="mt-2 font-pixel-ui text-[10px] leading-relaxed text-[#8da3cc]">
            Eliminá el banner fijo y los intersticiales entre Mapa y Mercado para siempre (los
            videos opcionales con recompensa siguen disponibles) y recibí{' '}
            <strong className="text-[#24f58c]">+$250 USD virtuales</strong> de regalo.
          </p>

          <button
            id="interstitial-remove-ads-btn"
            type="button"
            disabled={purchasingSku !== null}
            onClick={onRemoveAds}
            className="pixel-btn mt-4 w-full bg-[#f5aa14] py-2.5 font-pixel-title text-[9px] text-[#060812] hover:bg-[#ffbe3b]"
          >
            {isBuying ? 'PROCESANDO...' : 'QUITAR ADS FORZADOS · $0.50 USD'}
          </button>
        </div>
      </div>
    </div>
  );
};
