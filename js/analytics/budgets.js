import { monthStart } from '../dates.js';

/** Uso de cada presupuesto por categoría en el mes de `todayIso`, del más al menos consumido. */
export function categoryBudgets(state, todayIso) {
  const budgets = state.settings.categoryBudgets || {}, ms = monthStart(todayIso), spent = {};
  for (const t of state.transactions) if (t.type === 'expense' && t.date >= ms && t.date <= todayIso) spent[t.category] = (spent[t.category] || 0) + t.amount;
  return Object.entries(budgets).filter(([, b]) => b > 0).map(([category, budget]) => {
    const sp = spent[category] || 0, used = sp / budget;
    return { category, budget, spent: sp, used, state: used > 1 ? 'over' : used >= 0.8 ? 'warn' : 'ok' };
  }).sort((a, b) => b.used - a.used || a.category.localeCompare(b.category));
}
