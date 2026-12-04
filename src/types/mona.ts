import type { Timestamp } from 'firebase/firestore';

export type MonaTab = 'inicio' | 'mona' | 'diario' | 'evolucao' | 'perfil';

export type PersonalityStyle = 'carinhosa' | 'amiga' | 'treinadora' | 'acida';

export type BiologicalSex = 'female' | 'male' | 'not_informed';

export type WorkRoutine = 'sedentary' | 'mixed' | 'active' | 'not_informed';

export type ThemeMode = 'light' | 'dark' | 'system';

export type OnboardingStage = 'not_started' | 'in_progress' | 'completed';

export type HabitDomain =
  | 'nutrition'
  | 'hydration'
  | 'activity'
  | 'sleep'
  | 'mood'
  | 'bodyMetrics';

export type WeightUnit = 'kg' | 'lb';
export type VolumeUnit = 'ml' | 'l';
export type AcidaIntensity = 'leve' | 'moderada' | 'forte';

export type HabitRemindersConfig = Record<HabitDomain, boolean>;
export type HabitColorsConfig = Record<HabitDomain, string>;

export const DEFAULT_TIMEZONE = 'America/Recife';

export const DEFAULT_TRACKED_HABITS: HabitDomain[] = [
  'nutrition',
  'hydration',
  'activity',
  'sleep',
];

export const DEFAULT_HABIT_REMINDERS: HabitRemindersConfig = {
  nutrition: true,
  hydration: true,
  activity: true,
  sleep: true,
  mood: false,
  bodyMetrics: false,
};

export const DEFAULT_HABIT_COLORS: HabitColorsConfig = {
  hydration: '#3B82F6',
  nutrition: '#E11D48',
  activity: '#10B981',
  sleep: '#7C3AED',
  mood: '#F59E0B',
  bodyMetrics: '#0EA5E9',
};

