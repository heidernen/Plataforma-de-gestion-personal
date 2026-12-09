import { monthStart, range, diffDays } from '../dates.js';

export function monthSummary(state, todayIso) {
  const ms = monthStart(todayIso);
  const tx = state.transactions.filter(t => t.date >= ms && t.date <= todayIso);
  const sum = f => tx.filter(f).reduce((a, t) => a + t.amount, 0);
  const expense = sum(t => t.type === 'expense'), income = sum(t => t.type === 'income');
  const budget = state.settings.monthlyBudget;
  return { expense, income, net: income - expense, budget, used: budget > 0 ? expense / budget : null, spentToday: sum(t => t.type === 'expense' && t.date === todayIso) };
}

export function dailySeries(state, startIso, endIso) {
  return range(startIso, endIso).map(date => {
    const day = state.transactions.filter(t => t.date === date);
    return { date, expense: day.filter(t => t.type === 'expense').reduce((a, t) => a + t.amount, 0), income: day.filter(t => t.type === 'income').reduce((a, t) => a + t.amount, 0) };
  });
}

export function nextPayments(state, todayIso, n = 3) {
  return [...state.upcoming].sort((a, b) => a.due.localeCompare(b.due)).slice(0, n).map(u => ({ ...u, daysLeft: diffDays(todayIso, u.due) }));
}
