import test from 'node:test';
import assert from 'node:assert/strict';
import { ocurrencias as o, leerMonto, moverMes, diaSemana, finMes, agenda } from '../js/fechas.js';
const it = (fecha, cada, hasta = '') => ({ fecha, cada, hasta, nombre: 'x' });
test('mensual del 31 cae a fin de mes y vuelve al 31', () =>
  assert.deepEqual(o(it('2026-12-31', 'mes'), '2027-01-01', '2027-04-30'), ['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']));
test('no aparece antes de empezar', () => assert.deepEqual(o(it('2026-12-10', 'mes'), '2026-11-01', '2026-12-31'), ['2026-12-10']));
test('hasta es inclusive', () => assert.deepEqual(o(it('2026-10-05', 'mes', '2026-12-05'), '2026-10-01', '2027-03-01'), ['2026-10-05', '2026-11-05', '2026-12-05']));
test('semanal', () => assert.deepEqual(o(it('2026-12-01', 'semana'), '2026-12-10', '2026-12-31'), ['2026-12-15', '2026-12-22', '2026-12-29']));
test('trimestral y semestral', () => {
  assert.deepEqual(o(it('2026-11-15', 'trimestre'), '2026-12-01', '2027-06-01'), ['2027-02-15', '2027-05-15']);
  assert.deepEqual(o(it('2026-08-31', 'semestre'), '2027-01-01', '2027-12-31'), ['2027-02-28', '2027-08-31']);
});
test('anual de 29 de febrero', () => assert.deepEqual(o(it('2024-02-29', 'anio'), '2027-01-01', '2028-12-31'), ['2027-02-28', '2028-02-29']));
test('única vez', () => {
  assert.deepEqual(o(it('2026-12-24', 'no'), '2026-12-01', '2026-12-31'), ['2026-12-24']);
  assert.deepEqual(o(it('2026-12-24', 'no'), '2027-01-01', '2027-01-31'), []);
});
test('meses y semana', () => {
  assert.equal(moverMes('2026-12', 1), '2027-01'); assert.equal(moverMes('2027-01', -1), '2026-12');
  assert.equal(finMes('2028-02'), '2028-02-29'); assert.equal(diaSemana('2026-12-23'), 2);
});
test('montos', () => {
  for (const [t, n] of [['4.999,50', 4999.5], ['12.99', 12.99], ['4.999', 4999], ['12,99', 12.99], ['1,299.50', 1299.5], ['$ 45000', 45000], ['', null], ['0', 0]]) assert.equal(leerMonto(t), n, t);
});
test('agenda ordenada', () => assert.deepEqual(agenda([it('2026-12-20', 'no'), it('2026-12-02', 'no')], '2026-12-01', '2026-12-31').map(x => x.fecha), ['2026-12-02', '2026-12-20']));
