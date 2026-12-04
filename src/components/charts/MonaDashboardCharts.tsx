import { ArrowUpRight, Droplets, Dumbbell, Flame, MoonStar, Scale } from 'lucide-react';
import React from 'react';
import type { MonaTab, UserProfile } from '../../types/mona';
import {
  buildHydrationGaugeRatio,
  calculateBmi,
  calculateSleepWindowHours,
} from '../../utils/healthMetrics';

interface ChartNavigationProps {
  profile: UserProfile;
  onNavigate: (tab: MonaTab) => void;
}

export const WeightMeasuresChart: React.FC<ChartNavigationProps> = ({ profile, onNavigate }) => {
  const hasWeight = profile.currentWeightKg !== undefined;
  const bmi = calculateBmi(profile.currentWeightKg, profile.heightCm);

  return (
    <article className="rounded-3xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-5 sm:p-6 flex flex-col justify-between gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-[#F3ECF8] dark:bg-[#261630] flex items-center justify-center text-[#5B2358] dark:text-[#C9A7E8] shrink-0">
            <Scale className="w-4 h-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-base font-semibold text-[#23112B] dark:text-[#F6EFF9]">
              Peso e Medidas
            </h3>
            <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">
              {hasWeight ? 'Peso inicial registrado' : 'Aguardando primeiro registro'}
            </p>
          </div>
        </div>

        <div className="text-right shrink-0">
          <p className="font-mono text-xl font-medium tabular-nums text-[#23112B] dark:text-[#F6EFF9]">
            {hasWeight ? `${profile.currentWeightKg} kg` : '—'}
          </p>
          <p className="font-mono text-[11px] tabular-nums text-[#64506F] dark:text-[#B79FC9]">
            {bmi !== null ? `IMC ${bmi}` : profile.heightCm ? `${profile.heightCm} cm` : 'Sem altura'}
          </p>
        </div>
      </div>

      {/* Responsive SVG Weight Axis Chart */}
      <div className="w-full overflow-hidden">
        <svg
          viewBox="0 0 360 130"
          role="img"
          aria-label="Gráfico de evolução de peso e medidas"
          className="w-full h-32 text-[#64506F] dark:text-[#B79FC9]"
        >
          {[24, 58, 92].map((y) => (
            <line
              key={y}
              x1="12"
              y1={y}
              x2="348"
              y2={y}
              stroke="currentColor"
              strokeOpacity="0.14"
              strokeDasharray="3 4"
            />
          ))}

          {hasWeight ? (
            <>
              <line
                x1="28"
                y1="66"
                x2="332"
                y2="66"
                stroke="#B892D6"
                strokeOpacity="0.45"
                strokeWidth="2"
                strokeDasharray="5 5"
              />
              <circle cx="38" cy="66" r="10" fill="#B3465F" fillOpacity="0.18" />
              <circle cx="38" cy="66" r="5" fill="#B3465F" className="dark:fill-[#D96B84]" />
              <text
                x="56"
                y="62"
                fontSize="11"
                fill="currentColor"
                className="font-mono tabular-nums"
              >
                Base: {profile.currentWeightKg} kg
              </text>
              <text x="56" y="79" fontSize="10" fill="currentColor" fillOpacity="0.75">
                Aguardando próximas pesagens
              </text>
            </>
          ) : (
            <text
              x="180"
              y="62"
              textAnchor="middle"
              fontSize="11"
              fill="currentColor"
              fillOpacity="0.8"
            >
              Sem pesagens registradas ainda
            </text>
          )}

          {['S1', 'S2', 'S3', 'S4'].map((label, idx) => (
            <text
              key={label}
              x={38 + idx * 96}
              y="118"
              textAnchor="middle"
              fontSize="10"
              fill="currentColor"
              fillOpacity="0.7"
              className="font-mono"
            >
              {label}
            </text>
          ))}
        </svg>
      </div>

      <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#E6DAEE] dark:border-[#3A2447]">
        <span className="text-xs text-[#64506F] dark:text-[#B79FC9]">
          {hasWeight ? 'Atualize medidas quando quiser' : 'Informe peso e altura para iniciar'}
        </span>
        <button
          type="button"
          onClick={() => onNavigate('perfil')}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#B3465F] dark:text-[#D96B84] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>{hasWeight ? 'Atualizar' : 'Definir peso'}</span>
          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
};

export const CaloriesProteinChart: React.FC<ChartNavigationProps> = ({ onNavigate }) => {
  return (
    <article className="rounded-3xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-5 sm:p-6 flex flex-col justify-between gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-[#FAF0F3] dark:bg-[#2B1522] flex items-center justify-center text-[#B3465F] dark:text-[#D96B84] shrink-0">
            <Flame className="w-4 h-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-base font-semibold text-[#23112B] dark:text-[#F6EFF9]">
              Calorias e Proteínas
            </h3>
            <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">Consumo de hoje</p>
          </div>
        </div>

        <span className="font-mono text-sm font-medium tabular-nums text-[#64506F] dark:text-[#B79FC9] shrink-0">
          0 kcal
        </span>
      </div>

      {/* Concentric Empty Rings + Macro Bars SVG */}
      <div className="flex items-center gap-5">
        <svg
          viewBox="0 0 110 110"
          role="img"
          aria-label="Anel de calorias e proteínas em zero"
          className="w-24 h-24 shrink-0"
        >
          <circle
            cx="55"
            cy="55"
            r="44"
            fill="none"
            stroke="#E6DAEE"
            className="dark:stroke-[#3A2447]"
            strokeWidth="8"
          />
          <circle
            cx="55"
            cy="55"
            r="31"
            fill="none"
            stroke="#E6DAEE"
            className="dark:stroke-[#3A2447]"
            strokeWidth="7"
            strokeDasharray="4 4"
          />
          <text
            x="55"
            y="53"
            textAnchor="middle"
            fontSize="15"
            fontWeight="600"
            className="fill-[#23112B] dark:fill-[#F6EFF9] font-mono tabular-nums"
          >
            0%
          </text>
          <text
            x="55"
            y="68"
            textAnchor="middle"
            fontSize="9"
            className="fill-[#64506F] dark:fill-[#B79FC9]"
          >
            hoje
          </text>
        </svg>

        <div className="flex-1 space-y-3 min-w-0">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#23112B] dark:text-[#F6EFF9]">Calorias</span>
              <span className="font-mono tabular-nums text-[#64506F] dark:text-[#B79FC9]">
                0 kcal
              </span>
            </div>
            <div className="h-2 rounded-full bg-[#F3ECF8] dark:bg-[#261630] overflow-hidden" />
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#23112B] dark:text-[#F6EFF9]">Proteínas</span>
              <span className="font-mono tabular-nums text-[#64506F] dark:text-[#B79FC9]">
                0 g
              </span>
            </div>
            <div className="h-2 rounded-full bg-[#F3ECF8] dark:bg-[#261630] overflow-hidden" />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#E6DAEE] dark:border-[#3A2447]">
        <span className="text-xs text-[#64506F] dark:text-[#B79FC9]">
          Registre refeições para preencher
        </span>
        <button
          type="button"
          onClick={() => onNavigate('diario')}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#B3465F] dark:text-[#D96B84] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Abrir Diário</span>
          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
};

export const ActivityWeeklyChart: React.FC<ChartNavigationProps> = ({ onNavigate }) => {
  const days = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

  return (
    <article className="rounded-3xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-5 sm:p-6 flex flex-col justify-between gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-[#F3ECF8] dark:bg-[#261630] flex items-center justify-center text-[#5B2358] dark:text-[#C9A7E8] shrink-0">
            <Dumbbell className="w-4 h-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-base font-semibold text-[#23112B] dark:text-[#F6EFF9]">
              Atividade Física
            </h3>
            <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">Minutos ativos na semana</p>
          </div>
        </div>

        <span className="font-mono text-xl font-medium tabular-nums text-[#23112B] dark:text-[#F6EFF9] shrink-0">
          0 min
        </span>
      </div>

      <svg
        viewBox="0 0 360 130"
        role="img"
        aria-label="Gráfico semanal de atividade física vazio"
        className="w-full h-32 text-[#64506F] dark:text-[#B79FC9]"
      >
        <line
          x1="12"
          y1="96"
          x2="348"
          y2="96"
          stroke="currentColor"
          strokeOpacity="0.2"
        />
        {days.map((day, idx) => {
          const x = 22 + idx * 48;
          return (
            <g key={day}>
              <rect
                x={x}
                y="34"
                width="24"
                height="62"
                rx="6"
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.2"
                strokeDasharray="3 3"
              />
              <rect
                x={x}
                y="92"
                width="24"
                height="4"
                rx="2"
                fill="#B892D6"
                fillOpacity="0.45"
              />
              <text
                x={x + 12}
                y="116"
                textAnchor="middle"
                fontSize="10"
                fill="currentColor"
                fillOpacity="0.75"
                className="font-mono"
              >
                {day}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#E6DAEE] dark:border-[#3A2447]">
        <span className="text-xs text-[#64506F] dark:text-[#B79FC9]">
          Sem treinos na semana atual
        </span>
        <button
          type="button"
          onClick={() => onNavigate('diario')}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#B3465F] dark:text-[#D96B84] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Ver treinos</span>
          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
};

export const HydrationGaugeChart: React.FC<ChartNavigationProps> = ({ profile, onNavigate }) => {
  const currentMl = 0;
  const ratio = buildHydrationGaugeRatio(currentMl, profile.dailyWaterGoalMl);
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - ratio);

  return (
    <article className="rounded-3xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-5 sm:p-6 flex flex-col justify-between gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-[#F3ECF8] dark:bg-[#261630] flex items-center justify-center text-[#5B2358] dark:text-[#C9A7E8] shrink-0">
            <Droplets className="w-4 h-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-base font-semibold text-[#23112B] dark:text-[#F6EFF9]">
              Hidratação
            </h3>
            <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">Meta diária configurada</p>
          </div>
        </div>

        <span className="font-mono text-sm font-medium tabular-nums text-[#5B2358] dark:text-[#C9A7E8] shrink-0">
          {profile.dailyWaterGoalMl} ml
        </span>
      </div>

      <div className="flex items-center gap-5">
        <svg
          viewBox="0 0 110 110"
          role="img"
          aria-label={`Indicador de hidratação: 0 de ${profile.dailyWaterGoalMl} ml`}
          className="w-24 h-24 shrink-0"
        >
          <circle
            cx="55"
            cy="55"
            r={radius}
            fill="none"
            stroke="#E6DAEE"
            className="dark:stroke-[#3A2447]"
            strokeWidth="9"
          />
          <circle
            cx="55"
            cy="55"
            r={radius}
            fill="none"
            stroke="#5B2358"
            className="dark:stroke-[#C9A7E8]"
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            transform="rotate(-90 55 55)"
          />
          <text
            x="55"
            y="53"
            textAnchor="middle"
            fontSize="14"
            fontWeight="600"
            className="fill-[#23112B] dark:fill-[#F6EFF9] font-mono tabular-nums"
          >
            0 ml
          </text>
          <text
            x="55"
            y="68"
            textAnchor="middle"
            fontSize="9"
            className="fill-[#64506F] dark:fill-[#B79FC9] font-mono tabular-nums"
          >
            /{profile.dailyWaterGoalMl}
          </text>
        </svg>

        <div className="flex-1 space-y-2">
          <div className="grid grid-cols-4 gap-1.5">
            {[1, 2, 3, 4].map((cup) => (
              <div
                key={cup}
                className="h-8 rounded-lg border border-dashed border-[#B892D6]/60 dark:border-[#3A2447] bg-[#FAF7FB] dark:bg-[#120A17]"
              />
            ))}
          </div>
          <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">
            Nenhum copo registrado hoje
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#E6DAEE] dark:border-[#3A2447]">
        <span className="text-xs text-[#64506F] dark:text-[#B79FC9]">
          Meta calculada em seu perfil
        </span>
        <button
          type="button"
          onClick={() => onNavigate('perfil')}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#B3465F] dark:text-[#D96B84] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Ajustar meta</span>
          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
};

export const SleepMoodChart: React.FC<ChartNavigationProps> = ({ profile, onNavigate }) => {
  const plannedHours = calculateSleepWindowHours(
    profile.wakeTimeHabitual,
    profile.sleepTimeHabitual
  );
  const hasSchedule = Boolean(profile.wakeTimeHabitual && profile.sleepTimeHabitual);

  return (
    <article className="rounded-3xl bg-white dark:bg-[#1C1024] border border-[#E6DAEE] dark:border-[#3A2447] p-5 sm:p-6 flex flex-col justify-between gap-4 sm:col-span-2 lg:col-span-1">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-[#F3ECF8] dark:bg-[#261630] flex items-center justify-center text-[#5B2358] dark:text-[#C9A7E8] shrink-0">
            <MoonStar className="w-4 h-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-base font-semibold text-[#23112B] dark:text-[#F6EFF9]">
              Sono e Humor
            </h3>
            <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">
              {hasSchedule
                ? `Janela habitual: ${profile.sleepTimeHabitual} – ${profile.wakeTimeHabitual}`
                : 'Horários habituais não definidos'}
            </p>
          </div>
        </div>

        <span className="font-mono text-xl font-medium tabular-nums text-[#23112B] dark:text-[#F6EFF9] shrink-0">
          {plannedHours !== null ? `${plannedHours}h` : '—'}
        </span>
      </div>

      <svg
        viewBox="0 0 360 115"
        role="img"
        aria-label="Gráfico de ritmo de sono e humor"
        className="w-full h-28 text-[#64506F] dark:text-[#B79FC9]"
      >
        {/* Reference Band for Habitual Sleep Window */}
        <rect
          x="16"
          y="24"
          width="328"
          height="46"
          rx="12"
          fill="#B892D6"
          fillOpacity="0.14"
        />
        <line
          x1="28"
          y1="47"
          x2="332"
          y2="47"
          stroke="#B892D6"
          strokeOpacity="0.55"
          strokeDasharray="4 4"
        />
        <text
          x="180"
          y="51"
          textAnchor="middle"
          fontSize="11"
          fill="currentColor"
          fillOpacity="0.85"
        >
          {hasSchedule
            ? `Alvo habitual de ${plannedHours}h · Sem noites registradas`
            : 'Sem registros de sono e humor ainda'}
        </text>

        {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, idx) => (
          <text
            key={`${d}-${idx}`}
            x={36 + idx * 48}
            y="100"
            textAnchor="middle"
            fontSize="10"
            fill="currentColor"
            fillOpacity="0.7"
            className="font-mono"
          >
            {d}
          </text>
        ))}
      </svg>

      <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#E6DAEE] dark:border-[#3A2447]">
        <span className="text-xs text-[#64506F] dark:text-[#B79FC9]">
          Configure horários para referência visual
        </span>
        <button
          type="button"
          onClick={() => onNavigate('perfil')}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#B3465F] dark:text-[#D96B84] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>{hasSchedule ? 'Ajustar horários' : 'Definir horários'}</span>
          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
};
