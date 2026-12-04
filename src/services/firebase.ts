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

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export { firebaseConfig };
