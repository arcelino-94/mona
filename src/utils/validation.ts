import { z } from 'zod';

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const HHMM_PATTERN = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
export const DATE_KEY_PATTERN = /^[0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$/;

export const LIMITS = {
  NICKNAME_MAX: 60,
  DISPLAY_NAME_MAX: 120,
  NOTES_MAX: 600,
  LIST_ITEM_MAX: 120,
  GOALS_MAX: 10,
  RESTRICTIONS_MAX: 20,
  HEALTH_LIST_MAX: 25,
  AVOIDED_TOPICS_MAX: 15,
  WATER_MIN_ML: 500,
  WATER_MAX_ML: 10000,
  AGE_MIN: 13,
  AGE_MAX: 120,
  HEIGHT_MIN_CM: 80,
  HEIGHT_MAX_CM: 250,
  WEIGHT_MIN_KG: 20,
  WEIGHT_MAX_KG: 400,
} as const;

export const RECORD_LIMITS = {
  NUTRITION_SUMMARY_MAX: 200,
  NUTRITION_ITEMS_MAX: 20,
  NUTRITION_CALORIES_MAX: 10000,
  NUTRITION_PROTEIN_MAX: 1000,
  NUTRITION_CARBS_MAX: 1500,
  NUTRITION_FAT_MAX: 1000,
  HYDRATION_MIN_ML: 10,
  HYDRATION_MAX_ML: 5000,
  ACTIVITY_NAME_MAX: 100,
  DURATION_MIN_MINUTES: 1,
  DURATION_MAX_MINUTES: 1440,
  SLEEP_DURATION_MIN_MINUTES: 0,
  SLEEP_DURATION_MAX_MINUTES: 1440,
  SLEEP_AWAKENINGS_MAX: 30,
  ACTIVITY_CALORIES_MAX: 8000,
  MOOD_TAGS_MAX: 8,
  WAIST_MIN_CM: 30,
  WAIST_MAX_CM: 250,
  HIP_MIN_CM: 40,
  HIP_MAX_CM: 250,
  CHEST_MIN_CM: 40,
  CHEST_MAX_CM: 250,
  ARM_MIN_CM: 10,
  ARM_MAX_CM: 100,
  THIGH_MIN_CM: 20,
  THIGH_MAX_CM: 150,
  BODY_FAT_MIN_PERCENT: 2,
  BODY_FAT_MAX_PERCENT: 75,
} as const;

export function isValidCalendarDateKey(value: string): boolean {
  if (!DATE_KEY_PATTERN.test(value)) return false;
  const [yearStr, monthStr, dayStr] = value.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function sanitizeText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function sanitizeStringList(items: string[], maxItems: number): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of items) {
    const cleaned = sanitizeText(raw, LIMITS.LIST_ITEM_MAX);
    if (cleaned.length > 0 && !seen.has(cleaned.toLowerCase())) {
      seen.add(cleaned.toLowerCase());
      result.push(cleaned);
      if (result.length >= maxItems) break;
    }
  }
  return result;
}

export function parseCommaList(raw: string, maxItems: number): string[] {
  return sanitizeStringList(raw.split(','), maxItems);
}

