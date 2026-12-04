import {
  AlertCircle,
  Camera,
  Check,
  CloudOff,
  Flame,
  Heart,
  Loader2,
  MessageCircle,
  MessageSquareHeart,
  Send,
  Shield,
  Sparkles,
  Utensils,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { MealConfirmationCard } from '../components/records/MealConfirmationCard';
import {
  listConversationMessagesWithStatus,
  resolveActiveMonaProvider,
  sendMessage,
  type MonaBackendProvider,
} from '../services/conversation.service';
import { ACIDA_INTENSITY_DESCRIPTIONS } from '../services/mona-personality';
import {
  analyzeMealFromPhoto,
  analyzeMealFromText,
  confirmAndSaveSmartMeal,
} from '../services/smart-intake.service';
import { saveUserPreferences } from '../services/user-data.service';
import {
  PERSONALITY_CATALOG,
  type CloudSyncStatus,
  type ConversationMessage,
  type PersonalityStyle,
  type SmartMealDraft,
  type UserDataBundle,
} from '../types/mona';
import {
  buildOperationalDailySummary,
  type DailyRecordsSnapshot,
} from '../utils/habitProgress';
import { LIMITS } from '../utils/validation';

interface MonaPageProps {
  uid: string;
  bundle: UserDataBundle;
  snapshot: DailyRecordsSnapshot;
  initialPrompt?: string;
  onConsumeInitialPrompt?: () => void;
  onUpdated: () => Promise<void>;
}

type MonaSectionTab = 'conversa' | 'voz';
type SampleTopic = 'morning' | 'hydration' | 'workout';

const TOPIC_OPTIONS: { id: SampleTopic; label: string }[] = [
  { id: 'morning', label: 'Bom dia' },
  { id: 'hydration', label: 'Água' },
  { id: 'workout', label: 'Treino' },
];

const PERSONALITY_ICONS: Record<PersonalityStyle, React.ComponentType<{ className?: string }>> = {
  carinhosa: Heart,
  amiga: MessageCircle,
  treinadora: Shield,
  acida: Flame,
};

const STARTER_SUGGESTIONS: string[] = [
  'Comi dois ovos, cuscuz e café sem açúcar no café da manhã.',
  'Quero organizar minha meta de treino da semana.',
  'Me ajuda a revisar o que falta registrar hoje?',
];

export const MonaPage: React.FC<MonaPageProps> = ({
  uid,
  bundle,
  snapshot,
  initialPrompt,
  onConsumeInitialPrompt,
  onUpdated,
}) => {
  const { preferences, profile } = bundle;
  const [sectionTab, setSectionTab] = useState<MonaSectionTab>('conversa');

  // Chat & sync state
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>('cloud');
  const [activeProvider, setActiveProvider] = useState<MonaBackendProvider | 'checking'>('checking');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [chatNotice, setChatNotice] = useState<string | null>(null);

  // Smart meal card inside chat (Etapa 2.2)
  const [analyzingMeal, setAnalyzingMeal] = useState(false);
  const [pendingMealDraft, setPendingMealDraft] = useState<SmartMealDraft | null>(null);
  const [savingMeal, setSavingMeal] = useState(false);

  // Voice & preview state
  const [savingId, setSavingId] = useState<PersonalityStyle | null>(null);
  const [topic, setTopic] = useState<SampleTopic>('morning');
  const [feedback, setFeedback] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const selectedMeta =
    PERSONALITY_CATALOG.find((item) => item.id === preferences.personality) ||
    PERSONALITY_CATALOG[1];

  useEffect(() => {
    if (initialPrompt && initialPrompt.trim()) {
      setDraft(initialPrompt);
      setSectionTab('conversa');
      onConsumeInitialPrompt?.();
    }
  }, [initialPrompt, onConsumeInitialPrompt]);

  useEffect(() => {
    let active = true;
    setLoadingHistory(true);
    setChatNotice(null);

    void Promise.all([
      listConversationMessagesWithStatus(uid),
      resolveActiveMonaProvider(),
    ])
      .then(([loaded, provider]) => {
        if (!active) return;
        setMessages(loaded.messages);
        setSyncStatus(loaded.syncStatus);
        setActiveProvider(provider);
      })
      .catch(() => {
        if (!active) return;
        setSyncStatus('local_pending_rules');
        setActiveProvider('none');
      })
      .finally(() => {
        if (active) setLoadingHistory(false);
      });

    return () => {
      active = false;
    };
  }, [uid]);

  useEffect(() => {
    if (sectionTab === 'conversa') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, sending, pendingMealDraft, sectionTab]);

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || sending) return;

    setSending(true);
    setSendError(null);
    setChatNotice(null);

    try {
      const dailySummary = buildOperationalDailySummary(snapshot, profile);
      const result = await sendMessage({
        uid,
        content: trimmed,
        timezone: profile.timezone,
        personality: preferences.personality,
        acidaIntensity: preferences.acidaIntensity,
        history: messages.slice(-12).map((m) => ({ role: m.role, content: m.content })),
        context: {
          nickname: profile.nickname,
          motivationalFrequency: preferences.motivationalFrequency,
          responseLength: preferences.responseLength,
          encouragementStyle: preferences.encouragementStyle,
          useEmojis: preferences.useEmojis,
          allowProfanity: preferences.allowProfanity,
          avoidedTopics: preferences.avoidedTopics,
          goals: profile.goals,
          dietaryRestrictions: profile.dietaryRestrictions,
          foodPreferences: profile.foodPreferences,
          allergies: profile.allergies,
          dailySummary,
        },
      });

      setDraft('');
      setSyncStatus(result.syncStatus);

      if (result.status === 'sent') {
        setMessages((prev) => [...prev, result.userMessage, result.assistantMessage]);
        setActiveProvider(result.provider);

        if (result.mealProposalText) {
          setAnalyzingMeal(true);
          try {
            const mealDraft = await analyzeMealFromText({
              text: result.mealProposalText,
              timezone: profile.timezone,
            });
            setPendingMealDraft(mealDraft);
          } catch {
            // Se não for uma refeição separável automaticamente, o usuário pode editar manualmente
          } finally {
            setAnalyzingMeal(false);
          }
        }
      } else if (result.status === 'backend_not_configured') {
        setMessages((prev) => [...prev, result.userMessage]);
        setActiveProvider('none');
      } else {
        setMessages((prev) => [...prev, result.userMessage]);
        setSendError(result.errorMessage);
      }
    } catch (err) {
      setSendError(
        err instanceof Error ? err.message : 'Não foi possível processar sua mensagem agora.'
      );
    } finally {
      setSending(false);
    }
  };

  const handleAnalyzeDraftAsMeal = async () => {
    const trimmed = draft.trim();
    if (!trimmed || analyzingMeal) return;
    setAnalyzingMeal(true);
    setSendError(null);
    setChatNotice(null);
    try {
      const mealDraft = await analyzeMealFromText({
        text: trimmed,
        timezone: profile.timezone,
      });
      setPendingMealDraft(mealDraft);
      setDraft('');
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Não foi possível analisar a refeição.');
    } finally {
      setAnalyzingMeal(false);
    }
  };

  const handlePhotoUploadInChat = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setAnalyzingMeal(true);
    setSendError(null);
    setChatNotice(null);
    try {
      const mealDraft = await analyzeMealFromPhoto({
        file,
        textHint: draft.trim() || undefined,
        timezone: profile.timezone,
      });
      setPendingMealDraft(mealDraft);
      setDraft('');
    } catch (err) {
      setSendError(
        err instanceof Error ? err.message : 'Não foi possível analisar a foto do prato.'
      );
    } finally {
      setAnalyzingMeal(false);
    }
  };

  const handleConfirmMealDraft = async (finalDraft: SmartMealDraft) => {
    setSavingMeal(true);
    setSendError(null);
    try {
      await confirmAndSaveSmartMeal(uid, finalDraft);
      setPendingMealDraft(null);
      setChatNotice(
        `Refeição confirmada e salva no Diário: ${finalDraft.summary} (${finalDraft.estimatedCaloriesKcal} kcal · ${finalDraft.estimatedProteinG}g prot).`
      );
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Não foi possível salvar a refeição.');
    } finally {
      setSavingMeal(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSendMessage();
    }
  };

  const handleSelectPersonality = async (style: PersonalityStyle) => {
    setSavingId(style);
    setFeedback(null);
    try {
      const res = await saveUserPreferences(uid, {
        ...preferences,
        personality: style,
      });
      if (res.syncStatus === 'local_pending_rules') {
        setSyncStatus('local_pending_rules');
      }
      await onUpdated();
      setFeedback(
        `Estilo ${PERSONALITY_CATALOG.find((p) => p.id === style)?.label || ''} aplicado.`
      );
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Não foi possível atualizar o estilo.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Header & Sub-navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <p className="text-xs font-medium text-[#64506F] dark:text-[#B79FC9]">
            Assistente pessoal · Estilo {selectedMeta.label}
            {preferences.personality === 'acida'
              ? ` (${ACIDA_INTENSITY_DESCRIPTIONS[preferences.acidaIntensity].label})`
              : ''}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold">MONA</h2>
        </div>

        <div
          role="tablist"
          aria-label="Modos da aba MONA"
          className="inline-flex items-center gap-1 p-1 rounded-2xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] self-start sm:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={sectionTab === 'conversa'}
            onClick={() => setSectionTab('conversa')}
            className={`inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              sectionTab === 'conversa'
                ? 'bg-[#5B2358] text-white dark:bg-[#D96B84] dark:text-[#19091B]'
                : 'text-[#64506F] dark:text-[#B79FC9] hover:text-[#23112B] dark:hover:text-[#F6EFF9]'
            }`}
          >
            <MessageSquareHeart className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Conversa</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={sectionTab === 'voz'}
            onClick={() => setSectionTab('voz')}
            className={`inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              sectionTab === 'voz'
                ? 'bg-[#5B2358] text-white dark:bg-[#D96B84] dark:text-[#19091B]'
                : 'text-[#64506F] dark:text-[#B79FC9] hover:text-[#23112B] dark:hover:text-[#F6EFF9]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Voz e estilo</span>
          </button>
        </div>
      </div>

      {sectionTab === 'conversa' && (
        <section
          aria-label="Conversa com a MONA"
          className="rounded-3xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-4 sm:p-6 flex flex-col gap-4"
        >
          {/* Friendly Firestore Rules Pending Notice (never raw JSON or UID) */}
          {syncStatus === 'local_pending_rules' && (
            <div
              role="status"
              className="rounded-2xl border border-[#B892D6]/50 bg-[#F3ECF8] dark:bg-[#261630] px-4 py-3 flex items-start gap-3 text-xs"
            >
              <CloudOff
                className="w-4 h-4 text-[#5B2358] dark:text-[#C9A7E8] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="text-[#23112B] dark:text-[#F6EFF9] leading-relaxed">
                As novas regras do Firestore ainda precisam ser publicadas no Firebase. Enquanto isso, seu histórico de conversa fica salvo com segurança neste dispositivo e será sincronizado automaticamente depois.
              </p>
            </div>
          )}

          {/* Honest Backend Status Notice */}
          {activeProvider === 'none' && (
            <div
              role="status"
              className="rounded-2xl border border-[#B3465F]/35 bg-[#FAF0F3] dark:bg-[#2B1522] p-4 flex items-start gap-3"
            >
              <AlertCircle
                className="w-5 h-5 text-[#B3465F] dark:text-[#D96B84] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-1 text-xs sm:text-sm min-w-0">
                <p className="font-semibold text-[#23112B] dark:text-[#F6EFF9]">
                  O motor de resposta da MONA ainda não está ativo neste ambiente.
                </p>
                <p className="text-[#64506F] dark:text-[#B79FC9] leading-relaxed">
                  No AI Studio, o chat usa a chave do Gemini quando configurada nos segredos da plataforma, e em produção usará o Cloudflare Worker. Mesmo agora, você pode usar o botão de analisar refeição (cálculo TACO) e salvar suas mensagens.
                </p>
              </div>
            </div>
          )}

          {/* Message List */}
          <div
            aria-live="polite"
            className="min-h-[280px] max-h-[52vh] overflow-y-auto space-y-3 pr-1 flex flex-col"
          >
            {loadingHistory ? (
              <div className="flex-1 flex flex-col items-center justify-center py-12 gap-2 text-sm text-[#64506F] dark:text-[#B79FC9]">
                <Loader2 className="w-5 h-5 animate-spin text-[#5B2358] dark:text-[#C9A7E8]" />
                <span>Carregando conversa...</span>
              </div>
            ) : messages.length === 0 ? (
              <div className="flex-1 rounded-2xl bg-[#FAF7FB] dark:bg-[#120A17] border border-[#E6DAEE] dark:border-[#3A2447] p-5 sm:p-6 flex flex-col justify-center gap-4">
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B3465F] dark:text-[#D96B84]">
                    <MessageSquareHeart className="w-4 h-4" aria-hidden="true" />
                    <span>Espaço de conversa da MONA</span>
                  </span>
                  <h3 className="font-display text-xl font-semibold text-[#23112B] dark:text-[#F6EFF9]">
                    Oi, {profile.nickname}. Vamos começar por aqui?
                  </h3>
                  <p className="text-xs sm:text-sm text-[#64506F] dark:text-[#B79FC9] leading-relaxed max-w-xl">
                    Você pode conversar sobre sua rotina, descrever o que comeu para abrir o cartão TACO de confirmação, ou enviar uma foto do prato. Nada vai para o seu Diário sem a sua confirmação.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {STARTER_SUGGESTIONS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => setDraft(suggestion)}
                      className="text-left text-xs px-3 py-2 rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] bg-white dark:bg-[#1C1024] text-[#5B2358] dark:text-[#E8D6F5] hover:border-[#B892D6] transition-colors cursor-pointer"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col max-w-[85%] sm:max-w-[75%] ${
                      isUser ? 'self-end items-end' : 'self-start items-start'
                    }`}
                  >
                    <div
                      className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere] ${
                        isUser
                          ? 'bg-[#5B2358] text-white dark:bg-[#D96B84] dark:text-[#19091B] rounded-br-sm'
                          : 'bg-[#F3ECF8] dark:bg-[#261630] text-[#23112B] dark:text-[#F6EFF9] border border-[#E6DAEE] dark:border-[#3A2447] rounded-bl-sm'
                      }`}
                    >
                      {msg.content}
                    </div>
                    <div className="mt-1 px-1 flex items-center gap-2 text-[11px] text-[#64506F] dark:text-[#B79FC9]">
                      <span className="font-mono tabular-nums">{msg.timeHHMM}</span>
                      {isUser && msg.status === 'backend_pending' && (
                        <span>· Salva (aguardando motor IA)</span>
                      )}
                    </div>
                  </div>
                );
              })
            )}

            {(sending || analyzingMeal) && (
              <div className="self-start flex items-center gap-2 rounded-2xl bg-[#F3ECF8] dark:bg-[#261630] px-4 py-2.5 text-xs text-[#5B2358] dark:text-[#E8D6F5]">
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                <span>
                  {analyzingMeal ? 'Analisando refeição e calculando pela TACO...' : 'MONA está respondendo...'}
                </span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {pendingMealDraft && (
            <MealConfirmationCard
              draft={pendingMealDraft}
              saving={savingMeal}
              onConfirm={handleConfirmMealDraft}
              onCancel={() => setPendingMealDraft(null)}
            />
          )}

          {chatNotice && (
            <div
              role="status"
              className="rounded-xl border border-[#5B2358]/30 bg-[#F3ECF8] dark:bg-[#261630] px-3.5 py-2.5 text-xs font-medium text-[#5B2358] dark:text-[#E8D6F5]"
            >
              {chatNotice}
            </div>
          )}

          {sendError && (
            <div
              role="alert"
              className="rounded-xl border border-[#C25970]/40 bg-[#C25970]/10 px-3.5 py-2.5 text-xs text-[#B3465F] dark:text-[#D96B84]"
            >
              {sendError}
            </div>
          )}

          {/* Composer with Photo Upload & Meal TACO Analysis + Send */}
          <form
            onSubmit={(e) => void handleSendMessage(e)}
            className="pt-3 border-t border-[#E6DAEE] dark:border-[#3A2447] flex flex-col gap-2.5"
          >
            <div className="flex items-end gap-2">
              <label
                title="Enviar foto do prato para análise"
                className="inline-flex items-center justify-center min-h-[48px] min-w-[48px] rounded-2xl border border-[#E6DAEE] dark:border-[#3A2447] bg-[#FAF7FB] dark:bg-[#120A17] text-[#5B2358] dark:text-[#C9A7E8] hover:border-[#B892D6] cursor-pointer shrink-0"
              >
                <Camera className="w-5 h-5" aria-hidden="true" />
                <span className="sr-only">Foto do prato</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  disabled={analyzingMeal || loadingHistory}
                  onChange={(e) => void handlePhotoUploadInChat(e)}
                  className="sr-only"
                />
              </label>

              <label className="flex-1 min-w-0">
                <span className="sr-only">Mensagem para a MONA</span>
                <textarea
                  rows={2}
                  maxLength={LIMITS.CHAT_MESSAGE_MAX}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={handleKeyDown}
                  disabled={sending || loadingHistory}
                  placeholder="Escreva sua mensagem ou descreva o que comeu..."
                  className="w-full min-h-[48px] max-h-36 resize-y rounded-2xl border border-[#E6DAEE] dark:border-[#3A2447] bg-[#FAF7FB] dark:bg-[#120A17] px-3.5 py-2.5 text-sm text-[#23112B] dark:text-[#F6EFF9] focus:outline-none focus:border-[#5B2358] dark:focus:border-[#C9A7E8]"
                />
              </label>

              <button
                type="submit"
                disabled={sending || loadingHistory || draft.trim().length === 0}
                aria-label="Enviar mensagem"
                className="inline-flex items-center justify-center gap-2 min-h-[48px] min-w-[48px] px-4 sm:px-5 rounded-2xl bg-[#B3465F] hover:bg-[#9C3A51] dark:bg-[#D96B84] dark:hover:bg-[#E07C93] disabled:opacity-50 text-white dark:text-[#19091B] text-sm font-semibold transition-colors shrink-0 cursor-pointer"
              >
                {sending ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="w-4 h-4" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">Enviar</span>
              </button>
            </div>

            {draft.trim().length > 0 && (
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={analyzingMeal || sending}
                  onClick={() => void handleAnalyzeDraftAsMeal()}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5B2358] dark:text-[#C9A7E8] hover:underline cursor-pointer"
                >
                  <Utensils className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Analisar este texto como refeição (tabela TACO)</span>
                </button>
              </div>
            )}
          </form>
        </section>
      )}

      {sectionTab === 'voz' && (
        <div className="space-y-6">
          <section className="rounded-3xl bg-[#F3ECF8] dark:bg-[#261630] border border-[#E6DAEE] dark:border-[#3A2447] p-6 sm:p-8 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-medium text-[#64506F] dark:text-[#B79FC9]">
                  Voz e personalidade · Prévia interativa
                </p>
                <h3 className="font-display text-2xl sm:text-3xl font-semibold">
                  {selectedMeta.label}
                </h3>
              </div>

              <div
                role="group"
                aria-label="Tema da demonstração"
                className="inline-flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] self-start sm:self-auto"
              >
                {TOPIC_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTopic(opt.id)}
                    className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      topic === opt.id
                        ? 'bg-[#5B2358] text-white dark:bg-[#D96B84] dark:text-[#19091B]'
                        : 'text-[#64506F] dark:text-[#B79FC9] hover:text-[#23112B] dark:hover:text-[#F6EFF9]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs text-[#64506F] dark:text-[#B79FC9]">
                <span className="font-semibold text-[#B3465F] dark:text-[#D96B84]">
                  MONA para {profile.nickname}
                </span>
                <span>{selectedMeta.toneTag}</span>
              </div>
              <blockquote className="font-display text-xl sm:text-2xl text-[#23112B] dark:text-[#F6EFF9] leading-snug">
                “{selectedMeta.samples[topic]}”
              </blockquote>
            </div>

            {feedback && (
              <p role="status" className="text-xs font-medium text-[#5B2358] dark:text-[#E8D6F5]">
                {feedback}
              </p>
            )}
          </section>

          <section
            aria-label="Escolher personalidade da MONA"
            className="grid grid-cols-1 sm:grid-cols-2 gap-4"
          >
            {PERSONALITY_CATALOG.map((item) => {
              const isSelected = preferences.personality === item.id;
              const isBusy = savingId === item.id;
              const Icon = PERSONALITY_ICONS[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={savingId !== null}
                  onClick={() => void handleSelectPersonality(item.id)}
                  className={`text-left rounded-3xl p-6 border transition-colors flex flex-col justify-between gap-5 cursor-pointer ${
                    isSelected
                      ? 'bg-white dark:bg-[#1C1024] border-[#B3465F] dark:border-[#D96B84]'
                      : 'bg-white dark:bg-[#1C1024] border-[#E6DAEE] dark:border-[#3A2447] hover:border-[#B892D6]'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'bg-[#B3465F] text-white dark:bg-[#D96B84] dark:text-[#19091B]'
                              : 'bg-[#F3ECF8] dark:bg-[#261630] text-[#5B2358] dark:text-[#C9A7E8]'
                          }`}
                        >
                          <Icon className="w-5 h-5" aria-hidden="true" />
                        </span>
                        <div>
                          <h4 className="font-display text-xl font-semibold">{item.label}</h4>
                          <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">{item.toneTag}</p>
                        </div>
                      </div>

                      {isSelected ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B3465F] dark:text-[#D96B84] shrink-0">
                          <Check className="w-4 h-4" aria-hidden="true" />
                          <span>Ativa</span>
                        </span>
                      ) : (
                        <Sparkles className="w-4 h-4 text-[#B892D6] shrink-0" aria-hidden="true" />
                      )}
                    </div>

                    <p className="text-sm text-[#64506F] dark:text-[#B79FC9] leading-relaxed">
                      “{item.sampleLine}”
                    </p>
                  </div>

                  <div className="pt-2 border-t border-[#E6DAEE] dark:border-[#3A2447] flex items-center justify-between text-xs font-medium">
                    <span className="text-[#64506F] dark:text-[#B79FC9]">
                      {item.shortDescription}
                    </span>
                    <span className="text-[#5B2358] dark:text-[#E8D6F5] whitespace-nowrap ml-3">
                      {isBusy ? 'Aplicando...' : isSelected ? 'Em uso' : 'Escolher'}
                    </span>
                  </div>
                </button>
              );
            })}
          </section>
        </div>
      )}
    </div>
  );
};
