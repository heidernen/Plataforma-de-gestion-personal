import { addDays, diffDays, weekStart } from '../dates.js';
import { pauseDays } from './habits.js';

const uniq = dates => [...new Set(dates)].sort();

/** Racha de días seguidos; los días de `skip` (pausas) no la rompen ni suman. */
export function currentStreak(dates, todayIso, skip = new Set()) {
  const set = new Set(dates);
  let d = set.has(todayIso) ? todayIso : addDays(todayIso, -1);
  let n = 0;
  for (let guard = 0; guard < 4000; guard++) {
    if (set.has(d)) n++; else if (!skip.has(d)) break;
    d = addDays(d, -1);
  }
  return n;
}

export function longestStreak(dates) {
  const u = uniq(dates); let best = 0, run = 0;
  for (let i = 0; i < u.length; i++) { run = i > 0 && diffDays(u[i - 1], u[i]) === 1 ? run + 1 : 1; if (run > best) best = run; }
  return best;
}

/** Constancia; con meta semanal de n días, se espera n/7 de los días del periodo (tope 100%). */
export function adherence(dates, startIso, endIso, target = 'daily') {
  const total = diffDays(startIso, endIso) + 1;
  if (total <= 0) return 0;
  const n = uniq(dates).filter(d => d >= startIso && d <= endIso).length;
  const per = target === 'daily' ? 7 : Math.min(7, Math.max(1, Number(target) || 7));
  return Math.min(1, n / ((total * per) / 7));
}

/** Semanas seguidas (lunes a domingo) que cumplen la meta; la semana en curso aún puede cumplirse. */
export function weeklyStreak(dates, todayIso, perWeek) {
  const counts = new Map();
  for (const d of uniq(dates)) { const w = weekStart(d); counts.set(w, (counts.get(w) || 0) + 1); }
  let w = weekStart(todayIso), n = 0;
  if ((counts.get(w) || 0) >= perWeek) n++;
  for (w = addDays(w, -7); (counts.get(w) || 0) >= perWeek; w = addDays(w, -7)) n++;
  return n;
}

/** Racha de un hábito según su meta: días seguidos (diario) o semanas seguidas (n por semana). */
export function habitStreak(habit, dates, todayIso) {
  return habit.target === 'daily' ? { n: currentStreak(dates, todayIso, pauseDays(habit)), unit: 'd' } : { n: weeklyStreak(dates, todayIso, Number(habit.target) || 1), unit: 'sem' };
}
