import React, { useState } from 'react';
import { PROPERTIES_CATALOG } from '../../data/catalog';
import type { GameMetrics, GameState, MapZoneDef, PropertyDef } from '../../models/game';

export type BuildingVisualStatus = 'mining' | 'rented' | 'for_sale' | 'locked';

export interface SelectedMapBuilding {
  kind: 'starter_hq' | 'property';
  zone: MapZoneDef;
  propertyDef?: PropertyDef;
}

interface DistrictZoomMapProps {
  zone: MapZoneDef;
  state: GameState;
  metrics: GameMetrics;
  onBackToOverview: () => void;
  onSelectBuilding: (building: SelectedMapBuilding) => void;
  onOpenInvestorRanking: () => void;
}

const STATUS_STYLE: Record<
  BuildingVisualStatus,
  { badge: string; icon: string; border: string; bg: string; text: string; glow: string }
> = {
  mining: {
    badge: 'RED MINERA',
    icon: '⚡',
    border: '#12d6f5',
    bg: 'rgba(6, 30, 48, 0.94)',
    text: '#99f6ff',
    glow: '0 0 14px rgba(18, 214, 245, 0.55)',
  },
  rented: {
    badge: 'ALQUILADO',
    icon: '🔑',
    border: '#f5aa14',
    bg: 'rgba(46, 32, 6, 0.94)',
    text: '#ffe45e',
    glow: '0 0 14px rgba(245, 170, 20, 0.5)',
  },
  for_sale: {
    badge: 'EN VENTA',
    icon: '$',
    border: '#24f58c',
    bg: 'rgba(7, 36, 22, 0.94)',
    text: '#a8ffd4',
    glow: '0 0 12px rgba(36, 245, 140, 0.45)',
  },
  locked: {
    badge: 'BLOQUEADO',
    icon: '🔒',
    border: '#4f5d7a',
    bg: 'rgba(14, 18, 34, 0.92)',
    text: '#8da3cc',
    glow: 'none',
  },
};

