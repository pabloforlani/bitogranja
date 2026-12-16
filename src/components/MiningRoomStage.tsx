import React, { useState } from 'react';
import {
  COSMETICS_CATALOG,
  HARDWARE_CATALOG,
  OVERHEAT_THRESHOLD_C,
  ROOM_SKINS_CATALOG,
} from '../data/catalog';
import type { GameMetrics, GameState } from '../models/game';
import { formatBto, formatHashrate, formatUsd } from '../utils/format';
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
  onTapRoom: () => { cooledC: number; bonusBto: number; dynamoMode: boolean };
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

    const { cooledC, bonusBto, dynamoMode } = onTapRoom();
    const id = Date.now() + Math.random();

    const newPopups: FloatingFeedback[] = [];
    if (dynamoMode) {
      newPopups.push({
        id,
        x,
        y,
        label: `DÍNAMO +${formatBto(bonusBto, 2)} BTO`,
        color: '#ffe45e',
      });
    } else {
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
    }

    setPopups((prev) => [...prev.slice(-8), ...newPopups]);
    window.setTimeout(() => {
      setPopups((prev) => prev.filter((p) => p.id !== id && p.id !== id + 1));
    }, 850);
  };

  // Visible owned rigs arranged on the mining room floor
  const visibleRigs: Array<{
    key: string;
    name: string;
    spritePath: string;
    count: number;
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

  const isPowerCut = state.isPowerCut;
  const showLightSmoke = !isPowerCut && state.temperature >= 64;
  const isOverheating = !isPowerCut && state.temperature >= OVERHEAT_THRESHOLD_C;
  const spriteFps = isOverheating
    ? 4
    : Math.min(11, 6 + Math.floor(metrics.stakingHashMultiplier * 1.5));

  const activeSkin = state.equippedSkinId
    ? ROOM_SKINS_CATALOG.find((s) => s.id === state.equippedSkinId) ?? null
    : null;
  const activeBgPath = activeSkin ? activeSkin.backgroundPath : metrics.roomTier.backgroundPath;
  const activeRoomLabel = activeSkin ? activeSkin.name : metrics.roomTier.name;
  const activeAccent = activeSkin ? activeSkin.accentColor : metrics.roomTier.accentColor;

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
      className={`relative w-full flex-1 min-h-[180px] cursor-pointer overflow-hidden border-y-2 border-[#2c3e6b] bg-[#070812] select-none ${
        isOverheating ? 'animate-overheat' : ''
      }`}
    >
      {/* Evolutionary Background OR Equipped Themed Skin */}
      <img
        src={activeBgPath}
        alt={activeRoomLabel}
        className={`pixelated pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-all duration-500 ${
          isPowerCut ? 'brightness-[0.28] saturate-50' : ''
        }`}
      />

      {/* Vignette + CRT scanlines */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#060812]/55 via-transparent to-[#060812]/72" />
      <div className="crt-scanlines absolute inset-0 opacity-30" />

      {/* Cooling flash */}
      {coolingFlash && (
        <div className="pointer-events-none absolute inset-0 bg-[#12d6f5]/15 transition-opacity" />
      )}

      {/* Room Evolution / Active Skin Badge (Top-Left) */}
      <div className="pointer-events-none absolute left-2.5 top-2 z-20 flex items-center gap-1.5 border border-[#2c3e6b] bg-[#070a18]/85 px-2 py-1">
        <span
          className="h-2 w-2 shrink-0"
          style={{ backgroundColor: isPowerCut ? '#ff3355' : activeAccent }}
        />
        <span className="font-pixel-ui text-[9px] text-[#e6f7ff]">
          {activeRoomLabel}
        </span>
      </div>

      {/* Live Profit Margin Pill (Top-Right) */}
      <div className="pointer-events-none absolute right-2.5 top-2 z-20 flex items-center gap-1.5 border border-[#2c3e6b] bg-[#070a18]/85 px-2 py-1">
        <img src="./assets/icons/hash.png" alt="" className="pixelated h-3.5 w-3.5" />
        <span className="font-pixel-ui text-[9px] text-[#12d6f5]">
          {formatHashrate(metrics.effectiveHashrateMhs)}
        </span>
        {!isPowerCut && (
          <span
            className={`px-1 font-pixel-ui text-[8px] ${
              metrics.netProfitUsdPerSec >= 0
                ? 'bg-[#24f58c]/20 text-[#24f58c]'
                : 'bg-[#ff3355]/25 text-[#ff99aa]'
            }`}
            title="Rentabilidad estimada en USD/min descontando luz"
          >
            {metrics.netProfitUsdPerSec >= 0 ? '+' : ''}
            {formatUsd(metrics.netProfitUsdPerSec * 60, 1)}/m
          </span>
        )}
      </div>

      {/* Power Cut Alert Banner */}
      {isPowerCut && (
        <div className="pointer-events-none absolute left-1/2 top-11 z-30 w-[92%] max-w-[360px] -translate-x-1/2 border-2 border-[#f5aa14] bg-[#261105]/95 px-3 py-2 text-center shadow-[0_0_20px_rgba(245,170,20,0.55)]">
          <div className="font-pixel-title text-[9px] text-[#ffe45e]">
            ⚡ CORTE DE SUMINISTRO ELÉCTRICO ⚡
          </div>
          <div className="mt-1 font-pixel-ui text-[9px] text-[#ff99aa]">
            VENDÉ BTO EN MERCADO Y PAGÁ LA LUZ EN USD PARA RECONECTAR
          </div>
        </div>
      )}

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
            className={`pixelated pointer-events-none absolute z-10 h-11 w-11 drop-shadow-[0_3px_0_rgba(6,8,18,0.85)] ${
              isPowerCut ? 'brightness-50' : ''
            } ${posClass}`}
          />
        );
      })}

      {/* Animated Working Mining Rigs Grid */}
      <div className="pointer-events-none absolute inset-x-3 bottom-7 z-20 flex flex-wrap items-end justify-center gap-2">
        {visibleRigs.map((rig) => (
          <div
            key={rig.key}
            className={`relative flex flex-col items-center ${isOverheating ? 'animate-rig-shake' : ''}`}
          >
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
                  scale={1.3}
                />
              </div>
            )}

            <div className={isPowerCut ? 'brightness-[0.45] grayscale-[0.4]' : ''}>
              <PixelSprite
                src={rig.spritePath}
                frameWidth={64}
                frameHeight={64}
                frames={4}
                fps={spriteFps}
                paused={isPowerCut}
                scale={visibleRigs.length >= 4 ? 1.0 : 1.15}
                alt={rig.name}
              />
            </div>

            <span className="-mt-1 border border-[#2c3e6b] bg-[#070a18]/90 px-1.5 py-0.5 font-pixel-ui text-[8px] leading-none text-[#99f6ff]">
              x{rig.count}
            </span>
          </div>
        ))}
      </div>

      {/* Bottom Interactive Hint */}
      <div className="pointer-events-none absolute bottom-1.5 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap bg-[#060812]/80 px-2.5 py-0.5 font-pixel-ui text-[8px] text-[#8da3cc]">
        {isPowerCut
          ? 'TOCÁ PARA USAR DÍNAMO DE EMERGENCIA (+BTO)'
          : state.temperature > 42
            ? 'TOCÁ LA SALA PARA ENFRIAR LOS RIGS'
            : 'TOCÁ LA SALA PARA CHISPA MANUAL DE HASH'}
      </div>

      {/* Floating Tap Feedback */}
      {popups.map((p) => (
        <span
          key={p.id}
          className="animate-float-up pointer-events-none absolute z-40 font-pixel-title text-[9px] drop-shadow-[0_2px_0_#060812]"
          style={{ left: `${p.x}px`, top: `${p.y}px`, color: p.color }}
        >
          {p.label}
        </span>
      ))}
    </div>
  );
};
