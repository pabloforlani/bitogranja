import { LocalGuestAuthService } from './authService';
import {
  SimulatedGooglePlayBillingService,
  SimulatedRewardedAdService,
} from './billingService';
import type {
  IAuthService,
  IBillingService,
  ILeaderboardService,
  IPersistenceService,
  IRewardedAdService,
} from './contracts';
import { LocalLeaderboardService } from './leaderboardService';
import { LocalStoragePersistenceService } from './persistenceService';

export interface ServiceRegistry {
  auth: IAuthService;
  persistence: IPersistenceService;
  billing: IBillingService;
  ads: IRewardedAdService;
  leaderboard: ILeaderboardService;
}

export const services: ServiceRegistry = {
  auth: new LocalGuestAuthService(),
  persistence: new LocalStoragePersistenceService(),
  billing: new SimulatedGooglePlayBillingService(),
  ads: new SimulatedRewardedAdService(),
  leaderboard: new LocalLeaderboardService(),
};
