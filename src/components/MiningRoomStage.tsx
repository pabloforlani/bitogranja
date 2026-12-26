import React, { useState } from 'react';
import {
  COSMETICS_CATALOG,
  HARDWARE_CATALOG,
  OVERHEAT_THRESHOLD_C,
  ROOM_SKINS_CATALOG,
} from '../data/catalog';
import type { DecorAnimationStyle, GameMetrics, GameState, MinigameType } from '../models/game';
import { formatHashrate, formatUsd } from '../utils/format';
import { PixelSprite } from './PixelSprite';

export interface HarvestParticle {
  id: number;
  xPct: number;
  yPct: number;
  label: string;
  isCoin: boolean;
}

interface DecorPopup {
  id: number;
  cosmeticId: string;
  text: string;
  color: string;
}

interface MiningRoomStageProps {
  state: GameState;
  metrics: GameMetrics;
  particles?: HarvestParticle[];
  onInteractDecoration?: (
    cosmeticId: string
  ) => {
    pointsAwarded: number;
    minigameType?: MinigameType;
    unlockedDiscountPct?: number;
  };
  onLaunchMinigame?: (type: MinigameType) => void;
}

const COSMETIC_SLOT_STYLES: Record<string, string> = {
  wall_left: 'top-12 left-3',
  wall_right: 'top-12 right-3',
  shelf_left: 'top-28 left-2.5',
  shelf_right: 'top-28 right-2.5',
  center_left: 'bottom-20 left-8',
  center_right: 'bottom-20 right-8',
  floor_left: 'bottom-7 left-2.5',
  floor_right: 'bottom-7 right-2.5',
};

const DECOR_ANIM_CLASS: Record<DecorAnimationStyle, string> = {
  sway: 'animate-decor-sway',
  water: 'animate-decor-water',
  neon_pulse: 'animate-decor-neon',
  terminal_blink: 'animate-decor-terminal',
  float_glow: 'animate-float-slow',
};

