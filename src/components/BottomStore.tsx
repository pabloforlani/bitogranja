import React, { useEffect, useState } from 'react';
import {
  ASIC_RENTAL_CATALOG,
  COOLING_CATALOG,
  COSMETICS_CATALOG,
  HARDWARE_CATALOG,
  IAP_PACKAGES,
} from '../data/catalog';
import {
  getCoolingUnitCost,
  getHardwareUnitCost,
  getHardwareUpgradeCost,
} from '../engine/miningEngine';
import type { GameState } from '../models/game';
import { formatBto, formatDuration, formatHashrate, getTodayDateKey } from '../utils/format';

export type StoreTabId = 'hardware' | 'asic' | 'shop';

interface BottomStoreProps {
  state: GameState;
  purchasingSku: string | null;
  onBuyHardware: (id: string) => void;
  onUpgradeHardware: (id: string) => void;
  onBuyCooling: (id: string) => void;
  onRentAsic: (id: string) => void;
  onPurchaseIap: (sku: string) => void;
  onBuyOrToggleCosmetic: (id: string, payWith: 'gems' | 'bto') => void;
}

export const BottomStore: React.FC<BottomStoreProps> = ({
  state,
  purchasingSku,
  onBuyHardware,
  onUpgradeHardware,
  onBuyCooling,
  onRentAsic,
  onPurchaseIap,
  onBuyOrToggleCosmetic,
}) => {
  const [activeTab, setActiveTab] = useState<StoreTabId>('hardware');
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const todayKey = getTodayDateKey(nowMs);
  const dailyCounts =
    state.dailyRentalUsage.dateKey === todayKey ? state.dailyRentalUsage.counts : {};
  const activeRentals = state.activeRentals.filter((r) => r.expiresAt > nowMs);

  return (
    <section
      aria-label="Tienda inferior"
      className="pixel-panel relative z-20 flex h-[43%] min-h-[245px] max-h-[340px] flex-col overflow-hidden"
    >
      {/* 3 Store Tabs */}
      <nav className="grid grid-cols-3 border-b-2 border-[#2c3e6b] bg-[#080c1a]" role="tablist">
        <button
          id="tab-hardware"
          role="tab"
          aria-selected={activeTab === 'hardware'}
          type="button"
          onClick={() => setActiveTab('hardware')}
          className={`flex items-center justify-center gap-1.5 border-r border-[#243052] py-2 font-pixel-ui text-[10px] transition-colors cursor-pointer ${
            activeTab === 'hardware'
              ? 'bg-[#172345] text-[#12d6f5] shadow-[inset_0_-3px_0_#12d6f5]'
              : 'text-[#8da3cc] hover:bg-[#101730]'
          }`}
        >
          <img src="./assets/icons/hardware_gpu.png" alt="" className="pixelated h-4 w-4" />
          <span>HARDWARE</span>
        </button>

        <button
          id="tab-asic"
          role="tab"
          aria-selected={activeTab === 'asic'}
          type="button"
          onClick={() => setActiveTab('asic')}
          className={`flex items-center justify-center gap-1.5 border-r border-[#243052] py-2 font-pixel-ui text-[10px] transition-colors cursor-pointer ${
            activeTab === 'asic'
              ? 'bg-[#261438] text-[#ffabf0] shadow-[inset_0_-3px_0_#ff33c4]'
              : 'text-[#8da3cc] hover:bg-[#101730]'
          }`}
        >
          <img src="./assets/icons/asic_bolt.png" alt="" className="pixelated h-4 w-4" />
          <span>ASIC 24H</span>
          {activeRentals.length > 0 && (
            <span className="bg-[#ff33c4] px-1 text-[8px] text-[#060812]">
              {activeRentals.length}
            </span>
          )}
        </button>

        <button
          id="tab-shop"
          role="tab"
          aria-selected={activeTab === 'shop'}
          type="button"
          onClick={() => setActiveTab('shop')}
          className={`flex items-center justify-center gap-1.5 py-2 font-pixel-ui text-[10px] transition-colors cursor-pointer ${
            activeTab === 'shop'
              ? 'bg-[#292010] text-[#ffe45e] shadow-[inset_0_-3px_0_#f5aa14]'
              : 'text-[#8da3cc] hover:bg-[#101730]'
          }`}
        >
          <img src="./assets/icons/shop_gem.png" alt="" className="pixelated h-4 w-4" />
          <span>TIENDA</span>
        </button>
      </nav>

      {/* Scrollable Tab Content */}
      <div className="pixel-scroll flex-1 overflow-y-auto p-2.5 space-y-2.5">
        {/* TAB 1: HARDWARE & COOLING */}
        {activeTab === 'hardware' && (
          <>
            <div className="flex items-center justify-between px-0.5">
              <span className="font-pixel-ui text-[10px] text-[#12d6f5]">
                PLACAS Y RIGS DE MINADO
              </span>
              <span className="font-pixel-ui text-[9px] text-[#5f75a6]">
                COMPRAR + OVERCLOCK
              </span>
            </div>

            {HARDWARE_CATALOG.map((hw) => {
              const owned = state.ownedHardware[hw.id] ?? 0;
              const upgLvl = state.hardwareUpgrades[hw.id] ?? 0;
              const unitCost = getHardwareUnitCost(hw.id, owned);
              const upgCost = getHardwareUpgradeCost(hw.id, upgLvl);
              const unlocked = state.level >= hw.unlockLevel;
              const canBuy = unlocked && state.bitocoins >= unitCost;
              const canUpg = owned > 0 && state.bitocoins >= upgCost;
              const unitHash = hw.baseHashrateMhs * (1 + upgLvl * 0.25);

              return (
                <div
                  key={hw.id}
                  className={`border-2 p-2 ${
                    unlocked
                      ? 'border-[#243359] bg-[#0a0f22]'
                      : 'border-[#1a223d] bg-[#070a17] opacity-75'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {/* First frame thumbnail of sprite */}
                    <div
                      className="pixelated h-12 w-12 shrink-0 border border-[#243052] bg-[#060812]"
                      style={{
                        backgroundImage: `url(${hw.spritePath})`,
                        backgroundRepeat: 'no-repeat',
                        backgroundSize: '192px 48px',
                        backgroundPosition: '0px 0px',
                      }}
                    />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate font-pixel-ui text-[11px] text-[#e6f7ff]">
                          {hw.name}
                        </span>
                        <span className="shrink-0 bg-[#172345] px-1.5 py-0.5 font-pixel-ui text-[9px] text-[#99f6ff]">
                          x{owned}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[9px] leading-snug text-[#8da3cc]">
                        +{formatHashrate(unitHash)} c/u · Calor +{hw.baseHeatPerSec.toFixed(1)}
                      </p>

                      {unlocked ? (
                        <div className="mt-1.5 flex items-center gap-1.5">
                          <button
                            id={`buy-hw-${hw.id}`}
                            type="button"
                            disabled={!canBuy}
                            onClick={() => onBuyHardware(hw.id)}
                            className="pixel-btn flex-1 bg-[#146e48] py-1 font-pixel-ui text-[9px] text-[#e6fff2] hover:bg-[#198c5c]"
                          >
                            COMPRAR · {formatBto(unitCost, 0)} BTO
                          </button>

                          {owned > 0 && (
                            <button
                              id={`upg-hw-${hw.id}`}
                              type="button"
                              disabled={!canUpg}
                              onClick={() => onUpgradeHardware(hw.id)}
                              className="pixel-btn bg-[#24366b] px-2 py-1 font-pixel-ui text-[9px] text-[#99f6ff] hover:bg-[#314a91]"
                              title="+25% Hashrate a todas las unidades de este rig"
                            >
                              BIOS v{upgLvl + 2} · {formatBto(upgCost, 0)}
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="mt-1.5 border border-[#243052] bg-[#060812] px-2 py-1 font-pixel-ui text-[9px] text-[#f5aa14]">
                          BLOQUEADO · ALCANZÁ NIVEL {hw.unlockLevel}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Cooling Systems Section */}
            <div className="flex items-center justify-between px-0.5 pt-2">
              <span className="font-pixel-ui text-[10px] text-[#99f6ff]">
                REFRIGERACIÓN Y VENTILADORES
              </span>
              <span className="font-pixel-ui text-[9px] text-[#5f75a6]">
                EVITA &gt;80°C
              </span>
            </div>

            {COOLING_CATALOG.map((cool) => {
              const owned = state.ownedCooling[cool.id] ?? 0;
              const cost = getCoolingUnitCost(cool.id, owned);
              const unlocked = state.level >= cool.unlockLevel;
              const canBuy = unlocked && state.bitocoins >= cost;

              return (
                <div
                  key={cool.id}
                  className={`flex items-center gap-2.5 border-2 p-2 ${
                    unlocked
                      ? 'border-[#1d3b54] bg-[#091224]'
                      : 'border-[#1a223d] bg-[#070a17] opacity-75'
                  }`}
                >
                  <img
                    src={cool.iconPath}
                    alt=""
                    className="pixelated h-10 w-10 shrink-0 border border-[#1d3b54] bg-[#060812] p-1"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <span className="truncate font-pixel-ui text-[11px] text-[#e6f7ff]">
                        {cool.name}
                      </span>
                      <span className="bg-[#0e324a] px-1.5 py-0.5 font-pixel-ui text-[9px] text-[#99f6ff]">
                        x{owned}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[9px] text-[#8da3cc]">
                      Enfría -{cool.coolingPerSec.toFixed(1)}/s · Toque -{cool.tapCoolBonus}°C
                    </p>
                    {unlocked ? (
                      <button
                        id={`buy-cool-${cool.id}`}
                        type="button"
                        disabled={!canBuy}
                        onClick={() => onBuyCooling(cool.id)}
                        className="pixel-btn mt-1.5 w-full bg-[#0e5673] py-1 font-pixel-ui text-[9px] text-[#e6f9ff] hover:bg-[#147299]"
                      >
                        INSTALAR · {formatBto(cost, 0)} BTO
                      </button>
                    ) : (
                      <div className="mt-1 border border-[#243052] bg-[#060812] px-2 py-0.5 font-pixel-ui text-[9px] text-[#f5aa14]">
                        REQUIERE NIVEL {cool.unlockLevel}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </>
        )}

        {/* TAB 2: 24H ASIC RENTAL */}
        {activeTab === 'asic' && (
          <>
            {activeRentals.length > 0 && (
              <div className="border-2 border-[#ff33c4]/70 bg-[#240a24] p-2">
                <div className="mb-1.5 font-pixel-ui text-[10px] text-[#ffabf0]">
                  ASICS ALQUILADOS ACTIVOS ({activeRentals.length})
                </div>
                <div className="space-y-1">
                  {activeRentals.map((rental) => {
                    const def = ASIC_RENTAL_CATALOG.find((d) => d.id === rental.defId);
                    const remSec = Math.max(0, Math.ceil((rental.expiresAt - nowMs) / 1000));
                    return (
                      <div
                        key={rental.instanceId}
                        className="flex items-center justify-between bg-[#120614] px-2 py-1 text-[10px]"
                      >
                        <span className="text-[#e6f7ff] truncate">
                          {def?.name} ({formatHashrate(def?.hashrateMhs ?? 0)})
                        </span>
                        <span className="font-pixel-title text-[9px] text-[#24f58c] shrink-0 ml-2">
                          {formatDuration(remSec)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <p className="px-0.5 text-[9px] text-[#8da3cc]">
              Rentá potencia ASIC extrema por 24 horas con límite de usos diarios.
            </p>

            {ASIC_RENTAL_CATALOG.map((asic) => {
              const usedToday = dailyCounts[asic.id] ?? 0;
              const remainingUses = Math.max(0, asic.dailyLimit - usedToday);
              const unlocked = state.level >= asic.unlockLevel;
              const canRent = unlocked && remainingUses > 0 && state.bitocoins >= asic.costBto;

              return (
                <div
                  key={asic.id}
                  className={`border-2 p-2 ${
                    unlocked
                      ? 'border-[#592056] bg-[#160b21]'
                      : 'border-[#1a223d] bg-[#070a17] opacity-75'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className="pixelated h-12 w-12 shrink-0 border border-[#592056] bg-[#08050f]"
                      style={{
                        backgroundImage: `url(${asic.spritePath})`,
                        backgroundRepeat: 'no-repeat',
                        backgroundSize: '192px 48px',
                        backgroundPosition: '0px 0px',
                      }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate font-pixel-ui text-[11px] text-[#ffabf0]">
                          {asic.name}
                        </span>
                        <span className="shrink-0 bg-[#2d1233] px-1.5 py-0.5 font-pixel-ui text-[9px] text-[#ffe45e]">
                          {usedToday}/{asic.dailyLimit} HOY
                        </span>
                      </div>
                      <p className="mt-0.5 text-[9px] text-[#c7b3d6]">
                        +{formatHashrate(asic.hashrateMhs)} por 24h · Calor +{asic.heatPerSec}
                      </p>

                      {unlocked ? (
                        <button
                          id={`rent-asic-${asic.id}`}
                          type="button"
                          disabled={!canRent}
                          onClick={() => onRentAsic(asic.id)}
                          className="pixel-btn mt-1.5 w-full bg-[#9e1d7a] py-1 font-pixel-ui text-[9px] text-white hover:bg-[#bd2492]"
                        >
                          {remainingUses === 0
                            ? 'LÍMITE DIARIO AGOTADO'
                            : `ALQUILAR 24H · ${formatBto(asic.costBto, 0)} BTO`}
                        </button>
                      ) : (
                        <div className="mt-1 border border-[#243052] bg-[#060812] px-2 py-0.5 font-pixel-ui text-[9px] text-[#f5aa14]">
                          REQUIERE NIVEL {asic.unlockLevel}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </>
        )}

        {/* TAB 3: IAP STORE & ROOM COSMETICS */}
        {activeTab === 'shop' && (
          <>
            <div className="flex items-center justify-between px-0.5">
              <span className="font-pixel-ui text-[10px] text-[#ffe45e]">
                PAQUETES IAP (GOOGLE PLAY SIMULADO)
              </span>
              <span className="font-pixel-ui text-[9px] text-[#8da3cc]">$1 – $20 USD</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {IAP_PACKAGES.map((pkg) => {
                const isBuying = purchasingSku === pkg.sku;
                return (
                  <div
                    key={pkg.sku}
                    className="relative flex flex-col justify-between border-2 border-[#4d3910] bg-[#141009] p-2"
                  >
                    {pkg.badge && (
                      <span className="mb-1 inline-block self-start bg-[#f5aa14] px-1.5 py-0.5 font-pixel-title text-[7px] text-[#060812]">
                        {pkg.badge}
                      </span>
                    )}
                    <div>
                      <div className="font-pixel-ui text-[10px] text-[#ffe45e]">{pkg.name}</div>
                      <ul className="mt-1 space-y-0.5 text-[9px] text-[#d9e5ff]">
                        <li>+{formatBto(pkg.rewardBto, 0)} BTO</li>
                        <li className="text-[#99f6ff]">+{pkg.rewardGems} Gemas Neón</li>
                        <li className="text-[#24f58c]">+{pkg.rewardCryoCharges} Cryo-Cool</li>
                      </ul>
                    </div>

                    <button
                      id={`buy-iap-${pkg.sku}`}
                      type="button"
                      disabled={purchasingSku !== null}
                      onClick={() => onPurchaseIap(pkg.sku)}
                      className="pixel-btn mt-2 w-full bg-[#f5aa14] py-1.5 font-pixel-title text-[9px] text-[#060812] hover:bg-[#ffbe3b]"
                    >
                      {isBuying ? 'PROCESANDO...' : pkg.priceLabel}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Purely Decorative Room Cosmetics */}
            <div className="flex items-center justify-between px-0.5 pt-2">
              <span className="font-pixel-ui text-[10px] text-[#99f6ff]">
                COSMÉTICOS DE SALA (SOLO ESTÉTICO)
              </span>
              <span className="font-pixel-ui text-[9px] text-[#24f58c]">0% PAY-TO-WIN</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {COSMETICS_CATALOG.map((item) => {
                const owned = state.ownedCosmetics.includes(item.id);
                const equipped = state.equippedCosmetics.includes(item.id);
                const canBuyBto = state.bitocoins >= item.costBto;
                const canBuyGems = state.neonGems >= item.costGems;

                return (
                  <div
                    key={item.id}
                    className={`flex flex-col justify-between border-2 p-2 ${
                      equipped
                        ? 'border-[#24f58c] bg-[#0a1c19]'
                        : 'border-[#243359] bg-[#0a0f22]'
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
                        onClick={() => onBuyOrToggleCosmetic(item.id, 'bto')}
                        className={`pixel-btn mt-2 w-full py-1 font-pixel-ui text-[9px] ${
                          equipped
                            ? 'bg-[#24f58c] text-[#060812]'
                            : 'bg-[#243359] text-[#e6f7ff]'
                        }`}
                      >
                        {equipped ? 'EQUIPADO (QUITAR)' : 'COLOCAR EN SALA'}
                      </button>
                    ) : (
                      <div className="mt-2 grid grid-cols-2 gap-1">
                        <button
                          type="button"
                          disabled={!canBuyBto}
                          onClick={() => onBuyOrToggleCosmetic(item.id, 'bto')}
                          className="pixel-btn bg-[#243359] py-1 font-pixel-ui text-[8px] text-[#ffe45e]"
                        >
                          {formatBto(item.costBto, 0)} BTO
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
          </>
        )}
      </div>
    </section>
  );
};
