import { ArrowRight, Compass, ExternalLink, Moon, ShieldCheck, Sun } from 'lucide-react';
import React, { useState } from 'react';
import { HowItWorksModal, MonaLogoMark, MonaPillarsGraphic } from '../mona/MonaIdentity';
import { PWAInstallButton } from '../pwa/PWAInstallButton';

interface LoginScreenProps {
  signingIn: boolean;
  authError: string | null;
  onLoginPopup: () => Promise<void>;
  onLoginRedirect: () => Promise<void>;
  onClearError: () => void;
  onToggleTheme: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  signingIn,
  authError,
  onLoginPopup,
  onLoginRedirect,
  onClearError,
  onToggleTheme,
}) => {
  const [showHowItWorks, setShowHowItWorks] = useState(false);

  return (
    <div className="min-h-screen bg-[#FAF7FB] text-[#23112B] dark:bg-[#120A17] dark:text-[#F6EFF9] flex flex-col">
      <header className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 sm:py-5 flex items-center justify-between gap-2 sm:gap-6">
        <MonaLogoMark />

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowHowItWorks(true)}
            aria-label="Como funciona"
            title="Como funciona"
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-[44px] min-w-[40px] sm:min-w-0 px-2.5 sm:px-4 py-2 rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] bg-white dark:bg-[#1C1024] text-sm font-medium text-[#23112B] dark:text-[#F6EFF9] hover:border-[#B892D6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Compass className="w-4 h-4 text-[#B3465F] dark:text-[#D96B84] shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Como funciona</span>
          </button>

          <PWAInstallButton compact />

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Alternar tema claro ou escuro"
            title="Alternar tema claro ou escuro"
            className="min-h-[40px] min-w-[40px] sm:min-h-[44px] sm:min-w-[44px] flex items-center justify-center rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] bg-white dark:bg-[#1C1024] text-[#5B2358] dark:text-[#E8D6F5] hover:border-[#B892D6] transition-colors cursor-pointer shrink-0"
          >
            <Sun className="w-4 h-4 hidden dark:block" aria-hidden="true" />
            <Moon className="w-4 h-4 block dark:hidden" aria-hidden="true" />
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 md:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-12 items-center">
        <section className="lg:col-span-7 space-y-6 min-w-0">
          <p className="text-xs font-medium text-[#64506F] dark:text-[#B79FC9]">
            Monitoramento Organizado de Nutrição e Atividade
          </p>

          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.1] text-[#23112B] dark:text-[#F6EFF9] [text-wrap:balance]">
            Seu ritmo, sua voz, seu cuidado diário.
          </h1>

          <p className="text-base text-[#64506F] dark:text-[#B79FC9] max-w-lg leading-relaxed dark:tracking-[0.01em]">
            Nutrição, atividade, hidratação e sono reunidos em um painel visual leve e com personalidade.
          </p>

          <p className="text-xs sm:text-sm text-[#64506F] dark:text-[#B79FC9] max-w-lg leading-relaxed">
            A interface de conversa da MONA já está pronta no painel; a conexão com a assistente (backend seguro) é a próxima ativação.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              disabled={signingIn}
              onClick={() => void onLoginPopup()}
              className="inline-flex items-center justify-center gap-2.5 min-h-[48px] px-6 py-3 rounded-xl bg-[#B3465F] hover:bg-[#9C3A51] dark:bg-[#D96B84] dark:hover:bg-[#E07C93] disabled:opacity-60 text-white dark:text-[#19091B] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{signingIn ? 'Conectando...' : 'Entrar com Google'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              disabled={signingIn}
              onClick={() => void onLoginRedirect()}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] bg-white dark:bg-[#1C1024] hover:border-[#B892D6] disabled:opacity-60 text-sm font-medium text-[#23112B] dark:text-[#F6EFF9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ExternalLink className="w-4 h-4 text-[#5B2358] dark:text-[#C9A7E8]" aria-hidden="true" />
              <span>Usar redirecionamento</span>
            </button>
          </div>

          {authError && (
            <div
              role="alert"
              className="rounded-xl border border-[#C25970]/40 bg-[#C25970]/10 p-4 text-sm text-[#23112B] dark:text-[#F6EFF9] flex items-start justify-between gap-4 max-w-xl"
            >
              <p className="leading-relaxed">{authError}</p>
              <button
                type="button"
                onClick={onClearError}
                className="text-xs font-semibold text-[#B3465F] dark:text-[#D96B84] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Fechar
              </button>
            </div>
          )}
        </section>

        <aside className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-4 sm:p-7 space-y-5 min-w-0">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-display text-xl font-semibold">Os quatro pilares</h2>
              <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">
                Um sistema pensado para leitura rápida
              </p>
            </div>
            <span className="w-10 h-10 rounded-2xl bg-[#F3ECF8] dark:bg-[#261630] flex items-center justify-center text-[#5B2358] dark:text-[#C9A7E8] shrink-0">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </span>
          </div>

          <MonaPillarsGraphic />

          <div className="pt-2 border-t border-[#E6DAEE] dark:border-[#3A2447] flex items-center justify-between gap-3 text-xs text-[#64506F] dark:text-[#B79FC9]">
            <span>Conta isolada e privada</span>
            <button
              type="button"
              onClick={() => setShowHowItWorks(true)}
              className="font-semibold text-[#B3465F] dark:text-[#D96B84] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Como funciona
            </button>
          </div>
        </aside>
      </main>

      <HowItWorksModal
        open={showHowItWorks}
        onClose={() => setShowHowItWorks(false)}
        onStartLogin={() => void onLoginPopup()}
      />
    </div>
  );
};
