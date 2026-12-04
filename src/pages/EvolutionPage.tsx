import { ArrowUpRight } from 'lucide-react';
import React from 'react';
import {
  ActivityWeeklyChart,
  WeightMeasuresChart,
} from '../components/charts/MonaDashboardCharts';
import type { MonaTab, UserDataBundle } from '../types/mona';
import type { DailyRecordsSnapshot } from '../utils/habitProgress';
import { calculateBmi, calculateSleepWindowHours } from '../utils/healthMetrics';

interface EvolutionPageProps {
  bundle: UserDataBundle;
  snapshot: DailyRecordsSnapshot;
  onNavigate: (tab: MonaTab) => void;
}

export const EvolutionPage: React.FC<EvolutionPageProps> = ({
  bundle,
  snapshot,
  onNavigate,
}) => {
  const { profile, preferences } = bundle;
  const effectiveWeight = snapshot.latestWeightKg ?? profile.currentWeightKg;
  const bmi = calculateBmi(effectiveWeight, profile.heightCm);
  const sleepHours =
    profile.dailySleepGoalHours ??
    calculateSleepWindowHours(profile.wakeTimeHabitual, profile.sleepTimeHabitual);

  const metrics = [
    {
      label: 'Peso atual',
      value: effectiveWeight !== undefined ? `${effectiveWeight} kg` : '—',
    },
    {
      label: 'Altura',
      value: profile.heightCm !== undefined ? `${profile.heightCm} cm` : '—',
    },
    {
      label: 'IMC calculado',
      value: bmi !== null ? String(bmi) : '—',
    },
    {
      label: 'Meta de sono',
      value: sleepHours !== null ? `${sleepHours}h` : '—',
    },
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#64506F] dark:text-[#B79FC9]">
            Histórico e referências
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold">
            Evolução corporal
          </h2>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('perfil')}
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-[#B3465F] hover:bg-[#9C3A51] dark:bg-[#D96B84] dark:hover:bg-[#E07C93] text-white dark:text-[#19091B] text-sm font-semibold transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          <span>Atualizar medidas</span>
          <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </section>

      <section aria-label="Medidas atuais" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map((item) => (
          <div
            key={item.label}
            className="rounded-2xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-5 space-y-1"
          >
            <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">{item.label}</p>
            <p className="font-mono text-2xl font-medium tabular-nums text-[#23112B] dark:text-[#F6EFF9]">
              {item.value}
            </p>
          </div>
        ))}
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <WeightMeasuresChart
          profile={profile}
          snapshot={snapshot}
          habitColors={preferences.habitColors}
          onNavigate={onNavigate}
        />
        <ActivityWeeklyChart
          profile={profile}
          snapshot={snapshot}
          habitColors={preferences.habitColors}
          onNavigate={onNavigate}
        />
      </section>
    </div>
  );
};
