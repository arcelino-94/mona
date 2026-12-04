import type { UserProfile } from '../types/mona';

export function calculateBmi(weightKg?: number, heightCm?: number): number | null {
  if (!weightKg || !heightCm || weightKg <= 0 || heightCm <= 0) {
    return null;
  }
  const heightM = heightCm / 100;
  const bmi = weightKg / (heightM * heightM);
  return Math.round(bmi * 10) / 10;
}

export function calculateSleepWindowHours(wakeTime?: string, sleepTime?: string): number | null {
  if (!wakeTime || !sleepTime) return null;
  const wakeParts = wakeTime.split(':').map(Number);
  const sleepParts = sleepTime.split(':').map(Number);
  if (
    wakeParts.length !== 2 ||
    sleepParts.length !== 2 ||
    wakeParts.some(Number.isNaN) ||
    sleepParts.some(Number.isNaN)
  ) {
    return null;
  }
  const wakeMinutes = wakeParts[0] * 60 + wakeParts[1];
  const sleepMinutes = sleepParts[0] * 60 + sleepParts[1];
  const diff = wakeMinutes >= sleepMinutes
    ? wakeMinutes - sleepMinutes
    : 24 * 60 - sleepMinutes + wakeMinutes;
  return Math.round((diff / 60) * 10) / 10;
}

export function computeProfileCompleteness(profile: Pick<
  UserProfile,
  'nickname' | 'age' | 'heightCm' | 'currentWeightKg' | 'goals'
>): { completed: number; total: number; percent: number } {
  const checks = [
    Boolean(profile.nickname.trim()),
    profile.age !== undefined,
    profile.heightCm !== undefined,
    profile.currentWeightKg !== undefined,
    profile.goals.length > 0,
  ];
  const completed = checks.filter(Boolean).length;
  const total = checks.length;
  return {
    completed,
    total,
    percent: Math.round((completed / total) * 100),
  };
}

export function buildHydrationGaugeRatio(currentMl: number, goalMl: number): number {
  if (goalMl <= 0 || currentMl <= 0) return 0;
  return Math.min(1, Math.max(0, currentMl / goalMl));
}
