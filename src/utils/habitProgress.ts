import {
  DEFAULT_HABIT_COLORS,
  type ActivityLog,
  type BodyMetricLog,
  type HabitColorsConfig,
  type HabitDomain,
  type HydrationLog,
  type MoodLog,
  type NutritionLog,
  type OperationalDailySummary,
  type SleepLog,
  type UserProfile,
} from '../types/mona';
import type { QuickActionKind } from './hashNavigation';
import { calculateSleepWindowHours } from './healthMetrics';

export interface WeeklyActivityPoint {
  dateKey: string;
  label: string;
  minutes: number;
}

export interface DailyRecordsSnapshot {
  dateKey: string;
  todayNutrition: NutritionLog[];
  todayHydration: HydrationLog[];
  todayActivity: ActivityLog[];
  todaySleep: SleepLog[];
  todayMood: MoodLog[];
  allBodyMetrics: BodyMetricLog[];
  caloriesTodayKcal: number;
  proteinTodayG: number;
  carbsTodayG: number;
  fatTodayG: number;
  mealsTodayCount: number;
  waterTodayMl: number;
  activityMinutesToday: number;
  weeklyActivityMinutesTotal: number;
  weeklyWorkoutDaysCompleted: number;
  weeklyActivityByDay: WeeklyActivityPoint[];
  sleepMinutesToday: number;
  latestMoodScore?: 1 | 2 | 3 | 4 | 5;
  latestWeightKg?: number;
}

export interface RainbowHabitRingItem {
  domain: Exclude<HabitDomain, 'bodyMetrics'>;
  label: string;
  color: string;
  currentValueLabel: string;
  goalValueLabel: string;
  percent: number;
  progressRatio: number;
  hasLogToday: boolean;
  quickAction: QuickActionKind;
}

const WEEKDAY_SHORT_LABELS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function getCurrentWeekDateKeys(todayDateKey: string): { dateKey: string; label: string }[] {
  const [y, m, d] = todayDateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  // Convert JS getUTCDay (0=Sun..6=Sat) to Monday-first index (0=Mon..6=Sun)
  const monIndex = (dt.getUTCDay() + 6) % 7;
  const mondayDateKey = shiftDateKey(todayDateKey, -monIndex);
  return WEEKDAY_SHORT_LABELS.map((label, idx) => ({
    dateKey: shiftDateKey(mondayDateKey, idx),
    label,
  }));
}

