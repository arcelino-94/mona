import type { User } from 'firebase/auth';
import {
  deleteField,
  doc,
  getDoc,
  serverTimestamp,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_HABIT_COLORS,
  DEFAULT_HABIT_REMINDERS,
  DEFAULT_TIMEZONE,
  DEFAULT_TRACKED_HABITS,
  type CloudSyncStatus,
  type HealthProfile,
  type UserAccount,
  type UserDataBundle,
  type UserPreferences,
  type UserProfile,
} from '../types/mona';
import { USER_DATA_PREFIX } from '../utils/localCacheGuard';
import {
  healthProfileFormSchema,
  LIMITS,
  preferencesFormSchema,
  profileFormSchema,
  sanitizeStringList,
  sanitizeText,
  type HealthProfileFormInput,
  type PreferencesFormInput,
  type ProfileFormInput,
} from '../utils/validation';
import {
  getDb,
  handleFirestoreError,
  isFirestorePermissionError,
  OperationType,
} from './firebase';
import { mapLevelToAcidaIntensity } from './mona-personality';

export const PRIVACY_POLICY_VERSION = '1.0-mona-fase1';

export interface SaveSyncResult {
  syncStatus: CloudSyncStatus;
}

function localProfileKey(uid: string): string {
  return `${USER_DATA_PREFIX}${uid}:profile:main`;
}

function localPreferencesKey(uid: string): string {
  return `${USER_DATA_PREFIX}${uid}:preferences:main`;
}

interface LocalCachedPatch<T> {
  pendingSync: boolean;
  updatedAtIso: string;
  data: T;
}

function readLocalPatch<T>(key: string): LocalCachedPatch<T> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as LocalCachedPatch<T>;
  } catch {
    return null;
  }
}

