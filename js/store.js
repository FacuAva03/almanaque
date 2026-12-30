// Datos en este dispositivo (localStorage). Todo lo que entra pasa por sanear().
import { SERVICIOS } from './logos.js';
import { CADA, fechaValida, texto, hoy, sumarDias, inicioMes, mesDe } from './fechas.js';
import { sanearObjetivo, lunesDe } from './objetivos.js';

export const modoDemo = new URLSearchParams(location.search).has('demo');
const CLAVE = 'almanaque:datos';
const CLAVE_OBJETIVOS = 'almanaque:objetivos';
const CLAVE_DOLAR = 'almanaque:dolar:';
const CLAVE_AJUSTES = 'almanaque:ajustes';
export const COLORES = ['#d63b2f', '#e07b1a', '#b98a00', '#2f8f4e', '#12858f', '#2f6fde', '#7a4fd0', '#c23f86', '#4a5160'];

export { fechaValida };
const LOGO = /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/;

export function sanear(x) {
  if (!x || typeof x !== 'object' || !fechaValida(x.fecha)) return null;
  const sub = x.clase === 'sub';
  const servicio = sub && Object.hasOwn(SERVICIOS, x.servicio) ? x.servicio : '';
  const nombre = texto(x.nombre, 60) || (servicio && SERVICIOS[servicio].nombre);
  if (!nombre) return null;
  const monto = Number(x.monto);
  return {
    id: typeof x.id === 'string' && /^[\w-]{1,80}$/.test(x.id) ? x.id : crypto.randomUUID(),
    clase: sub ? 'sub' : 'evento',
    servicio, nombre,
    color: /^#[0-9a-f]{6}$/i.test(x.color) ? x.color : COLORES[0],
    emoji: sub ? '' : texto(x.emoji, 8) || '📌',
    logo: typeof x.logo === 'string' && x.logo.length < 60000 && LOGO.test(x.logo) ? x.logo : '',
    monto: x.monto !== null && x.monto !== '' && Number.isFinite(monto) && monto >= 0 ? Math.min(monto, 1e10) : null,
    moneda: x.moneda === 'USD' ? 'USD' : 'ARS',
    // Si no dice nada: lo que está en dólares viene sin impuestos y lo que está en pesos ya es final.
    impuestos: typeof x.impuestos === 'boolean' ? x.impuestos : x.moneda === 'USD',
    cada: Object.hasOwn(CADA, x.cada) ? x.cada : 'no',
    fecha: x.fecha,
    hasta: fechaValida(x.hasta) && x.hasta >= x.fecha ? x.hasta : '',
    hora: /^([01]\d|2[0-3]):[0-5]\d$/.test(x.hora) ? x.hora : '',
    nota: texto(x.nota, 300),
  };
}

function demo() {
  const h = hoy(), m = inicioMes(mesDe(h));
  const sub = (servicio, dia, monto, moneda = 'ARS', cada = 'mes') => ({ clase: 'sub', servicio, fecha: sumarDias(m, dia - 1), monto, moneda, cada, impuestos: servicio !== 'disney' });
  return [
    sub('netflix', 28, 14999), sub('spotify', 18, 4499), sub('claude', 24, 20, 'USD'), sub('icloud', 5, 0.99, 'USD'),
    sub('youtube', 24, 4499), sub('disney', 12, 12999), sub('hostinger', 28, 120, 'USD', 'anio'), sub('notion', 28, 12, 'USD'),
    { clase: 'sub', nombre: 'Gimnasio', color: '#2f8f4e', fecha: sumarDias(m, 1), monto: 45000, cada: 'mes' },
    { clase: 'evento', nombre: 'Cumple de un amigo', emoji: '🎂', color: '#c23f86', fecha: sumarDias(h, 3), cada: 'anio' },
    { clase: 'evento', nombre: 'Turno médico', emoji: '🩺', color: '#12858f', fecha: sumarDias(h, 1), hora: '10:30' },
  ].map(sanear);
}

