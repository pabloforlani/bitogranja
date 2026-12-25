import React, { useCallback, useEffect, useRef, useState } from 'react';
import { MAP_ZONES_CATALOG, PROPERTIES_CATALOG } from '../../data/catalog';
import type { GameMetrics, GameState, MapZoneId } from '../../models/game';
import { formatUsd } from '../../utils/format';
import { DistrictOverviewMap } from '../map/DistrictOverviewMap';
import { DistrictZoomMap, type SelectedMapBuilding } from '../map/DistrictZoomMap';
import { PropertyActionSheet } from '../map/PropertyActionSheet';

interface MapTabProps {
  state: GameState;
  metrics: GameMetrics;
  onBuyProperty: (defId: string) => void;
  onRentProperty: (defId: string) => void;
  onAcceptP2PListing: (listingId: string) => void;
  onTogglePropertyRentOut: (ownedPropId: string) => void;
  onSellOwnedProperty: (ownedPropId: string) => void;
  onOpenInvestorRanking: () => void;
}

export const MapTab: React.FC<MapTabProps> = ({
  state,
  metrics,
  onBuyProperty,
  onRentProperty,
  onAcceptP2PListing,
  onTogglePropertyRentOut,
  onSellOwnedProperty,
  onOpenInvestorRanking,
}) => {
  const [activeDistrictId, setActiveDistrictId] = useState<MapZoneId | null>(null);
  const [zoomingZoneId, setZoomingZoneId] = useState<MapZoneId | null>(null);
  const [selectedBuilding, setSelectedBuilding] = useState<SelectedMapBuilding | null>(null);
  const [p2pDrawerOpen, setP2pDrawerOpen] = useState(false);
  const zoomTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (zoomTimeoutRef.current !== null) {
        window.clearTimeout(zoomTimeoutRef.current);
      }
    };
  }, []);

  const handleSelectDistrict = useCallback((zoneId: MapZoneId) => {
    setZoomingZoneId(zoneId);
    zoomTimeoutRef.current = window.setTimeout(() => {
      setActiveDistrictId(zoneId);
      setZoomingZoneId(null);
    }, 180);
  }, []);

  const handleBackToOverview = useCallback(() => {
    setSelectedBuilding(null);
    setActiveDistrictId(null);
  }, []);

  const activeZone = activeDistrictId
    ? MAP_ZONES_CATALOG.find((z) => z.id === activeDistrictId) ?? null
    : null;

  return (
    <div id="tab-view-map" className="relative flex flex-1 flex-col overflow-hidden bg-[#050814]">
      {/* Level 1: District Overview <-> Level 2: Aerial District Zoom */}
      {activeZone ? (
        <DistrictZoomMap
          zone={activeZone}
          state={state}
          metrics={metrics}
          onBackToOverview={handleBackToOverview}
          onSelectBuilding={setSelectedBuilding}
          onOpenInvestorRanking={onOpenInvestorRanking}
        />
      ) : (
        <DistrictOverviewMap
          state={state}
          metrics={metrics}
          zoomingZoneId={zoomingZoneId}
          onSelectDistrict={handleSelectDistrict}
          onOpenInvestorRanking={onOpenInvestorRanking}
          onOpenP2PDrawer={() => setP2pDrawerOpen(true)}
        />
      )}

      {/* Building Action Bottom Sheet */}
      <PropertyActionSheet
        selected={selectedBuilding}
        state={state}
        onClose={() => setSelectedBuilding(null)}
        onBuyProperty={onBuyProperty}
        onRentProperty={onRentProperty}
        onAcceptP2PListing={onAcceptP2PListing}
        onTogglePropertyRentOut={onTogglePropertyRentOut}
        onSellOwnedProperty={onSellOwnedProperty}
      />

      {/* Optional compact P2P Offers Drawer accessible from Map floating button */}
      {p2pDrawerOpen && (
        <div
          id="map-p2p-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Ofertas P2P entre jugadores"
          className="absolute inset-0 z-40 flex items-end justify-center bg-black/70"
          onClick={() => setP2pDrawerOpen(false)}
        >
          <div
            className="animate-sheet-up pixel-panel flex max-h-[75%] w-full flex-col overflow-hidden border-x-0 border-b-0 border-t-2 border-[#24f58c] bg-[#080f1e]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#243359] bg-[#0b1f17] px-3 py-2">
              <div>
                <h3 className="font-pixel-title text-[9px] text-[#24f58c]">
                  OFERTAS P2P ENTRE JUGADORES
                </h3>
                <p className="font-pixel-ui text-[8px] text-[#a8ffd4]">
                  Descuentos directos en Dólar Virtual
                </p>
              </div>
              <button
                type="button"
                onClick={() => setP2pDrawerOpen(false)}
                className="pixel-btn bg-[#381426] px-2 py-1 font-pixel-title text-[8px] text-[#ff99aa]"
              >
                X
              </button>
            </div>

            <div className="pixel-scroll flex-1 space-y-2 overflow-y-auto p-3">
              {state.p2pListings.map((listing) => {
                const def = PROPERTIES_CATALOG.find((p) => p.id === listing.defId);
                const zone = MAP_ZONES_CATALOG.find((z) => z.id === listing.zoneId);
                if (!def || !zone) return null;
                const unlocked = state.level >= zone.unlockLevel;
                const canAfford = unlocked && state.usd >= listing.priceUsd;

                return (
                  <div
                    key={listing.id}
                    className="flex items-center justify-between gap-2 border-2 border-[#243359] bg-[#0a1024] p-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <img
                        src={def.spritePath}
                        alt={def.name}
                        className="pixelated h-10 w-10 shrink-0 border border-[#243052] bg-[#060812]"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <span
                            className="px-1 py-0.5 font-pixel-title text-[6px]"
                            style={{
                              backgroundColor: `${zone.accentColor}22`,
                              color: zone.accentColor,
                            }}
                          >
                            {zone.shortName}
                          </span>
                          <span className="bg-[#24f58c] px-1 font-pixel-title text-[6px] text-[#060812]">
                            -{listing.discountPct}%
                          </span>
                        </div>
                        <div className="truncate font-pixel-ui text-[9px] text-[#e6f7ff]">
                          {def.name}
                        </div>
                        <div className="text-[7px] text-[#8da3cc]">
                          {listing.sellerName} · +{def.extraMachineSlots} máq
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onAcceptP2PListing(listing.id)}
                      className={`pixel-btn shrink-0 px-2 py-1.5 font-pixel-title text-[7px] ${
                        listing.listingType === 'buy'
                          ? 'bg-[#146e48] text-[#e6fff2]'
                          : 'bg-[#8c590a] text-[#fff7bd]'
                      }`}
                    >
                      {!unlocked
                        ? `NV.${zone.unlockLevel}`
                        : `${listing.listingType === 'buy' ? 'COMPRAR' : 'ALQ.'} ${formatUsd(listing.priceUsd, 0)}`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
