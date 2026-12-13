import type { AuthUser } from '../models/game';
import type { IAuthService } from './contracts';

const PLAYER_ID_KEY = 'bitogranja_player_uid';

/**
 * Local Guest Authentication Service.
 * Drop-in replacement ready for Firebase Authentication (`firebase/auth` signInAnonymously
 * or Google Play Games Services credential link).
 */
export class LocalGuestAuthService implements IAuthService {
  public readonly providerName = 'LocalGuestAuth (Firebase Auth Ready)';

  public async getCurrentUser(): Promise<AuthUser> {
    let uid = '';
    try {
      uid = localStorage.getItem(PLAYER_ID_KEY) ?? '';
      if (!uid) {
        uid = `bito_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
        localStorage.setItem(PLAYER_ID_KEY, uid);
      }
    } catch {
      uid = 'bito_offline_guest';
    }

    return {
      uid,
      displayName: `Minero #${uid.slice(-4).toUpperCase()}`,
      provider: 'local_guest',
      isAnonymous: true,
    };
  }

  public async signInAnonymously(): Promise<AuthUser> {
    return this.getCurrentUser();
  }

  public async signOut(): Promise<void> {
    // No-op in guest mode; FirebaseAuthAdapter would call auth.signOut()
  }
}

/**
 * Blueprint adapter for Firebase Authentication.
 * Uncomment and wire `firebase/auth` once your Firebase project credentials are configured.
 */
export class FirebaseAuthAdapter implements IAuthService {
  public readonly providerName = 'FirebaseAuth';

  public async getCurrentUser(): Promise<AuthUser> {
    throw new Error('FirebaseAuthAdapter requiere configurar firebaseConfig en src/services/firebaseConfig.ts');
  }

  public async signInAnonymously(): Promise<AuthUser> {
    throw new Error('FirebaseAuthAdapter requiere configurar firebaseConfig en src/services/firebaseConfig.ts');
  }

  public async signOut(): Promise<void> {
    // await signOut(getAuth());
  }
}
