import test from 'node:test';
import assert from 'node:assert/strict';
import { slope, pearson, movingAvg, pctChange } from '../js/analytics/stats.js';

test('slope de 1..10 es 1', () => assert.ok(Math.abs(slope([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) - 1) < 1e-9));
test('slope con 6 puntos ⇒ null', () => assert.equal(slope([1, 2, 3, 4, 5, 6]), null));
test('slope de serie constante es 0', () => assert.equal(slope([5, 5, 5, 5, 5, 5, 5]), 0));
const a = [1, 2, 3, 4, 5, 6, 7, 8];
test('pearson idénticas ⇒ 1', () => assert.ok(Math.abs(pearson(a, a) - 1) < 1e-9));
test('pearson opuestas ⇒ -1', () => assert.ok(Math.abs(pearson(a, a.map(x => -x)) + 1) < 1e-9));
test('pearson con serie constante ⇒ null', () => assert.equal(pearson(a, a.map(() => 3)), null));
test('pearson con <7 pares ⇒ null', () => assert.equal(pearson([1, 2, 3], [1, 2, 3]), null));
test('pearson ignora longitudes distintas usando el mínimo', () => assert.ok(Math.abs(pearson(a, [...a, 99, 100]) - 1) < 1e-9));
test('movingAvg ventana 2', () => assert.deepEqual(movingAvg([1, 2, 3, 4], 2), [1, 1.5, 2.5, 3.5]));
test('pctChange con base 0 ⇒ null', () => assert.equal(pctChange(0, 5), null));
test('pctChange 100→150 ⇒ 0.5', () => assert.equal(pctChange(100, 150), 0.5));
