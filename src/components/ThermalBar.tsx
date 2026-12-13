import React from 'react';
import { AMBIENT_TEMP_C, MAX_TEMP_C, OVERHEAT_THRESHOLD_C } from '../data/catalog';
import type { GameMetrics, GameState } from '../models/game';
import { PixelSprite } from './PixelSprite';

interface ThermalBarProps {
  state: GameState;
  metrics: GameMetrics;
  adCoolingProgress: number | null;
  onManualCoolClick: () => void;
  onCryoAdCool: () => void;
  onCryoChargeCool: () => void;
}

export const ThermalBar: React.FC<ThermalBarProps> = ({
  state,
  metrics,
  adCoolingProgress,
  onManualCoolClick,
  onCryoAdCool,
  onCryoChargeCool,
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

  const barColor = isOverheating
    ? '#ff3355'
    : isWarm
      ? '#f5aa14'
      : '#12d6f5';

  const statusLabel = isOverheating
    ? `SOBRECALENTADO (${Math.round(metrics.thermalEfficiency * 100)}% EFF)`
    : isWarm
      ? 'TEMPERATURA ALTA'
      : 'TÉRMICA ÓPTIMA';

  return (
    <section
      aria-label="Control térmico global"
      className={`pixel-panel relative z-20 flex flex-col gap-1.5 px-3 py-2 ${
        isOverheating ? 'border-[#ff3355] bg-[#210913]' : ''
      }`}
    >
      {/* Top Row: Thermometer, Temp Value, Status */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <img src="./assets/icons/thermometer.png" alt="" className="pixelated h-5 w-5" />
          <span
            id="thermal-temp-value"
            className="font-pixel-title text-xs"
            style={{ color: barColor }}
          >
            {temp.toFixed(1)}°C
          </span>
          <span className="font-pixel-ui text-[9px] text-[#8da3cc]">
            ({metrics.netTempDeltaPerSec >= 0 ? '+' : ''}
            {metrics.netTempDeltaPerSec.toFixed(1)}°/s)
          </span>
        </div>

        <span
          className={`px-1.5 py-0.5 font-pixel-ui text-[9px] ${
            isOverheating
              ? 'animate-pulse bg-[#ff3355] text-white'
              : isWarm
                ? 'bg-[#f5aa14]/20 text-[#ffe45e]'
                : 'bg-[#12d6f5]/15 text-[#99f6ff]'
          }`}
        >
          {statusLabel}
        </span>
      </div>

      {/* Thermal Gauge Bar with 80°C Danger Marker */}
      <div className="relative h-3.5 w-full border-2 border-[#060812] bg-[#080b18] p-[1px]">
        <div
          className="h-full transition-all duration-150"
          style={{
            width: `${Math.max(3, pct)}%`,
            backgroundColor: barColor,
            boxShadow: isOverheating ? '0 0 10px #ff3355' : undefined,
          }}
        />
        {/* 80°C Threshold Tick */}
        <div
          className="pointer-events-none absolute top-0 bottom-0 w-[2px] bg-[#ff3355]"
          style={{ left: `${thresholdPct}%` }}
          title="Límite crítico: 80°C"
        />
      </div>

      {/* Action Buttons: Manual Fan Tap & Fast Rewarded-Ad / Cryo Cooling */}
      <div className="grid grid-cols-2 gap-2 pt-0.5">
        <button
          id="manual-cool-btn"
          type="button"
          onClick={onManualCoolClick}
          className="pixel-btn flex items-center justify-center gap-1.5 bg-[#123d59] py-1.5 font-pixel-ui text-[10px] text-[#99f6ff] hover:bg-[#185175]"
        >
          <PixelSprite
            src="./assets/sprites/fan_spin_sheet.png"
            frameWidth={32}
            frameHeight={32}
            frames={4}
            fps={isOverheating ? 12 : 7}
            scale={0.62}
          />
          <span>ENFRIAR (-{metrics.tapCoolPower.toFixed(0)}°C)</span>
        </button>

        {state.cryoCharges > 0 ? (
          <button
            id="cryo-charge-btn"
            type="button"
            onClick={onCryoChargeCool}
            className="pixel-btn flex items-center justify-center gap-1.5 bg-[#0e5746] py-1.5 font-pixel-ui text-[10px] text-[#a8ffd4] hover:bg-[#14755e]"
          >
            <span>CRYO INSTANT ({state.cryoCharges})</span>
          </button>
        ) : (
          <button
            id="rewarded-ad-cool-btn"
            type="button"
            disabled={adCoolingProgress !== null}
            onClick={onCryoAdCool}
            className="pixel-btn flex items-center justify-center gap-1 bg-[#7d2464] py-1.5 font-pixel-ui text-[10px] text-[#ffabf0] hover:bg-[#9e2e7e]"
          >
            <span>
              {adCoolingProgress !== null
                ? `ANUNCIO... ${adCoolingProgress}s`
                : 'ENFRIAR 100% (AD)'}
            </span>
          </button>
        )}
      </div>
    </section>
  );
};
