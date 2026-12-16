import React from 'react';
import {
  COSMETICS_CATALOG,
  HARDWARE_CATALOG,
  OVERHEAT_THRESHOLD_C,
  ROOM_SKINS_CATALOG,
} from '../data/catalog';
import type { GameMetrics, GameState } from '../models/game';
import { formatHashrate, formatUsd } from '../utils/format';
import { PixelSprite } from './PixelSprite';

interface MiningRoomStageProps {
  state: GameState;
  metrics: GameMetrics;
}

const COSMETIC_SLOT_STYLES: Record<string, string> = {
  wall_left: 'top-8 left-4',
  wall_right: 'top-8 right-4',
  shelf_left: 'top-24 left-3',
  shelf_right: 'top-24 right-3',
  floor_left: 'bottom-3 left-2',
  floor_right: 'bottom-3 right-2',
};

export const MiningRoomStage: React.FC<MiningRoomStageProps> = ({ state, metrics }) => {
  const visibleRigs: Array<{
    key: string;
    name: string;
    spritePath: string;
    healthyCount: number;
    brokenCount: number;
    totalCount: number;
  }> = [];

  for (const hw of HARDWARE_CATALOG) {
    const owned = state.ownedHardware[hw.id] ?? 0;
    if (owned > 0) {
      const broken = Math.min(owned, state.brokenHardware[hw.id] ?? 0);
      visibleRigs.push({
        key: hw.id,
        name: hw.name,
        spritePath: hw.spritePath,
        healthyCount: Math.max(0, owned - broken),
        brokenCount: broken,
        totalCount: owned,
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
      aria-label="Vista de la granja de minado"
      className={`relative w-full flex-1 min-h-[175px] overflow-hidden border-y-2 border-[#2c3e6b] bg-[#070812] select-none ${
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

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#060812]/55 via-transparent to-[#060812]/72" />
      <div className="crt-scanlines absolute inset-0 opacity-30" />

      {/* Top-Left: Room / Active Skin + Site Capacity */}
      <div className="pointer-events-none absolute left-2.5 top-2 z-20 flex items-center gap-1.5 border border-[#2c3e6b] bg-[#070a18]/85 px-2 py-1">
        <span
          className="h-2 w-2 shrink-0"
          style={{ backgroundColor: isPowerCut ? '#ff3355' : activeAccent }}
        />
        <span className="font-pixel-ui text-[9px] text-[#e6f7ff]">{activeRoomLabel}</span>
        <span className="border-l border-[#2c3e6b] pl-1.5 font-pixel-ui text-[8px] text-[#99f6ff]">
          {metrics.totalMachinesOwned}/{metrics.maxTotalMachineSlots}
        </span>
      </div>

      {/* Top-Right: Live Output & Profit Margin */}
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
            ⚡ CORTE DE LUZ POR BOLETA IMPAGA ⚡
          </div>
          <div className="mt-1 font-pixel-ui text-[8px] text-[#ff99aa]">
            DEUDA VENCIDA: {formatUsd(state.overdueBillUsd, 2)} · PAGÁ EN USD PARA RECONECTAR
          </div>
        </div>
      )}

      {/* Overheat Alert Banner (No tap-to-cool!) */}
      {isOverheating && (
        <div className="pointer-events-none absolute left-1/2 top-11 z-30 w-[92%] max-w-[360px] -translate-x-1/2 animate-bounce border-2 border-[#ff3355] bg-[#360611]/95 px-2.5 py-1 text-center shadow-[0_0_16px_rgba(255,51,85,0.65)]">
          <span className="font-pixel-title text-[8px] leading-snug text-[#ff99aa]">
            ¡SOBRECALENTAMIENTO! RIESGO DE ROTURA · INSTALÁ REFRIGERACIÓN O USÁ CRYO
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
        {visibleRigs.map((rig) => {
          const allBroken = rig.healthyCount === 0;
          const paused = isPowerCut || allBroken;
          return (
            <div
              key={rig.key}
              className={`relative flex flex-col items-center ${
                isOverheating && !allBroken ? 'animate-rig-shake' : ''
              }`}
            >
              {showLightSmoke && !allBroken && (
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

              <div className={paused ? 'brightness-[0.42] grayscale-[0.55]' : ''}>
                <PixelSprite
                  src={rig.spritePath}
                  frameWidth={64}
                  frameHeight={64}
                  frames={4}
                  fps={spriteFps}
                  paused={paused}
                  scale={visibleRigs.length >= 4 ? 1.0 : 1.15}
                  alt={rig.name}
                />
              </div>

              <div className="-mt-1 flex items-center gap-1">
                <span className="border border-[#2c3e6b] bg-[#070a18]/90 px-1.5 py-0.5 font-pixel-ui text-[8px] leading-none text-[#99f6ff]">
                  x{rig.totalCount}
                </span>
                {rig.brokenCount > 0 && (
                  <span className="border border-[#ff3355] bg-[#3b0815]/95 px-1 py-0.5 font-pixel-title text-[7px] leading-none text-[#ff99aa]">
                    ⚠{rig.brokenCount}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Status Strip (Repairs / Broken alert / Active sites) */}
      <div className="pointer-events-none absolute bottom-1.5 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap bg-[#060812]/85 px-2.5 py-0.5 font-pixel-ui text-[8px] text-[#8da3cc]">
        {metrics.totalBrokenMachines > 0 ? (
          <span className="text-[#ff6677]">
            ⚠ {metrics.totalBrokenMachines} EQUIPO(S) DAÑADO(S) · REPARÁ EN HARDWARE
          </span>
        ) : state.activeRepairs.length > 0 ? (
          <span className="text-[#ffe45e]">
            🔧 {state.activeRepairs.length} REPARACIÓN(ES) EN CURSO
          </span>
        ) : (
          <span>
            SEDES ACTIVAS: {metrics.activeSitesCount} · {metrics.totalMachinesOwned}/
            {metrics.maxTotalMachineSlots} MÁQUINAS
          </span>
        )}
      </div>
    </div>
  );
};
