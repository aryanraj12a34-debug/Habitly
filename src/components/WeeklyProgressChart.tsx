import { ChevronLeft, ChevronRight } from 'lucide-react';
import { DaySummary, Habit, HabitCategory } from '../types/habit';
import { formatWeekRange } from '../utils/dateUtils';

interface WeeklyProgressChartProps {
  weekDays: DaySummary[];
  weekOffset: number;
  selectedDateKey: string;
  habits: Habit[];
  onChangeWeek: (nextOffset: number) => void;
  onSelectDate: (dateKey: string) => void;
}

const CATEGORY_ORDER: HabitCategory[] = ['Health', 'Focus', 'Learning', 'Fitness', 'Mindfulness'];

export function WeeklyProgressChart({
  weekDays,
  weekOffset,
  selectedDateKey,
  habits,
  onChangeWeek,
  onSelectDate,
}: WeeklyProgressChartProps) {
  const activeHabits = habits.filter((h) => !h.archived);
  const elapsedDays = weekDays.filter((d) => !d.isFuture);
  const totalCheckIns = elapsedDays.reduce((sum, day) => sum + day.completedCount, 0);
  const totalPossible = elapsedDays.reduce((sum, day) => sum + day.totalCount, 0);
  const weeklyAverage =
    totalPossible === 0 ? 0 : Math.round((totalCheckIns / totalPossible) * 100);

  const categoryBreakdown = CATEGORY_ORDER.map((category) => {
    const categoryHabits = activeHabits.filter((h) => h.category === category);
    if (categoryHabits.length === 0) return null;

    const possible = categoryHabits.length * Math.max(elapsedDays.length, 1);
    const completed = categoryHabits.reduce((sum, habit) => {
      return (
        sum +
        elapsedDays.filter((day) => habit.completedDates.includes(day.dateKey)).length
      );
    }, 0);

    return {
      category,
      count: categoryHabits.length,
      rate: possible === 0 ? 0 : Math.round((completed / possible) * 100),
    };
  }).filter((item): item is NonNullable<typeof item> => item !== null);

  return (
    <section
      id="weekly-chart"
      aria-labelledby="weekly-chart-heading"
      className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2
            id="weekly-chart-heading"
            className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100"
          >
            Weekly Progress
          </h2>
          <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>{formatWeekRange(weekOffset)}</span>
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            <span className="font-mono tabular-nums">
              {totalCheckIns} of {totalPossible} check-ins
            </span>
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onChangeWeek(weekOffset - 1)}
            aria-label="Previous week"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          {weekOffset !== 0 && (
            <button
              type="button"
              onClick={() => onChangeWeek(0)}
              className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              This week
            </button>
          )}

          <button
            type="button"
            disabled={weekOffset >= 0}
            onClick={() => onChangeWeek(weekOffset + 1)}
            aria-label="Next week"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mt-5 flex items-baseline justify-between">
        <div>
          <span className="font-mono text-3xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-slate-100">
            {weeklyAverage}%
          </span>
          <span className="ml-2 text-sm text-slate-500 dark:text-slate-400">
            weekly completion
          </span>
        </div>
      </div>

      {/* Interactive Bar Chart */}
      <div className="mt-6">
        <div className="relative flex h-48 items-end justify-between gap-2 pt-6">
          {/* Horizontal reference guides */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-6 bottom-8 flex flex-col justify-between"
          >
            <div className="border-t border-dashed border-slate-200 dark:border-slate-800" />
            <div className="border-t border-dashed border-slate-200 dark:border-slate-800" />
            <div className="border-t border-slate-200 dark:border-slate-700" />
          </div>

          {weekDays.map((day) => {
            const isSelected = day.dateKey === selectedDateKey;
            const barHeight = day.isFuture ? 0 : Math.max(day.percentage, day.completedCount > 0 ? 8 : 3);

            return (
              <button
                key={day.dateKey}
                type="button"
                disabled={day.isFuture}
                onClick={() => onSelectDate(day.dateKey)}
                aria-label={`${day.fullLabel}: ${day.completedCount} of ${day.totalCount} habits completed (${day.percentage}%)`}
                aria-pressed={isSelected}
                className="group relative z-10 flex h-full flex-1 flex-col items-center justify-end focus-visible:outline-none disabled:cursor-not-allowed"
              >
                <span
                  className={`mb-1.5 font-mono text-[11px] tabular-nums transition-opacity duration-150 ${
                    day.isFuture
                      ? 'text-transparent'
                      : isSelected
                        ? 'font-semibold text-emerald-700 opacity-100 dark:text-emerald-400'
                        : 'text-slate-500 opacity-80 group-hover:opacity-100 dark:text-slate-400'
                  }`}
                >
                  {day.percentage}%
                </span>

                <div className="flex h-32 w-full items-end justify-center px-1">
                  <div
                    style={{ height: `${barHeight}%` }}
                    className={`w-full max-w-[32px] rounded-t-lg transition-all duration-200 ${
                      day.isFuture
                        ? 'h-1 bg-slate-100 dark:bg-slate-800/60'
                        : isSelected
                          ? 'bg-emerald-600 ring-2 ring-emerald-500/30 ring-offset-2 ring-offset-white dark:bg-emerald-500 dark:ring-offset-slate-900'
                          : day.percentage === 100
                            ? 'bg-emerald-500/85 group-hover:bg-emerald-600 dark:bg-emerald-500/80 dark:group-hover:bg-emerald-400'
                            : day.completedCount > 0
                              ? 'bg-slate-800/80 group-hover:bg-slate-900 dark:bg-slate-400/80 dark:group-hover:bg-slate-300'
                              : 'bg-slate-200 group-hover:bg-slate-300 dark:bg-slate-700 dark:group-hover:bg-slate-600'
                    }`}
                  />
                </div>

                <span
                  className={`mt-2 text-xs font-medium whitespace-nowrap ${
                    isSelected
                      ? 'text-slate-900 dark:text-white'
                      : day.isToday
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {day.dayShort}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Category Consistency Breakdown */}
      {categoryBreakdown.length > 0 && (
        <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Consistency by Category
          </h3>
          <div className="mt-3.5 space-y-3">
            {categoryBreakdown.map((item) => (
              <div key={item.category}>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    {item.category}
                    <span className="ml-1.5 text-slate-400 dark:text-slate-500">
                      ({item.count})
                    </span>
                  </span>
                  <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                    {item.rate}%
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    style={{ width: `${item.rate}%` }}
                    className="h-full rounded-full bg-emerald-600 transition-all duration-300 dark:bg-emerald-500"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
