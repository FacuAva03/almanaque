import { SERVICIOS } from './logos.js';
import * as F from './fechas.js';
import * as store from './store.js';
import { PLANES, precioFinal } from './planes.js';
import { crearObjetivos } from './objetivos-vista.js';

const $ = (s, r = document) => r.querySelector(s);
const app = $('#app'), dialogo = $('#dialogo');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const EMOJIS = ['📌', '🎂', '🎉', '🩺', '📚', '💼', '💳', '🏠', '🚗', '✈️', '🏋️', '⚽', '🎟️', '🐶', '❤️', '⏰'];
const calmo = matchMedia('(prefers-reduced-motion: reduce)');

let hoy = F.hoy();
let mes = F.mesDe(hoy);
let dia = hoy;
let lista = 'proximos';
let vista = 'cal';
let ajustes = store.leerAjustes();
let dolar = store.dolarGuardado(ajustes.medio);
const final = i => precioFinal(i, ajustes);

// ---------- Textos ----------
const plata = (n, moneda = 'ARS') => {
  const dec = moneda === 'USD' || n % 1 ? 2 : 0;
  return (moneda === 'USD' ? 'US$ ' : '$ ') + n.toLocaleString('es-AR', { minimumFractionDigits: dec, maximumFractionDigits: dec });
};
const nombreMes = m => MESES[F.partes(m)[1] - 1];
const mayus = s => s[0].toUpperCase() + s.slice(1);
const fechaLarga = f => { const [, m, d] = F.partes(f); return `${DIAS[F.diaSemana(f)]} ${d} de ${MESES[m - 1]}`; };
function cuando(f) {
  const n = F.diferencia(hoy, f);
  if (n === 0) return 'Hoy';
  if (n === 1) return 'Mañana';
  if (n > 1 && n < 7) return `${mayus(DIAS[F.diaSemana(f)])}, en ${n} días`;
  const [a, m, d] = F.partes(f);
  return `${d} de ${MESES[m - 1]}${a === F.partes(hoy)[0] ? '' : ` de ${a}`}`;
}
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const icono = d => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const ICO = { izq: 'M15 5l-7 7 7 7', der: 'M9 5l7 7-7 7', mas: 'M12 5v14M5 12h14', ajustes: 'M5 8h14M5 16h14M9 5v6M15 13v6', cerrar: 'M6 6l12 12M18 6L6 18' };

function ficha(i) {
  const s = SERVICIOS[i.servicio];
  if (i.logo) return `<span class="ficha"><img src="${esc(i.logo)}" alt=""></span>`;
  if (s?.d) return `<span class="ficha" style="background:${s.fondo};fill:${s.tinta}">${svg(s.d)}</span>`;
  if (i.clase !== 'sub') return `<span class="ficha evento" style="--c:${esc(i.color)}">${esc(i.emoji)}</span>`;
  return `<span class="ficha letra" style="background:${s ? s.fondo : esc(i.color)}">${esc(i.servicio === 'disney' ? 'D+' : [...i.nombre][0].toUpperCase())}</span>`;
}

const objetivos = crearObjetivos({ $, esc, icono, ficha, abrir, error, avisar, pintar, MESES, DIAS, hoy: () => hoy });
// Todo lo que cae en el calendario: suscripciones, eventos y fechas de objetivos.
const agenda = (desde, hasta) => F.agenda([...store.leer(), ...objetivos.marcas()], desde, hasta);

