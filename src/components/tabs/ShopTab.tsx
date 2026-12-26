import React, { useState } from 'react';
import {
  AUTOPAY_POWER_PACKAGE,
  AUTOPAY_POWER_VIRTUAL_USD_COST,
  COSMETICS_CATALOG,
  getOfflineUpgradePackage,
  MAX_OFFLINE_HOURS_LEVEL,
  REMOVE_ADS_PACKAGE,
  ROOM_SKINS_CATALOG,
  USD_VIRTUAL_PACKAGES,
} from '../../data/catalog';
import { applyShopDiscount, getOfflineHourVirtualUsdCost } from '../../engine/miningEngine';
import type { GameMetrics, GameState, MinigameType } from '../../models/game';
import { formatUsd } from '../../utils/format';

interface ShopTabProps {
  state: GameState;
  metrics: GameMetrics;
  purchasingSku: string | null;
  onPurchaseIap: (sku: string) => void;
  onToggleAutoPayPower: () => void;
  onUnlockAutoPayWithUsd: () => void;
  onUpgradeOfflineWithUsd: () => void;
  onBuyOrEquipSkin: (skinId: string | null) => void;
  onBuyOrToggleCosmetic: (id: string) => void;
  onOpenInvestorRanking: () => void;
  onLaunchMinigame: (type: MinigameType) => void;
}

