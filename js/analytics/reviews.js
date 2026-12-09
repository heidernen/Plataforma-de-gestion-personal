import { addDays, weekStart, dow, range } from '../dates.js';

/** Lunes de la semana que toca revisar: la en curso si hoy es domingo; si no, la anterior. */
export function reviewTarget(todayIso) {
  const ws = weekStart(todayIso);
  return dow(todayIso) === 6 ? ws : addDays(ws, -7);
}

export function reviewPending(state, todayIso) {
  const target = reviewTarget(todayIso), days = new Set(range(target, addDays(target, 6)));
  const active = state.habitLogs.some(l => days.has(l.date)) || state.tasks.some(t => t.doneOn && days.has(t.doneOn)) || state.transactions.some(t => days.has(t.date));
  return active && !state.reviews.some(r => r.period === 'week' && r.start === target);
}
