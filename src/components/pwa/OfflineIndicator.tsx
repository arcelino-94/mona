import { WifiOff } from 'lucide-react';
import React from 'react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-5 left-4 z-50 flex items-center gap-2 rounded-xl bg-[#5B2358] text-white px-3.5 py-2 text-xs font-medium border border-[#B892D6]/40"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#D96B84]" aria-hidden="true" />
      <span>Sem conexão — alterações ficam pendentes de sincronização</span>
    </div>
  );
};
