import { DaySummary, Habit } from '../types/habit';

/**
 * Formats a Date object into a local YYYY-MM-DD string without UTC timezone shifts.
 */
export function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
  return next;
}

export function getTodayKey(): string {
  return toLocalDateKey(new Date());
}

/**
 * Returns the Monday of the week containing the reference date, shifted by weekOffset weeks.
 */
export function getWeekStartDate(weekOffset = 0): Date {
  const today = new Date();
  const dayOfWeek = today.getDay(); // 0 = Sun, 1 = Mon, ...
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() + diffToMonday + weekOffset * 7
  );
  return monday;
}

export function getWeekDateKeys(weekOffset = 0): string[] {
  const monday = getWeekStartDate(weekOffset);
  return Array.from({ length: 7 }, (_, i) => toLocalDateKey(addDays(monday, i)));
}

export function formatWeekRange(weekOffset = 0): string {
  const monday = getWeekStartDate(weekOffset);
  const sunday = addDays(monday, 6);
  const sameMonth = monday.getMonth() === sunday.getMonth();
  const monthFormatter = new Intl.DateTimeFormat('en-US', { month: 'short' });

  if (sameMonth) {
    return `${monthFormatter.format(monday)} ${monday.getDate()} – ${sunday.getDate()}, ${sunday.getFullYear()}`;
  }
  return `${monthFormatter.format(monday)} ${monday.getDate()} – ${monthFormatter.format(sunday)} ${sunday.getDate()}, ${sunday.getFullYear()}`;
}

export function formatReadableDate(dateKey: string): string {
  const date = parseLocalDateKey(dateKey);
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

/**
 * Calculates the active streak ending on today (or yesterday if today is not yet checked off).
 */
export function calculateCurrentStreak(completedDates: string[]): number {
  if (completedDates.length === 0) return 0;

  const dateSet = new Set(completedDates);
  const today = new Date();
  const todayKey = toLocalDateKey(today);
  const yesterdayKey = toLocalDateKey(addDays(today, -1));

  let cursor: Date;
  if (dateSet.has(todayKey)) {
    cursor = today;
  } else if (dateSet.has(yesterdayKey)) {
    cursor = addDays(today, -1);
  } else {
    return 0;
  }

  let streak = 0;
  while (dateSet.has(toLocalDateKey(cursor))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/**
 * Calculates the all-time longest consecutive day streak for a habit.
 */
export function calculateBestStreak(completedDates: string[]): number {
  if (completedDates.length === 0) return 0;

  const uniqueSorted = Array.from(new Set(completedDates)).sort();
  let best = 1;
  let current = 1;

  for (let i = 1; i < uniqueSorted.length; i += 1) {
    const prevDate = parseLocalDateKey(uniqueSorted[i - 1]);
    const expectedNext = toLocalDateKey(addDays(prevDate, 1));
    if (uniqueSorted[i] === expectedNext) {
      current += 1;
      if (current > best) best = current;
    } else {
      current = 1;
    }
  }
  return best;
}

export function buildWeeklySummary(habits: Habit[], weekOffset = 0): DaySummary[] {
  const activeHabits = habits.filter((h) => !h.archived);
  const weekKeys = getWeekDateKeys(weekOffset);
  const todayKey = getTodayKey();
  const dayFormatter = new Intl.DateTimeFormat('en-US', { weekday: 'short' });
  const fullFormatter = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return weekKeys.map((dateKey) => {
    const date = parseLocalDateKey(dateKey);
    const totalCount = activeHabits.length;
    const completedCount = activeHabits.filter((h) => h.completedDates.includes(dateKey)).length;
    const percentage = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);

    return {
      dateKey,
      dayShort: dayFormatter.format(date),
      dayNumber: date.getDate(),
      fullLabel: fullFormatter.format(date),
      completedCount,
      totalCount,
      percentage,
      isToday: dateKey === todayKey,
      isFuture: dateKey > todayKey,
    };
  });
}
