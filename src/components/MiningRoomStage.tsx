import React, { useState } from 'react';
import {
  ASIC_RENTAL_CATALOG,
  COSMETICS_CATALOG,
  HARDWARE_CATALOG,
  OVERHEAT_THRESHOLD_C,
} from '../data/catalog';
import type { GameMetrics, GameState } from '../models/game';
import { formatBto, formatHashrate } from '../utils/format';
import { PixelSprite } from './PixelSprite';

interface FloatingFeedback {
  id: number;
  x: number;
  y: number;
  label: string;
  color: string;
}

interface MiningRoomStageProps {
  state: GameState;
  metrics: GameMetrics;
  onTapRoom: () => { cooledC: number; bonusBto: number };
}

const COSMETIC_SLOT_STYLES: Record<string, string> = {
  wall_left: 'top-8 left-4',
  wall_right: 'top-8 right-4',
  shelf_left: 'top-24 left-3',
  shelf_right: 'top-24 right-3',
  floor_left: 'bottom-3 left-2',
  floor_right: 'bottom-3 right-2',
};

export const MiningRoomStage: React.FC<MiningRoomStageProps> = ({
  state,
  metrics,
  onTapRoom,
}) => {
  const [popups, setPopups] = useState<FloatingFeedback[]>([]);
  const [coolingFlash, setCoolingFlash] = useState(false);

  const handleStageTap = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.min(rect.width - 36, Math.max(36, e.clientX - rect.left));
    const y = Math.min(rect.height - 24, Math.max(24, e.clientY - rect.top));

    const { cooledC, bonusBto } = onTapRoom();
    const id = Date.now() + Math.random();

    const newPopups: FloatingFeedback[] = [];
    if (cooledC > 0.3) {
      newPopups.push({
        id,
        x,
        y: y - 10,
        label: `-${cooledC.toFixed(1)}°C`,
        color: '#99f6ff',
      });
      setCoolingFlash(true);
      window.setTimeout(() => setCoolingFlash(false), 160);
    }
    if (bonusBto > 0) {
      newPopups.push({
        id: id + 1,
        x: x + (cooledC > 0.3 ? 18 : 0),
        y: y + 8,
        label: `+${formatBto(bonusBto, 2)} BTO`,
        color: '#ffe45e',
      });
    }

    setPopups((prev) => [...prev.slice(-8), ...newPopups]);
    window.setTimeout(() => {
      setPopups((prev) => prev.filter((p) => p.id !== id && p.id !== id + 1));
    }, 850);
  };

  // Build visible rig slots (up to 6 representative rigs on floor + active rented ASICs)
  const visibleRigs: Array<{
    key: string;
    name: string;
    spritePath: string;
    count: number;
    isRental?: boolean;
  }> = [];

  for (const hw of HARDWARE_CATALOG) {
    const qty = state.ownedHardware[hw.id] ?? 0;
    if (qty > 0) {
      visibleRigs.push({
        key: hw.id,
        name: hw.name,
        spritePath: hw.spritePath,
        count: qty,
      });
    }
  }

  const nowMs = Date.now();
  const activeRentals = state.activeRentals.filter((r) => r.expiresAt > nowMs);
  if (activeRentals.length > 0) {
    const firstDef = ASIC_RENTAL_CATALOG.find((d) => d.id === activeRentals[0].defId);
    if (firstDef) {
      visibleRigs.push({
        key: 'active_rental_pod',
        name: 'ASIC 24h',
        spritePath: firstDef.spritePath,
        count: activeRentals.length,
        isRental: true,
      });
    }
  }

  const showLightSmoke = state.temperature >= 64;
  const isOverheating = state.temperature >= OVERHEAT_THRESHOLD_C;
  const spriteFps = isOverheating ? 4 : Math.min(11, 6 + Math.floor(metrics.stakingHashMultiplier * 1.5));

  return (
    <div
      id="mining-room-stage"
      onClick={handleStageTap}
      role="button"
      tabIndex={0}
      aria-label="Sala de minado interactiva: tocá para enfriar rigs y generar hashes manuales"
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onTapRoom();
        }
      }}
      className={`relative w-full flex-1 min-h-[215px] cursor-pointer overflow-hidden border-y-2 border-[#2c3e6b] bg-[#070812] select-none ${
        isOverheating ? 'animate-overheat' : ''
      }`}
    >
      {/* Evolutionary Background */}
      <img
        src={metrics.roomTier.backgroundPath}
        alt={metrics.roomTier.name}
        className="pixelated pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-500"
      />

      {/* Subtle top/bottom vignette for clear sprite readability */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#060812]/55 via-transparent to-[#060812]/70" />
      <div className="crt-scanlines absolute inset-0 opacity-30" />

      {/* Cooling frost flash when tapping */}
      {coolingFlash && (
        <div className="pointer-events-none absolute inset-0 bg-[#12d6f5]/15 transition-opacity" />
      )}

      {/* Room Evolution Badge (Top-Left) */}
      <div className="pointer-events-none absolute left-2.5 top-2 z-20 flex items-center gap-1.5 border border-[#2c3e6b] bg-[#070a18]/85 px-2 py-1">
        <span
          className="h-2 w-2 shrink-0"
          style={{ backgroundColor: metrics.roomTier.accentColor }}
        />
        <span className="font-pixel-ui text-[10px] text-[#e6f7ff]">
          {metrics.roomTier.name}
        </span>
      </div>

      {/* Live Output Pill (Top-Right) */}
      <div className="pointer-events-none absolute right-2.5 top-2 z-20 flex items-center gap-1.5 border border-[#2c3e6b] bg-[#070a18]/85 px-2 py-1">
        <img src="./assets/icons/hash.png" alt="" className="pixelated h-3.5 w-3.5" />
        <span className="font-pixel-ui text-[10px] text-[#12d6f5]">
          {formatHashrate(metrics.effectiveHashrateMhs)}
        </span>
        {metrics.stakingHashMultiplier > 1 && (
          <span className="bg-[#24f58c]/20 px-1 font-pixel-ui text-[9px] text-[#24f58c]">
            x{metrics.stakingHashMultiplier.toFixed(2)}
          </span>
        )}
      </div>

      {/* Overheat Alert Banner */}
      {isOverheating && (
        <div className="pointer-events-none absolute left-1/2 top-11 z-30 w-[92%] max-w-[360px] -translate-x-1/2 animate-bounce border-2 border-[#ff3355] bg-[#360611]/95 px-2.5 py-1 text-center shadow-[0_0_16px_rgba(255,51,85,0.65)]">
          <span className="font-pixel-title text-[8px] leading-snug text-[#ff99aa]">
            ¡ALERTA TÉRMICA! -{Math.round((1 - metrics.thermalEfficiency) * 100)}% HASH · TOCÁ PARA ENFRIAR
          </span>
        </div>
      )}

      {/* Equipped Cosmetic Room Decorations */}
      {state.equippedCosmetics.map((cosmeticId) => {
        const def = COSMETICS_CATALOG.find((c) => c.id === cosmeticId);
        if (!def) return null;
        const posClass = COSMETIC_SLOT_STYLES[def.slot] ?? 'top-10 left-4';
        return (
          <img
            key={def.id}
            src={def.imagePath}
            alt={def.name}
            title={def.name}
            className={`pixelated pointer-events-none absolute z-10 h-12 w-12 drop-shadow-[0_3px_0_rgba(6,8,18,0.85)] ${posClass}`}
          />
        );
      })}

      {/* Animated Working Mining Rigs Grid */}
      <div className="pointer-events-none absolute inset-x-3 bottom-7 z-20 flex flex-wrap items-end justify-center gap-2.5">
        {visibleRigs.map((rig) => (
          <div
            key={rig.key}
            className={`relative flex flex-col items-center ${isOverheating ? 'animate-rig-shake' : ''}`}
          >
            {/* Animated Overheat Smoke & Sparks Overlay */}
            {showLightSmoke && (
              <div
                className="pointer-events-none absolute -top-8 left-1/2 z-30 -translate-x-1/2"
                style={{ opacity: isOverheating ? 0.98 : 0.45 }}
              >
                <PixelSprite
                  src="./assets/sprites/smoke_overheat.png"
                  frameWidth={48}
                  frameHeight={48}
                  frames={6}
                  fps={isOverheating ? 9 : 5}
                  scale={1.35}
                />
              </div>
            )}

            <PixelSprite
              src={rig.spritePath}
              frameWidth={64}
              frameHeight={64}
              frames={4}
              fps={spriteFps}
              scale={1.2}
              alt={rig.name}
            />

            {/* Compact Rig Quantity Tag */}
            <span
              className={`-mt-1 border px-1.5 py-0.5 font-pixel-ui text-[9px] leading-none ${
                rig.isRental
                  ? 'border-[#ff33c4] bg-[#2a0724]/95 text-[#ffabf0]'
                  : 'border-[#2c3e6b] bg-[#070a18]/90 text-[#99f6ff]'
              }`}
            >
              {rig.isRental ? `ASIC x${rig.count}` : `x${rig.count}`}
            </span>
          </div>
        ))}
      </div>

      {/* Subtle Interactive Hint at Bottom */}
      <div className="pointer-events-none absolute bottom-1.5 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap bg-[#060812]/80 px-2.5 py-0.5 font-pixel-ui text-[9px] text-[#8da3cc]">
        {state.temperature > 42
          ? 'TOCÁ LA SALA PARA ENFRIAR Y MINAR MANUALMENTE'
          : 'TOCÁ LA SALA PARA IMPULSO MANUAL DE HASH'}
      </div>

      {/* Floating Tap Feedback Numbers */}
      {popups.map((p) => (
        <span
          key={p.id}
          className="animate-float-up pointer-events-none absolute z-40 font-pixel-title text-[10px] drop-shadow-[0_2px_0_#060812]"
          style={{ left: `${p.x}px`, top: `${p.y}px`, color: p.color }}
        >
          {p.label}
        </span>
      ))}
    </div>
  );
};
