import assert from 'node:assert/strict';
import test from 'node:test';
import { Timestamp } from 'firebase/firestore';
import {
  DEFAULT_HABIT_COLORS,
  DEFAULT_TRACKED_HABITS,
  type UserProfile,
} from '../types/mona';
import { buildDailyRecordsSnapshot, buildRainbowHabitRings } from './habitProgress';

function makeTestProfile(): UserProfile {
  const now = Timestamp.now();
  return {
    ownerUid: 'u1',
    nickname: 'Geo',
    biologicalSex: 'male',
    timezone: 'America/Recife',
    goals: ['emagrecimento'],
    trackedHabits: DEFAULT_TRACKED_HABITS,
    workRoutine: 'mixed',
    weightUnit: 'kg',
    volumeUnit: 'ml',
    dailyWaterGoalMl: 2000,
    dailyMealsGoalCount: 4,
    dailySleepGoalHours: 8,
    weeklyWorkoutGoalDays: 4,
    dietaryRestrictions: [],
    foodPreferences: [],
    allergies: [],
    createdAt: now,
    updatedAt: now,
  };
}

test('buildRainbowHabitRings calcula progresso real dos 5 anéis e usa cores customizadas', () => {
  const now = Timestamp.now();
  const profile = makeTestProfile();
  const snapshot = buildDailyRecordsSnapshot({
    dateKey: '2026-12-04',
    nutritionLogs: [
      {
        id: 'n1',
        ownerUid: 'u1',
        dateKey: '2026-12-04',
        timeHHMM: '08:00',
        mealType: 'breakfast',
        summary: 'Ovos e cuscuz',
        items: ['Ovos', 'Cuscuz'],
        estimatedCaloriesKcal: 350,
        estimatedProteinG: 18,
        isEstimate: true,
        estimationBasis: 'textual_estimate',
        inputMethod: 'text_ai',
        notes: '',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'n2',
        ownerUid: 'u1',
        dateKey: '2026-12-04',
        timeHHMM: '12:30',
        mealType: 'lunch',
        summary: 'Almoço',
        items: ['Arroz', 'Frango'],
        estimatedCaloriesKcal: 500,
        estimatedProteinG: 35,
        isEstimate: true,
        estimationBasis: 'textual_estimate',
        inputMethod: 'text_ai',
        notes: '',
        createdAt: now,
        updatedAt: now,
      },
    ],
    hydrationLogs: [
      {
        id: 'h1',
        ownerUid: 'u1',
        dateKey: '2026-12-04',
        timeHHMM: '09:00',
        amountMl: 1000,
        beverageType: 'water',
        inputMethod: 'manual',
        notes: '',
        createdAt: now,
        updatedAt: now,
      },
    ],
    activityLogs: [
      {
        id: 'a1',
        ownerUid: 'u1',
        dateKey: '2026-12-04',
        timeHHMM: '18:00',
        activityName: 'Corrida',
        category: 'cardio',
        durationMinutes: 40,
        intensity: 'moderate',
        isEstimate: false,
        inputMethod: 'manual',
        notes: '',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'a2',
        ownerUid: 'u1',
        dateKey: '2026-12-03',
        timeHHMM: '18:00',
        activityName: 'Musculação',
        category: 'strength',
        durationMinutes: 50,
        intensity: 'moderate',
        isEstimate: false,
        inputMethod: 'manual',
        notes: '',
        createdAt: now,
        updatedAt: now,
      },
    ],
    sleepLogs: [
      {
        id: 's1',
        ownerUid: 'u1',
        dateKey: '2026-12-04',
        bedTime: '23:00',
        wakeTime: '07:00',
        durationMinutes: 480,
        quality: 5,
        inputMethod: 'manual',
        notes: '',
        createdAt: now,
        updatedAt: now,
      },
    ],
    moodLogs: [
      {
        id: 'm1',
        ownerUid: 'u1',
        dateKey: '2026-12-04',
        timeHHMM: '10:00',
        moodScore: 4,
        tags: [],
        inputMethod: 'manual',
        notes: '',
        createdAt: now,
        updatedAt: now,
      },
    ],
    bodyMetricLogs: [],
  });

  const rings = buildRainbowHabitRings(snapshot, profile, {
    ...DEFAULT_HABIT_COLORS,
    hydration: '#112233',
  });

  assert.equal(rings.length, 5);
  const water = rings.find((r) => r.domain === 'hydration')!;
  assert.equal(water.color, '#112233');
  assert.equal(water.percent, 50);

  const nutrition = rings.find((r) => r.domain === 'nutrition')!;
  assert.equal(nutrition.percent, 50); // 2/4 refeições

  const activity = rings.find((r) => r.domain === 'activity')!;
  assert.equal(activity.percent, 50); // 2/4 dias na semana

  const sleep = rings.find((r) => r.domain === 'sleep')!;
  assert.equal(sleep.percent, 100); // 8h/8h

  const mood = rings.find((r) => r.domain === 'mood')!;
  assert.equal(mood.percent, 80); // 4/5
});
