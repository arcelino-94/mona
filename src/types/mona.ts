import type { Timestamp } from 'firebase/firestore';

export type MonaTab = 'inicio' | 'mona' | 'diario' | 'evolucao' | 'perfil';

export type PersonalityStyle = 'carinhosa' | 'amiga' | 'treinadora' | 'acida';

export type BiologicalSex = 'female' | 'male' | 'not_informed';

export type WorkRoutine = 'sedentary' | 'mixed' | 'active' | 'not_informed';

export type ThemeMode = 'light' | 'dark' | 'system';

export type OnboardingStage = 'not_started' | 'in_progress' | 'completed';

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
  biologicalSex: BiologicalSex;
  goals: string[];
  workRoutine: WorkRoutine;
  wakeTimeHabitual?: string;
  sleepTimeHabitual?: string;
  dailyWaterGoalMl: number;
  dietaryRestrictions: string[];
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
  motivationalFrequency: 'low' | 'medium' | 'high';
  allowProfanity: boolean;
  useEmojis: boolean;
  responseLength: 'short' | 'medium' | 'detailed';
  encouragementStyle: 'support' | 'accountability';
  avoidedTopics: string[];
  themeMode: ThemeMode;
  proactiveOnOpen: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface UserDataBundle {
  account: UserAccount;
  profile: UserProfile;
  healthProfile: HealthProfile;
  preferences: UserPreferences;
}

export interface PersonalityMeta {
  id: PersonalityStyle;
  label: string;
  shortDescription: string;
  sampleLine: string;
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
    shortDescription: 'Acolhedora, gentil, paciente e incentivadora em cada etapa.',
    sampleLine:
      'Que bom te ver por aqui hoje. Vamos cuidar do seu ritmo com calma, um passo possível de cada vez.',
  },
  {
    id: 'amiga',
    label: 'Amiga',
    shortDescription: 'Natural, descontraída, próxima e bem-humorada no dia a dia.',
    sampleLine:
      'E aí, tudo certo? Já separou sua garrafinha de água hoje ou vamos precisar de um combinado novo?',
  },
  {
    id: 'treinadora',
    label: 'Treinadora',
    shortDescription: 'Objetiva, disciplinada e orientada a metas claras e consistência.',
    sampleLine:
      'Meta de hidratação definida e horário de treino no radar. Foco na execução do básico bem feito hoje.',
  },
  {
    id: 'acida',
    label: 'Ácida',
    shortDescription: 'Irônica, provocadora e divertida, sem nunca humilhar ou constranger.',
    sampleLine:
      'Você já negociou com a preguiça três vezes hoje e ela ganhou todas. Vamos virar esse placar?',
  },
];
