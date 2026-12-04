import {
  Camera,
  Droplets,
  Dumbbell,
  MessageSquareHeart,
  MoonStar,
  Plus,
  Smile,
  Utensils,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import type { QuickActionKind } from '../../utils/hashNavigation';

interface UniversalQuickAddProps {
  onSelectAction: (action: QuickActionKind) => void;
  onSelectChat: () => void;
}

export const UniversalQuickAdd: React.FC<UniversalQuickAddProps> = ({
  onSelectAction,
  onSelectChat,
}) => {
  const [open, setOpen] = useState(false);

  const items: {
    id: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    onClick: () => void;
  }[] = [
    {
      id: 'nutrition_text',
      label: 'Registrar refeição por texto',
      icon: Utensils,
      onClick: () => {
        setOpen(false);
        onSelectAction('nutrition_text');
      },
    },
    {
      id: 'nutrition_photo',
      label: 'Foto do prato',
      icon: Camera,
      onClick: () => {
        setOpen(false);
        onSelectAction('nutrition_photo');
      },
    },
    {
      id: 'hydration',
      label: 'Água',
      icon: Droplets,
      onClick: () => {
        setOpen(false);
        onSelectAction('hydration');
      },
    },
    {
      id: 'activity',
      label: 'Treino',
      icon: Dumbbell,
      onClick: () => {
        setOpen(false);
        onSelectAction('activity');
      },
    },
    {
      id: 'sleep',
      label: 'Sono',
      icon: MoonStar,
      onClick: () => {
        setOpen(false);
        onSelectAction('sleep');
      },
    },
    {
      id: 'mood',
      label: 'Humor',
      icon: Smile,
      onClick: () => {
        setOpen(false);
        onSelectAction('mood');
      },
    },
    {
      id: 'chat',
      label: 'Conversar com a MONA',
      icon: MessageSquareHeart,
      onClick: () => {
        setOpen(false);
        onSelectChat();
      },
    },
  ];

  return (
    <div className="fixed bottom-20 right-4 md:bottom-6 md:right-6 z-40 flex flex-col items-end gap-2.5">
      {open && (
        <div
          role="menu"
          aria-label="Ações rápidas de registro"
          className="w-64 rounded-2xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] shadow-xl p-2 space-y-1"
        >
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                role="menuitem"
                onClick={item.onClick}
                className="w-full flex items-center gap-3 min-h-[44px] px-3 py-2 rounded-xl text-left text-xs sm:text-sm font-medium text-[#23112B] dark:text-[#F6EFF9] hover:bg-[#F3ECF8] dark:hover:bg-[#261630] transition-colors cursor-pointer"
              >
                <Icon className="w-4 h-4 text-[#B3465F] dark:text-[#D96B84] shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      )}

      <button
        type="button"
        aria-expanded={open}
        aria-label={open ? 'Fechar menu rápido' : 'Abrir registro rápido'}
        onClick={() => setOpen((prev) => !prev)}
        className="w-13 h-13 rounded-full bg-[#B3465F] hover:bg-[#9C3A51] dark:bg-[#D96B84] dark:hover:bg-[#E07C93] text-white dark:text-[#19091B] shadow-lg flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
      >
        {open ? (
          <X className="w-6 h-6" aria-hidden="true" />
        ) : (
          <Plus className="w-6 h-6" aria-hidden="true" />
        )}
      </button>
    </div>
  );
};
