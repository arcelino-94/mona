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
  deleteField,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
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

function validNutritionPayload(uid: string) {
  return {
    ownerUid: uid,
    dateKey: '2026-12-03',
    timeHHMM: '12:30',
    mealType: 'lunch',
    summary: 'Frango grelhado com arroz integral e salada',
    items: ['150g frango grelhado', '100g arroz integral'],
    estimatedCaloriesKcal: 540,
    estimatedProteinG: 42,
    isEstimate: true,
    estimationBasis: 'user_reported',
    inputMethod: 'manual',
    notes: 'Almoço em casa',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function validHydrationPayload(uid: string) {
  return {
    ownerUid: uid,
    dateKey: '2026-12-03',
    timeHHMM: '09:15',
    amountMl: 300,
    beverageType: 'water',
    inputMethod: 'manual',
    notes: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function validActivityPayload(uid: string) {
  return {
    ownerUid: uid,
    dateKey: '2026-12-03',
    timeHHMM: '18:00',
    activityName: 'Treino de força',
    category: 'strength',
    durationMinutes: 50,
    intensity: 'moderate',
    estimatedCaloriesBurned: 310,
    isEstimate: true,
    inputMethod: 'manual',
    notes: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function validSleepPayload(uid: string) {
  return {
    ownerUid: uid,
    dateKey: '2026-12-03',
    bedTime: '23:10',
    wakeTime: '06:40',
    durationMinutes: 450,
    quality: 4,
    awakeningsCount: 1,
    inputMethod: 'manual',
    notes: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function validMoodPayload(uid: string) {
  return {
    ownerUid: uid,
    dateKey: '2026-12-03',
    timeHHMM: '20:00',
    moodScore: 4,
    energyScore: 3,
    stressScore: 2,
    tags: ['disposta', 'tranquila'],
    inputMethod: 'manual',
    notes: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function validBodyMetricPayload(uid: string) {
  return {
    ownerUid: uid,
    dateKey: '2026-12-03',
    timeHHMM: '07:20',
    weightKg: 68.4,
    waistCm: 76,
    inputMethod: 'manual',
    notes: 'Jejum',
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
    await setDoc(doc(db, 'users', 'alice', 'nutritionLogs', 'n1'), validNutritionPayload('alice'));
  });

  const anonDb = testEnv.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(anonDb, 'users', 'alice')));
  await assertFails(getDocs(collection(anonDb, 'users')));
  await assertFails(getDoc(doc(anonDb, 'users', 'alice', 'nutritionLogs', 'n1')));
  await assertFails(
    getDocs(
      query(
        collection(anonDb, 'users', 'alice', 'nutritionLogs'),
        where('ownerUid', '==', 'alice')
      )
    )
  );
});

test('2. Bloqueia listagem global da coleção /users mesmo autenticado', async () => {
  const aliceDb = testEnv
    .authenticatedContext('alice', { email: 'alice@example.com', email_verified: true })
    .firestore();
  await assertFails(getDocs(collection(aliceDb, 'users')));
});

test('3. Permite que a usuária autenticada e verificada crie e leia seus próprios dados Fase 1', async () => {
  const aliceDb = testEnv
    .authenticatedContext('alice', { email: 'alice@example.com', email_verified: true })
    .firestore();

  await assertSucceeds(setDoc(doc(aliceDb, 'users', 'alice'), validAccountPayload('alice')));
  await assertSucceeds(
    setDoc(doc(aliceDb, 'users', 'alice', 'profile', 'main'), validProfilePayload('alice'))
  );
  await assertSucceeds(
    setDoc(doc(aliceDb, 'users', 'alice', 'healthProfile', 'main'), validHealthPayload('alice'))
  );
  await assertSucceeds(
    setDoc(doc(aliceDb, 'users', 'alice', 'preferences', 'main'), validPreferencesPayload('alice'))
  );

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
  await assertFails(
    setDoc(doc(bobDb, 'users', 'alice', 'profile', 'main'), validProfilePayload('alice'))
  );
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

  await assertFails(
    setDoc(doc(bobDb, 'users', 'bob', 'profile', 'main'), validProfilePayload('alice'))
  );
  await assertFails(
    setDoc(doc(bobDb, 'users', 'bob'), validAccountPayload('bob', 'alice@example.com'))
  );
  await assertFails(
    setDoc(doc(bobDb, 'users', 'bob', 'profile', 'main'), validProfilePayload('bob'))
  );

  const unverifiedDb = testEnv
    .authenticatedContext('charlie', { email: 'charlie@example.com', email_verified: false })
    .firestore();
  await assertFails(
    setDoc(
      doc(unverifiedDb, 'users', 'charlie'),
      validAccountPayload('charlie', 'charlie@example.com')
    )
  );
});

test('6. Bloqueia campos fantasmas, timestamps falsificados e alteração de campos imutáveis Fase 1', async () => {
  const aliceDb = testEnv
    .authenticatedContext('alice', { email: 'alice@example.com', email_verified: true })
    .firestore();

  await assertFails(
    setDoc(doc(aliceDb, 'users', 'alice'), {
      ...validAccountPayload('alice'),
      isAdmin: true,
    })
  );

  await assertFails(
    setDoc(doc(aliceDb, 'users', 'alice', 'preferences', 'main'), {
      ...validPreferencesPayload('alice'),
      createdAt: Timestamp.fromDate(new Date('2020-01-01T00:00:00Z')),
    })
  );

  await assertSucceeds(setDoc(doc(aliceDb, 'users', 'alice'), validAccountPayload('alice')));
  await assertSucceeds(
    setDoc(doc(aliceDb, 'users', 'alice', 'profile', 'main'), validProfilePayload('alice'))
  );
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

test('7. Bloqueia valores inválidos, tipos incorretos e IDs fora do padrão singleton Fase 1', async () => {
  const aliceDb = testEnv
    .authenticatedContext('alice', { email: 'alice@example.com', email_verified: true })
    .firestore();

  await assertFails(
    setDoc(doc(aliceDb, 'users', 'alice', 'preferences', 'main'), {
      ...validPreferencesPayload('alice'),
      personality: 'invalida',
    })
  );

  await assertFails(
    setDoc(doc(aliceDb, 'users', 'alice', 'profile', 'main'), {
      ...validProfilePayload('alice'),
      dailyWaterGoalMl: -100,
    })
  );

  await assertFails(
    setDoc(doc(aliceDb, 'users', 'alice', 'healthProfile', 'main'), {
      ...validHealthPayload('alice'),
      conditions: [12345],
    })
  );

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
  batch.set(
    doc(aliceDb, 'users', 'alice', 'preferences', 'main'),
    validPreferencesPayload('alice')
  );
  await assertSucceeds(batch.commit());
});

test('9. Etapa 1 CRUD próprio: permite criar, ler, listar com filtro ownerUid, atualizar e excluir nas 6 subcoleções', async () => {
  const aliceDb = testEnv
    .authenticatedContext('alice', { email: 'alice@example.com', email_verified: true })
    .firestore();

  await assertSucceeds(setDoc(doc(aliceDb, 'users', 'alice'), validAccountPayload('alice')));

  const entries: Array<[string, Record<string, unknown>, Record<string, unknown>]> = [
    [
      'nutritionLogs',
      validNutritionPayload('alice'),
      { summary: 'Frango grelhado com legumes', notes: 'Atualizado' },
    ],
    ['hydrationLogs', validHydrationPayload('alice'), { amountMl: 450, beverageType: 'tea' }],
    [
      'activityLogs',
      validActivityPayload('alice'),
      { durationMinutes: 60, intensity: 'vigorous' },
    ],
    ['sleepLogs', validSleepPayload('alice'), { quality: 5, durationMinutes: 470 }],
    ['moodLogs', validMoodPayload('alice'), { moodScore: 5, tags: ['energizada'] }],
    ['bodyMetricLogs', validBodyMetricPayload('alice'), { weightKg: 68.1, hipCm: 97 }],
  ];

  for (const [subcol, createPayload, updatePatch] of entries) {
    const entryRef = doc(aliceDb, 'users', 'alice', subcol, 'entry_1');
    await assertSucceeds(setDoc(entryRef, createPayload));
    await assertSucceeds(getDoc(entryRef));
    await assertSucceeds(
      getDocs(query(collection(aliceDb, 'users', 'alice', subcol), where('ownerUid', '==', 'alice')))
    );
    await assertSucceeds(
      updateDoc(entryRef, {
        ...updatePatch,
        updatedAt: serverTimestamp(),
      })
    );
    await assertSucceeds(deleteDoc(entryRef));
  }
});

test('10. Etapa 1 isolamento: bloqueia leitura, listagem, criação, atualização e exclusão cruzada nas 6 subcoleções', async () => {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'users', 'alice'), validAccountPayload('alice'));
    await setDoc(doc(db, 'users', 'bob'), validAccountPayload('bob', 'bob@example.com'));
    await setDoc(doc(db, 'users', 'alice', 'nutritionLogs', 'n1'), validNutritionPayload('alice'));
    await setDoc(doc(db, 'users', 'alice', 'hydrationLogs', 'h1'), validHydrationPayload('alice'));
    await setDoc(doc(db, 'users', 'alice', 'activityLogs', 'a1'), validActivityPayload('alice'));
    await setDoc(doc(db, 'users', 'alice', 'sleepLogs', 's1'), validSleepPayload('alice'));
    await setDoc(doc(db, 'users', 'alice', 'moodLogs', 'm1'), validMoodPayload('alice'));
    await setDoc(
      doc(db, 'users', 'alice', 'bodyMetricLogs', 'b1'),
      validBodyMetricPayload('alice')
    );
  });

  const bobDb = testEnv
    .authenticatedContext('bob', { email: 'bob@example.com', email_verified: true })
    .firestore();

  const targets: Array<[string, string, Record<string, unknown>]> = [
    ['nutritionLogs', 'n1', validNutritionPayload('alice')],
    ['hydrationLogs', 'h1', validHydrationPayload('alice')],
    ['activityLogs', 'a1', validActivityPayload('alice')],
    ['sleepLogs', 's1', validSleepPayload('alice')],
    ['moodLogs', 'm1', validMoodPayload('alice')],
    ['bodyMetricLogs', 'b1', validBodyMetricPayload('alice')],
  ];

  for (const [subcol, id, alicePayload] of targets) {
    const targetRef = doc(bobDb, 'users', 'alice', subcol, id);
    await assertFails(getDoc(targetRef));
    await assertFails(
      getDocs(query(collection(bobDb, 'users', 'alice', subcol), where('ownerUid', '==', 'alice')))
    );
    await assertFails(setDoc(doc(bobDb, 'users', 'alice', subcol, 'new_doc'), alicePayload));
    await assertFails(updateDoc(targetRef, { notes: 'Invasão', updatedAt: serverTimestamp() }));
    await assertFails(deleteDoc(targetRef));

    // Bob também não pode criar no próprio caminho com ownerUid de Alice (spoofing)
    await assertFails(setDoc(doc(bobDb, 'users', 'bob', subcol, 'spoof_doc'), alicePayload));
  }
});

test('11. Etapa 1 integridade: bloqueia listagem sem filtro ownerUid, registro órfão e usuário sem e-mail verificado', async () => {
  const aliceDb = testEnv
    .authenticatedContext('alice', { email: 'alice@example.com', email_verified: true })
    .firestore();

  // Sem documento pai /users/alice -> criação deve falhar (existsAfter)
  await assertFails(
    setDoc(doc(aliceDb, 'users', 'alice', 'hydrationLogs', 'h_orphan'), validHydrationPayload('alice'))
  );

  // Cria pai e documento válido
  await assertSucceeds(setDoc(doc(aliceDb, 'users', 'alice'), validAccountPayload('alice')));
  await assertSucceeds(
    setDoc(doc(aliceDb, 'users', 'alice', 'hydrationLogs', 'h1'), validHydrationPayload('alice'))
  );

  // Listagem sem where('ownerUid', '==', 'alice') deve falhar pela regra allow list
  await assertFails(getDocs(collection(aliceDb, 'users', 'alice', 'hydrationLogs')));

  // Usuário com e-mail não verificado não pode criar nem ler registros
  const unverifiedDb = testEnv
    .authenticatedContext('charlie', { email: 'charlie@example.com', email_verified: false })
    .firestore();
  await assertFails(
    setDoc(
      doc(unverifiedDb, 'users', 'charlie', 'moodLogs', 'm1'),
      validMoodPayload('charlie')
    )
  );
});

test('12. Etapa 1 validação estrita: bloqueia campos fantasmas, timestamps falsos, imutabilidade violada e faixas inválidas', async () => {
  const aliceDb = testEnv
    .authenticatedContext('alice', { email: 'alice@example.com', email_verified: true })
    .firestore();
  await assertSucceeds(setDoc(doc(aliceDb, 'users', 'alice'), validAccountPayload('alice')));

  // Campo fantasma / mídia persistida não autorizada
  await assertFails(
    setDoc(doc(aliceDb, 'users', 'alice', 'nutritionLogs', 'n_ghost'), {
      ...validNutritionPayload('alice'),
      photoUrl: 'https://example.com/foto.jpg',
    })
  );

  // Timestamp do cliente em vez de serverTimestamp()
  await assertFails(
    setDoc(doc(aliceDb, 'users', 'alice', 'sleepLogs', 's_bad_ts'), {
      ...validSleepPayload('alice'),
      createdAt: Timestamp.fromDate(new Date('2025-01-01T00:00:00Z')),
    })
  );

  // Faixas inválidas por domínio
  await assertFails(
    setDoc(doc(aliceDb, 'users', 'alice', 'hydrationLogs', 'h_bad_ml'), {
      ...validHydrationPayload('alice'),
      amountMl: 9000,
    })
  );
  await assertFails(
    setDoc(doc(aliceDb, 'users', 'alice', 'hydrationLogs', 'h_float_ml'), {
      ...validHydrationPayload('alice'),
      amountMl: 250.5,
    })
  );
  await assertFails(
    setDoc(doc(aliceDb, 'users', 'alice', 'sleepLogs', 's_bad_quality'), {
      ...validSleepPayload('alice'),
      quality: 6,
    })
  );
  await assertFails(
    setDoc(doc(aliceDb, 'users', 'alice', 'nutritionLogs', 'n_bad_date'), {
      ...validNutritionPayload('alice'),
      dateKey: '2026-13-40',
    })
  );
  await assertFails(
    setDoc(doc(aliceDb, 'users', 'alice', 'bodyMetricLogs', 'b_empty'), {
      ownerUid: 'alice',
      dateKey: '2026-12-03',
      timeHHMM: '08:00',
      inputMethod: 'manual',
      notes: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );
  await assertFails(
    setDoc(doc(aliceDb, 'users', 'alice', 'hydrationLogs', 'id$invalido'), validHydrationPayload('alice'))
  );

  // Bloqueia remoção da única medida em update e bloqueia alteração de createdAt/ownerUid
  await assertSucceeds(
    setDoc(doc(aliceDb, 'users', 'alice', 'bodyMetricLogs', 'b_valid'), {
      ownerUid: 'alice',
      dateKey: '2026-12-03',
      timeHHMM: '08:00',
      weightKg: 70,
      inputMethod: 'manual',
      notes: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );
  await assertFails(
    updateDoc(doc(aliceDb, 'users', 'alice', 'bodyMetricLogs', 'b_valid'), {
      weightKg: deleteField(),
      updatedAt: serverTimestamp(),
    })
  );
  await assertFails(
    updateDoc(doc(aliceDb, 'users', 'alice', 'bodyMetricLogs', 'b_valid'), {
      ownerUid: 'bob',
      updatedAt: serverTimestamp(),
    })
  );
  await assertFails(
    updateDoc(doc(aliceDb, 'users', 'alice', 'bodyMetricLogs', 'b_valid'), {
      createdAt: Timestamp.fromDate(new Date('2024-01-01T00:00:00Z')),
      updatedAt: serverTimestamp(),
    })
  );
});

test('13. isStringList: aceita strings válidas e lista vazia, e bloqueia não-strings após índice 0, string vazia e excesso de itens', async () => {
  const aliceDb = testEnv
    .authenticatedContext('alice', { email: 'alice@example.com', email_verified: true })
    .firestore();
  await assertSucceeds(setDoc(doc(aliceDb, 'users', 'alice'), validAccountPayload('alice')));

  // Lista vazia e lista com strings válidas devem ser aceitas
  await assertSucceeds(
    setDoc(doc(aliceDb, 'users', 'alice', 'moodLogs', 'm_empty'), {
      ...validMoodPayload('alice'),
      tags: [],
    })
  );
  await assertSucceeds(
    setDoc(doc(aliceDb, 'users', 'alice', 'moodLogs', 'm_valid'), {
      ...validMoodPayload('alice'),
      tags: ['disposta', 'focada', 'leve'],
    })
  );
  await assertSucceeds(
    setDoc(doc(aliceDb, 'users', 'alice', 'healthProfile', 'main'), {
      ...validHealthPayload('alice'),
      conditions: ['rinite', 'astigmatismo'],
    })
  );

  // Número após índice 0: ["ok", 12345]
  await assertFails(
    setDoc(doc(aliceDb, 'users', 'alice', 'moodLogs', 'm_num'), {
      ...validMoodPayload('alice'),
      tags: ['ok', 12345],
    })
  );
  await assertFails(
    setDoc(doc(aliceDb, 'users', 'alice', 'nutritionLogs', 'n_num'), {
      ...validNutritionPayload('alice'),
      items: ['ok', 12345],
    })
  );

  // Booleano como elemento
  await assertFails(
    setDoc(doc(aliceDb, 'users', 'alice', 'moodLogs', 'm_bool'), {
      ...validMoodPayload('alice'),
      tags: ['ok', true],
    })
  );

  // Objeto como elemento
  await assertFails(
    setDoc(doc(aliceDb, 'users', 'alice', 'moodLogs', 'm_obj'), {
      ...validMoodPayload('alice'),
      tags: ['ok', { texto: 'invalido' }],
    })
  );

  // Regra de negócio separada de tipo:
  // O Firestore impõe o limite rígido de 1.000 expressões avaliadas por requisição; checagens de tamanho por elemento
  // (size() >= 1 e size() <= 120 em até 25 itens) multiplicadas por vários campos de lista estouravam esse limite nas criações.
  // Aqui, "" continua bloqueado em O(1) via !('' in val) após a validação de tipos por índice,
  // e tanto string vazia quanto limite máximo de caracteres por item (<= 120) seguem garantidos em src/utils/validation.ts.
  await assertFails(
    setDoc(doc(aliceDb, 'users', 'alice', 'moodLogs', 'm_blank_single'), {
      ...validMoodPayload('alice'),
      tags: [''],
    })
  );
  await assertFails(
    setDoc(doc(aliceDb, 'users', 'alice', 'nutritionLogs', 'n_blank_second'), {
      ...validNutritionPayload('alice'),
      items: ['ok', ''],
    })
  );

  // Lista acima do limite (moodLogs.tags max = 8; healthProfile.conditions max = 25)
  await assertFails(
    setDoc(doc(aliceDb, 'users', 'alice', 'moodLogs', 'm_over_limit'), {
      ...validMoodPayload('alice'),
      tags: ['t1', 't2', 't3', 't4', 't5', 't6', 't7', 't8', 't9'],
    })
  );
  await assertFails(
    updateDoc(doc(aliceDb, 'users', 'alice', 'healthProfile', 'main'), {
      conditions: Array.from({ length: 26 }, (_, i) => `condicao_${i + 1}`),
      updatedAt: serverTimestamp(),
    })
  );
});

export { DATABASE_ID };
