import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  DEFAULT_TIMEZONE,
  type AcidaIntensity,
  type CloudSyncStatus,
  type ConversationMessage,
  type MonaConversation,
  type OperationalDailySummary,
  type PersonalityStyle,
} from '../types/mona';
import { USER_DATA_PREFIX } from '../utils/localCacheGuard';
import {
  chatMessageInputSchema,
  ID_PATTERN,
  LIMITS,
  sanitizeText,
} from '../utils/validation';
import { logEvent } from './events.service';
import {
  auth,
  getDb,
  handleFirestoreError,
  isFirestorePermissionError,
  OperationType,
} from './firebase';

export const ACTIVE_CONVERSATION_ID = 'active';
const MAX_MESSAGES_LIMIT = 200;

export type MonaBackendProvider = 'worker' | 'studio_gemini' | 'none';

export interface ConversationLoadResult {
  messages: ConversationMessage[];
  syncStatus: CloudSyncStatus;
}

export interface ChatContextPayload {
  nickname?: string;
  motivationalFrequency?: 'low' | 'medium' | 'high';
  responseLength?: 'short' | 'medium' | 'detailed';
  encouragementStyle?: 'support' | 'accountability';
  useEmojis?: boolean;
  allowProfanity?: boolean;
  avoidedTopics?: string[];
  goals?: string[];
  dietaryRestrictions?: string[];
  foodPreferences?: string[];
  allergies?: string[];
  dailySummary?: OperationalDailySummary;
}

export type SendMessageResult =
  | {
      status: 'sent';
      conversationId: string;
      userMessage: ConversationMessage;
      assistantMessage: ConversationMessage;
      provider: 'worker' | 'studio_gemini';
      mealProposalText?: string | null;
      syncStatus: CloudSyncStatus;
    }
  | {
      status: 'backend_not_configured';
      conversationId: string;
      userMessage: ConversationMessage;
      reason: 'VITE_MONA_BACKEND_URL_MISSING';
      syncStatus: CloudSyncStatus;
    }
  | {
      status: 'backend_error';
      conversationId: string;
      userMessage: ConversationMessage;
      errorMessage: string;
      syncStatus: CloudSyncStatus;
    };

export interface SendMessageOptions {
  uid: string;
  content: string;
  timezone?: string;
  personality?: PersonalityStyle;
  acidaIntensity?: AcidaIntensity;
  conversationId?: string;
  backendUrlOverride?: string | null;
  history?: Pick<ConversationMessage, 'role' | 'content'>[];
  context?: ChatContextPayload;
}

interface StoredLocalMessage {
  id: string;
  ownerUid: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  status: ConversationMessage['status'];
  personality?: PersonalityStyle;
  dateKey: string;
  timeHHMM: string;
  createdAtMs: number;
  updatedAtMs: number;
  pendingSync: boolean;
}

function localMessagesKey(uid: string, conversationId: string): string {
  return `${USER_DATA_PREFIX}${uid}:conversations:${conversationId}:messages`;
}

function readLocalMessages(uid: string, conversationId: string): StoredLocalMessage[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(localMessagesKey(uid, conversationId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredLocalMessage[]) : [];
  } catch {
    return [];
  }
}

function writeLocalMessages(
  uid: string,
  conversationId: string,
  items: StoredLocalMessage[]
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      localMessagesKey(uid, conversationId),
      JSON.stringify(items.slice(-MAX_MESSAGES_LIMIT))
    );
  } catch {
    // Ignore storage quota errors
  }
}

function toConversationMessage(item: StoredLocalMessage): ConversationMessage {
  return {
    id: item.id,
    ownerUid: item.ownerUid,
    conversationId: item.conversationId,
    role: item.role,
    content: item.content,
    status: item.status,
    ...(item.personality ? { personality: item.personality } : {}),
    dateKey: item.dateKey,
    timeHHMM: item.timeHHMM,
    createdAt: Timestamp.fromMillis(item.createdAtMs),
    updatedAt: Timestamp.fromMillis(item.updatedAtMs),
  };
}

function assertValidUid(uid: string): void {
  if (!ID_PATTERN.test(uid) || uid.length > 128) {
    throw new Error('Identificador de usuário inválido.');
  }
}

function assertValidConversationId(conversationId: string): void {
  if (!ID_PATTERN.test(conversationId) || conversationId.length > 128) {
    throw new Error('Identificador de conversa inválido.');
  }
}

