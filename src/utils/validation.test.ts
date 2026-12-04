import assert from 'node:assert/strict';
import test from 'node:test';
import {
  activityLogInputSchema,
  bodyMetricLogInputSchema,
  hydrationLogInputSchema,
  isValidCalendarDateKey,
  moodLogInputSchema,
  nutritionLogInputSchema,
  RECORD_LIMITS,
  sanitizeStringList,
  sleepLogInputSchema,
} from './validation';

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
