import {
  DEFAULT_TIMEZONE,
  type ProactiveNotificationItem,
  type UserPreferences,
  type UserProfile,
} from '../types/mona';
import type { DailyRecordsSnapshot } from '../utils/habitProgress';
import { USER_DATA_PREFIX } from '../utils/localCacheGuard';
import {
  applyProactiveDismissal,
  createInitialProactiveState,
  evaluateProactiveNotification,
  normalizeProactiveStateForDate,
  type ProactiveRuntimeState,
} from '../utils/proactiveEngine';
import { sanitizeText } from '../utils/validation';
import { getDateAndTimeInTimezone } from './conversation.service';
import { logEvent } from './events.service';

export type BrowserNotificationPermissionState =
  | NotificationPermission
  | 'unsupported';

function proactiveStateKey(uid: string): string {
  return `${USER_DATA_PREFIX}${uid}:proactive_state`;
}

export function readProactiveState(uid: string, dateKey: string): ProactiveRuntimeState {
  if (typeof window === 'undefined') {
    return createInitialProactiveState(dateKey);
  }
  try {
    const raw = window.localStorage.getItem(proactiveStateKey(uid));
    if (!raw) return createInitialProactiveState(dateKey);
    const parsed = JSON.parse(raw) as ProactiveRuntimeState;
    return normalizeProactiveStateForDate(parsed, dateKey);
  } catch {
    return createInitialProactiveState(dateKey);
  }
}

function writeProactiveState(uid: string, state: ProactiveRuntimeState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(proactiveStateKey(uid), JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function getBrowserNotificationPermission(): BrowserNotificationPermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return window.Notification.permission;
}

export function isPushArchitectureReady(): {
  serviceWorkerSupported: boolean;
  pushManagerSupported: boolean;
  fcmConfiguredInClient: boolean;
} {
  const sw = typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
  const pm = typeof window !== 'undefined' && 'PushManager' in window;
  const vapidConfigured = Boolean(
    (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_FIREBASE_VAPID_KEY
  );
  return {
    serviceWorkerSupported: sw,
    pushManagerSupported: pm,
    fcmConfiguredInClient: vapidConfigured,
  };
}

export async function requestBrowserNotificationPermission(
  uid: string,
  timezone = DEFAULT_TIMEZONE
): Promise<BrowserNotificationPermissionState> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  const permission = await window.Notification.requestPermission();
  const { dateKey } = getDateAndTimeInTimezone(timezone);
  try {
    await logEvent(uid, {
      type: 'proactive_push_configured',
      source: 'preferences',
      dateKey,
      summary: sanitizeText(`Permissão de notificações no navegador: ${permission}`, 120),
    });
  } catch {
    // Event logging failure never blocks permission flow
  }
  return permission;
}

async function dispatchSystemNotification(item: ProactiveNotificationItem): Promise<void> {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (window.Notification.permission !== 'granted') return;

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(item.title, {
          body: item.body,
          icon: 'pwa-192x192.png',
          badge: 'pwa-192x192.png',
          tag: item.signature,
          data: { hashTarget: item.hashTarget },
        });
        return;
      }
    }
    const n = new window.Notification(item.title, {
      body: item.body,
      tag: item.signature,
    });
    n.onclick = () => {
      window.focus();
      if (item.hashTarget.startsWith('#')) {
        window.location.hash = item.hashTarget;
      }
      n.close();
    };
  } catch {
    // Browser may block background Notification constructor on some mobile platforms
  }
}

export async function evaluateAndDispatchProactive(params: {
  uid: string;
  profile: UserProfile;
  preferences: UserPreferences;
  snapshot: DailyRecordsSnapshot;
  dispatchOsNotification?: boolean;
}): Promise<{
  activeItem: ProactiveNotificationItem | null;
  history: ProactiveNotificationItem[];
}> {
  const { uid, profile, preferences, snapshot, dispatchOsNotification = true } = params;
  const now = new Date();
  const { dateKey, timeHHMM } = getDateAndTimeInTimezone(
    profile.timezone || DEFAULT_TIMEZONE,
    now
  );
  const currentState = readProactiveState(uid, dateKey);

  const generated = evaluateProactiveNotification({
    profile,
    preferences,
    snapshot,
    runtimeState: currentState,
    now,
    currentTimeHHMM: timeHHMM,
  });

  if (!generated) {
    // Retorna o último item do dia se ainda relevante (apenas para exibição in-app caso recente)
    const latestToday = currentState.history[0] || null;
    const isFresh =
      latestToday &&
      latestToday.createdAtIso.startsWith(dateKey) &&
      !currentState.pausedDomainUntilMs[latestToday.domain];
    return {
      activeItem: isFresh ? latestToday : null,
      history: currentState.history,
    };
  }

  const nextState: ProactiveRuntimeState = {
    ...currentState,
    dateKey,
    sentTodayCount: currentState.sentTodayCount + 1,
    lastSentAtMs: now.getTime(),
    recentSignatures: [generated.signature, ...currentState.recentSignatures].slice(0, 20),
    history: [generated, ...currentState.history].slice(0, 15),
  };
  writeProactiveState(uid, nextState);

  if (dispatchOsNotification) {
    await dispatchSystemNotification(generated);
  }

  try {
    await logEvent(uid, {
      type: 'proactive_prompt_shown',
      source: 'system',
      dateKey,
      summary: sanitizeText(`${generated.domain}: ${generated.title}`, 120),
    });
  } catch {
    // Non-blocking
  }

  return {
    activeItem: generated,
    history: nextState.history,
  };
}

export async function dismissProactiveItem(
  uid: string,
  item: ProactiveNotificationItem,
  timezone = DEFAULT_TIMEZONE
): Promise<void> {
  const { dateKey } = getDateAndTimeInTimezone(timezone);
  const state = readProactiveState(uid, dateKey);
  const next = applyProactiveDismissal(state, item.domain, Date.now());
  next.history = next.history.filter((entry) => entry.id !== item.id);
  writeProactiveState(uid, next);

  try {
    await logEvent(uid, {
      type: 'proactive_prompt_dismissed',
      source: 'system',
      dateKey,
      summary: sanitizeText(`Dispensado (${item.domain}): ${item.title}`, 120),
    });
  } catch {
    // Non-blocking
  }
}

export async function markProactiveItemClicked(
  uid: string,
  item: ProactiveNotificationItem,
  timezone = DEFAULT_TIMEZONE
): Promise<void> {
  const { dateKey } = getDateAndTimeInTimezone(timezone);
  try {
    await logEvent(uid, {
      type: 'proactive_prompt_clicked',
      source: 'system',
      dateKey,
      summary: sanitizeText(`Ação iniciada (${item.domain}): ${item.title}`, 120),
    });
  } catch {
    // Non-blocking
  }
}
