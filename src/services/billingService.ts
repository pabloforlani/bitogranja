import { ALL_STATIC_IAP_PRODUCTS, getOfflineUpgradePackage } from '../data/catalog';
import type { BillingPurchaseResult, IapPackageDef, RewardedAdKind } from '../models/game';
import type { IBillingService, IRewardedAdService } from './contracts';

/**
 * Simulated Google Play Billing service supporting:
 * - Remove Forced Ads ($0.50)
 * - Auto-Pay Power Debit ($1.99)
 * - Tiered +1h Offline Mining upgrades (bitogranja_offline_hour_lvl_N)
 * - Virtual USD booster packs ($0.50 - $4.99)
 *
 * In production, purchaseToken is sent to Cloud Function `verifyPlayBillingPurchase`
 * which verifies the receipt with Google Play Developer API and atomically updates
 * `usd`, entitlements, `totalAportes`, and `nivelInversor` in Firestore.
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

/**
 * Simulated Google AdMob Rewarded Video service.
 * Always optional — even when the user bought Remove Forced Ads.
 */
export class SimulatedRewardedAdService implements IRewardedAdService {
  public readonly providerName = 'SimulatedAdMobRewarded';

  public isAdReady(): boolean {
    return true;
  }

  public async showRewardedVideo(
    _kind: RewardedAdKind,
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
