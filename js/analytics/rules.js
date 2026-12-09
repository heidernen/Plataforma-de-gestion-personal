// Repeticiones: movimientos, tareas y eventos que se generan solos a partir de una regla.
import { addDays, dow, daysInMonth } from '../dates.js';

const matches = (rule, d) => {
  if (rule.every === 'daily') return true;
  if (rule.every === 'weekly') return dow(d) === dow(rule.startOn);
  return Number(d.slice(8)) === Math.min(Number(rule.startOn.slice(8)), daysInMonth(d)); // mensual
};

/** Fechas de la regla en el intervalo (after, upto], sin pasar de `until` ni antes de `startOn`. */
export function occurrences(rule, after, upto) {
  const end = rule.until && rule.until < upto ? rule.until : upto, out = [];
  let from = addDays(after, 1); if (from < rule.startOn) from = rule.startOn;
  for (let d = from; d <= end; d = addDays(d, 1)) if (matches(rule, d)) out.push(d);
  return out;
}

const AHEAD = 7; // tareas y eventos se agendan una semana por delante; los movimientos solo hasta hoy

/** Materializa las reglas hasta hoy. Idempotente: `lastGen` evita repetir (y no revive lo que el usuario borró). */
export function applyRules(state, todayIso) {
  for (const r of state.rules || []) {
    const horizon = r.kind === 'tx' ? todayIso : addDays(todayIso, AHEAD), after = r.lastGen || addDays(r.startOn, -1), t = r.template || {};
    for (const d of occurrences(r, after, horizon)) {
      const id = `${r.id}-${d}`;
      if (r.kind === 'tx') state.transactions.push({ id, date: d, amount: t.amount, type: t.txType || 'expense', category: t.category || 'otros', note: t.note || '', projectId: t.projectId ?? null, recurring: true, ruleId: r.id });
      else if (r.kind === 'task') state.tasks.push({ id, title: t.title, projectId: t.projectId ?? null, due: d, done: false, doneOn: null, estMin: t.estMin ?? 30, priority: t.priority ?? 2, habitId: null, ruleId: r.id });
      else state.events.push({ id, title: t.title, date: d, start: t.start, end: t.end, kind: t.kind || 'personal', projectId: t.projectId ?? null, ruleId: r.id });
    }
    if (!r.lastGen || horizon > r.lastGen) r.lastGen = horizon;
  }
}
