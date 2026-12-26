import React from 'react';
import { MAP_ZONES_CATALOG, PROPERTIES_CATALOG } from '../../data/catalog';
import type { GameMetrics, GameState, MapZoneDef, MapZoneId } from '../../models/game';

interface DistrictOverviewMapProps {
  state: GameState;
  metrics: GameMetrics;
  zoomingZoneId: MapZoneId | null;
  onSelectDistrict: (zoneId: MapZoneId) => void;
  onOpenInvestorRanking: () => void;
  onOpenP2PDrawer: () => void;
}

function getZoneStatBadge(zone: MapZoneDef): { label: string; color: string } {
  if (zone.heatMultiplier < 1) {
    return { label: `-${Math.round((1 - zone.heatMultiplier) * 100)}% 🌡️`, color: '#99f6ff' };
  }
  if (zone.powerCostMultiplier < 1) {
    return { label: `-${Math.round((1 - zone.powerCostMultiplier) * 100)}% ⚡`, color: '#ffe45e' };
  }
  if (zone.hashMultiplier > 1.05) {
    return { label: `+${Math.round((zone.hashMultiplier - 1) * 100)}% ⛏️`, color: '#ff70e0' };
  }
  return { label: 'SOLAR BASE', color: '#24f58c' };
}

export const DistrictOverviewMap: React.FC<DistrictOverviewMapProps> = ({
  state,
  metrics,
  zoomingZoneId,
  onSelectDistrict,
  onOpenInvestorRanking,
  onOpenP2PDrawer,
}) => {
  const isZooming = zoomingZoneId !== null;
  const zoomingZone = zoomingZoneId
    ? MAP_ZONES_CATALOG.find((z) => z.id === zoomingZoneId)
    : null;

  return (
    <div
      id="map-level-1-overview"
      className="relative flex flex-1 flex-col overflow-hidden bg-[#050814]"
    >
      {/* Full-screen HD 2.5D Isometric 3/4 Regional Diorama */}
      <div
        className={`relative flex-1 overflow-hidden transition-all duration-200 ease-out ${
          isZooming ? 'scale-125 opacity-25' : 'scale-100 opacity-100'
        }`}
        style={
          zoomingZone
            ? { transformOrigin: `${zoomingZone.pinX}% ${zoomingZone.pinY}%` }
            : undefined
        }
      >
        <img
          src="./assets/map/iso_world_overview.png"
          alt="Mapa isométrico 3/4 en pixel-art de los 4 distritos de Bitogranja"
          className="pixelated h-full w-full object-cover"
        />

        {/* Atmospheric 2.5D vignette */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#050814]/60 via-transparent to-[#050814]/82" />

        {/* Live Inter-District Overhead Power & Fiber Data Grid Overlay */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 h-full w-full"
        >
          {/* Power trunk lines linking the 4 districts through central hub */}
          <path
            d="M 27 70 Q 42 56 50 50 T 73 27"
            fill="none"
            stroke="#12d6f5"
            strokeWidth="0.65"
            strokeOpacity="0.4"
          />
          <path
            d="M 27 70 Q 42 56 50 50 T 73 27"
            fill="none"
            stroke="#99f6ff"
            strokeWidth="0.7"
            strokeDasharray="3 5"
            className="animate-cable-flow"
          />
          <path
            d="M 27 28 Q 45 43 50 50 T 73 71"
            fill="none"
            stroke="#f5aa14"
            strokeWidth="0.65"
            strokeOpacity="0.4"
          />
          <path
            d="M 27 28 Q 45 43 50 50 T 73 71"
            fill="none"
            stroke="#ffe45e"
            strokeWidth="0.7"
            strokeDasharray="2.5 5.5"
            className="animate-cable-flow"
          />
          {/* Central Transformer Hub Node */}
          <circle cx="50" cy="50" r="1.8" fill="#060914" stroke="#12d6f5" strokeWidth="0.7" />
          <circle cx="50" cy="50" r="0.8" fill="#ffe45e" className="animate-pulse" />
        </svg>

        {/* Top Floating Header & Floating Investor Trophy */}
        <div className="pointer-events-none absolute inset-x-2.5 top-2 z-30 flex items-start justify-between gap-2">
          <div className="pointer-events-auto border-2 border-[#12d6f5]/60 bg-[#060914]/90 px-2.5 py-1.5 shadow-[0_6px_16px_rgba(0,0,0,0.75)] backdrop-blur-sm">
            <div className="font-pixel-title text-[8px] text-[#99f6ff]">
              DISTRITOS 2.5D · VISTA ISOMÉTRICA
            </div>
            <div className="mt-0.5 font-pixel-ui text-[7px] text-[#b4c8eb]">
              Tocá un distrito para explorar en 3/4
            </div>
          </div>

          <button
            id="map-investor-trophy-btn"
            type="button"
            onClick={onOpenInvestorRanking}
            aria-label="Abrir Top Inversores"
            className="pixel-btn pointer-events-auto flex items-center gap-1.5 border-[#ffe45e] bg-[#29200a]/95 px-2 py-1.5 shadow-[0_0_16px_rgba(245,170,20,0.45)] hover:bg-[#3d2f0e]"
          >
            <img
              src="./assets/icons/investor_trophy.png"
              alt=""
              className="pixelated h-5 w-5 animate-float-slow"
            />
            <div className="text-left leading-tight">
              <div className="font-pixel-title text-[6px] text-[#ffe45e]">TOP</div>
              <div className="font-pixel-ui text-[6px] text-[#fff3b0]">INVERSORES</div>
            </div>
          </button>
        </div>

        {/* 4 Visually Differentiated Isometric District Badges */}
        {MAP_ZONES_CATALOG.map((zone) => {
          const unlocked = state.level >= zone.unlockLevel;
          const zoneDefs = PROPERTIES_CATALOG.filter((p) => p.zoneId === zone.id);
          const ownedMining =
            state.ownedProperties.filter((p) => p.zoneId === zone.id && p.usage === 'mining')
              .length +
            state.rentedProperties.filter((p) => p.zoneId === zone.id).length +
            (zone.id === 'suburbio_inicial' ? 1 : 0);
          const rentedOut = state.ownedProperties.filter(
            (p) => p.zoneId === zone.id && p.usage === 'rented_out'
          ).length;
          const p2pCount = state.p2pListings.filter((l) => l.zoneId === zone.id).length;
          const statBadge = getZoneStatBadge(zone);

          return (
            <button
              key={zone.id}
              id={`district-card-${zone.id}`}
              type="button"
              onClick={() => onSelectDistrict(zone.id)}
              style={{
                left: `${zone.pinX}%`,
                top: `${zone.pinY}%`,
                borderColor: unlocked ? zone.accentColor : '#4f5d7a',
                boxShadow: unlocked
                  ? `0 8px 20px rgba(0,0,0,0.88), 0 0 12px ${zone.accentColor}40`
                  : '0 6px 14px rgba(0,0,0,0.85)',
              }}
              className={`group absolute z-20 w-[44%] max-w-[168px] -translate-x-1/2 -translate-y-1/2 cursor-pointer border-2 bg-[#060914]/90 p-2 text-left backdrop-blur-[2px] transition-transform active:scale-95 ${
                unlocked ? 'hover:scale-105' : 'opacity-85'
              }`}
            >
              {/* Isometric Beacon LED */}
              <span
                className={`absolute -right-1.5 -top-1.5 h-3 w-3 border border-[#060812] ${
                  unlocked ? 'animate-pulse' : ''
                }`}
                style={{ backgroundColor: unlocked ? zone.accentColor : '#4f5d7a' }}
              />

              <div className="flex items-center justify-between gap-1">
                <span
                  className="font-pixel-title text-[7px] leading-tight"
                  style={{ color: unlocked ? zone.accentColor : '#8da3cc' }}
                >
                  {zone.shortName}
                </span>
                <span
                  className="px-1 py-0.5 font-pixel-title text-[5.5px]"
                  style={{
                    backgroundColor: unlocked ? `${zone.accentColor}22` : '#20283d',
                    color: unlocked ? statBadge.color : '#ff99aa',
                  }}
                >
                  {unlocked ? statBadge.label : `🔒 NV.${zone.unlockLevel}`}
                </span>
              </div>

              {/* Compact Visual Indicators */}
              <div className="mt-1.5 flex flex-wrap items-center gap-1 font-pixel-ui text-[7px]">
                {ownedMining > 0 && (
                  <span className="border border-[#12d6f5]/60 bg-[#082236] px-1 py-0.5 text-[#99f6ff]">
                    ⚡{ownedMining}
                  </span>
                )}
                {rentedOut > 0 && (
                  <span className="border border-[#f5aa14]/60 bg-[#2b1f08] px-1 py-0.5 text-[#ffe45e]">
                    🔑{rentedOut}
                  </span>
                )}
                <span className="border border-[#24f58c]/50 bg-[#082417] px-1 py-0.5 text-[#a8ffd4]">
                  ${zoneDefs.length}
                </span>
                {p2pCount > 0 && (
                  <span className="bg-[#24f58c] px-1 py-0.5 font-pixel-title text-[5.5px] text-[#060812]">
                    P2P
                  </span>
                )}
              </div>

              <div className="mt-1.5 flex items-center justify-between border-t border-[#1e2c52] pt-1 font-pixel-ui text-[6.5px] text-[#b4c8eb]">
                <span>{unlocked ? 'ZOOM 3/4' : 'VER ZONA'}</span>
                <span style={{ color: zone.accentColor }}>▶</span>
              </div>
            </button>
          );
        })}

        {/* Bottom Floating Network Status & P2P Offers Trigger */}
        <div className="pointer-events-none absolute inset-x-2.5 bottom-2 z-30 flex items-center justify-between gap-2">
          <div className="pointer-events-auto flex items-center gap-2 border-2 border-[#243359] bg-[#060914]/92 px-2.5 py-1 font-pixel-ui text-[8px]">
            <span className="text-[#12d6f5]">
              ⚡ {metrics.totalMachinesOwned}/{metrics.maxTotalMachineSlots} MÁQ
            </span>
            <span className="text-[#2c3e6b]">|</span>
            <span className="text-[#ffe45e]">{metrics.activeSitesCount} SEDES</span>
          </div>

          <button
            id="map-open-p2p-btn"
            type="button"
            onClick={onOpenP2PDrawer}
            className="pixel-btn pointer-events-auto flex items-center gap-1 bg-[#113d2b] px-2.5 py-1.5 font-pixel-title text-[7px] text-[#a8ffd4]"
          >
            <span>P2P</span>
            <span className="bg-[#24f58c] px-1 text-[#060812]">{state.p2pListings.length}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