export const profileFormSchema = z.object({
  nickname: z
    .string()
    .trim()
    .min(1, 'Informe como prefere ser chamado(a).')
    .max(LIMITS.NICKNAME_MAX, `Máximo de ${LIMITS.NICKNAME_MAX} caracteres.`),
  age: z
    .number()
    .int('Idade deve ser um número inteiro.')
    .min(LIMITS.AGE_MIN, `Idade mínima: ${LIMITS.AGE_MIN} anos.`)
    .max(LIMITS.AGE_MAX, `Idade máxima: ${LIMITS.AGE_MAX} anos.`)
    .optional(),
  heightCm: z
    .number()
    .min(LIMITS.HEIGHT_MIN_CM, `Altura mínima: ${LIMITS.HEIGHT_MIN_CM} cm.`)
    .max(LIMITS.HEIGHT_MAX_CM, `Altura máxima: ${LIMITS.HEIGHT_MAX_CM} cm.`)
    .optional(),
  currentWeightKg: z
    .number()
    .min(LIMITS.WEIGHT_MIN_KG, `Peso mínimo: ${LIMITS.WEIGHT_MIN_KG} kg.`)
    .max(LIMITS.WEIGHT_MAX_KG, `Peso máximo: ${LIMITS.WEIGHT_MAX_KG} kg.`)
    .optional(),
  biologicalSex: z.enum(['female', 'male', 'not_informed']),
  goals: z.array(z.string().max(LIMITS.LIST_ITEM_MAX)).max(LIMITS.GOALS_MAX),
  workRoutine: z.enum(['sedentary', 'mixed', 'active', 'not_informed']),
  wakeTimeHabitual: z.string().regex(HHMM_PATTERN, 'Horário inválido (HH:MM).').optional(),
  sleepTimeHabitual: z.string().regex(HHMM_PATTERN, 'Horário inválido (HH:MM).').optional(),
  dailyWaterGoalMl: z
    .number()
    .int('Meta de água deve ser em ml inteiros.')
    .min(LIMITS.WATER_MIN_ML, `Mínimo de ${LIMITS.WATER_MIN_ML} ml.`)
    .max(LIMITS.WATER_MAX_ML, `Máximo de ${LIMITS.WATER_MAX_ML} ml.`),
  dietaryRestrictions: z.array(z.string().max(LIMITS.LIST_ITEM_MAX)).max(LIMITS.RESTRICTIONS_MAX),
  allergies: z.array(z.string().max(LIMITS.LIST_ITEM_MAX)).max(LIMITS.RESTRICTIONS_MAX),
});

export const healthProfileFormSchema = z.object({
  conditions: z.array(z.string().max(LIMITS.LIST_ITEM_MAX)).max(LIMITS.HEALTH_LIST_MAX),
  medications: z.array(z.string().max(LIMITS.LIST_ITEM_MAX)).max(LIMITS.HEALTH_LIST_MAX),
  injuries: z.array(z.string().max(LIMITS.LIST_ITEM_MAX)).max(LIMITS.HEALTH_LIST_MAX),
  physicalLimitations: z.array(z.string().max(LIMITS.LIST_ITEM_MAX)).max(LIMITS.HEALTH_LIST_MAX),
  medicalFollowUp: z.boolean(),
  notes: z.string().max(LIMITS.NOTES_MAX, `Máximo de ${LIMITS.NOTES_MAX} caracteres.`),
  allowAiContext: z.boolean(),
});

export const preferencesFormSchema = z.object({
  personality: z.enum(['carinhosa', 'amiga', 'treinadora', 'acida']),
  provocationIntensity: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  motivationalFrequency: z.enum(['low', 'medium', 'high']),
  allowProfanity: z.boolean(),
  useEmojis: z.boolean(),
  responseLength: z.enum(['short', 'medium', 'detailed']),
  encouragementStyle: z.enum(['support', 'accountability']),
  avoidedTopics: z.array(z.string().max(LIMITS.LIST_ITEM_MAX)).max(LIMITS.AVOIDED_TOPICS_MAX),
  themeMode: z.enum(['light', 'dark', 'system']),
  proactiveOnOpen: z.boolean(),
  quietHoursStart: z.string().regex(HHMM_PATTERN, 'Horário inválido (HH:MM).'),
  quietHoursEnd: z.string().regex(HHMM_PATTERN, 'Horário inválido (HH:MM).'),
});

export const recordInputMethodSchema = z.enum([
  'manual',
  'text_ai',
  'photo_ephemeral',
  'audio_ephemeral',
  'mixed_ephemeral',
]);

export const dateKeySchema = z
  .string()
  .refine(isValidCalendarDateKey, 'Data inválida (use YYYY-MM-DD).');

export const timeHHMMSchema = z.string().regex(HHMM_PATTERN, 'Horário inválido (HH:MM).');