function writeLocalPatch<T>(key: string, data: T, pendingSync: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: LocalCachedPatch<T> = {
      pendingSync,
      updatedAtIso: new Date().toISOString(),
      data,
    };
    window.localStorage.setItem(key, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

function clearLocalPatch(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore
  }
}

function buildDefaultNickname(user: User): string {
  const source = user.displayName || user.email?.split('@')[0] || 'Pessoa';
  const firstWord = source.trim().split(/\s+/)[0] || 'Pessoa';
  return sanitizeText(firstWord, LIMITS.NICKNAME_MAX);
}

export function normalizeUserProfile(raw: Partial<UserProfile>, uid: string): UserProfile {
  return {
    ownerUid: raw.ownerUid || uid,
    nickname: raw.nickname || 'Pessoa',
    age: raw.age,
    heightCm: raw.heightCm,
    currentWeightKg: raw.currentWeightKg,
    targetWeightKg: raw.targetWeightKg,
    biologicalSex: raw.biologicalSex || 'not_informed',
    timezone: raw.timezone || DEFAULT_TIMEZONE,
    goals: Array.isArray(raw.goals) ? raw.goals : ['acompanhamento_geral'],
    trackedHabits: Array.isArray(raw.trackedHabits) ? raw.trackedHabits : DEFAULT_TRACKED_HABITS,
    workRoutine: raw.workRoutine || 'not_informed',
    wakeTimeHabitual: raw.wakeTimeHabitual,
    sleepTimeHabitual: raw.sleepTimeHabitual,
    preferredWorkoutTime: raw.preferredWorkoutTime,
    weightUnit: raw.weightUnit || 'kg',
    volumeUnit: raw.volumeUnit || 'ml',
    dailyWaterGoalMl: raw.dailyWaterGoalMl ?? 2000,
    dailyCaloriesGoalKcal: raw.dailyCaloriesGoalKcal,
    dailyProteinGoalG: raw.dailyProteinGoalG,
    dailyMealsGoalCount: raw.dailyMealsGoalCount,
    dailySleepGoalHours: raw.dailySleepGoalHours,
    weeklyWorkoutGoalDays: raw.weeklyWorkoutGoalDays,
    dietaryRestrictions: Array.isArray(raw.dietaryRestrictions) ? raw.dietaryRestrictions : [],
    foodPreferences: Array.isArray(raw.foodPreferences) ? raw.foodPreferences : [],
    allergies: Array.isArray(raw.allergies) ? raw.allergies : [],
    createdAt: raw.createdAt || Timestamp.now(),
    updatedAt: raw.updatedAt || Timestamp.now(),
  };
}

export function normalizeUserPreferences(raw: Partial<UserPreferences>, uid: string): UserPreferences {
  const level = raw.provocationIntensity ?? 2;
  return {
    ownerUid: raw.ownerUid || uid,
    personality: raw.personality || 'amiga',
    provocationIntensity: level,
    acidaIntensity: raw.acidaIntensity || mapLevelToAcidaIntensity(level),
    motivationalFrequency: raw.motivationalFrequency || 'medium',
    allowProfanity: raw.allowProfanity ?? false,
    useEmojis: raw.useEmojis ?? false,
    responseLength: raw.responseLength || 'medium',
    encouragementStyle: raw.encouragementStyle || 'support',
    avoidedTopics: Array.isArray(raw.avoidedTopics) ? raw.avoidedTopics : [],
    themeMode: raw.themeMode || 'system',
    proactiveOnOpen: raw.proactiveOnOpen ?? true,
    notificationsEnabled: raw.notificationsEnabled ?? true,
    quietHoursStart: raw.quietHoursStart || '22:00',
    quietHoursEnd: raw.quietHoursEnd || '08:00',
    proactiveDailyLimit: raw.proactiveDailyLimit ?? 2,
    habitReminders: {
      ...DEFAULT_HABIT_REMINDERS,
      ...(raw.habitReminders || {}),
    },
    habitColors: {
      ...DEFAULT_HABIT_COLORS,
      ...(raw.habitColors || {}),
    },
    notificationsPausedUntil: raw.notificationsPausedUntil,
    createdAt: raw.createdAt || Timestamp.now(),
    updatedAt: raw.updatedAt || Timestamp.now(),
  };
}

function buildProfileFirestorePayload(parsed: ProfileFormInput): Record<string, unknown> {
  return {
    nickname: parsed.nickname,
    biologicalSex: parsed.biologicalSex,
    timezone: parsed.timezone,
    goals: parsed.goals,
    trackedHabits: parsed.trackedHabits,
    workRoutine: parsed.workRoutine,
    weightUnit: parsed.weightUnit,
    volumeUnit: parsed.volumeUnit,
    dailyWaterGoalMl: parsed.dailyWaterGoalMl,
    dietaryRestrictions: parsed.dietaryRestrictions,
    foodPreferences: parsed.foodPreferences,
    allergies: parsed.allergies,
    age: parsed.age !== undefined ? parsed.age : deleteField(),
    heightCm: parsed.heightCm !== undefined ? parsed.heightCm : deleteField(),
    currentWeightKg: parsed.currentWeightKg !== undefined ? parsed.currentWeightKg : deleteField(),
    targetWeightKg: parsed.targetWeightKg !== undefined ? parsed.targetWeightKg : deleteField(),
    wakeTimeHabitual: parsed.wakeTimeHabitual ? parsed.wakeTimeHabitual : deleteField(),
    sleepTimeHabitual: parsed.sleepTimeHabitual ? parsed.sleepTimeHabitual : deleteField(),
    preferredWorkoutTime: parsed.preferredWorkoutTime
      ? parsed.preferredWorkoutTime
      : deleteField(),
    dailyCaloriesGoalKcal:
      parsed.dailyCaloriesGoalKcal !== undefined ? parsed.dailyCaloriesGoalKcal : deleteField(),
    dailyProteinGoalG:
      parsed.dailyProteinGoalG !== undefined ? parsed.dailyProteinGoalG : deleteField(),
    dailyMealsGoalCount:
      parsed.dailyMealsGoalCount !== undefined ? parsed.dailyMealsGoalCount : deleteField(),
    dailySleepGoalHours:
      parsed.dailySleepGoalHours !== undefined ? parsed.dailySleepGoalHours : deleteField(),
    weeklyWorkoutGoalDays:
      parsed.weeklyWorkoutGoalDays !== undefined ? parsed.weeklyWorkoutGoalDays : deleteField(),
    updatedAt: serverTimestamp(),
  };
}

function buildPreferencesFirestorePayload(parsed: PreferencesFormInput): Record<string, unknown> {
  return {
    personality: parsed.personality,
    provocationIntensity: parsed.provocationIntensity,
    acidaIntensity: parsed.acidaIntensity,
    motivationalFrequency: parsed.motivationalFrequency,
    allowProfanity: parsed.allowProfanity,
    useEmojis: parsed.useEmojis,
    responseLength: parsed.responseLength,
    encouragementStyle: parsed.encouragementStyle,
    avoidedTopics: parsed.avoidedTopics,
    themeMode: parsed.themeMode,
    proactiveOnOpen: parsed.proactiveOnOpen,
    notificationsEnabled: parsed.notificationsEnabled,
    quietHoursStart: parsed.quietHoursStart,
    quietHoursEnd: parsed.quietHoursEnd,
    proactiveDailyLimit: parsed.proactiveDailyLimit,
    habitReminders: parsed.habitReminders,
    ...(parsed.habitColors ? { habitColors: parsed.habitColors } : {}),
    notificationsPausedUntil: parsed.notificationsPausedUntil
      ? parsed.notificationsPausedUntil
      : deleteField(),
    updatedAt: serverTimestamp(),
  };
}

export async function ensureUserAccountBootstrap(user: User): Promise<UserDataBundle> {
  const db = getDb();
  const uid = user.uid;
  const accountRef = doc(db, 'users', uid);
  const profileRef = doc(db, 'users', uid, 'profile', 'main');
  const healthRef = doc(db, 'users', uid, 'healthProfile', 'main');
  const prefsRef = doc(db, 'users', uid, 'preferences', 'main');

  try {
    const [accountSnap, profileSnap, healthSnap, prefsSnap] = await Promise.all([
      getDoc(accountRef),
      getDoc(profileRef),
      getDoc(healthRef),
      getDoc(prefsRef),
    ]);

    const needsCreate =
      !accountSnap.exists() ||
      !profileSnap.exists() ||
      !healthSnap.exists() ||
      !prefsSnap.exists();

    if (needsCreate) {
      const writeBootstrap = async (includeExtendedFields: boolean) => {
        const batch = writeBatch(db);

        if (!accountSnap.exists()) {
          batch.set(accountRef, {
            uid,
            email: sanitizeText(user.email || '', 254),
            displayName: sanitizeText(
              user.displayName || buildDefaultNickname(user),
              LIMITS.DISPLAY_NAME_MAX
            ),
            onboardingStage: 'not_started',
            privacyAccepted: false,
            privacyVersion: PRIVACY_POLICY_VERSION,
            healthDataConsentAccepted: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        if (!profileSnap.exists()) {
          batch.set(profileRef, {
            ownerUid: uid,
            nickname: buildDefaultNickname(user),
            biologicalSex: 'not_informed',
            goals: ['acompanhamento_geral'],
            workRoutine: 'not_informed',
            dailyWaterGoalMl: 2000,
            dietaryRestrictions: [],
            allergies: [],
            ...(includeExtendedFields
              ? {
                  timezone: DEFAULT_TIMEZONE,
                  trackedHabits: DEFAULT_TRACKED_HABITS,
                  weightUnit: 'kg',
                  volumeUnit: 'ml',
                  foodPreferences: [],
                }
              : {}),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        if (!healthSnap.exists()) {
          batch.set(healthRef, {
            ownerUid: uid,
            conditions: [],
            medications: [],
            injuries: [],
            physicalLimitations: [],
            medicalFollowUp: false,
            notes: '',
            allowAiContext: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        if (!prefsSnap.exists()) {
          batch.set(prefsRef, {
            ownerUid: uid,
            personality: 'amiga',
            provocationIntensity: 2,
            motivationalFrequency: 'medium',
            allowProfanity: false,
            useEmojis: false,
            responseLength: 'medium',
            encouragementStyle: 'support',
            avoidedTopics: [],
            themeMode: 'system',
            proactiveOnOpen: true,
            quietHoursStart: '22:00',
            quietHoursEnd: '08:00',
            ...(includeExtendedFields
              ? {
                  acidaIntensity: 'moderada',
                  notificationsEnabled: true,
                  proactiveDailyLimit: 2,
                  habitReminders: DEFAULT_HABIT_REMINDERS,
                  habitColors: DEFAULT_HABIT_COLORS,
                }
              : {}),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        await batch.commit();
      };

      try {
        await writeBootstrap(true);
      } catch (bootstrapError) {
        if (!isFirestorePermissionError(bootstrapError)) {
          throw bootstrapError;
        }
        // Fallback compatível quando as regras remotas ainda não incluem os campos novos da Etapa 2.
        await writeBootstrap(false);
      }
    }

    const [freshAccount, freshProfile, freshHealth, freshPrefs] = await Promise.all([
      getDoc(accountRef),
      getDoc(profileRef),
      getDoc(healthRef),
      getDoc(prefsRef),
    ]);

    let normalizedProfile = normalizeUserProfile(
      (freshProfile.data() || {}) as Partial<UserProfile>,
      uid
    );
    let normalizedPrefs = normalizeUserPreferences(
      (freshPrefs.data() || {}) as Partial<UserPreferences>,
      uid
    );

    const localProfile = readLocalPatch<ProfileFormInput>(localProfileKey(uid));
    if (localProfile) {
      if (localProfile.pendingSync) {
        try {
          await updateDoc(profileRef, buildProfileFirestorePayload(localProfile.data));
          clearLocalPatch(localProfileKey(uid));
          const synced = await getDoc(profileRef);
          normalizedProfile = normalizeUserProfile(
            (synced.data() || {}) as Partial<UserProfile>,
            uid
          );
        } catch (syncErr) {
          if (isFirestorePermissionError(syncErr)) {
            normalizedProfile = normalizeUserProfile(
              { ...normalizedProfile, ...localProfile.data },
              uid
            );
          }
        }
      } else {
        normalizedProfile = normalizeUserProfile(
          { ...normalizedProfile, ...localProfile.data },
          uid
        );
      }
    }

    const localPrefs = readLocalPatch<PreferencesFormInput>(localPreferencesKey(uid));
    if (localPrefs) {
      if (localPrefs.pendingSync) {
        try {
          await updateDoc(prefsRef, buildPreferencesFirestorePayload(localPrefs.data));
          clearLocalPatch(localPreferencesKey(uid));
          const synced = await getDoc(prefsRef);
          normalizedPrefs = normalizeUserPreferences(
            (synced.data() || {}) as Partial<UserPreferences>,
            uid
          );
        } catch (syncErr) {
          if (isFirestorePermissionError(syncErr)) {
            normalizedPrefs = normalizeUserPreferences(
              { ...normalizedPrefs, ...localPrefs.data },
              uid
            );
          }
        }
      } else {
        normalizedPrefs = normalizeUserPreferences(
          { ...normalizedPrefs, ...localPrefs.data },
          uid
        );
      }
    }

    return {
      account: freshAccount.data() as UserAccount,
      profile: normalizedProfile,
      healthProfile: freshHealth.data() as HealthProfile,
      preferences: normalizedPrefs,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export async function acceptConsents(
  uid: string,
  options: { privacyAccepted: boolean; healthDataConsentAccepted: boolean }
): Promise<void> {
  const db = getDb();
  const path = `users/${uid}`;
  const accountRef = doc(db, 'users', uid);

  try {
    await updateDoc(accountRef, {
      privacyAccepted: options.privacyAccepted,
      privacyVersion: PRIVACY_POLICY_VERSION,
      privacyAcceptedAt: serverTimestamp(),
      healthDataConsentAccepted: options.healthDataConsentAccepted,
      ...(options.healthDataConsentAccepted ? { healthDataConsentAt: serverTimestamp() } : {}),
      onboardingStage: 'in_progress',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveUserProfile(
  uid: string,
  rawInput: ProfileFormInput
): Promise<SaveSyncResult> {
  const parsed = profileFormSchema.parse({
    ...rawInput,
    nickname: sanitizeText(rawInput.nickname, LIMITS.NICKNAME_MAX),
    timezone: sanitizeText(rawInput.timezone, LIMITS.TIMEZONE_MAX),
    goals: sanitizeStringList(rawInput.goals, LIMITS.GOALS_MAX),
    dietaryRestrictions: sanitizeStringList(rawInput.dietaryRestrictions, LIMITS.RESTRICTIONS_MAX),
    foodPreferences: sanitizeStringList(rawInput.foodPreferences, LIMITS.RESTRICTIONS_MAX),
    allergies: sanitizeStringList(rawInput.allergies, LIMITS.RESTRICTIONS_MAX),
  });

  const db = getDb();
  const path = `users/${uid}/profile/main`;
  const profileRef = doc(db, 'users', uid, 'profile', 'main');

  try {
    await updateDoc(profileRef, buildProfileFirestorePayload(parsed));
    clearLocalPatch(localProfileKey(uid));
    return { syncStatus: 'cloud' };
  } catch (error) {
    if (isFirestorePermissionError(error)) {
      writeLocalPatch(localProfileKey(uid), parsed, true);
      return { syncStatus: 'local_pending_rules' };
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveHealthProfile(
  uid: string,
  rawInput: HealthProfileFormInput
): Promise<void> {
  const parsed = healthProfileFormSchema.parse({
    ...rawInput,
    conditions: sanitizeStringList(rawInput.conditions, LIMITS.HEALTH_LIST_MAX),
    medications: sanitizeStringList(rawInput.medications, LIMITS.HEALTH_LIST_MAX),
    injuries: sanitizeStringList(rawInput.injuries, LIMITS.HEALTH_LIST_MAX),
    physicalLimitations: sanitizeStringList(rawInput.physicalLimitations, LIMITS.HEALTH_LIST_MAX),
    notes: sanitizeText(rawInput.notes, LIMITS.NOTES_MAX),
  });

  const db = getDb();
  const path = `users/${uid}/healthProfile/main`;
  const healthRef = doc(db, 'users', uid, 'healthProfile', 'main');

  try {
    await updateDoc(healthRef, {
      ...parsed,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveUserPreferences(
  uid: string,
  rawInput: PreferencesFormInput
): Promise<SaveSyncResult> {
  const parsed = preferencesFormSchema.parse({
    ...rawInput,
    avoidedTopics: sanitizeStringList(rawInput.avoidedTopics, LIMITS.AVOIDED_TOPICS_MAX),
  });

  const db = getDb();
  const path = `users/${uid}/preferences/main`;
  const prefsRef = doc(db, 'users', uid, 'preferences', 'main');

  try {
    await updateDoc(prefsRef, buildPreferencesFirestorePayload(parsed));
    clearLocalPatch(localPreferencesKey(uid));
    return { syncStatus: 'cloud' };
  } catch (error) {
    if (isFirestorePermissionError(error)) {
      writeLocalPatch(localPreferencesKey(uid), parsed, true);
      return { syncStatus: 'local_pending_rules' };
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function hasPendingLocalUserSync(uid: string): boolean {
  const prof = readLocalPatch<ProfileFormInput>(localProfileKey(uid));
  const prefs = readLocalPatch<PreferencesFormInput>(localPreferencesKey(uid));
  return Boolean(prof?.pendingSync || prefs?.pendingSync);
}
