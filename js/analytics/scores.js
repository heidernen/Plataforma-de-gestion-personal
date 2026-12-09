import { addDays, monthStart, daysInMonth, weekStart } from '../dates.js';

const clamp = v => Math.max(0, Math.min(100, Math.round(Number.isFinite(v) ? v : 0)));
const FOCUS_TARGET_MIN = 600; // 10 h de foco por semana = 100
const toMin = hhmm => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };

export function areaScores(state, endIso) {
  const start = addDays(endIso, -6);
  const inWin = d => d >= start && d <= endIso;

  const focus = state.events.filter(e => e.kind === 'focus' && inWin(e.date)).reduce((a, e) => a + Math.max(0, toMin(e.end) - toMin(e.start)), 0);
  const tiempo = (focus / FOCUS_TARGET_MIN) * 100;

  const doneW = state.tasks.filter(t => t.done && t.doneOn && inWin(t.doneOn)).length;
  const pending = state.tasks.filter(t => !t.done && t.due && t.due <= endIso).length;
  const proyectos = doneW + pending === 0 ? 0 : (doneW / (doneW + pending)) * 100;

  const ideasAll = state.ideas.filter(i => i.createdOn <= endIso);
  const ideas = ideasAll.length === 0 ? 0 : (ideasAll.filter(i => i.status !== 'inbox').length / ideasAll.length) * 100;

  const ms = monthStart(endIso);
  const monthTx = state.transactions.filter(t => t.type === 'expense' && t.date >= ms && t.date <= endIso);
  const recent = state.transactions.some(t => t.date >= addDays(endIso, -30) && t.date <= endIso);
  const day = Number(endIso.slice(8, 10));
  const expected = state.settings.monthlyBudget * day / daysInMonth(endIso);
  const spent = monthTx.reduce((a, t) => a + t.amount, 0);
  const finanzas = !recent || expected <= 0 ? 0 : spent <= expected ? 100 : 100 - (spent / expected - 1) * 100;

  const hs = state.habits.map(h => {
    const days = new Set(state.habitLogs.filter(l => l.habitId === h.id && inWin(l.date)).map(l => l.date)).size;
    const goal = h.target === 'daily' ? 7 : Math.max(1, Number(h.target) || 1);
    return Math.min(1, days / goal);
  });
  const habitos = hs.length === 0 ? 0 : (hs.reduce((a, b) => a + b, 0) / hs.length) * 100;

  return { tiempo: clamp(tiempo), proyectos: clamp(proyectos), ideas: clamp(ideas), finanzas: clamp(finanzas), habitos: clamp(habitos) };
}

export function weeklyScoreSeries(state, endIso, weeks) {
  const ws = weekStart(endIso);
  return Array.from({ length: weeks }, (_, i) => {
    const w = addDays(ws, -7 * (weeks - 1 - i));
    const end = addDays(w, 6) > endIso ? endIso : addDays(w, 6);
    return { weekStart: w, scores: areaScores(state, end) };
  });
}
