import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { browserLocalPersistence, getAuth, setPersistence, type Auth } from 'firebase/auth';
import {
  clearIndexedDbPersistence,
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  terminate,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

const app: FirebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const auth: Auth = getAuth(app);
void setPersistence(auth, browserLocalPersistence).catch(() => {
  // Browser may restrict persistence in private browsing modes; Firebase falls back safely.
});

const DATABASE_ID = firebaseConfig.firestoreDatabaseId;

function createFirestoreInstance(): Firestore {
  try {
    return initializeFirestore(
      app,
      {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      },
      DATABASE_ID
    );
  } catch {
    return getFirestore(app, DATABASE_ID);
  }
}

let firestoreInstance: Firestore = createFirestoreInstance();

export function getDb(): Firestore {
  return firestoreInstance;
}

export async function wipeFirestoreLocalPersistence(): Promise<void> {
  const targetDb = firestoreInstance;
  try {
    await terminate(targetDb);
    await clearIndexedDbPersistence(targetDb);
  } catch {
    // If another tab holds IndexedDB open, fallback to deleting Mona/Firestore IndexedDB stores cleanly when possible.
    if (typeof indexedDB !== 'undefined' && typeof indexedDB.databases === 'function') {
      try {
        const dbs = await indexedDB.databases();
        await Promise.all(
          dbs
            .filter((info) => info.name && info.name.startsWith('firestore'))
            .map(
              (info) =>
                new Promise<void>((resolve) => {
                  const req = indexedDB.deleteDatabase(info.name as string);
                  req.onsuccess = () => resolve();
                  req.onerror = () => resolve();
                  req.onblocked = () => resolve();
                })
            )
        );
      } catch {
        // Ignore browser-level IndexedDB restrictions
      }
    }
  } finally {
    firestoreInstance = createFirestoreInstance();
  }
}

let connectionTested = false;

export async function testFirestoreConnection(): Promise<'online' | 'offline'> {
  if (connectionTested) {
    return navigator.onLine ? 'online' : 'offline';
  }
  connectionTested = true;
  try {
    await getDocFromServer(doc(getDb(), 'test', 'connection'));
    return 'online';
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Verifique sua configuração do Firebase: cliente offline.');
      return 'offline';
    }
    // Expected permission-denied on catch-all rule confirms live Firestore reachability.
    return 'online';
  }
}

export class FirestoreFriendlyError extends Error {
  readonly code: string;
  readonly operationType: OperationType;

  constructor(message: string, code: string, operationType: OperationType) {
    super(message);
    this.name = 'FirestoreFriendlyError';
    this.code = code;
    this.operationType = operationType;
  }
}

export function extractFirestoreErrorCode(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error && typeof error.code === 'string') {
    return error.code;
  }
  const msg = error instanceof Error ? error.message : String(error ?? '');
  if (msg.includes('permission-denied') || msg.includes('Missing or insufficient permissions')) {
    return 'permission-denied';
  }
  if (msg.includes('failed-precondition') || msg.includes('requires an index')) {
    return 'failed-precondition';
  }
  if (msg.includes('unavailable') || msg.includes('offline')) {
    return 'unavailable';
  }
  return 'unknown';
}

export function isFirestorePermissionError(error: unknown): boolean {
  return extractFirestoreErrorCode(error) === 'permission-denied';
}

export function isFirestoreIndexError(error: unknown): boolean {
  return extractFirestoreErrorCode(error) === 'failed-precondition';
}

export function formatFirestoreFriendlyError(
  error: unknown,
  _operationType?: OperationType
): string {
  const code = extractFirestoreErrorCode(error);
  if (code === 'permission-denied') {
    return 'As novas regras de sincronização ainda precisam ser publicadas no Firebase. Seus dados continuam guardados localmente neste dispositivo até lá.';
  }
  if (code === 'failed-precondition') {
    return 'Este filtro ainda precisa de um índice no Firebase; os registros serão carregados pelo modo compatível.';
  }
  if (code === 'unavailable') {
    return 'Sem conexão com o servidor no momento. Suas alterações ficam protegidas localmente.';
  }
  return 'Não foi possível sincronizar com a nuvem agora. Tente novamente em instantes.';
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  _path: string | null
): never {
  const code = extractFirestoreErrorCode(error);
  const friendly = formatFirestoreFriendlyError(error, operationType);
  throw new FirestoreFriendlyError(friendly, code, operationType);
}

export { firebaseConfig };
