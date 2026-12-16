import type { MarketRegime, MarketState } from '../models/game';

export const MARKET_TICK_MS = 2500;
export const MARKET_HISTORY_LENGTH = 36;
export const MIN_BTO_PRICE_USD = 0.22;
export const MAX_BTO_PRICE_USD = 4.95;

interface RegimeProfile {
  label: string;
  shortLabel: string;
  color: string;
  bgColor: string;
  drift: number; // Average % change per tick
  volatility: number; // Random % swing amplitude per tick
  minTicks: number;
  maxTicks: number;
  headlines: string[];
}

export const REGIME_PROFILES: Record<MarketRegime, RegimeProfile> = {
  BULL: {
    label: 'MERCADO ALCISTA',
    shortLabel: 'ALCISTA',
    color: '#24f58c',
    bgColor: 'rgba(36, 245, 140, 0.16)',
    drift: 0.022,
    volatility: 0.035,
    minTicks: 14,
    maxTicks: 26,
    headlines: [
      'Instituciones acumulan BTO sin pausa',
      'Tendencia alcista: sube la demanda global',
      'Inversores compran BTO ante el próximo halving',
    ],
  },
  MOON: {
    label: 'BULL RUN · EUFORIA',
    shortLabel: 'MOON 🚀',
    color: '#ffe45e',
    bgColor: 'rgba(245, 170, 20, 0.22)',
    drift: 0.052,
    volatility: 0.055,
    minTicks: 8,
    maxTicks: 14,
    headlines: [
      '¡BULL RUN! BTO rompe resistencia histórica',
      '¡EUFORIA! Buen momento para tomar ganancias',
      'Rally parabólico en el mercado BTO/USD',
    ],
  },
  NEUTRAL: {
    label: 'MERCADO LATERAL',
    shortLabel: 'LATERAL',
    color: '#12d6f5',
    bgColor: 'rgba(18, 214, 245, 0.15)',
    drift: 0.0,
    volatility: 0.026,
    minTicks: 10,
    maxTicks: 20,
    headlines: [
      'Mercado lateral consolidando precio',
      'Volumen equilibrado entre compradores y mineros',
      'Calma tensa en el exchange de Bitocoin',
    ],
  },
  BEAR: {
    label: 'MERCADO BAJISTA',
    shortLabel: 'BAJISTA',
    color: '#ff6677',
    bgColor: 'rgba(255, 51, 85, 0.18)',
    drift: -0.022,
    volatility: 0.036,
    minTicks: 14,
    maxTicks: 26,
    headlines: [
      'Mercado bajista: ballenas liquidan BTO',
      'FUD regulatorio presiona el precio a la baja',
      'Cuidado con la luz: BTO cotiza en descenso',
    ],
  },
  CRASH: {
    label: 'CRASH · CAPITULACIÓN',
    shortLabel: 'CRASH ⚠',
    color: '#ff3355',
    bgColor: 'rgba(255, 51, 85, 0.3)',
    drift: -0.05,
    volatility: 0.055,
    minTicks: 7,
    maxTicks: 12,
    headlines: [
      '¡DESPLOME! Pánico vendedor en BTO/USD',
      '¡CRASH CRIPTO! Oportunidad de comprar barato',
      'Capitulación masiva: guardá USD para la luz',
    ],
  },
};

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Picks next market cycle using weighted Markov transitions so bull and bear markets
 * alternate naturally and extremes mean-revert instead of getting stuck.
 */
function pickNextRegime(current: MarketRegime, priceUsd: number): MarketRegime {
  // Force mean-reversion bias near extreme boundaries
  if (priceUsd >= 3.7) {
    return Math.random() < 0.72 ? 'BEAR' : 'CRASH';
  }
  if (priceUsd <= 0.42) {
    return Math.random() < 0.75 ? 'BULL' : 'MOON';
  }

  const transitions: Record<MarketRegime, Array<{ regime: MarketRegime; weight: number }>> = {
    NEUTRAL: [
      { regime: 'BULL', weight: 38 },
      { regime: 'BEAR', weight: 36 },
      { regime: 'MOON', weight: 10 },
      { regime: 'CRASH', weight: 10 },
      { regime: 'NEUTRAL', weight: 6 },
    ],
    BULL: [
      { regime: 'MOON', weight: 28 },
      { regime: 'NEUTRAL', weight: 34 },
      { regime: 'BEAR', weight: 30 },
      { regime: 'CRASH', weight: 8 },
    ],
    MOON: [
      { regime: 'BEAR', weight: 46 },
      { regime: 'CRASH', weight: 26 },
      { regime: 'NEUTRAL', weight: 28 },
    ],
    BEAR: [
      { regime: 'CRASH', weight: 22 },
      { regime: 'NEUTRAL', weight: 36 },
      { regime: 'BULL', weight: 36 },
      { regime: 'MOON', weight: 6 },
    ],
    CRASH: [
      { regime: 'BULL', weight: 45 },
      { regime: 'NEUTRAL', weight: 38 },
      { regime: 'MOON', weight: 17 },
    ],
  };

  const options = transitions[current];
  const totalWeight = options.reduce((acc, o) => acc + o.weight, 0);
  let r = Math.random() * totalWeight;
  for (const opt of options) {
    r -= opt.weight;
    if (r <= 0) return opt.regime;
  }
  return 'NEUTRAL';
}

