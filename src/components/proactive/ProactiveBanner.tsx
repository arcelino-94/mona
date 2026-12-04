import { ArrowRight, Bell, BellRing, X } from 'lucide-react';
import React, { useState } from 'react';
import type { ProactiveNotificationItem } from '../../types/mona';
import type { BrowserNotificationPermissionState } from '../../services/proactive.service';

interface ProactiveBannerProps {
  item: ProactiveNotificationItem | null;
  permissionState: BrowserNotificationPermissionState;
  notificationsEnabled: boolean;
  onActivateItem: (item: ProactiveNotificationItem) => void;
  onDismissItem: (item: ProactiveNotificationItem) => void;
  onRequestBrowserPermission: () => Promise<void>;
}

export const ProactiveBanner: React.FC<ProactiveBannerProps> = ({
  item,
  permissionState,
  notificationsEnabled,
  onActivateItem,
  onDismissItem,
  onRequestBrowserPermission,
}) => {
  const [requesting, setRequesting] = useState(false);
  const [hidePermissionPrompt, setHidePermissionPrompt] = useState(false);

  const showPermissionExplanation =
    notificationsEnabled && permissionState === 'default' && !hidePermissionPrompt;

  if (!item && !showPermissionExplanation) {
    return null;
  }

  return (
    <div className="space-y-3">
      {item && (
        <section
          aria-label="Lembrete proativo da MONA"
          className="rounded-3xl bg-[#F3ECF8] dark:bg-[#261630] border border-[#B892D6]/50 dark:border-[#4B3161] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
        >
          <div className="flex items-start gap-3 min-w-0">
            <span className="w-10 h-10 rounded-2xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] flex items-center justify-center text-[#B3465F] dark:text-[#D96B84] shrink-0">
              <BellRing className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#5B2358] dark:text-[#C9A7E8]">
                MONA · Lembrete proativo
              </p>
              <h3 className="text-sm sm:text-base font-semibold text-[#23112B] dark:text-[#F6EFF9]">
                {item.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#64506F] dark:text-[#B79FC9] leading-relaxed">
                {item.body}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            <button
              type="button"
              onClick={() => onDismissItem(item)}
              className="inline-flex items-center justify-center gap-1 min-h-[40px] px-3 rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] bg-white/80 dark:bg-[#1C1024] text-xs font-medium text-[#64506F] dark:text-[#B79FC9] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Ignorar hoje</span>
            </button>

            <button
              type="button"
              onClick={() => onActivateItem(item)}
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 rounded-xl bg-[#B3465F] hover:bg-[#9C3A51] dark:bg-[#D96B84] dark:hover:bg-[#E07C93] text-white dark:text-[#19091B] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>{item.ctaLabel}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {showPermissionExplanation && (
        <section
          aria-label="Ativar notificações da MONA"
          className="rounded-2xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        >
          <div className="flex items-start gap-3 min-w-0">
            <Bell className="w-5 h-5 text-[#5B2358] dark:text-[#C9A7E8] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-0.5 text-xs">
              <p className="font-semibold text-[#23112B] dark:text-[#F6EFF9]">
                Quer receber lembretes da MONA direto neste dispositivo?
              </p>
              <p className="text-[#64506F] dark:text-[#B79FC9]">
                Ela envia no máximo 2 avisos por dia, respeita seu horário de silêncio e para se você ignorar ou pausar no Perfil.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            <button
              type="button"
              onClick={() => setHidePermissionPrompt(true)}
              className="min-h-[36px] px-3 rounded-xl text-xs font-medium text-[#64506F] dark:text-[#B79FC9] cursor-pointer"
            >
              Agora não
            </button>
            <button
              type="button"
              disabled={requesting}
              onClick={() => {
                setRequesting(true);
                void onRequestBrowserPermission().finally(() => setRequesting(false));
              }}
              className="min-h-[36px] px-3.5 rounded-xl bg-[#5B2358] hover:bg-[#491B46] dark:bg-[#C9A7E8] dark:text-[#19091B] text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              {requesting ? 'Solicitando...' : 'Permitir notificações'}
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
