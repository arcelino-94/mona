import { Bell, Check, CloudOff, LogOut, Palette, Shield, SlidersHorizontal, Sparkles, Trash2, User } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import {
  ACIDA_INTENSITY_DESCRIPTIONS,
  mapAcidaIntensityToLevel,
} from '../services/mona-personality';
import {
  getBrowserNotificationPermission,
  isPushArchitectureReady,
  requestBrowserNotificationPermission,
} from '../services/proactive.service';
import {
  acceptConsents,
  hasPendingLocalUserSync,
  saveHealthProfile,
  saveUserPreferences,
  saveUserProfile,
} from '../services/user-data.service';
import {
  BRAZIL_TIMEZONE_OPTIONS,
  DEFAULT_HABIT_COLORS,
  GOAL_OPTIONS,
  HABIT_DOMAIN_OPTIONS,
  PERSONALITY_CATALOG,
  type AcidaIntensity,
  type BiologicalSex,
  type HabitColorsConfig,
  type HabitDomain,
  type HabitRemindersConfig,
  type PersonalityStyle,
  type ThemeMode,
  type UserDataBundle,
  type VolumeUnit,
  type WeightUnit,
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
  const [targetWeightKg, setTargetWeightKg] = useState(
    profile.targetWeightKg !== undefined ? String(profile.targetWeightKg) : ''
  );
  const [biologicalSex, setBiologicalSex] = useState<BiologicalSex>(profile.biologicalSex);
  const [timezone, setTimezone] = useState(profile.timezone);
  const [workRoutine, setWorkRoutine] = useState<WorkRoutine>(profile.workRoutine);
  const [wakeTime, setWakeTime] = useState(profile.wakeTimeHabitual || '07:00');
  const [sleepTime, setSleepTime] = useState(profile.sleepTimeHabitual || '23:00');
  const [preferredWorkoutTime, setPreferredWorkoutTime] = useState(
    profile.preferredWorkoutTime || ''
  );
  const [weightUnit, setWeightUnit] = useState<WeightUnit>(profile.weightUnit);
  const [volumeUnit, setVolumeUnit] = useState<VolumeUnit>(profile.volumeUnit);
  const [waterGoal, setWaterGoal] = useState(String(profile.dailyWaterGoalMl));
  const [caloriesGoal, setCaloriesGoal] = useState(
    profile.dailyCaloriesGoalKcal !== undefined ? String(profile.dailyCaloriesGoalKcal) : ''
  );
  const [proteinGoal, setProteinGoal] = useState(
    profile.dailyProteinGoalG !== undefined ? String(profile.dailyProteinGoalG) : ''
  );
  const [mealsGoalCount, setMealsGoalCount] = useState(
    profile.dailyMealsGoalCount !== undefined ? String(profile.dailyMealsGoalCount) : '3'
  );
  const [sleepGoalHours, setSleepGoalHours] = useState(
    profile.dailySleepGoalHours !== undefined ? String(profile.dailySleepGoalHours) : '8'
  );
  const [weeklyWorkoutGoalDays, setWeeklyWorkoutGoalDays] = useState(
    profile.weeklyWorkoutGoalDays !== undefined ? String(profile.weeklyWorkoutGoalDays) : ''
  );
  const [goals, setGoals] = useState<string[]>(profile.goals);
  const [trackedHabits, setTrackedHabits] = useState<HabitDomain[]>(profile.trackedHabits);
  const [restrictionsText, setRestrictionsText] = useState(
    profile.dietaryRestrictions.join(', ')
  );
  const [foodPreferencesText, setFoodPreferencesText] = useState(
    profile.foodPreferences.join(', ')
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
  const [acidaIntensity, setAcidaIntensity] = useState<AcidaIntensity>(
    preferences.acidaIntensity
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
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    preferences.notificationsEnabled
  );
  const [quietHoursStart, setQuietHoursStart] = useState(preferences.quietHoursStart);
  const [quietHoursEnd, setQuietHoursEnd] = useState(preferences.quietHoursEnd);
  const [proactiveDailyLimit, setProactiveDailyLimit] = useState(
    String(preferences.proactiveDailyLimit)
  );
  const [habitReminders, setHabitReminders] = useState<HabitRemindersConfig>(
    preferences.habitReminders
  );
  const [habitColors, setHabitColors] = useState<HabitColorsConfig>(
    preferences.habitColors || DEFAULT_HABIT_COLORS
  );
  const [notificationsPausedUntil, setNotificationsPausedUntil] = useState(
    preferences.notificationsPausedUntil || ''
  );
  const [localPendingSync, setLocalPendingSync] = useState(() => hasPendingLocalUserSync(uid));
  const [browserPermission, setBrowserPermission] = useState(() =>
    getBrowserNotificationPermission()
  );
  const [requestingPermission, setRequestingPermission] = useState(false);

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
    setTargetWeightKg(
      profile.targetWeightKg !== undefined ? String(profile.targetWeightKg) : ''
    );
    setBiologicalSex(profile.biologicalSex);
    setTimezone(profile.timezone);
    setWorkRoutine(profile.workRoutine);
    setWakeTime(profile.wakeTimeHabitual || '07:00');
    setSleepTime(profile.sleepTimeHabitual || '23:00');
    setPreferredWorkoutTime(profile.preferredWorkoutTime || '');
    setWeightUnit(profile.weightUnit);
    setVolumeUnit(profile.volumeUnit);
    setWaterGoal(String(profile.dailyWaterGoalMl));
    setCaloriesGoal(
      profile.dailyCaloriesGoalKcal !== undefined ? String(profile.dailyCaloriesGoalKcal) : ''
    );
    setProteinGoal(
      profile.dailyProteinGoalG !== undefined ? String(profile.dailyProteinGoalG) : ''
    );
    setMealsGoalCount(
      profile.dailyMealsGoalCount !== undefined ? String(profile.dailyMealsGoalCount) : '3'
    );
    setSleepGoalHours(
      profile.dailySleepGoalHours !== undefined ? String(profile.dailySleepGoalHours) : '8'
    );
    setWeeklyWorkoutGoalDays(
      profile.weeklyWorkoutGoalDays !== undefined ? String(profile.weeklyWorkoutGoalDays) : ''
    );
    setGoals(profile.goals);
    setTrackedHabits(profile.trackedHabits);
    setRestrictionsText(profile.dietaryRestrictions.join(', '));
    setFoodPreferencesText(profile.foodPreferences.join(', '));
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
    setAcidaIntensity(preferences.acidaIntensity);
    setMotivationalFrequency(preferences.motivationalFrequency);
    setAllowProfanity(preferences.allowProfanity);
    setUseEmojis(preferences.useEmojis);
    setResponseLength(preferences.responseLength);
    setEncouragementStyle(preferences.encouragementStyle);
    setAvoidedTopicsText(preferences.avoidedTopics.join(', '));
    setThemeMode(preferences.themeMode);
    setProactiveOnOpen(preferences.proactiveOnOpen);
    setNotificationsEnabled(preferences.notificationsEnabled);
    setQuietHoursStart(preferences.quietHoursStart);
    setQuietHoursEnd(preferences.quietHoursEnd);
    setProactiveDailyLimit(String(preferences.proactiveDailyLimit));
    setHabitReminders(preferences.habitReminders);
    setHabitColors(preferences.habitColors || DEFAULT_HABIT_COLORS);
    setNotificationsPausedUntil(preferences.notificationsPausedUntil || '');
    setLocalPendingSync(hasPendingLocalUserSync(uid));
  }, [uid, account, profile, healthProfile, preferences]);

  const toggleGoal = (goalId: string) => {
    setGoals((prev) =>
      prev.includes(goalId)
        ? prev.filter((item) => item !== goalId)
        : prev.length < LIMITS.GOALS_MAX
          ? [...prev, goalId]
          : prev
    );
  };

  const toggleTrackedHabit = (habitId: HabitDomain) => {
    setTrackedHabits((prev) =>
      prev.includes(habitId) ? prev.filter((item) => item !== habitId) : [...prev, habitId]
    );
  };

  const toggleHabitReminder = (habitId: HabitDomain) => {
    setHabitReminders((prev) => ({
      ...prev,
      [habitId]: !prev[habitId],
    }));
  };

  const applyPausePresetDays = (days: number) => {
    const target = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    setNotificationsPausedUntil(target.toISOString().slice(0, 16));
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSection('profile');
    setStatusMessage(null);
    try {
      const saveResult = await saveUserProfile(uid, {
        nickname,
        age: age ? Number(age) : undefined,
        heightCm: heightCm ? Number(heightCm) : undefined,
        currentWeightKg: currentWeightKg ? Number(currentWeightKg) : undefined,
        targetWeightKg: targetWeightKg ? Number(targetWeightKg) : undefined,
        biologicalSex,
        timezone,
        goals,
        trackedHabits,
        workRoutine,
        wakeTimeHabitual: wakeTime || undefined,
        sleepTimeHabitual: sleepTime || undefined,
        preferredWorkoutTime: preferredWorkoutTime || undefined,
        weightUnit,
        volumeUnit,
        dailyWaterGoalMl: Number(waterGoal) || 2000,
        dailyCaloriesGoalKcal: caloriesGoal ? Number(caloriesGoal) : undefined,
        dailyProteinGoalG: proteinGoal ? Number(proteinGoal) : undefined,
        dailyMealsGoalCount: mealsGoalCount ? Number(mealsGoalCount) : undefined,
        dailySleepGoalHours: sleepGoalHours ? Number(sleepGoalHours) : undefined,
        weeklyWorkoutGoalDays:
          weeklyWorkoutGoalDays !== '' ? Number(weeklyWorkoutGoalDays) : undefined,
        dietaryRestrictions: parseCommaList(restrictionsText, LIMITS.RESTRICTIONS_MAX),
        foodPreferences: parseCommaList(foodPreferencesText, LIMITS.RESTRICTIONS_MAX),
        allergies: parseCommaList(allergiesText, LIMITS.RESTRICTIONS_MAX),
      });
      await onUpdated();
      setLocalPendingSync(saveResult.syncStatus === 'local_pending_rules' || hasPendingLocalUserSync(uid));
      setStatusMessage({
        type: 'success',
        text:
          saveResult.syncStatus === 'local_pending_rules'
            ? 'Perfil e metas salvos neste dispositivo (sincronização com Firebase aguarda publicação das novas regras).'
            : 'Perfil, metas e rotina atualizados.',
      });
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
      const parsedLimit = Number(proactiveDailyLimit);
      const saveResult = await saveUserPreferences(uid, {
        personality,
        provocationIntensity: mapAcidaIntensityToLevel(acidaIntensity),
        acidaIntensity,
        motivationalFrequency,
        allowProfanity,
        useEmojis,
        responseLength,
        encouragementStyle,
        avoidedTopics: parseCommaList(avoidedTopicsText, LIMITS.AVOIDED_TOPICS_MAX),
        themeMode,
        proactiveOnOpen,
        notificationsEnabled,
        quietHoursStart,
        quietHoursEnd,
        proactiveDailyLimit: Number.isNaN(parsedLimit) ? 2 : parsedLimit,
        habitReminders,
        habitColors,
        notificationsPausedUntil: notificationsPausedUntil.trim() || undefined,
      });
      onThemeChange(themeMode);
      await onUpdated();
      setLocalPendingSync(saveResult.syncStatus === 'local_pending_rules' || hasPendingLocalUserSync(uid));
      setStatusMessage({
        type: 'success',
        text:
          saveResult.syncStatus === 'local_pending_rules'
            ? 'Cores do arco-íris, estilo e tema salvos neste dispositivo (aguardando novas regras no Firebase).'
            : 'Cores do arco-íris, estilo e comunicação atualizados.',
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

      {localPendingSync && (
        <div
          role="status"
          className="rounded-2xl border border-[#B892D6]/50 bg-[#F3ECF8] dark:bg-[#261630] px-4 py-3 flex items-start gap-3 text-xs"
        >
          <CloudOff
            className="w-4 h-4 text-[#5B2358] dark:text-[#C9A7E8] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p className="text-[#23112B] dark:text-[#F6EFF9] leading-relaxed">
            Algumas preferências novas (como cores do arco-íris e metas extras) estão guardadas localmente neste navegador até que as regras atualizadas do Firestore sejam publicadas no Firebase.
          </p>
        </div>
      )}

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
          className="rounded-3xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-4 sm:p-8 space-y-6"
        >
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="w-5 h-5 text-[#B3465F] dark:text-[#D96B84]" aria-hidden="true" />
            <h3 className="font-display text-xl font-semibold">Medidas, metas, rotina e fuso</h3>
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
              <span className="block font-medium">Fuso horário</span>
              <select
                value={
                  BRAZIL_TIMEZONE_OPTIONS.some((opt) => opt.id === timezone) ? timezone : '__custom__'
                }
                onChange={(e) => {
                  if (e.target.value !== '__custom__') {
                    setTimezone(e.target.value);
                  }
                }}
                className={inputClass}
              >
                {BRAZIL_TIMEZONE_OPTIONS.map((tz) => (
                  <option key={tz.id} value={tz.id}>
                    {tz.label}
                  </option>
                ))}
                {!BRAZIL_TIMEZONE_OPTIONS.some((opt) => opt.id === timezone) && (
                  <option value="__custom__">Personalizado ({timezone})</option>
                )}
              </select>
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="block font-medium">Identificador IANA (editável)</span>
              <input
                type="text"
                required
                maxLength={LIMITS.TIMEZONE_MAX}
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                placeholder="Ex: America/Recife"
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
              <span className="block font-medium">Peso atual ({weightUnit})</span>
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
              <span className="block font-medium">Peso alvo ({weightUnit})</span>
              <input
                type="number"
                step="0.1"
                min={LIMITS.WEIGHT_MIN_KG}
                max={LIMITS.WEIGHT_MAX_KG}
                value={targetWeightKg}
                onChange={(e) => setTargetWeightKg(e.target.value)}
                placeholder="Opcional"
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
              <span className="block font-medium">Horário habitual de treino</span>
              <input
                type="time"
                value={preferredWorkoutTime}
                onChange={(e) => setPreferredWorkoutTime(e.target.value)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="block font-medium">Unidade de peso</span>
              <select
                value={weightUnit}
                onChange={(e) => setWeightUnit(e.target.value as WeightUnit)}
                className={inputClass}
              >
                <option value="kg">Quilogramas (kg)</option>
                <option value="lb">Libras (lb)</option>
              </select>
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="block font-medium">Unidade de líquidos</span>
              <select
                value={volumeUnit}
                onChange={(e) => setVolumeUnit(e.target.value as VolumeUnit)}
                className={inputClass}
              >
                <option value="ml">Mililitros (ml)</option>
                <option value="l">Litros (L)</option>
              </select>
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

            <label className="space-y-1.5 text-sm">
              <span className="block font-medium">Meta de calorias (kcal/dia)</span>
              <input
                type="number"
                min={LIMITS.CALORIES_GOAL_MIN}
                max={LIMITS.CALORIES_GOAL_MAX}
                step={50}
                value={caloriesGoal}
                onChange={(e) => setCaloriesGoal(e.target.value)}
                placeholder="Opcional"
                className={`${inputClass} font-mono tabular-nums`}
              />
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="block font-medium">Meta de proteína (g/dia)</span>
              <input
                type="number"
                min={LIMITS.PROTEIN_GOAL_MIN}
                max={LIMITS.PROTEIN_GOAL_MAX}
                step={5}
                value={proteinGoal}
                onChange={(e) => setProteinGoal(e.target.value)}
                placeholder="Opcional"
                className={`${inputClass} font-mono tabular-nums`}
              />
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="block font-medium">Treinos por semana</span>
              <input
                type="number"
                min={LIMITS.WORKOUT_DAYS_MIN}
                max={LIMITS.WORKOUT_DAYS_MAX}
                value={weeklyWorkoutGoalDays}
                onChange={(e) => setWeeklyWorkoutGoalDays(e.target.value)}
                placeholder="0 a 7 dias"
                className={`${inputClass} font-mono tabular-nums`}
              />
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="block font-medium">Refeições por dia (arco-íris)</span>
              <input
                type="number"
                min={LIMITS.MEALS_GOAL_MIN}
                max={LIMITS.MEALS_GOAL_MAX}
                value={mealsGoalCount}
                onChange={(e) => setMealsGoalCount(e.target.value)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="block font-medium">Meta de sono (horas/noite)</span>
              <input
                type="number"
                step="0.5"
                min={LIMITS.SLEEP_GOAL_MIN_HOURS}
                max={LIMITS.SLEEP_GOAL_MAX_HOURS}
                value={sleepGoalHours}
                onChange={(e) => setSleepGoalHours(e.target.value)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </label>
          </div>

          <div className="space-y-2.5">
            <p className="text-sm font-medium">Hábitos a acompanhar</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {HABIT_DOMAIN_OPTIONS.map((habit) => {
                const checked = trackedHabits.includes(habit.id);
                return (
                  <button
                    key={habit.id}
                    type="button"
                    onClick={() => toggleTrackedHabit(habit.id)}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-left text-xs font-medium transition-colors cursor-pointer ${
                      checked
                        ? 'bg-[#F3ECF8] dark:bg-[#261630] border-[#5B2358] dark:border-[#C9A7E8] text-[#5B2358] dark:text-[#F6EFF9]'
                        : 'bg-[#FAF7FB] dark:bg-[#120A17] border-[#E6DAEE] dark:border-[#3A2447] text-[#64506F] dark:text-[#B79FC9]'
                    }`}
                  >
                    {habit.label}
                  </button>
                );
              })}
            </div>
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="space-y-1.5 text-sm">
              <span className="block font-medium">Preferências alimentares</span>
              <input
                type="text"
                value={foodPreferencesText}
                onChange={(e) => setFoodPreferencesText(e.target.value)}
                placeholder="Ex: comida caseira, café sem açúcar"
                className={inputClass}
              />
            </label>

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

      {/* Panel 2: MONA Personality, Proactive Communication & Visual Theme */}
      {sectionTab === 'estilo' && (
        <form
          onSubmit={(e) => void handleSavePreferences(e)}
          className="rounded-3xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-4 sm:p-8 space-y-6"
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
                    className={`text-left rounded-2xl p-4 border transition-colors cursor-pointer space-y-1 min-w-0 ${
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
            <h4 className="text-sm font-semibold">Intensidade da Ácida</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(['leve', 'moderada', 'forte'] as AcidaIntensity[]).map((level) => {
                const selected = acidaIntensity === level;
                const info = ACIDA_INTENSITY_DESCRIPTIONS[level];
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setAcidaIntensity(level)}
                    className={`text-left rounded-2xl p-3.5 border transition-colors cursor-pointer space-y-1 ${
                      selected
                        ? 'bg-[#FAF0F3] dark:bg-[#2B1522] border-[#B3465F] dark:border-[#D96B84]'
                        : 'bg-[#FAF7FB] dark:bg-[#120A17] border-[#E6DAEE] dark:border-[#3A2447] hover:border-[#B892D6]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold">{info.label}</span>
                      {selected && (
                        <Check className="w-4 h-4 text-[#B3465F] dark:text-[#D96B84] shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-[#64506F] dark:text-[#B79FC9] leading-snug">
                      {info.summary}
                    </p>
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

          <div className="space-y-3 pt-2 border-t border-[#E6DAEE] dark:border-[#3A2447]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-[#B3465F] dark:text-[#D96B84]" aria-hidden="true" />
                <h4 className="text-sm font-semibold">Arco-íris: cores por hábito</h4>
              </div>
              <button
                type="button"
                onClick={() => setHabitColors(DEFAULT_HABIT_COLORS)}
                className="text-xs font-medium text-[#5B2358] dark:text-[#C9A7E8] hover:underline cursor-pointer"
              >
                Restaurar cores padrão
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {HABIT_DOMAIN_OPTIONS.map((habit) => {
                const currentHex = habitColors[habit.id];
                return (
                  <div
                    key={habit.id}
                    className="rounded-2xl border border-[#E6DAEE] dark:border-[#3A2447] bg-[#FAF7FB] dark:bg-[#120A17] p-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-5 h-5 rounded-full border border-black/10 shrink-0"
                        style={{ backgroundColor: currentHex }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">{habit.label}</p>
                        <p className="text-[11px] font-mono uppercase text-[#64506F] dark:text-[#B79FC9]">
                          {currentHex}
                        </p>
                      </div>
                    </div>

                    <label className="cursor-pointer shrink-0">
                      <span className="sr-only">Escolher cor para {habit.label}</span>
                      <input
                        type="color"
                        value={currentHex}
                        onChange={(e) =>
                          setHabitColors((prev) => ({
                            ...prev,
                            [habit.id]: e.target.value.toUpperCase(),
                          }))
                        }
                        className="w-10 h-9 rounded-lg border border-[#E6DAEE] dark:border-[#3A2447] bg-transparent cursor-pointer"
                      />
                    </label>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-4 pt-2 border-t border-[#E6DAEE] dark:border-[#3A2447]">
            <h4 className="text-sm font-semibold">Comunicação proativa e silêncio</h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <label className="space-y-1.5 text-sm">
                <span className="block font-medium">Limite diário de mensagens proativas</span>
                <input
                  type="number"
                  required
                  min={LIMITS.PROACTIVE_LIMIT_MIN}
                  max={LIMITS.PROACTIVE_LIMIT_MAX}
                  value={proactiveDailyLimit}
                  onChange={(e) => setProactiveDailyLimit(e.target.value)}
                  className={`${inputClass} font-mono tabular-nums`}
                />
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
                <span className="block font-medium">Silêncio até</span>
                <input
                  type="time"
                  value={quietHoursEnd}
                  onChange={(e) => setQuietHoursEnd(e.target.value)}
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </label>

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

            <div className="space-y-2">
              <p className="text-sm font-medium">Lembretes por hábito</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                {HABIT_DOMAIN_OPTIONS.map((habit) => (
                  <label
                    key={habit.id}
                    className="flex items-center gap-2.5 rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] bg-[#FAF7FB] dark:bg-[#120A17] px-3 py-2.5 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={habitReminders[habit.id]}
                      onChange={() => toggleHabitReminder(habit.id)}
                      className="h-4 w-4 accent-[#5B2358] shrink-0"
                    />
                    <span className="font-medium">{habit.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-[#E6DAEE] dark:border-[#3A2447] bg-[#FAF7FB] dark:bg-[#120A17] p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <p className="text-sm font-medium">Pausar notificações por período</p>
                  <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">
                    {notificationsPausedUntil
                      ? `Pausadas até ${notificationsPausedUntil.replace('T', ' ')}.`
                      : 'Sem pausa ativa no momento.'}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setNotificationsPausedUntil('')}
                    className="px-2.5 py-1.5 rounded-lg border border-[#E6DAEE] dark:border-[#3A2447] bg-white dark:bg-[#1C1024] text-xs font-medium cursor-pointer"
                  >
                    Sem pausa
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPausePresetDays(1)}
                    className="px-2.5 py-1.5 rounded-lg border border-[#E6DAEE] dark:border-[#3A2447] bg-white dark:bg-[#1C1024] text-xs font-medium cursor-pointer"
                  >
                    24 horas
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPausePresetDays(3)}
                    className="px-2.5 py-1.5 rounded-lg border border-[#E6DAEE] dark:border-[#3A2447] bg-white dark:bg-[#1C1024] text-xs font-medium cursor-pointer"
                  >
                    3 dias
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPausePresetDays(7)}
                    className="px-2.5 py-1.5 rounded-lg border border-[#E6DAEE] dark:border-[#3A2447] bg-white dark:bg-[#1C1024] text-xs font-medium cursor-pointer"
                  >
                    7 dias
                  </button>
                </div>
              </div>

              <label className="block space-y-1 text-xs">
                <span className="text-[#64506F] dark:text-[#B79FC9]">
                  Ou defina data e horário exatos do fim da pausa
                </span>
                <input
                  type="datetime-local"
                  value={notificationsPausedUntil.slice(0, 16)}
                  onChange={(e) => setNotificationsPausedUntil(e.target.value)}
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </label>
            </div>

            {(() => {
              const pushReady = isPushArchitectureReady();
              return (
                <div className="rounded-2xl border border-[#E6DAEE] dark:border-[#3A2447] bg-[#FAF7FB] dark:bg-[#120A17] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Bell className="w-4 h-4 text-[#5B2358] dark:text-[#C9A7E8] shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="space-y-0.5 text-xs">
                      <p className="font-semibold text-[#23112B] dark:text-[#F6EFF9]">
                        Notificações deste navegador:{' '}
                        {browserPermission === 'granted'
                          ? 'Permitidas'
                          : browserPermission === 'denied'
                            ? 'Bloqueadas no navegador'
                            : browserPermission === 'unsupported'
                              ? 'Não suportadas aqui'
                              : 'Aguardando permissão'}
                      </p>
                      <p className="text-[#64506F] dark:text-[#B79FC9]">
                        Lembretes locais respeitam silêncio e limite diário.{' '}
                        {pushReady.fcmConfiguredInClient
                          ? 'Push FCM pronto.'
                          : 'Push remoto com servidor fechado (FCM) será ligado quando o Cloudflare Worker existir.'}
                      </p>
                    </div>
                  </div>

                  {browserPermission === 'default' && (
                    <button
                      type="button"
                      disabled={requestingPermission}
                      onClick={() => {
                        setRequestingPermission(true);
                        void requestBrowserNotificationPermission(uid, timezone)
                          .then((next) => setBrowserPermission(next))
                          .finally(() => setRequestingPermission(false));
                      }}
                      className="min-h-[38px] px-3.5 rounded-xl bg-[#5B2358] text-white text-xs font-semibold whitespace-nowrap self-start sm:self-center cursor-pointer"
                    >
                      {requestingPermission ? 'Solicitando...' : 'Permitir neste navegador'}
                    </button>
                  )}
                </div>
              );
            })()}
          </div>

          <div className="flex flex-wrap gap-6 text-sm">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={notificationsEnabled}
                onChange={(e) => setNotificationsEnabled(e.target.checked)}
                className="h-5 w-5 accent-[#5B2358]"
              />
              <span>Notificações e proatividade ativadas</span>
            </label>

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
            {savingSection === 'prefs' ? 'Salvando...' : 'Salvar estilo e comunicação'}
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
