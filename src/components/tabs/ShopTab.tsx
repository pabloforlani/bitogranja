import React, { useState } from 'react';
import {
  AUTOPAY_POWER_PACKAGE,
  COSMETICS_CATALOG,
  GEM_MINI_PACKAGES,
  getOfflineUpgradePackage,
  MAX_OFFLINE_HOURS_LEVEL,
  REMOVE_ADS_PACKAGE,
  ROOM_SKINS_CATALOG,
} from '../../data/catalog';
import type { GameMetrics, GameState } from '../../models/game';
import { formatUsd } from '../../utils/format';

interface ShopTabProps {
  state: GameState;
  metrics: GameMetrics;
  purchasingSku: string | null;
  onPurchaseIap: (sku: string) => void;
  onToggleAutoPayPower: () => void;
  onBuyOrEquipSkin: (skinId: string | null) => void;
  onBuyOrToggleCosmetic: (id: string, payWith: 'gems' | 'usd') => void;
}

export const ShopTab: React.FC<ShopTabProps> = ({
  state,
  metrics,
  purchasingSku,
  onPurchaseIap,
  onToggleAutoPayPower,
  onBuyOrEquipSkin,
  onBuyOrToggleCosmetic,
}) => {
  const [section, setSection] = useState<'billing' | 'skins' | 'cosmetics'>('billing');

  const offlineAtMax = state.offlineHoursLevel >= MAX_OFFLINE_HOURS_LEVEL;
  const nextOfflinePkg = getOfflineUpgradePackage(state.offlineHoursLevel);

  return (
    <div id="tab-view-shop" className="flex flex-1 flex-col overflow-hidden bg-[#070a16]">
      {/* Shop Header */}
      <div className="border-b-2 border-[#2c3e6b] bg-[#141009] px-3 py-2.5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-pixel-title text-[10px] text-[#ffe45e]">
              TIENDA · GOOGLE PLAY BILLING
            </h2>
            <p className="mt-0.5 font-pixel-ui text-[8px] text-[#d9c79e]">
              Mejoras permanentes en USD real, Gemas Neón y Skins temáticas
            </p>
          </div>
          <span className="flex items-center gap-1 border border-[#12d6f5]/50 bg-[#081524] px-2 py-1 font-pixel-ui text-[9px] text-[#99f6ff]">
            <img src="./assets/icons/shop_gem.png" alt="" className="pixelated h-3.5 w-3.5" />
            {state.neonGems}
          </span>
        </div>
      </div>

      {/* Sub-tabs: Play Billing (3 Core Options + Gems) | Skins | Decorar */}
      <div className="grid grid-cols-3 border-b-2 border-[#243052] bg-[#080c1a]">
        <button
          id="shop-subtab-billing"
          type="button"
          onClick={() => setSection('billing')}
          className={`border-r border-[#243052] py-2 font-pixel-ui text-[9px] cursor-pointer ${
            section === 'billing'
              ? 'bg-[#2b200d] text-[#ffe45e] shadow-[inset_0_-3px_0_#f5aa14]'
              : 'text-[#8da3cc]'
          }`}
        >
          PLAY BILLING
        </button>
        <button
          id="shop-subtab-skins"
          type="button"
          onClick={() => setSection('skins')}
          className={`border-r border-[#243052] py-2 font-pixel-ui text-[9px] cursor-pointer ${
            section === 'skins'
              ? 'bg-[#361947] text-[#ffabf0] shadow-[inset_0_-3px_0_#ff33c4]'
              : 'text-[#8da3cc]'
          }`}
        >
          SKINS (GEM)
        </button>
        <button
          id="shop-subtab-cosmetics"
          type="button"
          onClick={() => setSection('cosmetics')}
          className={`py-2 font-pixel-ui text-[9px] cursor-pointer ${
            section === 'cosmetics'
              ? 'bg-[#0e324a] text-[#99f6ff] shadow-[inset_0_-3px_0_#12d6f5]'
              : 'text-[#8da3cc]'
          }`}
        >
          DECORAR
        </button>
      </div>

      {/* Scrollable Store Body */}
      <div className="pixel-scroll flex-1 space-y-3 overflow-y-auto p-3">
        {section === 'billing' && (
          <>
            {/* OPTION A: REMOVE FORCED ADS PASS */}
            <div className="border-2 border-[#f5aa14] bg-[#1a1307] p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-block bg-[#f5aa14] px-1.5 py-0.5 font-pixel-title text-[7px] text-[#060812]">
                    A · SIN PUBLICIDAD FORZADA
                  </span>
                  <h3 className="mt-1.5 font-pixel-title text-[10px] text-[#ffe45e]">
                    {REMOVE_ADS_PACKAGE.name}
                  </h3>
                  <p className="mt-1 font-pixel-ui text-[8px] leading-relaxed text-[#d9c79e]">
                    {REMOVE_ADS_PACKAGE.description}
                  </p>
                </div>
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#4d3910] pt-2">
                <span className="font-pixel-ui text-[8px] text-[#99f6ff]">
                  Bonus: +{REMOVE_ADS_PACKAGE.rewardGems} Gemas · Videos opcionales activos
                </span>
                {state.adsRemoved ? (
                  <span className="bg-[#24f58c]/20 px-2.5 py-1 font-pixel-title text-[8px] text-[#24f58c]">
                    ✓ ADQUIRIDO
                  </span>
                ) : (
                  <button
                    id="shop-buy-remove-ads"
                    type="button"
                    disabled={purchasingSku !== null}
                    onClick={() => onPurchaseIap(REMOVE_ADS_PACKAGE.sku)}
                    className="pixel-btn shrink-0 bg-[#f5aa14] px-3 py-1.5 font-pixel-title text-[8px] text-[#060812]"
                  >
                    {purchasingSku === REMOVE_ADS_PACKAGE.sku
                      ? 'PROCESANDO...'
                      : REMOVE_ADS_PACKAGE.priceLabel}
                  </button>
                )}
              </div>
            </div>

            {/* OPTION B: AUTOMATIC ELECTRICITY BILL DEBIT (VIRTUAL USD) */}
            <div className="border-2 border-[#24f58c] bg-[#081c14] p-3">
              <span className="inline-block bg-[#24f58c] px-1.5 py-0.5 font-pixel-title text-[7px] text-[#060812]">
                B · AUTOMATIZACIÓN DE LUZ
              </span>
              <h3 className="mt-1.5 font-pixel-title text-[10px] text-[#a8ffd4]">
                {AUTOPAY_POWER_PACKAGE.name}
              </h3>
              <p className="mt-1 font-pixel-ui text-[8px] leading-relaxed text-[#c2ffe0]">
                {AUTOPAY_POWER_PACKAGE.description}
              </p>

              <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#1c4a35] pt-2">
                <span className="font-pixel-ui text-[8px] text-[#99f6ff]">
                  {state.autoPayPowerUnlocked
                    ? state.autoPayPowerEnabled
                      ? 'Estado: ACTIVO (usa USD virtual)'
                      : 'Estado: PAUSADO'
                    : `Incluye +${AUTOPAY_POWER_PACKAGE.rewardGems} Gemas`}
                </span>
                {state.autoPayPowerUnlocked ? (
                  <button
                    id="toggle-autopay-btn"
                    type="button"
                    onClick={onToggleAutoPayPower}
                    className={`pixel-btn px-3 py-1.5 font-pixel-title text-[8px] ${
                      state.autoPayPowerEnabled
                        ? 'bg-[#24f58c] text-[#060812]'
                        : 'bg-[#243359] text-[#e6f7ff]'
                    }`}
                  >
                    {state.autoPayPowerEnabled ? 'ACTIVO (ON)' : 'APAGADO (OFF)'}
                  </button>
                ) : (
                  <button
                    id="shop-buy-autopay"
                    type="button"
                    disabled={purchasingSku !== null}
                    onClick={() => onPurchaseIap(AUTOPAY_POWER_PACKAGE.sku)}
                    className="pixel-btn shrink-0 bg-[#24f58c] px-3 py-1.5 font-pixel-title text-[8px] text-[#060812]"
                  >
                    {purchasingSku === AUTOPAY_POWER_PACKAGE.sku
                      ? 'PROCESANDO...'
                      : AUTOPAY_POWER_PACKAGE.priceLabel}
                  </button>
                )}
              </div>
            </div>

            {/* OPTION C: TIERED +1H OFFLINE MINING UPGRADE */}
            <div className="border-2 border-[#12d6f5] bg-[#071626] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-block bg-[#12d6f5] px-1.5 py-0.5 font-pixel-title text-[7px] text-[#060812]">
                  C · MINADO OFFLINE ESCALONADO
                </span>
                <span className="font-pixel-title text-[8px] text-[#ffe45e]">
                  ACTUAL: {metrics.offlineHoursCap}H / 24H
                </span>
              </div>

              <h3 className="mt-1.5 font-pixel-title text-[10px] text-[#99f6ff]">
                {offlineAtMax ? 'Límite Offline al Máximo (24h)' : nextOfflinePkg.name}
              </h3>
              <p className="mt-1 font-pixel-ui text-[8px] leading-relaxed text-[#cdeeff]">
                {offlineAtMax
                  ? 'Alcanzaste el tope máximo de 24 horas continuas de recolección offline.'
                  : `${nextOfflinePkg.description} Cada nivel suma +1h y sube progresivamente de precio.`}
              </p>

              {/* Progress bar 2h -> 24h */}
              <div className="mt-2 h-2 w-full border border-[#1a4361] bg-[#040a14]">
                <div
                  className="h-full bg-[#12d6f5]"
                  style={{ width: `${Math.round((metrics.offlineHoursCap / 24) * 100)}%` }}
                />
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#1a4361] pt-2">
                <span className="font-pixel-ui text-[8px] text-[#8da3cc]">
                  Nivel mejora: {state.offlineHoursLevel}/{MAX_OFFLINE_HOURS_LEVEL}
                </span>
                {offlineAtMax ? (
                  <span className="bg-[#12d6f5]/20 px-2.5 py-1 font-pixel-title text-[8px] text-[#12d6f5]">
                    ✓ MÁXIMO
                  </span>
                ) : (
                  <button
                    id="shop-buy-offline-hour"
                    type="button"
                    disabled={purchasingSku !== null}
                    onClick={() => onPurchaseIap(nextOfflinePkg.sku)}
                    className="pixel-btn shrink-0 bg-[#12d6f5] px-3 py-1.5 font-pixel-title text-[8px] text-[#060812]"
                  >
                    {purchasingSku === nextOfflinePkg.sku
                      ? 'PROCESANDO...'
                      : `+1 HORA · ${nextOfflinePkg.priceLabel}`}
                  </button>
                )}
              </div>
            </div>

            {/* MINI GEM PURCHASES */}
            <div className="pt-1">
              <div className="mb-1.5 flex items-center justify-between px-0.5">
                <span className="font-pixel-ui text-[9px] text-[#99f6ff]">
                  MINI COMPRAS DE GEMAS NEÓN
                </span>
                <span className="font-pixel-ui text-[8px] text-[#8da3cc]">PARA SKINS Y DECORAR</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {GEM_MINI_PACKAGES.map((pkg) => {
                  const isBuying = purchasingSku === pkg.sku;
                  return (
                    <div
                      key={pkg.sku}
                      className="flex flex-col justify-between border-2 border-[#164d69] bg-[#081524] p-2"
                    >
                      <div>
                        <div className="flex items-center gap-1.5">
                          <img src="./assets/icons/shop_gem.png" alt="" className="pixelated h-5 w-5" />
                          <span className="font-pixel-title text-[10px] text-[#99f6ff]">
                            +{pkg.rewardGems}
                          </span>
                        </div>
                        <div className="mt-0.5 font-pixel-ui text-[9px] text-[#e6f7ff]">
                          {pkg.name}
                        </div>
                      </div>
                      <button
                        id={`buy-iap-${pkg.sku}`}
                        type="button"
                        disabled={purchasingSku !== null}
                        onClick={() => onPurchaseIap(pkg.sku)}
                        className="pixel-btn mt-2 w-full bg-[#12d6f5] py-1.5 font-pixel-title text-[8px] text-[#060812]"
                      >
                        {isBuying ? 'PROCESANDO...' : pkg.priceLabel}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {/* SKINS SUB-SECTION */}
        {section === 'skins' && (
          <div className="space-y-2">
            {state.equippedSkinId && (
              <button
                type="button"
                onClick={() => onBuyOrEquipSkin(null)}
                className="pixel-btn w-full bg-[#1a2647] py-1.5 font-pixel-ui text-[9px] text-[#99f6ff]"
              >
                USAR FONDO EVOLUTIVO POR NIVEL
              </button>
            )}
            <div className="grid grid-cols-2 gap-2">
              {ROOM_SKINS_CATALOG.map((skin) => {
                const owned = state.ownedSkins.includes(skin.id);
                const equipped = state.equippedSkinId === skin.id;
                const canAfford = state.neonGems >= skin.costGems;
                return (
                  <div
                    key={skin.id}
                    className={`flex flex-col justify-between border-2 p-1.5 ${
                      equipped ? 'border-[#24f58c] bg-[#092119]' : 'border-[#243359] bg-[#0a0f22]'
                    }`}
                  >
                    <div>
                      <div className="relative h-24 w-full overflow-hidden border border-[#243052] bg-[#060812]">
                        <img
                          src={skin.backgroundPath}
                          alt={skin.name}
                          className="pixelated h-full w-full object-cover"
                        />
                        <span
                          className="absolute left-1 top-1 bg-[#060812]/90 px-1 py-0.5 font-pixel-title text-[6px]"
                          style={{ color: skin.accentColor }}
                        >
                          {skin.themeTag}
                        </span>
                      </div>
                      <div className="mt-1.5 font-pixel-ui text-[9px] leading-tight text-[#e6f7ff]">
                        {skin.name}
                      </div>
                    </div>
                    {owned ? (
                      <button
                        type="button"
                        onClick={() => onBuyOrEquipSkin(skin.id)}
                        className={`pixel-btn mt-1.5 w-full py-1 font-pixel-ui text-[8px] ${
                          equipped ? 'bg-[#24f58c] text-[#060812]' : 'bg-[#24366b] text-[#e6f7ff]'
                        }`}
                      >
                        {equipped ? '✓ ACTIVA (QUITAR)' : 'EQUIPAR SKIN'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyOrEquipSkin(skin.id)}
                        className="pixel-btn mt-1.5 flex w-full items-center justify-center gap-1 bg-[#0e5573] py-1 font-pixel-ui text-[8px] text-[#99f6ff]"
                      >
                        <img src="./assets/icons/shop_gem.png" alt="" className="pixelated h-3 w-3" />
                        <span>{skin.costGems} GEMAS</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* DECORATIVE COSMETICS SUB-SECTION */}
        {section === 'cosmetics' && (
          <div className="grid grid-cols-2 gap-2">
            {COSMETICS_CATALOG.map((item) => {
              const owned = state.ownedCosmetics.includes(item.id);
              const equipped = state.equippedCosmetics.includes(item.id);
              const canBuyUsd = state.usd >= item.costUsd;
              const canBuyGems = state.neonGems >= item.costGems;
              return (
                <div
                  key={item.id}
                  className={`flex flex-col justify-between border-2 p-2 ${
                    equipped ? 'border-[#24f58c] bg-[#0a1c19]' : 'border-[#243359] bg-[#0a0f22]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <img
                      src={item.imagePath}
                      alt={item.name}
                      className="pixelated h-10 w-10 shrink-0 border border-[#243052] bg-[#060812]"
                    />
                    <div className="min-w-0">
                      <div className="font-pixel-ui text-[9px] leading-tight text-[#e6f7ff]">
                        {item.name}
                      </div>
                      <div className="mt-0.5 text-[8px] text-[#8da3cc]">Decoración sala</div>
                    </div>
                  </div>
                  {owned ? (
                    <button
                      type="button"
                      onClick={() => onBuyOrToggleCosmetic(item.id, 'usd')}
                      className={`pixel-btn mt-2 w-full py-1 font-pixel-ui text-[9px] ${
                        equipped ? 'bg-[#24f58c] text-[#060812]' : 'bg-[#243359] text-[#e6f7ff]'
                      }`}
                    >
                      {equipped ? 'EQUIPADO (QUITAR)' : 'COLOCAR EN SALA'}
                    </button>
                  ) : (
                    <div className="mt-2 grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        disabled={!canBuyUsd}
                        onClick={() => onBuyOrToggleCosmetic(item.id, 'usd')}
                        className="pixel-btn bg-[#145238] py-1 font-pixel-ui text-[8px] text-[#a8ffd4]"
                      >
                        {formatUsd(item.costUsd, 0)}
                      </button>
                      <button
                        type="button"
                        disabled={!canBuyGems}
                        onClick={() => onBuyOrToggleCosmetic(item.id, 'gems')}
                        className="pixel-btn bg-[#0e4d66] py-1 font-pixel-ui text-[8px] text-[#99f6ff]"
                      >
                        {item.costGems} GEM
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
