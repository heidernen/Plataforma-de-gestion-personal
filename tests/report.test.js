import test from 'node:test';
import assert from 'node:assert/strict';
import { buildReport } from '../js/analytics/report.js';
import { emptyState, makeSeed } from '../js/seed.js';
const T = '2026-12-09';
const clean = r => assert.ok(!/NaN|undefined|Infinity/.test(JSON.stringify(r)), 'sin NaN/undefined');

test('informe semanal del seed tiene ≥ 4 KPIs limpios', () => {
  const r = buildReport(makeSeed(T), 'week', T);
  assert.ok(r.kpis.length >= 4); assert.equal(r.start, '2026-12-07'); assert.equal(r.end, '2026-12-13'); clean(r);
  assert.ok(r.sections.length > 0 && r.suggestions.length > 0);
});
test('estado vacío ⇒ datos insuficientes', () => {
  for (const p of ['day', 'week', 'month']) {
    const r = buildReport(emptyState(), p, T);
    assert.equal(r.headline, 'Aún no hay datos suficientes para este periodo'); assert.deepEqual(r.sections, []); clean(r);
  }
});
test('mes de febrero bisiesto cubre 29 días', () => {
  const r = buildReport(makeSeed('2028-02-15'), 'month', '2028-02-15');
  assert.equal(r.start, '2028-02-01'); assert.equal(r.end, '2028-02-29'); clean(r);
});
test('informe diario cubre solo hoy', () => { const r = buildReport(makeSeed(T), 'day', T); assert.equal(r.start, T); assert.equal(r.end, T); clean(r); });

test('M4: comparación con el periodo previo usa la misma duración transcurrida', () => {
  const s = emptyState(); const { addDays: ad, range: rg } = { addDays: (i, n) => { const d = new Date(i + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }, range: null }; void rg;
  for (let i = -20; i <= 0; i++) s.transactions.push({ id: 'x' + i, date: ad('2026-12-07', i), amount: 50, type: 'expense', category: 'x', note: '', projectId: null, recurring: false });
  const r = buildReport(s, 'week', '2026-12-07'); // lunes: 1 día transcurrido
  assert.equal(r.kpis.find(k => k.label === 'Gasto').delta, 0);
});
