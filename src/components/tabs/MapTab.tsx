import React, { useState } from 'react';
import { MAP_ZONES_CATALOG, PROPERTIES_CATALOG } from '../../data/catalog';
import type { GameMetrics, GameState, MapZoneId } from '../../models/game';
import { formatUsd } from '../../utils/format';

interface MapTabProps {
  state: GameState;
  metrics: GameMetrics;
  onBuyProperty: (defId: string) => void;
  onRentProperty: (defId: string) => void;
  onAcceptP2PListing: (listingId: string) => void;
  onTogglePropertyRentOut: (ownedPropId: string) => void;
  onSellOwnedProperty: (ownedPropId: string) => void;
}

export const MapTab: React.FC<MapTabProps> = ({
  state,
  metrics,
  onBuyProperty,
  onRentProperty,
  onAcceptP2PListing,
  onTogglePropertyRentOut,
  onSellOwnedProperty,
}) => {
  const [selectedZoneId, setSelectedZoneId] = useState<MapZoneId>('suburbio_inicial');
  const [subView, setSubView] = useState<'zone' | 'p2p' | 'portfolio'>('zone');

  const selectedZone =
    MAP_ZONES_CATALOG.find((z) => z.id === selectedZoneId) ?? MAP_ZONES_CATALOG[0];
  const zoneUnlocked = state.level >= selectedZone.unlockLevel;
  const zoneProperties = PROPERTIES_CATALOG.filter((p) => p.zoneId === selectedZone.id);

  return (
    <div id="tab-view-map" className="flex flex-1 flex-col overflow-hidden bg-[#070a16]">
      {/* Interactive 16-Bit Overworld City Map with 4 Clickable Zones */}
      <div className="relative h-[175px] w-full shrink-0 overflow-hidden border-b-2 border-[#2c3e6b] bg-[#04060f]">
        <img
          src="./assets/ui/city_map.png"
          alt="Mapa interactivo de las 4 zonas inmobiliarias"
          className="pixelated h-full w-full object-cover"
        />
        <div className="pointer-events-none absolute inset-0 bg-[#060812]/25" />

        {/* 4 Zone Interactive Pins */}
        {MAP_ZONES_CATALOG.map((zone) => {
          const unlocked = state.level >= zone.unlockLevel;
          const isSelected = selectedZoneId === zone.id;
          const ownedInZone = state.ownedProperties.filter((p) => p.zoneId === zone.id).length;
          const rentedInZone = state.rentedProperties.filter((p) => p.zoneId === zone.id).length;
          const totalInZone = ownedInZone + rentedInZone;

          return (
            <button
              key={zone.id}
              id={`map-pin-${zone.id}`}
              type="button"
              onClick={() => {
                setSelectedZoneId(zone.id);
                setSubView('zone');
              }}
              style={{
                left: `${zone.pinX}%`,
                top: `${zone.pinY}%`,
                borderColor: isSelected ? '#ffffff' : unlocked ? zone.accentColor : '#4f5d7a',
              }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 border-2 px-2 py-1 text-center shadow-[0_4px_12px_rgba(0,0,0,0.85)] transition-transform cursor-pointer ${
                isSelected ? 'z-30 scale-110 bg-[#142042]/95' : 'z-20 bg-[#070b18]/90 hover:scale-105'
              }`}
            >
              <div
                className="font-pixel-title text-[7px] leading-none whitespace-nowrap"
                style={{ color: unlocked ? zone.accentColor : '#8da3cc' }}
              >
                {unlocked ? zone.shortName : `🔒 NV.${zone.unlockLevel}`}
              </div>
              {totalInZone > 0 && (
                <div className="mt-0.5 font-pixel-ui text-[7px] text-[#ffe45e]">
                  {totalInZone} INM.
                </div>
              )}
            </button>
          );
        })}

        {/* Summary overlay bottom-left */}
        <div className="pointer-events-none absolute bottom-1.5 left-2 z-20 border border-[#243052] bg-[#060812]/88 px-2 py-0.5 font-pixel-ui text-[8px] text-[#99f6ff]">
          RED: {metrics.totalMachinesOwned}/{metrics.maxTotalMachineSlots} MÁQ · {metrics.activeSitesCount} SEDES
        </div>
      </div>

      {/* Sub-navigation: Zona Seleccionada · Mercado P2P · Mis Inmuebles */}
      <div className="grid grid-cols-3 border-b-2 border-[#243052] bg-[#080c1a]">
        <button
          id="map-subtab-zone"
          type="button"
          onClick={() => setSubView('zone')}
          className={`border-r border-[#243052] py-2 font-pixel-ui text-[9px] cursor-pointer ${
            subView === 'zone'
              ? 'bg-[#12263d] text-[#99f6ff] shadow-[inset_0_-3px_0_#12d6f5]'
              : 'text-[#8da3cc]'
          }`}
        >
          ZONA ACTUAL
        </button>
        <button
          id="map-subtab-p2p"
          type="button"
          onClick={() => setSubView('p2p')}
          className={`border-r border-[#243052] py-2 font-pixel-ui text-[9px] cursor-pointer ${
            subView === 'p2p'
              ? 'bg-[#112920] text-[#24f58c] shadow-[inset_0_-3px_0_#24f58c]'
              : 'text-[#8da3cc]'
          }`}
        >
          JUGADORES P2P
        </button>
        <button
          id="map-subtab-portfolio"
          type="button"
          onClick={() => setSubView('portfolio')}
          className={`py-2 font-pixel-ui text-[9px] cursor-pointer ${
            subView === 'portfolio'
              ? 'bg-[#2b200d] text-[#ffe45e] shadow-[inset_0_-3px_0_#f5aa14]'
              : 'text-[#8da3cc]'
          }`}
        >
          MIS INM. ({state.ownedProperties.length + state.rentedProperties.length})
        </button>
      </div>

      {/* Scrollable Content */}
      <div className="pixel-scroll flex-1 space-y-2.5 overflow-y-auto p-3">
        {/* VIEW A: SELECTED ZONE PROS/CONS & REAL ESTATE CATALOG */}
        {subView === 'zone' && (
          <>
            <div
              className="border-2 bg-[#0a1024] p-2.5"
              style={{ borderColor: selectedZone.accentColor }}
            >
              <div className="flex items-center justify-between gap-2">
                <h2
                  className="font-pixel-title text-[10px]"
                  style={{ color: selectedZone.accentColor }}
                >
                  {selectedZone.name}
                </h2>
                <span
                  className={`px-1.5 py-0.5 font-pixel-title text-[7px] ${
                    zoneUnlocked
                      ? 'bg-[#24f58c]/20 text-[#24f58c]'
                      : 'bg-[#ff3355]/25 text-[#ff99aa]'
                  }`}
                >
                  {zoneUnlocked ? 'DESBLOQUEADA' : `REQUIERE NIVEL ${selectedZone.unlockLevel}`}
                </span>
              </div>

              <div className="mt-2 grid grid-cols-2 gap-2 text-[8px]">
                <div className="border border-[#1c4030] bg-[#071a12] p-1.5">
                  <div className="font-pixel-title text-[7px] text-[#24f58c]">PROS</div>
                  <ul className="mt-1 space-y-0.5 text-[#c2ffe0]">
                    {selectedZone.pros.map((pro, idx) => (
                      <li key={idx}>+ {pro}</li>
                    ))}
                  </ul>
                </div>
                <div className="border border-[#471c28] bg-[#1a080e] p-1.5">
                  <div className="font-pixel-title text-[7px] text-[#ff6677]">CONTRAS</div>
                  <ul className="mt-1 space-y-0.5 text-[#ffd1d9]">
                    {selectedZone.contras.map((con, idx) => (
                      <li key={idx}>- {con}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {zoneProperties.map((prop) => {
                const canBuy = zoneUnlocked && state.usd >= prop.buyCostUsd;
                const canRent = zoneUnlocked && state.usd >= prop.rentCostUsd;
                const kindBadge =
                  prop.kind === 'casa'
                    ? 'CASA'
                    : prop.kind === 'local'
                      ? 'LOCAL'
                      : 'DEPÓSITO';

                return (
                  <div
                    key={prop.id}
                    className={`border-2 p-2.5 ${
                      zoneUnlocked
                        ? 'border-[#243359] bg-[#0a0f22]'
                        : 'border-[#1a223d] bg-[#070a17] opacity-75'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="bg-[#1b294d] px-1.5 py-0.5 font-pixel-title text-[7px] text-[#99f6ff]">
                          {kindBadge}
                        </span>
                        <span className="truncate font-pixel-ui text-[10px] text-[#ffe45e]">
                          {prop.name}
                        </span>
                      </div>
                      <span className="shrink-0 bg-[#123828] px-1.5 py-0.5 font-pixel-ui text-[8px] text-[#24f58c]">
                        +{prop.extraMachineSlots} MÁQ
                      </span>
                    </div>

                    <p className="mt-1 text-[8px] text-[#9cb0d4]">{prop.description}</p>
                    <p className="mt-0.5 text-[8px] text-[#8da3cc]">
                      Renta si lo alquilás a jugadores:{' '}
                      <strong className="text-[#24f58c]">
                        +{formatUsd(prop.p2pDailyRentIncomeUsd, 0)}/día
                      </strong>
                    </p>

                    {zoneUnlocked ? (
                      <div className="mt-2 grid grid-cols-2 gap-1.5">
                        <button
                          id={`rent-prop-${prop.id}`}
                          type="button"
                          disabled={!canRent}
                          onClick={() => onRentProperty(prop.id)}
                          className="pixel-btn bg-[#7a4f0a] py-1.5 font-pixel-ui text-[8px] text-[#fff7bd]"
                        >
                          ALQUILAR · {formatUsd(prop.rentCostUsd, 0)}/30d
                        </button>
                        <button
                          id={`buy-prop-${prop.id}`}
                          type="button"
                          disabled={!canBuy}
                          onClick={() => onBuyProperty(prop.id)}
                          className="pixel-btn bg-[#146e48] py-1.5 font-pixel-ui text-[8px] text-[#e6fff2]"
                        >
                          COMPRAR · {formatUsd(prop.buyCostUsd, 0)}
                        </button>
                      </div>
                    ) : (
                      <div className="mt-2 border border-[#243052] bg-[#060812] px-2 py-1 font-pixel-ui text-[8px] text-[#f5aa14]">
                        DESBLOQUEÁ {selectedZone.name.toUpperCase()} EN NIVEL {selectedZone.unlockLevel}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* VIEW B: P2P PLAYER-TO-PLAYER REAL ESTATE MARKET */}
        {subView === 'p2p' && (
          <div className="space-y-2">
            <div className="border border-[#24f58c]/40 bg-[#081f16] p-2 text-[8px] text-[#a8ffd4]">
              Ofertas publicadas por otros jugadores con descuento en depósitos, locales y casas.
            </div>

            {state.p2pListings.map((listing) => {
              const def = PROPERTIES_CATALOG.find((p) => p.id === listing.defId);
              const zone = MAP_ZONES_CATALOG.find((z) => z.id === listing.zoneId);
              if (!def || !zone) return null;
              const unlocked = state.level >= zone.unlockLevel;
              const canAfford = unlocked && state.usd >= listing.priceUsd;

              return (
                <div
                  key={listing.id}
                  className="border-2 border-[#243359] bg-[#0a0f22] p-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="px-1 py-0.5 font-pixel-title text-[6px]"
                          style={{
                            backgroundColor: `${zone.accentColor}22`,
                            color: zone.accentColor,
                          }}
                        >
                          {zone.shortName}
                        </span>
                        <span className="truncate font-pixel-ui text-[10px] text-[#e6f7ff]">
                          {def.name}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[8px] text-[#8da3cc]">
                        Jugador: <strong className="text-[#99f6ff]">{listing.sellerName}</strong> · +
                        {def.extraMachineSlots} máq.
                      </div>
                    </div>

                    <span className="shrink-0 bg-[#24f58c] px-1.5 py-0.5 font-pixel-title text-[7px] text-[#060812]">
                      -{listing.discountPct}%
                    </span>
                  </div>

                  <button
                    id={`p2p-deal-${listing.id}`}
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onAcceptP2PListing(listing.id)}
                    className={`pixel-btn mt-2 w-full py-1.5 font-pixel-ui text-[9px] ${
                      listing.listingType === 'buy'
                        ? 'bg-[#146e48] text-[#e6fff2]'
                        : 'bg-[#7a4f0a] text-[#fff7bd]'
                    }`}
                  >
                    {!unlocked
                      ? `REQUIERE NIVEL ${zone.unlockLevel}`
                      : listing.listingType === 'buy'
                        ? `COMPRAR P2P · ${formatUsd(listing.priceUsd, 0)}`
                        : `ALQUILAR P2P (30d) · ${formatUsd(listing.priceUsd, 0)}`}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* VIEW C: MY OWNED & RENTED PROPERTIES PORTFOLIO */}
        {subView === 'portfolio' && (
          <div className="space-y-2.5">
            <div className="border border-[#243359] bg-[#080c1a] p-2 text-[8px] text-[#99f6ff]">
              Tus inmuebles propios pueden usarse para <strong>minar</strong> o <strong>alquilarse a otros jugadores</strong> para cobrar renta diaria en USD.
            </div>

            {state.ownedProperties.length === 0 && state.rentedProperties.length === 0 ? (
              <div className="border border-dashed border-[#2c3e6b] bg-[#080b18] p-4 text-center font-pixel-ui text-[9px] text-[#5f75a6]">
                Todavía solo tenés tu sede inicial (10 máquinas). Comprá o alquilá inmuebles en una zona del Mapa.
              </div>
            ) : (
              <>
                {state.ownedProperties.map((prop) => {
                  const def = PROPERTIES_CATALOG.find((p) => p.id === prop.defId);
                  const zone = MAP_ZONES_CATALOG.find((z) => z.id === prop.zoneId);
                  if (!def || !zone) return null;
                  const saleValue = Math.round(def.buyCostUsd * 0.85);

                  return (
                    <div
                      key={prop.id}
                      className="border-2 border-[#2d3e6e] bg-[#0a1024] p-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="font-pixel-ui text-[10px] text-[#ffe45e]">{def.name}</div>
                          <div className="text-[8px] text-[#8da3cc]">
                            {zone.name} · +{def.extraMachineSlots} slots
                          </div>
                        </div>
                        <span
                          className={`px-1.5 py-0.5 font-pixel-title text-[7px] ${
                            prop.usage === 'mining'
                              ? 'bg-[#12d6f5]/20 text-[#12d6f5]'
                              : 'bg-[#24f58c]/20 text-[#24f58c]'
                          }`}
                        >
                          {prop.usage === 'mining'
                            ? 'MINANDO'
                            : `ALQUILADO (+${formatUsd(def.p2pDailyRentIncomeUsd, 0)}/d)`}
                        </span>
                      </div>

                      {prop.tenantName && (
                        <div className="mt-1 text-[8px] text-[#a8ffd4]">
                          Inquilino jugador: {prop.tenantName}
                        </div>
                      )}

                      <div className="mt-2 grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => onTogglePropertyRentOut(prop.id)}
                          className="pixel-btn bg-[#1f3466] py-1.5 font-pixel-ui text-[8px] text-[#99f6ff]"
                        >
                          {prop.usage === 'mining' ? 'ALQUILAR A JUGADOR' : 'USAR PARA MINAR'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onSellOwnedProperty(prop.id)}
                          className="pixel-btn bg-[#4d1828] py-1.5 font-pixel-ui text-[8px] text-[#ff99aa]"
                        >
                          VENDER (+{formatUsd(saleValue, 0)})
                        </button>
                      </div>
                    </div>
                  );
                })}

                {state.rentedProperties.map((rent) => {
                  const def = PROPERTIES_CATALOG.find((p) => p.id === rent.defId);
                  const zone = MAP_ZONES_CATALOG.find((z) => z.id === rent.zoneId);
                  if (!def || !zone) return null;

                  return (
                    <div
                      key={rent.id}
                      className="border-2 border-[#594014] bg-[#1a1308] p-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-pixel-ui text-[10px] text-[#ffe45e]">
                            {def.name} (ALQUILADO)
                          </div>
                          <div className="text-[8px] text-[#b8c4db]">
                            {zone.name} · Propietario: {rent.landlordName}
                          </div>
                        </div>
                        <span className="font-pixel-title text-[8px] text-[#ffe45e]">
                          {rent.daysRemaining}d · {formatUsd(rent.monthlyRentUsd, 0)}/m
                        </span>
                      </div>
                    </div>
                  );
                })}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
