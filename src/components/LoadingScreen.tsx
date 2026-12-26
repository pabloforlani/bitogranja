import React, { useEffect, useState } from 'react';
import { PixelSprite } from './PixelSprite';

interface LoadingScreenProps {
  onComplete: () => void;
}

const TERMINAL_STEPS = [
  { threshold: 0, text: 'Inicializando kernel 16-bit...' },
  { threshold: 22, text: 'Conectando nodos...' },
  { threshold: 48, text: 'Sincronizando cadena Bitocoin...' },
  { threshold: 72, text: 'Calibrando sensores térmicos...' },
  { threshold: 92, text: '¡Nodos listos! Iniciando Bitogranja...' },
];

const PRELOAD_ASSETS = [
  './assets/ui/logo_bitogranja.png',
  './assets/map/iso_world_overview.png',
  './assets/map/iso_suburbio.png',
  './assets/map/iso_valle_frio.png',
  './assets/map/iso_parque_industrial.png',
  './assets/map/iso_distrito_central.png',
  './assets/map/bldg_sede_inicial.png',
  './assets/map/bldg_casa.png',
  './assets/map/bldg_deposito.png',
  './assets/map/bldg_casa_alpina.png',
  './assets/map/bldg_deposito_frio.png',
  './assets/map/bldg_local_industrial.png',
  './assets/map/bldg_nave_industrial.png',
  './assets/map/bldg_local_central.png',
  './assets/map/bldg_torre_central.png',
  './assets/backgrounds/bg_tier1_gamer.png',
  './assets/backgrounds/bg_tier2_garage.png',
  './assets/backgrounds/bg_tier3_warehouse.png',
  './assets/backgrounds/bg_tier4_datacenter.png',
  './assets/skins/skin_investor_citadel.png',
  './assets/skins/skin_cyber_tokyo.png',
  './assets/skins/skin_matrix_code.png',
  './assets/skins/skin_moon_base.png',
  './assets/skins/skin_retro_arcade.png',
  './assets/skins/skin_dragon_dojo.png',
  './assets/skins/skin_emerald_craft.png',
  './assets/cosmetics/cosmetic_plant.png',
  './assets/cosmetics/cosmetic_fountain.png',
  './assets/cosmetics/cosmetic_terminal.png',
  './assets/cosmetics/cosmetic_billiards.png',
  './assets/cosmetics/cosmetic_console.png',
  './assets/cosmetics/cosmetic_circuit_board.png',
  './assets/cosmetics/cosmetic_arcade.png',
  './assets/sprites/rig_pc_gamer.png',
  './assets/sprites/rig_gpu_starter.png',
  './assets/sprites/rig_gpu_pro.png',
  './assets/sprites/rig_asic_rack.png',
  './assets/sprites/rig_asic_cluster.png',
  './assets/sprites/rig_quantum_cryo.png',
  './assets/sprites/smoke_overheat.png',
  './assets/sprites/coin_spin.png',
  './assets/icons/bitocoin.png',
  './assets/icons/usd.png',
  './assets/icons/power_bill.png',
  './assets/icons/market_chart.png',
  './assets/icons/map_pin.png',
  './assets/icons/shop_bag.png',
  './assets/icons/gamepad.png',
  './assets/icons/inventory_box.png',
  './assets/icons/investor_trophy.png',
  './assets/icons/hash.png',
  './assets/icons/fan_cooling.png',
  './assets/icons/staking_lock.png',
];

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ onComplete }) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // Preload PNG assets quietly in parallel
    PRELOAD_ASSETS.forEach((src) => {
      const img = new Image();
      img.src = src;
    });

    const startTime = performance.now();
    const totalDurationMs = 2400;

    const timer = window.setInterval(() => {
      const elapsed = performance.now() - startTime;
      const pct = Math.min(100, Math.floor((elapsed / totalDurationMs) * 100));
      setProgress(pct);

      if (pct >= 100) {
        window.clearInterval(timer);
        window.setTimeout(() => {
          onComplete();
        }, 280);
      }
    }, 50);

    return () => window.clearInterval(timer);
  }, [onComplete]);

  const currentMessage =
    [...TERMINAL_STEPS].reverse().find((s) => progress >= s.threshold)?.text ??
    'Conectando nodos...';

  const filledBlocks = Math.round((progress / 100) * 16);

  return (
    <div
      id="loading-screen"
      className="relative flex h-full w-full flex-col items-center justify-center bg-black px-6 text-center"
    >
      <div className="crt-scanlines absolute inset-0 opacity-60" />

      <div className="relative z-10 flex w-full max-w-xs flex-col items-center">
        {/* Spinning Bitocoin Pixel Sprite */}
        <div className="mb-8 flex flex-col items-center">
          <div className="mb-3 rounded-full bg-[#f5aa14]/10 p-5 ring-2 ring-[#f5aa14]/30">
            <PixelSprite
              src="./assets/sprites/coin_spin.png"
              frameWidth={32}
              frameHeight={32}
              frames={8}
              fps={10}
              scale={3}
              alt="Moneda Bitocoin girando"
            />
          </div>
          <span className="font-pixel-title text-[10px] tracking-[0.22em] text-[#f5aa14]">
            BITOCOIN NET v1.6
          </span>
        </div>

        {/* Retro Terminal Window */}
        <div className="w-full border-2 border-[#24f58c]/70 bg-[#04090b] p-4 shadow-[0_0_24px_rgba(36,245,140,0.18)]">
          <div className="mb-2 flex items-center justify-between border-b border-[#24f58c]/30 pb-1.5 text-[11px] text-[#24f58c]/80">
            <span className="font-pixel-term text-base leading-none">&gt;_ TERMINAL RETRO</span>
            <span className="font-pixel-title text-[10px] text-[#24f58c]">{progress}%</span>
          </div>

          {/* Segmented Terminal Progress Bar */}
          <div
            className="mb-3 grid grid-cols-16 gap-1 border border-[#24f58c]/50 bg-black p-1.5"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            {Array.from({ length: 16 }).map((_, idx) => {
              const active = idx < filledBlocks;
              return (
                <div
                  key={idx}
                  className={`h-4 transition-colors duration-75 ${
                    active
                      ? idx >= 12
                        ? 'bg-[#12d6f5] shadow-[0_0_6px_#12d6f5]'
                        : 'bg-[#24f58c] shadow-[0_0_6px_#24f58c]'
                      : 'bg-[#0b1f17]'
                  }`}
                />
              );
            })}
          </div>

          <p className="font-pixel-term min-h-[24px] text-left text-xl leading-tight text-[#24f58c]">
            <span className="mr-1.5 text-[#12d6f5]">$</span>
            {currentMessage}
            <span className="ml-1 inline-block h-4 w-2 animate-pulse bg-[#24f58c] align-middle" />
          </p>
        </div>

        <p className="mt-5 font-pixel-ui text-[10px] tracking-wider text-[#5f75a6]">
          SISTEMA DE MINADO 16-BIT · LOCAL + CLOUD READY
        </p>
      </div>
    </div>
  );
};