// ---------- Total ----------
function sumar(ocs) {
  const t = { ARS: 0, USD: 0, n: 0 };
  for (const { item } of ocs) if (item.clase === 'sub') { t.n++; t[item.moneda] += final(item); }
  return t;
}
function resumen() {
  const actual = F.mesDe(hoy), delMes = F.agenda(store.leer(), F.inicioMes(mes), F.finMes(mes));
  const t = sumar(mes === actual ? delMes.filter(o => o.fecha >= hoy) : delMes);
  const titulo = mes === actual ? 'Falta pagar este mes' : `${mes < actual ? 'Se cobró' : 'Se cobra'} en ${nombreMes(mes)}`;
  const convertido = t.USD && dolar;
  const grande = convertido ? plata(Math.round(t.ARS + t.USD * dolar.venta))
    : t.USD && t.ARS ? `${plata(t.ARS)} <small>+ ${plata(t.USD, 'USD')}</small>` : t.USD ? plata(t.USD, 'USD') : plata(Math.round(t.ARS));
  const cobros = t.n === 0 ? 'Sin cobros' : t.n === 1 ? '1 cobro' : `${t.n} cobros`;
  const detalle = convertido ? `${cobros}. Incluye ${plata(t.USD, 'USD')} a ${plata(Math.round(dolar.venta))} (dólar ${ajustes.medio === 'lemon' ? 'en Lemon' : 'oficial'}${dolar.dia === hoy ? '' : ` del ${F.partes(dolar.dia)[2]}/${F.partes(dolar.dia)[1]}`})` : cobros;
  return `<section class="resumen"><p>${titulo}</p><strong>${grande}</strong><p class="suave">${detalle}</p></section>`;
}

// ---------- Hoja del mes ----------
function hoja() {
  const [a] = F.partes(mes), ini = F.inicioMes(mes), fin = F.finMes(mes);
  const porDia = agrupar(agenda(ini, fin));
  const vacias = F.diaSemana(ini);
  let celdas = '<span></span>'.repeat(vacias);
  for (let f = ini; f <= fin; f = F.sumarDias(f, 1)) {
    const os = porDia.get(f) || [], n = F.partes(f)[2];
    const ver = os.slice(0, os.length > 2 ? 1 : 2);
    const clases = ['dia', f === hoy && 'hoy', f === dia && 'elegido', f < hoy && 'pasado', F.diaSemana(f) === 6 && 'domingo', os.length > 1 && 'varios'].filter(Boolean).join(' ');
    celdas += `<button class="${clases}" data-dia="${f}" data-foco="${f}" aria-pressed="${f === dia}" aria-label="${esc([fechaLarga(f), ...os.map(o => o.item.nombre)].join(', '))}">
      <span class="num">${n}</span><span class="fichas">${ver.map(o => ficha(o.item)).join('')}${os.length > 2 ? `<b class="mas">+${os.length - 1}</b>` : ''}</span></button>`;
  }
  return `<div class="hoja" id="hoja">
    <header><h1>${mayus(nombreMes(mes))} <span>${a}</span></h1>
      ${mes !== F.mesDe(hoy) ? '<button class="chico" data-ac="hoy" data-foco="hoy">Hoy</button>' : ''}
      <button class="redondo" data-ac="antes" data-foco="antes" aria-label="Mes anterior">${icono(ICO.izq)}</button>
      <button class="redondo" data-ac="despues" data-foco="despues" aria-label="Mes siguiente">${icono(ICO.der)}</button></header>
    <div class="semana" aria-hidden="true">${['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'].map(d => `<span>${d}</span>`).join('')}</div>
    <div class="dias">${celdas}</div></div>`;
}
function agrupar(ocs) {
  const m = new Map();
  for (const o of ocs) m.set(o.fecha, [...(m.get(o.fecha) || []), o]);
  return m;
}

