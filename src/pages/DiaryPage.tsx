import {
  Apple,
  ArrowUpRight,
  Camera,
  Droplets,
  Dumbbell,
  MoonStar,
  Plus,
  Smile,
  Trash2,
  Utensils,
} from 'lucide-react';
import React from 'react';
import {
  deleteActivityLog,
  deleteHydrationLog,
  deleteMoodLog,
  deleteNutritionLog,
  deleteSleepLog,
} from '../services/records.service';
import type { MonaTab, UserDataBundle } from '../types/mona';
import type { DailyRecordsSnapshot } from '../utils/habitProgress';
import type { QuickActionKind } from '../utils/hashNavigation';
import { calculateSleepWindowHours } from '../utils/healthMetrics';

interface DiaryPageProps {
  uid: string;
  bundle: UserDataBundle;
  snapshot: DailyRecordsSnapshot;
  onNavigate: (tab: MonaTab) => void;
  onQuickAction: (action: QuickActionKind) => void;
  onQuickWater250: () => Promise<void>;
}

export const DiaryPage: React.FC<DiaryPageProps> = ({
  uid,
  bundle,
  snapshot,
  onNavigate,
  onQuickAction,
  onQuickWater250,
}) => {
  const { profile, preferences } = bundle;
  const sleepGoalHours =
    profile.dailySleepGoalHours ??
    calculateSleepWindowHours(profile.wakeTimeHabitual, profile.sleepTimeHabitual);
  const sleepHoursToday =
    snapshot.sleepMinutesToday > 0
      ? Math.round((snapshot.sleepMinutesToday / 60) * 10) / 10
      : null;

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#64506F] dark:text-[#B79FC9]">
            Linha do tempo de hoje · <span className="font-mono tabular-nums">{snapshot.dateKey}</span>
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold">
            Diário de {profile.nickname}
          </h2>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('perfil')}
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] bg-[#FAF7FB] dark:bg-[#261630] text-sm font-medium hover:border-[#B892D6] transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          <span>Ajustar metas e restrições</span>
          <ArrowUpRight className="w-4 h-4 text-[#B3465F] dark:text-[#D96B84]" aria-hidden="true" />
        </button>
      </section>

      {/* 4 Real-Data Track Cards */}
      <section aria-label="Registros do dia" className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* 1. Alimentação */}
        <article className="rounded-3xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shrink-0"
                style={{ backgroundColor: preferences.habitColors.nutrition }}
              >
                <Apple className="w-5 h-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-base font-semibold">Alimentação</h3>
                <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">
                  {snapshot.mealsTodayCount > 0
                    ? `${snapshot.mealsTodayCount} refeição(ões) · C ${snapshot.carbsTodayG}g · G ${snapshot.fatTodayG}g`
                    : profile.dietaryRestrictions.length + profile.allergies.length > 0
                      ? `${profile.dietaryRestrictions.length} restrições · ${profile.allergies.length} alergias`
                      : 'Cálculo pela tabela TACO'}
                </p>
              </div>
            </div>

            <span className="font-mono text-sm font-medium tabular-nums text-[#23112B] dark:text-[#F6EFF9] shrink-0">
              {snapshot.caloriesTodayKcal} kcal · {snapshot.proteinTodayG} g prot
            </span>
          </div>

          {snapshot.todayNutrition.length > 0 ? (
            <ul className="space-y-2">
              {snapshot.todayNutrition.map((item) => (
                <li
                  key={item.id}
                  className="rounded-2xl bg-[#FAF7FB] dark:bg-[#120A17] border border-[#E6DAEE] dark:border-[#3A2447] px-3.5 py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{item.summary}</p>
                    <p className="text-xs font-mono tabular-nums text-[#64506F] dark:text-[#B79FC9]">
                      {item.timeHHMM} · {item.estimatedCaloriesKcal ?? 0} kcal ·{' '}
                      {item.estimatedProteinG ?? 0}g prot
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void deleteNutritionLog(uid, item.id)}
                    aria-label={`Excluir ${item.summary}`}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-[#64506F] hover:text-[#B3465F] cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="h-14 rounded-2xl border border-dashed border-[#E6DAEE] dark:border-[#3A2447] bg-[#FAF7FB] dark:bg-[#120A17] flex items-center justify-center px-4 text-xs text-[#64506F] dark:text-[#B79FC9]">
              Nenhuma refeição lançada hoje
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => onQuickAction('nutrition_text')}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-[#B3465F] hover:bg-[#9C3A51] dark:bg-[#D96B84] dark:text-[#19091B] text-white text-xs font-semibold cursor-pointer"
            >
              <Utensils className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Descrever refeição</span>
            </button>
            <button
              type="button"
              onClick={() => onQuickAction('nutrition_photo')}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] bg-[#FAF7FB] dark:bg-[#261630] text-xs font-medium cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Foto do prato</span>
            </button>
          </div>
        </article>

        {/* 2. Hidratação */}
        <article className="rounded-3xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shrink-0"
                style={{ backgroundColor: preferences.habitColors.hydration }}
              >
                <Droplets className="w-5 h-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-base font-semibold">Hidratação</h3>
                <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">
                  {snapshot.todayHydration.length > 0
                    ? `${snapshot.todayHydration.length} registro(s) hoje`
                    : 'Meta diária pronta'}
                </p>
              </div>
            </div>

            <span className="font-mono text-sm font-medium tabular-nums text-[#23112B] dark:text-[#F6EFF9] shrink-0">
              {snapshot.waterTodayMl} / {profile.dailyWaterGoalMl} ml
            </span>
          </div>

          {snapshot.todayHydration.length > 0 ? (
            <ul className="space-y-2">
              {snapshot.todayHydration.map((item) => (
                <li
                  key={item.id}
                  className="rounded-2xl bg-[#FAF7FB] dark:bg-[#120A17] border border-[#E6DAEE] dark:border-[#3A2447] px-3.5 py-2.5 flex items-center justify-between gap-2"
                >
                  <p className="text-xs font-mono tabular-nums">
                    {item.timeHHMM} · +{item.amountMl} ml ({item.beverageType})
                  </p>
                  <button
                    type="button"
                    onClick={() => void deleteHydrationLog(uid, item.id)}
                    aria-label="Excluir registro de água"
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-[#64506F] hover:text-[#B3465F] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="h-14 rounded-2xl border border-dashed border-[#E6DAEE] dark:border-[#3A2447] bg-[#FAF7FB] dark:bg-[#120A17] flex items-center justify-center px-4 text-xs text-[#64506F] dark:text-[#B79FC9]">
              Nenhum líquido lançado hoje
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => void onQuickWater250()}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-[#5B2358] hover:bg-[#491B46] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>+250 ml rápido</span>
            </button>
            <button
              type="button"
              onClick={() => onQuickAction('hydration')}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] bg-[#FAF7FB] dark:bg-[#261630] text-xs font-medium cursor-pointer"
            >
              <Droplets className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Outra quantidade</span>
            </button>
          </div>
        </article>

        {/* 3. Atividade Física */}
        <article className="rounded-3xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shrink-0"
                style={{ backgroundColor: preferences.habitColors.activity }}
              >
                <Dumbbell className="w-5 h-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-base font-semibold">Atividade Física</h3>
                <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">
                  {snapshot.weeklyActivityMinutesTotal > 0
                    ? `${snapshot.weeklyActivityMinutesTotal} min na semana`
                    : 'Nenhum treino registrado hoje'}
                </p>
              </div>
            </div>

            <span className="font-mono text-sm font-medium tabular-nums text-[#23112B] dark:text-[#F6EFF9] shrink-0">
              {snapshot.activityMinutesToday} min hoje
            </span>
          </div>

          {snapshot.todayActivity.length > 0 ? (
            <ul className="space-y-2">
              {snapshot.todayActivity.map((item) => (
                <li
                  key={item.id}
                  className="rounded-2xl bg-[#FAF7FB] dark:bg-[#120A17] border border-[#E6DAEE] dark:border-[#3A2447] px-3.5 py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{item.activityName}</p>
                    <p className="text-xs font-mono tabular-nums text-[#64506F] dark:text-[#B79FC9]">
                      {item.timeHHMM} · {item.durationMinutes} min · {item.intensity}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void deleteActivityLog(uid, item.id)}
                    aria-label={`Excluir ${item.activityName}`}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-[#64506F] hover:text-[#B3465F] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="h-14 rounded-2xl border border-dashed border-[#E6DAEE] dark:border-[#3A2447] bg-[#FAF7FB] dark:bg-[#120A17] flex items-center justify-center px-4 text-xs text-[#64506F] dark:text-[#B79FC9]">
              Nenhum treino lançado hoje
            </div>
          )}

          <div className="pt-1">
            <button
              type="button"
              onClick={() => onQuickAction('activity')}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] bg-[#FAF7FB] dark:bg-[#261630] text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Registrar treino</span>
            </button>
          </div>
        </article>

        {/* 4. Sono e Humor */}
        <article className="rounded-3xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shrink-0"
                style={{ backgroundColor: preferences.habitColors.sleep }}
              >
                <MoonStar className="w-5 h-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-base font-semibold">Sono e Humor</h3>
                <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">
                  {sleepGoalHours !== null
                    ? `Meta ${sleepGoalHours}h`
                    : 'Defina horários no Perfil'}
                  {snapshot.latestMoodScore ? ` · Humor ${snapshot.latestMoodScore}/5` : ''}
                </p>
              </div>
            </div>

            <span className="font-mono text-sm font-medium tabular-nums text-[#23112B] dark:text-[#F6EFF9] shrink-0">
              {sleepHoursToday !== null ? `${sleepHoursToday}h` : '—'}
            </span>
          </div>

          {snapshot.todaySleep.length > 0 || snapshot.todayMood.length > 0 ? (
            <ul className="space-y-2">
              {snapshot.todaySleep.map((item) => (
                <li
                  key={item.id}
                  className="rounded-2xl bg-[#FAF7FB] dark:bg-[#120A17] border border-[#E6DAEE] dark:border-[#3A2447] px-3.5 py-2.5 flex items-center justify-between gap-2"
                >
                  <p className="text-xs font-mono tabular-nums">
                    Sono {item.bedTime}–{item.wakeTime} ·{' '}
                    {Math.round((item.durationMinutes / 60) * 10) / 10}h · Q{item.quality}/5
                  </p>
                  <button
                    type="button"
                    onClick={() => void deleteSleepLog(uid, item.id)}
                    aria-label="Excluir registro de sono"
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-[#64506F] hover:text-[#B3465F] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
              {snapshot.todayMood.map((item) => (
                <li
                  key={item.id}
                  className="rounded-2xl bg-[#FAF7FB] dark:bg-[#120A17] border border-[#E6DAEE] dark:border-[#3A2447] px-3.5 py-2.5 flex items-center justify-between gap-2"
                >
                  <p className="text-xs">
                    <span className="font-mono tabular-nums">
                      {item.timeHHMM} · Humor {item.moodScore}/5
                      {item.energyScore ? ` · Energia ${item.energyScore}/5` : ''}
                    </span>
                    {item.notes ? ` — ${item.notes}` : ''}
                  </p>
                  <button
                    type="button"
                    onClick={() => void deleteMoodLog(uid, item.id)}
                    aria-label="Excluir registro de humor"
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-[#64506F] hover:text-[#B3465F] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="h-14 rounded-2xl border border-dashed border-[#E6DAEE] dark:border-[#3A2447] bg-[#FAF7FB] dark:bg-[#120A17] flex items-center justify-center px-4 text-xs text-[#64506F] dark:text-[#B79FC9]">
              Nenhum registro de sono ou humor hoje
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => onQuickAction('sleep')}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] bg-[#FAF7FB] dark:bg-[#261630] text-xs font-semibold cursor-pointer"
            >
              <MoonStar className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Registrar sono</span>
            </button>
            <button
              type="button"
              onClick={() => onQuickAction('mood')}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] bg-[#FAF7FB] dark:bg-[#261630] text-xs font-semibold cursor-pointer"
            >
              <Smile className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Registrar humor</span>
            </button>
          </div>
        </article>
      </section>
    </div>
  );
};
