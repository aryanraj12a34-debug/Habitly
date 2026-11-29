import {
  BarChart3,
  CheckCircle2,
  Download,
  Flame,
  ListChecks,
  Moon,
  Plus,
  RotateCcw,
  Search,
  Sun,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { HabitCard } from './components/HabitCard';
import { HabitModal } from './components/HabitModal';
import { WeeklyProgressChart } from './components/WeeklyProgressChart';
import { createStarterHabits } from './data/defaultHabits';
import { Habit, HabitCategory, ThemeMode, TimeOfDay } from './types/habit';
import {
  buildWeeklySummary,
  calculateBestStreak,
  calculateCurrentStreak,
  formatReadableDate,
  getTodayKey,
} from './utils/dateUtils';

const HABITS_STORAGE_KEY = 'habitly_habits_v1';
const THEME_STORAGE_KEY = 'habitly_theme_v1';

const CATEGORY_FILTERS: Array<'All' | HabitCategory> = [
  'All',
  'Health',
  'Focus',
  'Learning',
  'Fitness',
  'Mindfulness',
];

const STATUS_FILTERS: Array<{ id: 'all' | 'pending' | 'completed'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'completed', label: 'Completed' },
];

function loadInitialHabits(): Habit[] {
  try {
    const raw = window.localStorage.getItem(HABITS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch {
    // Fall back to starter habits if localStorage is unavailable or malformed
  }
  return createStarterHabits();
}

function loadInitialTheme(): ThemeMode {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') {
      return stored;
    }
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // Default to light mode
  }
  return 'light';
}

