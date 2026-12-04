import type {
  HabitDomain,
  PersonalityStyle,
  ProactiveNotificationItem,
  UserPreferences,
  UserProfile,
} from '../types/mona';
import type { DailyRecordsSnapshot } from './habitProgress';
import { buildHashRoute } from './hashNavigation';

export interface ProactiveRuntimeState {
  dateKey: string;
  sentTodayCount: number;
  lastSentAtMs?: number;
  recentSignatures: string[];
  ignoredCountByDomain: Partial<Record<HabitDomain | 'general', number>>;
  pausedDomainUntilMs: Partial<Record<HabitDomain | 'general', number>>;
  history: ProactiveNotificationItem[];
}

export function createInitialProactiveState(dateKey: string): ProactiveRuntimeState {
  return {
    dateKey,
    sentTodayCount: 0,
    recentSignatures: [],
    ignoredCountByDomain: {},
    pausedDomainUntilMs: {},
    history: [],
  };
}

export function normalizeProactiveStateForDate(
  state: ProactiveRuntimeState,
  dateKey: string
): ProactiveRuntimeState {
  if (state.dateKey === dateKey) return state;
  return {
    ...state,
    dateKey,
    sentTodayCount: 0,
    recentSignatures: [],
  };
}

function parseMinutes(hhmm: string, fallbackMinutes: number): number {
  const parts = hhmm.split(':').map(Number);
  if (parts.length !== 2 || parts.some(Number.isNaN)) return fallbackMinutes;
  return parts[0] * 60 + parts[1];
}

export function isWithinQuietHours(
  currentHHMM: string,
  quietStart: string,
  quietEnd: string
): boolean {
  const cur = parseMinutes(currentHHMM, 12 * 60);
  const start = parseMinutes(quietStart, 22 * 60);
  const end = parseMinutes(quietEnd, 8 * 60);

  if (start === end) return false;
  if (start < end) {
    return cur >= start && cur < end;
  }
  // Overnight window (ex: 22:00 -> 08:00)
  return cur >= start || cur < end;
}

export function isNotificationsPaused(pausedUntilIso: string | undefined, nowMs: number): boolean {
  if (!pausedUntilIso || !pausedUntilIso.trim()) return false;
  const parsed = Date.parse(pausedUntilIso);
  if (Number.isNaN(parsed)) return false;
  return parsed > nowMs;
}

function buildCopyForDomain(params: {
  domain: HabitDomain | 'general';
  personality: PersonalityStyle;
  nickname: string;
  waterMissingMl?: number;
}): { title: string; body: string; ctaLabel: string } {
  const { domain, personality, nickname, waterMissingMl } = params;

  if (domain === 'hydration') {
    const missingText =
      waterMissingMl && waterMissingMl > 0
        ? `Faltam cerca de ${waterMissingMl} ml para sua meta de hoje.`
        : 'Um copo de água agora ajuda a manter seu ritmo.';
    if (personality === 'acida') {
      return {
        title: `Água por aí, ${nickname}?`,
        body: `Sua garrafinha mandou notícias? ${missingText}`,
        ctaLabel: 'Registrar +250 ml',
      };
    }
    if (personality === 'treinadora') {
      return {
        title: 'Hidratação no radar',
        body: `${missingText} Registre um copo agora.`,
        ctaLabel: 'Registrar água',
      };
    }
    return {
      title: `Hora de um gole de água, ${nickname}`,
      body: missingText,
      ctaLabel: 'Registrar água',
    };
  }

  if (domain === 'activity') {
    if (personality === 'treinadora') {
      return {
        title: 'Janela do seu treino',
        body: `Está perto do seu horário habitual de movimento, ${nickname}. Qual vai ser a sessão de hoje?`,
        ctaLabel: 'Registrar treino',
      };
    }
    if (personality === 'acida') {
      return {
        title: 'Olha o horário do treino',
        body: `O sofá até parece confortável, ${nickname}, mas 20 minutinhos já mudam o seu dia.`,
        ctaLabel: 'Registrar treino',
      };
    }
    return {
      title: `Movimento do dia, ${nickname}`,
      body: 'Seu horário habitual de atividade está por perto. Quando concluir, é só registrar por aqui.',
      ctaLabel: 'Registrar treino',
    };
  }

  if (domain === 'nutrition') {
    return {
      title: 'Como foi sua refeição?',
      body: `Se quiser, ${nickname}, descreva em texto ou mande uma foto do prato que eu organizo tudo pela TACO para você confirmar.`,
      ctaLabel: 'Registrar refeição',
    };
  }

  if (domain === 'sleep') {
    return {
      title: 'Fechando o dia com calma',
      body: `Antes de desligar, ${nickname}, vale anotar como você dormiu ou preparar sua noite.`,
      ctaLabel: 'Registrar sono',
    };
  }

  return {
    title: `Check-in rápido com a MONA`,
    body: `Como está sua energia hoje, ${nickname}? Se quiser, me conta como foi seu dia.`,
    ctaLabel: 'Falar com a MONA',
  };
}

