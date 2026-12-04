import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import type {
  ActivityLog,
  BodyMetricLog,
  HydrationLog,
  MoodLog,
  NutritionLog,
  RecordCollectionName,
  SleepLog,
} from '../types/mona';
import { USER_DATA_PREFIX } from '../utils/localCacheGuard';
import {
  activityLogInputSchema,
  bodyMetricFieldsSchema,
  bodyMetricLogInputSchema,
  dateKeySchema,
  hydrationLogInputSchema,
  ID_PATTERN,
  LIMITS,
  moodLogInputSchema,
  nutritionLogInputSchema,
  RECORD_LIMITS,
  sanitizeStringList,
  sanitizeText,
  sleepLogInputSchema,
  type ActivityLogInput,
  type BodyMetricLogInput,
  type HydrationLogInput,
  type MoodLogInput,
  type NutritionLogInput,
  type SleepLogInput,
} from '../utils/validation';
import {
  getDb,
  handleFirestoreError,
  isFirestorePermissionError,
  OperationType,
} from './firebase';

const DEFAULT_QUERY_LIMIT = 60;
const MAX_QUERY_LIMIT = 150;

export interface ListRecordOptions {
  dateKey?: string;
  limitCount?: number;
}

const recordListeners = new Set<(uid: string) => void>();

export function subscribeRecordsChanged(listener: (uid: string) => void): () => void {
  recordListeners.add(listener);
  return () => {
    recordListeners.delete(listener);
  };
}

function notifyRecordsChanged(uid: string): void {
  for (const listener of recordListeners) {
    try {
      listener(uid);
    } catch {
      // Ignore listener errors
    }
  }
}

interface StoredLocalRecord {
  id: string;
  ownerUid: string;
  dateKey: string;
  timeHHMM?: string;
  createdAtMs: number;
  updatedAtMs: number;
  payload: Record<string, unknown>;
}

function localRecordsKey(uid: string, collectionName: RecordCollectionName): string {
  return `${USER_DATA_PREFIX}${uid}:records:${collectionName}`;
}

function readLocalRecords(uid: string, collectionName: RecordCollectionName): StoredLocalRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(localRecordsKey(uid, collectionName));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredLocalRecord[]) : [];
  } catch {
    return [];
  }
}

function writeLocalRecords(
  uid: string,
  collectionName: RecordCollectionName,
  items: StoredLocalRecord[]
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      localRecordsKey(uid, collectionName),
      JSON.stringify(items.slice(0, MAX_QUERY_LIMIT))
    );
  } catch {
    // Ignore storage quota errors
  }
}

function assertValidUid(uid: string): void {
  if (!ID_PATTERN.test(uid) || uid.length > 128) {
    throw new Error('Identificador de usuário inválido.');
  }
}

function assertValidEntryId(entryId: string): void {
  if (!ID_PATTERN.test(entryId) || entryId.length > 128) {
    throw new Error('Identificador de registro inválido.');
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

function sortRecordsDesc<T extends { dateKey?: string; timeHHMM?: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const dateDiff = (b.dateKey || '').localeCompare(a.dateKey || '');
    if (dateDiff !== 0) return dateDiff;
    return (b.timeHHMM || '').localeCompare(a.timeHHMM || '');
  });
}

