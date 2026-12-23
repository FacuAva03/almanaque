// Precios de lista en Argentina. No se actualizan solos: `al` dice de cuándo es cada relevamiento.
// Cada plan: [nombre, precio, moneda]. `final`: el precio publicado ya trae el IVA.
const HOY = '2026-12-23', NOV = '2026-11-30';   // HOY: páginas oficiales. NOV: tabla de Cultura Geek.
const ars = (...p) => p.map(([n, m]) => [n, m, 'ARS']);
const usd = (...p) => p.map(([n, m]) => [n, m, 'USD']);
export const PLANES = {
  netflix: { al: HOY, planes: ars(['Básico', 8999], ['Estándar', 14999], ['Premium', 19999]) },
  spotify: { al: HOY, planes: ars(['Estudiantes', 2299], ['Individual', 4499], ['Duo', 5999], ['Familiar', 7599]) },
  prime: { al: HOY, planes: ars(['Mensual', 7999]) },
  googleone: { al: HOY, planes: ars(['30 GB', 1330.55], ['100 GB', 2975.05]) },
  gemini: { al: HOY, planes: ars(['AI Pro', 29885.05]) },
  icloud: { al: HOY, planes: usd(['50 GB', 0.99], ['200 GB', 2.99], ['2 TB', 9.99]) },
  claude: { al: HOY, planes: usd(['Pro', 20], ['Max', 100], ['Ultra', 200]) },
  chatgpt: { al: HOY, planes: usd(['Go', 6], ['Plus', 20], ['Pro', 100]) },
  disney: { al: NOV, final: true, planes: ars(['Con anuncios', 9999], ['Estándar', 12999], ['Premium', 19999]) },
  max: { al: NOV, planes: ars(['Con anuncios', 7390], ['Estándar', 9590], ['Platino', 11490]) },
  youtube: { al: NOV, planes: ars(['Lite', 2699], ['Individual', 4499], ['Dos personas', 6699], ['Familiar', 10299]) },
  crunchyroll: { al: NOV, planes: ars(['Fan', 5199], ['Mega Fan', 6099]) },
  appletv: { al: NOV, planes: usd(['Mensual', 6.99]) },
  xbox: { al: NOV, planes: ars(['Essential', 8999], ['Premium', 11999], ['PC', 13999], ['Ultimate', 18999]) },
  playstation: { al: NOV, planes: usd(['Essential', 8.99], ['Extra', 13.49], ['Deluxe', 15.99]) },
};
// Las plataformas de juegos no llevan la percepción del 30% (RG 5677/2025).
const JUEGOS = new Set(['xbox', 'playstation', 'nintendo', 'steam', 'ea', 'ubisoft']);

// Lemon Card: IVA + Ingresos Brutos, sin el 30% de Ganancias. Tarjeta de banco: los tres.
export function precioFinal(item, ajustes) {
  if (!item.impuestos || !item.monto) return item.monto || 0;
  const ganancias = ajustes.medio === 'banco' && !JUEGOS.has(item.servicio) ? 30 : 0;
  return Math.round(item.monto * (100 + 21 + ajustes.iibb + ganancias)) / 100;
}
