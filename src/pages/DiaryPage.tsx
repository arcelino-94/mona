import { Apple, ArrowUpRight, Droplets, Dumbbell, MoonStar } from 'lucide-react';
import React from 'react';
import type { MonaTab, UserDataBundle } from '../types/mona';
import { calculateSleepWindowHours } from '../utils/healthMetrics';

interface DiaryPageProps {
  bundle: UserDataBundle;
  onNavigate: (tab: MonaTab) => void;
}

export const DiaryPage: React.FC<DiaryPageProps> = ({ bundle, onNavigate }) => {
  const { profile } = bundle;
  const sleepHours = calculateSleepWindowHours(
    profile.wakeTimeHabitual,
    profile.sleepTimeHabitual
  );

  const tracks = [
    {
      title: 'Alimentação',
      metric: '0 kcal · 0 g prot',
      sub:
        profile.dietaryRestrictions.length + profile.allergies.length > 0
          ? `${profile.dietaryRestrictions.length} restrições · ${profile.allergies.length} alergias`
          : 'Sem restrições informadas',
      icon: Apple,
    },
    {
      title: 'Atividade Física',
      metric: '0 min',
      sub: 'Nenhum treino registrado hoje',
      icon: Dumbbell,
    },
    {
      title: 'Hidratação',
      metric: `0 / ${profile.dailyWaterGoalMl} ml`,
      sub: 'Meta diária pronta',
      icon: Droplets,
    },
    {
      title: 'Sono e Humor',
      metric: sleepHours !== null ? `Alvo ${sleepHours}h` : 'Sem horário',
      sub:
        profile.sleepTimeHabitual && profile.wakeTimeHabitual
          ? `${profile.sleepTimeHabitual} às ${profile.wakeTimeHabitual}`
          : 'Defina seus horários no Perfil',
      icon: MoonStar,
    },
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#64506F] dark:text-[#B79FC9]">
            Linha do tempo de hoje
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

      {/* 4 Clean Daily Track Cards */}
      <section aria-label="Registros do dia" className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {tracks.map((track) => {
          const Icon = track.icon;
          return (
            <article
              key={track.title}
              className="rounded-3xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-5 sm:p-6 flex flex-col justify-between gap-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-2xl bg-[#F3ECF8] dark:bg-[#261630] flex items-center justify-center text-[#5B2358] dark:text-[#C9A7E8] shrink-0">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-base font-semibold">{track.title}</h3>
                    <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">{track.sub}</p>
                  </div>
                </div>

                <span className="font-mono text-sm font-medium tabular-nums text-[#23112B] dark:text-[#F6EFF9] shrink-0">
                  {track.metric}
                </span>
              </div>

              {/* Clean Empty Slot Visual */}
              <div className="h-14 rounded-2xl border border-dashed border-[#E6DAEE] dark:border-[#3A2447] bg-[#FAF7FB] dark:bg-[#120A17] flex items-center justify-center px-4 text-xs text-[#64506F] dark:text-[#B79FC9]">
                Nenhum registro lançado hoje
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
};
