import { addDays, weekStart, monthStart, daysInMonth, fmtLong, monthName, diffDays } from '../dates.js';
import { pctChange } from './stats.js';
import { adherence } from './streaks.js';
import { areaScores } from './scores.js';
import { buildInsights } from './insights.js';
import { money, pct, hours } from '../format.js';

const toMin = hhmm => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };

function bounds(period, t) {
  if (period === 'day') return { start: t, end: t };
  if (period === 'week') { const s = weekStart(t); return { start: s, end: addDays(s, 6) }; }
  const s = monthStart(t); return { start: s, end: addDays(s, daysInMonth(t) - 1) };
}

function metrics(state, a, b) {
  const inR = d => d >= a && d <= b;
  const tx = state.transactions.filter(t => inR(t.date));
  const gasto = tx.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const ingreso = tx.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const hechas = state.tasks.filter(t => t.done && t.doneOn && inR(t.doneOn)).length;
  const foco = state.events.filter(e => e.kind === 'focus' && inR(e.date)).reduce((s, e) => s + Math.max(0, toMin(e.end) - toMin(e.start)), 0);
  const adh = state.habits.length ? state.habits.reduce((s, h) => s + adherence(state.habitLogs.filter(l => l.habitId === h.id).map(l => l.date), a, b, h.target), 0) / state.habits.length : 0;
  const hasData = tx.length > 0 || hechas > 0 || foco > 0 || state.habitLogs.some(l => inR(l.date)) || state.ideas.some(i => inR(i.createdOn));
  return { gasto, ingreso, hechas, foco, adh, hasData, tx };
}

export function buildReport(state, period, todayIso) {
  const { start, end } = bounds(period, todayIso);
  const dataEnd = end > todayIso ? todayIso : end;
  // Periodo previo comparable: mismo inicio relativo y misma duración transcurrida
  const elapsed = diffDays(start, dataEnd) + 1;
  const prevStart = period === 'day' ? addDays(start, -1) : period === 'week' ? addDays(start, -7) : monthStart(addDays(start, -1));
  const cur = metrics(state, start, dataEnd);
  const prev = metrics(state, prevStart, addDays(prevStart, elapsed - 1));
  const c = state.settings.currency;
  const base = { period, start, end, kpis: [], sections: [], insights: [], suggestions: [] };
  if (!cur.hasData) return { ...base, headline: 'Aún no hay datos suficientes para este periodo' };

  const label = period === 'day' ? fmtLong(start) : period === 'week' ? `la semana del ${fmtLong(start)}` : monthName(start);
  const kpis = [
    { label: 'Gasto', value: money(cur.gasto, c), delta: pctChange(prev.gasto, cur.gasto) },
    { label: 'Ingresos', value: money(cur.ingreso, c), delta: pctChange(prev.ingreso, cur.ingreso) },
    { label: 'Tareas completadas', value: String(cur.hechas), delta: pctChange(prev.hechas, cur.hechas) },
    { label: 'Adherencia a hábitos', value: pct(cur.adh), delta: pctChange(prev.adh, cur.adh) },
    { label: 'Horas de foco', value: hours(cur.foco), delta: pctChange(prev.foco, cur.foco) }
  ];

  const byCat = {}; for (const t of cur.tx.filter(t => t.type === 'expense')) byCat[t.category] = (byCat[t.category] || 0) + t.amount;
  const top = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];
  const scores = areaScores(state, dataEnd);
  const sections = [
    { area: 'finanzas', title: 'Finanzas', body: `Gastaste ${money(cur.gasto, c)} y recibiste ${money(cur.ingreso, c)}; balance ${money(cur.ingreso - cur.gasto, c)}.${top ? ` Tu mayor categoría fue «${top[0]}» con ${money(top[1], c)}.` : ''}` },
    { area: 'proyectos', title: 'Proyectos y tareas', body: `Completaste ${cur.hechas} tarea${cur.hechas === 1 ? '' : 's'}. Brillo del área: ${scores.proyectos}/100.` },
    { area: 'habitos', title: 'Hábitos', body: `Adherencia media de ${pct(cur.adh)} en ${state.habits.length} hábito${state.habits.length === 1 ? '' : 's'}. Brillo del área: ${scores.habitos}/100.` },
    { area: 'tiempo', title: 'Tiempo', body: `Dedicaste ${hours(cur.foco)} a bloques de foco. Brillo del área: ${scores.tiempo}/100.` }
  ];

  const insights = buildInsights(state, dataEnd).slice(0, 5);
  const suggestions = [];
  const weakest = Object.entries(scores).sort((a, b) => a[1] - b[1])[0];
  suggestions.push(`Tu área más apagada es «${weakest[0]}» (${weakest[1]}/100): dedícale un bloque corto mañana.`);
  for (const i of insights.filter(i => i.tone === 'atencion').slice(0, 2)) suggestions.push(`${i.title}: ${i.detail}`);
  if (state.settings.monthlyBudget > 0 && period === 'month' && cur.gasto > state.settings.monthlyBudget) suggestions.push('Superaste el presupuesto mensual: revisa las categorías más altas.');

  const up = scores.habitos >= 60 && scores.proyectos >= 50;
  return { ...base, headline: up ? `Buen ritmo en ${label}` : `${label[0].toUpperCase()}${label.slice(1)}: hay margen para ajustar`, kpis, sections, insights, suggestions };
}
