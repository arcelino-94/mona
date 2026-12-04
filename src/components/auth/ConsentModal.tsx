import { Shield } from 'lucide-react';
import React, { useState } from 'react';

interface ConsentModalProps {
  userName: string;
  submitting: boolean;
  onConfirm: (consent: { privacyAccepted: boolean; healthDataConsentAccepted: boolean }) => Promise<void>;
  onLogout: () => Promise<void>;
}

export const ConsentModal: React.FC<ConsentModalProps> = ({
  userName,
  submitting,
  onConfirm,
  onLogout,
}) => {
  const [privacyChecked, setPrivacyChecked] = useState(false);
  const [healthChecked, setHealthChecked] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!privacyChecked) return;
    setErrorMessage(null);
    try {
      await onConfirm({
        privacyAccepted: true,
        healthDataConsentAccepted: healthChecked,
      });
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Não foi possível salvar suas escolhas. Tente novamente.'
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7FB] text-[#23112B] dark:bg-[#120A17] dark:text-[#F6EFF9] flex items-center justify-center p-4 sm:p-6">
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-6 sm:p-8 space-y-6"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#F3ECF8] dark:bg-[#261630] flex items-center justify-center text-[#5B2358] dark:text-[#C9A7E8] shrink-0">
            <Shield className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-medium text-[#64506F] dark:text-[#B79FC9]">
              Privacidade e LGPD
            </p>
            <h1 className="font-display text-2xl font-semibold">
              Antes de começar, {userName}
            </h1>
          </div>
        </div>

        <p className="text-sm text-[#64506F] dark:text-[#B79FC9] leading-relaxed">
          Seus registros são individuais e não substituem acompanhamento médico ou nutricional. Você controla seus consentimentos no Perfil a qualquer momento.
        </p>

        <div className="space-y-3 pt-2 border-t border-[#E6DAEE] dark:border-[#3A2447]">
          <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#FAF7FB] dark:bg-[#120A17] border border-[#E6DAEE] dark:border-[#3A2447] cursor-pointer">
            <input
              type="checkbox"
              checked={privacyChecked}
              onChange={(e) => setPrivacyChecked(e.target.checked)}
              required
              className="mt-0.5 h-5 w-5 rounded border-[#B892D6] accent-[#5B2358] shrink-0"
            />
            <span className="text-sm leading-snug">
              <strong className="block text-[#23112B] dark:text-[#F6EFF9]">
                Termos de Uso e Privacidade
              </strong>
              <span className="block text-xs text-[#64506F] dark:text-[#B79FC9] mt-1">
                Essencial para salvar sua conta e preferências com segurança.
              </span>
            </span>
          </label>

          <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#FAF7FB] dark:bg-[#120A17] border border-[#E6DAEE] dark:border-[#3A2447] cursor-pointer">
            <input
              type="checkbox"
              checked={healthChecked}
              onChange={(e) => setHealthChecked(e.target.checked)}
              className="mt-0.5 h-5 w-5 rounded border-[#B892D6] accent-[#C25970] shrink-0"
            />
            <span className="text-sm leading-snug">
              <strong className="block text-[#23112B] dark:text-[#F6EFF9]">
                Dados sensíveis de saúde · Opcional
              </strong>
              <span className="block text-xs text-[#64506F] dark:text-[#B79FC9] mt-1">
                Autoriza registrar condições, medicamentos e limitações físicas.
              </span>
            </span>
          </label>
        </div>

        {errorMessage && (
          <p
            role="alert"
            className="rounded-xl border border-[#C25970]/40 bg-[#C25970]/10 px-4 py-3 text-xs text-[#23112B] dark:text-[#F6EFF9]"
          >
            {errorMessage}
          </p>
        )}

        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
          <button
            type="button"
            disabled={submitting}
            onClick={() => void onLogout()}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] text-sm font-medium text-[#64506F] dark:text-[#B79FC9] hover:text-[#23112B] dark:hover:text-[#F6EFF9] cursor-pointer whitespace-nowrap"
          >
            Sair
          </button>

          <button
            type="submit"
            disabled={!privacyChecked || submitting}
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#B3465F] hover:bg-[#9C3A51] dark:bg-[#D96B84] dark:hover:bg-[#E07C93] disabled:opacity-50 text-white dark:text-[#19091B] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            {submitting ? 'Salvando...' : 'Continuar'}
          </button>
        </div>
      </form>
    </div>
  );
};
