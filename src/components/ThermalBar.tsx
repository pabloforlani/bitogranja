import React from 'react';
import { AMBIENT_TEMP_C, MAX_TEMP_C, OVERHEAT_THRESHOLD_C } from '../data/catalog';
import type { GameMetrics, GameState } from '../models/game';
import { formatUsd, formatWatts } from '../utils/format';
import { PixelSprite } from './PixelSprite';

interface ThermalBarProps {
  state: GameState;
  metrics: GameMetrics;
  adCoolingProgress: number | null;
  onManualCoolClick: () => void;
  onCryoAdCool: () => void;
  onCryoChargeCool: () => void;
  onPayElectricity: () => void;
}

export const ThermalBar: React.FC<ThermalBarProps> = ({
  state,
  metrics,
  adCoolingProgress,
  onManualCoolClick,
  onCryoAdCool,
  onCryoChargeCool,
  onPayElectricity,
}) => {
  const temp = state.temperature;
  const pct = Math.min(
    100,
    Math.max(0, ((temp - AMBIENT_TEMP_C) / (MAX_TEMP_C - AMBIENT_TEMP_C)) * 100)
  );
  const thresholdPct =
    ((OVERHEAT_THRESHOLD_C - AMBIENT_TEMP_C) / (MAX_TEMP_C - AMBIENT_TEMP_C)) * 100;

  const isOverheating = metrics.isOverheating;
  const isWarm = temp >= 60 && !isOverheating;
  const barColor = isOverheating ? '#ff3355' : isWarm ? '#f5aa14' : '#12d6f5';

  const billPct = Math.round(metrics.billRatio * 100);
  const isBillUrgent = state.isPowerCut || metrics.billRatio >= 0.72;
  const canPayAny = state.electricityBillUsd > 0.005 && state.usd > 0.01;

  return (
    <section
      aria-label="Control térmico y factura de luz"
      className={`pixel-panel relative z-20 flex flex-col gap-1.5 px-3 py-2 ${
        state.isPowerCut
          ? 'border-[#f5aa14] bg-[#211507]'
          : isOverheating
            ? 'border-[#ff3355] bg-[#210913]'
            : ''
      }`}
    >
      {/* Thermal Row */}
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1 shrink-0 w-[94px]">
          <img src="./assets/icons/thermometer.png" alt="" className="pixelated h-4 w-4" />
          <span
            id="thermal-temp-value"
            className="font-pixel-title text-[10px]"
            style={{ color: barColor }}
          >
            {temp.toFixed(1)}°C
          </span>
        </div>

        <div className="relative h-3 flex-1 border-2 border-[#060812] bg-[#080b18] p-[1px]">
          <div
            className="h-full transition-all duration-150"
            style={{
              width: `${Math.max(3, pct)}%`,
              backgroundColor: barColor,
              boxShadow: isOverheating ? '0 0 8px #ff3355' : undefined,
            }}
          />
          <div
            className="pointer-events-none absolute top-0 bottom-0 w-[2px] bg-[#ff3355]"
            style={{ left: `${thresholdPct}%` }}
            title="Límite crítico: 80°C"
          />
        </div>

        <button
          id="manual-cool-btn"
          type="button"
          onClick={onManualCoolClick}
          className="pixel-btn flex items-center gap-1 bg-[#123d59] px-2 py-1 font-pixel-ui text-[9px] text-[#99f6ff] hover:bg-[#185175] shrink-0"
          title="Enfriar manualmente"
        >
          <PixelSprite
            src="./assets/sprites/fan_spin_sheet.png"
            frameWidth={32}
            frameHeight={32}
            frames={4}
            fps={state.isPowerCut ? 0 : isOverheating ? 12 : 7}
            paused={state.isPowerCut}
            scale={0.48}
          />
          <span>-{metrics.tapCoolPower.toFixed(0)}°</span>
        </button>

        {state.cryoCharges > 0 ? (
          <button
            id="cryo-charge-btn"
            type="button"
            onClick={onCryoChargeCool}
            className="pixel-btn bg-[#0e5746] px-2 py-1 font-pixel-ui text-[9px] text-[#a8ffd4] hover:bg-[#14755e] shrink-0"
            title="Enfriamiento criogénico instantáneo"
          >
            CRYO ({state.cryoCharges})
          </button>
        ) : (
          <button
            id="rewarded-ad-cool-btn"
            type="button"
            disabled={adCoolingProgress !== null}
            onClick={onCryoAdCool}
            className={`pixel-btn px-2 py-1 font-pixel-ui text-[9px] shrink-0 ${
              state.adsRemoved
                ? 'bg-[#0e5746] text-[#a8ffd4] hover:bg-[#14755e]'
                : 'bg-[#7d2464] text-[#ffabf0] hover:bg-[#9e2e7e]'
            }`}
          >
            {adCoolingProgress !== null
              ? `${adCoolingProgress}s`
              : state.adsRemoved
                ? 'CRYO VIP'
                : 'AD 100%'}
          </button>
        )}
      </div>

      {/* Electricity Bill & Power Consumption Row */}
      <div className="flex items-center gap-2 border-t border-[#243052]/80 pt-1.5">
        <div className="flex items-center gap-1 shrink-0 w-[94px]">
          <img src="./assets/icons/power_bill.png" alt="" className="pixelated h-4 w-4" />
          <div className="leading-none">
            <div
              id="power-bill-value"
              className={`font-pixel-title text-[9px] ${
                isBillUrgent ? 'text-[#ff6677]' : 'text-[#ffe45e]'
              }`}
            >
              {formatUsd(state.electricityBillUsd, 2)}
            </div>
            <div className="mt-0.5 font-pixel-ui text-[8px] text-[#8da3cc]">
              {formatWatts(metrics.totalPowerWatts)}
            </div>
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-0.5 min-w-0">
          <div className="flex items-center justify-between font-pixel-ui text-[8px]">
            <span className={state.isPowerCut ? 'animate-pulse text-[#ff3355]' : 'text-[#8da3cc]'}>
              {state.isPowerCut ? '¡SIN LUZ!' : `LUZ (${billPct}%)`}
            </span>
            <span className="text-[#8da3cc]">
              MÁX {formatUsd(metrics.maxUnpaidBillUsd, 0)}
            </span>
          </div>
          <div className="h-2.5 w-full border border-[#060812] bg-[#080b18] p-[1px]">
            <div
              className="h-full transition-all duration-150"
              style={{
                width: `${Math.max(2, billPct)}%`,
                backgroundColor: state.isPowerCut
                  ? '#ff3355'
                  : metrics.billRatio >= 0.72
                    ? '#f5aa14'
                    : '#24f58c',
              }}
            />
          </div>
        </div>

        <button
          id="pay-electricity-btn"
          type="button"
          disabled={!canPayAny}
          onClick={onPayElectricity}
          className={`pixel-btn shrink-0 px-2.5 py-1.5 font-pixel-title text-[8px] ${
            state.isPowerCut
              ? 'animate-pulse bg-[#ff3355] text-white hover:bg-[#ff5270]'
              : isBillUrgent
                ? 'bg-[#f5aa14] text-[#060812] hover:bg-[#ffbe3b]'
                : 'bg-[#174a38] text-[#a8ffd4] hover:bg-[#1e634b]'
          }`}
        >
          {state.isPowerCut ? 'RECONECTAR' : 'PAGAR LUZ'}
        </button>
      </div>
    </section>
  );
};
