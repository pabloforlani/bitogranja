import React from 'react';
import { PixelSprite } from './PixelSprite';

interface TitleScreenProps {
  muted: boolean;
  onToggleMute: () => void;
  onStart: () => void;
  hasExistingSave: boolean;
  savedLevel: number;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  muted,
  onToggleMute,
  onStart,
  hasExistingSave,
  savedLevel,
}) => {
  return (
    <div
      id="title-screen"
      className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#070812]"
    >
      {/* Full-bleed 16-bit Pixel Background */}
      <img
        src="./assets/backgrounds/bg_tier3_warehouse.png"
        alt="Fondo granja de minado retro"
        className="pixelated absolute inset-0 h-full w-full object-cover brightness-[0.68]"
      />

      {/* Atmospheric Dark Gradient Vignette for readability */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#060812]/80 via-[#060812]/25 to-[#060812]/95" />
      <div className="crt-scanlines absolute inset-0 opacity-45" />

      {/* Top Controls Bar */}
      <header className="relative z-20 flex items-center justify-between px-4 pt-4">
        <div className="pixel-panel-dark flex items-center gap-2 px-2.5 py-1">
          <span className="inline-block h-2 w-2 animate-pulse bg-[#24f58c]" />
          <span className="font-pixel-ui text-[10px] text-[#99f6ff]">16-BIT SIM</span>
        </div>

        <button
          id="title-mute-btn"
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
          className="pixel-btn flex items-center gap-1.5 bg-[#161d36] px-2.5 py-1.5 text-[10px] text-[#e6f7ff] hover:bg-[#243052]"
        >
          <img
            src={muted ? './assets/icons/sound_off.png' : './assets/icons/sound_on.png'}
            alt=""
            className="pixelated h-5 w-5"
          />
          <span className="font-pixel-ui">{muted ? 'MUTE' : 'AUDIO'}</span>
        </button>
      </header>

      {/* Center Hero: Pixel Logo + Animated Working Rigs Showcase */}
      <main className="relative z-20 flex flex-1 flex-col items-center justify-center px-5">
        <div className="animate-float-slow mb-3 flex flex-col items-center">
          <img
            src="./assets/ui/logo_bitogranja.png"
            alt="Bitogranja"
            className="pixelated w-full max-w-[320px] drop-shadow-[0_8px_0_rgba(6,8,18,0.95)]"
          />
          <h1 className="sr-only">Bitogranja — Simulador Retro de Granja de Minado Cripto</h1>
          <p className="mt-2 bg-[#070812]/80 px-3 py-1 font-pixel-ui text-[11px] tracking-widest text-[#99f6ff] border border-[#12d6f5]/40">
            SIMULADOR DE MINADO CRIPTO
          </p>
        </div>

        {/* Live Working Rigs Floor Preview */}
        <div className="mt-4 flex items-end justify-center gap-2 rounded border-2 border-[#2c3e6b]/80 bg-[#070a18]/75 px-4 py-3 shadow-[0_8px_24px_rgba(0,0,0,0.65)]">
          <div className="flex flex-col items-center">
            <PixelSprite
              src="./assets/sprites/rig_gpu_starter.png"
              frameWidth={64}
              frameHeight={64}
              frames={4}
              fps={6}
              scale={1.3}
              alt="Rig Dual GPU trabajando"
            />
          </div>
          <div className="flex flex-col items-center -mb-0.5">
            <PixelSprite
              src="./assets/sprites/rig_quantum_cryo.png"
              frameWidth={64}
              frameHeight={64}
              frames={4}
              fps={7}
              scale={1.5}
              alt="Núcleo Cryo-Quantum trabajando"
            />
          </div>
          <div className="flex flex-col items-center">
            <PixelSprite
              src="./assets/sprites/rig_asic_rack.png"
              frameWidth={64}
              frameHeight={64}
              frames={4}
              fps={8}
              scale={1.3}
              alt="Torre ASIC trabajando"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[10px]">
          <span className="flex items-center gap-1 bg-[#0b1024]/85 px-2 py-1 border border-[#243052] text-[#ffe45e]">
            <img src="./assets/icons/bitocoin.png" alt="" className="pixelated h-4 w-4" />
            BTO / USD
          </span>
          <span className="flex items-center gap-1 bg-[#0b1024]/85 px-2 py-1 border border-[#243052] text-[#24f58c]">
            <img src="./assets/icons/market_chart.png" alt="" className="pixelated h-4 w-4" />
            MERCADO VIVO
          </span>
          <span className="flex items-center gap-1 bg-[#0b1024]/85 px-2 py-1 border border-[#243052] text-[#12d6f5]">
            <img src="./assets/icons/power_bill.png" alt="" className="pixelated h-4 w-4" />
            LUZ &amp; RIGS
          </span>
        </div>
      </main>

      {/* Bottom CTA Area */}
      <footer className="relative z-20 px-6 pb-8 pt-2">
        {hasExistingSave && (
          <p className="mb-2 text-center font-pixel-ui text-[10px] text-[#24f58c]">
            PARTIDA DETECTADA · NIVEL {savedLevel}
          </p>
        )}

        <button
          id="start-game-btn"
          type="button"
          onClick={onStart}
          className="pixel-btn flex w-full items-center justify-center gap-3 bg-[#f5aa14] py-4 font-pixel-title text-base tracking-wider text-[#070812] hover:bg-[#ffbe3b]"
        >
          <img
            src="./assets/icons/bitocoin.png"
            alt=""
            className="pixelated h-7 w-7"
          />
          <span>Empezar</span>
        </button>

        <p className="mt-3 text-center font-pixel-ui text-[10px] text-[#8da3cc]">
          TOCÁ PARA ACTIVAR EL AUDIO CHIPTUNE Y COMENZAR A MINAR
        </p>
      </footer>
    </div>
  );
};