export default function App() {
  const [habits, setHabits] = useState<Habit[]>(loadInitialHabits);
  const [theme, setTheme] = useState<ThemeMode>(loadInitialTheme);
  const [weekOffset, setWeekOffset] = useState<number>(0);
  const [selectedDateKey, setSelectedDateKey] = useState<string>(getTodayKey);
  const [categoryFilter, setCategoryFilter] = useState<'All' | HabitCategory>('All');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, [theme]);

  useEffect(() => {
    try {
      window.localStorage.setItem(HABITS_STORAGE_KEY, JSON.stringify(habits));
    } catch {
      // Ignore storage errors
    }
  }, [habits]);

  const activeHabits = useMemo(() => habits.filter((h) => !h.archived), [habits]);

  const weekDays = useMemo(
    () => buildWeeklySummary(activeHabits, weekOffset),
    [activeHabits, weekOffset]
  );

  // Keep selectedDateKey inside the visible week when changing weeks
  const handleChangeWeek = (nextOffset: number) => {
    const clampedOffset = Math.min(0, nextOffset);
    setWeekOffset(clampedOffset);
    const nextWeekDays = buildWeeklySummary(activeHabits, clampedOffset);
    if (clampedOffset === 0) {
      setSelectedDateKey(getTodayKey());
    } else {
      setSelectedDateKey(nextWeekDays[0].dateKey);
    }
  };

  const handleToggleDate = (habitId: string, dateKey: string) => {
    const todayKey = getTodayKey();
    if (dateKey > todayKey) return;

    setHabits((prev) =>
      prev.map((habit) => {
        if (habit.id !== habitId) return habit;
        const exists = habit.completedDates.includes(dateKey);
        return {
          ...habit,
          completedDates: exists
            ? habit.completedDates.filter((d) => d !== dateKey)
            : [...habit.completedDates, dateKey],
        };
      })
    );
  };

  const handleSaveHabit = (payload: {
    title: string;
    cue: string;
    category: HabitCategory;
    timeOfDay: TimeOfDay;
  }) => {
    if (editingHabit) {
      setHabits((prev) =>
        prev.map((h) =>
          h.id === editingHabit.id
            ? {
                ...h,
                title: payload.title,
                cue: payload.cue,
                category: payload.category,
                timeOfDay: payload.timeOfDay,
              }
            : h
        )
      );
      setEditingHabit(null);
      return;
    }

    const newHabit: Habit = {
      id: `habit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: payload.title,
      cue: payload.cue,
      category: payload.category,
      timeOfDay: payload.timeOfDay,
      completedDates: [],
      createdAt: getTodayKey(),
    };
    setHabits((prev) => [newHabit, ...prev]);
  };

  const handleDeleteHabit = (habitId: string) => {
    setHabits((prev) => prev.filter((h) => h.id !== habitId));
  };

  const handleResetDemo = () => {
    setHabits(createStarterHabits());
    setWeekOffset(0);
    setSelectedDateKey(getTodayKey());
    setCategoryFilter('All');
    setStatusFilter('all');
    setSearchQuery('');
  };

  const handleExportJson = () => {
    const dataStr = JSON.stringify(habits, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `habitly-backup-${getTodayKey()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Computed metrics
  const selectedDaySummary = useMemo(() => {
    const completed = activeHabits.filter((h) =>
      h.completedDates.includes(selectedDateKey)
    ).length;
    const total = activeHabits.length;
    const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);
    return { completed, total, percentage };
  }, [activeHabits, selectedDateKey]);

  const streakStats = useMemo(() => {
    if (activeHabits.length === 0) {
      return { activeStreakCount: 0, longestCurrent: 0, longestEver: 0 };
    }
    const currents = activeHabits.map((h) => calculateCurrentStreak(h.completedDates));
    const bests = activeHabits.map((h) => calculateBestStreak(h.completedDates));
    return {
      activeStreakCount: currents.filter((s) => s > 0).length,
      longestCurrent: Math.max(0, ...currents),
      longestEver: Math.max(0, ...bests),
    };
  }, [activeHabits]);

  const weeklyAverage = useMemo(() => {
    const elapsed = weekDays.filter((d) => !d.isFuture);
    const done = elapsed.reduce((sum, d) => sum + d.completedCount, 0);
    const total = elapsed.reduce((sum, d) => sum + d.totalCount, 0);
    return total === 0 ? 0 : Math.round((done / total) * 100);
  }, [weekDays]);

  const filteredHabits = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return activeHabits.filter((habit) => {
      if (categoryFilter !== 'All' && habit.category !== categoryFilter) {
        return false;
      }
      const isDone = habit.completedDates.includes(selectedDateKey);
      if (statusFilter === 'completed' && !isDone) return false;
      if (statusFilter === 'pending' && isDone) return false;

      if (query) {
        const matchesTitle = habit.title.toLowerCase().includes(query);
        const matchesCue = habit.cue.toLowerCase().includes(query);
        const matchesCategory = habit.category.toLowerCase().includes(query);
        return matchesTitle || matchesCue || matchesCategory;
      }
      return true;
    });
  }, [activeHabits, categoryFilter, statusFilter, searchQuery, selectedDateKey]);

  const leaderboardHabits = useMemo(() => {
    return [...activeHabits]
      .map((habit) => ({
        habit,
        current: calculateCurrentStreak(habit.completedDates),
        best: calculateBestStreak(habit.completedDates),
      }))
      .sort((a, b) => b.current - a.current || b.best - a.best);
  }, [activeHabits]);

  const ringRadius = 18;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (selectedDaySummary.percentage / 100) * ringCircumference;

  return (
    <div className="min-h-screen bg-slate-50 pb-20 text-slate-900 transition-colors duration-150 dark:bg-slate-950 dark:text-slate-100 md:pb-12">
      {/* Three-Zone Top Bar */}
      <header className="border-b border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95 md:sticky md:top-0 md:z-30">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <a
            href="#overview"
            className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 dark:text-white"
          >
            Habitly
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-400 md:flex"
          >
            <a
              href="#overview"
              className="whitespace-nowrap shrink-0 underline-offset-4 transition-colors hover:text-slate-900 hover:underline dark:hover:text-white"
            >
              Overview
            </a>
            <a
              href="#habits"
              className="whitespace-nowrap shrink-0 underline-offset-4 transition-colors hover:text-slate-900 hover:underline dark:hover:text-white"
            >
              Habit Cards
            </a>
            <a
              href="#weekly-chart"
              className="whitespace-nowrap shrink-0 underline-offset-4 transition-colors hover:text-slate-900 hover:underline dark:hover:text-white"
            >
              Weekly Chart
            </a>
            <a
              href="#streaks"
              className="whitespace-nowrap shrink-0 underline-offset-4 transition-colors hover:text-slate-900 hover:underline dark:hover:text-white"
            >
              Streaks
            </a>
          </nav>

          <div className="flex shrink-0 items-center">
            <button
              type="button"
              onClick={() => {
                setEditingHabit(null);
                setIsModalOpen(true);
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>New Habit</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-8 lg:px-8">
        {/* Workspace Header + Theme Switch */}
        <section id="overview" className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>{formatReadableDate(selectedDateKey)}</span>
              <span className="mx-1.5" aria-hidden="true">
                ·
              </span>
              <span>
                {selectedDateKey === getTodayKey() ? 'Today' : 'Selected Day'}
              </span>
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 text-balance dark:text-white sm:text-3xl">
              Daily Habit Tracker
            </h1>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-auto">
            <div
              role="group"
              aria-label="Color theme"
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900"
            >
              <button
                type="button"
                onClick={() => setTheme('light')}
                aria-pressed={theme === 'light'}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  theme === 'light'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Light</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                aria-pressed={theme === 'dark'}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  theme === 'dark'
                    ? 'bg-slate-100 text-slate-950'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Dark</span>
              </button>
            </div>
          </div>
        </section>

        {/* 4-Column Summary KPI Strip */}
        <section
          aria-label="Habit summary metrics"
          className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4"
        >
          <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Daily Completion
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-white">
                {selectedDaySummary.percentage}%
              </p>
              <p className="mt-0.5 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {selectedDaySummary.completed} of {selectedDaySummary.total} done
              </p>
            </div>

            <svg
              width="48"
              height="48"
              viewBox="0 0 48 48"
              className="-rotate-90 shrink-0"
              aria-hidden="true"
            >
              <circle
                cx="24"
                cy="24"
                r={ringRadius}
                fill="none"
                strokeWidth="4"
                className="stroke-slate-100 dark:stroke-slate-800"
              />
              <circle
                cx="24"
                cy="24"
                r={ringRadius}
                fill="none"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                className="stroke-emerald-600 transition-all duration-300 dark:stroke-emerald-500"
              />
            </svg>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Active Streaks
            </p>
            <p className="mt-1 font-mono text-2xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-white">
              {streakStats.activeStreakCount}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              of {activeHabits.length} habits active
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Best Streak
            </p>
            <p className="mt-1 font-mono text-2xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-white">
              {streakStats.longestEver}d
            </p>
            <p className="mt-0.5 font-mono text-xs tabular-nums text-amber-700 dark:text-amber-400">
              Current top: {streakStats.longestCurrent}d
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Weekly Average
            </p>
            <p className="mt-1 font-mono text-2xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-white">
              {weeklyAverage}%
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              across elapsed days
            </p>
          </div>
        </section>

        {/* Horizontal 7-Day Date Selector */}
        <section aria-label="Week day selector" className="mt-6">
          <div className="grid grid-cols-7 gap-2 rounded-2xl border border-slate-200 bg-white p-2 dark:border-slate-800 dark:bg-slate-900">
            {weekDays.map((day) => {
              const isSelected = day.dateKey === selectedDateKey;
              return (
                <button
                  key={day.dateKey}
                  type="button"
                  disabled={day.isFuture}
                  onClick={() => setSelectedDateKey(day.dateKey)}
                  aria-pressed={isSelected}
                  className={`flex min-h-[56px] flex-col items-center justify-center rounded-xl px-1 py-2 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 disabled:cursor-not-allowed disabled:opacity-40 ${
                    isSelected
                      ? 'bg-slate-900 text-white dark:bg-emerald-500 dark:text-slate-950'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="text-[11px] font-medium uppercase tracking-wide opacity-80">
                    {day.dayShort}
                  </span>
                  <span className="mt-0.5 font-mono text-base font-semibold tabular-nums">
                    {day.dayNumber}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Main 2-Column Workspace */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Column: Habit Cards + Filters */}
          <section id="habits" aria-labelledby="habits-heading" className="lg:col-span-7">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2
                  id="habits-heading"
                  className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white"
                >
                  Habit Cards
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Check off habits for {formatReadableDate(selectedDateKey)}
                </p>
              </div>

              <div
                role="group"
                aria-label="Filter by completion status"
                className="inline-flex items-center gap-1 self-start rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900"
              >
                {STATUS_FILTERS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setStatusFilter(item.id)}
                    className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      statusFilter === item.id
                        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Search + Category Filter Row */}
            <div className="mt-4 flex flex-col gap-3">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search habits by title or cue..."
                  aria-label="Search habits"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              </div>

              <div
                role="group"
                aria-label="Filter by category"
                className="flex flex-wrap items-center gap-1.5"
              >
                {CATEGORY_FILTERS.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      categoryFilter === cat
                        ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950'
                        : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Habit Cards Stack */}
            <div className="mt-5 space-y-3.5">
              {activeHabits.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900">
                  <CheckCircle2
                    className="mx-auto h-9 w-9 text-slate-400 dark:text-slate-500"
                    aria-hidden="true"
                  />
                  <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
                    No habits tracked yet
                  </h3>
                  <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                    Create your first daily habit to begin building streaks and tracking weekly
                    progress.
                  </p>
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingHabit(null);
                        setIsModalOpen(true);
                      }}
                      className="min-h-[44px] rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-emerald-700 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
                    >
                      Add First Habit
                    </button>
                    <button
                      type="button"
                      onClick={handleResetDemo}
                      className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      Load Sample Habits
                    </button>
                  </div>
                </div>
              ) : filteredHabits.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    No habits match the current filters.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryFilter('All');
                      setStatusFilter('all');
                      setSearchQuery('');
                    }}
                    className="mt-3 min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    Clear Filters
                  </button>
                </div>
              ) : (
                filteredHabits.map((habit) => (
                  <HabitCard
                    key={habit.id}
                    habit={habit}
                    selectedDateKey={selectedDateKey}
                    weekDays={weekDays}
                    onToggleDate={handleToggleDate}
                    onEdit={(target) => {
                      setEditingHabit(target);
                      setIsModalOpen(true);
                    }}
                    onDelete={handleDeleteHabit}
                  />
                ))
              )}
            </div>
          </section>

          {/* Right Column: Weekly Chart + Streak Rankings */}
          <aside className="space-y-6 lg:col-span-5">
            <WeeklyProgressChart
              weekDays={weekDays}
              weekOffset={weekOffset}
              selectedDateKey={selectedDateKey}
              habits={activeHabits}
              onChangeWeek={handleChangeWeek}
              onSelectDate={setSelectedDateKey}
            />

            <section
              id="streaks"
              aria-labelledby="streaks-heading"
              className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2
                    id="streaks-heading"
                    className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100"
                  >
                    Streak Leaderboard
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Consecutive days completed through today
                  </p>
                </div>
                <Flame className="h-5 w-5 text-amber-500" aria-hidden="true" />
              </div>

              {leaderboardHabits.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                  Add a habit to start tracking streaks.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                  {leaderboardHabits.map(({ habit, current, best }, index) => (
                    <li
                      key={habit.id}
                      className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs tabular-nums text-slate-400 dark:text-slate-500">
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <span className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                            {habit.title}
                          </span>
                        </div>
                        <p className="mt-0.5 pl-6 text-xs text-slate-500 dark:text-slate-400">
                          {habit.category} · Best {best}d
                        </p>
                      </div>

                      <div className="shrink-0 text-right">
                        <span
                          className={`font-mono text-sm font-semibold tabular-nums ${
                            current > 0
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-slate-400 dark:text-slate-500'
                          }`}
                        >
                          {current}d
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </aside>
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="mx-auto mt-12 max-w-6xl border-t border-slate-200 px-4 py-6 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <p>Habitly · Local browser storage keeps your habits private on this device.</p>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex min-h-[36px] items-center gap-1.5 font-medium text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export JSON</span>
            </button>
            <button
              type="button"
              onClick={handleResetDemo}
              className="inline-flex min-h-[36px] items-center gap-1.5 font-medium text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Restore Sample Data</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar (<= 56px height, thumb-zone compliant) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed right-0 bottom-0 left-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95 md:hidden"
      >
        <div className="grid h-14 grid-cols-4 items-center">
          <a
            href="#habits"
            className="flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-slate-700 dark:text-slate-300"
          >
            <ListChecks className="h-5 w-5" aria-hidden="true" />
            <span>Habits</span>
          </a>
          <a
            href="#weekly-chart"
            className="flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-slate-700 dark:text-slate-300"
          >
            <BarChart3 className="h-5 w-5" aria-hidden="true" />
            <span>Weekly</span>
          </a>
          <a
            href="#streaks"
            className="flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-slate-700 dark:text-slate-300"
          >
            <Flame className="h-5 w-5" aria-hidden="true" />
            <span>Streaks</span>
          </a>
          <button
            type="button"
            onClick={() => {
              setEditingHabit(null);
              setIsModalOpen(true);
            }}
            className="flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400"
          >
            <Plus className="h-5 w-5" aria-hidden="true" />
            <span>Add</span>
          </button>
        </div>
      </nav>

      <HabitModal
        isOpen={isModalOpen}
        editingHabit={editingHabit}
        onClose={() => {
          setIsModalOpen(false);
          setEditingHabit(null);
        }}
        onSave={handleSaveHabit}
      />
    </div>
  );
}