export function evaluateProactiveNotification(params: {
  profile: UserProfile;
  preferences: UserPreferences;
  snapshot: DailyRecordsSnapshot;
  runtimeState: ProactiveRuntimeState;
  now?: Date;
  currentTimeHHMM: string;
}): ProactiveNotificationItem | null {
  const { profile, preferences, snapshot, currentTimeHHMM } = params;
  const nowMs = (params.now || new Date()).getTime();
  const state = normalizeProactiveStateForDate(params.runtimeState, snapshot.dateKey);

  if (!preferences.notificationsEnabled) return null;
  if (isNotificationsPaused(preferences.notificationsPausedUntil, nowMs)) return null;
  if (isWithinQuietHours(currentTimeHHMM, preferences.quietHoursStart, preferences.quietHoursEnd)) {
    return null;
  }

  const effectiveDailyLimit = Math.min(2, Math.max(0, preferences.proactiveDailyLimit));
  if (state.sentTodayCount >= effectiveDailyLimit) {
    return null;
  }

  // Cooldown mínimo de 2 horas entre sugestões para não saturar
  if (state.lastSentAtMs && nowMs - state.lastSentAtMs < 2 * 60 * 60 * 1000) {
    return null;
  }

  const curMin = parseMinutes(currentTimeHHMM, 12 * 60);
  const wakeMin = parseMinutes(profile.wakeTimeHabitual || '07:30', 7 * 60 + 30);
  const sleepMin = parseMinutes(profile.sleepTimeHabitual || '23:00', 23 * 60);
  const workoutMin = profile.preferredWorkoutTime
    ? parseMinutes(profile.preferredWorkoutTime, 18 * 60)
    : undefined;

  const isDomainAvailable = (domain: HabitDomain | 'general', signature: string): boolean => {
    if (state.recentSignatures.includes(signature)) return false;
    const pausedUntil = state.pausedDomainUntilMs[domain];
    if (pausedUntil && pausedUntil > nowMs) return false;
    if (domain !== 'general' && !preferences.habitReminders[domain]) return false;
    return true;
  };

  // Candidatos priorizados por contexto de rotina + dados reais
  const candidates: {
    domain: HabitDomain | 'general';
    signature: string;
    hashTarget: string;
    waterMissingMl?: number;
  }[] = [];

  // 1) Treino na janela de -45min a +90min do horário habitual, se ainda não treinou hoje
  if (
    workoutMin !== undefined &&
    snapshot.todayActivity.length === 0 &&
    curMin >= workoutMin - 45 &&
    curMin <= workoutMin + 90
  ) {
    candidates.push({
      domain: 'activity',
      signature: `${snapshot.dateKey}:activity:window`,
      hashTarget: buildHashRoute({ tab: 'diario', action: 'activity' }),
    });
  }

  // 2) Hidratação após acordar (+90min) e abaixo de 60% da meta
  if (
    curMin >= wakeMin + 90 &&
    snapshot.waterTodayMl < Math.round((profile.dailyWaterGoalMl || 2000) * 0.6)
  ) {
    candidates.push({
      domain: 'hydration',
      signature: `${snapshot.dateKey}:hydration:${curMin >= 15 * 60 ? 'afternoon' : 'morning'}`,
      hashTarget: buildHashRoute({ tab: 'diario', action: 'hydration' }),
      waterMissingMl: Math.max(0, (profile.dailyWaterGoalMl || 2000) - snapshot.waterTodayMl),
    });
  }

  // 3) Alimentação na janela do almoço/jantar se nenhuma refeição foi lançada ainda
  if (snapshot.todayNutrition.length === 0 && curMin >= 12 * 60 && curMin <= 20 * 60) {
    candidates.push({
      domain: 'nutrition',
      signature: `${snapshot.dateKey}:nutrition:checkin`,
      hashTarget: buildHashRoute({ tab: 'diario', action: 'nutrition_text' }),
    });
  }

  // 4) Sono próximo de dormir (até 2h antes de dormir habitual) se não há sono registrado hoje
  if (snapshot.todaySleep.length === 0 && curMin >= Math.max(0, sleepMin - 120)) {
    candidates.push({
      domain: 'sleep',
      signature: `${snapshot.dateKey}:sleep:evening`,
      hashTarget: buildHashRoute({ tab: 'diario', action: 'sleep' }),
    });
  }

  // 5) Fallback gentil se há hábito pendente e proactiveOnOpen está ligado
  if (preferences.proactiveOnOpen && snapshot.todayMood.length === 0 && curMin >= wakeMin + 120) {
    candidates.push({
      domain: 'mood',
      signature: `${snapshot.dateKey}:mood:checkin`,
      hashTarget: buildHashRoute({ tab: 'diario', action: 'mood' }),
    });
  }

  const chosen = candidates.find((c) => isDomainAvailable(c.domain, c.signature));
  if (!chosen) return null;

  const copy = buildCopyForDomain({
    domain: chosen.domain,
    personality: preferences.personality,
    nickname: profile.nickname,
    waterMissingMl: chosen.waterMissingMl,
  });

  return {
    id: `proactive_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
    domain: chosen.domain,
    signature: chosen.signature,
    title: copy.title,
    body: copy.body,
    ctaLabel: copy.ctaLabel,
    hashTarget: chosen.hashTarget,
    createdAtIso: new Date(nowMs).toISOString(),
  };
}

export function applyProactiveDismissal(
  state: ProactiveRuntimeState,
  domain: HabitDomain | 'general',
  nowMs: number
): ProactiveRuntimeState {
  const prevIgnored = state.ignoredCountByDomain[domain] ?? 0;
  const nextIgnored = prevIgnored + 1;
  // Se o usuário ignorou/dispensou 2x, reduz/pausa aquele domínio por 24 horas sem punição.
  const nextPausedUntil =
    nextIgnored >= 2
      ? nowMs + 24 * 60 * 60 * 1000
      : state.pausedDomainUntilMs[domain];

  return {
    ...state,
    ignoredCountByDomain: {
      ...state.ignoredCountByDomain,
      [domain]: nextIgnored,
    },
    ...(nextPausedUntil
      ? {
          pausedDomainUntilMs: {
            ...state.pausedDomainUntilMs,
            [domain]: nextPausedUntil,
          },
        }
      : {}),
  };
}