function demoObjetivos() {
  const h = hoy(), hace = n => sumarDias(h, -n), base = { desde: hace(140), hasta: sumarDias(h, 225) };
  const av = (n, dias, nota) => ({ fecha: hace(dias), n, nota });
  const dias = [];
  for (let s = 0; s < 12; s++) for (const d of s === 3 || s === 8 ? [0, 2] : [0, 1, 3, 5]) { const f = sumarDias(lunesDe(h), d - 7 * s); if (f < h) dias.push(f); }
  return [
    { ...base, tipo: 'num', nombre: 'Leer 12 libros', emoji: '📚', color: '#7a4fd0', meta: 12, unidad: 'libros', porque: 'Quiero cortar con el celular antes de dormir.', avances: [av(1, 18, 'El más largo hasta ahora'), av(1, 61), av(1, 101)] },
    { ...base, desde: hace(80), tipo: 'sem', nombre: 'Entrenar 4 veces por semana', emoji: '🏋️', color: '#e07b1a', meta: 4, dias, porque: 'Me siento mejor los días que entreno.' },
    { ...base, tipo: 'num', nombre: 'Ahorrar para imprevistos', emoji: '💰', color: '#2f8f4e', meta: 1000, unidad: 'dólares', avances: [av(150, 15), av(100, 46), av(200, 78, 'Primer aporte grande')] },
    { ...base, tipo: 'mes', nombre: 'Una actividad interesante por mes', emoji: '✈️', color: '#12858f', meta: 1, avances: [av(1, 0, 'Kayak en el lago'), av(1, 33, 'Muestra de fotos'), av(1, 36, 'Clase de cerámica'), av(1, 95, 'Subir un cerro')] },
    { ...base, tipo: 'valor', nombre: 'Llegar a 75 kg', emoji: '🥗', color: '#b98a00', inicio: 80, meta: 75, unidad: 'kg', avances: [av(77.4, 4), av(78.6, 50), av(79.2, 95)] },
    { ...base, tipo: 'hecho', nombre: 'Sacar el pasaporte', emoji: '🎯', color: '#4a5160' },
    { ...base, hasta: sumarDias(h, 102), tipo: 'pasos', nombre: 'Terminar un curso', emoji: '🎓', color: '#2f6fde', pasos: [{ nombre: 'Inscribirme', hecho: hace(130) }, { nombre: 'Módulo 1', hecho: hace(90) }, { nombre: 'Trabajo final', fecha: sumarDias(h, 8) }, { nombre: 'Examen', fecha: sumarDias(h, 100) }] },
    { ...base, tipo: 'pasos', nombre: 'Hacerme el chequeo médico', emoji: '🩺', color: '#c23f86', pasos: [{ nombre: 'Sacar turno', hecho: hace(60) }, { nombre: 'Retirar resultados', hecho: hace(40) }] },
  ].map(sanearObjetivo);
}

export function sanearAjustes(a) {
  const n = Number(a?.iibb ?? 3);
  return { medio: a?.medio === 'banco' ? 'banco' : 'lemon', iibb: Number.isFinite(n) ? Math.min(20, Math.max(0, n)) : 3 };
}
export function leerAjustes() {
  try { return sanearAjustes(JSON.parse(localStorage.getItem(CLAVE_AJUSTES))); } catch { return sanearAjustes(null); }
}
export function guardarAjustes(a) { const v = sanearAjustes(a); localStorage.setItem(CLAVE_AJUSTES, JSON.stringify(v)); return v; }

