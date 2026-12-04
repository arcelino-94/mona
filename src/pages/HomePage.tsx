import { ArrowRight, BookOpen, ShieldCheck, SlidersHorizontal, TrendingUp } from 'lucide-react';
import React from 'react';
import {
  GOAL_OPTIONS,
  PERSONALITY_CATALOG,
  type MonaTab,
  type UserDataBundle,
} from '../types/mona';

interface HomePageProps {
  bundle: UserDataBundle;
  onNavigate: (tab: MonaTab) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ bundle, onNavigate }) => {
  const { account, profile, healthProfile, preferences } = bundle;
  const activePersonality =
    PERSONALITY_CATALOG.find((p) => p.id === preferences.personality) || PERSONALITY_CATALOG[1];

  const goalLabels = profile.goals.map(
    (g) => GOAL_OPTIONS.find((opt) => opt.id === g)?.label || g
  );

  const profileCompletedFields = [
    profile.nickname ? 1 : 0,
    profile.age ? 1 : 0,
    profile.heightCm ? 1 : 0,
    profile.currentWeightKg ? 1 : 0,
    profile.goals.length > 0 ? 1 : 0,
  ].reduce((acc, n) => acc + n, 0);

  return (
    <div className="space-y-8">
      {/* Primary Hero Anchor */}
      <section className="rounded-3xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-3 max-w-2xl">
          <p className="text-xs font-medium text-[#64506F] dark:text-[#B79FC9]">
            Início · Personalidade ativa: {activePersonality.label} · Fase 1 (Fundação)
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight [text-wrap:balance]">
            Olá, {profile.nickname}.
          </h2>
          <p className="text-sm sm:text-base text-[#64506F] dark:text-[#B79FC9] leading-relaxed dark:tracking-[0.01em]">
            Sua conta e estrutura de privacidade estão ativas no Cloud Firestore. Nesta primeira fase de fundação, você já pode ajustar seu perfil, metas, consentimentos LGPD e estilo da MONA com salvamento real na nuvem.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('perfil')}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#B3465F] hover:bg-[#9C3A51] dark:bg-[#D96B84] dark:hover:bg-[#E07C93] text-white dark:text-[#19091B] text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>Completar perfil</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('mona')}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] bg-[#FAF7FB] dark:bg-[#261630] text-sm font-medium hover:border-[#B892D6] transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>Explorar estilo da MONA</span>
          </button>
        </div>
      </section>

      {/* Real Configured State Strip (No Mock Data) */}
      <section aria-label="Resumo real configurado" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-5 space-y-1.5">
          <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">Meta diária de água</p>
          <p className="font-mono text-2xl font-medium tabular-nums text-[#23112B] dark:text-[#F6EFF9]">
            {profile.dailyWaterGoalMl} ml
          </p>
          <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">Configurada no seu perfil</p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-5 space-y-1.5">
          <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">Dados do perfil</p>
          <p className="font-mono text-2xl font-medium tabular-nums text-[#23112B] dark:text-[#F6EFF9]">
            {profileCompletedFields}/5
          </p>
          <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">Campos básicos preenchidos</p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-5 space-y-1.5">
          <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">Peso atual informado</p>
          <p className="font-mono text-2xl font-medium tabular-nums text-[#23112B] dark:text-[#F6EFF9]">
            {profile.currentWeightKg !== undefined ? `${profile.currentWeightKg} kg` : 'Não informado'}
          </p>
          <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">Editável na aba Perfil</p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-5 space-y-1.5">
          <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">Dados sensíveis de saúde</p>
          <p className="text-lg font-semibold text-[#23112B] dark:text-[#F6EFF9]">
            {account.healthDataConsentAccepted ? 'Autorizados' : 'Não autorizados'}
          </p>
          <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">
            Uso em IA: {healthProfile.allowAiContext ? 'permitido' : 'bloqueado'}
          </p>
        </div>
      </section>

      {/* Two-Column Split: Goals & Foundation Transparency */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <div className="rounded-2xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-xl font-semibold">Objetivos selecionados</h3>
              <SlidersHorizontal className="w-4 h-4 text-[#5B2358] dark:text-[#C9A7E8]" aria-hidden="true" />
            </div>
            {goalLabels.length > 0 ? (
              <ul className="space-y-2 text-sm text-[#64506F] dark:text-[#B79FC9]">
                {goalLabels.map((label) => (
                  <li key={label} className="py-1.5 border-b border-[#E6DAEE] dark:border-[#3A2447] last:border-b-0 text-[#23112B] dark:text-[#F6EFF9]">
                    {label}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[#64506F] dark:text-[#B79FC9]">
                Nenhum objetivo selecionado ainda. Escolha seus focos na aba Perfil.
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('perfil')}
            className="self-start text-xs font-semibold text-[#C25970] dark:text-[#D96B84] hover:underline cursor-pointer"
          >
            Ajustar objetivos e rotina
          </button>
        </div>

        <div className="rounded-2xl bg-[#F3ECF8] dark:bg-[#261630] border border-[#E6DAEE] dark:border-[#3A2447] p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-xl font-semibold">Módulos em construção</h3>
              <ShieldCheck className="w-4 h-4 text-[#C25970] dark:text-[#D96B84]" aria-hidden="true" />
            </div>
            <p className="text-sm text-[#64506F] dark:text-[#B79FC9] leading-relaxed">
              Não exibimos números simulados. Os indicadores de calorias, macronutrientes, sono, atividades e gráficos de evolução aparecerão aqui com base nos seus registros reais após as próximas etapas aprovadas.
            </p>
          </div>

          <div className="flex flex-wrap gap-4 text-xs font-medium">
            <button
              type="button"
              onClick={() => onNavigate('diario')}
              className="inline-flex items-center gap-1.5 text-[#5B2358] dark:text-[#E8D6F5] hover:underline cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Ver estado do Diário</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('evolucao')}
              className="inline-flex items-center gap-1.5 text-[#5B2358] dark:text-[#E8D6F5] hover:underline cursor-pointer"
            >
              <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Ver estado da Evolução</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
