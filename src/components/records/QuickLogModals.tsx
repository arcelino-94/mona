import { Camera, Droplets, Dumbbell, Loader2, MoonStar, Smile, Utensils, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { getDateAndTimeInTimezone } from '../../services/conversation.service';
import { logEvent } from '../../services/events.service';
import {
  createActivityLog,
  createHydrationLog,
  createMoodLog,
  createSleepLog,
} from '../../services/records.service';
import {
  analyzeMealFromPhoto,
  analyzeMealFromText,
  confirmAndSaveSmartMeal,
} from '../../services/smart-intake.service';
import type {
  ActivityCategory,
  ActivityIntensity,
  BeverageType,
  SmartMealDraft,
  UserProfile,
} from '../../types/mona';
import type { QuickActionKind } from '../../utils/hashNavigation';
import { sanitizeText } from '../../utils/validation';
import { MealConfirmationCard } from './MealConfirmationCard';

export async function logQuickWater250(uid: string, timezone: string): Promise<void> {
  const { dateKey, timeHHMM } = getDateAndTimeInTimezone(timezone);
  await createHydrationLog(uid, {
    dateKey,
    timeHHMM,
    amountMl: 250,
    beverageType: 'water',
    inputMethod: 'manual',
    notes: '',
  });
  try {
    await logEvent(uid, {
      type: 'record_logged',
      source: 'diary',
      dateKey,
      summary: 'Hidratação rápida: +250 ml',
    });
  } catch {
    // Non-blocking
  }
}

interface QuickLogModalsProps {
  uid: string;
  profile: UserProfile;
  activeAction: QuickActionKind | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}

const ACTION_TITLES: Record<QuickActionKind, { title: string; icon: React.ComponentType<{ className?: string }> }> = {
  nutrition_text: { title: 'Registrar refeição por texto', icon: Utensils },
  nutrition_photo: { title: 'Analisar foto do prato', icon: Camera },
  hydration: { title: 'Registrar hidratação', icon: Droplets },
  activity: { title: 'Registrar treino ou movimento', icon: Dumbbell },
  sleep: { title: 'Registrar sono', icon: MoonStar },
  mood: { title: 'Registrar humor e energia', icon: Smile },
};

export const QuickLogModals: React.FC<QuickLogModalsProps> = ({
  uid,
  profile,
  activeAction,
  onClose,
  onSaved,
}) => {
  const { dateKey, timeHHMM } = getDateAndTimeInTimezone(profile.timezone);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Smart meal states
  const [mealText, setMealText] = useState('');
  const [photoHint, setPhotoHint] = useState('');
  const [mealDraft, setMealDraft] = useState<SmartMealDraft | null>(null);

  // Hydration states
  const [waterMl, setWaterMl] = useState('250');
  const [beverageType, setBeverageType] = useState<BeverageType>('water');

  // Activity states
  const [activityName, setActivityName] = useState('');
  const [activityCategory, setActivityCategory] = useState<ActivityCategory>('strength');
  const [durationMinutes, setDurationMinutes] = useState('40');
  const [intensity, setIntensity] = useState<ActivityIntensity>('moderate');

  // Sleep states
  const [bedTime, setBedTime] = useState(profile.sleepTimeHabitual || '23:00');
  const [wakeTime, setWakeTime] = useState(profile.wakeTimeHabitual || '07:00');
  const [sleepQuality, setSleepQuality] = useState<1 | 2 | 3 | 4 | 5>(4);

  // Mood states
  const [moodScore, setMoodScore] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [energyScore, setEnergyScore] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [moodNotes, setMoodNotes] = useState('');

  useEffect(() => {
    setError(null);
    setMealDraft(null);
    setMealText('');
    setPhotoHint('');
    setWaterMl('250');
    setActivityName('');
    setBedTime(profile.sleepTimeHabitual || '23:00');
    setWakeTime(profile.wakeTimeHabitual || '07:00');
    setMoodNotes('');
  }, [activeAction, profile.sleepTimeHabitual, profile.wakeTimeHabitual]);

  if (!activeAction) return null;

  const meta = ACTION_TITLES[activeAction];
  const HeaderIcon = meta.icon;

  const inputClass =
    'w-full min-h-[44px] rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] bg-[#FAF7FB] dark:bg-[#120A17] px-3.5 py-2 text-sm text-[#23112B] dark:text-[#F6EFF9] focus:outline-none focus:border-[#5B2358] dark:focus:border-[#C9A7E8]';

  const handleAnalyzeTextMeal = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const draft = await analyzeMealFromText({
        text: mealText,
        timezone: profile.timezone,
      });
      setMealDraft(draft);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível analisar a refeição.');
    } finally {
      setBusy(false);
    }
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const draft = await analyzeMealFromPhoto({
        file,
        textHint: photoHint,
        timezone: profile.timezone,
      });
      setMealDraft(draft);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível analisar a foto do prato.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmMeal = async (finalDraft: SmartMealDraft) => {
    setBusy(true);
    setError(null);
    try {
      await confirmAndSaveSmartMeal(uid, finalDraft);
      onSaved(`Refeição "${finalDraft.summary}" salva no Diário.`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar refeição.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveHydration = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const amount = Math.round(Number(waterMl) || 0);
      await createHydrationLog(uid, {
        dateKey,
        timeHHMM,
        amountMl: amount,
        beverageType,
        inputMethod: 'manual',
        notes: '',
      });
      try {
        await logEvent(uid, {
          type: 'record_logged',
          source: 'diary',
          dateKey,
          summary: `Hidratação: +${amount} ml`,
        });
      } catch {
        // Non-blocking
      }
      onSaved(`+${amount} ml registrados na hidratação.`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Informe uma quantidade válida em ml.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const minutes = Math.round(Number(durationMinutes) || 0);
      const cleanName = sanitizeText(activityName, 100) || 'Treino do dia';
      await createActivityLog(uid, {
        dateKey,
        timeHHMM,
        activityName: cleanName,
        category: activityCategory,
        durationMinutes: minutes,
        intensity,
        isEstimate: false,
        inputMethod: 'manual',
        notes: '',
      });
      try {
        await logEvent(uid, {
          type: 'record_logged',
          source: 'diary',
          dateKey,
          summary: `Atividade: ${cleanName} (${minutes} min)`,
        });
      } catch {
        // Non-blocking
      }
      onSaved(`${cleanName} (${minutes} min) salvo no Diário.`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verifique os dados da atividade.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSleep = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const [bh, bm] = bedTime.split(':').map(Number);
      const [wh, wm] = wakeTime.split(':').map(Number);
      const bedMin = bh * 60 + bm;
      const wakeMin = wh * 60 + wm;
      const duration = wakeMin >= bedMin ? wakeMin - bedMin : 24 * 60 - bedMin + wakeMin;

      await createSleepLog(uid, {
        dateKey,
        bedTime,
        wakeTime,
        durationMinutes: duration,
        quality: sleepQuality,
        inputMethod: 'manual',
        notes: '',
      });
      try {
        await logEvent(uid, {
          type: 'record_logged',
          source: 'diary',
          dateKey,
          summary: `Sono registrado: ${Math.round((duration / 60) * 10) / 10}h`,
        });
      } catch {
        // Non-blocking
      }
      onSaved(`Sono registrado (${Math.round((duration / 60) * 10) / 10}h).`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verifique os horários de sono.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveMood = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await createMoodLog(uid, {
        dateKey,
        timeHHMM,
        moodScore,
        energyScore,
        tags: [],
        inputMethod: 'manual',
        notes: sanitizeText(moodNotes, 600),
      });
      try {
        await logEvent(uid, {
          type: 'record_logged',
          source: 'diary',
          dateKey,
          summary: `Humor registrado: ${moodScore}/5`,
        });
      } catch {
        // Non-blocking
      }
      onSaved(`Humor ${moodScore}/5 salvo no Diário.`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar humor.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={meta.title}
      className="fixed inset-0 z-50 bg-[#120A17]/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
    >
      <div className="w-full sm:max-w-xl rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-5 sm:p-6 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#F3ECF8] dark:bg-[#261630] flex items-center justify-center text-[#5B2358] dark:text-[#C9A7E8] shrink-0">
              <HeaderIcon className="w-4 h-4" aria-hidden="true" />
            </span>
            <h3 className="font-display text-xl font-semibold text-[#23112B] dark:text-[#F6EFF9]">
              {meta.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] text-[#64506F] dark:text-[#B79FC9] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {(activeAction === 'nutrition_text' || activeAction === 'nutrition_photo') && (
          <div className="space-y-4">
            {!mealDraft ? (
              activeAction === 'nutrition_text' ? (
                <form onSubmit={(e) => void handleAnalyzeTextMeal(e)} className="space-y-4">
                  <label className="block space-y-1.5 text-sm">
                    <span className="font-medium">O que você comeu ou bebeu?</span>
                    <textarea
                      rows={3}
                      required
                      value={mealText}
                      onChange={(e) => setMealText(e.target.value)}
                      placeholder="Ex: comi dois ovos, cuscuz e café sem açúcar"
                      className="w-full rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] bg-[#FAF7FB] dark:bg-[#120A17] px-3.5 py-2.5 text-sm"
                    />
                  </label>
                  <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">
                    A MONA separa os alimentos, calcula calorias e macros pela tabela TACO e só salva após sua confirmação.
                  </p>
                  <button
                    type="submit"
                    disabled={busy || mealText.trim().length === 0}
                    className="w-full min-h-[44px] rounded-xl bg-[#B3465F] hover:bg-[#9C3A51] dark:bg-[#D96B84] dark:text-[#19091B] text-white text-sm font-semibold disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {busy && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                    <span>{busy ? 'Calculando TACO...' : 'Analisar refeição'}</span>
                  </button>
                </form>
              ) : (
                <div className="space-y-4">
                  <label className="block space-y-1.5 text-sm">
                    <span className="font-medium">Observação rápida (opcional)</span>
                    <input
                      type="text"
                      value={photoHint}
                      onChange={(e) => setPhotoHint(e.target.value)}
                      placeholder="Ex: prato feito no almoço, arroz e feijão por baixo"
                      className={inputClass}
                    />
                  </label>

                  <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#B892D6] dark:border-[#4B3161] bg-[#FAF7FB] dark:bg-[#120A17] p-6 text-center cursor-pointer">
                    <Camera className="w-7 h-7 text-[#5B2358] dark:text-[#C9A7E8]" aria-hidden="true" />
                    <span className="text-sm font-semibold text-[#23112B] dark:text-[#F6EFF9]">
                      {busy ? 'Analisando foto do prato...' : 'Escolher foto ou abrir câmera'}
                    </span>
                    <span className="text-xs text-[#64506F] dark:text-[#B79FC9]">
                      A foto é usada apenas na hora da análise e nunca fica salva no aplicativo.
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      disabled={busy}
                      onChange={(e) => void handlePhotoSelect(e)}
                      className="sr-only"
                    />
                  </label>
                </div>
              )
            ) : (
              <MealConfirmationCard
                draft={mealDraft}
                saving={busy}
                onConfirm={handleConfirmMeal}
                onCancel={() => setMealDraft(null)}
              />
            )}
          </div>
        )}

        {activeAction === 'hydration' && (
          <form onSubmit={(e) => void handleSaveHydration(e)} className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              {[200, 250, 500].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setWaterMl(String(preset))}
                  className={`min-h-[44px] rounded-xl border text-xs font-mono font-semibold cursor-pointer ${
                    waterMl === String(preset)
                      ? 'bg-[#5B2358] text-white border-[#5B2358] dark:bg-[#D96B84] dark:text-[#19091B]'
                      : 'bg-[#FAF7FB] dark:bg-[#120A17] border-[#E6DAEE] dark:border-[#3A2447]'
                  }`}
                >
                  +{preset} ml
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1.5 text-sm">
                <span className="block font-medium">Quantidade (ml)</span>
                <input
                  type="number"
                  min={10}
                  max={5000}
                  required
                  value={waterMl}
                  onChange={(e) => setWaterMl(e.target.value)}
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </label>

              <label className="space-y-1.5 text-sm">
                <span className="block font-medium">Bebida</span>
                <select
                  value={beverageType}
                  onChange={(e) => setBeverageType(e.target.value as BeverageType)}
                  className={inputClass}
                >
                  <option value="water">Água</option>
                  <option value="tea">Chá sem açúcar</option>
                  <option value="coffee">Café</option>
                  <option value="electrolyte">Isotônico / eletrólito</option>
                  <option value="other">Outro líquido</option>
                </select>
              </label>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[44px] rounded-xl bg-[#B3465F] hover:bg-[#9C3A51] dark:bg-[#D96B84] dark:text-[#19091B] text-white text-sm font-semibold cursor-pointer"
            >
              {busy ? 'Salvando...' : 'Salvar hidratação'}
            </button>
          </form>
        )}

        {activeAction === 'activity' && (
          <form onSubmit={(e) => void handleSaveActivity(e)} className="space-y-4">
            <label className="block space-y-1.5 text-sm">
              <span className="font-medium">Atividade realizada</span>
              <input
                type="text"
                required
                maxLength={100}
                value={activityName}
                onChange={(e) => setActivityName(e.target.value)}
                placeholder="Ex: Caminhada, musculação, corrida"
                className={inputClass}
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="space-y-1.5 text-sm">
                <span className="block font-medium">Tipo</span>
                <select
                  value={activityCategory}
                  onChange={(e) => setActivityCategory(e.target.value as ActivityCategory)}
                  className={inputClass}
                >
                  <option value="strength">Força / Musculação</option>
                  <option value="walk">Caminhada</option>
                  <option value="cardio">Cardio / Corrida</option>
                  <option value="mobility">Alongamento / Yoga</option>
                  <option value="sports">Esporte</option>
                  <option value="other">Outro</option>
                </select>
              </label>

              <label className="space-y-1.5 text-sm">
                <span className="block font-medium">Duração (min)</span>
                <input
                  type="number"
                  min={1}
                  max={1440}
                  required
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </label>

              <label className="space-y-1.5 text-sm">
                <span className="block font-medium">Intensidade</span>
                <select
                  value={intensity}
                  onChange={(e) => setIntensity(e.target.value as ActivityIntensity)}
                  className={inputClass}
                >
                  <option value="light">Leve</option>
                  <option value="moderate">Moderada</option>
                  <option value="vigorous">Intensa</option>
                </select>
              </label>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[44px] rounded-xl bg-[#B3465F] hover:bg-[#9C3A51] dark:bg-[#D96B84] dark:text-[#19091B] text-white text-sm font-semibold cursor-pointer"
            >
              {busy ? 'Salvando...' : 'Salvar treino'}
            </button>
          </form>
        )}

        {activeAction === 'sleep' && (
          <form onSubmit={(e) => void handleSaveSleep(e)} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1.5 text-sm">
                <span className="block font-medium">Hora que deitou</span>
                <input
                  type="time"
                  required
                  value={bedTime}
                  onChange={(e) => setBedTime(e.target.value)}
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </label>

              <label className="space-y-1.5 text-sm">
                <span className="block font-medium">Hora que acordou</span>
                <input
                  type="time"
                  required
                  value={wakeTime}
                  onChange={(e) => setWakeTime(e.target.value)}
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </label>
            </div>

            <div className="space-y-1.5 text-sm">
              <span className="block font-medium">Qualidade do sono (1 a 5)</span>
              <div className="grid grid-cols-5 gap-2">
                {([1, 2, 3, 4, 5] as const).map((score) => (
                  <button
                    key={score}
                    type="button"
                    onClick={() => setSleepQuality(score)}
                    className={`min-h-[44px] rounded-xl border font-mono text-sm font-semibold cursor-pointer ${
                      sleepQuality === score
                        ? 'bg-[#5B2358] text-white border-[#5B2358] dark:bg-[#D96B84] dark:text-[#19091B]'
                        : 'bg-[#FAF7FB] dark:bg-[#120A17] border-[#E6DAEE] dark:border-[#3A2447]'
                    }`}
                  >
                    {score}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[44px] rounded-xl bg-[#B3465F] hover:bg-[#9C3A51] dark:bg-[#D96B84] dark:text-[#19091B] text-white text-sm font-semibold cursor-pointer"
            >
              {busy ? 'Salvando...' : 'Salvar sono'}
            </button>
          </form>
        )}

        {activeAction === 'mood' && (
          <form onSubmit={(e) => void handleSaveMood(e)} className="space-y-4">
            <div className="space-y-1.5 text-sm">
              <span className="block font-medium">Como está seu humor hoje?</span>
              <div className="grid grid-cols-5 gap-2">
                {(
                  [
                    { score: 1, label: 'Pesado' },
                    { score: 2, label: 'Baixo' },
                    { score: 3, label: 'Neutro' },
                    { score: 4, label: 'Bem' },
                    { score: 5, label: 'Ótimo' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.score}
                    type="button"
                    onClick={() => setMoodScore(item.score)}
                    className={`min-h-[48px] px-1 py-2 rounded-xl border text-center cursor-pointer ${
                      moodScore === item.score
                        ? 'bg-[#5B2358] text-white border-[#5B2358] dark:bg-[#D96B84] dark:text-[#19091B]'
                        : 'bg-[#FAF7FB] dark:bg-[#120A17] border-[#E6DAEE] dark:border-[#3A2447]'
                    }`}
                  >
                    <div className="font-mono text-sm font-bold">{item.score}</div>
                    <div className="text-[10px] leading-tight">{item.label}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 text-sm">
              <span className="block font-medium">Energia física (1 a 5)</span>
              <div className="grid grid-cols-5 gap-2">
                {([1, 2, 3, 4, 5] as const).map((score) => (
                  <button
                    key={score}
                    type="button"
                    onClick={() => setEnergyScore(score)}
                    className={`min-h-[42px] rounded-xl border font-mono text-sm font-semibold cursor-pointer ${
                      energyScore === score
                        ? 'bg-[#5B2358] text-white border-[#5B2358] dark:bg-[#D96B84] dark:text-[#19091B]'
                        : 'bg-[#FAF7FB] dark:bg-[#120A17] border-[#E6DAEE] dark:border-[#3A2447]'
                    }`}
                  >
                    {score}
                  </button>
                ))}
              </div>
            </div>

            <label className="block space-y-1.5 text-sm">
              <span className="font-medium">Nota rápida (opcional)</span>
              <input
                type="text"
                maxLength={240}
                value={moodNotes}
                onChange={(e) => setMoodNotes(e.target.value)}
                placeholder="Ex: acordei com boa disposição"
                className={inputClass}
              />
            </label>

            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[44px] rounded-xl bg-[#B3465F] hover:bg-[#9C3A51] dark:bg-[#D96B84] dark:text-[#19091B] text-white text-sm font-semibold cursor-pointer"
            >
              {busy ? 'Salvando...' : 'Salvar humor'}
            </button>
          </form>
        )}

        {error && (
          <p role="alert" className="text-xs text-[#B3465F] dark:text-[#D96B84]">
            {error}
          </p>
        )}
      </div>
    </div>
  );
};
