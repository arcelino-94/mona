import fs from 'node:fs';
import test from 'node:test';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';

const PROJECT_ID = 'mona-security-test';
const DATABASE_ID = '(default)';

let testEnv: RulesTestEnvironment;

function validAccountPayload(uid: string, email = 'alice@example.com') {
  return {
    uid,
    email,
    displayName: 'Alice Silva',
    onboardingStage: 'not_started',
    privacyAccepted: true,
    privacyVersion: '1.0',
    privacyAcceptedAt: serverTimestamp(),
    healthDataConsentAccepted: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function validProfilePayload(uid: string) {
  return {
    ownerUid: uid,
    nickname: 'Ali',
    biologicalSex: 'not_informed',
    goals: ['melhora_bem_estar'],
    workRoutine: 'mixed',
    dailyWaterGoalMl: 2200,
    dietaryRestrictions: [],
    allergies: [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function validHealthPayload(uid: string) {
  return {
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
  };
}

function validPreferencesPayload(uid: string) {
  return {
    ownerUid: uid,
    personality: 'amiga',
    provocationIntensity: 1,
    motivationalFrequency: 'medium',
    allowProfanity: false,
    useEmojis: false,
    responseLength: 'medium',
    encouragementStyle: 'support',
    avoidedTopics: [],
    themeMode: 'light',
    proactiveOnOpen: true,
    quietHoursStart: '22:00',
    quietHoursEnd: '07:00',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

test.before(async () => {
  const rules = fs.readFileSync('firestore.rules', 'utf8');
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules,
      host: '127.0.0.1',
      port: 8080,
    },
  });
});

test.after(async () => {
  if (testEnv) {
    await testEnv.cleanup();
  }
});

test.beforeEach(async () => {
  await testEnv.clearFirestore();
});

test('1. Bloqueia leitura não autenticada em documentos e coleções', async () => {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'users', 'alice'), validAccountPayload('alice'));
  });

  const anonDb = testEnv.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(anonDb, 'users', 'alice')));
  await assertFails(getDocs(collection(anonDb, 'users')));
});

test('2. Bloqueia listagem global da coleção /users mesmo autenticado', async () => {
  const aliceDb = testEnv
    .authenticatedContext('alice', { email: 'alice@example.com', email_verified: true })
    .firestore();
  await assertFails(getDocs(collection(aliceDb, 'users')));
});

test('3. Permite que a usuária autenticada e verificada crie e leia seus próprios dados', async () => {
  const aliceDb = testEnv
    .authenticatedContext('alice', { email: 'alice@example.com', email_verified: true })
    .firestore();

  await assertSucceeds(setDoc(doc(aliceDb, 'users', 'alice'), validAccountPayload('alice')));
  await assertSucceeds(setDoc(doc(aliceDb, 'users', 'alice', 'profile', 'main'), validProfilePayload('alice')));
  await assertSucceeds(setDoc(doc(aliceDb, 'users', 'alice', 'healthProfile', 'main'), validHealthPayload('alice')));
  await assertSucceeds(setDoc(doc(aliceDb, 'users', 'alice', 'preferences', 'main'), validPreferencesPayload('alice')));

  await assertSucceeds(getDoc(doc(aliceDb, 'users', 'alice')));
  await assertSucceeds(getDoc(doc(aliceDb, 'users', 'alice', 'healthProfile', 'main')));
});

test('4. Bloqueia acesso cruzado (leitura, escrita, alteração e exclusão de outro usuário)', async () => {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'users', 'alice'), validAccountPayload('alice'));
    await setDoc(doc(db, 'users', 'alice', 'profile', 'main'), validProfilePayload('alice'));
    await setDoc(doc(db, 'users', 'alice', 'healthProfile', 'main'), validHealthPayload('alice'));
  });

  const bobDb = testEnv
    .authenticatedContext('bob', { email: 'bob@example.com', email_verified: true })
    .firestore();

  await assertFails(getDoc(doc(bobDb, 'users', 'alice')));
  await assertFails(getDoc(doc(bobDb, 'users', 'alice', 'profile', 'main')));
  await assertFails(getDoc(doc(bobDb, 'users', 'alice', 'healthProfile', 'main')));
  await assertFails(getDoc(doc(bobDb, 'users', 'alice', 'preferences', 'main')));
  await assertFails(setDoc(doc(bobDb, 'users', 'alice', 'profile', 'main'), validProfilePayload('alice')));
  await assertFails(
    updateDoc(doc(bobDb, 'users', 'alice'), {
      displayName: 'Hacked',
      updatedAt: serverTimestamp(),
    })
  );
  await assertFails(
    updateDoc(doc(bobDb, 'users', 'alice', 'profile', 'main'), {
      nickname: 'Hacked',
      updatedAt: serverTimestamp(),
    })
  );
  await assertFails(
    updateDoc(doc(bobDb, 'users', 'alice', 'healthProfile', 'main'), {
      notes: 'Hacked',
      updatedAt: serverTimestamp(),
    })
  );
  await assertFails(
    updateDoc(doc(bobDb, 'users', 'alice', 'preferences', 'main'), {
      personality: 'acida',
      updatedAt: serverTimestamp(),
    })
  );
  await assertFails(deleteDoc(doc(bobDb, 'users', 'alice', 'profile', 'main')));
});

