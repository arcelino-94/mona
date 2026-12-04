import {
  BookOpen,
  Home,
  LogOut,
  MessageSquareHeart,
  Moon,
  Sun,
  TrendingUp,
  User,
} from 'lucide-react';
import React from 'react';
import type { MonaTab } from '../../types/mona';
import { OfflineIndicator } from '../pwa/OfflineIndicator';
import { PWAInstallButton } from '../pwa/PWAInstallButton';

interface AppShellProps {
  activeTab: MonaTab;
  onSelectTab: (tab: MonaTab) => void;
  nickname: string;
  onToggleTheme: () => void;
  onLogout: () => Promise<void>;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: MonaTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'inicio', label: 'Início', icon: Home },
  { id: 'mona', label: 'MONA', icon: MessageSquareHeart },
  { id: 'diario', label: 'Diário', icon: BookOpen },
  { id: 'evolucao', label: 'Evolução', icon: TrendingUp },
  { id: 'perfil', label: 'Perfil', icon: User },
];

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onSelectTab,
  nickname,
  onToggleTheme,
  onLogout,
  children,
}) => {
  const activeItem = NAV_ITEMS.find((i) => i.id === activeTab) || NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-[#FAF7FB] text-[#23112B] dark:bg-[#120A17] dark:text-[#F6EFF9] flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-60 md:shrink-0 md:sticky md:top-0 md:h-screen bg-white dark:bg-[#1C1024] border-r border-[#E6DAEE] dark:border-[#3A2447] p-5 justify-between">
        <div className="space-y-8">
          <div className="px-2">
            <span className="font-display text-2xl font-semibold tracking-tight text-[#5B2358] dark:text-[#E8D6F5]">
              MONA
            </span>
          </div>

          <nav aria-label="Navegação principal" className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = item.id === activeTab;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center gap-3 min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-[#F3ECF8] dark:bg-[#261630] text-[#5B2358] dark:text-[#F6EFF9]'
                      : 'text-[#64506F] dark:text-[#B79FC9] hover:text-[#23112B] dark:hover:text-[#F6EFF9] hover:bg-[#FAF7FB] dark:hover:bg-[#261630]/60'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-[#C25970] dark:text-[#D96B84]' : ''
                    }`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 pt-4 border-t border-[#E6DAEE] dark:border-[#3A2447]">
          <button
            type="button"
            onClick={onToggleTheme}
            className="w-full flex items-center gap-3 min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-medium text-[#64506F] dark:text-[#B79FC9] hover:bg-[#FAF7FB] dark:hover:bg-[#261630] transition-colors cursor-pointer"
          >
            <Sun className="w-4 h-4 hidden dark:block shrink-0" aria-hidden="true" />
            <Moon className="w-4 h-4 block dark:hidden shrink-0" aria-hidden="true" />
            <span>Alternar tema</span>
          </button>

          <button
            type="button"
            onClick={() => void onLogout()}
            className="w-full flex items-center gap-3 min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-medium text-[#C25970] dark:text-[#D96B84] hover:bg-[#C25970]/10 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Sair e limpar cache</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar: Mobile 52px + Desktop clean 3-zone header */}
        <header className="sticky top-0 z-30 h-13 md:h-16 bg-[#FAF7FB]/90 dark:bg-[#120A17]/90 backdrop-blur-md border-b border-[#E6DAEE] dark:border-[#3A2447] px-4 md:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="md:hidden font-display text-xl font-semibold text-[#5B2358] dark:text-[#E8D6F5] whitespace-nowrap shrink-0">
              MONA
            </span>
            <h1 className="hidden md:block text-sm font-semibold text-[#23112B] dark:text-[#F6EFF9] truncate">
              {activeItem.label}
            </h1>
            <span className="hidden lg:inline text-xs text-[#64506F] dark:text-[#B79FC9] truncate">
              · {nickname}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Alternar tema claro ou escuro"
              className="md:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] bg-white dark:bg-[#1C1024] text-[#5B2358] dark:text-[#E8D6F5] cursor-pointer"
            >
              <Sun className="w-4 h-4 hidden dark:block" aria-hidden="true" />
              <Moon className="w-4 h-4 block dark:hidden" aria-hidden="true" />
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 md:px-8 py-6 pb-24 md:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (Thumb Zone) */}
      <nav
        aria-label="Navegação inferior"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-[#1C1024]/95 backdrop-blur-md border-t border-[#E6DAEE] dark:border-[#3A2447] grid grid-cols-5 items-center px-1"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = item.id === activeTab;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center min-h-[48px] rounded-xl transition-colors cursor-pointer ${
                isActive
                  ? 'text-[#C25970] dark:text-[#D96B84]'
                  : 'text-[#64506F] dark:text-[#B79FC9]'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span className="text-[11px] font-medium mt-0.5 whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <OfflineIndicator />
    </div>
  );
};