// ---------- Listas ----------
function fila({ item: i, fecha }, mostrar) {
  const sub = [mostrar, i.hora, i.nota].filter(Boolean).join(' · ');
  return `<li><button class="fila" ${i.objetivo ? `data-objetivo="${i.objetivo}"` : `data-editar="${i.id}"`} data-foco="fila-${i.id}-${fecha || ''}">${ficha(i)}
    <span class="datos"><b>${esc(i.nombre)}</b>${sub ? `<span class="suave">${esc(sub)}</span>` : ''}</span>
    ${i.monto !== null && i.clase === 'sub' ? `<span class="monto">${plata(i.moneda === 'ARS' ? Math.round(final(i)) : final(i), i.moneda)}</span>` : ''}</button></li>`;
}
function panelDia() {
  if (!dia) return '';
  const os = agenda(dia, dia);
  return `<section class="panel"><header><h2>${mayus(fechaLarga(dia))}</h2><button class="chico" data-ac="nuevo-dia" data-foco="nuevo-dia">${icono(ICO.mas)}Agregar</button></header>
    ${os.length ? `<ul>${os.map(o => fila(o, o.item.clase === 'sub' ? F.CADA[o.item.cada].nombre : '')).join('')}</ul>` : '<p class="suave">No hay nada este día.</p>'}</section>`;
}
function panelLista() {
  const items = store.leer();
  if (!items.length) return `<section class="panel vacio"><h2>Tu almanaque está en blanco</h2><p class="suave">Cargá la primera suscripción y vas a ver su logo el día que se cobra.</p>
    <button class="principal" data-ac="nueva-sub">Agregar suscripción</button></section>`;
  let cuerpo;
  if (lista === 'proximos') {
    const os = agenda(hoy, F.sumarDias(hoy, 45)).slice(0, 12);
    cuerpo = os.length ? `<ul>${os.map(o => fila(o, cuando(o.fecha))).join('')}</ul>` : '<p class="suave">Nada en los próximos 45 días.</p>';
  } else {
    const grupo = (t, xs) => (xs.length ? `<h3>${t}</h3><ul>${xs.sort((a, b) => a.nombre.localeCompare(b.nombre)).map(i => fila({ item: i }, i.hasta && i.hasta < hoy ? 'Terminada' : F.CADA[i.cada].nombre)).join('')}</ul>` : '');
    cuerpo = grupo('Suscripciones', items.filter(i => i.clase === 'sub')) + grupo('Eventos', items.filter(i => i.clase !== 'sub'));
  }
  const tab = (k, t) => `<button data-lista="${k}" data-foco="l-${k}" aria-pressed="${lista === k}">${t}</button>`;
  return `<section class="panel"><div class="segmentos">${tab('proximos', 'Próximos')}${tab('todo', 'Todo')}</div>${cuerpo}</section>`;
}

function pintar() {
  const foco = document.activeElement?.dataset?.foco;
  const seccion = (k, t) => `<button data-vista="${k}" data-foco="v-${k}" aria-pressed="${vista === k}">${t}</button>`;
  const arriba = `<div class="arriba"><nav class="segmentos" aria-label="Secciones">${seccion('cal', 'Calendario')}${seccion('obj', 'Objetivos')}</nav><button class="redondo" data-ac="ajustes" data-foco="ajustes" aria-label="Ajustes">${icono(ICO.ajustes)}</button></div>${store.modoDemo ? '<p class="suave ejemplo">Datos de ejemplo</p>' : ''}`;
  app.className = vista;
  app.innerHTML = vista === 'obj' ? arriba + objetivos.html() : `<div class="col-cal">${arriba}
      ${resumen()}<div class="almanaque"><div class="espiral" aria-hidden="true">${'<i></i>'.repeat(11)}</div><div class="papel">${hoja()}</div></div></div>
    <div class="col-lista">${panelDia()}${panelLista()}</div>
    <button class="agregar" data-ac="nuevo" data-foco="nuevo">${icono(ICO.mas)}Agregar</button>`;
  if (foco) app.querySelector(`[data-foco="${CSS.escape(foco)}"]`)?.focus({ preventScroll: true });
}

// La hoja vieja se levanta desde la espiral; al volver atrás, la anterior baja y tapa.
function irA(nuevo) {
  if (nuevo === mes || nuevo < '1970-01' || nuevo > '2199-12') return;
  const adelante = nuevo > mes;
  const vieja = $('#hoja').cloneNode(true);
  mes = nuevo;
  dia = F.mesDe(hoy) === mes ? hoy : null;
  pintar();
  if (calmo.matches) return;
  const nueva = $('#hoja');
  const mueve = adelante ? vieja : nueva.cloneNode(true);
  mueve.removeAttribute('id'); mueve.classList.add('volando'); mueve.inert = true;
  if (!adelante) { vieja.removeAttribute('id'); vieja.classList.add('volando'); vieja.inert = true; nueva.after(vieja); }
  $('.papel').append(mueve);
  const arriba = { transform: 'rotateX(100deg)', filter: 'brightness(.8)' }, abajo = { transform: 'rotateX(0deg)', filter: 'brightness(1)' };
  mueve.animate(adelante ? [abajo, arriba] : [arriba, abajo], { duration: 480, easing: adelante ? 'cubic-bezier(.5,0,.8,.6)' : 'cubic-bezier(.2,.5,.3,1)', fill: 'both' })
    .finished.then(() => { mueve.remove(); if (!adelante) vieja.remove(); }).catch(() => {});
}