export const nutritionLogInputSchema = z.object({
  dateKey: dateKeySchema,
  timeHHMM: timeHHMMSchema,
  mealType: z.enum(['breakfast', 'lunch', 'dinner', 'snack', 'other']),
  summary: z
    .string()
    .trim()
    .min(1, 'Descreva brevemente a refeição.')
    .max(
      RECORD_LIMITS.NUTRITION_SUMMARY_MAX,
      `Máximo de ${RECORD_LIMITS.NUTRITION_SUMMARY_MAX} caracteres.`
    ),
  items: z
    .array(z.string().trim().min(1).max(LIMITS.LIST_ITEM_MAX))
    .max(RECORD_LIMITS.NUTRITION_ITEMS_MAX),
  estimatedCaloriesKcal: z
    .number()
    .min(0)
    .max(RECORD_LIMITS.NUTRITION_CALORIES_MAX)
    .optional(),
  estimatedProteinG: z.number().min(0).max(RECORD_LIMITS.NUTRITION_PROTEIN_MAX).optional(),
  estimatedCarbsG: z.number().min(0).max(RECORD_LIMITS.NUTRITION_CARBS_MAX).optional(),
  estimatedFatG: z.number().min(0).max(RECORD_LIMITS.NUTRITION_FAT_MAX).optional(),
  isEstimate: z.boolean(),
  estimationBasis: z.enum([
    'not_calculated',
    'user_reported',
    'visual_estimate',
    'textual_estimate',
  ]),
  inputMethod: recordInputMethodSchema,
  notes: z.string().max(LIMITS.NOTES_MAX, `Máximo de ${LIMITS.NOTES_MAX} caracteres.`),
});

export const hydrationLogInputSchema = z.object({
  dateKey: dateKeySchema,
  timeHHMM: timeHHMMSchema,
  amountMl: z
    .number()
    .int('Informe a quantidade em ml inteiros.')
    .min(RECORD_LIMITS.HYDRATION_MIN_ML, `Mínimo de ${RECORD_LIMITS.HYDRATION_MIN_ML} ml.`)
    .max(RECORD_LIMITS.HYDRATION_MAX_ML, `Máximo de ${RECORD_LIMITS.HYDRATION_MAX_ML} ml.`),
  beverageType: z.enum(['water', 'tea', 'coffee', 'electrolyte', 'other']),
  inputMethod: recordInputMethodSchema,
  notes: z.string().max(LIMITS.NOTES_MAX, `Máximo de ${LIMITS.NOTES_MAX} caracteres.`),
});

export const activityLogInputSchema = z.object({
  dateKey: dateKeySchema,
  timeHHMM: timeHHMMSchema,
  activityName: z
    .string()
    .trim()
    .min(1, 'Informe o nome da atividade.')
    .max(
      RECORD_LIMITS.ACTIVITY_NAME_MAX,
      `Máximo de ${RECORD_LIMITS.ACTIVITY_NAME_MAX} caracteres.`
    ),
  category: z.enum(['strength', 'cardio', 'mobility', 'sports', 'walk', 'other']),
  durationMinutes: z
    .number()
    .int('Duração deve ser em minutos inteiros.')
    .min(RECORD_LIMITS.DURATION_MIN_MINUTES)
    .max(RECORD_LIMITS.DURATION_MAX_MINUTES),
  intensity: z.enum(['light', 'moderate', 'vigorous']),
  estimatedCaloriesBurned: z
    .number()
    .min(0)
    .max(RECORD_LIMITS.ACTIVITY_CALORIES_MAX)
    .optional(),
  isEstimate: z.boolean(),
  inputMethod: recordInputMethodSchema,
  notes: z.string().max(LIMITS.NOTES_MAX, `Máximo de ${LIMITS.NOTES_MAX} caracteres.`),
});