export function createInitialMarketState(nowMs: number = Date.now()): MarketState {
  // Seed a realistic initial 18-point history around $1.00 USD
  const history: number[] = [];
  let p = 0.94;
  for (let i = 0; i < 18; i++) {
    p = Math.max(0.75, Math.min(1.25, p * (1 + (Math.random() - 0.48) * 0.04)));
    history.push(Number(p.toFixed(3)));
  }
  const latest = history[history.length - 1];
  const prev = history[history.length - 2] ?? latest;

  return {
    priceUsd: latest,
    previousPriceUsd: prev,
    regime: 'NEUTRAL',
    ticksRemainingInRegime: randomInt(7, 13),
    headline: REGIME_PROFILES.NEUTRAL.headlines[0],
    history,
    sessionHigh: Math.max(...history),
    sessionLow: Math.min(...history),
    lastUpdatedAt: nowMs,
  };
}

/**
 * Advances the BTO/USD market by 1 random tick, switching between Bull, Moon,
 * Neutral, Bear, and Crash regimes organically.
 */
export function stepMarketTick(market: MarketState, nowMs: number = Date.now()): {
  nextMarket: MarketState;
  regimeChanged: boolean;
} {
  let regime = market.regime;
  let ticksRemaining = market.ticksRemainingInRegime - 1;
  let headline = market.headline;
  let regimeChanged = false;

  if (ticksRemaining <= 0) {
    regime = pickNextRegime(market.regime, market.priceUsd);
    const prof = REGIME_PROFILES[regime];
    ticksRemaining = randomInt(prof.minTicks, prof.maxTicks);
    headline = pickRandom(prof.headlines);
    regimeChanged = regime !== market.regime;
  }

  const profile = REGIME_PROFILES[regime];
  // Triangular-ish random noise in [-1, 1]
  const noise = (Math.random() + Math.random() - 1) * profile.volatility;

  // Soft elastic pull toward $1.15 equilibrium so prices stay dramatic yet playable
  const equilibrium = 1.15;
  const pull = ((equilibrium - market.priceUsd) / equilibrium) * 0.012;

  const pctChange = profile.drift + noise + pull;
  let nextPrice = market.priceUsd * (1 + pctChange);
  nextPrice = Math.min(MAX_BTO_PRICE_USD, Math.max(MIN_BTO_PRICE_USD, nextPrice));
  nextPrice = Number(nextPrice.toFixed(3));

  const nextHistory = [...market.history, nextPrice].slice(-MARKET_HISTORY_LENGTH);

  return {
    regimeChanged,
    nextMarket: {
      priceUsd: nextPrice,
      previousPriceUsd: market.priceUsd,
      regime,
      ticksRemainingInRegime: ticksRemaining,
      headline,
      history: nextHistory,
      sessionHigh: Math.max(market.sessionHigh, nextPrice),
      sessionLow: Math.min(market.sessionLow, nextPrice),
      lastUpdatedAt: nowMs,
    },
  };
}

/**
 * Computes liquidation price for a leveraged LONG or SHORT position (90% maintenance margin buffer).
 */
export function computeLiquidationPrice(
  side: 'LONG' | 'SHORT',
  entryPrice: number,
  leverage: number
): number {
  const moveFraction = 0.9 / Math.max(1, leverage);
  const raw =
    side === 'LONG'
      ? entryPrice * (1 - moveFraction)
      : entryPrice * (1 + moveFraction);
  return Number(Math.max(0.01, raw).toFixed(3));
}

export interface PositionPnlSnapshot {
  pnlUsd: number;
  roePct: number;
  equityUsd: number;
  isLiquidated: boolean;
}

export function computePositionPnl(
  pos: { side: 'LONG' | 'SHORT'; leverage: number; marginUsd: number; entryPrice: number; liquidationPrice: number },
  currentPrice: number
): PositionPnlSnapshot {
  const priceChangeRatio =
    pos.side === 'LONG'
      ? (currentPrice - pos.entryPrice) / pos.entryPrice
      : (pos.entryPrice - currentPrice) / pos.entryPrice;

  const pnlUsd = pos.marginUsd * pos.leverage * priceChangeRatio;
  const equityUsd = Math.max(0, pos.marginUsd + pnlUsd);
  const roePct = (pnlUsd / Math.max(0.01, pos.marginUsd)) * 100;

  const hitLiq =
    pos.side === 'LONG'
      ? currentPrice <= pos.liquidationPrice
      : currentPrice >= pos.liquidationPrice;

  const isLiquidated = hitLiq || equityUsd <= 0.01;

  return {
    pnlUsd: isLiquidated ? -pos.marginUsd : pnlUsd,
    roePct: isLiquidated ? -100 : roePct,
    equityUsd: isLiquidated ? 0 : equityUsd,
    isLiquidated,
  };
}