async function createLogDoc(
  uid: string,
  collectionName: RecordCollectionName,
  payload: Record<string, unknown>
): Promise<string> {
  assertValidUid(uid);
  const db = getDb();
  const path = `users/${uid}/${collectionName}`;
  const clean = stripUndefinedFields(payload);
  try {
    const ref = await addDoc(collection(db, 'users', uid, collectionName), {
      ...clean,
      ownerUid: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    notifyRecordsChanged(uid);
    return ref.id;
  } catch (error) {
    if (isFirestorePermissionError(error)) {
      const localId = `local_rec_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const now = Date.now();
      const existing = readLocalRecords(uid, collectionName);
      writeLocalRecords(uid, collectionName, [
        {
          id: localId,
          ownerUid: uid,
          dateKey: String(clean.dateKey || ''),
          timeHHMM: typeof clean.timeHHMM === 'string' ? clean.timeHHMM : undefined,
          createdAtMs: now,
          updatedAtMs: now,
          payload: clean,
        },
        ...existing,
      ]);
      notifyRecordsChanged(uid);
      return localId;
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

async function listLogDocs<T extends { dateKey?: string; timeHHMM?: string }>(
  uid: string,
  collectionName: RecordCollectionName,
  options: ListRecordOptions = {}
): Promise<T[]> {
  assertValidUid(uid);
  const db = getDb();
  const path = `users/${uid}/${collectionName}`;
  const clampedLimit = Math.min(
    Math.max(1, options.limitCount ?? DEFAULT_QUERY_LIMIT),
    MAX_QUERY_LIMIT
  );
  const validDateKey = options.dateKey ? dateKeySchema.parse(options.dateKey) : undefined;

  try {
    // Consulta apenas por ownerUid para funcionar com índice automático de campo único,
    // evitando falha caso os índices compostos ainda não tenham sido implantados.
    const snap = await getDocs(
      query(
        collection(db, 'users', uid, collectionName),
        where('ownerUid', '==', uid),
        limit(MAX_QUERY_LIMIT)
      )
    );
    const items = snap.docs.map((item) => ({
      id: item.id,
      ...(item.data() as Record<string, unknown>),
    })) as unknown as T[];

    const filtered = validDateKey ? items.filter((item) => item.dateKey === validDateKey) : items;
    return sortRecordsDesc(filtered).slice(0, clampedLimit);
  } catch (error) {
    if (isFirestorePermissionError(error)) {
      const localItems = readLocalRecords(uid, collectionName).map(
        (item) =>
          ({
            id: item.id,
            ownerUid: item.ownerUid,
            ...item.payload,
            createdAt: Timestamp.fromMillis(item.createdAtMs),
            updatedAt: Timestamp.fromMillis(item.updatedAtMs),
          }) as unknown as T
      );
      const filtered = validDateKey
        ? localItems.filter((item) => item.dateKey === validDateKey)
        : localItems;
      return sortRecordsDesc(filtered).slice(0, clampedLimit);
    }
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

async function updateLogDoc(
  uid: string,
  collectionName: RecordCollectionName,
  entryId: string,
  patch: Record<string, unknown>
): Promise<void> {
  assertValidUid(uid);
  assertValidEntryId(entryId);
  const db = getDb();
  const path = `users/${uid}/${collectionName}/${entryId}`;
  const clean = stripUndefinedFields(patch);
  try {
    await updateDoc(doc(db, 'users', uid, collectionName, entryId), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
    notifyRecordsChanged(uid);
  } catch (error) {
    if (isFirestorePermissionError(error)) {
      const existing = readLocalRecords(uid, collectionName);
      writeLocalRecords(
        uid,
        collectionName,
        existing.map((item) =>
          item.id === entryId
            ? {
                ...item,
                dateKey: typeof clean.dateKey === 'string' ? clean.dateKey : item.dateKey,
                timeHHMM: typeof clean.timeHHMM === 'string' ? clean.timeHHMM : item.timeHHMM,
                updatedAtMs: Date.now(),
                payload: { ...item.payload, ...clean },
              }
            : item
        )
      );
      notifyRecordsChanged(uid);
      return;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

async function deleteLogDoc(
  uid: string,
  collectionName: RecordCollectionName,
  entryId: string
): Promise<void> {
  assertValidUid(uid);
  assertValidEntryId(entryId);
  const db = getDb();
  const path = `users/${uid}/${collectionName}/${entryId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, collectionName, entryId));
    notifyRecordsChanged(uid);
  } catch (error) {
    if (isFirestorePermissionError(error)) {
      const existing = readLocalRecords(uid, collectionName);
      writeLocalRecords(
        uid,
        collectionName,
        existing.filter((item) => item.id !== entryId)
      );
      notifyRecordsChanged(uid);
      return;
    }
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function sanitizeNutritionInput(raw: NutritionLogInput): NutritionLogInput {
  return nutritionLogInputSchema.parse({
    ...raw,
    summary: sanitizeText(raw.summary, RECORD_LIMITS.NUTRITION_SUMMARY_MAX),
    items: sanitizeStringList(raw.items, RECORD_LIMITS.NUTRITION_ITEMS_MAX),
    notes: sanitizeText(raw.notes, LIMITS.NOTES_MAX),
  });
}

function sanitizeHydrationInput(raw: HydrationLogInput): HydrationLogInput {
  return hydrationLogInputSchema.parse({
    ...raw,
    notes: sanitizeText(raw.notes, LIMITS.NOTES_MAX),
  });
}

function sanitizeActivityInput(raw: ActivityLogInput): ActivityLogInput {
  return activityLogInputSchema.parse({
    ...raw,
    activityName: sanitizeText(raw.activityName, RECORD_LIMITS.ACTIVITY_NAME_MAX),
    notes: sanitizeText(raw.notes, LIMITS.NOTES_MAX),
  });
}

function sanitizeSleepInput(raw: SleepLogInput): SleepLogInput {
  return sleepLogInputSchema.parse({
    ...raw,
    notes: sanitizeText(raw.notes, LIMITS.NOTES_MAX),
  });
}

function sanitizeMoodInput(raw: MoodLogInput): MoodLogInput {
  return moodLogInputSchema.parse({
    ...raw,
    tags: sanitizeStringList(raw.tags, RECORD_LIMITS.MOOD_TAGS_MAX),
    notes: sanitizeText(raw.notes, LIMITS.NOTES_MAX),
  });
}

function sanitizeBodyMetricInput(raw: BodyMetricLogInput): BodyMetricLogInput {
  return bodyMetricLogInputSchema.parse({
    ...raw,
    notes: sanitizeText(raw.notes, LIMITS.NOTES_MAX),
  });
}

// Nutrition Logs
export async function createNutritionLog(uid: string, raw: NutritionLogInput): Promise<string> {
  const parsed = sanitizeNutritionInput(raw);
  return createLogDoc(uid, 'nutritionLogs', parsed);
}

export async function listNutritionLogs(
  uid: string,
  options?: ListRecordOptions
): Promise<NutritionLog[]> {
  return listLogDocs<NutritionLog>(uid, 'nutritionLogs', options);
}

export async function updateNutritionLog(
  uid: string,
  entryId: string,
  patch: Partial<NutritionLogInput>
): Promise<void> {
  const parsed = nutritionLogInputSchema.partial().parse({
    ...patch,
    ...(patch.summary !== undefined
      ? { summary: sanitizeText(patch.summary, RECORD_LIMITS.NUTRITION_SUMMARY_MAX) }
      : {}),
    ...(patch.items !== undefined
      ? { items: sanitizeStringList(patch.items, RECORD_LIMITS.NUTRITION_ITEMS_MAX) }
      : {}),
    ...(patch.notes !== undefined ? { notes: sanitizeText(patch.notes, LIMITS.NOTES_MAX) } : {}),
  });
  return updateLogDoc(uid, 'nutritionLogs', entryId, parsed);
}

export async function deleteNutritionLog(uid: string, entryId: string): Promise<void> {
  return deleteLogDoc(uid, 'nutritionLogs', entryId);
}

// Hydration Logs
export async function createHydrationLog(uid: string, raw: HydrationLogInput): Promise<string> {
  const parsed = sanitizeHydrationInput(raw);
  return createLogDoc(uid, 'hydrationLogs', parsed);
}

export async function listHydrationLogs(
  uid: string,
  options?: ListRecordOptions
): Promise<HydrationLog[]> {
  return listLogDocs<HydrationLog>(uid, 'hydrationLogs', options);
}

export async function updateHydrationLog(
  uid: string,
  entryId: string,
  patch: Partial<HydrationLogInput>
): Promise<void> {
  const parsed = hydrationLogInputSchema.partial().parse({
    ...patch,
    ...(patch.notes !== undefined ? { notes: sanitizeText(patch.notes, LIMITS.NOTES_MAX) } : {}),
  });
  return updateLogDoc(uid, 'hydrationLogs', entryId, parsed);
}

export async function deleteHydrationLog(uid: string, entryId: string): Promise<void> {
  return deleteLogDoc(uid, 'hydrationLogs', entryId);
}

// Activity Logs
export async function createActivityLog(uid: string, raw: ActivityLogInput): Promise<string> {
  const parsed = sanitizeActivityInput(raw);
  return createLogDoc(uid, 'activityLogs', parsed);
}

export async function listActivityLogs(
  uid: string,
  options?: ListRecordOptions
): Promise<ActivityLog[]> {
  return listLogDocs<ActivityLog>(uid, 'activityLogs', options);
}

export async function updateActivityLog(
  uid: string,
  entryId: string,
  patch: Partial<ActivityLogInput>
): Promise<void> {
  const parsed = activityLogInputSchema.partial().parse({
    ...patch,
    ...(patch.activityName !== undefined
      ? { activityName: sanitizeText(patch.activityName, RECORD_LIMITS.ACTIVITY_NAME_MAX) }
      : {}),
    ...(patch.notes !== undefined ? { notes: sanitizeText(patch.notes, LIMITS.NOTES_MAX) } : {}),
  });
  return updateLogDoc(uid, 'activityLogs', entryId, parsed);
}

export async function deleteActivityLog(uid: string, entryId: string): Promise<void> {
  return deleteLogDoc(uid, 'activityLogs', entryId);
}

// Sleep Logs
export async function createSleepLog(uid: string, raw: SleepLogInput): Promise<string> {
  const parsed = sanitizeSleepInput(raw);
  return createLogDoc(uid, 'sleepLogs', parsed);
}

export async function listSleepLogs(uid: string, options?: ListRecordOptions): Promise<SleepLog[]> {
  return listLogDocs<SleepLog>(uid, 'sleepLogs', options);
}

export async function updateSleepLog(
  uid: string,
  entryId: string,
  patch: Partial<SleepLogInput>
): Promise<void> {
  const parsed = sleepLogInputSchema.partial().parse({
    ...patch,
    ...(patch.notes !== undefined ? { notes: sanitizeText(patch.notes, LIMITS.NOTES_MAX) } : {}),
  });
  return updateLogDoc(uid, 'sleepLogs', entryId, parsed);
}

export async function deleteSleepLog(uid: string, entryId: string): Promise<void> {
  return deleteLogDoc(uid, 'sleepLogs', entryId);
}

// Mood Logs
export async function createMoodLog(uid: string, raw: MoodLogInput): Promise<string> {
  const parsed = sanitizeMoodInput(raw);
  return createLogDoc(uid, 'moodLogs', parsed);
}

export async function listMoodLogs(uid: string, options?: ListRecordOptions): Promise<MoodLog[]> {
  return listLogDocs<MoodLog>(uid, 'moodLogs', options);
}

export async function updateMoodLog(
  uid: string,
  entryId: string,
  patch: Partial<MoodLogInput>
): Promise<void> {
  const parsed = moodLogInputSchema.partial().parse({
    ...patch,
    ...(patch.tags !== undefined
      ? { tags: sanitizeStringList(patch.tags, RECORD_LIMITS.MOOD_TAGS_MAX) }
      : {}),
    ...(patch.notes !== undefined ? { notes: sanitizeText(patch.notes, LIMITS.NOTES_MAX) } : {}),
  });
  return updateLogDoc(uid, 'moodLogs', entryId, parsed);
}

export async function deleteMoodLog(uid: string, entryId: string): Promise<void> {
  return deleteLogDoc(uid, 'moodLogs', entryId);
}

// Body Metric Logs
export async function createBodyMetricLog(uid: string, raw: BodyMetricLogInput): Promise<string> {
  const parsed = sanitizeBodyMetricInput(raw);
  return createLogDoc(uid, 'bodyMetricLogs', parsed);
}

export async function listBodyMetricLogs(
  uid: string,
  options?: ListRecordOptions
): Promise<BodyMetricLog[]> {
  return listLogDocs<BodyMetricLog>(uid, 'bodyMetricLogs', options);
}

export async function updateBodyMetricLog(
  uid: string,
  entryId: string,
  patch: Partial<BodyMetricLogInput>
): Promise<void> {
  const parsed = bodyMetricFieldsSchema.partial().parse({
    ...patch,
    ...(patch.notes !== undefined ? { notes: sanitizeText(patch.notes, LIMITS.NOTES_MAX) } : {}),
  });
  return updateLogDoc(uid, 'bodyMetricLogs', entryId, parsed);
}

export async function deleteBodyMetricLog(uid: string, entryId: string): Promise<void> {
  return deleteLogDoc(uid, 'bodyMetricLogs', entryId);
}