/**
 * Lê a URL do backend seguro (Cloudflare Worker) a partir de VITE_MONA_BACKEND_URL.
 * Não possui URL padrão nem qualquer chave embutida no frontend.
 */
export function resolveMonaBackendUrl(...args: [rawUrl?: string | null]): string | null {
  const envRecord = (import.meta as { env?: Record<string, string | undefined> }).env;
  const rawUrl = args.length > 0 ? args[0] : envRecord?.VITE_MONA_BACKEND_URL;
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    const isLocalHttp =
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');
    if (parsed.protocol !== 'https:' && !isLocalHttp) {
      return null;
    }
    return parsed.toString().replace(/\/+$/, '');
  } catch {
    return null;
  }
}

export async function checkStudioGeminiAvailability(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    const res = await fetch('/api/mona/health', { method: 'GET' });
    if (!res.ok) return false;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return false;
    const data = (await res.json()) as { available?: unknown };
    return data.available === true;
  } catch {
    return false;
  }
}

export async function resolveActiveMonaProvider(
  backendUrlOverride?: string | null
): Promise<MonaBackendProvider> {
  const workerUrl =
    backendUrlOverride !== undefined
      ? resolveMonaBackendUrl(backendUrlOverride)
      : resolveMonaBackendUrl();
  if (workerUrl) return 'worker';
  const studioOk = await checkStudioGeminiAvailability();
  return studioOk ? 'studio_gemini' : 'none';
}

export function getDateAndTimeInTimezone(
  timezone = DEFAULT_TIMEZONE,
  now = new Date()
): { dateKey: string; timeHHMM: string } {
  const safeZone = (() => {
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: timezone });
      return timezone;
    } catch {
      return DEFAULT_TIMEZONE;
    }
  })();

  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: safeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const map = new Map(parts.map((part) => [part.type, part.value]));
  const year = map.get('year') || String(now.getFullYear());
  const month = map.get('month') || String(now.getMonth() + 1).padStart(2, '0');
  const day = map.get('day') || String(now.getDate()).padStart(2, '0');
  const rawHour = map.get('hour') || '00';
  const hour = rawHour === '24' ? '00' : rawHour;
  const minute = map.get('minute') || '00';

  return {
    dateKey: `${year}-${month}-${day}`,
    timeHHMM: `${hour}:${minute}`,
  };
}