// ---------- Diálogos ----------
function abrir(titulo, cuerpo) {
  dialogo.innerHTML = `<header><h2 id="titulo-dialogo">${titulo}</h2><button class="redondo" data-ac="cerrar" aria-label="Cerrar">${icono(ICO.cerrar)}</button></header>${cuerpo}`;
  if (!dialogo.open) dialogo.showModal();
  dialogo.scrollTop = 0;
}
let fechaNueva = hoy;
function elegirTipo() {
  abrir('¿Qué agregamos?', `<div class="tipos">
    <button data-ac="nueva-sub"><b>Suscripción</b><span class="suave">Algo que se cobra solo, con su logo</span></button>
    <button data-ac="nuevo-evento"><b>Evento</b><span class="suave">Un cumple, un turno, un vencimiento</span></button>
    <button data-ac="objetivo"><b>Objetivo</b><span class="suave">Una meta para el año, con su avance</span></button></div>`);
}
function elegirServicio() {
  const uno = (k, s) => `<button data-servicio="${k}" data-nombre="${esc(s.nombre.toLowerCase())}">${ficha({ clase: 'sub', servicio: k, nombre: s.nombre })}<span>${esc(s.nombre)}</span></button>`;
  abrir('Elegí el servicio', `<input type="search" id="buscar" placeholder="Buscar" aria-label="Buscar servicio" autocomplete="off">
    <div class="servicios"><button data-servicio=""><span class="ficha otro">${icono(ICO.mas)}</span><span>Otro</span></button>${Object.entries(SERVICIOS).map(([k, s]) => uno(k, s)).join('')}</div>`);
}

