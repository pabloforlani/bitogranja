import { ALL_IAP_PRODUCTS } from '../data/catalog';
import type { BillingPurchaseResult, IapPackageDef } from '../models/game';
import type { IBillingService, IRewardedAdService } from './contracts';

/**
 * Simulated Google Play Billing service for instant testing in browser & Capacitor preview.
 * Swap with a Capacitor Google Play Billing / RevenueCat adapter implementing IBillingService
 * for production Android releases.
 */
export class SimulatedGooglePlayBillingService implements IBillingService {
  public readonly providerName = 'SimulatedGooglePlayBilling';

  public async getAvailableProducts(): Promise<IapPackageDef[]> {
    return ALL_IAP_PRODUCTS;
  }

  public async purchaseProduct(sku: string): Promise<BillingPurchaseResult> {
    const pkg = ALL_IAP_PRODUCTS.find((p) => p.sku === sku);
    if (!pkg) {
      return {
        success: false,
        sku,
        errorMessage: 'Producto no encontrado en el catálogo.',
      };
    }

    // Simulate brief Google Play Billing checkout latency
    await new Promise((resolve) => setTimeout(resolve, 650));

    return {
      success: true,
      sku,
      transactionId: `GPA.SIM-${Date.now()}-${Math.floor(Math.random() * 9999)}`,
    };
  }

  public async restorePurchases(): Promise<string[]> {
    return [];
  }
}

/**
 * Simulated Rewarded Video Ad service for Instant Cryo-Cooling.
 * Ready to swap with `@capacitor-community/admob` RewardedAd plugin.
 */
export class SimulatedRewardedAdService implements IRewardedAdService {
  public readonly providerName = 'SimulatedAdMobRewarded';

  public isAdReady(): boolean {
    return true;
  }

  public async showCoolingRewardedAd(
    onProgress?: (remainingSec: number) => void
  ): Promise<boolean> {
    const durationSec = 3;
    for (let s = durationSec; s >= 1; s--) {
      onProgress?.(s);
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
    onProgress?.(0);
    return true;
  }
}
