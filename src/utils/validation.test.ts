import assert from 'node:assert/strict';
import test from 'node:test';
import {
  activityLogInputSchema,
  bodyMetricLogInputSchema,
  chatMessageInputSchema,
  hydrationLogInputSchema,
  isValidCalendarDateKey,
  isValidIanaTimezone,
  monaEventInputSchema,
  moodLogInputSchema,
  nutritionLogInputSchema,
  preferencesFormSchema,
  profileFormSchema,
  RECORD_LIMITS,
  sanitizeStringList,
  sleepLogInputSchema,
} from './validation';
import { resolveMonaBackendUrl } from '../services/conversation.service';
import {
  buildWorkerPromptPayload,
  mapAcidaIntensityToLevel,
  MONA_SYSTEM_PROMPT,
} from '../services/mona-personality';

test('isValidCalendarDateKey aceita datas válidas e rejeita datas impossíveis', () => {
  assert.equal(isValidCalendarDateKey('2026-12-03'), true);
  assert.equal(isValidCalendarDateKey('2024-02-29'), true);
  assert.equal(isValidCalendarDateKey('2026-02-29'), false);
  assert.equal(isValidCalendarDateKey('2026-13-01'), false);
  assert.equal(isValidCalendarDateKey('03-12-2026'), false);
});

test('nutritionLogInputSchema valida refeição e transparência de estimativa', () => {
  const valid = nutritionLogInputSchema.safeParse({
    dateKey: '2026-12-03',
    timeHHMM: '12:30',
    mealType: 'lunch',
    summary: 'Prato feito com frango grelhado e salada',
    items: ['150g frango grelhado', '100g arroz integral'],
    estimatedCaloriesKcal: 540,
    estimatedProteinG: 42,
    isEstimate: true,
    estimationBasis: 'visual_estimate',
    inputMethod: 'photo_ephemeral',
    notes: 'Sem sobremesa',
  });
  assert.equal(valid.success, true);

  const invalidCalories = nutritionLogInputSchema.safeParse({
    dateKey: '2026-12-03',
    timeHHMM: '12:30',
    mealType: 'lunch',
    summary: 'Almoço',
    items: [],
    estimatedCaloriesKcal: RECORD_LIMITS.NUTRITION_CALORIES_MAX + 1,
    isEstimate: true,
    estimationBasis: 'textual_estimate',
    inputMethod: 'manual',
    notes: '',
  });
  assert.equal(invalidCalories.success, false);
});

test('hydrationLogInputSchema valida volume inteiro em ml e tipo de bebida', () => {
  assert.equal(
    hydrationLogInputSchema.safeParse({
      dateKey: '2026-12-03',
      timeHHMM: '09:15',
      amountMl: 300,
      beverageType: 'water',
      inputMethod: 'manual',
      notes: '',
    }).success,
    true
  );

  assert.equal(
    hydrationLogInputSchema.safeParse({
      dateKey: '2026-12-03',
      timeHHMM: '09:15',
      amountMl: 250.5,
      beverageType: 'water',
      inputMethod: 'manual',
      notes: '',
    }).success,
    false
  );

  assert.equal(
    hydrationLogInputSchema.safeParse({
      dateKey: '2026-12-03',
      timeHHMM: '09:15',
      amountMl: 5,
      beverageType: 'water',
      inputMethod: 'manual',
      notes: '',
    }).success,
    false
  );
});

