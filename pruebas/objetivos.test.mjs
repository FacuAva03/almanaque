import test from 'node:test';
import assert from 'node:assert/strict';
import * as O from '../js/objetivos.js';
const base = { nombre: 'x', desde: '2027-01-01', hasta: '2027-12-31' };
const num = (meta, ...ns) => O.sanearObjetivo({ ...base, tipo: 'num', meta, avances: ns.map(n => ({ fecha: '2027-02-01', n })) });
const pasos = (...ps) => O.sanearObjetivo({ ...base, tipo: 'pasos', pasos: ps });
const sem = (meta, dias, extra = {}) => O.sanearObjetivo({ ...base, tipo: 'sem', meta, dias, ...extra });
test('ritmo de un número', () => {
  assert.equal(O.atraso(num(12, 1, 1, 1), '2027-05-20'), 1);
  assert.equal(O.atraso(num(12, 1, 1, 1, 1), '2027-05-20'), 0);
  assert.equal(O.atraso(num(12), '2026-12-30'), 0);
  assert.equal(O.atraso(num(1000, 350), '2027-05-20'), 0);
  assert.equal(O.atraso(num(1000, 100), '2027-05-20'), 281);
});
test('suma sin decimales raros y cumple', () => { const o = num(0.3, 0.1, 0.2); assert.equal(O.hecho(o, '2027-05-20'), 0.3); assert.ok(O.cumplido(o, '2027-05-20')); });
test('pasos con fecha: solo atrasa lo vencido', () => {
  const o = pasos({ nombre: 'a', fecha: '2027-05-19' }, { nombre: 'b', fecha: '2027-05-20' }, { nombre: 'c' });
  assert.equal(O.atraso(o, '2027-05-20'), 1);
});
test('semanas: la partida no cuenta como fallada, la pausa tampoco', () => {
  // 2027-01-01 es viernes; las semanas enteras arrancan el 4, 11 y 18.
  const dias = ['2027-01-04', '2027-01-05'];
  assert.deepEqual(O.semanas(sem(2, dias), '2027-01-20').map(s => [s.lunes, s.ok]), [['2027-01-04', true], ['2027-01-11', false]]);
  assert.deepEqual(O.semanas(sem(2, dias, { pausas: [['2027-01-12', '2027-01-13']] }), '2027-01-20').map(s => s.lunes), ['2027-01-04']);
  assert.equal(O.hecho(sem(2, ['2027-01-18', '2027-01-24', '2027-01-25']), '2027-01-20'), 2);
});
test('pausar y retomar', () => {
  const p = O.pausar(num(12), '2027-05-01'); assert.equal(O.atraso(p, '2027-08-01'), 0);
  const r = O.pausar(p, '2027-05-10'); assert.equal(r.pausa, ''); assert.deepEqual(r.pausas, [['2027-05-01', '2027-05-10']]);
});
test('marcas del calendario', () => {
  const o = pasos({ nombre: 'a', fecha: '2027-05-28' }, { nombre: 'b', fecha: '2027-03-01', hecho: '2027-03-01' });
  assert.deepEqual(O.marcas([o], '2027-05-20').map(m => m.fecha), ['2027-05-28']);
  assert.deepEqual(O.marcas([{ ...o, hasta: '2027-08-30' }], '2027-05-20').map(m => m.fecha), ['2027-05-28', '2027-08-30']);
  assert.equal(O.marcas([{ ...o, archivado: true }], '2027-05-20').length, 0);
});
test('rechaza datos inválidos', () => {
  for (const x of [null, {}, { ...base, tipo: 'constructor' }, { ...base, tipo: 'num', meta: 0 }, { ...base, tipo: 'sem', meta: 8 }, { ...base, tipo: 'pasos', pasos: [] }, { ...base, tipo: 'num', meta: 1, hasta: '2026-01-01' }]) assert.equal(O.sanearObjetivo(x), null);
});
test('sin id, le pone uno propio', () => { const a = num(1, 1), b = num(1); assert.ok(a.id && a.id !== b.id && a.avances[0].id); });
test('por mes: cuenta cada mes y las de más no tapan otro', () => {
  const mes = (fechas, extra = {}) => O.sanearObjetivo({ ...base, tipo: 'mes', meta: 1, avances: fechas.map(fecha => ({ fecha, n: 1 })), ...extra });
  const o = mes(['2027-01-05', '2027-01-31', '2027-03-14']);
  assert.deepEqual(O.meses(o, '2027-04-10').slice(0, 5).map(m => [m.n, m.estado]), [[2, 'ok'], [0, 'falta'], [1, 'ok'], [0, 'curso'], [0, 'futuro']]);
  assert.equal(O.meses(o, '2027-04-10').length, 12);
  assert.equal(O.hecho(o, '2027-03-20'), 1); assert.equal(O.cumplido(o, '2027-03-20'), false); assert.equal(O.atraso(o, '2027-12-20'), 0);
  assert.equal(O.meses(mes([], { desde: '2027-01-10' }), '2027-02-02')[0].estado, 'libre');
  assert.equal(O.meses(mes([], { pausas: [['2027-02-10', '2027-02-12']] }), '2027-03-02')[1].estado, 'libre');
  assert.equal(mes([], { meta: 1.5 }), null);
});
test('llegar a un valor, subiendo o bajando', () => {
  const v = (inicio, meta, ...av) => O.sanearObjetivo({ ...base, tipo: 'valor', inicio, meta, avances: av.map(([fecha, n]) => ({ fecha, n })) });
  const h = '2027-07-02';   // mitad del año
  const baja = v(80, 75, ['2027-02-01', 79], ['2027-06-30', 77]);
  assert.equal(O.hecho(baja, h), 77); assert.equal(O.fraccion(baja, h), 0.6); assert.equal(O.atraso(baja, h), 0); assert.equal(O.cumplido(baja, h), false);
  assert.equal(O.esperado(v(80, 75), h), 77.5); assert.equal(O.atraso(v(80, 75), h), 2.5);
  assert.equal(O.fraccion(v(80, 75, ['2027-02-01', 82]), h), 0);
  assert.ok(O.cumplido(v(80, 100, ['2027-02-01', 100], ['2027-03-01', 95]), h));
  assert.ok(O.cumplido(v(500, 0, ['2027-02-01', 0]), h));
  assert.equal(v(80, 80), null); assert.equal(v(null, 75), null);
});
test('hecho o no hecho', () => {
  const o = O.sanearObjetivo({ ...base, tipo: 'hecho' });
  assert.equal(O.cumplido(o, '2027-05-01'), false); assert.equal(O.atraso(o, '2027-12-01'), 0);
  assert.ok(O.cumplido(O.sanearObjetivo({ ...o, hecho: '2027-05-01' }), '2027-05-01'));
});
