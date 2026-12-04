import { Download, Smartphone, X } from 'lucide-react';
import React, { useState } from 'react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        aria-label={compact ? 'Instalar aplicativo' : undefined}
        title="Instalar MONA"
        className={
          compact
            ? 'inline-flex items-center justify-center gap-2 min-h-[40px] sm:min-h-[44px] min-w-[40px] sm:min-w-0 px-2.5 sm:px-3.5 py-2 rounded-xl bg-[#C25970] hover:bg-[#AA495F] dark:bg-[#D96B84] dark:hover:bg-[#C25970] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer'
            : 'inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-xl bg-[#C25970] hover:bg-[#AA495F] dark:bg-[#D96B84] dark:hover:bg-[#C25970] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer'
        }
      >
        <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span className={compact ? 'hidden sm:inline' : ''}>
          {compact ? 'Instalar' : 'Instalar MONA'}
        </span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label={compact ? 'Instalar no iPhone' : undefined}
          title="Instalar no iPhone"
          className={
            compact
              ? 'inline-flex items-center justify-center gap-2 min-h-[40px] sm:min-h-[44px] min-w-[40px] sm:min-w-0 px-2.5 sm:px-3.5 py-2 rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] bg-[#F3ECF8] dark:bg-[#261630] text-[#23112B] dark:text-[#F6EFF9] text-xs font-medium hover:border-[#B892D6] transition-colors whitespace-nowrap shrink-0 cursor-pointer'
              : 'inline-flex items-center justify-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] bg-[#F3ECF8] dark:bg-[#261630] text-[#23112B] dark:text-[#F6EFF9] text-xs font-medium hover:border-[#B892D6] transition-colors whitespace-nowrap shrink-0 cursor-pointer'
          }
        >
          <Smartphone className="w-4 h-4 text-[#C25970] dark:text-[#D96B84] shrink-0" aria-hidden="true" />
          <span className={compact ? 'hidden sm:inline' : ''}>Instalar no iPhone</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          >
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-6 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <h2 id="ios-install-title" className="font-display text-lg font-semibold">
                  Instalar MONA no iOS
                </h2>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Fechar guia de instalação"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#64506F] dark:text-[#B79FC9] hover:bg-[#F3ECF8] dark:hover:bg-[#261630] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="space-y-2.5 text-sm text-[#64506F] dark:text-[#B79FC9] list-decimal list-inside leading-relaxed">
                <li>
                  Toque no botão <strong className="text-[#23112B] dark:text-[#F6EFF9]">Compartilhar</strong> na barra do Safari.
                </li>
                <li>
                  Role a lista e escolha{' '}
                  <strong className="text-[#23112B] dark:text-[#F6EFF9]">Adicionar à Tela de Início</strong>.
                </li>
                <li>Confirme em Adicionar para usar a MONA em tela cheia.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[44px] rounded-xl bg-[#5B2358] text-white text-sm font-medium hover:bg-[#491B46] transition-colors cursor-pointer"
              >
                Entendi
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