let items = [];
let objetivos = [];
let ultimoError = '';
export function iniciar() {
  if (modoDemo) { items = demo(); objetivos = demoObjetivos(); return; }
  items = cargar(CLAVE, sanear);
  objetivos = cargar(CLAVE_OBJETIVOS, sanearObjetivo);
}
function cargar(clave, limpiar) {
  const crudo = localStorage.getItem(clave);
  if (!crudo) return [];
  try {
    return JSON.parse(crudo).map(limpiar).filter(Boolean);
  } catch {
    // No se pisa lo que no se pudo leer: queda una copia aparte.
    localStorage.setItem(`${clave}:dañado`, crudo);
    ultimoError = 'No pude leer los datos guardados. Dejé una copia aparte; si tenés un respaldo, importalo.';
    return [];
  }
}
export const leer = () => items;
export const errorInicial = () => ultimoError;

function escribir(nuevos) {
  if (!modoDemo) localStorage.setItem(CLAVE, JSON.stringify(nuevos));   // si falla, no se cambia nada en pantalla
  items = nuevos;
}
export function guardar(x) {
  const v = sanear(x);
  if (!v) throw new Error('Faltan datos');
  escribir(items.some(i => i.id === v.id) ? items.map(i => (i.id === v.id ? v : i)) : [...items, v]);
  return v;
}
export function borrar(id) { escribir(items.filter(i => i.id !== id)); }

export const leerObjetivos = () => objetivos;
function escribirObjetivos(nuevos) {
  if (!modoDemo) localStorage.setItem(CLAVE_OBJETIVOS, JSON.stringify(nuevos));
  objetivos = nuevos;
}
export function guardarObjetivo(x) {
  const v = sanearObjetivo(x);
  if (!v) throw new Error('Faltan datos');
  escribirObjetivos(objetivos.some(o => o.id === v.id) ? objetivos.map(o => (o.id === v.id ? v : o)) : [...objetivos, v]);
  return v;
}
export function borrarObjetivo(id) { escribirObjetivos(objetivos.filter(o => o.id !== id)); }

export const exportar = () => JSON.stringify({ formato: 'almanaque', version: 1, exportado: new Date().toISOString(), ajustes: leerAjustes(), items, objetivos }, null, 2);
// Combina por id: importar dos veces no duplica.
export function importar(txt) {
  const d = JSON.parse(txt);
  if (d?.formato !== 'almanaque' || !Array.isArray(d.items)) throw new Error('No es un respaldo de Almanaque');
  const nuevos = d.items.map(sanear).filter(Boolean);
  const mapa = new Map(items.map(i => [i.id, i]));
  nuevos.forEach(i => mapa.set(i.id, i));
  escribir([...mapa.values()]);
  // Los respaldos anteriores a la sección Objetivos no traen esta lista.
  const objs = Array.isArray(d.objetivos) ? d.objetivos.map(sanearObjetivo).filter(Boolean) : [];
  if (objs.length) escribirObjetivos([...new Map([...objetivos, ...objs].map(o => [o.id, o])).values()]);
  if (d.ajustes) guardarAjustes(d.ajustes);
  return nuevos.length + objs.length;
}

// Cotización para estimar en pesos. Solo se pide el número: no viaja ningún dato propio.
// Lemon descuenta dólares digitales (USDC); el banco usa el oficial y los impuestos se suman aparte.
const FUENTES = {
  lemon: { url: 'https://criptoya.com/api/usdc/ars/1', valor: d => d?.lemoncash?.totalAsk },
  banco: { url: 'https://dolarapi.com/v1/dolares/oficial', valor: d => d?.venta },
};
export function dolarGuardado(medio) {
  try { const d = JSON.parse(localStorage.getItem(CLAVE_DOLAR + medio)); return d?.venta > 0 ? d : null; } catch { return null; }
}
export async function pedirDolar(medio) {
  const f = FUENTES[medio];
  const r = await fetch(f.url, { credentials: 'omit', referrerPolicy: 'no-referrer' });
  const venta = Number(f.valor(await r.json()));
  if (!r.ok || !(venta > 0)) throw new Error('sin cotización');
  const d = { venta, dia: hoy() };
  localStorage.setItem(CLAVE_DOLAR + medio, JSON.stringify(d));
  return d;
}
