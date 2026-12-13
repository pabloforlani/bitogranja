/**
 * Formatting helpers for Hashes (MH/s -> GH/s -> TH/s -> PH/s),
 * Bitocoins (BTO), USD ($), Power (W -> kW), and countdown timers.
 */

export function formatHashrate(mhs: number): string {
  if (!Number.isFinite(mhs) || mhs <= 0) return '0.0 MH/s';
  if (mhs < 1000) {
    return `${mhs.toFixed(mhs < 100 ? 1 : 0)} MH/s`;
  }
  const ghs = mhs / 1000;
  if (ghs < 1000) {
    return `${ghs.toFixed(ghs < 10 ? 2 : 1)} GH/s`;
  }
  const ths = ghs / 1000;
  if (ths < 1000) {
    return `${ths.toFixed(ths < 10 ? 2 : 1)} TH/s`;
  }
  const phs = ths / 1000;
  return `${phs.toFixed(2)} PH/s`;
}

export function formatBto(amount: number, decimals = 2): string {
  if (!Number.isFinite(amount)) return '0';
  const abs = Math.abs(amount);
  if (abs < 1000) {
    return amount.toFixed(abs < 10 ? decimals : abs < 100 ? 1 : 0);
  }
  if (abs < 1_000_000) {
    return `${(amount / 1000).toFixed(2)}K`;
  }
  if (abs < 1_000_000_000) {
    return `${(amount / 1_000_000).toFixed(2)}M`;
  }
  return `${(amount / 1_000_000_000).toFixed(2)}B`;
}

export function formatUsd(amount: number, decimals = 2): string {
  if (!Number.isFinite(amount)) return '$0.00';
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(amount);
  if (abs < 1000) {
    return `${sign}$${abs.toFixed(decimals)}`;
  }
  if (abs < 1_000_000) {
    return `${sign}$${(abs / 1000).toFixed(2)}K`;
  }
  if (abs < 1_000_000_000) {
    return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
  }
  return `${sign}$${(abs / 1_000_000_000).toFixed(2)}B`;
}

export function formatWatts(watts: number): string {
  if (!Number.isFinite(watts) || watts <= 0) return '0 W';
  if (watts < 1000) return `${Math.round(watts)} W`;
  return `${(watts / 1000).toFixed(2)} kW`;
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}
