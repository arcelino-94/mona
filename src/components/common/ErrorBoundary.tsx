import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Ocorreu um erro inesperado na interface.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('MONA ErrorBoundary:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      let friendlyMessage =
        'Algo saiu do esperado ao carregar seus dados. Você pode tentar recarregar o aplicativo.';
      const trimmed = this.state.message.trim();
      if (trimmed && !trimmed.startsWith('{') && !trimmed.includes('users/')) {
        friendlyMessage = trimmed;
      } else {
        try {
          const parsed = JSON.parse(trimmed) as { error?: string };
          if (parsed.error?.includes('Missing or insufficient permissions')) {
            friendlyMessage =
              'As novas regras de sincronização ainda precisam ser publicadas no Firebase. Recarregue o app para continuar no modo local seguro.';
          }
        } catch {
          // Non-JSON error message
        }
      }

      return (
        <div className="min-h-screen bg-[#FAF7FB] text-[#23112B] dark:bg-[#120A17] dark:text-[#F6EFF9] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-8 space-y-4">
            <p className="text-xs font-medium text-[#C25970] dark:text-[#D96B84]">MONA</p>
            <h1 className="font-display text-2xl font-semibold">Ops, algo interrompeu a sessão</h1>
            <p className="text-sm text-[#64506F] dark:text-[#B79FC9] leading-relaxed">
              {friendlyMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-xl bg-[#5B2358] text-white text-sm font-medium hover:bg-[#491B46] transition-colors cursor-pointer"
            >
              Recarregar aplicativo
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