test('activityLogInputSchema, sleepLogInputSchema e moodLogInputSchema aplicam limites corretos', () => {
  assert.equal(
    activityLogInputSchema.safeParse({
      dateKey: '2026-12-03',
      timeHHMM: '18:00',
      activityName: 'Treino de força',
      category: 'strength',
      durationMinutes: 50,
      intensity: 'moderate',
      estimatedCaloriesBurned: 320,
      isEstimate: true,
      inputMethod: 'manual',
      notes: '',
    }).success,
    true
  );

  assert.equal(
    sleepLogInputSchema.safeParse({
      dateKey: '2026-12-03',
      bedTime: '23:15',
      wakeTime: '06:45',
      durationMinutes: 450,
      quality: 4,
      awakeningsCount: 1,
      inputMethod: 'manual',
      notes: '',
    }).success,
    true
  );

  assert.equal(
    sleepLogInputSchema.safeParse({
      dateKey: '2026-12-03',
      bedTime: '25:00',
      wakeTime: '06:45',
      durationMinutes: 450,
      quality: 6,
      inputMethod: 'manual',
      notes: '',
    }).success,
    false
  );

  assert.equal(
    moodLogInputSchema.safeParse({
      dateKey: '2026-12-03',
      timeHHMM: '20:10',
      moodScore: 4,
      energyScore: 3,
      stressScore: 2,
      tags: sanitizeStringList(['disposta', 'focada', 'disposta'], RECORD_LIMITS.MOOD_TAGS_MAX),
      inputMethod: 'manual',
      notes: '',
    }).success,
    true
  );
});

test('bodyMetricLogInputSchema exige ao menos uma medida válida', () => {
  const emptyMetrics = bodyMetricLogInputSchema.safeParse({
    dateKey: '2026-12-03',
    timeHHMM: '07:30',
    inputMethod: 'manual',
    notes: 'Sem medida',
  });
  assert.equal(emptyMetrics.success, false);

  const validWeightOnly = bodyMetricLogInputSchema.safeParse({
    dateKey: '2026-12-03',
    timeHHMM: '07:30',
    weightKg: 68.4,
    inputMethod: 'manual',
    notes: 'Jejum',
  });
  assert.equal(validWeightOnly.success, true);

  const validCircumferenceOnly = bodyMetricLogInputSchema.safeParse({
    dateKey: '2026-12-03',
    timeHHMM: '07:30',
    waistCm: 76,
    hipCm: 98,
    inputMethod: 'manual',
    notes: '',
  });
  assert.equal(validCircumferenceOnly.success, true);
});

test('Etapa 2.1 profileFormSchema valida fuso horário IANA, hábitos acompanhados, unidades e metas', () => {
  assert.equal(isValidIanaTimezone('America/Recife'), true);
  assert.equal(isValidIanaTimezone('Fuso/Inexistente'), false);

  const valid = profileFormSchema.safeParse({
    nickname: 'Geovanne',
    biologicalSex: 'male',
    timezone: 'America/Recife',
    goals: ['melhora_alimentacao', 'condicionamento'],
    trackedHabits: ['nutrition', 'hydration', 'activity', 'sleep'],
    workRoutine: 'mixed',
    wakeTimeHabitual: '06:30',
    sleepTimeHabitual: '22:30',
    preferredWorkoutTime: '18:00',
    weightUnit: 'kg',
    volumeUnit: 'ml',
    dailyWaterGoalMl: 2500,
    targetWeightKg: 74,
    dailyCaloriesGoalKcal: 2100,
    dailyProteinGoalG: 140,
    dailyMealsGoalCount: 4,
    dailySleepGoalHours: 7.5,
    weeklyWorkoutGoalDays: 4,
    dietaryRestrictions: [],
    foodPreferences: ['comida caseira', 'café sem açúcar'],
    allergies: [],
  });
  assert.equal(valid.success, true);

  const invalidTimezone = profileFormSchema.safeParse({
    nickname: 'Geovanne',
    biologicalSex: 'male',
    timezone: 'Invalid/Zone',
    goals: [],
    trackedHabits: ['hydration'],
    workRoutine: 'mixed',
    weightUnit: 'kg',
    volumeUnit: 'ml',
    dailyWaterGoalMl: 2000,
    dietaryRestrictions: [],
    foodPreferences: [],
    allergies: [],
  });
  assert.equal(invalidTimezone.success, false);
});

