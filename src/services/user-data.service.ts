import type { User } from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import type {
  HealthProfile,
  UserAccount,
  UserDataBundle,
  UserPreferences,
  UserProfile,
} from '../types/mona';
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
import { getDb, handleFirestoreError, OperationType } from './firebase';

export const PRIVACY_POLICY_VERSION = '1.0-mona-fase1';

function buildDefaultNickname(user: User): string {
  const source = user.displayName || user.email?.split('@')[0] || 'Pessoa';
  const firstWord = source.trim().split(/\s+/)[0] || 'Pessoa';
  return sanitizeText(firstWord, LIMITS.NICKNAME_MAX);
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
      const batch = writeBatch(db);

      if (!accountSnap.exists()) {
        batch.set(accountRef, {
          uid,
          email: sanitizeText(user.email || '', 254),
          displayName: sanitizeText(user.displayName || buildDefaultNickname(user), LIMITS.DISPLAY_NAME_MAX),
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
          provocationIntensity: 1,
          motivationalFrequency: 'medium',
          allowProfanity: false,
          useEmojis: false,
          responseLength: 'medium',
          encouragementStyle: 'support',
          avoidedTopics: [],
          themeMode: 'system',
          proactiveOnOpen: true,
          quietHoursStart: '22:00',
          quietHoursEnd: '07:00',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();
    }

    const [freshAccount, freshProfile, freshHealth, freshPrefs] = await Promise.all([
      getDoc(accountRef),
      getDoc(profileRef),
      getDoc(healthRef),
      getDoc(prefsRef),
    ]);

    return {
      account: freshAccount.data() as UserAccount,
      profile: freshProfile.data() as UserProfile,
      healthProfile: freshHealth.data() as HealthProfile,
      preferences: freshPrefs.data() as UserPreferences,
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

export async function saveUserProfile(uid: string, rawInput: ProfileFormInput): Promise<void> {
  const parsed = profileFormSchema.parse({
    ...rawInput,
    nickname: sanitizeText(rawInput.nickname, LIMITS.NICKNAME_MAX),
    goals: sanitizeStringList(rawInput.goals, LIMITS.GOALS_MAX),
    dietaryRestrictions: sanitizeStringList(rawInput.dietaryRestrictions, LIMITS.RESTRICTIONS_MAX),
    allergies: sanitizeStringList(rawInput.allergies, LIMITS.RESTRICTIONS_MAX),
  });

  const db = getDb();
  const path = `users/${uid}/profile/main`;
  const profileRef = doc(db, 'users', uid, 'profile', 'main');

  try {
    const payload: Record<string, unknown> = {
      nickname: parsed.nickname,
      biologicalSex: parsed.biologicalSex,
      goals: parsed.goals,
      workRoutine: parsed.workRoutine,
      dailyWaterGoalMl: parsed.dailyWaterGoalMl,
      dietaryRestrictions: parsed.dietaryRestrictions,
      allergies: parsed.allergies,
      updatedAt: serverTimestamp(),
    };

    if (parsed.age !== undefined) payload.age = parsed.age;
    if (parsed.heightCm !== undefined) payload.heightCm = parsed.heightCm;
    if (parsed.currentWeightKg !== undefined) payload.currentWeightKg = parsed.currentWeightKg;
    if (parsed.wakeTimeHabitual) payload.wakeTimeHabitual = parsed.wakeTimeHabitual;
    if (parsed.sleepTimeHabitual) payload.sleepTimeHabitual = parsed.sleepTimeHabitual;

    await updateDoc(profileRef, payload);
  } catch (error) {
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
): Promise<void> {
  const parsed = preferencesFormSchema.parse({
    ...rawInput,
    avoidedTopics: sanitizeStringList(rawInput.avoidedTopics, LIMITS.AVOIDED_TOPICS_MAX),
  });

  const db = getDb();
  const path = `users/${uid}/preferences/main`;
  const prefsRef = doc(db, 'users', uid, 'preferences', 'main');

  try {
    await updateDoc(prefsRef, {
      ...parsed,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
