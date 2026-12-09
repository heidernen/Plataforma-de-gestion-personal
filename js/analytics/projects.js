import { diffDays } from '../dates.js';

const toMin = hhmm => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };

export function projectStats(state, project, todayIso) {
  const tasks = state.tasks.filter(t => t.projectId === project.id);
  const done = tasks.filter(t => t.done).length, openTasks = tasks.filter(t => !t.done);
  const plannedMin = openTasks.reduce((a, t) => a + (t.estMin || 0), 0)
    + state.events.filter(e => e.projectId === project.id && e.date >= todayIso).reduce((a, e) => a + Math.max(0, toMin(e.end) - toMin(e.start)), 0);
  const spent = state.transactions.filter(t => t.projectId === project.id && t.type === 'expense').reduce((a, t) => a + t.amount, 0);
  const dates = [...tasks.filter(t => t.doneOn).map(t => t.doneOn), ...state.events.filter(e => e.projectId === project.id && e.date <= todayIso).map(e => e.date), ...state.transactions.filter(t => t.projectId === project.id).map(t => t.date)].sort();
  return { done, open: openTasks.length, progress: tasks.length ? done / tasks.length : null, plannedMin, spent, lastActivity: dates.at(-1) ?? null, idleDays: dates.length ? diffDays(dates.at(-1), todayIso) : null };
}
