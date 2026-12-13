import { LocalGuestAuthService } from './authService';
import {
  SimulatedGooglePlayBillingService,
  SimulatedRewardedAdService,
} from './billingService';
import type {
  IAuthService,
  IBillingService,
  IPersistenceService,
  IRewardedAdService,
} from './contracts';
import { LocalStoragePersistenceService } from './persistenceService';

export interface ServiceRegistry {
  auth: IAuthService;
  persistence: IPersistenceService;
  billing: IBillingService;
  ads: IRewardedAdService;
}

/**
 * Central decoupled service registry.
 * To enable Firebase Auth, Firestore, and live Google Play Billing in Android builds,
 * swap the adapter instances below without modifying UI or simulation code.
 */
export const services: ServiceRegistry = {
  auth: new LocalGuestAuthService(),
  persistence: new LocalStoragePersistenceService(),
  billing: new SimulatedGooglePlayBillingService(),
  ads: new SimulatedRewardedAdService(),
};
