import React from 'react';
import {
  AMBIENT_TEMP_C,
  BILLING_CYCLE_DAYS,
  MAX_TEMP_C,
  OVERHEAT_THRESHOLD_C,
} from '../data/catalog';
import { computeThermalBreakChance } from '../engine/miningEngine';
import type { GameMetrics, GameState } from '../models/game';
import { formatUsd, formatWatts } from '../utils/format';

interface ThermalBarProps {
  state: GameState;
  metrics: GameMetrics;
  adCoolingProgress: number | null;
  onCryoAdCool: () => void;
  onCryoChargeCool: () => void;
  onPayElectricity: () => void;
}

export const ThermalBar: React.FC<ThermalBarProps> = ({
  state,
  metrics,
  adCoolingProgress,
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

  // Show peak thermal break risk across owned rigs when overheating
  const maxStress = Math.max(0, ...Object.values(state.thermalStress));
  const currentBreakRiskPct = isOverheating
    ? Math.round(computeThermalBreakChance(temp, maxStress) * 100)
    : 0;

  const monthPct = Math.round(metrics.monthProgress * 100);
  const totalDisplayedDue = state.overdueBillUsd + state.electricityBillUsd + metrics.monthlyRentDueUsd;
  const canPay = (state.overdueBillUsd + state.electricityBillUsd) > 0.005 && state.usd > 0.01;

  return (
    <section
      aria-label="Control térmico y boleta mensual de luz"
      className={`pixel-panel relative z-20 flex flex-col gap-1.5 px-3 py-2 ${
        state.isPowerCut
          ? 'border-[#f5aa14] bg-[#211507]'
          : isOverheating
            ? 'border-[#ff3355] bg-[#210913]'
            : ''
      }`}
    >
      {/* Thermal Row (NO manual tap-cooling button; relies on cooling hardware & Cryo!) */}
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1 shrink-0 w-[94px]">
          <img src="./assets/icons/thermometer.png" alt="" className="pixelated h-4 w-4" />
          <div className="leading-none">
            <div
              id="thermal-temp-value"
              className="font-pixel-title text-[10px]"
              style={{ color: barColor }}
            >
              {temp.toFixed(1)}°C
            </div>
            <div className="mt-0.5 font-pixel-ui text-[7px] text-[#8da3cc]">
              {isOverheating ? (
                <span className="text-[#ff6677]">ROTURA {currentBreakRiskPct}%</span>
              ) : (
                <span>
                  {metrics.netTempDeltaPerSec >= 0 ? '+' : ''}
                  {metrics.netTempDeltaPerSec.toFixed(1)}°/s
                </span>
              )}
            </div>
          </div>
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
            title="Límite crítico: 80°C (riesgo de rotura)"
          />
        </div>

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

      {/* 30-Day Monthly Electricity Bill Row (1 min = 1 game day) */}
      <div className="flex items-center gap-2 border-t border-[#243052]/80 pt-1.5">
        <div className="flex items-center gap-1 shrink-0 w-[94px]">
          <img src="./assets/icons/power_bill.png" alt="" className="pixelated h-4 w-4" />
          <div className="leading-none">
            <div
              id="power-bill-value"
              className={`font-pixel-title text-[9px] ${
                state.isPowerCut ? 'text-[#ff3355]' : 'text-[#ffe45e]'
              }`}
            >
              {formatUsd(state.isPowerCut ? state.overdueBillUsd : totalDisplayedDue, 2)}
            </div>
            <div className="mt-0.5 font-pixel-ui text-[8px] text-[#8da3cc]">
              {formatWatts(metrics.totalPowerWatts)}
            </div>
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-0.5 min-w-0">
          <div className="flex items-center justify-between font-pixel-ui text-[8px]">
            <span className={state.isPowerCut ? 'animate-pulse text-[#ff3355]' : 'text-[#99f6ff]'}>
              {state.isPowerCut
                ? 'DEUDA VENCIDA'
                : `DÍA ${metrics.billingDay}/${BILLING_CYCLE_DAYS}`}
            </span>
            <span className="text-[#8da3cc]">
              {state.isPowerCut
                ? 'SIN LUZ'
                : metrics.monthlyRentDueUsd > 0
                  ? `+ALQ ${formatUsd(metrics.monthlyRentDueUsd, 0)}`
                  : 'COBRO DÍA 30'}
            </span>
          </div>
          <div className="h-2.5 w-full border border-[#060812] bg-[#080b18] p-[1px]">
            <div
              className="h-full transition-all duration-200"
              style={{
                width: `${state.isPowerCut ? 100 : Math.max(3, monthPct)}%`,
                backgroundColor: state.isPowerCut
                  ? '#ff3355'
                  : metrics.billingDay >= 25
                    ? '#f5aa14'
                    : '#12d6f5',
              }}
            />
          </div>
        </div>

        <button
          id="pay-electricity-btn"
          type="button"
          disabled={!canPay}
          onClick={onPayElectricity}
          className={`pixel-btn shrink-0 px-2 py-1.5 font-pixel-title text-[7px] ${
            state.isPowerCut
              ? 'animate-pulse bg-[#ff3355] text-white hover:bg-[#ff5270]'
              : 'bg-[#174a38] text-[#a8ffd4] hover:bg-[#1e634b]'
          }`}
        >
          {state.isPowerCut ? 'RECONECTAR' : 'ADELANTAR'}
        </button>
      </div>
    </section>
  );
};
