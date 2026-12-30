// Objetivos: validación y cuentas (ritmo, semanas, marcas del calendario). Sin pantalla ni guardado.
import { fechaValida, texto, diferencia, sumarDias, diaSemana, partes, mesDe, moverMes, inicioMes, finMes } from './fechas.js';

export const TIPOS = {
  num: { nombre: 'Con número', ayuda: 'Leer 12 libros, ahorrar un monto' },
  pasos: { nombre: 'Por pasos', ayuda: 'Terminar un curso, hacer un trámite' },
  valor: { nombre: 'Llegar a un valor', ayuda: 'Pasar de 80 a 75 kg, levantar 100 kg' },
  hecho: { nombre: 'Hecho o no hecho', ayuda: 'Hacer un viaje, sacar el pasaporte' },
  sem: { nombre: 'De constancia, por semana', ayuda: 'Entrenar 4 veces por semana' },
  mes: { nombre: 'De constancia, por mes', ayuda: 'Una actividad interesante por mes' },
};
export const anioDe = o => partes(o.hasta)[0];
export const lunesDe = f => sumarDias(f, -diaSemana(f));

const id = v => (typeof v === 'string' && /^[\w-]{1,80}$/.test(v) ? v : crypto.randomUUID());
const lista = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);
export function sanearObjetivo(x) {
  if (!x || typeof x !== 'object' || !Object.hasOwn(TIPOS, x.tipo)) return null;
  if (!fechaValida(x.desde) || !fechaValida(x.hasta) || x.hasta <= x.desde) return null;
  const nombre = texto(x.nombre, 60);
  if (!nombre) return null;
  const o = {
    id: id(x.id), tipo: x.tipo, nombre, desde: x.desde, hasta: x.hasta,
    emoji: texto(x.emoji, 8) || '🎯',
    color: /^#[0-9a-f]{6}$/i.test(x.color) ? x.color : '#2f6fde',
    porque: texto(x.porque, 200),
    archivado: x.archivado === true,
    pausa: fechaValida(x.pausa) ? x.pausa : '',
    pausas: lista(x.pausas, 100).filter(p => Array.isArray(p) && fechaValida(p[0]) && fechaValida(p[1]) && p[0] <= p[1]).map(p => [p[0], p[1]]),
  };
  if (o.tipo === 'pasos') {
    o.pasos = lista(x.pasos, 50).map(p => ({ id: id(p?.id), nombre: texto(p?.nombre, 80), fecha: fechaValida(p?.fecha) ? p.fecha : '', hecho: fechaValida(p?.hecho) ? p.hecho : '' })).filter(p => p.nombre);
    return o.pasos.length ? o : null;
  }
  if (o.tipo === 'hecho') { o.hecho = fechaValida(x.hecho) ? x.hecho : ''; return o; }
  if (o.tipo === 'valor') {
    const valido = n => typeof n === 'number' && n >= 0 && n <= 1e10;
    if (!valido(x.inicio) || !valido(x.meta) || x.inicio === x.meta) return null;
    o.inicio = x.inicio; o.meta = x.meta; o.unidad = texto(x.unidad, 20);
    o.avances = lista(x.avances, 5000).filter(a => a && fechaValida(a.fecha) && valido(a.n)).map(a => ({ id: id(a.id), fecha: a.fecha, n: a.n, nota: texto(a.nota, 200) }))
      .sort((a, b) => b.fecha.localeCompare(a.fecha));
    return o;
  }
  const meta = Number(x.meta);
  if (o.tipo === 'sem') {
    if (!Number.isInteger(meta) || meta < 1 || meta > 7) return null;
    o.meta = meta;
    o.dias = [...new Set(lista(x.dias, 5000).filter(fechaValida))].sort();
    return o;
  }
  if (!(meta > 0 && meta <= 1e10)) return null;
  if (o.tipo === 'mes' && (!Number.isInteger(meta) || meta > 31)) return null;
  o.meta = meta;
  o.unidad = texto(x.unidad, 20);
  o.avances = lista(x.avances, 5000).map(a => ({ id: id(a?.id), fecha: a?.fecha, n: Number(a?.n), nota: texto(a?.nota, 200) }))
    .filter(a => fechaValida(a.fecha) && a.n > 0 && a.n <= 1e10).sort((a, b) => b.fecha.localeCompare(a.fecha));
  return o;
}

const redondear = n => Math.round(n * 100) / 100;
export const enSemana = (o, lunes) => o.dias.filter(d => d >= lunes && d <= sumarDias(lunes, 6)).length;
export const enMes = (o, mes) => o.avances.filter(a => mesDe(a.fecha) === mes);
export const hecho = (o, hoy) => (o.tipo === 'hecho' ? Number(!!o.hecho) : o.tipo === 'valor' ? (o.avances[0]?.n ?? o.inicio) : o.tipo === 'mes' ? enMes(o, mesDe(hoy)).length : o.tipo === 'num' ? redondear(o.avances.reduce((s, a) => s + a.n, 0))
  : o.tipo === 'pasos' ? o.pasos.filter(p => p.hecho).length : enSemana(o, lunesDe(hoy)));
