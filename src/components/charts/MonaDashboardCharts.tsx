import { ArrowUpRight, Droplets, Dumbbell, Flame, MoonStar, Scale } from 'lucide-react';
import React from 'react';
import {
  DEFAULT_HABIT_COLORS,
  type HabitColorsConfig,
  type MonaTab,
  type UserProfile,
} from '../../types/mona';
import type { DailyRecordsSnapshot } from '../../utils/habitProgress';
import {
  buildHydrationGaugeRatio,
  calculateBmi,
  calculateSleepWindowHours,
} from '../../utils/healthMetrics';

interface ChartNavigationProps {
  profile: UserProfile;
  snapshot?: DailyRecordsSnapshot;
  habitColors?: Partial<HabitColorsConfig>;
  onNavigate: (tab: MonaTab) => void;
}

export const WeightMeasuresChart: React.FC<ChartNavigationProps> = ({
  profile,
  snapshot,
  habitColors,
  onNavigate,
}) => {
  const accent = habitColors?.bodyMetrics || DEFAULT_HABIT_COLORS.bodyMetrics;
  const weightLogs = (snapshot?.allBodyMetrics || []).filter((w) => w.weightKg !== undefined).slice(0, 6).reverse();
  const latestWeight = snapshot?.latestWeightKg ?? profile.currentWeightKg;
  const hasWeight = latestWeight !== undefined;
  const bmi = calculateBmi(latestWeight, profile.heightCm);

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
              {weightLogs.length > 1
                ? `${weightLogs.length} registros recentes`
                : hasWeight
                  ? 'Peso base registrado'
                  : 'Aguardando primeiro registro'}
            </p>
          </div>
        </div>

        <div className="text-right shrink-0">
          <p className="font-mono text-xl font-medium tabular-nums text-[#23112B] dark:text-[#F6EFF9]">
            {hasWeight ? `${latestWeight} kg` : '—'}
          </p>
          <p className="font-mono text-[11px] tabular-nums text-[#64506F] dark:text-[#B79FC9]">
            {bmi !== null ? `IMC ${bmi}` : profile.heightCm ? `${profile.heightCm} cm` : 'Sem altura'}
          </p>
        </div>
      </div>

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

          {weightLogs.length >= 2 ? (
            (() => {
              const weights = weightLogs.map((w) => w.weightKg as number);
              const minW = Math.min(...weights) - 1;
              const maxW = Math.max(...weights) + 1;
              const span = Math.max(1, maxW - minW);
              const points = weightLogs.map((w, idx) => {
                const x = 36 + (idx * 288) / Math.max(1, weightLogs.length - 1);
                const y = 90 - (((w.weightKg as number) - minW) / span) * 62;
                return { x, y, val: w.weightKg as number, dateKey: w.dateKey.slice(5) };
              });
              const polyline = points.map((p) => `${p.x},${p.y}`).join(' ');
              return (
                <>
                  <polyline
                    fill="none"
                    stroke={accent}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={polyline}
                  />
                  {points.map((p, idx) => (
                    <g key={`${p.dateKey}-${idx}`}>
                      <circle cx={p.x} cy={p.y} r="4.5" fill={accent} />
                      <text
                        x={p.x}
                        y="118"
                        textAnchor="middle"
                        fontSize="10"
                        fill="currentColor"
                        fillOpacity="0.75"
                        className="font-mono"
                      >
                        {p.dateKey}
                      </text>
                    </g>
                  ))}
                </>
              );
            })()
          ) : hasWeight ? (
            <>
              <line
                x1="28"
                y1="66"
                x2="332"
                y2="66"
                stroke={accent}
                strokeOpacity="0.45"
                strokeWidth="2"
                strokeDasharray="5 5"
              />
              <circle cx="38" cy="66" r="10" fill={accent} fillOpacity="0.18" />
              <circle cx="38" cy="66" r="5" fill={accent} />
              <text
                x="56"
                y="62"
                fontSize="11"
                fill="currentColor"
                className="font-mono tabular-nums"
              >
                Base: {latestWeight} kg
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

export const CaloriesProteinChart: React.FC<ChartNavigationProps> = ({
  profile,
  snapshot,
  habitColors,
  onNavigate,
}) => {
  const accent = habitColors?.nutrition || DEFAULT_HABIT_COLORS.nutrition;
  const kcal = snapshot?.caloriesTodayKcal ?? 0;
  const prot = snapshot?.proteinTodayG ?? 0;
  const calGoal = profile.dailyCaloriesGoalKcal || 2000;
  const protGoal = profile.dailyProteinGoalG || 100;
  const calRatio = Math.min(1, Math.max(0, kcal / calGoal));
  const protRatio = Math.min(1, Math.max(0, prot / protGoal));
  const percent = Math.round(calRatio * 100);

  const outerRadius = 44;
  const outerCirc = 2 * Math.PI * outerRadius;
  const innerRadius = 31;
  const innerCirc = 2 * Math.PI * innerRadius;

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
            <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">
              {snapshot?.mealsTodayCount
                ? `${snapshot.mealsTodayCount} refeição(ões) hoje`
                : 'Consumo de hoje'}
            </p>
          </div>
        </div>

        <span className="font-mono text-sm font-medium tabular-nums text-[#23112B] dark:text-[#F6EFF9] shrink-0">
          {kcal} kcal
        </span>
      </div>

      <div className="flex items-center gap-5">
        <svg
          viewBox="0 0 110 110"
          role="img"
          aria-label={`Anel de calorias em ${percent}%`}
          className="w-24 h-24 shrink-0"
        >
          <circle
            cx="55"
            cy="55"
            r={outerRadius}
            fill="none"
            stroke="#E6DAEE"
            className="dark:stroke-[#3A2447]"
            strokeWidth="8"
          />
          {calRatio > 0 && (
            <circle
              cx="55"
              cy="55"
              r={outerRadius}
              fill="none"
              stroke={accent}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={outerCirc}
              strokeDashoffset={outerCirc * (1 - calRatio)}
              transform="rotate(-90 55 55)"
            />
          )}
          <circle
            cx="55"
            cy="55"
            r={innerRadius}
            fill="none"
            stroke="#E6DAEE"
            className="dark:stroke-[#3A2447]"
            strokeWidth="7"
          />
          {protRatio > 0 && (
            <circle
              cx="55"
              cy="55"
              r={innerRadius}
              fill="none"
              stroke="#5B2358"
              className="dark:stroke-[#C9A7E8]"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={innerCirc}
              strokeDashoffset={innerCirc * (1 - protRatio)}
              transform="rotate(-90 55 55)"
            />
          )}
          <text
            x="55"
            y="53"
            textAnchor="middle"
            fontSize="15"
            fontWeight="600"
            className="fill-[#23112B] dark:fill-[#F6EFF9] font-mono tabular-nums"
          >
            {percent}%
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
                {kcal} {profile.dailyCaloriesGoalKcal ? `/ ${profile.dailyCaloriesGoalKcal}` : ''} kcal
              </span>
            </div>
            <div className="h-2 rounded-full bg-[#F3ECF8] dark:bg-[#261630] overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${Math.round(calRatio * 100)}%`, backgroundColor: accent }}
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#23112B] dark:text-[#F6EFF9]">Proteínas</span>
              <span className="font-mono tabular-nums text-[#64506F] dark:text-[#B79FC9]">
                {prot} {profile.dailyProteinGoalG ? `/ ${profile.dailyProteinGoalG}` : ''} g
              </span>
            </div>
            <div className="h-2 rounded-full bg-[#F3ECF8] dark:bg-[#261630] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#5B2358] dark:bg-[#C9A7E8] transition-all"
                style={{ width: `${Math.round(protRatio * 100)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#E6DAEE] dark:border-[#3A2447]">
        <span className="text-xs text-[#64506F] dark:text-[#B79FC9]">
          {kcal > 0 ? 'Cálculo pela tabela TACO' : 'Registre refeições para preencher'}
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

export const ActivityWeeklyChart: React.FC<ChartNavigationProps> = ({
  snapshot,
  habitColors,
  onNavigate,
}) => {
  const accent = habitColors?.activity || DEFAULT_HABIT_COLORS.activity;
  const weekData = snapshot?.weeklyActivityByDay || [
    { dateKey: '1', label: 'Seg', minutes: 0 },
    { dateKey: '2', label: 'Ter', minutes: 0 },
    { dateKey: '3', label: 'Qua', minutes: 0 },
    { dateKey: '4', label: 'Qui', minutes: 0 },
    { dateKey: '5', label: 'Sex', minutes: 0 },
    { dateKey: '6', label: 'Sáb', minutes: 0 },
    { dateKey: '7', label: 'Dom', minutes: 0 },
  ];
  const totalWeekMinutes = snapshot?.weeklyActivityMinutesTotal ?? 0;
  const maxDayMin = Math.max(60, ...weekData.map((d) => d.minutes));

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
          {totalWeekMinutes} min
        </span>
      </div>

      <svg
        viewBox="0 0 360 130"
        role="img"
        aria-label={`Gráfico semanal de atividade física: ${totalWeekMinutes} minutos`}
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
        {weekData.map((day, idx) => {
          const x = 22 + idx * 48;
          const barHeight = day.minutes > 0 ? Math.max(8, Math.round((day.minutes / maxDayMin) * 62)) : 4;
          const y = 96 - barHeight;
          return (
            <g key={day.dateKey}>
              <rect
                x={x}
                y="34"
                width="24"
                height="62"
                rx="6"
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.16"
                strokeDasharray="3 3"
              />
              <rect
                x={x}
                y={y}
                width="24"
                height={barHeight}
                rx="4"
                fill={accent}
                fillOpacity={day.minutes > 0 ? 0.9 : 0.25}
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
                {day.label}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#E6DAEE] dark:border-[#3A2447]">
        <span className="text-xs text-[#64506F] dark:text-[#B79FC9]">
          {totalWeekMinutes > 0
            ? `${snapshot?.weeklyWorkoutDaysCompleted || 0} dia(s) ativo(s) esta semana`
            : 'Sem treinos na semana atual'}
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

export const HydrationGaugeChart: React.FC<ChartNavigationProps> = ({
  profile,
  snapshot,
  habitColors,
  onNavigate,
}) => {
  const accent = habitColors?.hydration || DEFAULT_HABIT_COLORS.hydration;
  const currentMl = snapshot?.waterTodayMl ?? 0;
  const ratio = buildHydrationGaugeRatio(currentMl, profile.dailyWaterGoalMl);
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - ratio);
  const filledCups = Math.min(4, Math.floor(currentMl / Math.max(250, profile.dailyWaterGoalMl / 4)));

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
          aria-label={`Indicador de hidratação: ${currentMl} de ${profile.dailyWaterGoalMl} ml`}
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
            stroke={accent}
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
            fontSize="13"
            fontWeight="600"
            className="fill-[#23112B] dark:fill-[#F6EFF9] font-mono tabular-nums"
          >
            {currentMl} ml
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
            {[1, 2, 3, 4].map((cup) => {
              const isFilled = cup <= filledCups;
              return (
                <div
                  key={cup}
                  style={isFilled ? { backgroundColor: accent, borderColor: accent } : undefined}
                  className={`h-8 rounded-lg border ${
                    isFilled
                      ? 'opacity-90'
                      : 'border-dashed border-[#B892D6]/60 dark:border-[#3A2447] bg-[#FAF7FB] dark:bg-[#120A17]'
                  }`}
                />
              );
            })}
          </div>
          <p className="text-xs text-[#64506F] dark:text-[#B79FC9]">
            {snapshot?.todayHydration.length
              ? `${snapshot.todayHydration.length} registro(s) hoje`
              : 'Nenhum copo registrado hoje'}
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

export const SleepMoodChart: React.FC<ChartNavigationProps> = ({
  profile,
  snapshot,
  habitColors,
  onNavigate,
}) => {
  const sleepAccent = habitColors?.sleep || DEFAULT_HABIT_COLORS.sleep;
  const plannedHours =
    profile.dailySleepGoalHours ??
    calculateSleepWindowHours(profile.wakeTimeHabitual, profile.sleepTimeHabitual);
  const loggedSleepHours =
    snapshot && snapshot.sleepMinutesToday > 0
      ? Math.round((snapshot.sleepMinutesToday / 60) * 10) / 10
      : null;
  const moodScore = snapshot?.latestMoodScore;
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
          {loggedSleepHours !== null
            ? `${loggedSleepHours}h`
            : plannedHours !== null
              ? `${plannedHours}h`
              : '—'}
        </span>
      </div>

      <svg
        viewBox="0 0 360 115"
        role="img"
        aria-label="Gráfico de ritmo de sono e humor"
        className="w-full h-28 text-[#64506F] dark:text-[#B79FC9]"
      >
        <rect
          x="16"
          y="24"
          width="328"
          height="46"
          rx="12"
          fill={sleepAccent}
          fillOpacity="0.14"
        />
        <line
          x1="28"
          y1="47"
          x2="332"
          y2="47"
          stroke={sleepAccent}
          strokeOpacity="0.55"
          strokeDasharray="4 4"
        />
        <text
          x="180"
          y="51"
          textAnchor="middle"
          fontSize="11"
          fill="currentColor"
          fillOpacity="0.9"
        >
          {loggedSleepHours !== null || moodScore !== undefined
            ? `Sono hoje: ${loggedSleepHours ?? '—'}h · Humor: ${moodScore ? `${moodScore}/5` : '—'}`
            : hasSchedule
              ? `Alvo habitual de ${plannedHours}h · Sem registros hoje`
              : 'Sem registros de sono e humor hoje'}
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
          Configure horários e metas no Perfil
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
