import { Habit } from '../types/habit';
import { addDays, toLocalDateKey } from '../utils/dateUtils';

function daysAgo(offset: number): string {
  return toLocalDateKey(addDays(new Date(), -offset));
}

export function createStarterHabits(): Habit[] {
  return [
    {
      id: 'habit-hydrate',
      title: 'Drink 2L of water',
      cue: 'Start with a full glass right after waking up',
      category: 'Health',
      timeOfDay: 'Morning',
      completedDates: [daysAgo(6), daysAgo(5), daysAgo(4), daysAgo(3), daysAgo(2), daysAgo(1), daysAgo(0)],
      createdAt: daysAgo(14),
    },
    {
      id: 'habit-deep-work',
      title: '90-minute deep focus block',
      cue: 'Phone in another room before checking messages',
      category: 'Focus',
      timeOfDay: 'Morning',
      completedDates: [daysAgo(5), daysAgo(4), daysAgo(3), daysAgo(2), daysAgo(1)],
      createdAt: daysAgo(12),
    },
    {
      id: 'habit-reading',
      title: 'Read 20 pages',
      cue: 'Non-fiction or technical book with coffee or tea',
      category: 'Learning',
      timeOfDay: 'Evening',
      completedDates: [daysAgo(6), daysAgo(4), daysAgo(3), daysAgo(2), daysAgo(1), daysAgo(0)],
      createdAt: daysAgo(10),
    },
    {
      id: 'habit-movement',
      title: '30-minute walk or run',
      cue: 'Step outside right after lunch for daylight',
      category: 'Fitness',
      timeOfDay: 'Afternoon',
      completedDates: [daysAgo(6), daysAgo(5), daysAgo(3), daysAgo(1)],
      createdAt: daysAgo(9),
    },
    {
      id: 'habit-journal',
      title: 'Evening reflection note',
      cue: 'Write 3 lines on what went well before sleep',
      category: 'Mindfulness',
      timeOfDay: 'Evening',
      completedDates: [daysAgo(4), daysAgo(3), daysAgo(2), daysAgo(1), daysAgo(0)],
      createdAt: daysAgo(8),
    },
  ];
}
