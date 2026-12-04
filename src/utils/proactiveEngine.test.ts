import assert from 'node:assert/strict';
import test from 'node:test';
import { Timestamp } from 'firebase/firestore';
import {
  DEFAULT_HABIT_COLORS,
  DEFAULT_HABIT_REMINDERS,
  DEFAULT_TRACKED_HABITS,
  type UserPreferences,
  type UserProfile,
} from '../types/mona';
import { buildDailyRecordsSnapshot } from './habitProgress';
import {
  applyProactiveDismissal,
  createInitialProactiveState,
  evaluateProactiveNotification,
  isWithinQuietHours,
} from './proactiveEngine';

function makeFixtures() {
  const now = Timestamp.now();
  const profile: UserProfile = {
    ownerUid: 'u1',
    nickname: 'Geo',
    biologicalSex: 'male',
    timezone: 'America/Recife',
    goals: ['emagrecimento'],
    trackedHabits: DEFAULT_TRACKED_HABITS,
    workRoutine: 'mixed',
    wakeTimeHabitual: '07:00',
    sleepTimeHabitual: '23:00',
    preferredWorkoutTime: '18:00',
    weightUnit: 'kg',
    volumeUnit: 'ml',
    dailyWaterGoalMl: 2000,
    dietaryRestrictions: [],
    foodPreferences: [],
    allergies: [],
    createdAt: now,
    updatedAt: now,
  };
  const preferences: UserPreferences = {
    ownerUid: 'u1',
    personality: 'amiga',
    provocationIntensity: 2,
    acidaIntensity: 'moderada',
    motivationalFrequency: 'medium',
    allowProfanity: false,
    useEmojis: false,
    responseLength: 'medium',
    encouragementStyle: 'support',
    avoidedTopics: [],
    themeMode: 'light',
    proactiveOnOpen: true,
    notificationsEnabled: true,
    quietHoursStart: '22:00',
    quietHoursEnd: '08:00',
    proactiveDailyLimit: 2,
    habitReminders: { ...DEFAULT_HABIT_REMINDERS },
    habitColors: { ...DEFAULT_HABIT_COLORS },
    createdAt: now,
    updatedAt: now,
  };
  const emptySnapshot = buildDailyRecordsSnapshot({
    dateKey: '2026-12-04',
    nutritionLogs: [],
    hydrationLogs: [],
    activityLogs: [],
    sleepLogs: [],
    moodLogs: [],
    bodyMetricLogs: [],
  });
  return { profile, preferences, emptySnapshot };
}

test('isWithinQuietHours respeita janela noturna passando pela meia-noite', () => {
  assert.equal(isWithinQuietHours('22:30', '22:00', '08:00'), true);
  assert.equal(isWithinQuietHours('03:15', '22:00', '08:00'), true);
  assert.equal(isWithinQuietHours('08:00', '22:00', '08:00'), false);
  assert.equal(isWithinQuietHours('14:00', '22:00', '08:00'), false);
});

test('evaluateProactiveNotification respeita silêncio, limite de 2/dia e pausa por ignorar', () => {
  const { profile, preferences, emptySnapshot } = makeFixtures();
  const baseState = createInitialProactiveState('2026-12-04');

  // Horário de silêncio -> null
  const inQuiet = evaluateProactiveNotification({
    profile,
    preferences,
    snapshot: emptySnapshot,
    runtimeState: baseState,
    currentTimeHHMM: '23:10',
  });
  assert.equal(inQuiet, null);

  // Na janela de treino (17:45) gera aviso de atividade com deep link correto
  const workoutReminder = evaluateProactiveNotification({
    profile,
    preferences,
    snapshot: emptySnapshot,
    runtimeState: baseState,
    currentTimeHHMM: '17:45',
  });
  assert.ok(workoutReminder);
  assert.equal(workoutReminder.domain, 'activity');
  assert.equal(workoutReminder.hashTarget, '#diario?action=activity');

  // Limite diário já atingido (2) -> null
  const capped = evaluateProactiveNotification({
    profile,
    preferences,
    snapshot: emptySnapshot,
    runtimeState: { ...baseState, sentTodayCount: 2 },
    currentTimeHHMM: '17:45',
  });
  assert.equal(capped, null);

  // Ignorar 2 vezes pausa o domínio sem punição
  const nowMs = Date.now();
  const after1 = applyProactiveDismissal(baseState, 'activity', nowMs);
  const after2 = applyProactiveDismissal(after1, 'activity', nowMs + 1000);
  const afterDismiss = evaluateProactiveNotification({
    profile,
    preferences,
    snapshot: emptySnapshot,
    runtimeState: after2,
    now: new Date(nowMs + 2000),
    currentTimeHHMM: '17:45',
  });
  // Deve pular 'activity' porque foi pausado após 2 dispensas
  assert.ok(!afterDismiss || afterDismiss.domain !== 'activity');
});
