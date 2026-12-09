import { addDays, diffDays } from '../dates.js';

const uniq = dates => [...new Set(dates)].sort();

export function currentStreak(dates, todayIso) {
  const set = new Set(dates);
  let d = set.has(todayIso) ? todayIso : addDays(todayIso, -1);
  let n = 0;
  while (set.has(d)) { n++; d = addDays(d, -1); }
  return n;
}

export function longestStreak(dates) {
  const u = uniq(dates); let best = 0, run = 0;
  for (let i = 0; i < u.length; i++) { run = i > 0 && diffDays(u[i - 1], u[i]) === 1 ? run + 1 : 1; if (run > best) best = run; }
  return best;
}

export function adherence(dates, startIso, endIso) {
  const total = diffDays(startIso, endIso) + 1;
  if (total <= 0) return 0;
  return uniq(dates).filter(d => d >= startIso && d <= endIso).length / total;
}
