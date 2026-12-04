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
          : 'Não foi possível registrar seu consentimento agora. Verifique sua conexão e tente novamente.'
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7FB] text-[#23112B] dark:bg-[#120A17] dark:text-[#F6EFF9] flex items-center justify-center p-4 sm:p-6">
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="w-full max-w-xl rounded-3xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-6 sm:p-8 space-y-6"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#F3ECF8] dark:bg-[#261630] flex items-center justify-center text-[#5B2358] dark:text-[#C9A7E8] shrink-0">
            <Shield className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-medium text-[#64506F] dark:text-[#B79FC9]">
              Termos e LGPD · MONA
            </p>
            <h1 className="font-display text-2xl font-semibold">
              Antes de começarmos, {userName}
            </h1>
          </div>
        </div>

        <div className="space-y-3 text-sm text-[#64506F] dark:text-[#B79FC9] leading-relaxed">
          <p>
            A <strong className="text-[#23112B] dark:text-[#F6EFF9]">MONA</strong> é uma ferramenta pessoal de organização de saúde, nutrição e autocuidado. Ela não substitui acompanhamento médico, nutricional ou psicológico, nem realiza diagnósticos clínicos.
          </p>
          <p>
            Seus dados ficam isolados na sua conta Google. Em dispositivos compartilhados, sempre utilize o botão <strong className="text-[#23112B] dark:text-[#F6EFF9]">Sair</strong> ao finalizar para limpar o cache local do navegador e o armazenamento offline.
          </p>
        </div>

        <div className="space-y-4 pt-2 border-t border-[#E6DAEE] dark:border-[#3A2447]">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={privacyChecked}
              onChange={(e) => setPrivacyChecked(e.target.checked)}
              required
              className="mt-1 h-5 w-5 rounded border-[#B892D6] accent-[#5B2358] shrink-0"
            />
            <span className="text-sm leading-relaxed">
              <strong className="text-[#23112B] dark:text-[#F6EFF9]">
                Aceito os Termos de Uso e a Política de Privacidade (obrigatório)
              </strong>
              <span className="block text-xs text-[#64506F] dark:text-[#B79FC9] mt-0.5">
                Autorizo o armazenamento dos meus dados de conta e perfil de rotina exclusivamente associados ao meu UID no Cloud Firestore.
              </span>
            </span>
          </label>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={healthChecked}
              onChange={(e) => setHealthChecked(e.target.checked)}
              className="mt-1 h-5 w-5 rounded border-[#B892D6] accent-[#C25970] shrink-0"
            />
            <span className="text-sm leading-relaxed">
              <strong className="text-[#23112B] dark:text-[#F6EFF9]">
                Consentimento específico para dados sensíveis de saúde (opcional)
              </strong>
              <span className="block text-xs text-[#64506F] dark:text-[#B79FC9] mt-0.5">
                Autorizo armazenar voluntariamente condições de saúde, medicamentos, lesões e limitações físicas (LGPD Art. 11). Você pode alterar isso ou revogar a qualquer momento no Perfil.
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

        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
          <button
            type="button"
            disabled={submitting}
            onClick={() => void onLogout()}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] text-sm font-medium text-[#64506F] dark:text-[#B79FC9] hover:text-[#23112B] dark:hover:text-[#F6EFF9] cursor-pointer"
          >
            Sair e limpar cache local
          </button>

          <button
            type="submit"
            disabled={!privacyChecked || submitting}
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#B3465F] hover:bg-[#9C3A51] dark:bg-[#D96B84] dark:hover:bg-[#E07C93] disabled:opacity-50 text-white dark:text-[#19091B] text-sm font-semibold transition-colors cursor-pointer"
          >
            {submitting ? 'Salvando consentimento...' : 'Confirmar e continuar'}
          </button>
        </div>
      </form>
    </div>
  );
};
