import { Palette } from 'lucide-react';
import React from 'react';
import type { MonaTab } from '../../types/mona';
import type { RainbowHabitRingItem } from '../../utils/habitProgress';
import type { QuickActionKind } from '../../utils/hashNavigation';

interface RainbowHabitRingsProps {
  rings: RainbowHabitRingItem[];
  onQuickAction: (action: QuickActionKind) => void;
  onNavigate: (tab: MonaTab) => void;
}

export const RainbowHabitRings: React.FC<RainbowHabitRingsProps> = ({
  rings,
  onQuickAction,
  onNavigate,
}) => {
  const radius = 34;
  const circumference = 2 * Math.PI * radius;

  return (
    <section
      aria-label="Arco-íris de hábitos de hoje"
      className="rounded-3xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-[#64506F] dark:text-[#B79FC9]">
            Progresso diário em anéis
          </p>
          <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#23112B] dark:text-[#F6EFF9]">
            Seu Arco-íris de hoje
          </h3>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('perfil')}
          className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-xl border border-[#E6DAEE] dark:border-[#3A2447] bg-[#FAF7FB] dark:bg-[#261630] text-xs font-medium text-[#5B2358] dark:text-[#E8D6F5] hover:border-[#B892D6] transition-colors self-start sm:self-auto cursor-pointer"
        >
          <Palette className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Personalizar cores e metas</span>
        </button>
      </div>

      {/* Concentric Mini Rainbow + 5 Individual Rings */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {rings.map((ring) => {
          const dashOffset = circumference * (1 - ring.progressRatio);
          return (
            <button
              key={ring.domain}
              type="button"
              onClick={() => onQuickAction(ring.quickAction)}
              className="group rounded-2xl border border-[#E6DAEE] dark:border-[#3A2447] bg-[#FAF7FB] dark:bg-[#120A17] hover:border-[#B892D6] p-3.5 flex flex-col items-center text-center gap-2.5 transition-colors cursor-pointer min-w-0"
            >
              <svg
                viewBox="0 0 88 88"
                role="img"
                aria-label={`${ring.label}: ${ring.percent}% da meta`}
                className="w-20 h-20 shrink-0"
              >
                <circle
                  cx="44"
                  cy="44"
                  r={radius}
                  fill="none"
                  stroke="#E6DAEE"
                  className="dark:stroke-[#3A2447]"
                  strokeWidth="8"
                />
                <circle
                  cx="44"
                  cy="44"
                  r={radius}
                  fill="none"
                  stroke={ring.color}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  transform="rotate(-90 44 44)"
                />
                <text
                  x="44"
                  y="48"
                  textAnchor="middle"
                  fontSize="14"
                  fontWeight="700"
                  className="fill-[#23112B] dark:fill-[#F6EFF9] font-mono tabular-nums"
                >
                  {ring.percent}%
                </text>
              </svg>

              <div className="space-y-0.5 min-w-0 w-full">
                <div className="flex items-center justify-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: ring.color }}
                    aria-hidden="true"
                  />
                  <span className="text-sm font-semibold text-[#23112B] dark:text-[#F6EFF9] truncate">
                    {ring.label}
                  </span>
                </div>
                <p className="font-mono text-xs tabular-nums text-[#23112B] dark:text-[#F6EFF9]">
                  {ring.currentValueLabel}
                </p>
                <p className="font-mono text-[11px] tabular-nums text-[#64506F] dark:text-[#B79FC9]">
                  meta {ring.goalValueLabel}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