test('5. Bloqueia spoofing de ownerUid, spoofing de email e e-mail não verificado', async () => {
  const bobDb = testEnv
    .authenticatedContext('bob', { email: 'bob@example.com', email_verified: true })
    .firestore();

  // Spoofing ownerUid
  await assertFails(setDoc(doc(bobDb, 'users', 'bob', 'profile', 'main'), validProfilePayload('alice')));

  // Spoofing email differing from Firebase Auth token email
  await assertFails(
    setDoc(doc(bobDb, 'users', 'bob'), validAccountPayload('bob', 'alice@example.com'))
  );

  // Creating profile/main without parent users/{uid} must fail (existsAfter check)
  await assertFails(setDoc(doc(bobDb, 'users', 'bob', 'profile', 'main'), validProfilePayload('bob')));

  const unverifiedDb = testEnv
    .authenticatedContext('charlie', { email: 'charlie@example.com', email_verified: false })
    .firestore();
  await assertFails(
    setDoc(doc(unverifiedDb, 'users', 'charlie'), validAccountPayload('charlie', 'charlie@example.com'))
  );
});

test('6. Bloqueia campos fantasmas, timestamps falsificados e alteração de campos imutáveis', async () => {
  const aliceDb = testEnv
    .authenticatedContext('alice', { email: 'alice@example.com', email_verified: true })
    .firestore();

  // Ghost field / privilege escalation
  await assertFails(
    setDoc(doc(aliceDb, 'users', 'alice'), {
      ...validAccountPayload('alice'),
      isAdmin: true,
    })
  );

  // Client-provided timestamp instead of request.time
  await assertFails(
    setDoc(doc(aliceDb, 'users', 'alice', 'preferences', 'main'), {
      ...validPreferencesPayload('alice'),
      createdAt: Timestamp.fromDate(new Date('2020-01-01T00:00:00Z')),
    })
  );

  // Valid create, then attempt immutable createdAt / email / ownerUid tamper
  await assertSucceeds(setDoc(doc(aliceDb, 'users', 'alice'), validAccountPayload('alice')));
  await assertSucceeds(setDoc(doc(aliceDb, 'users', 'alice', 'profile', 'main'), validProfilePayload('alice')));
  await assertFails(
    updateDoc(doc(aliceDb, 'users', 'alice'), {
      email: 'other@example.com',
      updatedAt: serverTimestamp(),
    })
  );
  await assertFails(
    updateDoc(doc(aliceDb, 'users', 'alice', 'profile', 'main'), {
      createdAt: Timestamp.fromDate(new Date('2021-01-01T00:00:00Z')),
      updatedAt: serverTimestamp(),
    })
  );
  await assertFails(
    updateDoc(doc(aliceDb, 'users', 'alice', 'profile', 'main'), {
      ownerUid: 'bob',
      updatedAt: serverTimestamp(),
    })
  );
});

test('7. Bloqueia valores inválidos, tipos incorretos e IDs fora do padrão singleton', async () => {
  const aliceDb = testEnv
    .authenticatedContext('alice', { email: 'alice@example.com', email_verified: true })
    .firestore();

  // Invalid personality enum
  await assertFails(
    setDoc(doc(aliceDb, 'users', 'alice', 'preferences', 'main'), {
      ...validPreferencesPayload('alice'),
      personality: 'invalida',
    })
  );

  // Invalid water goal
  await assertFails(
    setDoc(doc(aliceDb, 'users', 'alice', 'profile', 'main'), {
      ...validProfilePayload('alice'),
      dailyWaterGoalMl: -100,
    })
  );

  // Invalid health array element type
  await assertFails(
    setDoc(doc(aliceDb, 'users', 'alice', 'healthProfile', 'main'), {
      ...validHealthPayload('alice'),
      conditions: [12345],
    })
  );

  // Non-singleton docId
  await assertFails(
    setDoc(doc(aliceDb, 'users', 'alice', 'profile', 'extra_doc'), validProfilePayload('alice'))
  );
});

test('8. Permite bootstrap atômico via writeBatch (existsAfter)', async () => {
  const aliceDb = testEnv
    .authenticatedContext('alice', { email: 'alice@example.com', email_verified: true })
    .firestore();

  const batch = writeBatch(aliceDb);
  batch.set(doc(aliceDb, 'users', 'alice'), validAccountPayload('alice'));
  batch.set(doc(aliceDb, 'users', 'alice', 'profile', 'main'), validProfilePayload('alice'));
  batch.set(doc(aliceDb, 'users', 'alice', 'healthProfile', 'main'), validHealthPayload('alice'));
  batch.set(doc(aliceDb, 'users', 'alice', 'preferences', 'main'), validPreferencesPayload('alice'));
  await assertSucceeds(batch.commit());
});

export { DATABASE_ID };
