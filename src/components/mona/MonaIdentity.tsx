import {
  Activity,
  Apple,
  ArrowRight,
  CalendarCheck2,
  Eye,
  HeartPulse,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import React from 'react';

export interface MonaPillar {
  letter: 'M' | 'O' | 'N' | 'A';
  title: string;
  caption: string;
  iconClass: string;
  surfaceClass: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const MONA_PILLARS: MonaPillar[] = [
  {
    letter: 'M',
    title: 'Monitoramento',
    caption: 'Peso, sono, água e humor em leitura clara.',
    iconClass: 'text-[#5B2358] dark:text-[#E8D6F5]',
    surfaceClass: 'bg-[#F3ECF8] dark:bg-[#261630]',
    icon: Eye,
  },
  {
    letter: 'O',
    title: 'Organizado',
    caption: 'Rotina diária sem formulários cansativos.',
    iconClass: 'text-[#7D3C98] dark:text-[#C9A7E8]',
    surfaceClass: 'bg-[#F3ECF8] dark:bg-[#261630]',
    icon: CalendarCheck2,
  },
  {
    letter: 'N',
    title: 'Nutrição',
    caption: 'Calorias, proteínas, água e restrições.',
    iconClass: 'text-[#B3465F] dark:text-[#D96B84]',
    surfaceClass: 'bg-[#FAF0F3] dark:bg-[#2B1522]',
    icon: Apple,
  },
  {
    letter: 'A',
    title: 'Atividade',
    caption: 'Treinos, ritmo corporal e constância.',
    iconClass: 'text-[#5B2358] dark:text-[#C9A7E8]',
    surfaceClass: 'bg-[#F3ECF8] dark:bg-[#261630]',
    icon: Activity,
  },
];

export const MonaLogoMark: React.FC<{ size?: 'sm' | 'md' }> = ({ size = 'md' }) => {
  const letters = ['M', 'O', 'N', 'A'];
  return (
    <span className="inline-flex items-baseline gap-1 font-display font-semibold tracking-tight whitespace-nowrap shrink-0">
      {letters.map((char, index) => (
        <React.Fragment key={char}>
          <span
            className={`${
              size === 'sm' ? 'text-xl' : 'text-xl sm:text-2xl'
            } ${
              index === 2
                ? 'text-[#B3465F] dark:text-[#D96B84]'
                : 'text-[#5B2358] dark:text-[#E8D6F5]'
            }`}
          >
            {char}
          </span>
          {index < letters.length - 1 && (
            <span
              aria-hidden="true"
              className="text-xs font-sans text-[#B892D6] dark:text-[#7D579B] select-none"
            >
              ·
            </span>
          )}
        </React.Fragment>
      ))}
    </span>
  );
};

export const MonaPillarsGraphic: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
      {MONA_PILLARS.map((pillar) => {
        const Icon = pillar.icon;
        return (
          <div
            key={pillar.letter}
            className="h-full min-w-0 w-full max-w-full rounded-2xl bg-[#FAF7FB] dark:bg-[#120A17] border border-[#E6DAEE] dark:border-[#3A2447] p-3 sm:p-4 flex flex-col justify-start gap-2.5 sm:gap-3 overflow-hidden"
          >
            <div className="flex items-center justify-between gap-2 min-w-0 w-full">
              <span className="font-display text-xl sm:text-2xl font-semibold text-[#5B2358] dark:text-[#E8D6F5] leading-none shrink-0">
                {pillar.letter}
              </span>
              <span
                className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl ${pillar.surfaceClass} ${pillar.iconClass} flex items-center justify-center shrink-0`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
              </span>
            </div>
            <div className="min-w-0 w-full">
              <p className="text-[13px] sm:text-sm font-semibold text-[#23112B] dark:text-[#F6EFF9] leading-snug max-w-full break-words [overflow-wrap:anywhere]">
                {pillar.title}
              </p>
              {!compact && (
                <p className="text-xs text-[#64506F] dark:text-[#B79FC9] mt-1 leading-snug max-w-full break-words [overflow-wrap:anywhere]">
                  {pillar.caption}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

interface HowItWorksModalProps {
  open: boolean;
  onClose: () => void;
  onStartLogin?: () => void;
}

export const HowItWorksModal: React.FC<HowItWorksModalProps> = ({
  open,
  onClose,
  onStartLogin,
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="how-it-works-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#120A17]/60 backdrop-blur-xs p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl rounded-3xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-4 sm:p-8 space-y-6 my-auto">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <MonaLogoMark size="sm" />
            <h2
              id="how-it-works-title"
              className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#23112B] dark:text-[#F6EFF9]"
            >
              Como funciona
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar Como funciona"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] text-[#64506F] dark:text-[#B79FC9] hover:text-[#23112B] dark:hover:text-[#F6EFF9] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 4 M.O.N.A. Visual Pillars */}
        <MonaPillarsGraphic />

        {/* 3-Step Visual Journey */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#E6DAEE] dark:border-[#3A2447]">
          <div className="rounded-2xl bg-[#F3ECF8] dark:bg-[#261630] p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#5B2358] dark:text-[#E8D6F5]">
              <HeartPulse className="w-4 h-4 text-[#B3465F] dark:text-[#D96B84] shrink-0" aria-hidden="true" />
              <span className="font-mono tabular-nums">01</span>
            </div>
            <p className="text-sm font-semibold text-[#23112B] dark:text-[#F6EFF9]">
              Defina suas metas
            </p>
            <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">
              Peso, água, horários e foco.
            </p>
          </div>

          <div className="rounded-2xl bg-[#F3ECF8] dark:bg-[#261630] p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#5B2358] dark:text-[#E8D6F5]">
              <Sparkles className="w-4 h-4 text-[#B3465F] dark:text-[#D96B84] shrink-0" aria-hidden="true" />
              <span className="font-mono tabular-nums">02</span>
            </div>
            <p className="text-sm font-semibold text-[#23112B] dark:text-[#F6EFF9]">
              Escolha a voz
            </p>
            <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">
              Carinhosa, Amiga, Treinadora ou Ácida.
            </p>
          </div>

          <div className="rounded-2xl bg-[#F3ECF8] dark:bg-[#261630] p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#5B2358] dark:text-[#E8D6F5]">
              <SlidersHorizontal className="w-4 h-4 text-[#B3465F] dark:text-[#D96B84] shrink-0" aria-hidden="true" />
              <span className="font-mono tabular-nums">03</span>
            </div>
            <p className="text-sm font-semibold text-[#23112B] dark:text-[#F6EFF9]">
              Veja sua evolução
            </p>
            <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">
              Gráficos reais e diário leve.
            </p>
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
          <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">
            Dados privados associados exclusivamente à sua conta Google.
          </p>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] text-sm font-medium text-[#23112B] dark:text-[#F6EFF9] hover:border-[#B892D6] cursor-pointer whitespace-nowrap"
            >
              Fechar
            </button>

            {onStartLogin && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStartLogin();
                }}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#B3465F] hover:bg-[#9C3A51] dark:bg-[#D96B84] dark:hover:bg-[#E07C93] text-white dark:text-[#19091B] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Entrar com Google</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
