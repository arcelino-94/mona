import {
  addDoc,
  collection,
  getDocs,
  limit,
  query,
  serverTimestamp,
  Timestamp,
  where,
} from 'firebase/firestore';
import type { MonaEvent } from '../types/mona';
import { USER_DATA_PREFIX } from '../utils/localCacheGuard';
import {
  ID_PATTERN,
  LIMITS,
  monaEventInputSchema,
  sanitizeText,
  type MonaEventInput,
} from '../utils/validation';
import {
  getDb,
  handleFirestoreError,
  isFirestorePermissionError,
  OperationType,
} from './firebase';

const DEFAULT_EVENTS_LIMIT = 40;
const MAX_EVENTS_LIMIT = 100;

interface StoredLocalEvent {
  id: string;
  ownerUid: string;
  type: MonaEvent['type'];
  source: MonaEvent['source'];
  dateKey: string;
  conversationId?: string;
  messageId?: string;
  summary?: string;
  createdAtMs: number;
  pendingSync: boolean;
}

function localEventsKey(uid: string): string {
  return `${USER_DATA_PREFIX}${uid}:events`;
}

function readLocalEvents(uid: string): StoredLocalEvent[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(localEventsKey(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredLocalEvent[]) : [];
  } catch {
    return [];
  }
}

function writeLocalEvents(uid: string, events: StoredLocalEvent[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(localEventsKey(uid), JSON.stringify(events.slice(0, MAX_EVENTS_LIMIT)));
  } catch {
    // Ignore storage quota errors
  }
}

function toMonaEvent(item: StoredLocalEvent): MonaEvent {
  return {
    id: item.id,
    ownerUid: item.ownerUid,
    type: item.type,
    source: item.source,
    dateKey: item.dateKey,
    ...(item.conversationId ? { conversationId: item.conversationId } : {}),
    ...(item.messageId ? { messageId: item.messageId } : {}),
    ...(item.summary ? { summary: item.summary } : {}),
    createdAt: Timestamp.fromMillis(item.createdAtMs),
  };
}

function assertValidUid(uid: string): void {
  if (!ID_PATTERN.test(uid) || uid.length > 128) {
    throw new Error('Identificador de usuário inválido.');
  }
}

function stripUndefinedFields(input: Record<string, unknown>): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (value !== undefined) {
      clean[key] = value;
    }
  }
  return clean;
}

/**
 * Registra um evento operacional em users/{uid}/events com fallback local automático
 * caso as novas regras de eventos ainda não tenham sido publicadas no Firebase.
 */
export async function logEvent(uid: string, rawInput: MonaEventInput): Promise<string> {
  assertValidUid(uid);
  const parsed = monaEventInputSchema.parse({
    ...rawInput,
    summary:
      rawInput.summary !== undefined
        ? sanitizeText(rawInput.summary, LIMITS.EVENT_SUMMARY_MAX)
        : undefined,
  });

  const db = getDb();
  const path = `users/${uid}/events`;

  try {
    const ref = await addDoc(collection(db, 'users', uid, 'events'), {
      ...stripUndefinedFields(parsed),
      ownerUid: uid,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    if (isFirestorePermissionError(error)) {
      const localId = `local_ev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const existing = readLocalEvents(uid);
      const next: StoredLocalEvent = {
        id: localId,
        ownerUid: uid,
        ...parsed,
        createdAtMs: Date.now(),
        pendingSync: true,
      };
      writeLocalEvents(uid, [next, ...existing]);
      return localId;
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listRecentEvents(
  uid: string,
  limitCount = DEFAULT_EVENTS_LIMIT
): Promise<MonaEvent[]> {
  assertValidUid(uid);
  const db = getDb();
  const path = `users/${uid}/events`;
  const clampedLimit = Math.min(Math.max(1, limitCount), MAX_EVENTS_LIMIT);

  try {
    const snap = await getDocs(
      query(
        collection(db, 'users', uid, 'events'),
        where('ownerUid', '==', uid),
        limit(clampedLimit)
      )
    );

    const localItems = readLocalEvents(uid);
    const pending = localItems.filter((item) => item.pendingSync);
    if (pending.length > 0) {
      const remaining: StoredLocalEvent[] = [];
      for (const item of pending) {
        try {
          await addDoc(collection(db, 'users', uid, 'events'), {
            ownerUid: uid,
            type: item.type,
            source: item.source,
            dateKey: item.dateKey,
            ...(item.conversationId ? { conversationId: item.conversationId } : {}),
            ...(item.messageId ? { messageId: item.messageId } : {}),
            ...(item.summary ? { summary: item.summary } : {}),
            createdAt: serverTimestamp(),
          });
        } catch {
          remaining.push(item);
        }
      }
      writeLocalEvents(uid, remaining);
    }

    const items = snap.docs.map((item) => ({
      id: item.id,
      ...(item.data() as Record<string, unknown>),
    })) as MonaEvent[];

    return items.sort((a, b) => {
      const aMs = a.createdAt?.toMillis?.() ?? 0;
      const bMs = b.createdAt?.toMillis?.() ?? 0;
      return bMs - aMs;
    });
  } catch (error) {
    if (isFirestorePermissionError(error)) {
      return readLocalEvents(uid)
        .slice(0, clampedLimit)
        .map(toMonaEvent)
        .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
    }
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