export function buildDailyRecordsSnapshot(params: {
  dateKey: string;
  nutritionLogs: NutritionLog[];
  hydrationLogs: HydrationLog[];
  activityLogs: ActivityLog[];
  sleepLogs: SleepLog[];
  moodLogs: MoodLog[];
  bodyMetricLogs: BodyMetricLog[];
}): DailyRecordsSnapshot {
  const {
    dateKey,
    nutritionLogs,
    hydrationLogs,
    activityLogs,
    sleepLogs,
    moodLogs,
    bodyMetricLogs,
  } = params;

  const todayNutrition = nutritionLogs.filter((item) => item.dateKey === dateKey);
  const todayHydration = hydrationLogs.filter((item) => item.dateKey === dateKey);
  const todayActivity = activityLogs.filter((item) => item.dateKey === dateKey);
  const todaySleep = sleepLogs.filter((item) => item.dateKey === dateKey);
  const todayMood = moodLogs.filter((item) => item.dateKey === dateKey);

  const caloriesTodayKcal = Math.round(
    todayNutrition.reduce((acc, item) => acc + (item.estimatedCaloriesKcal || 0), 0)
  );
  const proteinTodayG =
    Math.round(todayNutrition.reduce((acc, item) => acc + (item.estimatedProteinG || 0), 0) * 10) /
    10;
  const carbsTodayG =
    Math.round(todayNutrition.reduce((acc, item) => acc + (item.estimatedCarbsG || 0), 0) * 10) /
    10;
  const fatTodayG =
    Math.round(todayNutrition.reduce((acc, item) => acc + (item.estimatedFatG || 0), 0) * 10) / 10;

  const waterTodayMl = Math.round(
    todayHydration.reduce((acc, item) => acc + (item.amountMl || 0), 0)
  );
  const activityMinutesToday = Math.round(
    todayActivity.reduce((acc, item) => acc + (item.durationMinutes || 0), 0)
  );

  const weekDays = getCurrentWeekDateKeys(dateKey);
  const minutesMap = new Map<string, number>();
  for (const item of activityLogs) {
    minutesMap.set(item.dateKey, (minutesMap.get(item.dateKey) || 0) + item.durationMinutes);
  }

  const weeklyActivityByDay: WeeklyActivityPoint[] = weekDays.map((day) => ({
    dateKey: day.dateKey,
    label: day.label,
    minutes: Math.round(minutesMap.get(day.dateKey) || 0),
  }));

  const weeklyActivityMinutesTotal = weeklyActivityByDay.reduce((acc, d) => acc + d.minutes, 0);
  const weeklyWorkoutDaysCompleted = weeklyActivityByDay.filter((d) => d.minutes > 0).length;

  const sleepMinutesToday = Math.round(
    todaySleep.reduce((acc, item) => acc + (item.durationMinutes || 0), 0)
  );

  const latestMoodScore = todayMood[0]?.moodScore;
  const latestWeightEntry = bodyMetricLogs.find((item) => item.weightKg !== undefined);

  return {
    dateKey,
    todayNutrition,
    todayHydration,
    todayActivity,
    todaySleep,
    todayMood,
    allBodyMetrics: bodyMetricLogs,
    caloriesTodayKcal,
    proteinTodayG,
    carbsTodayG,
    fatTodayG,
    mealsTodayCount: todayNutrition.length,
    waterTodayMl,
    activityMinutesToday,
    weeklyActivityMinutesTotal,
    weeklyWorkoutDaysCompleted,
    weeklyActivityByDay,
    sleepMinutesToday,
    latestMoodScore,
    latestWeightKg: latestWeightEntry?.weightKg,
  };
}

export function buildOperationalDailySummary(
  snapshot: DailyRecordsSnapshot,
  profile: UserProfile
): OperationalDailySummary {
  return {
    mealsLoggedCount: snapshot.mealsTodayCount,
    totalWaterMl: snapshot.waterTodayMl,
    waterGoalMl: profile.dailyWaterGoalMl,
    activityMinutes: snapshot.activityMinutesToday,
    ...(snapshot.sleepMinutesToday > 0 ? { sleepDurationMinutes: snapshot.sleepMinutesToday } : {}),
    ...(snapshot.latestMoodScore ? { latestMoodScore: snapshot.latestMoodScore } : {}),
    ...(snapshot.latestWeightKg !== undefined
      ? { latestWeightKg: snapshot.latestWeightKg }
      : profile.currentWeightKg !== undefined
        ? { latestWeightKg: profile.currentWeightKg }
        : {}),
  };
}

