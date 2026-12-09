import { range } from '../dates.js';

/** Fechas en que el hábito cuenta como hecho (con meta de cantidad, solo si se alcanzó). */
export function habitDates(state, habit) {
  return state.habitLogs.filter(l => l.habitId === habit.id && (!habit.goalQty || (l.qty || 0) >= habit.goalQty)).map(l => l.date);
}
/** Días de pausa del hábito (no rompen la racha ni cuentan como fallo). */
export function pauseDays(habit) {
  const out = new Set(); for (const p of habit.pauses || []) for (const d of range(p.from, p.to)) out.add(d); return out;
}
