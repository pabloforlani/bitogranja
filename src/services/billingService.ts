import { ALL_STATIC_IAP_PRODUCTS, getOfflineUpgradePackage } from '../data/catalog';
import type { BillingPurchaseResult, IapPackageDef, RewardedAdKind } from '../models/game';
import type { IBillingService, IRewardedAdService } from './contracts';

export type SimulatedAdFormat = 'rewarded' | 'interstitial';

export interface SimulatedAdRequest {
  id: string;
  format: SimulatedAdFormat;
  adUnitId: string;
  placementLabel: string;
  rewardLabel?: string;
  durationSec: number;
  onTick?: (remainingSec: number) => void;
  finish: (completed: boolean) => void;
}

type AdModalListener = (req: SimulatedAdRequest | null) => void;

/**
 * Lightweight test-mode event bus connecting every Ad API invocation
 * (`showRewardedVideo`, `showInterstitial`) to the global `SimulatedAdModal` UI.
 */
class SimulatedAdPreviewBus {
  private listeners = new Set<AdModalListener>();
  private activeRequest: SimulatedAdRequest | null = null;

  public subscribe(listener: AdModalListener): () => void {
    this.listeners.add(listener);
    listener(this.activeRequest);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public hasListeners(): boolean {
    return this.listeners.size > 0;
  }

  public open(request: SimulatedAdRequest): void {
    this.activeRequest = request;
    for (const listener of this.listeners) {
      listener(request);
    }
  }

  public clear(requestId: string): void {
    if (this.activeRequest?.id === requestId) {
      this.activeRequest = null;
      for (const listener of this.listeners) {
        listener(null);
      }
    }
  }
}

export const simulatedAdBus = new SimulatedAdPreviewBus();

/**
 * Simulated Google Play Billing service supporting:
 * - Remove Forced Ads ($0.50)
 * - Auto-Pay Power Debit ($1.99)
 * - Tiered +1h Offline Mining upgrades (bitogranja_offline_hour_lvl_N)
 * - Virtual USD booster packs ($0.50 - $4.99)
 */
export class SimulatedGooglePlayBillingService implements IBillingService {
  public readonly providerName = 'SimulatedGooglePlayBilling';

  public async getAvailableProducts(): Promise<IapPackageDef[]> {
    return ALL_STATIC_IAP_PRODUCTS;
  }

  public async purchaseProduct(sku: string): Promise<BillingPurchaseResult> {
    const isDynamicOffline = sku.startsWith('bitogranja_offline_hour_lvl_');
    let pkg: IapPackageDef | undefined = ALL_STATIC_IAP_PRODUCTS.find((p) => p.sku === sku);
    if (!pkg && isDynamicOffline) {
      const lvlNum = Number(sku.replace('bitogranja_offline_hour_lvl_', ''));
      if (Number.isFinite(lvlNum) && lvlNum >= 1) {
        pkg = getOfflineUpgradePackage(lvlNum - 1);
      }
    }

    if (!pkg) {
      return {
        success: false,
        sku,
        errorMessage: 'Producto no encontrado en Google Play Billing.',
      };
    }

    await new Promise((resolve) => setTimeout(resolve, 550));

    return {
      success: true,
      sku,
      transactionId: `GPA.SIM-${Date.now()}-${Math.floor(Math.random() * 9999)}`,
      validatedAporte: pkg.priceUsd,
    };
  }

  public async restorePurchases(): Promise<string[]> {
    return [];
  }
}

const REWARDED_AD_METADATA: Record<
  RewardedAdKind,
  { placementLabel: string; rewardLabel: string; durationSec: number }
> = {
  cool: {
    placementLabel: 'Video Recompensado · Enfriamiento Criogénico',
    rewardLabel: 'Restaura la temperatura de todos tus rigs a 28°C',
    durationSec: 5,
  },
  harvest_boost: {
    placementLabel: 'Video Recompensado · Acelerador de Cosecha',
    rewardLabel: 'Activa x2 Hashrate y producción BTO durante 3 minutos',
    durationSec: 5,
  },
  extra_energy: {
    placementLabel: 'Video Recompensado · Energía Subsidiada',
    rewardLabel: 'Reduce -60% el consumo eléctrico de la boleta por 3 minutos',
    durationSec: 5,
  },
};

/**
 * Simulated Google AdMob Test-Mode Service.
 * Every call to `showRewardedVideo` or `showInterstitial` triggers the global
 * `SimulatedAdModal` preview with a live close countdown timer.
 */
export class SimulatedRewardedAdService implements IRewardedAdService {
  public readonly providerName = 'SimulatedAdMob (Test Mode Preview)';

  public isAdReady(): boolean {
    return true;
  }

  public async showRewardedVideo(
    kind: RewardedAdKind,
    onProgress?: (remainingSec: number) => void
  ): Promise<boolean> {
    const meta = REWARDED_AD_METADATA[kind];

    if (!simulatedAdBus.hasListeners()) {
      for (let s = meta.durationSec; s >= 1; s--) {
        onProgress?.(s);
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
      onProgress?.(0);
      return true;
    }

    return new Promise<boolean>((resolve) => {
      const reqId = `ad_rew_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      simulatedAdBus.open({
        id: reqId,
        format: 'rewarded',
        adUnitId: 'ca-app-pub-3940256099942544/5224354917',
        placementLabel: meta.placementLabel,
        rewardLabel: meta.rewardLabel,
        durationSec: meta.durationSec,
        onTick: onProgress,
        finish: (completed) => {
          onProgress?.(0);
          simulatedAdBus.clear(reqId);
          resolve(completed);
        },
      });
    });
  }

  public async showInterstitial(
    placementLabel = 'Intersticial · Transición Mapa ↔ Mercado'
  ): Promise<boolean> {
    if (!simulatedAdBus.hasListeners()) {
      return true;
    }

    return new Promise<boolean>((resolve) => {
      const reqId = `ad_int_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      simulatedAdBus.open({
        id: reqId,
        format: 'interstitial',
        adUnitId: 'ca-app-pub-3940256099942544/1033173712',
        placementLabel,
        durationSec: 4,
        finish: (completed) => {
          simulatedAdBus.clear(reqId);
          resolve(completed);
        },
      });
    });
  }
}