export const total = o => (o.tipo === 'hecho' ? 1 : o.tipo === 'pasos' ? o.pasos.length : o.meta);
// Los de constancia no se "completan": se miden semana a semana o mes a mes.
export const constancia = o => o.tipo === 'sem' || o.tipo === 'mes';
// "Llegar a un valor" queda cumplido la primera vez que se llega, aunque después el número afloje.
const llego = (o, n) => (o.meta > o.inicio ? n >= o.meta : n <= o.meta);
export const cumplido = (o, hoy) => (o.tipo === 'valor' ? o.avances.some(a => llego(o, a.n)) : !constancia(o) && hecho(o, hoy) >= total(o));
// De 0 a 1, para la barra.
export function fraccion(o, hoy) {
  if (cumplido(o, hoy)) return 1;
  const f = o.tipo === 'valor' ? (hecho(o, hoy) - o.inicio) / (o.meta - o.inicio) : hecho(o, hoy) / total(o);
  return Math.min(1, Math.max(0, f));
}
// Dónde habría que estar hoy yendo parejo desde el inicio hasta la fecha límite.
const parteDelTiempo = (o, hoy) => Math.min(1, Math.max(0, diferencia(o.desde, hoy) / diferencia(o.desde, o.hasta)));
export const esperado = (o, hoy) => Math.round((o.inicio + (o.meta - o.inicio) * parteDelTiempo(o, hoy)) * 10) / 10;

// Cuánto falta para ponerse al día (0 = al día).
export function atraso(o, hoy) {
  if (constancia(o) || o.tipo === 'hecho' || o.pausa || hoy < o.desde || cumplido(o, hoy)) return 0;
  // Con fechas propias en los pasos, mandan esas fechas y no el reparto parejo.
  if (o.tipo === 'pasos' && o.pasos.some(p => p.fecha)) return o.pasos.filter(p => !p.hecho && p.fecha && p.fecha < hoy).length;
  const parte = parteDelTiempo(o, hoy);
  if (o.tipo === 'valor') return parte - fraccion(o, hoy) >= 1 / 12 ? redondear(Math.abs(esperado(o, hoy) - hecho(o, hoy))) : 0;
  const faltan = Math.floor(total(o) * parte) - hecho(o, hoy);
  // Margen de una doceava parte: quien ahorra una vez por mes no figura atrasado entre medio.
  return faltan >= Math.max(1, total(o) / 12) ? redondear(faltan) : 0;
}

// Semanas ya cerradas. Una incompleta por inicio, fin o pausa no cuenta como fallada, pero si se cumplió, suma.
export function semanas(o, hoy) {
  const salida = [], pausas = o.pausa ? [...o.pausas, [o.pausa, '9999-12-31']] : o.pausas;
  for (let l = lunesDe(o.desde); sumarDias(l, 6) < hoy && l <= o.hasta; l = sumarDias(l, 7)) {
    const dom = sumarDias(l, 6), ok = enSemana(o, l) >= o.meta;
    if (ok || (l >= o.desde && dom <= o.hasta && !pausas.some(([a, b]) => a <= dom && b >= l))) salida.push({ lunes: l, ok });
  }
  return salida;
}

// Todos los meses del objetivo, con cuántas veces se hizo. Mismo criterio que las semanas:
// 'libre' es un mes cerrado que no llegó pero estuvo incompleto (inicio, fin o pausa) y no cuenta.
export function meses(o, hoy) {
  const salida = [], pausas = o.pausa ? [...o.pausas, [o.pausa, '9999-12-31']] : o.pausas, actual = mesDe(hoy);
  for (let m = mesDe(o.desde); m <= mesDe(o.hasta); m = moverMes(m, 1)) {
    const ini = inicioMes(m), fin = finMes(m), n = enMes(o, m).length;
    const entero = ini >= o.desde && fin <= o.hasta && !pausas.some(([a, b]) => a <= fin && b >= ini);
    salida.push({ mes: m, n, estado: n >= o.meta ? 'ok' : m > actual ? 'futuro' : m === actual ? 'curso' : entero ? 'falta' : 'libre' });
  }
  return salida;
}

export function pausar(o, hoy) {
  if (!o.pausa) return { ...o, pausa: hoy };
  return { ...o, pausa: '', pausas: [...o.pausas, [o.pausa, hoy < o.pausa ? o.pausa : hoy]] };
}

// Lo que se ve en el calendario: pasos con fecha y fechas límite. El 31/12 no se marca: es "todo el año".
export function marcas(objetivos, hoy) {
  return objetivos.filter(o => !o.archivado && !o.pausa && !cumplido(o, hoy)).flatMap(o => {
    const marca = (fecha, nombre, nota) => ({ id: `${o.id}-${fecha}`, objetivo: o.id, clase: 'objetivo', nombre, nota, fecha, cada: 'no', hasta: '', hora: '', emoji: o.emoji, color: o.color, monto: null });
    const r = (o.pasos || []).filter(p => p.fecha && !p.hecho).map(p => ({ ...marca(p.fecha, p.nombre, o.nombre), id: p.id }));
    if (!o.hasta.endsWith('-12-31')) r.push(marca(o.hasta, o.nombre, 'Fecha límite'));
    return r;
  });
}
