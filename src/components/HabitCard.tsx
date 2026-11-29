import { Check, Flame, Pencil, Trash2 } from 'lucide-react';
import { DaySummary, Habit } from '../types/habit';
import { calculateBestStreak, calculateCurrentStreak } from '../utils/dateUtils';

interface HabitCardProps {
  habit: Habit;
  selectedDateKey: string;
  weekDays: DaySummary[];
  onToggleDate: (habitId: string, dateKey: string) => void;
  onEdit: (habit: Habit) => void;
  onDelete: (habitId: string) => void;
}

export function HabitCard({
  habit,
  selectedDateKey,
  weekDays,
  onToggleDate,
  onEdit,
  onDelete,
}: HabitCardProps) {
  const isCompletedOnSelected = habit.completedDates.includes(selectedDateKey);
  const currentStreak = calculateCurrentStreak(habit.completedDates);
  const bestStreak = calculateBestStreak(habit.completedDates);
  const completedThisWeek = weekDays.filter((d) => habit.completedDates.includes(d.dateKey)).length;

  return (
    <article
      className={`group rounded-2xl border p-5 transition-colors duration-150 ${
        isCompletedOnSelected
          ? 'border-emerald-200 bg-emerald-50/40 dark:border-emerald-900/70 dark:bg-emerald-950/20'
          : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>{habit.category}</span>
            <span aria-hidden="true">·</span>
            <span>{habit.timeOfDay}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{completedThisWeek}/7 this week</span>
          </div>

          <h3
            className={`mt-1.5 text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100 ${
              isCompletedOnSelected ? 'line-through decoration-emerald-500/60 decoration-1' : ''
            }`}
          >
            {habit.title}
          </h3>

          {habit.cue && (
            <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {habit.cue}
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleDate(habit.id, selectedDateKey)}
            aria-pressed={isCompletedOnSelected}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 active:scale-[0.98] ${
              isCompletedOnSelected
                ? 'bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400'
                : 'border border-slate-300 bg-white text-slate-800 hover:border-slate-400 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-slate-600 dark:hover:bg-slate-700'
            }`}
          >
            <Check className="h-4 w-4 shrink-0" strokeWidth={2.25} aria-hidden="true" />
            <span>{isCompletedOnSelected ? 'Completed' : 'Check in'}</span>
          </button>

          <button
            type="button"
            onClick={() => onEdit(habit)}
            aria-label={`Edit ${habit.title}`}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onDelete(habit.id)}
            aria-label={`Delete ${habit.title}`}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 transition-colors duration-150 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 dark:border-slate-800/80 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4 text-xs font-medium">
          <span
            className={`inline-flex items-center gap-1.5 font-mono tabular-nums ${
              currentStreak > 0
                ? 'text-amber-700 dark:text-amber-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Flame
              className={`h-3.5 w-3.5 ${
                currentStreak > 0
                  ? 'fill-amber-500 text-amber-600 dark:fill-amber-400 dark:text-amber-400'
                  : 'text-slate-400 dark:text-slate-500'
              }`}
              aria-hidden="true"
            />
            <span>
              {currentStreak} {currentStreak === 1 ? 'day' : 'days'} streak
            </span>
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
            ·
          </span>
          <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
            Best {bestStreak}d
          </span>
        </div>

        <div className="grid grid-cols-7 gap-1.5" role="group" aria-label={`Weekly check-ins for ${habit.title}`}>
          {weekDays.map((day) => {
            const checked = habit.completedDates.includes(day.dateKey);
            const isSelected = day.dateKey === selectedDateKey;
            return (
              <button
                key={day.dateKey}
                type="button"
                disabled={day.isFuture}
                onClick={() => onToggleDate(habit.id, day.dateKey)}
                aria-label={`${habit.title} on ${day.fullLabel}: ${checked ? 'completed' : 'not completed'}`}
                aria-pressed={checked}
                title={`${day.fullLabel}${checked ? ' (Completed)' : ''}`}
                className={`flex h-10 min-w-[36px] flex-col items-center justify-center rounded-lg text-[11px] font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-emerald-600 ${
                  day.isFuture
                    ? 'cursor-not-allowed bg-slate-50 text-slate-300 dark:bg-slate-800/40 dark:text-slate-600'
                    : checked
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400'
                      : isSelected
                        ? 'border border-slate-400 bg-slate-100 text-slate-900 hover:bg-slate-200 dark:border-slate-500 dark:bg-slate-800 dark:text-slate-100'
                        : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:bg-slate-800'
                }`}
              >
                <span className="leading-none">{day.dayShort.slice(0, 1)}</span>
                <span className="mt-1 h-1.5 w-1.5 rounded-full bg-current opacity-80" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </div>
    </article>
  );
}
