import {
  getRedirectResult,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import {
  clearUserScopedStorage,
  recordActiveUidMarker,
} from '../utils/localCacheGuard';
import { auth, wipeFirestoreLocalPersistence } from './firebase';

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

export interface SignInOutcome {
  mode: 'popup' | 'redirect_initiated';
  user?: User;
}

export async function signInWithGooglePopup(): Promise<SignInOutcome> {
  try {
    const credential = await signInWithPopup(auth, googleProvider);
    recordActiveUidMarker(window.localStorage, credential.user.uid);
    return { mode: 'popup', user: credential.user };
  } catch (error: unknown) {
    const code = (error as { code?: string })?.code ?? '';
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      await signInWithRedirect(auth, googleProvider);
      return { mode: 'redirect_initiated' };
    }
    throw error;
  }
}

export async function signInWithGoogleRedirect(): Promise<void> {
  await signInWithRedirect(auth, googleProvider);
}

export async function completeGoogleRedirectSignIn(): Promise<User | null> {
  const result = await getRedirectResult(auth);
  if (result?.user) {
    const wipedPrevious = recordActiveUidMarker(window.localStorage, result.user.uid);
    if (wipedPrevious) {
      await wipeFirestoreLocalPersistence();
    }
    return result.user;
  }
  return null;
}

export async function handleActiveUserSessionGuard(user: User | null): Promise<void> {
  if (!user) return;
  const wipedPrevious = recordActiveUidMarker(window.localStorage, user.uid);
  if (wipedPrevious) {
    clearUserScopedStorage(window.sessionStorage);
    await wipeFirestoreLocalPersistence();
    recordActiveUidMarker(window.localStorage, user.uid);
  }
}

export async function signOutAndClearLocalCache(): Promise<void> {
  clearUserScopedStorage(window.localStorage);
  clearUserScopedStorage(window.sessionStorage);
  await signOut(auth);
  await wipeFirestoreLocalPersistence();
}

export function formatAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'A janela de login foi fechada antes da conclusão. Tente novamente ou use o login por redirecionamento.';
    case 'auth/popup-blocked':
      return 'O navegador bloqueou o popup. Estamos redirecionando para o login seguro do Google.';
    case 'auth/network-request-failed':
      return 'Sem conexão com a internet para validar sua conta Google. Verifique sua rede e tente novamente.';
    case 'auth/unauthorized-domain':
      return 'Este domínio ainda não está autorizado nas configurações do Firebase Authentication.';
    case 'auth/cancelled-popup-request':
      return 'Outra tentativa de login já estava aberta. Aguarde um instante.';
    default:
      return 'Não foi possível concluir o login com o Google. Você pode tentar novamente ou usar a opção por redirecionamento.';
  }
}
