import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewTarget, reviewPending } from '../js/analytics/reviews.js';
import { emptyState, makeSeed } from '../js/seed.js';

test('entre semana el objetivo es la semana anterior', () => assert.equal(reviewTarget('2026-12-09'), '2026-11-30'));
test('en domingo el objetivo es la semana en curso', () => assert.equal(reviewTarget('2026-12-13'), '2026-12-07'));
test('en lunes el objetivo es la semana que acaba de terminar', () => assert.equal(reviewTarget('2026-12-14'), '2026-12-07'));
test('usuario sin actividad no tiene revisión pendiente', () => assert.equal(reviewPending(emptyState(), '2026-12-09'), false));
test('con actividad y sin revisión está pendiente; con revisión ya no', () => {
  const s = makeSeed('2026-12-09'); assert.equal(reviewPending(s, '2026-12-09'), true);
  for (const start of ['2026-11-23', '2026-11-30']) s.reviews.push({ id: 'r' + start, period: 'week', start, answers: { wins: 'a', lessons: 'b', focus: 'c' }, createdOn: '2026-12-09' });
  assert.equal(reviewPending(s, '2026-12-09'), false);
});
test('una revisión de otra semana no cuenta', () => {
  const s = makeSeed('2026-12-09'); s.reviews.push({ id: 'r', period: 'week', start: '2026-11-23', answers: {}, createdOn: '2026-11-30' });
  assert.equal(reviewPending(s, '2026-12-09'), true);
});

test('una semana saltada sigue pendiente aunque ya se revisara la siguiente', () => {
  const s = makeSeed('2026-12-09'); s.reviews.push({ id: 'r', period: 'week', start: '2026-11-30', answers: {}, createdOn: '2026-12-08' });
  assert.equal(reviewTarget('2026-12-09', s), '2026-11-23');
  assert.equal(reviewPending(s, '2026-12-09'), true);
});
