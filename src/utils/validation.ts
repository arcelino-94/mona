import { z } from 'zod';

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const HHMM_PATTERN = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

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

export type ProfileFormInput = z.infer<typeof profileFormSchema>;
export type HealthProfileFormInput = z.infer<typeof healthProfileFormSchema>;
export type PreferencesFormInput = z.infer<typeof preferencesFormSchema>;
