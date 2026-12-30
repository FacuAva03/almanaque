// Fechas como texto 'AAAA-MM-DD' y cuentas en UTC: así ningún cambio de huso corre un cobro de día.
export const CADA = {
  no: { nombre: 'No se repite' },
  semana: { nombre: 'Cada semana', dias: 7 },
  mes: { nombre: 'Cada mes', meses: 1 },
  trimestre: { nombre: 'Cada 3 meses', meses: 3 },
  semestre: { nombre: 'Cada 6 meses', meses: 6 },
  anio: { nombre: 'Cada año', meses: 12 },
};
const DIA = 86400000;
const dos = n => String(n).padStart(2, '0');
export const armar = (a, m, d) => `${String(a).padStart(4, '0')}-${dos(m)}-${dos(d)}`;
export const partes = f => f.split('-').map(Number);
export const diasDelMes = (a, m) => new Date(Date.UTC(a, m, 0)).getUTCDate();
// Limpieza de lo que llega de formularios y respaldos.
export const texto = (v, max) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
export function fechaValida(v) {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const [a, m, d] = partes(v);
  return a >= 1970 && a <= 2200 && m >= 1 && m <= 12 && d >= 1 && d <= diasDelMes(a, m) && armar(a, m, d) === v;
}
const aDias = f => { const [a, m, d] = partes(f); return Date.UTC(a, m - 1, d) / DIA; };
const deDias = n => new Date(n * DIA).toISOString().slice(0, 10);
export const sumarDias = (f, n) => deDias(aDias(f) + n);
export const diferencia = (desde, hasta) => aDias(hasta) - aDias(desde);
export const diaSemana = f => (new Date(aDias(f) * DIA).getUTCDay() + 6) % 7;   // lunes = 0
export const hoy = (d = new Date()) => armar(d.getFullYear(), d.getMonth() + 1, d.getDate());
export const mesDe = f => f.slice(0, 7);
export function moverMes(mes, n) {
  const [a, m] = partes(mes);
  const t = a * 12 + m - 1 + n;
  return `${String(Math.floor(t / 12)).padStart(4, '0')}-${dos(t % 12 + 1)}`;
}
export const inicioMes = mes => `${mes}-01`;
export const finMes = mes => { const [a, m] = partes(mes); return armar(a, m, diasDelMes(a, m)); };

// Fechas en las que cae algo dentro de [desde, hasta]. Lo que empieza un 31 cae el último día en los meses cortos.
export function ocurrencias(item, desde, hasta) {
  const regla = CADA[item.cada] || CADA.no;
  const tope = item.hasta && item.hasta < hasta ? item.hasta : hasta;
  const salida = [];
  if (item.fecha > tope) return salida;
  if (regla.dias) {
    const atras = Math.max(0, Math.ceil(diferencia(item.fecha, desde) / regla.dias));
    for (let f = sumarDias(item.fecha, atras * regla.dias); f <= tope; f = sumarDias(f, regla.dias)) salida.push(f);
  } else if (regla.meses) {
    const [a, m, d] = partes(item.fecha);
    const [da, dm] = partes(desde);
    let k = Math.max(0, Math.floor(((da - a) * 12 + dm - m) / regla.meses));
    for (;; k++) {
      const [na, nm] = partes(moverMes(mesDe(item.fecha), k * regla.meses));
      const f = armar(na, nm, Math.min(d, diasDelMes(na, nm)));
      if (f > tope) break;
      if (f >= desde) salida.push(f);
    }
  } else if (item.fecha >= desde) salida.push(item.fecha);
  return salida;
}

export function agenda(items, desde, hasta) {
  return items.flatMap(item => ocurrencias(item, desde, hasta).map(fecha => ({ fecha, item })))
    .sort((x, y) => x.fecha.localeCompare(y.fecha) || (x.item.hora || '').localeCompare(y.item.hora || '')
      || x.item.nombre.localeCompare(y.item.nombre));
}

// '4.999,50' → 4999.5 · '12.99' → 12.99 · '4.999' → 4999
export function leerMonto(txt) {
  let s = String(txt ?? '').replace(/[^\d.,]/g, '');
  if (!s) return null;
  if (s.includes(',') && s.lastIndexOf(',') > s.lastIndexOf('.')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  else s = s.replace(/,/g, '');
  const n = Number(s);
  return Number.isFinite(n) && n < 1e10 ? n : null;
}
