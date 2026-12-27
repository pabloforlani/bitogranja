import React from 'react';
import { BASE_SITE_MACHINE_SLOTS } from '../../data/catalog';
import type { GameState } from '../../models/game';
import { formatUsd } from '../../utils/format';
import type { SelectedMapBuilding } from './DistrictZoomMap';

interface PropertyActionSheetProps {
  selected: SelectedMapBuilding | null;
  state: GameState;
  onClose: () => void;
  onBuyProperty: (defId: string) => void;
  onRentProperty: (defId: string) => void;
  onAcceptP2PListing: (listingId: string) => void;
  onTogglePropertyRentOut: (ownedPropId: string) => void;
  onSellOwnedProperty: (ownedPropId: string) => void;
}

export const PropertyActionSheet: React.FC<PropertyActionSheetProps> = ({
  selected,
  state,
  onClose,
  onBuyProperty,
  onRentProperty,
  onAcceptP2PListing,
  onTogglePropertyRentOut,
  onSellOwnedProperty,
}) => {
  if (!selected) return null;

  const { zone } = selected;

  // Case 1: Starter HQ compact card
  if (selected.kind === 'starter_hq') {
    return (
      <div
        id="property-action-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Sede Base de Minado"
        className="absolute inset-0 z-40 flex items-end justify-center bg-black/65"
        onClick={onClose}
      >
        <div
          className="animate-sheet-up pixel-panel w-full border-x-0 border-b-0 border-t-2 border-[#12d6f5] bg-[#090f22] p-3.5"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="pseudo3d-pad flex h-16 w-16 items-center justify-center border-2 border-[#12d6f5] p-1">
                <img
                  src="./assets/map/bldg_sede_inicial.png"
                  alt="Sede Inicial"
                  className="pixelated pseudo3d-sprite h-14 w-14"
                />
              </div>
              <div>
                <span className="bg-[#12d6f5]/20 px-1.5 py-0.5 font-pixel-title text-[7px] text-[#99f6ff]">
                  ⚡ CONECTADO A LA RED MINERA
                </span>
                <h3 className="mt-1 font-pixel-title text-[10px] text-[#ffe45e]">
                  SEDE INICIAL (TU BASE)
                </h3>
                <p className="mt-0.5 font-pixel-ui text-[8px] text-[#8da3cc]">
                  {zone.name} · Propiedad fundacional permanente
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="pixel-btn bg-[#381426] px-2 py-1 font-pixel-title text-[8px] text-[#ff99aa]"
            >
              X
            </button>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-1.5 text-center font-pixel-ui text-[8px]">
            <div className="border border-[#243359] bg-[#060a17] p-1.5">
              <div className="text-[#8da3cc]">CAPACIDAD</div>
              <div className="mt-0.5 font-pixel-title text-[9px] text-[#24f58c]">
                {BASE_SITE_MACHINE_SLOTS} MÁQ
              </div>
            </div>
            <div className="border border-[#243359] bg-[#060a17] p-1.5">
              <div className="text-[#8da3cc]">ENERGÍA</div>
              <div className="mt-0.5 font-pixel-title text-[9px] text-[#ffe45e]">100% BASE</div>
            </div>
            <div className="border border-[#243359] bg-[#060a17] p-1.5">
              <div className="text-[#8da3cc]">ESTADO</div>
              <div className="mt-0.5 font-pixel-title text-[9px] text-[#12d6f5]">ACTIVA</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Case 2: District Building (Casa / Local / Depósito)
  const prop = selected.propertyDef;
  if (!prop) return null;

  const zoneUnlocked = state.level >= zone.unlockLevel;
  const ownedInstances = state.ownedProperties.filter((p) => p.defId === prop.id);
  const rentedInstances = state.rentedProperties.filter((r) => r.defId === prop.id);
  const p2pOffer = state.p2pListings.find((l) => l.defId === prop.id);

  const canBuy = zoneUnlocked && state.usd >= prop.buyCostUsd;
  const canRent = zoneUnlocked && state.usd >= prop.rentCostUsd;
  const canAcceptP2P = Boolean(p2pOffer && zoneUnlocked && state.usd >= p2pOffer.priceUsd);

  const hasMining = ownedInstances.some((p) => p.usage === 'mining');
  const hasRented =
    ownedInstances.some((p) => p.usage === 'rented_out') || rentedInstances.length > 0;

  const statusMeta = !zoneUnlocked
    ? { label: `🔒 BLOQUEADO (NV.${zone.unlockLevel})`, color: '#ff99aa', border: '#4f5d7a' }
    : hasMining
      ? { label: '⚡ CONECTADO A LA RED MINERA', color: '#99f6ff', border: '#12d6f5' }
      : hasRented
        ? { label: '🔑 ALQUILADO', color: '#ffe45e', border: '#f5aa14' }
        : { label: '$ EN VENTA / ALQUILER', color: '#a8ffd4', border: '#24f58c' };

  const kindLabel =
    prop.kind === 'casa' ? 'CASA' : prop.kind === 'local' ? 'LOCAL' : 'DEPÓSITO';
  const saleValue = Math.round(prop.buyCostUsd * 0.85);

  return (
    <div
      id="property-action-sheet"
      role="dialog"
      aria-modal="true"
      aria-label={`Detalles de ${prop.name}`}
      className="absolute inset-0 z-40 flex items-end justify-center bg-black/65"
      onClick={onClose}
    >
      <div
        className="animate-sheet-up pixel-panel pixel-scroll max-h-[82%] w-full overflow-y-auto border-x-0 border-b-0 border-t-2 bg-[#090f22] p-3.5"
        style={{ borderTopColor: statusMeta.border }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Building Header with Pixel Art Thumbnail */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="pseudo3d-pad flex h-16 w-16 shrink-0 items-center justify-center border-2 p-1"
              style={{ borderColor: statusMeta.border }}
            >
              <img
                src={prop.spritePath}
                alt={prop.name}
                className="pixelated pseudo3d-sprite h-14 w-14"
              />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1">
                <span className="bg-[#1b294d] px-1.5 py-0.5 font-pixel-title text-[6px] text-[#99f6ff]">
                  {kindLabel}
                </span>
                <span
                  className="px-1.5 py-0.5 font-pixel-title text-[6px]"
                  style={{
                    backgroundColor: `${statusMeta.border}22`,
                    color: statusMeta.color,
                  }}
                >
                  {statusMeta.label}
                </span>
              </div>
              <h3 className="mt-1 truncate font-pixel-title text-[10px] text-[#ffe45e]">
                {prop.name}
              </h3>
              <p className="mt-0.5 font-pixel-ui text-[8px] leading-snug text-[#9cb0d4]">
                {prop.description}
              </p>
            </div>
          </div>

          <button
            id="close-property-sheet-btn"
            type="button"
            onClick={onClose}
            className="pixel-btn shrink-0 bg-[#381426] px-2 py-1 font-pixel-title text-[8px] text-[#ff99aa]"
          >
            X
          </button>
        </div>

        {/* 3 Key Metrics Grid: Capacity, Energy, Price/Income */}
        <div className="mt-3 grid grid-cols-3 gap-1.5 text-center font-pixel-ui text-[8px]">
          <div className="border border-[#243359] bg-[#060a17] p-1.5">
            <div className="text-[#8da3cc]">CAPACIDAD</div>
            <div className="mt-0.5 font-pixel-title text-[9px] text-[#24f58c]">
              +{prop.extraMachineSlots} MÁQ
            </div>
          </div>
          <div className="border border-[#243359] bg-[#060a17] p-1.5">
            <div className="text-[#8da3cc]">ENERGÍA</div>
            <div className="mt-0.5 font-pixel-title text-[9px] text-[#99f6ff]">
              {prop.energyCapacityKw} kW
            </div>
            <div className="text-[7px] text-[#8da3cc]">
              Luz {Math.round(zone.powerCostMultiplier * 100)}%
            </div>
          </div>
          <div className="border border-[#243359] bg-[#060a17] p-1.5">
            <div className="text-[#8da3cc]">RENTA P2P</div>
            <div className="mt-0.5 font-pixel-title text-[9px] text-[#ffe45e]">
              +{formatUsd(prop.p2pDailyRentIncomeUsd, 0)}/d
            </div>
          </div>
        </div>

        {/* Special P2P Offer Banner if available on this lot */}
        {p2pOffer && zoneUnlocked && (
          <div className="mt-2.5 flex items-center justify-between gap-2 border-2 border-[#24f58c] bg-[#082417] px-2.5 py-2">
            <div className="min-w-0 font-pixel-ui text-[8px]">
              <div className="font-pixel-title text-[7px] text-[#24f58c]">
                OFERTA JUGADOR (-{p2pOffer.discountPct}%)
              </div>
              <div className="truncate text-[#d9ffe9]">
                De {p2pOffer.sellerName} ·{' '}
                {p2pOffer.listingType === 'buy' ? 'Compra directa' : 'Alquiler 30d'}
              </div>
            </div>
            <button
              id={`sheet-p2p-${p2pOffer.id}`}
              type="button"
              disabled={!canAcceptP2P}
              onClick={() => onAcceptP2PListing(p2pOffer.id)}
              className="pixel-btn shrink-0 bg-[#24f58c] px-2.5 py-1.5 font-pixel-title text-[7px] text-[#060812]"
            >
              {p2pOffer.listingType === 'buy' ? 'COMPRAR' : 'ALQUILAR'}{' '}
              {formatUsd(p2pOffer.priceUsd, 0)}
            </button>
          </div>
        )}

        {/* Primary Action Buttons: Buy / Rent in Virtual USD */}
        {zoneUnlocked ? (
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <button
              id={`sheet-buy-${prop.id}`}
              type="button"
              disabled={!canBuy}
              onClick={() => onBuyProperty(prop.id)}
              className="pixel-btn bg-[#146e48] py-2 font-pixel-title text-[8px] text-[#e6fff2]"
            >
              COMPRAR · {formatUsd(prop.buyCostUsd, 0)}
            </button>
            <button
              id={`sheet-rent-${prop.id}`}
              type="button"
              disabled={!canRent}
              onClick={() => onRentProperty(prop.id)}
              className="pixel-btn bg-[#8c590a] py-2 font-pixel-title text-[8px] text-[#fff7bd]"
            >
              ALQUILAR · {formatUsd(prop.rentCostUsd, 0)}
            </button>
          </div>
        ) : (
          <div className="mt-2.5 border border-[#f5aa14]/60 bg-[#241905] px-2.5 py-2 text-center font-pixel-ui text-[8px] text-[#ffe45e]">
            Subí a Nivel {zone.unlockLevel} en tu Granja para habilitar compras y alquileres en{' '}
            {zone.name}.
          </div>
        )}

        {/* Manage Owned / Rented Units on this Lot */}
        {(ownedInstances.length > 0 || rentedInstances.length > 0) && (
          <div className="mt-3 space-y-1.5 border-t border-[#243359] pt-2.5">
            <div className="font-pixel-title text-[7px] text-[#99f6ff]">
              GESTIONAR TUS UNIDADES ({ownedInstances.length + rentedInstances.length})
            </div>

            {ownedInstances.map((inst, idx) => (
              <div
                key={inst.id}
                className="border border-[#2c3e6b] bg-[#070c1c] p-2 font-pixel-ui text-[8px]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[#e6f7ff]">
                    Unidad Propia #{idx + 1} ·{' '}
                    <strong
                      className={
                        inst.usage === 'mining' ? 'text-[#12d6f5]' : 'text-[#ffe45e]'
                      }
                    >
                      {inst.usage === 'mining'
                        ? 'RED MINERA'
                        : `ALQUILADO (${inst.tenantName ?? 'Jugador'})`}
                    </strong>
                  </span>
                </div>
                <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onTogglePropertyRentOut(inst.id)}
                    className="pixel-btn bg-[#1f3466] py-1 text-[8px] text-[#99f6ff]"
                  >
                    {inst.usage === 'mining' ? 'ALQUILAR A JUGADOR' : 'CONECTAR A RED'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSellOwnedProperty(inst.id)}
                    className="pixel-btn bg-[#4d1828] py-1 text-[8px] text-[#ff99aa]"
                  >
                    VENDER (+{formatUsd(saleValue, 0)})
                  </button>
                </div>
              </div>
            ))}

            {rentedInstances.map((rent, idx) => (
              <div
                key={rent.id}
                className="flex items-center justify-between border border-[#594014] bg-[#1a1308] px-2 py-1.5 font-pixel-ui text-[8px]"
              >
                <span className="text-[#ffe45e]">
                  Contrato #{idx + 1} · {rent.landlordName}
                </span>
                <span className="text-[#d9c79e]">
                  {rent.daysRemaining}d · {formatUsd(rent.monthlyRentUsd, 0)}/m
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
