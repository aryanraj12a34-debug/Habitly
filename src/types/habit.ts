export type HabitCategory = 'Health' | 'Focus' | 'Learning' | 'Mindfulness' | 'Fitness';

export type TimeOfDay = 'Morning' | 'Afternoon' | 'Evening' | 'Anytime';

export type ThemeMode = 'light' | 'dark';

export interface Habit {
  id: string;
  title: string;
  cue: string;
  category: HabitCategory;
  timeOfDay: TimeOfDay;
  /** Array of local ISO dates (YYYY-MM-DD) when the habit was completed */
  completedDates: string[];
  createdAt: string;
  archived?: boolean;
}

export interface DaySummary {
  dateKey: string;
  dayShort: string;
  dayNumber: number;
  fullLabel: string;
  completedCount: number;
  totalCount: number;
  percentage: number;
  isToday: boolean;
  isFuture: boolean;
}
