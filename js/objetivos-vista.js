// Pantallas de Objetivos. app.js le pasa sus herramientas (diálogo, avisos, textos) y pinta lo que devuelve html().
import * as F from './fechas.js';
import * as O from './objetivos.js';
import * as store from './store.js';

const EMOJIS = ['🎯', '📚', '🏋️', '💰', '🎓', '🩺', '🏃', '🧠', '💼', '✈️', '🏠', '🗣️', '🎸', '❤️', '🥗', '😴'];
const ICO = { volver: 'M15 5l-7 7 7 7', izq: 'M15 5l-7 7 7 7', der: 'M9 5l7 7-7 7', mas: 'M12 5v14M5 12h14', quitar: 'M6 6l12 12M18 6L6 18', tilde: 'M5 12.5l4.5 4.5L19 7.5' };
const n2 = n => n.toLocaleString('es-AR', { maximumFractionDigits: 2 });
const plural = (n, uno, varios) => (n === 1 ? uno : `${n2(n)} ${varios}`);

export function crearObjetivos({ $, esc, icono, ficha, abrir, error, avisar, pintar, MESES, DIAS, hoy }) {
  let abierto = null, anio = null, semana = null, mesVer = null, borrador = null, avance = null;

  const todos = () => store.leerObjetivos();
  const uno = id => todos().find(o => o.id === id);
  const fecha = f => { const [a, m, d] = F.partes(f); return `${d} de ${MESES[m - 1]}${a === F.partes(hoy())[0] ? '' : ` de ${a}`}`; };
  const corta = f => { const [, m, d] = F.partes(f); return `${d} ${MESES[m - 1].slice(0, 3)}`; };

  // Si este año no tiene objetivos, se muestra el próximo que tenga; en diciembre ya se piensa en el que viene.
  function anioInicial() {
    const [a, m] = F.partes(hoy()), con = todos().filter(o => !o.archivado).map(O.anioDe).filter(x => x >= a);
    return con.length ? Math.min(...con) : m === 12 ? a + 1 : a;
  }

  // ---------- Textos de estado ----------
  function estado(o) {
    const h = hoy(), v = O.hecho(o, h);
    if (O.cumplido(o, h)) return ['Cumplido', 'bien'];
    if (o.pausa) return ['En pausa', ''];
    if (h < o.desde) return [`Empieza el ${fecha(o.desde)}`, ''];
    if (h > o.hasta) return [O.constancia(o) ? 'Terminó' : `Terminó el ${fecha(o.hasta)}`, ''];
    if (o.tipo === 'sem') {
      const f = o.meta - v, quedan = 7 - F.diaSemana(h) - (o.dias.includes(h) ? 1 : 0);
      if (f <= 0) return ['Semana cumplida', 'bien'];
      return f > quedan ? ['Esta semana no llegás; el lunes arranca otra', ''] : [`${f === 1 ? 'Falta 1' : `Faltan ${f}`} esta semana`, ''];
    }
    if (o.tipo === 'mes') return v >= o.meta ? ['Mes cumplido', 'bien'] : [`${o.meta - v === 1 ? 'Falta 1' : `Faltan ${o.meta - v}`} este mes`, ''];
    if (o.tipo === 'hecho') return [`Hasta el ${fecha(o.hasta)}`, ''];
    const a = O.atraso(o, h);
    if (a && o.tipo === 'valor') return [`Para ir al día: ${conUnidad(o, O.esperado(o, h))}`, 'ojo'];
    if (!a) return ['Vas al día', ''];
    return [o.tipo === 'pasos' && o.pasos.some(p => p.fecha) ? plural(a, 'Hay un paso con la fecha vencida', 'pasos con la fecha vencida') : `Con ${n2(a)} más te ponés al día`, 'ojo'];
  }
  const conUnidad = (o, n) => `${n2(n)}${o.unidad ? ` ${o.unidad}` : ''}`;
  const cuenta = o => (o.tipo === 'hecho' ? (o.hecho ? `Hecho el ${fecha(o.hecho)}` : 'Pendiente') : o.tipo === 'valor' ? `${conUnidad(o, O.hecho(o, hoy()))} · meta ${n2(o.meta)}` : contar(o));
  const contar = o => o.tipo === 'mes' && O.hecho(o, hoy()) > o.meta ? `${O.hecho(o, hoy())} en ${MESES[F.partes(hoy())[1] - 1]}` : `${n2(O.hecho(o, hoy()))} de ${n2(O.total(o))}${o.tipo === 'sem' ? ' esta semana' : o.tipo === 'mes' ? ` en ${MESES[F.partes(hoy())[1] - 1]}` : o.tipo === 'pasos' ? (O.total(o) === 1 ? ' paso' : ' pasos') : o.unidad ? ` ${o.unidad}` : ''}`;
  function ritmo(o) {
    const h = hoy(), falta = O.total(o) - O.hecho(o, h), dias = F.diferencia(h < o.desde ? o.desde : h, o.hasta) + 1;
    if (falta <= 0 || dias <= 0 || o.pausa) return '';
    const resto = `Te ${falta === 1 ? 'falta' : 'faltan'} ${n2(falta)}`, sem = dias / 7;
    if (sem < 2) return `${resto} y ${dias === 1 ? 'queda 1 día' : `quedan ${dias} días`}.`;
    if (falta >= sem) return `${resto}: unos ${n2(Math.ceil(falta / sem))} por semana.`;
    const cada = Math.floor(sem / falta);
    return `${resto}: ${cada === 1 ? 'más o menos uno por semana' : `más o menos uno cada ${cada} semanas`}.`;
  }
  const barra = o => (o.tipo === 'hecho' ? '<div class="sin-barra"></div>' : `<div class="barra" aria-hidden="true"><i style="width:${O.fraccion(o, hoy()) * 100}%;background:${o.color}"></i></div>`);
  const textoEstado = o => { const [t, tono] = estado(o); return `<span class="estado ${tono}">${esc(t)}</span>`; };
  const enCurso = o => !o.archivado && !o.pausa && hoy() >= o.desde && hoy() <= o.hasta;

  // ---------- Lista ----------
  function rapido(o) {
    if (!enCurso(o) || O.cumplido(o, hoy())) return '';
    const b = (ac, t, extra = '') => `<button class="chico" data-ac="${ac}" data-id="${o.id}" data-foco="r-${o.id}" ${extra}>${t}<span class="oculto">: ${esc(o.nombre)}</span></button>`;
    if (o.tipo === 'sem') { const ya = o.dias.includes(hoy()); return b('obj-dia', ya ? `${icono(ICO.tilde)}Hecho hoy` : 'Hoy lo hice', `data-fecha="${hoy()}" aria-pressed="${ya}"`); }
    if (o.tipo === 'hecho') return b('obj-hecho', 'Ya lo hice');
    if (o.tipo === 'valor') return b('obj-avance', 'Anotar');
    if (o.tipo === 'pasos') return b('obj-paso', 'Tildar paso', `data-paso="${o.pasos.find(p => !p.hecho).id}"`);
    return o.tipo === 'num' && o.meta <= 50 ? b('obj-uno', '+1') : b('obj-avance', 'Cargar');
  }
  function tarjeta(o) {
    const sigue = o.tipo === 'pasos' && o.pasos.find(p => !p.hecho);
    return `<li class="panel objetivo"><button class="fila" data-ac="obj-ver" data-id="${o.id}" data-foco="o-${o.id}">${ficha({ ...o, clase: 'objetivo' })}
      <span class="datos"><b>${esc(o.nombre)}</b><span class="suave">${esc(cuenta(o))}</span></span>${icono(ICO.der)}</button>${barra(o)}
      <div class="pie"><div>${textoEstado(o)}${sigue ? `<span class="suave">Sigue: ${esc(sigue.nombre)}</span>` : ''}</div>${rapido(o)}</div></li>`;
  }
  function pantallaLista() {
    anio ??= anioInicial();
    const h = hoy(), ini = F.armar(anio, 1, 1), fin = F.armar(anio, 12, 31), largo = F.diferencia(ini, fin) + 1;
    const delAnio = todos().filter(o => O.anioDe(o) === anio), activos = delAnio.filter(o => !o.archivado), archivados = delAnio.filter(o => o.archivado);
    const orden = o => (o.pausa ? 3 : O.cumplido(o, h) ? 4 : h > o.hasta ? 2 : O.atraso(o, h) ? 0 : 1);
    const listos = activos.filter(o => O.cumplido(o, h)).length, mesHoy = h < ini ? 0 : h > fin ? 13 : F.partes(h)[1];
    const faltan = F.diferencia(h, ini);
    const paso = h < ini ? (faltan === 1 ? 'Empieza mañana' : `Empieza en ${faltan} días`) : h > fin ? 'Año terminado' : `Pasó el ${Math.floor(F.diferencia(ini, h) / largo * 100)} % del año`;
    return `<div class="almanaque anual"><div class="espiral" aria-hidden="true">${'<i></i>'.repeat(11)}</div><div class="papel"><div class="hoja">
        <header><button class="redondo" data-ac="obj-anio" data-n="-1" data-foco="anio-1" aria-label="Año anterior">${icono(ICO.izq)}</button><h1>${anio}</h1>
          <button class="redondo" data-ac="obj-anio" data-n="1" data-foco="anio1" aria-label="Año siguiente">${icono(ICO.der)}</button></header>
        <div class="meses" aria-hidden="true">${MESES.map((m, i) => `<span class="${i + 1 < mesHoy ? 'fue' : i + 1 === mesHoy ? 'es' : ''}">${m[0]}</span>`).join('')}</div>
        <p class="suave">${paso}${activos.length ? ` · ${listos} de ${activos.length} ${activos.length === 1 ? 'cumplido' : 'cumplidos'}` : ''}</p></div></div></div>
      ${activos.length ? `<ul class="objetivos">${[...activos].sort((a, b) => orden(a) - orden(b)).map(tarjeta).join('')}</ul>`
        : `<section class="panel vacio"><h2>${anio} está en blanco</h2><p class="suave">Cargá el primer objetivo y marcá cada avance de un toque.</p></section>`}
      ${archivados.length ? `<details class="panel"><summary>Archivados (${archivados.length})</summary><ul>${archivados.map(o => `<li><button class="fila" data-ac="obj-ver" data-id="${o.id}" data-foco="o-${o.id}">${ficha({ ...o, clase: 'objetivo' })}<span class="datos"><b>${esc(o.nombre)}</b><span class="suave">${esc(cuenta(o))}</span></span></button></li>`).join('')}</ul></details>` : ''}
      <button class="agregar" data-ac="obj-nuevo" data-foco="obj-nuevo">${icono(ICO.mas)}Agregar objetivo</button>`;
  }

  // ---------- Detalle ----------
  function detalleNum(o) {
    return `<section class="panel"><header><h2>${o.tipo === 'valor' ? 'Anotaciones' : 'Avances'}</h2>${enCurso(o) ? `<button class="chico" data-ac="obj-avance" data-id="${o.id}" data-foco="avance">${icono(ICO.mas)}${o.tipo === 'valor' ? 'Anotar' : 'Cargar'}</button>` : ''}</header>
      ${o.avances.length ? `<ul>${o.avances.map(a => `<li><button class="fila" data-ac="obj-corregir" data-id="${o.id}" data-avance="${a.id}" data-foco="a-${a.id}"><span class="datos"><b>${o.tipo === 'valor' ? esc(conUnidad(o, a.n)) : `+${n2(a.n)}`}</b><span class="suave">${esc([fecha(a.fecha), a.nota].filter(Boolean).join(' · '))}</span></span>${icono(ICO.der)}</button></li>`).join('')}</ul>` : `<p class="suave">${o.tipo === 'valor' ? 'Todavía no anotaste nada.' : 'Todavía no cargaste ninguno.'}</p>`}</section>`;
  }
  const detallePasos = o => `<section class="panel"><header><h2>Pasos</h2></header><ul>${o.pasos.map(p => `<li><button class="fila paso" role="checkbox" aria-checked="${!!p.hecho}" data-ac="obj-paso" data-id="${o.id}" data-paso="${p.id}" data-foco="p-${p.id}">
      <span class="casilla" style="--c:${o.color}">${p.hecho ? icono(ICO.tilde) : ''}</span><span class="datos"><b>${esc(p.nombre)}</b>${p.hecho || p.fecha ? `<span class="suave ${!p.hecho && p.fecha < hoy() ? 'ojo' : ''}">${p.hecho ? `Hecho el ${fecha(p.hecho)}` : `Hasta el ${fecha(p.fecha)}`}</span>` : ''}</span></button></li>`).join('')}</ul></section>`;
  function detalleSem(o) {
    const h = hoy(), actual = O.lunesDe(h), primera = O.lunesDe(o.desde), cerradas = O.semanas(o, h);
    if (!semana || semana > actual || semana < primera) semana = actual;
    const dias = DIAS.map((d, i) => {
      const f = F.sumarDias(semana, i), si = o.dias.includes(f), no = f > h || f < o.desde || f > o.hasta;
      return `<button data-ac="obj-dia" data-id="${o.id}" data-fecha="${f}" data-foco="d-${i}" aria-pressed="${si}" aria-label="${d} ${fecha(f)}" ${no ? 'disabled' : ''} style="--c:${o.color}"><span>${d[0]}</span><b>${F.partes(f)[2]}</b></button>`;
    }).join('');
    const titulo = semana === actual ? 'Esta semana' : `Semana del ${corta(semana)}`;
    return `<section class="panel"><header><h2>${titulo}</h2><span class="flechas"><button class="redondo" data-ac="obj-semana" data-n="-7" data-foco="sem-7" aria-label="Semana anterior" ${semana <= primera ? 'disabled' : ''}>${icono(ICO.izq)}</button><button class="redondo" data-ac="obj-semana" data-n="7" data-foco="sem7" aria-label="Semana siguiente" ${semana >= actual ? 'disabled' : ''}>${icono(ICO.der)}</button></span></header><div class="siete">${dias}</div></section>
      <section class="panel"><header><h2>Semanas anteriores</h2></header><p class="suave">${cerradas.length ? `Cumpliste ${cerradas.filter(s => s.ok).length} de ${cerradas.length}` : 'Todavía no hay semanas cerradas.'}</p>
      ${cerradas.length ? `<div class="tira" aria-hidden="true">${cerradas.map(s => `<i style="${s.ok ? `background:${o.color}` : ''}"></i>`).join('')}</div>` : ''}</section>`;
  }
  function detalleMes(o) {
    const h = hoy(), ms = O.meses(o, h), nombre = m => MESES[F.partes(m)[1] - 1];
    if (!ms.some(m => m.mes === mesVer)) mesVer = (ms.find(m => m.mes === F.mesDe(h)) || ms[F.mesDe(h) < ms[0].mes ? 0 : ms.length - 1]).mes;
    const ok = ms.filter(m => m.estado === 'ok').length, contados = ok + ms.filter(m => m.estado === 'falta').length, veces = ms.reduce((s, m) => s + m.n, 0);
    const suyos = O.enMes(o, mesVer), dicho = { ok: 'cumplido', falta: 'no cumplido', curso: 'en curso', futuro: 'todavía no llegó', libre: 'no cuenta' };
    return `<section class="panel"><header><h2>Mes a mes</h2></header><p class="suave">${contados ? `Cumpliste ${ok} de ${contados} ${contados === 1 ? 'mes' : 'meses'} · ${veces} ${veces === 1 ? 'vez' : 'veces'} en total` : 'Todavía no hay meses para contar.'}</p>
      <div class="doce">${ms.map(m => `<button class="${m.estado}" data-ac="obj-mes" data-mes="${m.mes}" data-foco="m-${m.mes}" aria-pressed="${m.mes === mesVer}" aria-label="${nombre(m.mes)}: ${m.n}, ${dicho[m.estado]}" style="--c:${o.color}"><span>${nombre(m.mes).slice(0, 3)}</span><b>${m.estado === 'futuro' && !m.n ? '·' : m.n}</b></button>`).join('')}</div></section>
      <section class="panel"><header><h2>${nombre(mesVer)[0].toUpperCase() + nombre(mesVer).slice(1)}</h2>${enCurso(o) ? `<button class="chico" data-ac="obj-avance" data-id="${o.id}" data-foco="avance">${icono(ICO.mas)}Cargar</button>` : ''}</header>
      ${suyos.length ? `<ul>${suyos.map(a => `<li><button class="fila" data-ac="obj-corregir" data-id="${o.id}" data-avance="${a.id}" data-foco="a-${a.id}"><span class="datos"><b>${esc(a.nota || 'Sin descripción')}</b><span class="suave">${fecha(a.fecha)}</span></span>${icono(ICO.der)}</button></li>`).join('')}</ul>` : `<p class="suave">${mesVer > F.mesDe(h) ? 'Todavía no llegó.' : 'Nada cargado este mes.'}</p>`}</section>`;
  }
  function pantallaDetalle(o) {
    const r = o.tipo === 'num' ? ritmo(o) : o.tipo === 'valor' ? `Empezaste en ${esc(conUnidad(o, o.inicio))}${O.cumplido(o, hoy()) ? '' : ` y te faltan ${esc(conUnidad(o, Math.round(Math.abs(o.meta - O.hecho(o, hoy())) * 100) / 100))}`}.` : '';
    return `<div class="volver"><button class="chico" data-ac="obj-volver" data-foco="volver">${icono(ICO.volver)}Objetivos</button><button class="chico" data-ac="obj-editar" data-id="${o.id}" data-foco="editar">Editar</button></div>
      <section class="panel ficha-objetivo"><div class="titulo">${ficha({ ...o, clase: 'objetivo' })}<div><h1>${esc(o.nombre)}</h1><p class="suave">Hasta el ${fecha(o.hasta)}</p></div></div>
      ${o.porque ? `<p class="porque">${esc(o.porque)}</p>` : ''}${barra(o)}<div class="pie"><b>${esc(cuenta(o))}</b>${o.tipo === 'hecho' && enCurso(o) && !o.hecho ? '' : textoEstado(o)}</div>${r ? `<p class="suave">${r}</p>` : ''}</section>
      ${o.tipo === 'hecho' ? (o.pausa ? '' : `<button class="principal ancho" data-ac="obj-hecho" data-id="${o.id}" data-foco="hecho">${o.hecho ? 'Marcar como pendiente' : 'Ya lo hice'}</button>`) : o.tipo === 'num' || o.tipo === 'valor' ? detalleNum(o) : o.tipo === 'pasos' ? detallePasos(o) : o.tipo === 'mes' ? detalleMes(o) : detalleSem(o)}
      <div class="acciones al-pie">${O.cumplido(o, hoy()) || o.archivado ? '' : `<button class="boton" data-ac="obj-pausa" data-id="${o.id}" data-foco="pausa">${o.pausa ? 'Retomar' : 'Pausar'}</button>`}<button class="boton" data-ac="obj-archivar" data-id="${o.id}" data-foco="archivar">${o.archivado ? 'Desarchivar' : 'Archivar'}</button></div>`;
  }

  // ---------- Formularios ----------
  function elegirTipo() {
    abrir('¿Cómo se mide?', `<div class="tipos">${Object.entries(O.TIPOS).map(([k, t]) => `<button data-ac="obj-tipo" data-tipo="${k}"><b>${t.nombre}</b><span class="suave">${t.ayuda}</span></button>`).join('')}</div>`);
  }
  const escrito = n => (typeof n === 'number' ? String(n).replace('.', ',') : '');
  const filaPaso = (p = {}) => `<li data-paso="${esc(p.id || '')}"><input class="paso-nombre" maxlength="80" value="${esc(p.nombre)}" placeholder="Paso" aria-label="Nombre del paso" autocomplete="off"><input class="paso-fecha" type="date" value="${p.fecha || ''}" aria-label="Fecha del paso (opcional)"><button type="button" class="redondo" data-ac="obj-quitar-paso" aria-label="Quitar paso">${icono(ICO.quitar)}</button></li>`;
  function formulario(o) {
    borrador = o;
    const existe = !!uno(o.id);
    abrir(existe ? 'Editar objetivo' : 'Nuevo objetivo', `<form id="form-obj" novalidate>
      <div class="encabezado"><span id="muestra-obj">${ficha({ ...o, clase: 'objetivo' })}</span><label>Nombre<input name="nombre" maxlength="60" value="${esc(o.nombre)}" autocomplete="off" placeholder="${{ num: 'Leer 12 libros', valor: 'Bajar de peso', hecho: 'Sacar el pasaporte', pasos: 'Terminar un curso', sem: 'Entrenar', mes: 'Una actividad interesante' }[o.tipo]}"></label></div>
      ${o.tipo === 'num' ? `<div class="dos"><label>Meta<input name="meta" inputmode="decimal" autocomplete="off" placeholder="12" value="${o.meta ? String(o.meta).replace('.', ',') : ''}"></label><label>De qué (opcional)<input name="unidad" maxlength="20" autocomplete="off" placeholder="libros, km, pesos" value="${esc(o.unidad)}"></label></div>` : ''}
      ${o.tipo === 'valor' ? `<div class="dos"><label>Hoy estoy en<input name="inicio" inputmode="decimal" autocomplete="off" placeholder="80" value="${escrito(o.inicio)}"></label><label>Quiero llegar a<input name="meta" inputmode="decimal" autocomplete="off" placeholder="75" value="${escrito(o.meta)}"></label></div><label>Unidad (opcional)<input name="unidad" maxlength="20" autocomplete="off" placeholder="kg, minutos" value="${esc(o.unidad)}"></label>` : ''}
      ${o.tipo === 'sem' ? `<label>Veces por semana<select name="meta">${[1, 2, 3, 4, 5, 6, 7].map(n => `<option ${n === o.meta ? 'selected' : ''}>${n}</option>`).join('')}</select></label>` : ''}
      ${o.tipo === 'mes' ? `<label>Por lo menos, veces por mes<select name="meta">${Array.from({ length: 10 }, (_, i) => `<option ${i + 1 === o.meta ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></label>` : ''}
      ${o.tipo === 'pasos' ? `<fieldset><legend>Pasos, con fecha si querés</legend><ul id="pasos">${(o.pasos.length ? o.pasos : [{}, {}]).map(filaPaso).join('')}</ul><button type="button" class="chico" data-ac="obj-mas-paso">${icono(ICO.mas)}Otro paso</button></fieldset>` : ''}
      <div class="dos"><label>Empieza<input type="date" name="desde" value="${o.desde}"></label><label>Hasta<input type="date" name="hasta" value="${o.hasta}"></label></div>
      <label>Por qué lo quiero (opcional)<input name="porque" maxlength="200" value="${esc(o.porque)}" autocomplete="off" placeholder="Para releer cuando afloje"></label>
      <fieldset><legend>Ícono</legend><div class="emojis">${EMOJIS.map(e => `<label><input type="radio" name="emoji" value="${e}" ${e === o.emoji ? 'checked' : ''}><span>${e}</span></label>`).join('')}</div></fieldset>
      <fieldset><legend>Color</legend><div class="colores">${store.COLORES.map((c, n) => `<label><input type="radio" name="color" value="${c}" aria-label="Color ${n + 1}" ${c === o.color ? 'checked' : ''}><span style="background:${c}"></span></label>`).join('')}</div></fieldset>
      <p class="error" id="error" role="alert" hidden></p>
      <div class="acciones">${existe ? '<button type="button" class="borrar" data-ac="obj-borrar">Borrar</button>' : ''}<button class="principal">Guardar</button></div></form>`);
  }
  function guardarForm(cerrar) {
    const x = { ...borrador, ...Object.fromEntries(new FormData($('#form-obj'))) };
    if (!x.nombre.trim()) return error('Ponele un nombre.');
    if (x.tipo === 'num') { x.meta = F.leerMonto(x.meta); if (!x.meta) return error('La meta tiene que ser un número mayor que cero.'); }
    if (x.tipo === 'valor') {
      x.inicio = F.leerMonto(x.inicio); x.meta = F.leerMonto(x.meta);
      if (x.inicio === null || x.meta === null) return error('Completá los dos valores con números.');
      if (x.inicio === x.meta) return error('El valor de hoy y la meta tienen que ser distintos.');
    }
    if (O.constancia(x)) x.meta = Number(x.meta);
    if (x.tipo === 'pasos') {
      x.pasos = [...document.querySelectorAll('#pasos li')].map(li => ({ ...borrador.pasos.find(p => p.id === li.dataset.paso), nombre: $('.paso-nombre', li).value, fecha: $('.paso-fecha', li).value })).filter(p => p.nombre.trim());
      if (!x.pasos.length) return error('Agregá al menos un paso.');
    }
    if (!F.fechaValida(x.desde) || !F.fechaValida(x.hasta)) return error('Elegí las dos fechas.');
    if (x.hasta <= x.desde) return error('"Hasta" tiene que ser posterior a "Empieza".');
    let v;
    try { v = store.guardarObjetivo(x); } catch { return error('No se pudo guardar: el navegador no tiene espacio o bloquea el almacenamiento.'); }
    abierto = v.id; anio = O.anioDe(v);
    cerrar(); pintar(); scrollTo(0, 0); avisar('Guardado');
  }
  // Si se está mirando un mes pasado, la fecha arranca en ese mes.
  const fechaMes = o => (abierto === o.id && mesVer && mesVer < F.mesDe(hoy()) ? F.finMes(mesVer) : hoy());
  function formAvance(o, a) {
    avance = { o: o.id, a: a?.id || '' };
    const mensual = o.tipo === 'mes';
    abrir(a ? (o.tipo === 'valor' ? 'Corregir anotación' : 'Corregir avance') : o.tipo === 'valor' ? '¿En cuánto estás?' : mensual ? '¿Qué hiciste?' : 'Cargar avance', `<form id="form-avance" novalidate>
      ${mensual ? `<label>Qué hiciste (opcional)<input name="nota" maxlength="200" autocomplete="off" value="${esc(a?.nota)}"></label><label>Fecha<input type="date" name="fecha" max="${hoy()}" value="${a?.fecha || fechaMes(o)}"></label>` : `<div class="dos"><label>${o.tipo === 'valor' ? 'Valor' : 'Cuánto'}${o.unidad ? ` (${esc(o.unidad)})` : ''}<input name="n" inputmode="decimal" autocomplete="off" value="${a ? String(a.n).replace('.', ',') : ''}"></label><label>Fecha<input type="date" name="fecha" max="${hoy()}" value="${a?.fecha || hoy()}"></label></div>
      <label>Nota (opcional)<input name="nota" maxlength="200" autocomplete="off" value="${esc(a?.nota)}"></label>`}<p class="error" id="error" role="alert" hidden></p>
      <div class="acciones">${a ? '<button type="button" class="borrar" data-ac="obj-borrar-avance">Borrar</button>' : ''}<button class="principal">Guardar</button></div></form>`);
    $('#form-avance')[mensual ? 'nota' : 'n'].focus();
  }
  function guardarAvance(cerrar) {
    const d = Object.fromEntries(new FormData($('#form-avance'))), o = uno(avance.o), mensual = o.tipo === 'mes', n = mensual ? 1 : F.leerMonto(d.n);
    if (o.tipo === 'valor' ? n === null : !n) return error(o.tipo === 'valor' ? 'Poné un número.' : 'Poné un número mayor que cero.');
    if (!F.fechaValida(d.fecha) || d.fecha > hoy()) return error('Elegí una fecha que no sea futura.');
    if (mensual && (F.mesDe(d.fecha) < F.mesDe(o.desde) || F.mesDe(d.fecha) > F.mesDe(o.hasta))) return error(`Este objetivo va del ${fecha(o.desde)} al ${fecha(o.hasta)}.`);
    if (mensual) mesVer = F.mesDe(d.fecha);
    const nuevo = { id: avance.a || crypto.randomUUID(), fecha: d.fecha, n, nota: d.nota };
    if (cambiar({ ...o, avances: [nuevo, ...o.avances.filter(a => a.id !== avance.a)] }, 'Guardado')) cerrar();
  }

  // Guarda un cambio y ofrece volver atrás.
  function cambiar(x, mensaje, deshacer = false) {
    const antes = uno(x.id);
    let v;
    try { v = store.guardarObjetivo(x); } catch { error('No se pudo guardar en este dispositivo.'); return false; }
    pintar();
    const recien = !O.cumplido(antes, hoy()) && O.cumplido(v, hoy());
    avisar(recien ? `¡Cumpliste "${v.nombre}"!` : mensaje, deshacer && (() => { store.guardarObjetivo(antes); pintar(); }));
    return true;
  }

  const nuevo = tipo => {
    const a = anio ?? anioInicial(), h = hoy(), ini = F.armar(a, 1, 1), fin = F.armar(a, 12, 31);
    return { id: crypto.randomUUID(), tipo, nombre: '', emoji: '🎯', color: store.COLORES[todos().length % 8], desde: h > ini && h < fin ? h : ini, hasta: fin, porque: '', archivado: false, pausa: '', pausas: [], meta: tipo === 'sem' ? 3 : tipo === 'mes' ? 1 : null, inicio: null, hecho: '', unidad: '', pasos: [], avances: [], dias: [] };
  };
  const acciones = {
    'obj-ver': d => { abierto = d.id; semana = null; mesVer = null; anio = O.anioDe(uno(d.id)); pintar(); scrollTo(0, 0); },
    'obj-volver': () => { const id = abierto; abierto = null; pintar(); document.querySelector(`[data-foco="o-${CSS.escape(id)}"]`)?.focus(); },
    'obj-anio': d => { anio = Math.min(2199, Math.max(1971, anio + Number(d.n))); pintar(); },
    'obj-semana': d => { semana = F.sumarDias(semana, Number(d.n)); pintar(); },
    'obj-mes': d => { mesVer = d.mes; pintar(); },
    'obj-nuevo': elegirTipo,
    'obj-tipo': d => formulario(nuevo(d.tipo)),
    'obj-editar': d => formulario(uno(d.id)),
    'obj-uno': d => { const o = uno(d.id); cambiar({ ...o, avances: [{ id: crypto.randomUUID(), fecha: hoy(), n: 1, nota: '' }, ...o.avances] }, 'Sumé 1', true); },
    'obj-avance': d => formAvance(uno(d.id)),
    'obj-corregir': d => { const o = uno(d.id); formAvance(o, o.avances.find(a => a.id === d.avance)); },
    'obj-borrar-avance': (d, cerrar) => { const o = uno(avance.o); if (cambiar({ ...o, avances: o.avances.filter(a => a.id !== avance.a) }, 'Avance borrado', true)) cerrar(); },
    'obj-paso': d => { const o = uno(d.id), p = o.pasos.find(x => x.id === d.paso); cambiar({ ...o, pasos: o.pasos.map(x => (x === p ? { ...x, hecho: x.hecho ? '' : hoy() } : x)) }, p.hecho ? 'Paso destildado' : `Hecho: ${p.nombre}`, true); },
    'obj-dia': d => { const o = uno(d.id), ya = o.dias.includes(d.fecha); cambiar({ ...o, dias: ya ? o.dias.filter(f => f !== d.fecha) : [...o.dias, d.fecha] }, ya ? 'Desmarcado' : 'Anotado', true); },
    'obj-hecho': d => { const o = uno(d.id); cambiar({ ...o, hecho: o.hecho ? '' : hoy() }, 'Quedó pendiente', true); },
    'obj-pausa': d => { const o = uno(d.id); cambiar(O.pausar(o, hoy()), o.pausa ? 'Retomado' : 'En pausa', true); },
    'obj-archivar': d => { const o = uno(d.id); if (cambiar({ ...o, archivado: !o.archivado }, o.archivado ? 'Desarchivado' : 'Archivado', true)) { abierto = null; pintar(); } },
    'obj-mas-paso': () => { $('#pasos').insertAdjacentHTML('beforeend', filaPaso()); $('#pasos li:last-child input').focus(); },
    'obj-quitar-paso': (d, cerrar, b) => b.closest('li').remove(),
    'obj-borrar': (d, cerrar) => {
      const x = uno(borrador.id);
      try { store.borrarObjetivo(x.id); } catch { return error('No se pudo borrar.'); }
      abierto = null; cerrar(); pintar();
      avisar(`Borré ${x.nombre}`, () => { store.guardarObjetivo(x); pintar(); });
    },
  };

  return {
    html: () => { const o = abierto && uno(abierto); return o ? pantallaDetalle(o) : pantallaLista(); },
    salir: () => { abierto = null; anio = null; },
    marcas: () => O.marcas(todos(), hoy()),
    acciones,
    enviar: (id, cerrar) => (id === 'form-obj' ? guardarForm(cerrar) : guardarAvance(cerrar)),
    muestra: () => { const d = Object.fromEntries(new FormData($('#form-obj'))); $('#muestra-obj').innerHTML = ficha({ ...borrador, ...d, clase: 'objetivo' }); },
  };
}
