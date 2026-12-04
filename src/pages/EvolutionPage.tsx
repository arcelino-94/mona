import { TrendingUp } from 'lucide-react';
import React from 'react';
import type { MonaTab, UserDataBundle } from '../types/mona';

interface EvolutionPageProps {
  bundle: UserDataBundle;
  onNavigate: (tab: MonaTab) => void;
}

export const EvolutionPage: React.FC<EvolutionPageProps> = ({ bundle, onNavigate }) => {
  const { profile } = bundle;

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-6 sm:p-8 space-y-4">
        <div className="w-10 h-10 rounded-2xl bg-[#F3ECF8] dark:bg-[#261630] flex items-center justify-center text-[#C25970] dark:text-[#D96B84]">
          <TrendingUp className="w-5 h-5" aria-hidden="true" />
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-semibold">
          Evolução aguardando histórico real
        </h2>
        <p className="text-sm text-[#64506F] dark:text-[#B79FC9] max-w-2xl leading-relaxed">
          Gráficos longitudinais e relatórios só serão gerados a partir de registros reais persistidos no Firestore. Não exibimos séries simuladas ou tendências artificiais.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div className="rounded-2xl bg-[#FAF7FB] dark:bg-[#261630] border border-[#E6DAEE] dark:border-[#3A2447] p-4">
            <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">Peso base cadastrado</p>
            <p className="font-mono text-lg font-medium tabular-nums mt-1">
              {profile.currentWeightKg !== undefined ? `${profile.currentWeightKg} kg` : '—'}
            </p>
          </div>
          <div className="rounded-2xl bg-[#FAF7FB] dark:bg-[#261630] border border-[#E6DAEE] dark:border-[#3A2447] p-4">
            <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">Altura cadastrada</p>
            <p className="font-mono text-lg font-medium tabular-nums mt-1">
              {profile.heightCm !== undefined ? `${profile.heightCm} cm` : '—'}
            </p>
          </div>
          <div className="rounded-2xl bg-[#FAF7FB] dark:bg-[#261630] border border-[#E6DAEE] dark:border-[#3A2447] p-4">
            <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">Meta hídrica</p>
            <p className="font-mono text-lg font-medium tabular-nums mt-1">
              {profile.dailyWaterGoalMl} ml/dia
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('perfil')}
          className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] text-sm font-medium hover:border-[#B892D6] transition-colors cursor-pointer"
        >
          Atualizar medidas iniciais no Perfil
        </button>
      </section>
    </div>
  );
};
