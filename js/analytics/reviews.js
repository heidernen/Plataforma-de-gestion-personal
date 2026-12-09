import { addDays, weekStart, dow, range } from '../dates.js';

const hasActivity = (state, start) => {
  const days = new Set(range(start, addDays(start, 6)));
  return state.habitLogs.some(l => days.has(l.date)) || state.tasks.some(t => t.doneOn && days.has(t.doneOn)) || state.transactions.some(t => days.has(t.date));
};
const reviewed = (state, start) => state.reviews.some(r => r.period === 'week' && r.start === start);

/** Con `state`, también rescata la semana anterior si se saltó (primero la más antigua). */
export function reviewTarget(todayIso, state) {
  const base = reviewTarget0(todayIso);
  if (state) { const prev = addDays(base, -7); if (!reviewed(state, prev) && hasActivity(state, prev)) return prev; }
  return base;
}
const reviewTarget0 = todayIso => { const ws = weekStart(todayIso); return dow(todayIso) === 6 ? ws : addDays(ws, -7); };

export function reviewPending(state, todayIso) {
  const target = reviewTarget(todayIso, state);
  if (!reviewed(state, target) && hasActivity(state, target)) return true;
  const base = reviewTarget0(todayIso); // la semana base también cuenta si quedó sin revisar
  return target !== base && !reviewed(state, base) && hasActivity(state, base);
}
