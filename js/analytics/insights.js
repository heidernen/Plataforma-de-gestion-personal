import { categoryBudgets } from './budgets.js';
import { habitDates } from './habits.js';
import { addDays, range, weekStart, diffDays } from '../dates.js';
import { pearson, slope, pctChange } from './stats.js';
import { habitStreak } from './streaks.js';
import { money } from '../format.js';

const avg = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const expenses = (s, a, b) => s.transactions.filter(t => t.type === 'expense' && t.date >= a && t.date <= b);

export function buildInsights(state, todayIso) {
  const out = []; const cur = state.settings.currency;
  const add = i => out.push({ ...i, strength: Math.max(0, Math.min(1, i.strength)) });

  // 1) Cruce hábito ↔ gasto discrecional (ocio) por día
  const days = range(addDays(todayIso, -59), todayIso);
  const registered = new Set(state.transactions.map(t => t.date)); // sin movimientos ≠ gasto 0
  const ocioPorDia = Object.fromEntries(days.map(d => [d, expenses(state, d, d).filter(t => t.category === 'ocio').reduce((a, t) => a + t.amount, 0)]));
  for (const h of state.habits) {
    const logs = new Set(habitDates(state, h));
    const first = [...logs].sort()[0]; if (!first) continue;
    const win = days.filter(d => d >= first && registered.has(d));
    const x = win.map(d => (logs.has(d) ? 1 : 0)), y = win.map(d => ocioPorDia[d]);
    const on = x.filter(v => v === 1).length;
    if (on < 5 || x.length - on < 5) continue;
    const r = pearson(x, y);
    if (r === null || Math.abs(r) < 0.3) continue;
    const con = avg(y.filter((_, i) => x[i] === 1)), sin = avg(y.filter((_, i) => x[i] === 0));
    const menos = r < 0;
    add({ id: `cruce-${h.id}`, area: 'cruce', tone: menos ? 'positivo' : 'atencion',
      title: menos ? `Los días que haces ${h.name} gastas menos en ocio` : `Los días que haces ${h.name} gastas más en ocio`,
      detail: `Con ${h.name} promedias ${money(con, cur)} de ocio al día; sin él, ${money(sin, cur)}. Correlación ${r.toFixed(2)} en ${x.length} días con registro.`, strength: Math.abs(r) });
  }

  // 2) Tendencia de gasto semanal (8 semanas)
  const ws = weekStart(todayIso);
  const weekly = Array.from({ length: 8 }, (_, i) => { const w = addDays(ws, -7 * (8 - i)); return expenses(state, w, addDays(w, 6)).reduce((a, t) => a + t.amount, 0); });
  const sl = slope(weekly), m = avg(weekly);
  if (sl !== null && m > 0 && Math.abs(sl) / m >= 0.04) {
    add({ id: 'trend-spend', area: 'finanzas', tone: sl > 0 ? 'atencion' : 'positivo', title: sl > 0 ? 'Tu gasto semanal va en aumento' : 'Tu gasto semanal va a la baja',
      detail: `En promedio cambia ${money(Math.abs(sl), cur)} por semana sobre un promedio de ${money(m, cur)}.`, strength: Math.min(1, Math.abs(sl) / m * 4) });
  }

  // 3) Rachas activas
  for (const h of state.habits) {
    const { n, unit } = habitStreak(h, habitDates(state, h), todayIso);
    if (n >= (unit === 'd' ? 5 : 3)) add({ id: `streak-${h.id}`, area: 'habitos', tone: 'positivo', title: `Racha de ${n} ${unit === 'd' ? 'días' : 'semanas'} en ${h.name}`, detail: 'Constancia sostenida: protege esta racha hoy.', strength: Math.min(1, n / 30 + 0.3) });
  }

  // 3b) Presupuestos por categoría excedidos o a punto de agotarse
  for (const b of categoryBudgets(state, todayIso).filter(b => b.state !== 'ok')) {
    add({ id: `catbudget-${b.category}`, area: 'finanzas', tone: 'atencion', title: b.state === 'over' ? `Superaste el presupuesto de ${b.category}` : `Casi agotas el presupuesto de ${b.category}`,
      detail: `Llevas ${Math.round(b.used * 100)}% del límite mensual (${Math.round(b.spent)} de ${Math.round(b.budget)}).`, strength: Math.min(1, 0.5 + (b.used - 0.8)) });
  }

  // 4) Tareas vencidas
  const overdue = state.tasks.filter(t => !t.done && t.due && t.due < todayIso);
  if (overdue.length) add({ id: 'overdue', area: 'proyectos', tone: 'atencion', title: `${overdue.length} tarea${overdue.length > 1 ? 's' : ''} vencida${overdue.length > 1 ? 's' : ''}`,
    detail: `La más antigua lleva ${diffDays(overdue.map(t => t.due).sort()[0], todayIso)} día(s) de retraso: «${overdue.sort((a, b) => a.due.localeCompare(b.due))[0].title}».`, strength: Math.min(1, 0.4 + overdue.length * 0.15) });

  // 5) Proyecto estancado (≥10 días sin actividad, con historial)
  for (const p of state.projects.filter(p => p.status === 'active')) {
    const dates = [...state.tasks.filter(t => t.projectId === p.id && t.doneOn).map(t => t.doneOn), ...state.events.filter(e => e.projectId === p.id && e.date <= todayIso).map(e => e.date), ...state.transactions.filter(t => t.projectId === p.id).map(t => t.date)];
    if (!dates.length) continue;
    const gap = diffDays(dates.sort().at(-1), todayIso);
    if (gap >= 10) add({ id: `stalled-${p.id}`, area: 'proyectos', tone: 'atencion', title: `«${p.name}» lleva ${gap} días sin actividad`, detail: 'Agenda un bloque de foco o pausa el proyecto para liberar atención.', strength: Math.min(1, 0.3 + gap / 40) });
  }

  // 6) Categoría que más creció (30 días vs 30 previos)
  const cats = {}; const bucket = (a, b, key) => { for (const t of expenses(state, a, b)) { cats[t.category] ??= { cur: 0, prev: 0 }; cats[t.category][key] += t.amount; } };
  bucket(addDays(todayIso, -29), todayIso, 'cur'); bucket(addDays(todayIso, -59), addDays(todayIso, -30), 'prev');
  let best = null;
  for (const [c, v] of Object.entries(cats)) { const ch = pctChange(v.prev, v.cur); if (ch !== null && ch >= 0.25 && (!best || ch > best.ch)) best = { c, ch, ...v }; }
  if (best) add({ id: 'cat-growth', area: 'finanzas', tone: 'atencion', title: `«${best.c}» creció ${Math.round(best.ch * 100)}% vs. el periodo anterior`, detail: `Pasó de ${money(best.prev, cur)} a ${money(best.cur, cur)} en 30 días.`, strength: Math.min(1, best.ch / 2) });

  return out.sort((a, b) => b.strength - a.strength);
}
