// Datos en este dispositivo (localStorage). Todo lo que entra pasa por sanear().
import { SERVICIOS } from './logos.js';
import { CADA, armar, partes, diasDelMes, hoy, sumarDias, inicioMes, mesDe } from './fechas.js';

export const modoDemo = new URLSearchParams(location.search).has('demo');
const CLAVE = 'almanaque:datos';
const CLAVE_DOLAR = 'almanaque:dolar:';
const CLAVE_AJUSTES = 'almanaque:ajustes';
export const COLORES = ['#d63b2f', '#e07b1a', '#b98a00', '#2f8f4e', '#12858f', '#2f6fde', '#7a4fd0', '#c23f86', '#4a5160'];

const texto = (v, max) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
export function fechaValida(v) {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const [a, m, d] = partes(v);
  return a >= 1970 && a <= 2200 && m >= 1 && m <= 12 && d >= 1 && d <= diasDelMes(a, m) && armar(a, m, d) === v;
}
const LOGO = /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/;

export function sanear(x) {
  if (!x || typeof x !== 'object' || !fechaValida(x.fecha)) return null;
  const sub = x.clase === 'sub';
  const servicio = sub && Object.hasOwn(SERVICIOS, x.servicio) ? x.servicio : '';
  const nombre = texto(x.nombre, 60) || (servicio && SERVICIOS[servicio].nombre);
  if (!nombre) return null;
  const monto = Number(x.monto);
  return {
    id: /^[\w-]{1,80}$/.test(x.id) ? x.id : crypto.randomUUID(),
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

export function sanearAjustes(a) {
  const n = Number(a?.iibb ?? 3);
  return { medio: a?.medio === 'banco' ? 'banco' : 'lemon', iibb: Number.isFinite(n) ? Math.min(20, Math.max(0, n)) : 3 };
}
export function leerAjustes() {
  try { return sanearAjustes(JSON.parse(localStorage.getItem(CLAVE_AJUSTES))); } catch { return sanearAjustes(null); }
}
export function guardarAjustes(a) { const v = sanearAjustes(a); localStorage.setItem(CLAVE_AJUSTES, JSON.stringify(v)); return v; }

let items = [];
let ultimoError = '';
export function iniciar() {
  if (modoDemo) { items = demo(); return; }
  const crudo = localStorage.getItem(CLAVE);
  if (!crudo) return;
  try {
    items = JSON.parse(crudo).map(sanear).filter(Boolean);
  } catch {
    // No se pisa lo que no se pudo leer: queda una copia aparte.
    localStorage.setItem(`${CLAVE}:dañado`, crudo);
    ultimoError = 'No pude leer los datos guardados. Dejé una copia aparte; si tenés un respaldo, importalo.';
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

export const exportar = () => JSON.stringify({ formato: 'almanaque', version: 1, exportado: new Date().toISOString(), ajustes: leerAjustes(), items }, null, 2);
// Combina por id: importar dos veces no duplica.
export function importar(txt) {
  const d = JSON.parse(txt);
  if (d?.formato !== 'almanaque' || !Array.isArray(d.items)) throw new Error('No es un respaldo de Almanaque');
  const nuevos = d.items.map(sanear).filter(Boolean);
  const mapa = new Map(items.map(i => [i.id, i]));
  nuevos.forEach(i => mapa.set(i.id, i));
  escribir([...mapa.values()]);
  if (d.ajustes) guardarAjustes(d.ajustes);
  return nuevos.length;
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
