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