test('Etapa 2.1 preferencesFormSchema valida comunicação proativa, silêncio, lembretes por hábito, cores e Ácida', () => {
  const valid = preferencesFormSchema.safeParse({
    personality: 'acida',
    provocationIntensity: 2,
    acidaIntensity: 'moderada',
    motivationalFrequency: 'medium',
    allowProfanity: false,
    useEmojis: false,
    responseLength: 'medium',
    encouragementStyle: 'accountability',
    avoidedTopics: ['peso diário'],
    themeMode: 'dark',
    proactiveOnOpen: true,
    notificationsEnabled: true,
    quietHoursStart: '22:00',
    quietHoursEnd: '08:00',
    proactiveDailyLimit: 2,
    habitReminders: {
      nutrition: true,
      hydration: true,
      activity: true,
      sleep: true,
      mood: false,
      bodyMetrics: false,
    },
    habitColors: {
      nutrition: '#E11D48',
      hydration: '#3B82F6',
      activity: '#10B981',
      sleep: '#7C3AED',
      mood: '#F59E0B',
      bodyMetrics: '#0EA5E9',
    },
    notificationsPausedUntil: '2026-12-10T23:59',
  });
  assert.equal(valid.success, true);

  const invalidLimit = preferencesFormSchema.safeParse({
    personality: 'acida',
    provocationIntensity: 2,
    acidaIntensity: 'moderada',
    motivationalFrequency: 'medium',
    allowProfanity: false,
    useEmojis: false,
    responseLength: 'medium',
    encouragementStyle: 'support',
    avoidedTopics: [],
    themeMode: 'system',
    proactiveOnOpen: true,
    notificationsEnabled: true,
    quietHoursStart: '22:00',
    quietHoursEnd: '08:00',
    proactiveDailyLimit: 25,
    habitReminders: {
      nutrition: true,
      hydration: true,
      activity: true,
      sleep: true,
      mood: false,
      bodyMetrics: false,
    },
  });
  assert.equal(invalidLimit.success, false);
});

test('Etapa 2.1 chatMessageInputSchema, monaEventInputSchema, MONA_SYSTEM_PROMPT e resolveMonaBackendUrl', () => {
  assert.equal(chatMessageInputSchema.safeParse({ content: 'Oi MONA!' }).success, true);
  assert.equal(chatMessageInputSchema.safeParse({ content: '   ' }).success, false);

  assert.equal(
    monaEventInputSchema.safeParse({
      type: 'chat_message_sent',
      source: 'chat',
      dateKey: '2026-12-04',
      conversationId: 'active',
      messageId: 'msg_1',
    }).success,
    true
  );

  // Sem URL padrão: vazio ou indefinido retorna null
  assert.equal(resolveMonaBackendUrl(undefined), null);
  assert.equal(resolveMonaBackendUrl(''), null);
  assert.equal(resolveMonaBackendUrl('   '), null);
  assert.equal(resolveMonaBackendUrl('http://insecure.example.com/chat'), null);
  assert.equal(
    resolveMonaBackendUrl('https://mona-worker.example.workers.dev/chat/'),
    'https://mona-worker.example.workers.dev/chat'
  );
  assert.equal(
    resolveMonaBackendUrl('http://localhost:8787/chat'),
    'http://localhost:8787/chat'
  );

  assert.equal(MONA_SYSTEM_PROMPT.includes('NUNCA humilhe'), true);
  assert.equal(MONA_SYSTEM_PROMPT.includes('NUNCA invente dados'), true);
  assert.equal(MONA_SYSTEM_PROMPT.includes('NUNCA grave, altere ou exclua'), true);
  assert.equal(mapAcidaIntensityToLevel('leve'), 1);
  assert.equal(mapAcidaIntensityToLevel('moderada'), 2);
  assert.equal(mapAcidaIntensityToLevel('forte'), 3);

  const workerPayload = buildWorkerPromptPayload({
    personality: 'acida',
    acidaIntensity: 'moderada',
    nickname: 'Geo',
    avoidedTopics: [],
  });
  assert.equal(workerPayload.systemPrompt, MONA_SYSTEM_PROMPT);
});