export const DistrictZoomMap: React.FC<DistrictZoomMapProps> = ({
  zone,
  state,
  metrics,
  onBackToOverview,
  onSelectBuilding,
  onOpenInvestorRanking,
}) => {
  const [showZoneInfo, setShowZoneInfo] = useState(false);

  const zoneUnlocked = state.level >= zone.unlockLevel;
  const zoneProperties = PROPERTIES_CATALOG.filter((p) => p.zoneId === zone.id);

  const resolvePropertyStatus = (prop: PropertyDef): {
    status: BuildingVisualStatus;
    ownedCount: number;
    miningCount: number;
    rentedOutCount: number;
    activeRentalCount: number;
    p2pDiscountPct: number | null;
  } => {
    const owned = state.ownedProperties.filter((p) => p.defId === prop.id);
    const miningCount = owned.filter((p) => p.usage === 'mining').length;
    const rentedOutCount = owned.filter((p) => p.usage === 'rented_out').length;
    const activeRentalCount = state.rentedProperties.filter((r) => r.defId === prop.id).length;
    const p2pMatch = state.p2pListings.find((l) => l.defId === prop.id);

    if (!zoneUnlocked) {
      return {
        status: 'locked',
        ownedCount: 0,
        miningCount: 0,
        rentedOutCount: 0,
        activeRentalCount: 0,
        p2pDiscountPct: p2pMatch?.discountPct ?? null,
      };
    }

    if (miningCount > 0) {
      return {
        status: 'mining',
        ownedCount: owned.length,
        miningCount,
        rentedOutCount,
        activeRentalCount,
        p2pDiscountPct: p2pMatch?.discountPct ?? null,
      };
    }

    if (rentedOutCount > 0 || activeRentalCount > 0) {
      return {
        status: 'rented',
        ownedCount: owned.length,
        miningCount,
        rentedOutCount,
        activeRentalCount,
        p2pDiscountPct: p2pMatch?.discountPct ?? null,
      };
    }

    return {
      status: 'for_sale',
      ownedCount: 0,
      miningCount: 0,
      rentedOutCount: 0,
      activeRentalCount: 0,
      p2pDiscountPct: p2pMatch?.discountPct ?? null,
    };
  };

  return (
    <div
      id={`map-level-2-${zone.id}`}
      className="animate-district-zoom relative flex flex-1 flex-col overflow-hidden bg-[#050814]"
    >
      {/* Top Floating Controls: Back to Districts + District Name + Info + Investor Trophy */}
      <div className="relative z-30 flex items-center justify-between gap-1.5 border-b-2 border-[#2c3e6b] bg-[#080d1e]/95 px-2.5 py-2">
        <button
          id="map-back-to-overview-btn"
          type="button"
          onClick={onBackToOverview}
          className="pixel-btn shrink-0 bg-[#1a284f] px-2 py-1 font-pixel-title text-[7px] text-[#99f6ff]"
        >
          ← MAPA
        </button>

        <button
          type="button"
          onClick={() => setShowZoneInfo((v) => !v)}
          className="min-w-0 flex-1 border border-[#243359] bg-[#0b1228] px-2 py-1 text-left cursor-pointer"
        >
          <div className="flex items-center justify-between gap-1">
            <span
              className="truncate font-pixel-title text-[8px]"
              style={{ color: zone.accentColor }}
            >
              {zone.name}
            </span>
            <span className="shrink-0 font-pixel-ui text-[7px] text-[#8da3cc]">
              {showZoneInfo ? '▲' : 'ⓘ'}
            </span>
          </div>
          <div className="mt-0.5 flex items-center gap-2 font-pixel-ui text-[7px] text-[#b4c8eb]">
            <span>🌡️ {Math.round(zone.heatMultiplier * 100)}%</span>
            <span>⚡ {Math.round(zone.powerCostMultiplier * 100)}%</span>
            <span>⛏️ {Math.round(zone.hashMultiplier * 100)}%</span>
          </div>
        </button>

        <button
          id="zoom-investor-trophy-btn"
          type="button"
          onClick={onOpenInvestorRanking}
          title="Top Inversores"
          aria-label="Abrir Top Inversores"
          className="pixel-btn shrink-0 border-[#ffe45e] bg-[#29200a] p-1.5 shadow-[0_0_12px_rgba(245,170,20,0.4)]"
        >
          <img
            src="./assets/icons/investor_trophy.png"
            alt="Top Inversores"
            className="pixelated h-5 w-5"
          />
        </button>
      </div>

      {/* Collapsible compact Pros/Cons popover */}
      {showZoneInfo && (
        <div className="relative z-30 border-b-2 border-[#2c3e6b] bg-[#0a1024] px-3 py-2 text-[8px]">
          <div className="grid grid-cols-2 gap-2">
            <div className="border border-[#1c4030] bg-[#071a12] p-1.5">
              <div className="font-pixel-title text-[7px] text-[#24f58c]">PROS</div>
              {zone.pros.map((p, i) => (
                <div key={i} className="mt-0.5 text-[#c2ffe0]">
                  + {p}
                </div>
              ))}
            </div>
            <div className="border border-[#471c28] bg-[#1a080e] p-1.5">
              <div className="font-pixel-title text-[7px] text-[#ff6677]">CONTRAS</div>
              {zone.contras.map((c, i) => (
                <div key={i} className="mt-0.5 text-[#ffd1d9]">
                  - {c}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Aerial Zoomed District Canvas with Interactive Pixel-Art Buildings */}
      <div className="relative flex-1 overflow-hidden">
        <img
          src={zone.districtMapPath}
          alt={`Vista aérea de calles y lotes en ${zone.name}`}
          className="pixelated h-full w-full object-fill"
        />

        {!zoneUnlocked && (
          <div className="pointer-events-none absolute inset-x-4 top-3 z-20 border-2 border-[#f5aa14] bg-[#261905]/95 px-2.5 py-1.5 text-center font-pixel-title text-[8px] text-[#ffe45e]">
            🔒 DESBLOQUEÁ {zone.shortName} EN NIVEL {zone.unlockLevel} (ACTUAL NV.{state.level})
          </div>
        )}

        {/* Permanent Starter HQ Lot (NW corner of Suburbio Inicial) */}
        {zone.id === 'suburbio_inicial' && (
          <button
            id="map-building-starter-hq"
            type="button"
            onClick={() => onSelectBuilding({ kind: 'starter_hq', zone })}
            style={{ left: '28%', top: '27%' }}
            className="group absolute z-20 flex -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center transition-transform hover:scale-105 active:scale-95"
          >
            {/* Floating Status Pill */}
            <div
              className="mb-1 flex items-center gap-1 border px-1.5 py-0.5 font-pixel-title text-[6px] whitespace-nowrap"
              style={{
                borderColor: STATUS_STYLE.mining.border,
                backgroundColor: STATUS_STYLE.mining.bg,
                color: STATUS_STYLE.mining.text,
                boxShadow: STATUS_STYLE.mining.glow,
              }}
            >
              <span className="h-1.5 w-1.5 animate-pulse bg-[#12d6f5]" />
              <span>⚡ SEDE BASE</span>
            </div>

            <img
              src="./assets/map/bldg_sede_inicial.png"
              alt="Sede Inicial de Minado"
              className="pixelated h-16 w-16 drop-shadow-[0_6px_8px_rgba(0,0,0,0.85)]"
            />

            <span className="mt-0.5 border border-[#12d6f5]/60 bg-[#060a18]/90 px-1.5 py-0.5 font-pixel-ui text-[7px] text-[#e6f7ff]">
              TU BASE · 10 MÁQ
            </span>
          </button>
        )}

        {/* Interactive District Properties positioned directly on paved aerial lots */}
        {zoneProperties.map((prop) => {
          const info = resolvePropertyStatus(prop);
          const style = STATUS_STYLE[info.status];
          const totalUnits = info.ownedCount + info.activeRentalCount;

          return (
            <button
              key={prop.id}
              id={`map-building-${prop.id}`}
              type="button"
              onClick={() => onSelectBuilding({ kind: 'property', zone, propertyDef: prop })}
              style={{ left: `${prop.lotX}%`, top: `${prop.lotY}%` }}
              className="group absolute z-20 flex -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center transition-transform hover:scale-105 active:scale-95"
            >
              {/* Floating Visual Status Indicator */}
              <div
                className="mb-1 flex items-center gap-1 border px-1.5 py-0.5 font-pixel-title text-[6px] whitespace-nowrap"
                style={{
                  borderColor: style.border,
                  backgroundColor: style.bg,
                  color: style.text,
                  boxShadow: style.glow,
                }}
              >
                {info.status === 'mining' && (
                  <span className="h-1.5 w-1.5 animate-pulse bg-[#12d6f5]" />
                )}
                <span>
                  {style.icon} {style.badge}
                </span>
                {totalUnits > 1 && (
                  <span className="bg-white/20 px-1 text-white">x{totalUnits}</span>
                )}
              </div>

              {/* Pixel Art Building Sprite + optional P2P discount tag */}
              <div className="relative">
                <img
                  src={prop.spritePath}
                  alt={prop.name}
                  className={`pixelated h-16 w-16 drop-shadow-[0_6px_8px_rgba(0,0,0,0.85)] ${
                    !zoneUnlocked ? 'grayscale opacity-70' : ''
                  }`}
                />
                {zoneUnlocked && info.p2pDiscountPct !== null && (
                  <span className="absolute -right-2 -top-1 border border-[#060812] bg-[#24f58c] px-1 py-0.5 font-pixel-title text-[6px] text-[#060812]">
                    -{info.p2pDiscountPct}% P2P
                  </span>
                )}
              </div>

              {/* Minimal Label Under Building */}
              <div
                className="mt-0.5 max-w-[118px] truncate border bg-[#060a18]/92 px-1.5 py-0.5 font-pixel-ui text-[7px] text-[#e6f7ff]"
                style={{ borderColor: `${style.border}88` }}
              >
                {prop.name}
              </div>
            </button>
          );
        })}

        {/* Compact Color Legend Footer */}
        <div className="pointer-events-none absolute inset-x-2 bottom-2 z-20 flex items-center justify-between gap-1 border border-[#243359] bg-[#060a18]/92 px-2 py-1 font-pixel-ui text-[7px]">
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1 text-[#a8ffd4]">
              <span className="inline-block h-2 w-2 bg-[#24f58c]" /> Venta
            </span>
            <span className="flex items-center gap-1 text-[#ffe45e]">
              <span className="inline-block h-2 w-2 bg-[#f5aa14]" /> Alquilado
            </span>
            <span className="flex items-center gap-1 text-[#99f6ff]">
              <span className="inline-block h-2 w-2 bg-[#12d6f5]" /> Red Minera
            </span>
          </div>
          <span className="text-[#8da3cc]">
            {metrics.totalMachinesOwned}/{metrics.maxTotalMachineSlots} MÁQ
          </span>
        </div>
      </div>
    </div>
  );
};
