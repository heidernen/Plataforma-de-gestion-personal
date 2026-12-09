import test from 'node:test';
import assert from 'node:assert/strict';
import { money, pct, hours } from '../js/format.js';
test('money agrupa miles también con 4 dígitos', () => assert.equal(money(2076), '$2,076'));
test('money con millones y negativos', () => { assert.equal(money(1234567.89), '$1,234,568'); assert.equal(money(-50), '−$50'); });
test('pct y hours', () => { assert.equal(pct(0.256), '26%'); assert.equal(hours(150), '2.5 h'); assert.equal(hours(120), '2 h'); });
test('money muestra centavos cuando el monto no es entero y es pequeño', () => {
  assert.equal(money(12.5), '$12.50');
  assert.equal(money(-0.99), '−$0.99');
  assert.equal(money(12), '$12');
  assert.equal(money(1234567.89), '$1,234,568');
});
