import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type QueryConstraint,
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
import { getDb, handleFirestoreError, OperationType } from './firebase';

const DEFAULT_QUERY_LIMIT = 60;
const MAX_QUERY_LIMIT = 150;

export interface ListRecordOptions {
  dateKey?: string;
  limitCount?: number;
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

async function createLogDoc(
  uid: string,
  collectionName: RecordCollectionName,
  payload: Record<string, unknown>
): Promise<string> {
  assertValidUid(uid);
  const db = getDb();
  const path = `users/${uid}/${collectionName}`;
  try {
    const ref = await addDoc(collection(db, 'users', uid, collectionName), {
      ...stripUndefinedFields(payload),
      ownerUid: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

async function listLogDocs<T>(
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

  const constraints: QueryConstraint[] = [where('ownerUid', '==', uid)];
  if (options.dateKey) {
    const validDateKey = dateKeySchema.parse(options.dateKey);
    constraints.push(where('dateKey', '==', validDateKey));
  } else {
    constraints.push(orderBy('dateKey', 'desc'));
  }
  constraints.push(limit(clampedLimit));

  try {
    const snap = await getDocs(query(collection(db, 'users', uid, collectionName), ...constraints));
    return snap.docs.map((item) => ({
      id: item.id,
      ...(item.data() as Record<string, unknown>),
    })) as T[];
  } catch (error) {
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
  try {
    await updateDoc(doc(db, 'users', uid, collectionName, entryId), {
      ...stripUndefinedFields(patch),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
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
  } catch (error) {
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