let borrador = null;
function formulario(i) {
  borrador = i;
  const sub = i.clase === 'sub', existe = store.leer().some(x => x.id === i.id);
  const opciones = Object.entries(F.CADA).filter(([k]) => !sub || k !== 'no' || i.cada === 'no').map(([k, c]) => `<option value="${k}" ${k === i.cada ? 'selected' : ''}>${c.nombre}</option>`).join('');
  const propio = !sub || !i.servicio;
  abrir(existe ? 'Editar' : sub ? 'Nueva suscripción' : 'Nuevo evento', `<form id="form" novalidate>
    <div class="encabezado"><span id="muestra">${ficha({ ...i, nombre: i.nombre || '?' })}</span>
      <label>Nombre<input name="nombre" maxlength="60" value="${esc(i.nombre)}" autocomplete="off" placeholder="${sub ? 'Gimnasio, seguro, internet' : 'Cumple, turno, examen'}"></label></div>
    ${sub ? planes(i) : ''}
    ${sub ? `<div class="dos"><label>Precio<input name="monto" inputmode="decimal" autocomplete="off" placeholder="0" value="${i.monto === null || i.monto === undefined ? '' : String(i.monto).replace('.', ',')}"></label>
      <label>Moneda<select name="moneda"><option value="ARS">Pesos</option><option value="USD" ${i.moneda === 'USD' ? 'selected' : ''}>Dólares</option></select></label></div>
      <label class="tilde"><input type="checkbox" name="impuestos" ${i.impuestos ? 'checked' : ''}><span>Sumarle impuestos <small id="cuenta"></small></span></label>` : ''}
    <div class="dos"><label>${sub ? 'Un día de cobro' : 'Fecha'}<input type="date" name="fecha" value="${i.fecha}" min="1970-01-01" max="2199-12-31"></label>
      <label>${sub ? 'Se cobra' : 'Se repite'}<select name="cada">${opciones}</select></label></div>
    ${sub ? '' : `<label>Hora (opcional)<input type="time" name="hora" value="${i.hora || ''}"></label>
      <fieldset><legend>Ícono</legend><div class="emojis">${EMOJIS.map(e => `<label><input type="radio" name="emoji" value="${e}" ${e === i.emoji ? 'checked' : ''}><span>${e}</span></label>`).join('')}</div></fieldset>`}
    ${propio ? `<fieldset><legend>Color</legend><div class="colores">${store.COLORES.map((c, n) => `<label><input type="radio" name="color" value="${c}" aria-label="Color ${n + 1}" ${c === i.color ? 'checked' : ''}><span style="background:${c}"></span></label>`).join('')}</div></fieldset>` : ''}
    ${sub && propio ? `<label class="subir">Logo propio (opcional)<input type="file" id="logo" accept="image/*"></label>` : ''}
    <label>Hasta (opcional)<input type="date" name="hasta" value="${i.hasta || ''}"></label>
    <label>Nota (opcional)<input name="nota" maxlength="300" value="${esc(i.nota)}" autocomplete="off" placeholder="${sub ? 'Con qué tarjeta se paga, plan' : ''}"></label>
    <p class="error" id="error" role="alert" hidden></p>
    <div class="acciones">${existe ? '<button type="button" class="borrar" data-ac="borrar">Borrar</button>' : ''}<button class="principal">Guardar</button></div></form>`);
  if (sub) cuenta();
}
function planes(i) {
  const p = PLANES[i.servicio];
  if (!p) return '';
  const [a, m, d] = F.partes(p.al);
  return `<fieldset><legend>Precio de lista al ${d}/${m}/${a}</legend><div class="planes">${p.planes.map(([n, monto, mon], k) => `<button type="button" data-plan="${k}"><b>${n}</b>${plata(monto, mon)}</button>`).join('')}</div></fieldset>`;
}
// Muestra lo que se paga de verdad mientras se carga el precio.
function cuenta() {
  const x = juntar(), f = final({ ...x, monto: F.leerMonto(x.monto) });
  $('#cuenta').textContent = !f ? '' : `Pagás ${plata(x.moneda === 'ARS' ? Math.round(f) : f, x.moneda)}${x.moneda === 'USD' && dolar ? `, unos ${plata(Math.round(f * dolar.venta))}` : ''}`;
}
function elegirPlan(k) {
  const p = PLANES[borrador.servicio], [, monto, moneda] = p.planes[k], f = $('#form');
  f.monto.value = String(monto).replace('.', ',');
  f.moneda.value = moneda;
  f.impuestos.checked = !p.final;
  cuenta();
}
const nueva = (clase, extra = {}) => ({ id: crypto.randomUUID(), clase, servicio: '', nombre: '', color: store.COLORES[clase === 'sub' ? 5 : 0], emoji: clase === 'sub' ? '' : '📌', logo: '', monto: null, moneda: 'ARS', impuestos: false, cada: clase === 'sub' ? 'mes' : 'no', fecha: fechaNueva, hasta: '', hora: '', nota: '', ...extra });

function juntar() {
  const d = Object.fromEntries(new FormData($('#form')));
  delete d.logo;
  if (borrador.clase === 'sub') d.impuestos = $('#form').impuestos.checked;
  return { ...borrador, ...d };
}
function error(t) { const e = $('#error'); if (!e) return avisar(t); e.textContent = t; e.hidden = false; e.scrollIntoView({ block: 'nearest' }); }

