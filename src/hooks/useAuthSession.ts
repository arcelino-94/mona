import { onAuthStateChanged, type User } from 'firebase/auth';
import { useCallback, useEffect, useState } from 'react';
import {
  completeGoogleRedirectSignIn,
  formatAuthError,
  handleActiveUserSessionGuard,
  signInWithGooglePopup,
  signInWithGoogleRedirect,
  signOutAndClearLocalCache,
} from '../services/auth.service';
import { auth, testFirestoreConnection } from '../services/firebase';
import { ensureUserAccountBootstrap } from '../services/user-data.service';
import type { UserDataBundle } from '../types/mona';

export interface AuthSessionState {
  firebaseUser: User | null;
  bundle: UserDataBundle | null;
  loading: boolean;
  signingIn: boolean;
  authError: string | null;
  connectionStatus: 'checking' | 'online' | 'offline';
  loginWithPopup: () => Promise<void>;
  loginWithRedirect: () => Promise<void>;
  logoutAndWipe: () => Promise<void>;
  reloadBundle: () => Promise<void>;
  clearAuthError: () => void;
}

export function useAuthSession(): AuthSessionState {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [bundle, setBundle] = useState<UserDataBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<'checking' | 'online' | 'offline'>(
    'checking'
  );

  const loadUserBundle = useCallback(async (user: User) => {
    await handleActiveUserSessionGuard(user);
    const data = await ensureUserAccountBootstrap(user);
    setBundle(data);
  }, []);

  useEffect(() => {
    let active = true;

    void testFirestoreConnection().then((status) => {
      if (active) setConnectionStatus(status);
    });

    void completeGoogleRedirectSignIn().catch((err) => {
      if (active) setAuthError(formatAuthError(err));
    });

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      setFirebaseUser(user);
      if (!user) {
        setBundle(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setAuthError(null);
      try {
        await loadUserBundle(user);
      } catch (err) {
        if (active) {
          setAuthError(
            err instanceof Error
              ? err.message
              : 'Erro ao carregar seus dados iniciais no Firestore.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [loadUserBundle]);

  const loginWithPopup = useCallback(async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithGooglePopup();
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setSigningIn(false);
    }
  }, []);

  const loginWithRedirect = useCallback(async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithGoogleRedirect();
    } catch (err) {
      setAuthError(formatAuthError(err));
      setSigningIn(false);
    }
  }, []);

  const logoutAndWipe = useCallback(async () => {
    setLoading(true);
    setAuthError(null);
    try {
      await signOutAndClearLocalCache();
      setBundle(null);
      setFirebaseUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const reloadBundle = useCallback(async () => {
    if (!auth.currentUser) return;
    const data = await ensureUserAccountBootstrap(auth.currentUser);
    setBundle(data);
  }, []);

  return {
    firebaseUser,
    bundle,
    loading,
    signingIn,
    authError,
    connectionStatus,
    loginWithPopup,
    loginWithRedirect,
    logoutAndWipe,
    reloadBundle,
    clearAuthError: () => setAuthError(null),
  };
}