export async function ensureActiveConversation(
  uid: string
): Promise<{ conversation: MonaConversation; syncStatus: CloudSyncStatus }> {
  assertValidUid(uid);
  const db = getDb();
  const path = `users/${uid}/conversations/${ACTIVE_CONVERSATION_ID}`;
  const convRef = doc(db, 'users', uid, 'conversations', ACTIVE_CONVERSATION_ID);

  try {
    const snap = await getDoc(convRef);
    if (!snap.exists()) {
      await setDoc(convRef, {
        ownerUid: uid,
        title: 'Conversa com MONA',
        status: 'active',
        messageCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const createdSnap = await getDoc(convRef);
      return {
        conversation: {
          id: createdSnap.id,
          ...(createdSnap.data() as Omit<MonaConversation, 'id'>),
        },
        syncStatus: 'cloud',
      };
    }

    return {
      conversation: {
        id: snap.id,
        ...(snap.data() as Omit<MonaConversation, 'id'>),
      },
      syncStatus: 'cloud',
    };
  } catch (error) {
    if (isFirestorePermissionError(error)) {
      const nowTs = Timestamp.now();
      return {
        conversation: {
          id: ACTIVE_CONVERSATION_ID,
          ownerUid: uid,
          title: 'Conversa com MONA',
          status: 'active',
          messageCount: readLocalMessages(uid, ACTIVE_CONVERSATION_ID).length,
          createdAt: nowTs,
          updatedAt: nowTs,
        },
        syncStatus: 'local_pending_rules',
      };
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listConversationMessagesWithStatus(
  uid: string,
  conversationId = ACTIVE_CONVERSATION_ID,
  limitCount = MAX_MESSAGES_LIMIT
): Promise<ConversationLoadResult> {
  assertValidUid(uid);
  assertValidConversationId(conversationId);
  const db = getDb();
  const path = `users/${uid}/conversations/${conversationId}/messages`;
  const clampedLimit = Math.min(Math.max(1, limitCount), MAX_MESSAGES_LIMIT);

  try {
    const ensured = await ensureActiveConversation(uid);
    if (ensured.syncStatus === 'local_pending_rules') {
      const localItems = readLocalMessages(uid, conversationId)
        .map(toConversationMessage)
        .sort((a, b) => (a.createdAt?.toMillis?.() ?? 0) - (b.createdAt?.toMillis?.() ?? 0));
      return { messages: localItems, syncStatus: 'local_pending_rules' };
    }

    const snap = await getDocs(
      query(
        collection(db, 'users', uid, 'conversations', conversationId, 'messages'),
        where('ownerUid', '==', uid),
        limit(clampedLimit)
      )
    );

    // Se houver mensagens locais pendentes de sincronização (criadas antes do deploy das regras), envia para o Firestore.
    const localStored = readLocalMessages(uid, conversationId);
    const pendingLocal = localStored.filter((item) => item.pendingSync);
    if (pendingLocal.length > 0) {
      const remainingPending: StoredLocalMessage[] = [];
      for (const item of pendingLocal) {
        try {
          await addDoc(
            collection(db, 'users', uid, 'conversations', conversationId, 'messages'),
            {
              ownerUid: uid,
              conversationId,
              role: item.role,
              content: item.content,
              status: item.status,
              ...(item.personality ? { personality: item.personality } : {}),
              dateKey: item.dateKey,
              timeHHMM: item.timeHHMM,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            }
          );
        } catch {
          remainingPending.push(item);
        }
      }
      if (remainingPending.length !== pendingLocal.length) {
        writeLocalMessages(uid, conversationId, remainingPending);
        const refreshed = await getDocs(
          query(
            collection(db, 'users', uid, 'conversations', conversationId, 'messages'),
            where('ownerUid', '==', uid),
            limit(clampedLimit)
          )
        );
        const syncedItems = refreshed.docs
          .map((item) => ({
            id: item.id,
            ...(item.data() as Omit<ConversationMessage, 'id'>),
          }))
          .sort((a, b) => (a.createdAt?.toMillis?.() ?? 0) - (b.createdAt?.toMillis?.() ?? 0));
        return { messages: syncedItems, syncStatus: 'cloud' };
      }
    }

    const items = snap.docs.map((item) => ({
      id: item.id,
      ...(item.data() as Omit<ConversationMessage, 'id'>),
    }));

    return {
      messages: items.sort(
        (a, b) => (a.createdAt?.toMillis?.() ?? 0) - (b.createdAt?.toMillis?.() ?? 0)
      ),
      syncStatus: 'cloud',
    };
  } catch (error) {
    if (isFirestorePermissionError(error)) {
      const localItems = readLocalMessages(uid, conversationId)
        .map(toConversationMessage)
        .sort((a, b) => (a.createdAt?.toMillis?.() ?? 0) - (b.createdAt?.toMillis?.() ?? 0));
      return { messages: localItems, syncStatus: 'local_pending_rules' };
    }
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listConversationMessages(
  uid: string,
  conversationId = ACTIVE_CONVERSATION_ID,
  limitCount = MAX_MESSAGES_LIMIT
): Promise<ConversationMessage[]> {
  const result = await listConversationMessagesWithStatus(uid, conversationId, limitCount);
  return result.messages;
}

async function persistMessage(params: {
  uid: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  status: ConversationMessage['status'];
  personality?: PersonalityStyle;
  dateKey: string;
  timeHHMM: string;
}): Promise<{ message: ConversationMessage; syncStatus: CloudSyncStatus }> {
  const db = getDb();
  const path = `users/${params.uid}/conversations/${params.conversationId}/messages`;
  const convRef = doc(db, 'users', params.uid, 'conversations', params.conversationId);

  try {
    const payload: Record<string, unknown> = {
      ownerUid: params.uid,
      conversationId: params.conversationId,
      role: params.role,
      content: params.content,
      status: params.status,
      dateKey: params.dateKey,
      timeHHMM: params.timeHHMM,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (params.personality) {
      payload.personality = params.personality;
    }

    const msgRef = await addDoc(
      collection(db, 'users', params.uid, 'conversations', params.conversationId, 'messages'),
      payload
    );

    await updateDoc(convRef, {
      lastMessagePreview: sanitizeText(params.content, 160),
      lastMessageAt: serverTimestamp(),
      messageCount: increment(1),
      updatedAt: serverTimestamp(),
    });

    const nowTs = Timestamp.now();
    return {
      message: {
        id: msgRef.id,
        ownerUid: params.uid,
        conversationId: params.conversationId,
        role: params.role,
        content: params.content,
        status: params.status,
        ...(params.personality ? { personality: params.personality } : {}),
        dateKey: params.dateKey,
        timeHHMM: params.timeHHMM,
        createdAt: nowTs,
        updatedAt: nowTs,
      },
      syncStatus: 'cloud',
    };
  } catch (error) {
    if (isFirestorePermissionError(error)) {
      const nowMs = Date.now();
      const localItem: StoredLocalMessage = {
        id: `local_msg_${nowMs}_${Math.random().toString(36).slice(2, 7)}`,
        ownerUid: params.uid,
        conversationId: params.conversationId,
        role: params.role,
        content: params.content,
        status: params.status,
        ...(params.personality ? { personality: params.personality } : {}),
        dateKey: params.dateKey,
        timeHHMM: params.timeHHMM,
        createdAtMs: nowMs,
        updatedAtMs: nowMs,
        pendingSync: true,
      };
      const existing = readLocalMessages(params.uid, params.conversationId);
      writeLocalMessages(params.uid, params.conversationId, [...existing, localItem]);
      return {
        message: toConversationMessage(localItem),
        syncStatus: 'local_pending_rules',
      };
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

async function safeLogChatEvent(
  uid: string,
  input: Parameters<typeof logEvent>[1]
): Promise<void> {
  try {
    await logEvent(uid, input);
  } catch {
    // Registro de evento não deve impedir a conversa principal caso haja falha pontual
  }
}

function extractWorkerResponse(payload: unknown): {
  reply: string | null;
  mealProposalText: string | null;
} {
  if (!payload || typeof payload !== 'object') {
    return { reply: null, mealProposalText: null };
  }
  const record = payload as Record<string, unknown>;
  const candidate = record.reply ?? record.message ?? record.content;
  const reply =
    typeof candidate === 'string'
      ? sanitizeText(candidate, LIMITS.CHAT_MESSAGE_MAX) || null
      : null;
  const mealProposalText =
    typeof record.mealProposalText === 'string' && record.mealProposalText.trim().length > 0
      ? sanitizeText(record.mealProposalText, 600)
      : null;
  return { reply, mealProposalText };
}

/**
 * Persiste a mensagem do usuário (Firestore com fallback local se as regras novas ainda não estiverem publicadas)
 * e roteia a resposta na ordem:
 * 1) VITE_MONA_BACKEND_URL (Cloudflare Worker com Firebase ID token)
 * 2) Proxy /api/mona/chat do AI Studio (process.env.API_KEY gerenciada pela plataforma)
 * 3) Caso nenhum esteja disponível, retorna `backend_not_configured` sem simular resposta de IA.
 */
export async function sendMessage(options: SendMessageOptions): Promise<SendMessageResult> {
  assertValidUid(options.uid);
  const conversationId = options.conversationId || ACTIVE_CONVERSATION_ID;
  assertValidConversationId(conversationId);

  const parsed = chatMessageInputSchema.parse({
    content: sanitizeText(options.content, LIMITS.CHAT_MESSAGE_MAX),
  });

  await ensureActiveConversation(options.uid);
  const { dateKey, timeHHMM } = getDateAndTimeInTimezone(options.timezone || DEFAULT_TIMEZONE);

  const workerUrl =
    options.backendUrlOverride !== undefined
      ? resolveMonaBackendUrl(options.backendUrlOverride)
      : resolveMonaBackendUrl();

  const studioAvailable = workerUrl ? false : await checkStudioGeminiAvailability();
  const activeProvider: MonaBackendProvider = workerUrl
    ? 'worker'
    : studioAvailable
      ? 'studio_gemini'
      : 'none';

  const savedUser = await persistMessage({
    uid: options.uid,
    conversationId,
    role: 'user',
    content: parsed.content,
    status: activeProvider !== 'none' ? 'sent' : 'backend_pending',
    personality: options.personality,
    dateKey,
    timeHHMM,
  });

  const userMessage = savedUser.message;
  let overallSyncStatus: CloudSyncStatus = savedUser.syncStatus;

  await safeLogChatEvent(options.uid, {
    type: 'chat_message_sent',
    source: 'chat',
    dateKey,
    conversationId,
    messageId: userMessage.id,
    summary: sanitizeText(parsed.content, 120),
  });

  if (activeProvider === 'none') {
    await safeLogChatEvent(options.uid, {
      type: 'chat_backend_pending',
      source: 'chat',
      dateKey,
      conversationId,
      messageId: userMessage.id,
      summary: 'Nenhum backend Gemini ativo no momento; mensagem preservada no histórico.',
    });

    return {
      status: 'backend_not_configured',
      conversationId,
      userMessage,
      reason: 'VITE_MONA_BACKEND_URL_MISSING',
      syncStatus: overallSyncStatus,
    };
  }

  try {
    let response: Response;

    if (activeProvider === 'worker' && workerUrl) {
      const currentUser = auth.currentUser;
      if (!currentUser || currentUser.uid !== options.uid) {
        throw new Error('Sessão Firebase indisponível para gerar o token de autorização.');
      }
      const idToken = await currentUser.getIdToken();
      response = await fetch(workerUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          conversationId,
          message: parsed.content,
          history: (options.history || []).slice(-14),
          dateKey,
          timeHHMM,
          timezone: options.timezone || DEFAULT_TIMEZONE,
          personality: options.personality || 'acida',
          acidaIntensity: options.acidaIntensity || 'moderada',
          context: options.context,
        }),
      });
    } else {
      response = await fetch('/api/mona/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: parsed.content,
          history: (options.history || []).slice(-14),
          context: {
            ...(options.context || {}),
            dateKey,
            timeHHMM,
            timezone: options.timezone || DEFAULT_TIMEZONE,
            personality: options.personality || 'acida',
            acidaIntensity: options.acidaIntensity || 'moderada',
          },
        }),
      });
    }

    if (!response.ok) {
      if (response.status === 503) {
        return {
          status: 'backend_not_configured',
          conversationId,
          userMessage,
          reason: 'VITE_MONA_BACKEND_URL_MISSING',
          syncStatus: overallSyncStatus,
        };
      }
      let friendly = `Não foi possível falar com a MONA agora (status ${response.status}).`;
      try {
        const errPayload = (await response.json()) as { message?: string };
        if (typeof errPayload.message === 'string' && errPayload.message.trim()) {
          friendly = errPayload.message.trim();
        }
      } catch {
        // Ignore JSON parse fallback
      }
      throw new Error(friendly);
    }

    const data: unknown = await response.json();
    const { reply, mealProposalText } = extractWorkerResponse(data);
    if (!reply) {
      throw new Error('O serviço retornou uma resposta vazia. Tente novamente.');
    }

    const replyNow = getDateAndTimeInTimezone(options.timezone || DEFAULT_TIMEZONE);
    const savedAssistant = await persistMessage({
      uid: options.uid,
      conversationId,
      role: 'assistant',
      content: reply,
      status: 'sent',
      personality: options.personality,
      dateKey: replyNow.dateKey,
      timeHHMM: replyNow.timeHHMM,
    });

    if (savedAssistant.syncStatus === 'local_pending_rules') {
      overallSyncStatus = 'local_pending_rules';
    }

    await safeLogChatEvent(options.uid, {
      type: 'chat_message_received',
      source: 'chat',
      dateKey: replyNow.dateKey,
      conversationId,
      messageId: savedAssistant.message.id,
      summary: sanitizeText(reply, 120),
    });

    return {
      status: 'sent',
      conversationId,
      userMessage,
      assistantMessage: savedAssistant.message,
      provider: activeProvider === 'worker' ? 'worker' : 'studio_gemini',
      mealProposalText,
      syncStatus: overallSyncStatus,
    };
  } catch (err) {
    const errorMessage =
      err instanceof Error ? err.message : 'Falha ao consultar o serviço da MONA.';

    await safeLogChatEvent(options.uid, {
      type: 'chat_backend_error',
      source: 'chat',
      dateKey,
      conversationId,
      messageId: userMessage.id,
      summary: sanitizeText(errorMessage, LIMITS.EVENT_SUMMARY_MAX),
    });

    return {
      status: 'backend_error',
      conversationId,
      userMessage,
      errorMessage,
      syncStatus: overallSyncStatus,
    };
  }
}