function guardarForm() {
  const x = juntar();
  if (!x.nombre.trim()) return error('Ponele un nombre.');
  if (!store.fechaValida(x.fecha)) return error('Elegí una fecha.');
  if (x.hasta && x.hasta < x.fecha) return error('"Hasta" tiene que ser posterior a la fecha de inicio.');
  if (x.clase === 'sub') {
    const crudo = x.monto;
    x.monto = F.leerMonto(crudo);
    if (crudo.trim() && x.monto === null) return error('No entiendo el precio. Probá con algo como 4999 o 12,99.');
  }
  const existia = store.leer().some(i => i.id === x.id);
  try { store.guardar(x); } catch { return error('No se pudo guardar: el navegador no tiene espacio o bloquea el almacenamiento.'); }
  if (!existia) { mes = F.mesDe(x.fecha); dia = x.fecha; }
  dialogo.close(); pintar(); avisar('Guardado');
}

async function cargarLogo(archivo) {
  if (!archivo) return;
  try {
    const url = URL.createObjectURL(archivo), img = new Image();
    img.src = url;
    await img.decode();
    const c = document.createElement('canvas'), t = c.width = c.height = 96, e = Math.max(t / img.naturalWidth, t / img.naturalHeight);
    c.getContext('2d').drawImage(img, (t - img.naturalWidth * e) / 2, (t - img.naturalHeight * e) / 2, img.naturalWidth * e, img.naturalHeight * e);
    URL.revokeObjectURL(url);
    borrador.logo = c.toDataURL('image/png');
    muestra();
  } catch { error('No pude abrir esa imagen. Probá con un PNG o JPG.'); }
}
function muestra() { const x = juntar(); $('#muestra').innerHTML = ficha({ ...x, nombre: x.nombre.trim() || '?' }); }

let reloj;
function avisar(t, deshacer) {
  const a = $('#aviso');
  a.textContent = t; a.hidden = false;
  if (deshacer) { const b = document.createElement('button'); b.textContent = 'Deshacer'; b.onclick = () => { a.hidden = true; deshacer(); }; a.append(b); }
  clearTimeout(reloj); reloj = setTimeout(() => { a.hidden = true; }, deshacer ? 7000 : 2500);
}

