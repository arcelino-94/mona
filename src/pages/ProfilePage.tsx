import { Check, LogOut, Shield, SlidersHorizontal, Sparkles, Trash2, User } from 'lucide-react';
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

type ProfileSectionTab = 'rotina' | 'estilo' | 'privacidade';

export const ProfilePage: React.FC<ProfilePageProps> = ({
  uid,
  email,
  bundle,
  onUpdated,
  onThemeChange,
  onLogoutAndWipe,
}) => {
  const { account, profile, healthProfile, preferences } = bundle;
  const [sectionTab, setSectionTab] = useState<ProfileSectionTab>('rotina');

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
      setStatusMessage({ type: 'success', text: 'Perfil e rotina atualizados.' });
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
          ? 'Preferências de saúde atualizadas.'
          : 'Dados sensíveis desativados.',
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
        text: 'Estilo e tema atualizados.',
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

  const sectionTabs: {
    id: ProfileSectionTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'rotina', label: 'Dados e Rotina', icon: User },
    { id: 'estilo', label: 'MONA e Tema', icon: Sparkles },
    { id: 'privacidade', label: 'Privacidade', icon: Shield },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-0.5">
          <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">{email}</p>
          <h2 className="font-display text-3xl font-semibold">Perfil</h2>
        </div>

        {/* Segmented Sub-Navigation */}
        <div
          role="tablist"
          aria-label="Seções do perfil"
          className="inline-flex flex-wrap items-center gap-1 p-1.5 rounded-2xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] self-start md:self-auto"
        >
          {sectionTabs.map((tab) => {
            const Icon = tab.icon;
            const active = sectionTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSectionTab(tab.id)}
                className={`inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#5B2358] text-white dark:bg-[#D96B84] dark:text-[#19091B]'
                    : 'text-[#64506F] dark:text-[#B79FC9] hover:text-[#23112B] dark:hover:text-[#F6EFF9]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {statusMessage && (
        <div
          role="status"
          className={`rounded-2xl border p-4 text-sm font-medium ${
            statusMessage.type === 'success'
              ? 'border-[#5B2358]/30 bg-[#F3ECF8] dark:bg-[#261630] text-[#5B2358] dark:text-[#E8D6F5]'
              : 'border-[#C25970]/40 bg-[#C25970]/10 text-[#B3465F] dark:text-[#D96B84]'
          }`}
        >
          {statusMessage.text}
        </div>
      )}

      {/* Panel 1: Personal Data & Routine */}
      {sectionTab === 'rotina' && (
        <form
          onSubmit={(e) => void handleSaveProfile(e)}
          className="rounded-3xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-6 sm:p-8 space-y-6"
        >
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="w-5 h-5 text-[#B3465F] dark:text-[#D96B84]" aria-hidden="true" />
            <h3 className="font-display text-xl font-semibold">Medidas, metas e rotina</h3>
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
              <span className="block font-medium">Idade</span>
              <input
                type="number"
                min={LIMITS.AGE_MIN}
                max={LIMITS.AGE_MAX}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="Anos"
                className={`${inputClass} font-mono tabular-nums`}
              />
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="block font-medium">Altura em cm</span>
              <input
                type="number"
                step="0.5"
                min={LIMITS.HEIGHT_MIN_CM}
                max={LIMITS.HEIGHT_MAX_CM}
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                placeholder="Ex: 170"
                className={`${inputClass} font-mono tabular-nums`}
              />
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="block font-medium">Peso atual em kg</span>
              <input
                type="number"
                step="0.1"
                min={LIMITS.WEIGHT_MIN_KG}
                max={LIMITS.WEIGHT_MAX_KG}
                value={currentWeightKg}
                onChange={(e) => setCurrentWeightKg(e.target.value)}
                placeholder="Ex: 68.5"
                className={`${inputClass} font-mono tabular-nums`}
              />
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="block font-medium">Sexo biológico</span>
              <select
                value={biologicalSex}
                onChange={(e) => setBiologicalSex(e.target.value as BiologicalSex)}
                className={inputClass}
              >
                <option value="not_informed">Prefiro não informar</option>
                <option value="female">Feminino</option>
                <option value="male">Masculino</option>
              </select>
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="block font-medium">Rotina diária</span>
              <select
                value={workRoutine}
                onChange={(e) => setWorkRoutine(e.target.value as WorkRoutine)}
                className={inputClass}
              >
                <option value="not_informed">Não informada</option>
                <option value="sedentary">Predominantemente sentado</option>
                <option value="mixed">Mista</option>
                <option value="active">Em movimento</option>
              </select>
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="block font-medium">Acordar</span>
              <input
                type="time"
                value={wakeTime}
                onChange={(e) => setWakeTime(e.target.value)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="block font-medium">Dormir</span>
              <input
                type="time"
                value={sleepTime}
                onChange={(e) => setSleepTime(e.target.value)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="block font-medium">Meta de água em ml</span>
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
            <p className="text-sm font-medium">Objetivos</p>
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
              <span className="block font-medium">Restrições alimentares</span>
              <input
                type="text"
                value={restrictionsText}
                onChange={(e) => setRestrictionsText(e.target.value)}
                placeholder="Ex: vegetariana, sem lactose"
                className={inputClass}
              />
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="block font-medium">Alergias</span>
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
            {savingSection === 'profile' ? 'Salvando...' : 'Salvar dados'}
          </button>
        </form>
      )}

      {/* Panel 2: MONA Personality & Visual Theme */}
      {sectionTab === 'estilo' && (
        <form
          onSubmit={(e) => void handleSavePreferences(e)}
          className="rounded-3xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-6 sm:p-8 space-y-6"
        >
          <div className="space-y-3">
            <h3 className="font-display text-xl font-semibold">Personalidade da MONA</h3>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {PERSONALITY_CATALOG.map((item) => {
                const selected = personality === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPersonality(item.id)}
                    className={`text-left rounded-2xl p-4 border transition-colors cursor-pointer space-y-1 ${
                      selected
                        ? 'bg-[#F3ECF8] dark:bg-[#261630] border-[#B3465F] dark:border-[#D96B84]'
                        : 'bg-[#FAF7FB] dark:bg-[#120A17] border-[#E6DAEE] dark:border-[#3A2447] hover:border-[#B892D6]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-base font-semibold">{item.label}</span>
                      {selected && (
                        <Check className="w-4 h-4 text-[#B3465F] dark:text-[#D96B84] shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">{item.toneTag}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-[#E6DAEE] dark:border-[#3A2447]">
            <h4 className="text-sm font-semibold">Aparência</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(
                [
                  { id: 'light', label: 'Claro' },
                  { id: 'dark', label: 'Escuro' },
                  { id: 'system', label: 'Automático' },
                ] as { id: ThemeMode; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setThemeMode(opt.id);
                    onThemeChange(opt.id);
                  }}
                  className={`min-h-[44px] px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                    themeMode === opt.id
                      ? 'bg-[#5B2358] text-white border-[#5B2358] dark:bg-[#D96B84] dark:text-[#19091B] dark:border-[#D96B84]'
                      : 'bg-[#FAF7FB] dark:bg-[#120A17] border-[#E6DAEE] dark:border-[#3A2447] text-[#23112B] dark:text-[#F6EFF9]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2 border-t border-[#E6DAEE] dark:border-[#3A2447]">
            <label className="space-y-1.5 text-sm">
              <span className="block font-medium">Tamanho das mensagens</span>
              <select
                value={responseLength}
                onChange={(e) =>
                  setResponseLength(e.target.value as 'short' | 'medium' | 'detailed')
                }
                className={inputClass}
              >
                <option value="short">Curtas</option>
                <option value="medium">Equilibradas</option>
                <option value="detailed">Detalhadas</option>
              </select>
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="block font-medium">Intensidade do humor</span>
              <select
                value={provocationIntensity}
                onChange={(e) => setProvocationIntensity(Number(e.target.value) as 1 | 2 | 3)}
                className={inputClass}
              >
                <option value={1}>Leve</option>
                <option value={2}>Moderada</option>
                <option value={3}>Intensa</option>
              </select>
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="block font-medium">Abordagem</span>
              <select
                value={encouragementStyle}
                onChange={(e) =>
                  setEncouragementStyle(e.target.value as 'support' | 'accountability')
                }
                className={inputClass}
              >
                <option value="support">Acolhimento</option>
                <option value="accountability">Cobrança objetiva</option>
              </select>
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="block font-medium">Frequência de avisos</span>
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
              <span className="block font-medium">Silêncio das</span>
              <input
                type="time"
                value={quietHoursStart}
                onChange={(e) => setQuietHoursStart(e.target.value)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="block font-medium">Até</span>
              <input
                type="time"
                value={quietHoursEnd}
                onChange={(e) => setQuietHoursEnd(e.target.value)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </label>

            <label className="space-y-1.5 text-sm sm:col-span-2 lg:col-span-3">
              <span className="block font-medium">Temas a evitar</span>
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
              <span>Sugestões ao abrir</span>
            </label>

            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={useEmojis}
                onChange={(e) => setUseEmojis(e.target.checked)}
                className="h-5 w-5 accent-[#5B2358]"
              />
              <span>Usar emojis</span>
            </label>

            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={allowProfanity}
                onChange={(e) => setAllowProfanity(e.target.checked)}
                className="h-5 w-5 accent-[#C25970]"
              />
              <span>Permitir palavrões leves</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={savingSection !== null}
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#B3465F] hover:bg-[#9C3A51] dark:bg-[#D96B84] dark:hover:bg-[#E07C93] disabled:opacity-60 text-white dark:text-[#19091B] text-sm font-semibold transition-colors cursor-pointer"
          >
            {savingSection === 'prefs' ? 'Salvando...' : 'Salvar estilo e tema'}
          </button>
        </form>
      )}

      {/* Panel 3: Health Consent, Privacy & Local Device Safety */}
      {sectionTab === 'privacidade' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => void handleSaveHealth(e)}
            className="rounded-3xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-6 sm:p-8 space-y-5"
          >
            <div>
              <h3 className="font-display text-xl font-semibold">Saúde e consentimento</h3>
              <p className="text-xs text-[#64506F] dark:text-[#B79FC9] mt-1">
                Controle seus dados sensíveis de saúde e o uso como contexto.
              </p>
            </div>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={healthConsent}
                onChange={(e) => setHealthConsent(e.target.checked)}
                className="mt-0.5 h-5 w-5 accent-[#5B2358] shrink-0"
              />
              <span className="text-sm font-medium">
                Autorizar armazenamento de dados sensíveis de saúde
              </span>
            </label>

            {healthConsent && (
              <div className="space-y-4 pt-3 border-t border-[#E6DAEE] dark:border-[#3A2447]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="space-y-1.5 text-sm">
                    <span className="block font-medium">Condições</span>
                    <input
                      type="text"
                      value={conditionsText}
                      onChange={(e) => setConditionsText(e.target.value)}
                      placeholder="Ex: hipertensão, diabetes"
                      className={inputClass}
                    />
                  </label>

                  <label className="space-y-1.5 text-sm">
                    <span className="block font-medium">Medicamentos</span>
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
                      placeholder="Ex: joelho esquerdo"
                      className={inputClass}
                    />
                  </label>

                  <label className="space-y-1.5 text-sm">
                    <span className="block font-medium">Limitações físicas</span>
                    <input
                      type="text"
                      value={limitationsText}
                      onChange={(e) => setLimitationsText(e.target.value)}
                      placeholder="Ex: evitar impacto"
                      className={inputClass}
                    />
                  </label>
                </div>

                <label className="space-y-1.5 text-sm block">
                  <span className="block font-medium">Observações</span>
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
                    <span>Em acompanhamento médico ou nutricional</span>
                  </label>

                  <label className="flex items-start gap-3 cursor-pointer text-sm">
                    <input
                      type="checkbox"
                      checked={allowAiContext}
                      onChange={(e) => setAllowAiContext(e.target.checked)}
                      className="mt-0.5 h-5 w-5 accent-[#C25970] shrink-0"
                    />
                    <span>Incluir este resumo nas futuras respostas personalizadas</span>
                  </label>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={savingSection !== null}
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#5B2358] hover:bg-[#491B46] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {savingSection === 'health' ? 'Salvando...' : 'Salvar privacidade'}
            </button>
          </form>

          <section className="rounded-3xl bg-[#F3ECF8] dark:bg-[#261630] border border-[#E6DAEE] dark:border-[#3A2447] p-6 sm:p-8 space-y-4">
            <h3 className="font-display text-xl font-semibold">Sessão e dispositivo</h3>
            <p className="text-sm text-[#64506F] dark:text-[#B79FC9]">
              Ao sair, todos os dados em cache deste navegador são removidos imediatamente.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void onLogoutAndWipe()}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#23112B] dark:bg-[#F6EFF9] text-white dark:text-[#120A17] text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                <span>Sair e limpar cache</span>
              </button>

              <button
                type="button"
                onClick={() => void onLogoutAndWipe()}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] text-sm font-medium text-[#23112B] dark:text-[#F6EFF9] cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Trocar conta</span>
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