export const ShopTab: React.FC<ShopTabProps> = ({
  state,
  metrics,
  purchasingSku,
  onPurchaseIap,
  onToggleAutoPayPower,
  onUnlockAutoPayWithUsd,
  onUpgradeOfflineWithUsd,
  onBuyOrEquipSkin,
  onBuyOrToggleCosmetic,
  onOpenInvestorRanking,
  onLaunchMinigame,
}) => {
  const [section, setSection] = useState<'cosmetics' | 'skins' | 'billing'>('cosmetics');

  const offlineAtMax = state.offlineHoursLevel >= MAX_OFFLINE_HOURS_LEVEL;
  const nextOfflinePkg = getOfflineUpgradePackage(state.offlineHoursLevel);
  const nextOfflineVirtualUsd = getOfflineHourVirtualUsdCost(state.offlineHoursLevel);
  const discountPct = metrics.shopDiscountPct;

  return (
    <div id="tab-view-shop" className="flex flex-1 flex-col overflow-hidden bg-[#070a16]">
      {/* Shop Header with Style Discount Banner & Top Inversores Trophy */}
      <div className="border-b-2 border-[#2c3e6b] bg-[#141009] px-3 py-2">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-pixel-title text-[9.5px] text-[#ffe45e]">
              TIENDA DE DECORACIÓN & BILLING
            </h2>
            <p className="mt-0.5 truncate font-pixel-ui text-[7.5px] text-[#d9c79e]">
              Estilo: {metrics.decorStyleTier.name} ({state.decorationPoints} pts) · Inv.{' '}
              {metrics.investorTier.badgeCode}
            </p>
          </div>

          <button
            id="shop-investor-trophy-btn"
            type="button"
            onClick={onOpenInvestorRanking}
            className="pixel-btn flex shrink-0 items-center gap-1.5 border-[#ffe45e] bg-[#29200a] px-2 py-1.5 hover:bg-[#3d2f0e]"
          >
            <img src="./assets/icons/investor_trophy.png" alt="" className="pixelated h-4 w-4" />
            <span className="font-pixel-title text-[7px] text-[#ffe45e]">TOP INV.</span>
          </button>
        </div>

        {/* Progressive Style Bar + Active Discount Banner */}
        <div className="mt-2 flex items-center gap-2 border border-[#3d3012] bg-[#0a0804] px-2 py-1">
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between font-pixel-ui text-[7px]">
              <span style={{ color: metrics.decorStyleTier.accentColor }}>
                ✨ BARRA DE ESTILO ({state.decorationPoints} PTS)
              </span>
              <span className="text-[#ffe45e]">
                {metrics.nextDecorStyleTier
                  ? `Próx: -${metrics.nextDecorStyleTier.discountPct}% (${metrics.nextDecorStyleTier.minPoints} pts)`
                  : 'MÁXIMO -25%'}
              </span>
            </div>
            <div className="mt-1 h-2 w-full border border-[#2c3e6b] bg-[#04060f]">
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${Math.max(5, Math.round(metrics.decorStyleProgress * 100))}%`,
                  backgroundColor: metrics.decorStyleTier.accentColor,
                }}
              />
            </div>
          </div>

          {discountPct > 0 && (
            <span className="shrink-0 bg-[#ffe45e] px-1.5 py-1 font-pixel-title text-[6.5px] text-[#060812]">
              -{discountPct}% OFF
            </span>
          )}
        </div>
      </div>

      {/* Sub-tabs: Decoración 2.5D | Skins (USD) | Play Billing & USD */}
      <div className="grid grid-cols-3 border-b-2 border-[#243052] bg-[#080c1a]">
        <button
          id="shop-subtab-cosmetics"
          type="button"
          onClick={() => setSection('cosmetics')}
          className={`border-r border-[#243052] py-2 font-pixel-ui text-[8.5px] cursor-pointer ${
            section === 'cosmetics'
              ? 'bg-[#0e324a] text-[#99f6ff] shadow-[inset_0_-3px_0_#12d6f5]'
              : 'text-[#8da3cc]'
          }`}
        >
          DECORACIÓN 2.5D
        </button>
        <button
          id="shop-subtab-skins"
          type="button"
          onClick={() => setSection('skins')}
          className={`border-r border-[#243052] py-2 font-pixel-ui text-[8.5px] cursor-pointer ${
            section === 'skins'
              ? 'bg-[#361947] text-[#ffabf0] shadow-[inset_0_-3px_0_#ff33c4]'
              : 'text-[#8da3cc]'
          }`}
        >
          SKINS (USD)
        </button>
        <button
          id="shop-subtab-billing"
          type="button"
          onClick={() => setSection('billing')}
          className={`py-2 font-pixel-ui text-[8.5px] cursor-pointer ${
            section === 'billing'
              ? 'bg-[#2b200d] text-[#ffe45e] shadow-[inset_0_-3px_0_#f5aa14]'
              : 'text-[#8da3cc]'
          }`}
        >
          PLAY BILLING
        </button>
      </div>

      {/* Scrollable Store Body */}
      <div className="pixel-scroll flex-1 space-y-3 overflow-y-auto p-3">
        {/* INTERACTIVE 2.5D DECORATIONS SUB-SECTION */}
        {section === 'cosmetics' && (
          <div className="grid grid-cols-2 gap-2">
            {COSMETICS_CATALOG.map((item) => {
              const owned = state.ownedCosmetics.includes(item.id);
              const equipped = state.equippedCosmetics.includes(item.id);
              const discountedCost = applyShopDiscount(item.costUsd, discountPct);
              const canBuyUsd = state.usd >= discountedCost;

              return (
                <div
                  key={item.id}
                  className={`relative flex flex-col justify-between border-2 p-2 ${
                    equipped
                      ? 'border-[#24f58c] bg-[#0a1c19]'
                      : item.minigameType
                        ? 'border-[#ff70e0]/70 bg-[#150c24]'
                        : 'border-[#243359] bg-[#0a0f22]'
                  }`}
                >
                  {item.minigameType && (
                    <span className="absolute -top-2 right-1.5 border border-[#060812] bg-[#ff33c4] px-1 py-0.5 font-pixel-title text-[5.5px] text-white">
                      🕹️ MINIJUEGO
                    </span>
                  )}

                  <div className="flex items-center gap-2">
                    <img
                      src={item.imagePath}
                      alt={item.name}
                      className="pixelated h-11 w-11 shrink-0 border border-[#243052] bg-[#060812]"
                    />
                    <div className="min-w-0">
                      <div className="font-pixel-ui text-[8.5px] leading-tight text-[#e6f7ff]">
                        {item.name}
                      </div>
                      <div className="mt-0.5 text-[7px] text-[#ffe45e]">
                        +{item.pointsOnTap} Pts al tocar
                      </div>
                    </div>
                  </div>

                  <p className="mt-1.5 font-pixel-ui text-[7px] leading-snug text-[#9cb0d4]">
                    {item.description}
                  </p>

                  {owned ? (
                    <div className="mt-2 flex gap-1">
                      <button
                        type="button"
                        onClick={() => onBuyOrToggleCosmetic(item.id)}
                        className={`pixel-btn flex-1 py-1 font-pixel-ui text-[8px] ${
                          equipped ? 'bg-[#24f58c] text-[#060812]' : 'bg-[#243359] text-[#e6f7ff]'
                        }`}
                      >
                        {equipped ? 'EN SALA' : 'COLOCAR'}
                      </button>
                      {item.minigameType && (
                        <button
                          type="button"
                          onClick={() => onLaunchMinigame(item.minigameType!)}
                          className="pixel-btn bg-[#ff33c4] px-2 py-1 font-pixel-title text-[7px] text-white"
                          title="Jugar minijuego"
                        >
                          🕹️
                        </button>
                      )}
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!canBuyUsd}
                      onClick={() => onBuyOrToggleCosmetic(item.id)}
                      className="pixel-btn mt-2 flex w-full items-center justify-center gap-1 bg-[#145238] py-1.5 font-pixel-ui text-[8px] text-[#a8ffd4]"
                    >
                      <img src="./assets/icons/usd.png" alt="" className="pixelated h-3 w-3" />
                      {discountPct > 0 && (
                        <span className="text-[7px] text-[#8da3cc] line-through">
                          {formatUsd(item.costUsd, 0)}
                        </span>
                      )}
                      <span>{formatUsd(discountedCost, 0)}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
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
                const isVipSkin = skin.minInvestorLevel !== undefined;
                const vipUnlocked =
                  isVipSkin && state.nivelInversor >= (skin.minInvestorLevel ?? 99);
                const owned = state.ownedSkins.includes(skin.id) || vipUnlocked;
                const equipped = state.equippedSkinId === skin.id;
                const finalCost = applyShopDiscount(skin.costUsd, discountPct);
                const canAfford = !isVipSkin && state.usd >= finalCost;

                return (
                  <div
                    key={skin.id}
                    className={`flex flex-col justify-between border-2 p-1.5 ${
                      equipped
                        ? 'border-[#24f58c] bg-[#092119]'
                        : isVipSkin
                          ? 'border-[#ffe45e] bg-[#1a1407]'
                          : 'border-[#243359] bg-[#0a0f22]'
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
                    ) : isVipSkin ? (
                      <button
                        type="button"
                        onClick={onOpenInvestorRanking}
                        className="pixel-btn mt-1.5 w-full bg-[#4d3910] py-1 font-pixel-title text-[6px] text-[#ffe45e]"
                      >
                        🏆 INV. ORO / TOP 3
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyOrEquipSkin(skin.id)}
                        className="pixel-btn mt-1.5 flex w-full items-center justify-center gap-1 bg-[#14593a] py-1 font-pixel-ui text-[8px] text-[#a8ffd4]"
                      >
                        <img src="./assets/icons/usd.png" alt="" className="pixelated h-3 w-3" />
                        {discountPct > 0 && (
                          <span className="text-[7px] text-[#8da3cc] line-through">
                            {formatUsd(skin.costUsd, 0)}
                          </span>
                        )}
                        <span>{formatUsd(finalCost, 0)}</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* PLAY BILLING & VIRTUAL USD PACKS SUB-SECTION */}
        {section === 'billing' && (
          <>
            {/* OPTION A: REMOVE FORCED ADS PASS */}
            <div className="border-2 border-[#f5aa14] bg-[#1a1307] p-3">
              <span className="inline-block bg-[#f5aa14] px-1.5 py-0.5 font-pixel-title text-[7px] text-[#060812]">
                A · SIN PUBLICIDAD FORZADA
              </span>
              <h3 className="mt-1.5 font-pixel-title text-[10px] text-[#ffe45e]">
                {REMOVE_ADS_PACKAGE.name}
              </h3>
              <p className="mt-1 font-pixel-ui text-[8px] leading-relaxed text-[#d9c79e]">
                {REMOVE_ADS_PACKAGE.description}
              </p>

              <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#4d3910] pt-2">
                <span className="font-pixel-ui text-[8px] text-[#24f58c]">
                  Bonus: +{formatUsd(REMOVE_ADS_PACKAGE.rewardUsd, 0)} USD virtuales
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

            {/* OPTION B: AUTOMATIC ELECTRICITY BILL DEBIT */}
            <div className="border-2 border-[#24f58c] bg-[#081c14] p-3">
              <span className="inline-block bg-[#24f58c] px-1.5 py-0.5 font-pixel-title text-[7px] text-[#060812]">
                B · MANTENIMIENTO ELÉCTRICO AUTO
              </span>
              <h3 className="mt-1.5 font-pixel-title text-[10px] text-[#a8ffd4]">
                {AUTOPAY_POWER_PACKAGE.name}
              </h3>
              <p className="mt-1 font-pixel-ui text-[8px] leading-relaxed text-[#c2ffe0]">
                {AUTOPAY_POWER_PACKAGE.description}
              </p>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#1c4a35] pt-2">
                <span className="font-pixel-ui text-[8px] text-[#99f6ff]">
                  {state.autoPayPowerUnlocked
                    ? state.autoPayPowerEnabled
                      ? 'Estado: ACTIVO (Dólar Virtual)'
                      : 'Estado: PAUSADO'
                    : `Desbloquealo con Billing (+${formatUsd(AUTOPAY_POWER_PACKAGE.rewardUsd, 0)}) o Dólar Virtual`}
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
                  <div className="flex w-full gap-1.5">
                    <button
                      id="shop-buy-autopay-virtual"
                      type="button"
                      disabled={state.usd < AUTOPAY_POWER_VIRTUAL_USD_COST}
                      onClick={onUnlockAutoPayWithUsd}
                      className="pixel-btn flex-1 bg-[#14593a] py-1.5 font-pixel-title text-[7px] text-[#a8ffd4]"
                    >
                      USD VIRTUAL · {formatUsd(AUTOPAY_POWER_VIRTUAL_USD_COST, 0)}
                    </button>
                    <button
                      id="shop-buy-autopay"
                      type="button"
                      disabled={purchasingSku !== null}
                      onClick={() => onPurchaseIap(AUTOPAY_POWER_PACKAGE.sku)}
                      className="pixel-btn flex-1 bg-[#24f58c] py-1.5 font-pixel-title text-[7px] text-[#060812]"
                    >
                      {purchasingSku === AUTOPAY_POWER_PACKAGE.sku
                        ? 'PROCESANDO...'
                        : `BILLING · ${AUTOPAY_POWER_PACKAGE.priceLabel}`}
                    </button>
                  </div>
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
                  : `${nextOfflinePkg.description} Extendelo con Dólar Virtual o mediante aporte en Google Play Billing.`}
              </p>

              <div className="mt-2 h-2 w-full border border-[#1a4361] bg-[#040a14]">
                <div
                  className="h-full bg-[#12d6f5]"
                  style={{ width: `${Math.round((metrics.offlineHoursCap / 24) * 100)}%` }}
                />
              </div>

              <div className="mt-2.5 border-t border-[#1a4361] pt-2">
                <div className="mb-1.5 flex items-center justify-between font-pixel-ui text-[8px] text-[#8da3cc]">
                  <span>
                    Nivel mejora: {state.offlineHoursLevel}/{MAX_OFFLINE_HOURS_LEVEL}
                  </span>
                  {offlineAtMax && (
                    <span className="bg-[#12d6f5]/20 px-2 py-0.5 font-pixel-title text-[8px] text-[#12d6f5]">
                      ✓ MÁXIMO
                    </span>
                  )}
                </div>

                {!offlineAtMax && (
                  <div className="flex gap-1.5">
                    <button
                      id="shop-buy-offline-virtual"
                      type="button"
                      disabled={state.usd < nextOfflineVirtualUsd}
                      onClick={onUpgradeOfflineWithUsd}
                      className="pixel-btn flex-1 bg-[#144366] py-1.5 font-pixel-title text-[7px] text-[#99f6ff]"
                    >
                      +1H · {formatUsd(nextOfflineVirtualUsd, 0)} USD
                    </button>
                    <button
                      id="shop-buy-offline-hour"
                      type="button"
                      disabled={purchasingSku !== null}
                      onClick={() => onPurchaseIap(nextOfflinePkg.sku)}
                      className="pixel-btn flex-1 bg-[#12d6f5] py-1.5 font-pixel-title text-[7px] text-[#060812]"
                    >
                      {purchasingSku === nextOfflinePkg.sku
                        ? 'PROCESANDO...'
                        : `+1H · ${nextOfflinePkg.priceLabel}`}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* VIRTUAL USD BOOSTER PACKS */}
            <div className="pt-1">
              <div className="mb-1.5 flex items-center justify-between px-0.5">
                <span className="font-pixel-ui text-[9px] text-[#24f58c]">
                  PAQUETES DE DÓLAR VIRTUAL
                </span>
                <span className="font-pixel-ui text-[8px] text-[#ffe45e]">
                  SUMAN NIVEL DE INVERSOR
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {USD_VIRTUAL_PACKAGES.map((pkg) => {
                  const isBuying = purchasingSku === pkg.sku;
                  return (
                    <div
                      key={pkg.sku}
                      className="flex flex-col justify-between border-2 border-[#1c4a35] bg-[#081c14] p-2"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <div className="flex items-center gap-1">
                            <img src="./assets/icons/usd.png" alt="" className="pixelated h-5 w-5" />
                            <span className="font-pixel-title text-[9px] text-[#24f58c]">
                              +{formatUsd(pkg.rewardUsd, 0)}
                            </span>
                          </div>
                          {pkg.badge && (
                            <span className="bg-[#f5aa14] px-1 py-0.5 font-pixel-title text-[5px] text-[#060812]">
                              {pkg.badge}
                            </span>
                          )}
                        </div>
                        <div className="mt-1 font-pixel-ui text-[9px] text-[#e6f7ff]">
                          {pkg.name}
                        </div>
                        <div className="mt-0.5 text-[7px] text-[#8da3cc]">
                          +{pkg.rewardCryoCharges} Cryo · +{Math.round(pkg.priceUsd * 100)} pts Inv.
                        </div>
                      </div>
                      <button
                        id={`buy-iap-${pkg.sku}`}
                        type="button"
                        disabled={purchasingSku !== null}
                        onClick={() => onPurchaseIap(pkg.sku)}
                        className="pixel-btn mt-2 w-full bg-[#24f58c] py-1.5 font-pixel-title text-[8px] text-[#060812]"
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
      </div>
    </div>
  );
};