export const MiningRoomStage: React.FC<MiningRoomStageProps> = ({
  state,
  metrics,
  particles = [],
  onInteractDecoration,
  onLaunchMinigame,
}) => {
  const [decorPopups, setDecorPopups] = useState<DecorPopup[]>([]);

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
    : Math.min(
        14,
        (metrics.harvestBoostActive || metrics.minigameBoostActive ? 11 : 6) +
          Math.floor(metrics.stakingHashMultiplier * 1.5)
      );

  const activeSkin = state.equippedSkinId
    ? ROOM_SKINS_CATALOG.find((s) => s.id === state.equippedSkinId) ?? null
    : null;
  const activeBgPath = activeSkin ? activeSkin.backgroundPath : metrics.roomTier.backgroundPath;
  const activeRoomLabel = activeSkin ? activeSkin.name : metrics.roomTier.name;
  const activeAccent = activeSkin ? activeSkin.accentColor : metrics.roomTier.accentColor;

  const handleTapDecoration = (cosmeticId: string) => {
    if (!onInteractDecoration) return;
    const res = onInteractDecoration(cosmeticId);
    if (res.pointsAwarded > 0) {
      const popupId = Date.now() + Math.random();
      setDecorPopups((prev) => [
        ...prev.slice(-6),
        {
          id: popupId,
          cosmeticId,
          text: `+${res.pointsAwarded} Pts Decoración`,
          color: '#ffe45e',
        },
      ]);
      window.setTimeout(() => {
        setDecorPopups((prev) => prev.filter((p) => p.id !== popupId));
      }, 950);
    }
    if (res.minigameType && onLaunchMinigame) {
      onLaunchMinigame(res.minigameType);
    }
  };

  return (
    <div
      id="mining-room-stage"
      aria-label="Vista principal de la granja y decoraciones interactivas"
      className={`relative w-full flex-1 min-h-[210px] overflow-hidden border-y-2 border-[#2c3e6b] bg-[#070812] select-none ${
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

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#060812]/50 via-transparent to-[#060812]/72" />
      <div className="crt-scanlines absolute inset-0 opacity-30" />

      {/* Top-Left: Room / Active Skin + Site Capacity */}
      <div className="pointer-events-none absolute left-2.5 top-2 z-20 flex items-center gap-1.5 border border-[#2c3e6b] bg-[#070a18]/88 px-2 py-1">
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
      <div className="pointer-events-none absolute right-2.5 top-2 z-20 flex items-center gap-1.5 border border-[#2c3e6b] bg-[#070a18]/88 px-2 py-1">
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

      {/* Active Boost & Automatic Shop Discount Floating Banners */}
      {(metrics.harvestBoostActive ||
        metrics.energyBoostActive ||
        metrics.minigameBoostActive ||
        metrics.shopDiscountPct > 0 ||
        metrics.zoneHashMultiplier > 1.01) && (
        <div className="pointer-events-none absolute left-2.5 top-10 z-20 flex flex-wrap gap-1">
          {metrics.shopDiscountPct > 0 && (
            <span className="border border-[#ffe45e] bg-[#2e2206]/95 px-1.5 py-0.5 font-pixel-title text-[6.5px] text-[#ffe45e]">
              -{metrics.shopDiscountPct}% DESCUENTO EN TIENDA
            </span>
          )}
          {metrics.harvestBoostActive && (
            <span className="border border-[#24f58c] bg-[#082419]/90 px-1.5 py-0.5 font-pixel-title text-[6.5px] text-[#24f58c]">
              x2 HASH
            </span>
          )}
          {metrics.minigameBoostActive && (
            <span className="border border-[#ff70e0] bg-[#301038]/95 px-1.5 py-0.5 font-pixel-title text-[6.5px] text-[#ffabf0]">
              🕹️ +50% HASH
            </span>
          )}
          {metrics.energyBoostActive && (
            <span className="border border-[#ffe45e] bg-[#291f06]/90 px-1.5 py-0.5 font-pixel-title text-[6.5px] text-[#ffe45e]">
              ⚡ -60% LUZ
            </span>
          )}
          {metrics.zoneHashMultiplier > 1.01 && (
            <span className="border border-[#12d6f5] bg-[#092036]/90 px-1.5 py-0.5 font-pixel-title text-[6.5px] text-[#99f6ff]">
              ZONA +{Math.round((metrics.zoneHashMultiplier - 1) * 100)}%
            </span>
          )}
        </div>
      )}

      {/* Power Cut Alert Banner */}
      {isPowerCut && (
        <div className="pointer-events-none absolute left-1/2 top-16 z-30 w-[92%] max-w-[360px] -translate-x-1/2 border-2 border-[#f5aa14] bg-[#261105]/95 px-3 py-2 text-center shadow-[0_0_20px_rgba(245,170,20,0.55)]">
          <div className="font-pixel-title text-[9px] text-[#ffe45e]">
            ⚡ CORTE DE LUZ POR BOLETA IMPAGA ⚡
          </div>
          <div className="mt-1 font-pixel-ui text-[8px] text-[#ff99aa]">
            DEUDA VENCIDA: {formatUsd(state.overdueBillUsd, 2)} · PAGÁ EN USD PARA RECONECTAR
          </div>
        </div>
      )}

      {/* Overheat Alert Banner */}
      {isOverheating && (
        <div className="pointer-events-none absolute left-1/2 top-16 z-30 w-[92%] max-w-[360px] -translate-x-1/2 animate-bounce border-2 border-[#ff3355] bg-[#360611]/95 px-2.5 py-1 text-center shadow-[0_0_16px_rgba(255,51,85,0.65)]">
          <span className="font-pixel-title text-[8px] leading-snug text-[#ff99aa]">
            ¡SOBRECALENTAMIENTO &gt;80°C! RIESGO DE ROTURA · USÁ REFRIGERACIÓN O VIDEO ENFRIAR
          </span>
        </div>
      )}

      {/* Interactive 2.5D Room Decorations with Projected Shadows, Loop Animations, +10 Pts Tap & 🕹️ MINIJUEGO */}
      {state.equippedCosmetics.map((cosmeticId) => {
        const def = COSMETICS_CATALOG.find((c) => c.id === cosmeticId);
        if (!def) return null;
        const posClass = COSMETIC_SLOT_STYLES[def.slot] ?? 'top-14 left-4';
        const animClass = DECOR_ANIM_CLASS[def.animationStyle] ?? 'animate-float-slow';
        const itemPopups = decorPopups.filter((p) => p.cosmeticId === def.id);

        return (
          <button
            key={def.id}
            id={`interactive-decor-${def.id}`}
            type="button"
            onClick={() => handleTapDecoration(def.id)}
            title={
              def.minigameType
                ? `${def.name} · Tocá para +10 Pts y jugar ${def.minigameLabel}`
                : `${def.name} · Tocá para +10 Pts Decoración`
            }
            className={`group absolute z-30 flex flex-col items-center cursor-pointer transition-transform hover:scale-110 active:scale-95 ${posClass}`}
          >
            {/* Floating 🕹️ MINIJUEGO Indicator for intermediate/high-tier interactive decorations */}
            {def.minigameType && (
              <span className="mb-0.5 animate-bounce whitespace-nowrap border border-[#060812] bg-[#ff33c4] px-1 py-0.5 font-pixel-title text-[5.5px] text-white shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
                🕹️ MINIJUEGO
              </span>
            )}

            <div className="relative">
              {/* Isometric Projected Shadow */}
              <div className="pointer-events-none absolute -bottom-1 left-1/2 h-2.5 w-11 -translate-x-1/2 rounded-full bg-black/65 blur-[1.5px]" />

              <img
                src={def.imagePath}
                alt={def.name}
                className={`pixelated relative h-12 w-12 drop-shadow-[0_3px_0_rgba(6,8,18,0.85)] ${
                  isPowerCut ? 'brightness-50' : animClass
                }`}
              />
            </div>

            {/* Floating "+10 Pts Decoración" feedback popup */}
            {itemPopups.map((pop) => (
              <span
                key={pop.id}
                className="animate-float-up pointer-events-none absolute -top-5 left-1/2 z-50 whitespace-nowrap font-pixel-title text-[7px] drop-shadow-[0_2px_0_#060812]"
                style={{ color: pop.color }}
              >
                {pop.text}
              </span>
            ))}
          </button>
        );
      })}

      {/* Animated Working Mining Rigs Grid */}
      <div className="pointer-events-none absolute inset-x-3 bottom-9 z-20 flex flex-wrap items-end justify-center gap-3">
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
              {/* Ambient spinning mini Bitocoin pulse above active rigs */}
              {!paused && state.uncollectedBto >= 0.08 && (
                <div className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 opacity-85 animate-float-slow">
                  <PixelSprite
                    src="./assets/sprites/coin_spin.png"
                    frameWidth={32}
                    frameHeight={32}
                    frames={8}
                    fps={9}
                    scale={0.55}
                  />
                </div>
              )}

              {showLightSmoke && !allBroken && (
                <div
                  className="pointer-events-none absolute -top-9 left-1/2 z-30 -translate-x-1/2"
                  style={{ opacity: isOverheating ? 0.98 : 0.45 }}
                >
                  <PixelSprite
                    src="./assets/sprites/smoke_overheat.png"
                    frameWidth={48}
                    frameHeight={48}
                    frames={6}
                    fps={isOverheating ? 9 : 5}
                    scale={1.4}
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
                  scale={visibleRigs.length >= 4 ? 1.15 : 1.35}
                  alt={rig.name}
                />
              </div>

              <div className="-mt-1 flex items-center gap-1">
                <span className="border border-[#2c3e6b] bg-[#070a18]/92 px-1.5 py-0.5 font-pixel-ui text-[8px] leading-none text-[#99f6ff]">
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

      {/* Harvest Particle Coins & Floating Gain Numbers */}
      {particles.map((p) =>
        p.isCoin ? (
          <div
            key={p.id}
            className="animate-float-up pointer-events-none absolute z-40"
            style={{ left: `${p.xPct}%`, top: `${p.yPct}%` }}
          >
            <img src="./assets/icons/bitocoin.png" alt="" className="pixelated h-5 w-5" />
          </div>
        ) : (
          <span
            key={p.id}
            className="animate-float-up pointer-events-none absolute z-50 whitespace-nowrap font-pixel-title text-xs text-[#ffe45e] drop-shadow-[0_2px_0_#060812]"
            style={{ left: `${p.xPct}%`, top: `${p.yPct}%` }}
          >
            {p.label}
          </span>
        )
      )}

      {/* Bottom Status Strip */}
      <div className="pointer-events-none absolute bottom-1.5 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap bg-[#060812]/85 px-2.5 py-0.5 font-pixel-ui text-[7.5px] text-[#8da3cc]">
        {metrics.totalBrokenMachines > 0 ? (
          <span className="text-[#ff6677]">
            ⚠ {metrics.totalBrokenMachines} EQUIPO(S) DAÑADO(S) · REPARÁ EN EQUIPOS
          </span>
        ) : state.activeRepairs.length > 0 ? (
          <span className="text-[#ffe45e]">
            🔧 {state.activeRepairs.length} REPARACIÓN(ES) EN CURSO
          </span>
        ) : (
          <span>
            ✨ TOCÁ TUS DECORACIONES PARA +10 PTS ESTILO ({state.decorationPoints} PTS)
          </span>
        )}
      </div>
    </div>
  );
};