function respaldo() {
  abrir('Ajustes', `<div class="dos ajustes"><label>Pago con<select id="medio"><option value="lemon">Lemon Card</option><option value="banco" ${ajustes.medio === 'banco' ? 'selected' : ''}>Tarjeta de banco</option></select></label>
    <label>Ingresos Brutos (%)<input id="iibb" inputmode="decimal" value="${String(ajustes.iibb).replace('.', ',')}"></label></div>
    <p class="suave">Con Lemon se suman IVA (21%) e Ingresos Brutos. Con tarjeta de banco, también el 30% a cuenta de Ganancias.</p>
    <h3>Respaldo</h3><p class="suave">Tus datos están guardados solo en este dispositivo. Descargá un respaldo cada tanto, o para pasarlos a otro.</p>
    <div class="acciones apiladas"><button class="principal" data-ac="exportar">Descargar respaldo</button>
    <label class="boton">Importar respaldo<input type="file" id="importar" accept=".json,application/json"></label></div><p class="error" id="error" role="alert" hidden></p>`);
}
function descargar() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([store.exportar()], { type: 'application/json' }));
  a.download = `almanaque-respaldo-${hoy}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

// ---------- Eventos ----------
function irAObjetivos() { vista = 'obj'; pintar(); scrollTo(0, 0); }
const ACCIONES = {
  ...objetivos.acciones,
  objetivo: () => { irAObjetivos(); objetivos.acciones['obj-nuevo'](); },
  antes: () => irA(F.moverMes(mes, -1)), despues: () => irA(F.moverMes(mes, 1)), hoy: () => irA(F.mesDe(hoy)),
  ajustes: respaldo, exportar: descargar, cerrar: () => dialogo.close(),
  nuevo: () => { fechaNueva = dia || (mes === F.mesDe(hoy) ? hoy : F.inicioMes(mes)); elegirTipo(); },
  'nuevo-dia': () => { fechaNueva = dia; elegirTipo(); },
  'nueva-sub': elegirServicio, 'nuevo-evento': () => formulario(nueva('evento')),
  borrar: () => {
    const x = store.leer().find(i => i.id === borrador.id);
    try { store.borrar(x.id); } catch { return error('No se pudo borrar.'); }
    dialogo.close(); pintar();
    avisar(`Borré ${x.nombre}`, () => { store.guardar(x); pintar(); });
  },
};
document.addEventListener('click', ev => {
  if (ev.target === dialogo) return dialogo.close();
  const b = ev.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.ac) ACCIONES[d.ac](d, () => dialogo.close(), b);
  else if (d.vista) { vista = d.vista; objetivos.salir(); pintar(); scrollTo(0, 0); }
  else if (d.objetivo) { vista = 'obj'; objetivos.acciones['obj-ver']({ id: d.objetivo }); }
  else if (d.dia) { dia = d.dia; pintar(); }
  else if (d.lista) { lista = d.lista; pintar(); }
  else if (d.plan) elegirPlan(Number(d.plan));
  else if (d.editar) formulario(store.leer().find(i => i.id === d.editar));
  else if ('servicio' in d) formulario(nueva('sub', { servicio: d.servicio, nombre: SERVICIOS[d.servicio]?.nombre || '' }));
});
document.addEventListener('submit', ev => { ev.preventDefault(); if (ev.target.id === 'form') guardarForm(); else objetivos.enviar(ev.target.id, () => dialogo.close()); });
document.addEventListener('input', ev => {
  if (ev.target.id === 'buscar') {
    const q = ev.target.value.trim().toLowerCase();
    dialogo.querySelectorAll('[data-nombre]').forEach(b => { b.hidden = !b.dataset.nombre.includes(q); });
  } else if (ev.target.form?.id === 'form-obj') objetivos.muestra();
  else if (['nombre', 'emoji', 'color'].includes(ev.target.name)) muestra();
  else if (['monto', 'moneda', 'impuestos'].includes(ev.target.name)) cuenta();
});
document.addEventListener('change', async ev => {
  if (['medio', 'iibb'].includes(ev.target.id)) {
    try { ajustes = store.guardarAjustes({ medio: $('#medio').value, iibb: F.leerMonto($('#iibb').value) ?? 0 }); } catch { return error('No se pudo guardar.'); }
    dolar = store.dolarGuardado(ajustes.medio); pintar(); cotizar();
  }
  if (ev.target.id === 'logo') cargarLogo(ev.target.files[0]);
  if (ev.target.id === 'importar' && ev.target.files[0]) {
    try { const n = store.importar(await ev.target.files[0].text()); ajustes = store.leerAjustes(); dolar = store.dolarGuardado(ajustes.medio); cotizar(); dialogo.close(); pintar(); avisar(`Importé ${n} ${n === 1 ? 'elemento' : 'elementos'}`); } catch { error('Ese archivo no es un respaldo de Almanaque.'); }
  }
});
let toque = null;
app.addEventListener('touchstart', ev => { toque = vista === 'cal' && ev.touches.length === 1 && ev.target.closest('.papel') ? [ev.touches[0].clientX, ev.touches[0].clientY] : null; }, { passive: true });
app.addEventListener('touchend', ev => {
  if (!toque) return;
  const dx = ev.changedTouches[0].clientX - toque[0], dy = ev.changedTouches[0].clientY - toque[1];
  toque = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) irA(F.moverMes(mes, dx < 0 ? 1 : -1));
});

function cotizar() {
  const medio = ajustes.medio;
  if (dolar?.dia !== hoy) store.pedirDolar(medio).then(d => { if (medio === ajustes.medio) { dolar = d; pintar(); } }).catch(() => {});
}
// Si la app queda abierta de un día para el otro, al volver se pone al día.
document.addEventListener('visibilitychange', () => {
  if (document.hidden || F.hoy() === hoy) return;
  const estaba = mes === F.mesDe(hoy);
  hoy = F.hoy();
  if (estaba) { mes = F.mesDe(hoy); dia = hoy; }
  pintar(); cotizar();
});

store.iniciar();
pintar();
cotizar();
if (store.errorInicial()) avisar(store.errorInicial());
if ('serviceWorker' in navigator && !['localhost', '127.0.0.1'].includes(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => {});
