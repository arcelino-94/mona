import { BookOpen } from 'lucide-react';
import React from 'react';
import type { MonaTab, UserDataBundle } from '../types/mona';

interface DiaryPageProps {
  bundle: UserDataBundle;
  onNavigate: (tab: MonaTab) => void;
}

const PLANNED_MODULES = [
  {
    title: 'Alimentação',
    detail: 'Registro por texto, voz ou análise efêmera de foto com base nutricional TACO.',
  },
  {
    title: 'Exercícios',
    detail: 'Atividades, duração, intensidade e estimativa energética sem dupla contagem.',
  },
  {
    title: 'Sono e Hidratação',
    detail: 'Horários de descanso, qualidade percebida e acompanhamento diário de água.',
  },
  {
    title: 'Humor, Bem-estar e Hábitos',
    detail: 'Relatos de disposição e acompanhamento de metas diárias sem julgamentos.',
  },
];

export const DiaryPage: React.FC<DiaryPageProps> = ({ bundle, onNavigate }) => {
  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-6 sm:p-8 space-y-4">
        <div className="w-10 h-10 rounded-2xl bg-[#F3ECF8] dark:bg-[#261630] flex items-center justify-center text-[#5B2358] dark:text-[#C9A7E8]">
          <BookOpen className="w-5 h-5" aria-hidden="true" />
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-semibold">
          Diário cronológico vazio
        </h2>
        <p className="text-sm text-[#64506F] dark:text-[#B79FC9] max-w-2xl leading-relaxed">
          Nenhum registro fictício é exibido aqui. Na Fase 1 (Fundação), você prepara seu perfil e suas restrições alimentares ({bundle.profile.dietaryRestrictions.length} restrições e {bundle.profile.allergies.length} alergias informadas até agora). Os registros diários serão habilitados após a aprovação das próximas fases.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('perfil')}
          className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-xl bg-[#5B2358] text-white text-sm font-medium hover:bg-[#491B46] transition-colors cursor-pointer"
        >
          Revisar rotina e restrições no Perfil
        </button>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {PLANNED_MODULES.map((mod) => (
          <div
            key={mod.title}
            className="rounded-2xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-5 space-y-1.5"
          >
            <h3 className="text-base font-semibold">{mod.title}</h3>
            <p className="text-sm text-[#64506F] dark:text-[#B79FC9] leading-relaxed">
              {mod.detail}
            </p>
          </div>
        ))}
      </section>
    </div>
  );
};
