import { SlidersHorizontal, Sparkles } from 'lucide-react';
import React from 'react';
import {
  ActivityWeeklyChart,
  CaloriesProteinChart,
  HydrationGaugeChart,
  SleepMoodChart,
  WeightMeasuresChart,
} from '../components/charts/MonaDashboardCharts';
import { MONA_PILLARS } from '../components/mona/MonaIdentity';
import {
  GOAL_OPTIONS,
  PERSONALITY_CATALOG,
  type MonaTab,
  type UserDataBundle,
} from '../types/mona';
import { computeProfileCompleteness } from '../utils/healthMetrics';

interface HomePageProps {
  bundle: UserDataBundle;
  onNavigate: (tab: MonaTab) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ bundle, onNavigate }) => {
  const { profile, preferences } = bundle;
  const activePersonality =
    PERSONALITY_CATALOG.find((p) => p.id === preferences.personality) || PERSONALITY_CATALOG[1];

  const completeness = computeProfileCompleteness(profile);
  const topGoals = profile.goals
    .slice(0, 3)
    .map((g) => GOAL_OPTIONS.find((opt) => opt.id === g)?.label || g);

  return (
    <div className="space-y-6">
      {/* Compact Visual Hero Anchor */}
      <section className="rounded-3xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-2.5 max-w-xl">
          <div className="flex items-center gap-2 text-xs font-medium text-[#64506F] dark:text-[#B79FC9]">
            <span>Painel diário</span>
            <span aria-hidden="true">·</span>
            <span>Estilo {activePersonality.label}</span>
          </div>

          <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight [text-wrap:balance]">
            Olá, {profile.nickname}
          </h2>

          {topGoals.length > 0 && (
            <p className="text-xs sm:text-sm text-[#64506F] dark:text-[#B79FC9]">
              Foco: {topGoals.join(' · ')}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('diario')}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#B3465F] hover:bg-[#9C3A51] dark:bg-[#D96B84] dark:hover:bg-[#E07C93] text-white dark:text-[#19091B] text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>Abrir Diário</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('mona')}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] bg-[#FAF7FB] dark:bg-[#261630] text-sm font-medium hover:border-[#B892D6] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#5B2358] dark:text-[#C9A7E8]" aria-hidden="true" />
            <span>Estilo MONA</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('perfil')}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] bg-[#FAF7FB] dark:bg-[#261630] text-sm font-medium hover:border-[#B892D6] transition-colors whitespace-nowrap cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#5B2358] dark:text-[#C9A7E8]" aria-hidden="true" />
            <span className="font-mono tabular-nums">{completeness.percent}%</span>
          </button>
        </div>
      </section>

      {/* M.O.N.A. Four-Pillar Strip */}
      <section aria-label="Pilares M.O.N.A." className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        {MONA_PILLARS.map((pillar) => {
          const Icon = pillar.icon;
          const targetTab: MonaTab =
            pillar.letter === 'M'
              ? 'evolucao'
              : pillar.letter === 'O'
                ? 'perfil'
                : 'diario';
          return (
            <button
              key={pillar.letter}
              type="button"
              onClick={() => onNavigate(targetTab)}
              className="h-full min-w-0 w-full max-w-full text-left rounded-2xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] hover:border-[#B892D6] p-3 sm:p-4 flex flex-col sm:flex-row sm:items-start gap-2.5 sm:gap-3 transition-colors cursor-pointer overflow-hidden"
            >
              <span className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-[#F3ECF8] dark:bg-[#261630] flex items-center justify-center font-display text-lg font-semibold text-[#5B2358] dark:text-[#E8D6F5] shrink-0">
                {pillar.letter}
              </span>
              <div className="min-w-0 w-full">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Icon className="w-3.5 h-3.5 text-[#B3465F] dark:text-[#D96B84] shrink-0" aria-hidden="true" />
                  <p className="text-[13px] sm:text-sm font-semibold leading-snug max-w-full break-words [overflow-wrap:anywhere]">
                    {pillar.title}
                  </p>
                </div>
                <p className="text-[11px] sm:text-xs text-[#64506F] dark:text-[#B79FC9] mt-0.5 leading-snug max-w-full break-words [overflow-wrap:anywhere]">
                  {pillar.caption}
                </p>
              </div>
            </button>
          );
        })}
      </section>

      {/* Visual Dashboard Charts Grid (Real Data & Truthful Empty States) */}
      <section aria-label="Gráficos e indicadores" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <WeightMeasuresChart profile={profile} onNavigate={onNavigate} />
        <CaloriesProteinChart profile={profile} onNavigate={onNavigate} />
        <HydrationGaugeChart profile={profile} onNavigate={onNavigate} />
        <ActivityWeeklyChart profile={profile} onNavigate={onNavigate} />
        <div className="md:col-span-2 lg:col-span-2">
          <SleepMoodChart profile={profile} onNavigate={onNavigate} />
        </div>
      </section>
    </div>
  );
};