export function buildRainbowHabitRings(
  snapshot: DailyRecordsSnapshot,
  profile: UserProfile,
  habitColors?: Partial<HabitColorsConfig>
): RainbowHabitRingItem[] {
  const colors: HabitColorsConfig = {
    ...DEFAULT_HABIT_COLORS,
    ...(habitColors || {}),
  };

  const waterGoal = Math.max(500, profile.dailyWaterGoalMl || 2000);
  const waterRatio = Math.min(1, Math.max(0, snapshot.waterTodayMl / waterGoal));

  // Alimentação: usa meta de calorias ou meta configurável de refeições por dia (padrão 3)
  const mealsGoal = profile.dailyMealsGoalCount ?? 3;
  const useCaloriesGoal =
    profile.dailyCaloriesGoalKcal !== undefined &&
    profile.dailyCaloriesGoalKcal > 0 &&
    snapshot.caloriesTodayKcal > 0;
  const nutritionRatio = useCaloriesGoal
    ? Math.min(1, Math.max(0, snapshot.caloriesTodayKcal / profile.dailyCaloriesGoalKcal!))
    : Math.min(1, Math.max(0, snapshot.mealsTodayCount / mealsGoal));

  const nutritionValueLabel =
    snapshot.caloriesTodayKcal > 0
      ? `${snapshot.caloriesTodayKcal} kcal`
      : `${snapshot.mealsTodayCount} ref.`;
  const nutritionGoalLabel =
    profile.dailyCaloriesGoalKcal !== undefined
      ? `/${profile.dailyCaloriesGoalKcal} kcal`
      : `/${mealsGoal} ref.`;

  // Atividade física: compara dias ativos na semana vs meta semanal (ou 30 min no dia quando meta semanal é 0)
  const weeklyGoalDays = profile.weeklyWorkoutGoalDays ?? 3;
  const activityRatio =
    weeklyGoalDays > 0
      ? Math.min(1, Math.max(0, snapshot.weeklyWorkoutDaysCompleted / weeklyGoalDays))
      : Math.min(1, Math.max(0, snapshot.activityMinutesToday / 30));

  const sleepGoalHours =
    profile.dailySleepGoalHours ??
    calculateSleepWindowHours(profile.wakeTimeHabitual, profile.sleepTimeHabitual) ??
    8;
  const sleepHoursToday = Math.round((snapshot.sleepMinutesToday / 60) * 10) / 10;
  const sleepRatio = Math.min(1, Math.max(0, sleepHoursToday / Math.max(4, sleepGoalHours)));

  const moodScore = snapshot.latestMoodScore ?? 0;
  const moodRatio = moodScore > 0 ? Math.min(1, Math.max(0, moodScore / 5)) : 0;

  return [
    {
      domain: 'hydration',
      label: 'Água',
      color: colors.hydration,
      currentValueLabel: `${snapshot.waterTodayMl} ml`,
      goalValueLabel: `/${waterGoal} ml`,
      percent: Math.round(waterRatio * 100),
      progressRatio: waterRatio,
      hasLogToday: snapshot.todayHydration.length > 0,
      quickAction: 'hydration',
    },
    {
      domain: 'nutrition',
      label: 'Alimentação',
      color: colors.nutrition,
      currentValueLabel: nutritionValueLabel,
      goalValueLabel: nutritionGoalLabel,
      percent: Math.round(nutritionRatio * 100),
      progressRatio: nutritionRatio,
      hasLogToday: snapshot.todayNutrition.length > 0,
      quickAction: 'nutrition_text',
    },
    {
      domain: 'activity',
      label: 'Atividade',
      color: colors.activity,
      currentValueLabel:
        weeklyGoalDays > 0
          ? `${snapshot.weeklyWorkoutDaysCompleted}d`
          : `${snapshot.activityMinutesToday} min`,
      goalValueLabel: weeklyGoalDays > 0 ? `/${weeklyGoalDays}d sem` : '/30 min',
      percent: Math.round(activityRatio * 100),
      progressRatio: activityRatio,
      hasLogToday: snapshot.todayActivity.length > 0,
      quickAction: 'activity',
    },
    {
      domain: 'sleep',
      label: 'Sono',
      color: colors.sleep,
      currentValueLabel: snapshot.sleepMinutesToday > 0 ? `${sleepHoursToday}h` : '0h',
      goalValueLabel: `/${sleepGoalHours}h`,
      percent: Math.round(sleepRatio * 100),
      progressRatio: sleepRatio,
      hasLogToday: snapshot.todaySleep.length > 0,
      quickAction: 'sleep',
    },
    {
      domain: 'mood',
      label: 'Humor',
      color: colors.mood,
      currentValueLabel: moodScore > 0 ? `${moodScore}/5` : '—',
      goalValueLabel: 'hoje',
      percent: Math.round(moodRatio * 100),
      progressRatio: moodRatio,
      hasLogToday: snapshot.todayMood.length > 0,
      quickAction: 'mood',
    },
  ];
}