export const sleepLogInputSchema = z.object({
  dateKey: dateKeySchema,
  bedTime: timeHHMMSchema,
  wakeTime: timeHHMMSchema,
  durationMinutes: z
    .number()
    .int('Duração do sono deve ser em minutos inteiros.')
    .min(RECORD_LIMITS.SLEEP_DURATION_MIN_MINUTES)
    .max(RECORD_LIMITS.SLEEP_DURATION_MAX_MINUTES),
  quality: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  awakeningsCount: z
    .number()
    .int()
    .min(0)
    .max(RECORD_LIMITS.SLEEP_AWAKENINGS_MAX)
    .optional(),
  inputMethod: recordInputMethodSchema,
  notes: z.string().max(LIMITS.NOTES_MAX, `Máximo de ${LIMITS.NOTES_MAX} caracteres.`),
});

export const moodLogInputSchema = z.object({
  dateKey: dateKeySchema,
  timeHHMM: timeHHMMSchema,
  moodScore: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  energyScore: z
    .union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)])
    .optional(),
  stressScore: z
    .union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)])
    .optional(),
  tags: z
    .array(z.string().trim().min(1).max(LIMITS.LIST_ITEM_MAX))
    .max(RECORD_LIMITS.MOOD_TAGS_MAX),
  inputMethod: recordInputMethodSchema,
  notes: z.string().max(LIMITS.NOTES_MAX, `Máximo de ${LIMITS.NOTES_MAX} caracteres.`),
});

export const bodyMetricFieldsSchema = z.object({
  dateKey: dateKeySchema,
  timeHHMM: timeHHMMSchema,
  weightKg: z.number().min(LIMITS.WEIGHT_MIN_KG).max(LIMITS.WEIGHT_MAX_KG).optional(),
  waistCm: z.number().min(RECORD_LIMITS.WAIST_MIN_CM).max(RECORD_LIMITS.WAIST_MAX_CM).optional(),
  hipCm: z.number().min(RECORD_LIMITS.HIP_MIN_CM).max(RECORD_LIMITS.HIP_MAX_CM).optional(),
  chestCm: z.number().min(RECORD_LIMITS.CHEST_MIN_CM).max(RECORD_LIMITS.CHEST_MAX_CM).optional(),
  armCm: z.number().min(RECORD_LIMITS.ARM_MIN_CM).max(RECORD_LIMITS.ARM_MAX_CM).optional(),
  thighCm: z.number().min(RECORD_LIMITS.THIGH_MIN_CM).max(RECORD_LIMITS.THIGH_MAX_CM).optional(),
  bodyFatPercent: z
    .number()
    .min(RECORD_LIMITS.BODY_FAT_MIN_PERCENT)
    .max(RECORD_LIMITS.BODY_FAT_MAX_PERCENT)
    .optional(),
  inputMethod: recordInputMethodSchema,
  notes: z.string().max(LIMITS.NOTES_MAX, `Máximo de ${LIMITS.NOTES_MAX} caracteres.`),
});

export const bodyMetricLogInputSchema = bodyMetricFieldsSchema.refine(
  (data) =>
    data.weightKg !== undefined ||
    data.waistCm !== undefined ||
    data.hipCm !== undefined ||
    data.chestCm !== undefined ||
    data.armCm !== undefined ||
    data.thighCm !== undefined ||
    data.bodyFatPercent !== undefined,
  {
    message: 'Informe ao menos uma medida corporal ou peso.',
  }
);

export type ProfileFormInput = z.infer<typeof profileFormSchema>;
export type HealthProfileFormInput = z.infer<typeof healthProfileFormSchema>;
export type PreferencesFormInput = z.infer<typeof preferencesFormSchema>;

export type NutritionLogInput = z.infer<typeof nutritionLogInputSchema>;
export type HydrationLogInput = z.infer<typeof hydrationLogInputSchema>;
export type ActivityLogInput = z.infer<typeof activityLogInputSchema>;
export type SleepLogInput = z.infer<typeof sleepLogInputSchema>;
export type MoodLogInput = z.infer<typeof moodLogInputSchema>;
export type BodyMetricLogInput = z.infer<typeof bodyMetricLogInputSchema>;
