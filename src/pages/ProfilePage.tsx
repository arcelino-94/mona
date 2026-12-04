import { LogOut, ShieldAlert, Trash2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import {
  acceptConsents,
  saveHealthProfile,
  saveUserPreferences,
  saveUserProfile,
} from '../services/user-data.service';
import {
  GOAL_OPTIONS,
  PERSONALITY_CATALOG,
  type BiologicalSex,
  type PersonalityStyle,
  type ThemeMode,
  type UserDataBundle,
  type WorkRoutine,
} from '../types/mona';
import { LIMITS, parseCommaList } from '../utils/validation';

interface ProfilePageProps {
  uid: string;
  email: string;
  bundle: UserDataBundle;
  onUpdated: () => Promise<void>;
  onThemeChange: (mode: ThemeMode) => void;
  onLogoutAndWipe: () => Promise<void>;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  uid,
  email,
  bundle,
  onUpdated,
  onThemeChange,
  onLogoutAndWipe,
}) => {
  const { account, profile, healthProfile, preferences } = bundle;

  // Profile form state
  const [nickname, setNickname] = useState(profile.nickname);
  const [age, setAge] = useState(profile.age !== undefined ? String(profile.age) : '');
  const [heightCm, setHeightCm] = useState(
    profile.heightCm !== undefined ? String(profile.heightCm) : ''
  );
  const [currentWeightKg, setCurrentWeightKg] = useState(
    profile.currentWeightKg !== undefined ? String(profile.currentWeightKg) : ''
  );
  const [biologicalSex, setBiologicalSex] = useState<BiologicalSex>(profile.biologicalSex);
  const [workRoutine, setWorkRoutine] = useState<WorkRoutine>(profile.workRoutine);
  const [wakeTime, setWakeTime] = useState(profile.wakeTimeHabitual || '07:00');
  const [sleepTime, setSleepTime] = useState(profile.sleepTimeHabitual || '23:00');
  const [waterGoal, setWaterGoal] = useState(String(profile.dailyWaterGoalMl));
  const [goals, setGoals] = useState<string[]>(profile.goals);
  const [restrictionsText, setRestrictionsText] = useState(
    profile.dietaryRestrictions.join(', ')
  );
  const [allergiesText, setAllergiesText] = useState(profile.allergies.join(', '));

  // Health sensitive form state
  const [healthConsent, setHealthConsent] = useState(account.healthDataConsentAccepted);
  const [conditionsText, setConditionsText] = useState(healthProfile.conditions.join(', '));
  const [medicationsText, setMedicationsText] = useState(healthProfile.medications.join(', '));
  const [injuriesText, setInjuriesText] = useState(healthProfile.injuries.join(', '));
  const [limitationsText, setLimitationsText] = useState(
    healthProfile.physicalLimitations.join(', ')
  );
  const [medicalFollowUp, setMedicalFollowUp] = useState(healthProfile.medicalFollowUp);
  const [healthNotes, setHealthNotes] = useState(healthProfile.notes);
  const [allowAiContext, setAllowAiContext] = useState(healthProfile.allowAiContext);

  // Preferences state
  const [personality, setPersonality] = useState<PersonalityStyle>(preferences.personality);
  const [provocationIntensity, setProvocationIntensity] = useState<1 | 2 | 3>(
    preferences.provocationIntensity
  );
  const [motivationalFrequency, setMotivationalFrequency] = useState<'low' | 'medium' | 'high'>(
    preferences.motivationalFrequency
  );
  const [allowProfanity, setAllowProfanity] = useState(preferences.allowProfanity);
  const [useEmojis, setUseEmojis] = useState(preferences.useEmojis);
  const [responseLength, setResponseLength] = useState<'short' | 'medium' | 'detailed'>(
    preferences.responseLength
  );
  const [encouragementStyle, setEncouragementStyle] = useState<'support' | 'accountability'>(
    preferences.encouragementStyle
  );
  const [avoidedTopicsText, setAvoidedTopicsText] = useState(
    preferences.avoidedTopics.join(', ')
  );
  const [themeMode, setThemeMode] = useState<ThemeMode>(preferences.themeMode);
  const [proactiveOnOpen, setProactiveOnOpen] = useState(preferences.proactiveOnOpen);
  const [quietHoursStart, setQuietHoursStart] = useState(preferences.quietHoursStart);
  const [quietHoursEnd, setQuietHoursEnd] = useState(preferences.quietHoursEnd);

  // UI feedback states
  const [savingSection, setSavingSection] = useState<'profile' | 'health' | 'prefs' | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    setNickname(profile.nickname);
    setAge(profile.age !== undefined ? String(profile.age) : '');
    setHeightCm(profile.heightCm !== undefined ? String(profile.heightCm) : '');
    setCurrentWeightKg(
      profile.currentWeightKg !== undefined ? String(profile.currentWeightKg) : ''
    );
    setBiologicalSex(profile.biologicalSex);
    setWorkRoutine(profile.workRoutine);
    setWakeTime(profile.wakeTimeHabitual || '07:00');
    setSleepTime(profile.sleepTimeHabitual || '23:00');
    setWaterGoal(String(profile.dailyWaterGoalMl));
    setGoals(profile.goals);
    setRestrictionsText(profile.dietaryRestrictions.join(', '));
    setAllergiesText(profile.allergies.join(', '));

    setHealthConsent(account.healthDataConsentAccepted);
    setConditionsText(healthProfile.conditions.join(', '));
    setMedicationsText(healthProfile.medications.join(', '));
    setInjuriesText(healthProfile.injuries.join(', '));
    setLimitationsText(healthProfile.physicalLimitations.join(', '));
    setMedicalFollowUp(healthProfile.medicalFollowUp);
    setHealthNotes(healthProfile.notes);
    setAllowAiContext(healthProfile.allowAiContext);

    setPersonality(preferences.personality);
    setProvocationIntensity(preferences.provocationIntensity);
    setMotivationalFrequency(preferences.motivationalFrequency);
    setAllowProfanity(preferences.allowProfanity);
    setUseEmojis(preferences.useEmojis);
    setResponseLength(preferences.responseLength);
    setEncouragementStyle(preferences.encouragementStyle);
    setAvoidedTopicsText(preferences.avoidedTopics.join(', '));
    setThemeMode(preferences.themeMode);
    setProactiveOnOpen(preferences.proactiveOnOpen);
    setQuietHoursStart(preferences.quietHoursStart);
    setQuietHoursEnd(preferences.quietHoursEnd);
  }, [account, profile, healthProfile, preferences]);

  const toggleGoal = (goalId: string) => {
    setGoals((prev) =>
      prev.includes(goalId)
        ? prev.filter((item) => item !== goalId)
        : prev.length < LIMITS.GOALS_MAX
          ? [...prev, goalId]
          : prev
    );
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSection('profile');
    setStatusMessage(null);
    try {
      await saveUserProfile(uid, {
        nickname,
        age: age ? Number(age) : undefined,
        heightCm: heightCm ? Number(heightCm) : undefined,
        currentWeightKg: currentWeightKg ? Number(currentWeightKg) : undefined,
        biologicalSex,
        goals,
        workRoutine,
        wakeTimeHabitual: wakeTime || undefined,
        sleepTimeHabitual: sleepTime || undefined,
        dailyWaterGoalMl: Number(waterGoal) || 2000,
        dietaryRestrictions: parseCommaList(restrictionsText, LIMITS.RESTRICTIONS_MAX),
        allergies: parseCommaList(allergiesText, LIMITS.RESTRICTIONS_MAX),
      });
      await onUpdated();
      setStatusMessage({ type: 'success', text: 'Perfil pessoal e rotina salvos no Firestore.' });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Erro ao salvar perfil.',
      });
    } finally {
      setSavingSection(null);
    }
  };

  const handleSaveHealth = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSection('health');
    setStatusMessage(null);
    try {
      await acceptConsents(uid, {
        privacyAccepted: account.privacyAccepted,
        healthDataConsentAccepted: healthConsent,
      });
      if (healthConsent) {
        await saveHealthProfile(uid, {
          conditions: parseCommaList(conditionsText, LIMITS.HEALTH_LIST_MAX),
          medications: parseCommaList(medicationsText, LIMITS.HEALTH_LIST_MAX),
          injuries: parseCommaList(injuriesText, LIMITS.HEALTH_LIST_MAX),
          physicalLimitations: parseCommaList(limitationsText, LIMITS.HEALTH_LIST_MAX),
          medicalFollowUp,
          notes: healthNotes,
          allowAiContext,
        });
      }
      await onUpdated();
      setStatusMessage({
        type: 'success',
        text: healthConsent
          ? 'Dados de saúde e consentimento LGPD atualizados.'
          : 'Consentimento de dados sensíveis desativado.',
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Erro ao salvar informações de saúde.',
      });
    } finally {
      setSavingSection(null);
    }
  };

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSection('prefs');
    setStatusMessage(null);
    try {
      await saveUserPreferences(uid, {
        personality,
        provocationIntensity,
        motivationalFrequency,
        allowProfanity,
        useEmojis,
        responseLength,
        encouragementStyle,
        avoidedTopics: parseCommaList(avoidedTopicsText, LIMITS.AVOIDED_TOPICS_MAX),
        themeMode,
        proactiveOnOpen,
        quietHoursStart,
        quietHoursEnd,
      });
      onThemeChange(themeMode);
      await onUpdated();
      setStatusMessage({
        type: 'success',
        text: 'Preferências da MONA e tema salvos no Firestore.',
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Erro ao salvar preferências.',
      });
    } finally {
      setSavingSection(null);
    }
  };

  const inputClass =
    'w-full min-h-[44px] rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] bg-[#FAF7FB] dark:bg-[#120A17] px-3.5 py-2 text-sm text-[#23112B] dark:text-[#F6EFF9] focus:outline-none focus:border-[#5B2358] dark:focus:border-[#C9A7E8]';

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">
          Conta autenticada · {email} · UID {uid}
        </p>
        <h2 className="font-display text-3xl font-semibold">Perfil e Privacidade</h2>
      </div>

      {statusMessage && (
        <div
          role="status"
          className={`rounded-xl border p-4 text-sm font-medium ${
            statusMessage.type === 'success'
              ? 'border-[#5B2358]/30 bg-[#F3ECF8] dark:bg-[#261630] text-[#5B2358] dark:text-[#E8D6F5]'
              : 'border-[#C25970]/40 bg-[#C25970]/10 text-[#C25970] dark:text-[#D96B84]'
          }`}
        >
          {statusMessage.text}
        </div>
      )}

      {/* 1. Personal & Routine Profile */}
      <form
        onSubmit={(e) => void handleSaveProfile(e)}
        className="rounded-3xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-6 sm:p-8 space-y-6"
      >
        <div>
          <h3 className="font-display text-xl font-semibold">Dados pessoais e rotina</h3>
          <p className="text-xs text-[#64506F] dark:text-[#B79FC9] mt-1">
            Alterações atualizam seu perfil sem apagar registros históricos futuros.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <label className="space-y-1.5 text-sm">
            <span className="block font-medium">Nome ou apelido</span>
            <input
              type="text"
              required
              maxLength={LIMITS.NICKNAME_MAX}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              className={inputClass}
            />
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="block font-medium">Idade (anos)</span>
            <input
              type="number"
              min={LIMITS.AGE_MIN}
              max={LIMITS.AGE_MAX}
              value={age}
              onChange={(e) => setAge(e.target.value)}
              placeholder="Opcional"
              className={`${inputClass} font-mono tabular-nums`}
            />
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="block font-medium">Altura (cm)</span>
            <input
              type="number"
              step="0.5"
              min={LIMITS.HEIGHT_MIN_CM}
              max={LIMITS.HEIGHT_MAX_CM}
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value)}
              placeholder="Opcional"
              className={`${inputClass} font-mono tabular-nums`}
            />
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="block font-medium">Peso atual (kg)</span>
            <input
              type="number"
              step="0.1"
              min={LIMITS.WEIGHT_MIN_KG}
              max={LIMITS.WEIGHT_MAX_KG}
              value={currentWeightKg}
              onChange={(e) => setCurrentWeightKg(e.target.value)}
              placeholder="Opcional"
              className={`${inputClass} font-mono tabular-nums`}
            />
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="block font-medium">Sexo biológico (opcional)</span>
            <select
              value={biologicalSex}
              onChange={(e) => setBiologicalSex(e.target.value as BiologicalSex)}
              className={inputClass}
            >
              <option value="not_informed">Prefiro não informar</option>
              <option value="female">Feminino</option>
              <option value="male">Masculino</option>
            </select>
            <span className="block text-[11px] text-[#64506F] dark:text-[#B79FC9]">
              Usado apenas como referência em fórmulas energéticas quando você optar por informar.
            </span>
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="block font-medium">Rotina de trabalho</span>
            <select
              value={workRoutine}
              onChange={(e) => setWorkRoutine(e.target.value as WorkRoutine)}
              className={inputClass}
            >
              <option value="not_informed">Não informada</option>
              <option value="sedentary">Predominantemente sentado(a)</option>
              <option value="mixed">Mista (sentado e em movimento)</option>
              <option value="active">Em movimento constante</option>
            </select>
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="block font-medium">Horário habitual de acordar</span>
            <input
              type="time"
              value={wakeTime}
              onChange={(e) => setWakeTime(e.target.value)}
              className={`${inputClass} font-mono tabular-nums`}
            />
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="block font-medium">Horário habitual de dormir</span>
            <input
              type="time"
              value={sleepTime}
              onChange={(e) => setSleepTime(e.target.value)}
              className={`${inputClass} font-mono tabular-nums`}
            />
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="block font-medium">Meta diária de água (ml)</span>
            <input
              type="number"
              required
              min={LIMITS.WATER_MIN_ML}
              max={LIMITS.WATER_MAX_ML}
              step={50}
              value={waterGoal}
              onChange={(e) => setWaterGoal(e.target.value)}
              className={`${inputClass} font-mono tabular-nums`}
            />
          </label>
        </div>

        <div className="space-y-2.5">
          <p className="text-sm font-medium">Objetivos principais (múltipla escolha)</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {GOAL_OPTIONS.map((goal) => {
              const checked = goals.includes(goal.id);
              return (
                <button
                  key={goal.id}
                  type="button"
                  onClick={() => toggleGoal(goal.id)}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-left text-xs font-medium transition-colors cursor-pointer ${
                    checked
                      ? 'bg-[#F3ECF8] dark:bg-[#261630] border-[#5B2358] dark:border-[#C9A7E8] text-[#5B2358] dark:text-[#F6EFF9]'
                      : 'bg-[#FAF7FB] dark:bg-[#120A17] border-[#E6DAEE] dark:border-[#3A2447] text-[#64506F] dark:text-[#B79FC9]'
                  }`}
                >
                  {goal.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1.5 text-sm">
            <span className="block font-medium">Restrições alimentares (separadas por vírgula)</span>
            <input
              type="text"
              value={restrictionsText}
              onChange={(e) => setRestrictionsText(e.target.value)}
              placeholder="Ex: vegetariana, sem lactose"
              className={inputClass}
            />
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="block font-medium">Alergias (separadas por vírgula)</span>
            <input
              type="text"
              value={allergiesText}
              onChange={(e) => setAllergiesText(e.target.value)}
              placeholder="Ex: amendoim, camarão"
              className={inputClass}
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={savingSection !== null}
          className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#5B2358] hover:bg-[#491B46] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          {savingSection === 'profile' ? 'Salvando perfil...' : 'Salvar dados pessoais'}
        </button>
      </form>

      {/* 2. Sensitive Health Profile (LGPD) */}
      <form
        onSubmit={(e) => void handleSaveHealth(e)}
        className="rounded-3xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-6 sm:p-8 space-y-5"
      >
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-[#C25970] dark:text-[#D96B84] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h3 className="font-display text-xl font-semibold">
              Histórico de saúde (Dados sensíveis · LGPD)
            </h3>
            <p className="text-xs text-[#64506F] dark:text-[#B79FC9] mt-1 leading-relaxed">
              Informações voluntárias. Por padrão, estes dados ficam protegidos apenas no seu Firestore e não serão enviados à Gemini API nas fases futuras sem autorização explícita abaixo.
            </p>
          </div>
        </div>

        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={healthConsent}
            onChange={(e) => setHealthConsent(e.target.checked)}
            className="mt-0.5 h-5 w-5 accent-[#5B2358] shrink-0"
          />
          <span className="text-sm font-medium">
            Autorizo o armazenamento destes dados sensíveis de saúde na minha conta privada
          </span>
        </label>

        {healthConsent && (
          <div className="space-y-4 pt-2 border-t border-[#E6DAEE] dark:border-[#3A2447]">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="space-y-1.5 text-sm">
                <span className="block font-medium">Condições de saúde informadas</span>
                <input
                  type="text"
                  value={conditionsText}
                  onChange={(e) => setConditionsText(e.target.value)}
                  placeholder="Separadas por vírgula"
                  className={inputClass}
                />
              </label>

              <label className="space-y-1.5 text-sm">
                <span className="block font-medium">Medicamentos informados</span>
                <input
                  type="text"
                  value={medicationsText}
                  onChange={(e) => setMedicationsText(e.target.value)}
                  placeholder="Separados por vírgula"
                  className={inputClass}
                />
              </label>

              <label className="space-y-1.5 text-sm">
                <span className="block font-medium">Lesões</span>
                <input
                  type="text"
                  value={injuriesText}
                  onChange={(e) => setInjuriesText(e.target.value)}
                  placeholder="Separadas por vírgula"
                  className={inputClass}
                />
              </label>

              <label className="space-y-1.5 text-sm">
                <span className="block font-medium">Limitações físicas</span>
                <input
                  type="text"
                  value={limitationsText}
                  onChange={(e) => setLimitationsText(e.target.value)}
                  placeholder="Separadas por vírgula"
                  className={inputClass}
                />
              </label>
            </div>

            <label className="space-y-1.5 text-sm block">
              <span className="block font-medium">Observações adicionais (máx. 600 caracteres)</span>
              <textarea
                rows={3}
                maxLength={LIMITS.NOTES_MAX}
                value={healthNotes}
                onChange={(e) => setHealthNotes(e.target.value)}
                className="w-full rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] bg-[#FAF7FB] dark:bg-[#120A17] px-3.5 py-2.5 text-sm text-[#23112B] dark:text-[#F6EFF9] focus:outline-none focus:border-[#5B2358]"
              />
            </label>

            <div className="space-y-2.5">
              <label className="flex items-center gap-3 cursor-pointer text-sm">
                <input
                  type="checkbox"
                  checked={medicalFollowUp}
                  onChange={(e) => setMedicalFollowUp(e.target.checked)}
                  className="h-5 w-5 accent-[#5B2358]"
                />
                <span>Realizo acompanhamento médico ou nutricional</span>
              </label>

              <label className="flex items-start gap-3 cursor-pointer text-sm">
                <input
                  type="checkbox"
                  checked={allowAiContext}
                  onChange={(e) => setAllowAiContext(e.target.checked)}
                  className="mt-0.5 h-5 w-5 accent-[#C25970] shrink-0"
                />
                <span>
                  Autorizar que este resumo de saúde seja incluído como contexto nas futuras chamadas da minha chave Gemini (desativado por padrão)
                </span>
              </label>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={savingSection !== null}
          className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#5B2358] hover:bg-[#491B46] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          {savingSection === 'health' ? 'Salvando saúde...' : 'Salvar preferências de saúde'}
        </button>
      </form>

      {/* 3. Personality & Theme Preferences */}
      <form
        onSubmit={(e) => void handleSavePreferences(e)}
        className="rounded-3xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-6 sm:p-8 space-y-6"
      >
        <div>
          <h3 className="font-display text-xl font-semibold">Personalidade da MONA e tema</h3>
          <p className="text-xs text-[#64506F] dark:text-[#B79FC9] mt-1">
            Personalize tom de comunicação, limites de abordagem e aparência do aplicativo.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <label className="space-y-1.5 text-sm">
            <span className="block font-medium">Estilo de personalidade</span>
            <select
              value={personality}
              onChange={(e) => setPersonality(e.target.value as PersonalityStyle)}
              className={inputClass}
            >
              {PERSONALITY_CATALOG.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="block font-medium">Tema visual</span>
            <select
              value={themeMode}
              onChange={(e) => setThemeMode(e.target.value as ThemeMode)}
              className={inputClass}
            >
              <option value="system">Automático do sistema</option>
              <option value="light">Tema claro (off-white e lavanda)</option>
              <option value="dark">Tema escuro (ameixa profunda)</option>
            </select>
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="block font-medium">Tamanho das respostas</span>
            <select
              value={responseLength}
              onChange={(e) =>
                setResponseLength(e.target.value as 'short' | 'medium' | 'detailed')
              }
              className={inputClass}
            >
              <option value="short">Curtas e diretas</option>
              <option value="medium">Equilibradas</option>
              <option value="detailed">Detalhadas</option>
            </select>
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="block font-medium">Intensidade da provocação (1 a 3)</span>
            <select
              value={provocationIntensity}
              onChange={(e) => setProvocationIntensity(Number(e.target.value) as 1 | 2 | 3)}
              className={inputClass}
            >
              <option value={1}>1 — Leve</option>
              <option value={2}>2 — Moderada</option>
              <option value={3}>3 — Intensa (sempre respeitosa)</option>
            </select>
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="block font-medium">Frequência motivacional</span>
            <select
              value={motivationalFrequency}
              onChange={(e) =>
                setMotivationalFrequency(e.target.value as 'low' | 'medium' | 'high')
              }
              className={inputClass}
            >
              <option value="low">Baixa</option>
              <option value="medium">Média</option>
              <option value="high">Alta</option>
            </select>
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="block font-medium">Abordagem preferida</span>
            <select
              value={encouragementStyle}
              onChange={(e) =>
                setEncouragementStyle(e.target.value as 'support' | 'accountability')
              }
              className={inputClass}
            >
              <option value="support">Mais acolhimento e incentivo</option>
              <option value="accountability">Mais cobrança objetiva</option>
            </select>
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="block font-medium">Início do horário silencioso</span>
            <input
              type="time"
              value={quietHoursStart}
              onChange={(e) => setQuietHoursStart(e.target.value)}
              className={`${inputClass} font-mono tabular-nums`}
            />
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="block font-medium">Fim do horário silencioso</span>
            <input
              type="time"
              value={quietHoursEnd}
              onChange={(e) => setQuietHoursEnd(e.target.value)}
              className={`${inputClass} font-mono tabular-nums`}
            />
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="block font-medium">Temas a evitar (por vírgula)</span>
            <input
              type="text"
              value={avoidedTopicsText}
              onChange={(e) => setAvoidedTopicsText(e.target.value)}
              placeholder="Ex: peso diário, calorias"
              className={inputClass}
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-6 text-sm">
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={proactiveOnOpen}
              onChange={(e) => setProactiveOnOpen(e.target.checked)}
              className="h-5 w-5 accent-[#5B2358]"
            />
            <span>Permitir sugestões proativas ao abrir o app</span>
          </label>

          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={useEmojis}
              onChange={(e) => setUseEmojis(e.target.checked)}
              className="h-5 w-5 accent-[#5B2358]"
            />
            <span>Permitir emojis nas respostas</span>
          </label>

          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={allowProfanity}
              onChange={(e) => setAllowProfanity(e.target.checked)}
              className="h-5 w-5 accent-[#C25970]"
            />
            <span>Permitir palavrões leves no modo Ácida/Amiga</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={savingSection !== null}
          className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#B3465F] hover:bg-[#9C3A51] dark:bg-[#D96B84] dark:hover:bg-[#E07C93] disabled:opacity-60 text-white dark:text-[#19091B] text-sm font-semibold transition-colors cursor-pointer"
        >
          {savingSection === 'prefs' ? 'Salvando preferências...' : 'Salvar preferências da MONA'}
        </button>
      </form>

      {/* 4. Local Cache Protection & Shared Device Safety */}
      <section className="rounded-3xl bg-[#F3ECF8] dark:bg-[#261630] border border-[#E6DAEE] dark:border-[#3A2447] p-6 sm:p-8 space-y-4">
        <h3 className="font-display text-xl font-semibold">
          Proteção do cache local e dispositivos compartilhados
        </h3>
        <p className="text-sm text-[#64506F] dark:text-[#B79FC9] leading-relaxed">
          Para suportar leitura e funcionamento resiliente com internet instável, o navegador mantém uma cópia local criptografada pelo sistema operacional dentro do IndexedDB. Em dispositivos compartilhados, ao clicar em <strong>Sair e limpar cache local</strong> (ou ao trocar para outra conta Google), a MONA encerra o acesso ao Firestore local, apaga o banco IndexedDB offline e remove todas as chaves de usuário do armazenamento do navegador.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => void onLogoutAndWipe()}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#23112B] dark:bg-[#F6EFF9] text-white dark:text-[#120A17] text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>Sair e limpar cache local</span>
          </button>

          <button
            type="button"
            onClick={() => void onLogoutAndWipe()}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] text-sm font-medium text-[#64506F] dark:text-[#B79FC9] cursor-pointer"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Trocar conta Google</span>
          </button>
        </div>
      </section>
    </div>
  );
};
