import { ArrowRight, ExternalLink, Moon, ShieldCheck, Sun } from 'lucide-react';
import React from 'react';
import { PWAInstallButton } from '../pwa/PWAInstallButton';

interface LoginScreenProps {
  signingIn: boolean;
  authError: string | null;
  connectionStatus: 'checking' | 'online' | 'offline';
  onLoginPopup: () => Promise<void>;
  onLoginRedirect: () => Promise<void>;
  onClearError: () => void;
  onToggleTheme: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  signingIn,
  authError,
  connectionStatus,
  onLoginPopup,
  onLoginRedirect,
  onClearError,
  onToggleTheme,
}) => {
  return (
    <div className="min-h-screen bg-[#FAF7FB] text-[#23112B] dark:bg-[#120A17] dark:text-[#F6EFF9] flex flex-col">
      <header className="w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between gap-8">
        <span className="font-display text-2xl font-semibold tracking-tight text-[#5B2358] dark:text-[#E8D6F5] whitespace-nowrap shrink-0">
          MONA
        </span>

        <div className="flex items-center gap-3 shrink-0">
          <PWAInstallButton compact />
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Alternar tema claro ou escuro"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] bg-white dark:bg-[#1C1024] text-[#5B2358] dark:text-[#E8D6F5] hover:border-[#B892D6] transition-colors cursor-pointer"
          >
            <Sun className="w-4 h-4 hidden dark:block" aria-hidden="true" />
            <Moon className="w-4 h-4 block dark:hidden" aria-hidden="true" />
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-8 md:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        <section className="lg:col-span-7 space-y-6">
          <p className="text-xs font-medium text-[#64506F] dark:text-[#B79FC9]">
            Monitoramento Organizado de Nutrição e Atividade · Fase 1 (Fundação)
          </p>

          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.12] text-[#23112B] dark:text-[#F6EFF9] [text-wrap:balance]">
            Cuidado diário com memória, clareza e personalidade.
          </h1>

          <p className="text-base text-[#64506F] dark:text-[#B79FC9] max-w-xl leading-relaxed dark:tracking-[0.01em]">
            A MONA reúne sua rotina de alimentação, movimento, sono, hidratação e bem-estar em um espaço privado, elegante e pensado para acompanhar seu ritmo sem formulários cansativos.
          </p>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-2">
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

          <p className="text-xs text-[#64506F] dark:text-[#B79FC9] leading-relaxed max-w-xl">
            Se o navegador ou PWA instalado bloquear a janela de popup, utilize a opção{' '}
            <strong className="text-[#23112B] dark:text-[#F6EFF9]">Usar redirecionamento</strong>.
          </p>

          {authError && (
            <div
              role="alert"
              className="rounded-xl border border-[#C25970]/40 bg-[#C25970]/10 p-4 text-sm text-[#23112B] dark:text-[#F6EFF9] flex items-start justify-between gap-4 max-w-xl"
            >
              <p className="leading-relaxed">{authError}</p>
              <button
                type="button"
                onClick={onClearError}
                className="text-xs font-semibold text-[#C25970] dark:text-[#D96B84] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Fechar
              </button>
            </div>
          )}
        </section>

        <aside className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#F3ECF8] dark:bg-[#261630] flex items-center justify-center text-[#5B2358] dark:text-[#C9A7E8] shrink-0">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold">Privacidade desde a fundação</h2>
              <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">
                Isolamento por conta · Proteção em dispositivos compartilhados
              </p>
            </div>
          </div>

          <div className="space-y-4 text-sm text-[#64506F] dark:text-[#B79FC9] leading-relaxed">
            <div className="pt-3 border-t border-[#E6DAEE] dark:border-[#3A2447]">
              <p className="font-medium text-[#23112B] dark:text-[#F6EFF9]">Dados isolados no seu UID</p>
              <p className="mt-1 text-xs">
                As regras do Cloud Firestore bloqueiam qualquer acesso não autenticado ou leitura cruzada entre usuários.
              </p>
            </div>

            <div className="pt-3 border-t border-[#E6DAEE] dark:border-[#3A2447]">
              <p className="font-medium text-[#23112B] dark:text-[#F6EFF9]">Limpeza automática no logout</p>
              <p className="mt-1 text-xs">
                Ao sair da conta ou trocar de usuário neste navegador, o cache local e o banco offline do IndexedDB são encerrados e limpos.
              </p>
            </div>

            <div className="pt-3 border-t border-[#E6DAEE] dark:border-[#3A2447]">
              <p className="font-medium text-[#23112B] dark:text-[#F6EFF9]">Escopo da Fase 1</p>
              <p className="mt-1 text-xs">
                Nesta etapa validamos login, consentimento LGPD, perfil, estilos de personalidade e segurança do banco. Conexão Gemini e diário avançado entram nas fases seguintes.
              </p>
            </div>
          </div>

          <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">
            Conexão Firestore:{' '}
            <span className="font-mono text-[#23112B] dark:text-[#F6EFF9]">
              {connectionStatus === 'checking'
                ? 'verificando'
                : connectionStatus === 'online'
                  ? 'ativa'
                  : 'modo offline'}
            </span>
          </p>
        </aside>
      </main>
    </div>
  );
};