export interface UserAccount {
  uid: string;
  email: string;
  displayName: string;
  onboardingStage: OnboardingStage;
  privacyAccepted: boolean;
  privacyVersion: string;
  privacyAcceptedAt?: Timestamp;
  healthDataConsentAccepted: boolean;
  healthDataConsentAt?: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface UserProfile {
  ownerUid: string;
  nickname: string;
  age?: number;
  heightCm?: number;
  currentWeightKg?: number;
  targetWeightKg?: number;
  biologicalSex: BiologicalSex;
  timezone: string;
  goals: string[];
  trackedHabits: HabitDomain[];
  workRoutine: WorkRoutine;
  wakeTimeHabitual?: string;
  sleepTimeHabitual?: string;
  preferredWorkoutTime?: string;
  weightUnit: WeightUnit;
  volumeUnit: VolumeUnit;
  dailyWaterGoalMl: number;
  dailyCaloriesGoalKcal?: number;
  dailyProteinGoalG?: number;
  dailyMealsGoalCount?: number;
  dailySleepGoalHours?: number;
  weeklyWorkoutGoalDays?: number;
  dietaryRestrictions: string[];
  foodPreferences: string[];
  allergies: string[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface HealthProfile {
  ownerUid: string;
  conditions: string[];
  medications: string[];
  injuries: string[];
  physicalLimitations: string[];
  medicalFollowUp: boolean;
  notes: string;
  allowAiContext: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface UserPreferences {
  ownerUid: string;
  personality: PersonalityStyle;
  provocationIntensity: 1 | 2 | 3;
  acidaIntensity: AcidaIntensity;
  motivationalFrequency: 'low' | 'medium' | 'high';
  allowProfanity: boolean;
  useEmojis: boolean;
  responseLength: 'short' | 'medium' | 'detailed';
  encouragementStyle: 'support' | 'accountability';
  avoidedTopics: string[];
  themeMode: ThemeMode;
  proactiveOnOpen: boolean;
  notificationsEnabled: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
  proactiveDailyLimit: number;
  habitReminders: HabitRemindersConfig;
  habitColors: HabitColorsConfig;
  notificationsPausedUntil?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface UserDataBundle {
  account: UserAccount;
  profile: UserProfile;
  healthProfile: HealthProfile;
  preferences: UserPreferences;
}

export type ConversationStatus = 'active' | 'archived';

export interface MonaConversation {
  id: string;
  ownerUid: string;
  title: string;
  status: ConversationStatus;
  messageCount: number;
  lastMessagePreview?: string;
  lastMessageAt?: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export type ChatMessageRole = 'user' | 'assistant';

export type ChatMessageStatus = 'saved' | 'sent' | 'backend_pending' | 'error';

export interface ConversationMessage {
  id: string;
  ownerUid: string;
  conversationId: string;
  role: ChatMessageRole;
  content: string;
  status: ChatMessageStatus;
  personality?: PersonalityStyle;
  dateKey: string;
  timeHHMM: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// Fundação da memória operacional (derivada dos registros reais — sem extração automática por IA na Etapa 2.1)
export interface OperationalDailySummary {
  mealsLoggedCount: number;
  totalWaterMl: number;
  waterGoalMl: number;
  activityMinutes: number;
  sleepDurationMinutes?: number;
  latestMoodScore?: 1 | 2 | 3 | 4 | 5;
  latestWeightKg?: number;
}

export interface LastRecordSnapshot {
  domain: HabitDomain;
  recordId: string;
  dateKey: string;
  summary: string;
  recordedAtIso: string;
}

export interface OperationalMemory {
  ownerUid: string;
  dateKey: string;
  timezone: string;
  dailySummary: OperationalDailySummary;
  lastRecord?: LastRecordSnapshot;
  pendingHabits: HabitDomain[];
  streaks: Partial<Record<HabitDomain, number>>;
  generatedFromRecordsAtIso: string;
}

export type InsightCategory = HabitDomain | 'consistency' | 'general';

export interface MonaInsight {
  id: string;
  ownerUid: string;
  category: InsightCategory;
  title: string;
  summary: string;
  basedOnDomains: HabitDomain[];
  confidence: 'factual' | 'pattern';
  dateKey: string;
  acknowledged: boolean;
  createdAt: Timestamp;
}

export type MonaEventType =
  | 'chat_message_sent'
  | 'chat_message_received'
  | 'chat_backend_pending'
  | 'chat_backend_error'
  | 'profile_updated'
  | 'preferences_updated'
  | 'record_logged'
  | 'proactive_prompt_shown'
  | 'proactive_prompt_clicked'
  | 'proactive_prompt_dismissed'
  | 'proactive_push_configured';

export type MonaEventSource = 'chat' | 'profile' | 'preferences' | 'diary' | 'system';

export interface MonaEvent {
  id: string;
  ownerUid: string;
  type: MonaEventType;
  source: MonaEventSource;
  dateKey: string;
  conversationId?: string;
  messageId?: string;
  summary?: string;
  createdAt: Timestamp;
}

export type CloudSyncStatus = 'cloud' | 'local_pending_rules';

export interface SmartMealItemDraft {
  name: string;
  quantityLabel: string;
  grams: number;
  tacoFoodId?: string;
  matchedTacoName?: string;
  caloriesKcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  source: 'taco' | 'estimated';
}

export interface SmartMealDraft {
  dateKey: string;
  timeHHMM: string;
  mealType: MealType;
  summary: string;
  items: SmartMealItemDraft[];
  estimatedCaloriesKcal: number;
  estimatedProteinG: number;
  estimatedCarbsG: number;
  estimatedFatG: number;
  isEstimate: boolean;
  estimationBasis: EstimationBasis;
  inputMethod: RecordInputMethod;
  notes: string;
  analysisSource: 'worker_gemini' | 'studio_gemini' | 'taco_local';
}

export interface ProactiveNotificationItem {
  id: string;
  domain: HabitDomain | 'general';
  signature: string;
  title: string;
  body: string;
  ctaLabel: string;
  hashTarget: string;
  createdAtIso: string;
}

export const HABIT_DOMAIN_OPTIONS: { id: HabitDomain; label: string }[] = [
  { id: 'nutrition', label: 'Alimentação' },
  { id: 'hydration', label: 'Hidratação' },
  { id: 'activity', label: 'Atividade física' },
  { id: 'sleep', label: 'Sono' },
  { id: 'mood', label: 'Humor e energia' },
  { id: 'bodyMetrics', label: 'Peso e medidas' },
];

export const BRAZIL_TIMEZONE_OPTIONS: { id: string; label: string }[] = [
  { id: 'America/Recife', label: 'Recife / Brasília (UTC-3)' },
  { id: 'America/Sao_Paulo', label: 'São Paulo (UTC-3)' },
  { id: 'America/Fortaleza', label: 'Fortaleza (UTC-3)' },
  { id: 'America/Bahia', label: 'Salvador / Bahia (UTC-3)' },
  { id: 'America/Belem', label: 'Belém (UTC-3)' },
  { id: 'America/Manaus', label: 'Manaus (UTC-4)' },
  { id: 'America/Cuiaba', label: 'Cuiabá (UTC-4)' },
  { id: 'America/Rio_Branco', label: 'Rio Branco (UTC-5)' },
  { id: 'America/Noronha', label: 'Fernando de Noronha (UTC-2)' },
];

export type RecordInputMethod =
  | 'manual'
  | 'text_ai'
  | 'photo_ephemeral'
  | 'audio_ephemeral'
  | 'mixed_ephemeral';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'other';

export type EstimationBasis =
  | 'not_calculated'
  | 'user_reported'
  | 'visual_estimate'
  | 'textual_estimate';

export type BeverageType = 'water' | 'tea' | 'coffee' | 'electrolyte' | 'other';

export type ActivityCategory =
  | 'strength'
  | 'cardio'
  | 'mobility'
  | 'sports'
  | 'walk'
  | 'other';

export type ActivityIntensity = 'light' | 'moderate' | 'vigorous';

export type RecordCollectionName =
  | 'nutritionLogs'
  | 'hydrationLogs'
  | 'activityLogs'
  | 'sleepLogs'
  | 'moodLogs'
  | 'bodyMetricLogs';

export interface BaseRecordLog {
  id: string;
  ownerUid: string;
  dateKey: string;
  inputMethod: RecordInputMethod;
  notes: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface NutritionLog extends BaseRecordLog {
  timeHHMM: string;
  mealType: MealType;
  summary: string;
  items: string[];
  estimatedCaloriesKcal?: number;
  estimatedProteinG?: number;
  estimatedCarbsG?: number;
  estimatedFatG?: number;
  isEstimate: boolean;
  estimationBasis: EstimationBasis;
}

export interface HydrationLog extends BaseRecordLog {
  timeHHMM: string;
  amountMl: number;
  beverageType: BeverageType;
}

export interface ActivityLog extends BaseRecordLog {
  timeHHMM: string;
  activityName: string;
  category: ActivityCategory;
  durationMinutes: number;
  intensity: ActivityIntensity;
  estimatedCaloriesBurned?: number;
  isEstimate: boolean;
}

export interface SleepLog extends BaseRecordLog {
  bedTime: string;
  wakeTime: string;
  durationMinutes: number;
  quality: 1 | 2 | 3 | 4 | 5;
  awakeningsCount?: number;
}

export interface MoodLog extends BaseRecordLog {
  timeHHMM: string;
  moodScore: 1 | 2 | 3 | 4 | 5;
  energyScore?: 1 | 2 | 3 | 4 | 5;
  stressScore?: 1 | 2 | 3 | 4 | 5;
  tags: string[];
}

export interface BodyMetricLog extends BaseRecordLog {
  timeHHMM: string;
  weightKg?: number;
  waistCm?: number;
  hipCm?: number;
  chestCm?: number;
  armCm?: number;
  thighCm?: number;
  bodyFatPercent?: number;
}

export interface PersonalityMeta {
  id: PersonalityStyle;
  label: string;
  toneTag: string;
  shortDescription: string;
  sampleLine: string;
  samples: {
    morning: string;
    hydration: string;
    workout: string;
  };
}

export const GOAL_OPTIONS: { id: string; label: string }[] = [
  { id: 'emagrecimento', label: 'Emagrecimento' },
  { id: 'ganho_massa', label: 'Ganho de massa muscular' },
  { id: 'reducao_gordura', label: 'Redução de gordura corporal' },
  { id: 'condicionamento', label: 'Melhora do condicionamento' },
  { id: 'melhora_alimentacao', label: 'Melhora da alimentação' },
  { id: 'melhora_sono', label: 'Melhora do sono' },
  { id: 'aumento_hidratacao', label: 'Aumento da hidratação' },
  { id: 'desenvolvimento_habitos', label: 'Desenvolvimento de hábitos' },
  { id: 'melhora_bem_estar', label: 'Melhora do bem-estar' },
  { id: 'acompanhamento_geral', label: 'Acompanhamento geral da saúde' },
];

export const PERSONALITY_CATALOG: PersonalityMeta[] = [
  {
    id: 'carinhosa',
    label: 'Carinhosa',
    toneTag: 'Acolhimento e leveza',
    shortDescription: 'Gentil, paciente e incentivadora em cada passo.',
    sampleLine:
      'Que bom te ver por aqui hoje. Vamos cuidar do seu ritmo com calma, um passo possível de cada vez.',
    samples: {
      morning: 'Bom dia! Dormiu bem? Hoje a gente vai no seu tempo, sem pressa nem culpa.',
      hydration: 'Lembrete carinhoso de passar na cozinha e tomar um copo de água agora.',
      workout: 'Mesmo vinte minutinhos de movimento já fazem diferença para o seu corpo hoje.',
    },
  },
  {
    id: 'amiga',
    label: 'Amiga',
    toneTag: 'Leve e bem-humorada',
    shortDescription: 'Natural, próxima e descontraída no dia a dia.',
    sampleLine:
      'E aí, tudo certo? Já separou sua garrafinha de água hoje ou vamos precisar de um combinado novo?',
    samples: {
      morning: 'Acordou? Bora começar o dia sem drama — café, água e o básico bem feito.',
      hydration: 'Ei, sua garrafinha mandou perguntar se ela ainda faz parte da sua vida.',
      workout: 'Bora treinar hoje? Prometo que depois a sensação vale cada minuto.',
    },
  },
  {
    id: 'treinadora',
    label: 'Treinadora',
    toneTag: 'Foco e consistência',
    shortDescription: 'Objetiva, disciplinada e orientada a metas claras.',
    sampleLine:
      'Meta de hidratação definida e horário de treino no radar. Foco na execução do básico bem feito hoje.',
    samples: {
      morning: 'Plano do dia pronto. Priorize proteína no café da manhã e cumpra a janela de treino.',
      hydration: 'Faltam copos para bater sua meta diária. Beba 300 ml agora e mantenha o ritmo.',
      workout: 'Sessão marcada é sessão executada. Ajuste a carga, mantenha a técnica e registre.',
    },
  },
  {
    id: 'acida',
    label: 'Ácida',
    toneTag: 'Irônica e provocadora',
    shortDescription: 'Divertida e afiada, sem nunca passar do limite.',
    sampleLine:
      'Você já negociou com a preguiça três vezes hoje e ela ganhou todas. Vamos virar esse placar?',
    samples: {
      morning: 'Olha quem resolveu aparecer. Café tomado? Então vamos fingir maturidade hoje.',
      hydration: 'Sua planta recebe mais água que você. Vai lá buscar um copo antes que eu insista.',
      workout: 'O sofá não vai fugir se você sair por quarenta minutos. Vai lá e volta com história boa.',
    },
  },
];
