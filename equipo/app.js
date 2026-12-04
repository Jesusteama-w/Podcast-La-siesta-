/* La Santa Siesta: app del equipo
   Secciones: inicio, calendario, tareas, guiones (estilo notas), pizarrón.
   Datos y login: Supabase (config.js + supabase.sql). Sin configurar, guarda en este navegador ("modo prueba"). */
'use strict';

/* ---------- utilidades ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const str = v => (typeof v === 'string' ? v : '');
const arr = v => (Array.isArray(v) ? v : []);
const safeUrl = u => { u = str(u).trim(); return /^https:\/\/[^\s"'<>]+$/i.test(u) ? u : ''; };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parse = s => { const [y, m, d] = str(s).split('-').map(Number); return y ? new Date(y, m - 1, d) : null; };
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
const hoy = () => ymd(new Date());
const diasEntre = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const fLarga = s => { const d = parse(s); return d ? d.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }) : ''; };
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const fCorta = s => { const d = parse(s); return d ? d.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' }).replace('.', '') : ''; };

const M = [
  { id: 'elias', n: 'Elías', c: '#FF3EA5' }, { id: 'flor', n: 'Flor', c: '#3EE06A' },
  { id: 'tiago', n: 'Thiago', c: '#4A7BE0' }, { id: 'mel', n: 'Mel', c: '#FF8A2A' },
  { id: 'cande', n: 'Cande', c: '#A98BFF' }, { id: 'anto', n: 'Anto', c: '#FFD23F' },
  { id: 'rebe', n: 'Rebe', c: '#E07A5F' }
];
const mem = id => M.find(m => m.id === id);
const chip = id => { const m = mem(id); return m ? `<span class="chip" style="--c:${m.c}"><i>${m.n[0]}</i>${m.n}</span>` : ''; };

const TIPOS = {
  programa: { n: 'Programa en vivo', c: '#B1D02F' },
  reunion: { n: 'Reunión por Meet', c: '#4A7BE0' },
  grabacion: { n: 'Juntada / grabación', c: '#2BB3A3' },
  otro: { n: 'Otro', c: '#FFD23F' }
};
const tipoDe = e => (TIPOS[e.tipo] ? e.tipo : 'otro');
const tituloEv = e => str(e.titulo) || TIPOS[tipoDe(e)].n;

/* Lo que hay que hacer antes de cada tipo de evento: [tarea, días respecto del evento, responsable] */
const PLANTILLAS = {
  programa: [
    ['Elegir el tema y quién va a mesa y a técnica', -7, 'flor'], ['Publicación 1 de 3 sobre el tema', -6, 'flor'],
    ['Si el tema es sensible: invitar a un pastor o psicólogo', -6, 'flor'], ['Guion listo y compartido', -4, ''],
    ['Publicación 2 de 3 sobre el tema', -4, 'flor'], ['Revisión del guion (coproducción y pastores)', -2, 'rebe'],
    ['Confirmar adulto responsable y acompañante de técnica', -2, 'rebe'], ['Publicación 3 de 3 sobre el tema', -1, 'flor'],
    ['Prueba de sonido y cámaras', 0, '']
  ],
  grabacion: [
    ['Definir el objetivo y qué se graba', -4, ''], ['Armar la lista de tomas', -2, ''],
    ['Confirmar lugar y horario', -2, ''], ['Cargar baterías y vaciar memorias', -1, ''],
    ['Subir el material a la carpeta', 1, '']
  ],
  reunion: [
    ['Armar el temario', -1, ''], ['Mandar el link de la Meet al grupo', 0, ''],
    ['Anotar decisiones y próximos pasos', 0, '']
  ]
};

const COL_NOTA = [['#FFFFFF', 'Blanco'], ['#E3F9E8', 'Verde'], ['#FFE3F1', 'Rosa'], ['#E4ECFC', 'Azul'], ['#FFF4C2', 'Amarillo'], ['#FFE8D6', 'Naranja'], ['#EFE8FF', 'Violeta']];
const COL_POST = ['#FFF08A', '#B8F5C8', '#FFC7E3', '#C9D9FF', '#FFD6B0'];
const COL_LAPIZ = ['#10301C', '#E5484D', '#1FA84A', '#4A7BE0', '#FF8A2A'];

function toast(t) {
  const el = $('#toast'); el.textContent = t; el.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2600);
}
function ask(txt, si = 'Sí, borrar') {
  return new Promise(res => {
    const d = $('#dlgAsk'); let listo = false;
    const fin = v => { if (listo) return; listo = true; if (d.open) d.close(); res(v); };
    $('#askTxt').textContent = txt; $('#askSi').textContent = si;
    $('#askSi').onclick = () => fin(true); $('#askNo').onclick = () => fin(false);
    d.onclose = () => fin(false);
    d.showModal();
  });
}

/* ---------- guardado: Supabase o este navegador ---------- */
const CFG = window.LSS_CONFIG || {};
function cargarScript(src) {
  return new Promise((ok, mal) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = mal; document.head.appendChild(s); });
}
const S = {
  sb: null, local: true, soloLeer: false, colas: {}, subs: {}, mapas: {}, canal: null, conectado: false,
  async init() {
    const url = safeUrl(CFG.supabaseUrl), key = str(CFG.supabaseKey).trim();
    if (url && key) {
      await cargarScript('vendor/supabase.js?v=2.120.0');
      this.sb = window.supabase.createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
      this.local = false;
    } else addEventListener('storage', e => { if (e.key && e.key.startsWith('lss:')) this.avisar(e.key.slice(4)); });
  },
  leerLocal(col) { try { return JSON.parse(localStorage.getItem('lss:' + col) || '{}') || {}; } catch (e) { return {}; } },
  avisar(col) { (this.subs[col] || []).forEach(f => f()); },
  watch(col, cb, alListo) {
    let emitir;
    if (this.local) emitir = () => cb(Object.entries(this.leerLocal(col)).map(([id, v]) => ({ ...v, id })));
    else {
      if (!this.mapas[col]) this.mapas[col] = new Map();
      emitir = () => cb([...(this.mapas[col] || new Map()).values()].map(r => ({ ...(r.data || {}), id: r.id })));
    }
    (this.subs[col] = this.subs[col] || []).push(emitir);
    if (this.local) { emitir(); alListo && alListo(); }
    else {
      this.abrirCanal();
      this.traer(col).then(() => alListo && alListo(), e => { alListo && alListo(e); this.fallo(e, true); });
    }
    return () => {
      this.subs[col] = (this.subs[col] || []).filter(f => f !== emitir);
      if (!this.subs[col].length) { delete this.subs[col]; delete this.mapas[col]; }
    };
  },
  /* trae todo lo de una sección, de a 1000 filas */
  async traer(col) {
    const desde = Date.now(), filas = [];
    for (let i = 0; ; i += 1000) {
      const { data, error } = await this.sb.from('docs').select('id,data,updated_at').eq('col', col).order('id').range(i, i + 999);
      if (error) throw error;
      filas.push(...data); if (data.length < 1000) break;
    }
    const viejo = this.mapas[col]; if (!viejo) return;
    const nuevo = new Map(filas.map(r => [r.id, r]));
    for (const [id, r] of viejo) if (r._t && r._t >= desde) { if (r._borrado) nuevo.delete(id); else nuevo.set(id, r); }
    this.mapas[col] = nuevo; this.avisar(col);
  },
  /* cambios en vivo: un solo canal para toda la tabla */
  abrirCanal() {
    if (this.canal) return;
    this.canal = this.sb.channel('lss-docs')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'docs' }, p => {
        const r = p.eventType === 'DELETE' ? p.old : p.new; if (!r || !r.col) return;
        const m = this.mapas[r.col]; if (!m) return;
        if (p.eventType === 'DELETE') m.delete(r.id); else m.set(r.id, { id: r.id, data: r.data, updated_at: r.updated_at, _t: Date.now() });
        this.avisar(r.col);
      })
      .subscribe(st => {
        if (st === 'SUBSCRIBED') {
          if (this.conectado === 'cortado') { Object.keys(this.mapas).forEach(c => this.traer(c).catch(() => {})); aviso(''); }
          this.conectado = true;
        } else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT' || st === 'CLOSED') {
          if (this.conectado === true) aviso('Se cortó la conexión en vivo. Reintentando… (si tarda, recargá la página)');
          this.conectado = 'cortado';
        }
      });
  },
  encolar(clave, fn) {
    const p = (this.colas[clave] || Promise.resolve()).then(fn, fn);
    this.colas[clave] = p.catch(() => {});
    return p;
  },
  put(col, id, data) {
    if (this.soloLeer) { toast('Tu cuenta no puede cambiar cosas.'); return Promise.reject(new Error('solo lectura')); }
    if (!this.local) { const m = this.mapas[col]; if (m) { m.set(id, { id, data, updated_at: new Date().toISOString(), _t: Date.now() }); this.avisar(col); } }
    return this.encolar(col + '/' + id, async () => {
      if (this.local) { const o = this.leerLocal(col); o[id] = data; localStorage.setItem('lss:' + col, JSON.stringify(o)); this.avisar(col); return; }
      const { error } = await this.sb.from('docs').upsert({ col, id, data });
      if (error) { this.fallo(error); this.traer(col).catch(() => {}); throw error; }
    });
  },
  del(col, id) {
    if (this.soloLeer) { toast('Tu cuenta no puede cambiar cosas.'); return Promise.reject(new Error('solo lectura')); }
    if (!this.local) { const m = this.mapas[col]; if (m && m.has(id)) { m.set(id, { id, _borrado: true, _t: Date.now() }); m.delete(id); this.avisar(col); } }
    return this.encolar(col + '/' + id, async () => {
      if (this.local) { const o = this.leerLocal(col); delete o[id]; localStorage.setItem('lss:' + col, JSON.stringify(o)); this.avisar(col); return; }
      const { error } = await this.sb.from('docs').delete().eq('col', col).eq('id', id);
      if (error) { this.fallo(error); this.traer(col).catch(() => {}); throw error; }
    });
  },
  fallo(e, leyendo) {
    const c = e && e.code, msg = str(e && e.message);
    if (c === '42501' || /row-level security/i.test(msg)) { this.soloLeer = true; aviso('Tu mail no está en la lista del equipo, así que no podés cambiar nada. Pedile a Elías que te agregue.'); }
    else if (c === '23514') toast('Eso es demasiado largo para guardarlo. Partilo en dos.');
    else if (c === '42P01' || /relation .* does not exist|schema cache/i.test(msg)) aviso('Falta crear las tablas en Supabase: corré el archivo supabase.sql en el SQL Editor.');
    else if (/fetch|network/i.test(msg)) toast('Sin conexión. Revisá internet.');
    else toast(leyendo ? 'No se pudieron traer los datos. Recargá la página.' : 'No se pudo guardar. Probá de nuevo.');
  }
};
function aviso(t) { const a = $('#aviso'); a.textContent = t; a.hidden = !t; }

/* ---------- entrar con mail y contraseña ---------- */
function errLogin(id, t) { const e = $(id); e.textContent = t || ''; e.hidden = !t; }
function mostrarLogin(form, msg) {
  document.body.classList.add('fuera'); $('#login').hidden = false;
  $('#fLogin').hidden = form !== 'login'; $('#fNueva').hidden = form !== 'nueva';
  errLogin('#lgErr', form === 'login' ? msg : ''); errLogin('#lgErr2', form === 'nueva' ? msg : '');
  setTimeout(() => { const i = form === 'login' ? $('#lgMail') : $('#lgNueva'); i && i.focus(); }, 30);
}
function ocultarLogin() { document.body.classList.remove('fuera'); $('#login').hidden = true; }
function pedirLogin(msg) {
  mostrarLogin('login', msg);
  return new Promise(res => {
    $('#fLogin').onsubmit = async ev => {
      ev.preventDefault(); const b = $('#lgOk'); b.disabled = true; b.textContent = 'Entrando…'; errLogin('#lgErr', '');
      const { data, error } = await S.sb.auth.signInWithPassword({ email: $('#lgMail').value.trim(), password: $('#lgPass').value });
      b.disabled = false; b.textContent = 'Entrar';
      if (error) return errLogin('#lgErr', /invalid login/i.test(error.message) ? 'El mail o la contraseña no coinciden.' : /fetch|network/i.test(error.message) ? 'Sin conexión. Revisá internet.' : 'No se pudo entrar: ' + error.message);
      $('#lgPass').value = ''; res(data.session);
    };
  });
}
function pedirNueva() {
  mostrarLogin('nueva');
  return new Promise(res => {
    $('#fNueva').onsubmit = async ev => {
      ev.preventDefault(); const v = $('#lgNueva').value;
      if (v.length < 8) return errLogin('#lgErr2', 'Tiene que tener al menos 8 caracteres.');
      const { error } = await S.sb.auth.updateUser({ password: v });
      if (error) return errLogin('#lgErr2', 'No se pudo cambiar: ' + error.message);
      $('#lgNueva').value = ''; toast('Contraseña nueva guardada'); res();
    };
  });
}
document.addEventListener('click', async ev => {
  if (!ev.target.closest('#lgOlvide')) return;
  const mail = $('#lgMail').value.trim();
  if (!mail) { errLogin('#lgErr', 'Escribí tu mail arriba y tocá de nuevo.'); $('#lgMail').focus(); return; }
  const { error } = await S.sb.auth.resetPasswordForEmail(mail, { redirectTo: location.origin + location.pathname });
  errLogin('#lgErr', error ? 'No se pudo mandar el mail: ' + error.message : '');
  if (!error) toast('Si el mail está registrado, te llega un link para elegir otra contraseña.');
});

/* ---------- estado ---------- */
const D = { eventos: [], tareas: [], guiones: [], pizarras: [], ajustes: {} };
let YO = '', MAIL = '';
const meetGrupo = () => safeUrl(D.ajustes.meet);
const meetDe = e => safeUrl(e.meet) || ((e.tipo === 'reunion' || e.tipo === 'programa') ? meetGrupo() : '');
const ordenEv = (a, b) => (str(a.fecha) + str(a.hora)).localeCompare(str(b.fecha) + str(b.hora));
const tareasDe = id => D.tareas.filter(t => t.eventoId === id);

async function guardarYo(id) {
  YO = id; localStorage.setItem('lss-yo', id);
  pintarYo(); render();
}
function pintarYo() {
  const m = mem(YO), b = $('#btnYo');
  b.innerHTML = m ? `<span class="chip" style="--c:${m.c};background:transparent;color:#fff;padding:0"><i>${m.n[0]}</i>${m.n}</span>` : '¿Quién sos?';
  const a = $('#meetTop'), u = meetGrupo();
  a.href = u || '#'; a.innerHTML = u ? 'Entrar a la Meet' : 'Cargar <span class="solo-pc">link de </span>Meet';
  if (u) { a.target = '_blank'; a.removeAttribute('data-falta'); } else { a.removeAttribute('target'); a.dataset.falta = '1'; }
}

/* ---------- rutas ---------- */
const VISTAS = { inicio: vInicio, calendario: vCalendario, tareas: vTareas, guiones: vGuiones, pizarron: vPizarron };
let vistaActual = '';
function ruta() { const h = location.hash.slice(1); return VISTAS[h] ? h : 'inicio'; }
function render(forzar) {
  const v = ruta();
  $$('.tabs a').forEach(a => a.classList.toggle('on', a.dataset.v === v));
  if (v !== vistaActual) { salirPizarron(); vistaActual = v; forzar = true; }
  VISTAS[v](forzar);
}
addEventListener('hashchange', () => { render(true); $('#vista').focus({ preventScroll: true }); scrollTo(0, 0); });

/* ---------- inicio ---------- */
function vInicio() {
  const h = hoy();
  const prox = D.eventos.filter(e => e.tipo === 'programa' && str(e.fecha) >= h).sort(ordenEv)[0];
  const semana = D.eventos.filter(e => str(e.fecha) >= h && str(e.fecha) <= addDays(h, 7)).sort(ordenEv);
  const mias = D.tareas.filter(t => !t.done && (!YO || t.quien === YO)).sort((a, b) => str(a.fecha || '9').localeCompare(str(b.fecha || '9'))).slice(0, 7);
  const m = mem(YO);
  let card;
  if (prox) {
    const ts = tareasDe(prox.id), hechas = ts.filter(t => t.done).length, falta = diasEntre(h, prox.fecha);
    const g = D.guiones.find(x => x.eventoId === prox.id), meet = meetDe(prox);
    card = `<section class="prox"><span class="tipo" style="--c:var(--G)">Próximo programa</span>
      <h2>${esc(tituloEv(prox))}</h2><div class="cuando">${esc(fLarga(prox.fecha))}${prox.hora ? ' · ' + esc(prox.hora) + ' h' : ''}</div>
      <div class="faltan" style="margin-top:14px">${falta === 0 ? '¡Hoy!' : falta}${falta === 0 ? '' : `<small>${falta === 1 ? 'día' : 'días'}</small>`}</div>
      ${ts.length ? `<div class="barra" role="progressbar" aria-valuemin="0" aria-valuemax="${ts.length}" aria-valuenow="${hechas}"><b style="width:${Math.round(hechas / ts.length * 100)}%"></b></div><small>${hechas} de ${ts.length} cosas listas antes del vivo</small>` : ''}
      <div class="fila"><button class="btn verde" data-ev="${esc(prox.id)}">Ver qué falta</button>
      ${g ? `<button class="btn ghost" data-guion="${esc(g.id)}">Abrir guion</button>` : `<button class="btn ghost" data-nuevog="${esc(prox.id)}">Crear guion</button>`}
      ${meet ? `<a class="btn ghost" href="${esc(meet)}" target="_blank" rel="noopener">Meet</a>` : ''}</div></section>`;
  } else {
    card = `<section class="prox"><span class="tipo" style="--c:var(--G)">Próximo programa</span><h2>Todavía no hay programas agendados</h2>
      <p class="cuando">Cargá el próximo sábado y la app arma sola la lista de cosas para hacer antes.</p>
      <div class="fila"><button class="btn verde" data-crear="programa">Agendar programa</button></div></section>`;
  }
  $('#vista').innerHTML = `
    <div class="cab"><div><h1>${m ? 'Hola, ' + m.n : 'Hola'}</h1><p>${m ? 'Esto es lo que viene para el grupo.' : 'Tocá “¿Quién sos?” arriba para ver tus tareas.'}</p></div>
      <div class="fila"><button class="btn ghost" data-crear="reunion">Nueva reunión</button><button class="btn" data-crear="">Nuevo evento</button></div></div>
    <div class="home">
      <div>${card}
        <section class="panel" style="margin-top:20px"><h2 style="margin-bottom:6px">Esta semana</h2>
        ${semana.length ? `<ul class="lista">${semana.map(liEvento).join('')}</ul>` : '<p class="muted">Nada agendado en los próximos 7 días.</p>'}</section></div>
      <section class="panel"><h2 style="margin-bottom:6px">${m ? 'Mis tareas' : 'Tareas pendientes'}</h2>
        ${mias.length ? mias.map(filaTarea).join('') : `<div class="vacio">${m ? 'No tenés nada pendiente.' : 'No hay tareas pendientes.'}<br><a class="btn ghost chico" href="#tareas">Ver todas</a></div>`}
        ${mias.length ? '<a class="btn ghost chico" href="#tareas" style="margin-top:6px">Ver todas las tareas</a>' : ''}</section>
    </div>`;
}
function liEvento(e) {
  const d = parse(e.fecha), t = tipoDe(e);
  return `<li><div class="fecha"><b>${d ? d.getDate() : ''}</b><span>${d ? esc(d.toLocaleDateString('es-AR', { weekday: 'short' }).replace('.', '')) : ''}</span></div>
    <div class="txt"><button class="link" data-ev="${esc(e.id)}">${esc(tituloEv(e))}</button>
    <small><span class="tipo ${t}" style="--c:${TIPOS[t].c}">${TIPOS[t].n}</span> ${e.hora ? esc(e.hora) + ' h' : ''}</small></div></li>`;
}
function filaTarea(t) {
  const ev = t.eventoId && D.eventos.find(e => e.id === t.eventoId);
  const tarde = !t.done && t.fecha && t.fecha < hoy();
  return `<div class="tarea${t.done ? ' hecha' : ''}">
    <button class="check${t.done ? ' on' : ''}" data-tk="${esc(t.id)}" aria-label="${t.done ? 'Marcar como pendiente' : 'Marcar como hecha'}" aria-pressed="${!!t.done}">${t.done ? '✓' : ''}</button>
    <div><div class="tt">${esc(t.t)}</div><div class="meta">${chip(t.quien)}${t.fecha ? `<span class="${tarde ? 'tarde' : ''}">${tarde ? 'Venció el ' : ''}${esc(fCorta(t.fecha))}</span>` : ''}
    ${ev ? `<button class="link" style="background:none;border:0;padding:0;cursor:pointer;color:inherit;text-decoration:underline" data-ev="${esc(ev.id)}">${esc(tituloEv(ev))}</button>` : ''}</div></div>
    <button class="ic" data-tdel="${esc(t.id)}" aria-label="Borrar tarea">✕</button></div>`;
}

/* ---------- calendario ---------- */
let calMes = (() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); })();
let calSel = hoy();
function vCalendario() {
  const y = calMes.getFullYear(), mo = calMes.getMonth();
  const ini = new Date(y, mo, 1); ini.setDate(1 - ((ini.getDay() + 6) % 7));
  const porDia = {}; D.eventos.slice().sort(ordenEv).forEach(e => { (porDia[e.fecha] = porDia[e.fecha] || []).push(e); });
  const dias = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'];
  let celdas = dias.map(d => `<div class="dn">${d}</div>`).join('');
  for (let i = 0; i < 42; i++) {
    const d = new Date(ini); d.setDate(ini.getDate() + i); const k = ymd(d), evs = porDia[k] || [];
    celdas += `<button class="d${d.getMonth() !== mo ? ' fuera' : ''}${k === hoy() ? ' hoy' : ''}${k === calSel ? ' sel' : ''}" data-dia="${k}" aria-label="${esc(fLarga(k))}${evs.length ? ', ' + evs.length + ' eventos' : ''}">
      <span class="n">${d.getDate()}</span>${evs.slice(0, 3).map(e => `<span class="ev ${tipoDe(e)}" style="--c:${TIPOS[tipoDe(e)].c}">${e.hora ? esc(e.hora) + ' ' : ''}${esc(tituloEv(e))}</span>`).join('')}${evs.length > 3 ? `<span class="mas">+${evs.length - 3} más</span>` : ''}</button>`;
  }
  const delDia = porDia[calSel] || [];
  const proximos = D.eventos.filter(e => str(e.fecha) >= hoy()).sort(ordenEv).slice(0, 6);
  $('#vista').innerHTML = `
    <div class="cab"><div><h1>Calendario</h1><p>Programas, reuniones por Meet y juntadas para grabar.</p></div>
      <button class="btn" data-crear="" data-fecha="${calSel}">Nuevo evento</button></div>
    <div class="cal-wrap"><div>
      <div class="cal-nav"><button class="ic" data-mes="-1" aria-label="Mes anterior">‹</button><h2>${calMes.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })}</h2>
        <button class="btn ghost chico" data-mes="0">Hoy</button><button class="ic" data-mes="1" aria-label="Mes siguiente">›</button></div>
      <div class="cal">${celdas}</div>
      <div class="leyenda">${Object.entries(TIPOS).map(([k, t]) => `<span class="tipo ${k}" style="--c:${t.c}">${t.n}</span>`).join('')}</div></div>
    <aside><section class="panel"><h2 style="margin-bottom:6px">${esc(cap(fLarga(calSel)))}</h2>
      ${delDia.length ? `<ul class="lista">${delDia.map(liEvento).join('')}</ul>` : '<p class="muted">No hay nada este día.</p>'}
      <div class="fila" style="margin-top:10px"><button class="btn chico" data-crear="programa" data-fecha="${calSel}">+ Programa</button><button class="btn chico ghost" data-crear="reunion" data-fecha="${calSel}">+ Reunión</button><button class="btn chico ghost" data-crear="grabacion" data-fecha="${calSel}">+ Grabación</button></div></section>
      <section class="panel" style="margin-top:16px"><h3 style="margin-bottom:4px">Lo que viene</h3>
      ${proximos.length ? `<ul class="lista">${proximos.map(liEvento).join('')}</ul>` : '<p class="muted">Todavía no hay eventos.</p>'}</section></aside></div>`;
}

/* ---------- diálogo de evento ---------- */
let evEdit = null;
function abrirEvento(id, tipo, fecha) {
  const e = id ? D.eventos.find(x => x.id === id) : null;
  if (id && !e) return toast('Ese evento ya no existe.');
  evEdit = e ? { ...e, cronograma: arr(e.cronograma).map(r => ({ ...r })), responsables: arr(e.responsables).slice() }
    : { id: uid(), tipo: tipo || 'programa', titulo: '', fecha: fecha || hoy(), hora: tipo === 'programa' || !tipo ? '16:00' : '', fin: tipo === 'programa' || !tipo ? '17:30' : '', meet: '', lugar: tipo === 'programa' || !tipo ? 'Estudio de Podcast Fe' : '', objetivo: '', cronograma: [], responsables: [], nuevo: true };
  pintarEvento();
  if (!$('#dlgEvento').open) $('#dlgEvento').showModal();
}
function pintarEvento() {
  const e = evEdit, ts = e.nuevo ? [] : tareasDe(e.id).sort((a, b) => str(a.fecha).localeCompare(str(b.fecha)));
  const g = !e.nuevo && D.guiones.find(x => x.eventoId === e.id);
  const pl = PLANTILLAS[e.tipo];
  $('#dlgEvento').innerHTML = `<form method="dialog" id="fEv">
    <h2>${e.nuevo ? 'Nuevo evento' : 'Editar evento'}</h2>
    <div class="grid2">
      <div class="campo"><label for="evTipo">Tipo</label><select id="evTipo">${Object.entries(TIPOS).map(([k, t]) => `<option value="${k}"${k === e.tipo ? ' selected' : ''}>${t.n}</option>`).join('')}</select></div>
      <div class="campo"><label for="evTit">Título</label><input id="evTit" value="${esc(e.titulo)}" placeholder="Ej: La Santa Siesta #4: Amistades" maxlength="120"></div>
      <div class="campo"><label for="evF">Fecha</label><input id="evF" type="date" value="${esc(e.fecha)}" required></div>
      <div class="campo"><label for="evH">Empieza</label><input id="evH" type="time" value="${esc(e.hora)}"></div>
      <div class="campo"><label for="evFin">Termina</label><input id="evFin" type="time" value="${esc(e.fin)}"></div>
      <div class="campo"><label for="evLugar">Lugar</label><input id="evLugar" value="${esc(e.lugar)}" placeholder="Meet, la iglesia, casa de Flor…" maxlength="120"></div>
    </div>
    <div class="campo"><label for="evMeet">Link de Meet (si lo dejás vacío se usa el del grupo)</label><input id="evMeet" type="url" value="${esc(e.meet)}" placeholder="https://meet.google.com/…"></div>
    <div class="campo"><label for="evObj">Objetivo: ¿para qué hacemos esto?</label><textarea id="evObj" maxlength="2000" placeholder="Ej: grabar 3 clips cortos para promocionar el programa del sábado">${esc(e.objetivo)}</textarea></div>
    <div class="campo"><label>Responsables</label><div class="miembros">${M.map(m => `<label><input type="checkbox" value="${m.id}"${e.responsables.includes(m.id) ? ' checked' : ''}><i style="--c:${m.c}">${m.n[0]}</i>${m.n}</label>`).join('')}</div></div>
    <div class="bloque"><h3>Cronograma: qué hacemos, cuándo y quién</h3>
      <div class="crono" id="evCrono">${e.cronograma.map((r, i) => filaCrono(r, i)).join('') || '<p class="muted" style="margin:0 0 8px">Sumá los pasos: hora, qué se hace o se graba y quién se encarga.</p>'}</div>
      <button type="button" class="btn ghost chico" id="evAddC">+ Agregar paso</button></div>
    ${e.nuevo && pl ? `<div class="bloque"><label class="fila" style="color:var(--ink);font-size:16px"><input type="checkbox" id="evPl" checked style="width:auto"> Crear la lista de cosas para hacer antes (${pl.length} tareas)</label></div>` : ''}
    ${e.nuevo ? '' : `<div class="bloque"><h3>Antes de este evento</h3><div id="evTs">${ts.map(filaTarea).join('') || '<p class="muted">Sin tareas todavía.</p>'}</div>
      <div class="fila"><input id="evNT" placeholder="Nueva tarea para este evento" maxlength="200" style="flex:1"><button type="button" class="btn chico" id="evAddT">Agregar</button></div></div>
      <div class="bloque fila"><strong style="flex:1">Guion</strong>${g ? `<button type="button" class="btn ghost chico" data-guion="${esc(g.id)}">Abrir “${esc(str(g.titulo) || 'Guion')}”</button>` : `<button type="button" class="btn ghost chico" data-nuevog="${esc(e.id)}">Crear guion para este evento</button>`}</div>`}
    <div class="fila" style="margin-top:18px">${e.nuevo ? '' : '<button type="button" class="btn rojo chico" id="evDel">Borrar</button>'}<span style="flex:1"></span>
      <button type="button" class="btn ghost" id="evNo">Cancelar</button><button class="btn" id="evOk" value="ok">Guardar</button></div></form>`;
}
function filaCrono(r, i) {
  return `<div class="r" data-i="${i}"><input type="time" value="${esc(r.h)}" aria-label="Hora" data-k="h"><input value="${esc(r.q)}" placeholder="Qué se hace / qué se graba" aria-label="Qué" data-k="q" maxlength="200">
    <select data-k="quien" aria-label="Quién"><option value="">¿Quién?</option>${M.map(m => `<option value="${m.id}"${r.quien === m.id ? ' selected' : ''}>${m.n}</option>`).join('')}</select>
    <button type="button" class="ic" data-cdel="${i}" aria-label="Quitar paso">✕</button></div>`;
}
function leerEvento() {
  const e = evEdit, f = $('#fEv');
  e.tipo = $('#evTipo', f).value; e.titulo = $('#evTit', f).value.trim(); e.fecha = $('#evF', f).value;
  e.hora = $('#evH', f).value; e.fin = $('#evFin', f).value; e.lugar = $('#evLugar', f).value.trim();
  e.meet = $('#evMeet', f).value.trim(); e.objetivo = $('#evObj', f).value;
  e.responsables = $$('.miembros input:checked', f).map(i => i.value);
  e.cronograma = $$('#evCrono .r', f).map(r => ({ h: $('[data-k=h]', r).value, q: $('[data-k=q]', r).value, quien: $('[data-k=quien]', r).value }));
}
async function guardarEvento() {
  leerEvento(); const e = evEdit;
  if (!e.fecha) return toast('Poné la fecha.');
  if (e.meet && !safeUrl(e.meet)) return toast('El link de Meet tiene que empezar con https://');
  const crearPl = e.nuevo && $('#evPl') && $('#evPl').checked;
  const { nuevo, id, ...datos } = e;
  datos.cronograma = datos.cronograma.filter(r => r.q || r.h);
  datos.por = YO; if (nuevo) datos.creado = Date.now();
  try {
    await S.put('eventos', id, datos);
    if (crearPl) for (const [t, dd, q] of PLANTILLAS[e.tipo]) await S.put('tareas', uid(), { t, done: false, quien: q, fecha: addDays(e.fecha, dd), eventoId: id });
    $('#dlgEvento').close(); toast(nuevo ? 'Evento agendado' : 'Cambios guardados');
    calSel = e.fecha;
  } catch (err) { /* el aviso ya se mostró */ }
}
$('#dlgEvento').addEventListener('click', async ev => {
  const b = ev.target.closest('button'); if (!b) return;
  if (b.id === 'evNo') { $('#dlgEvento').close(); return; }
  if (b.id === 'evOk') { ev.preventDefault(); guardarEvento(); return; }
  if (b.id === 'evAddC') { leerEvento(); evEdit.cronograma.push({ h: '', q: '', quien: '' }); pintarEvento(); $$('#evCrono [data-k=q]').pop().focus(); return; }
  if (b.dataset.cdel) { leerEvento(); evEdit.cronograma.splice(+b.dataset.cdel, 1); pintarEvento(); return; }
  if (b.id === 'evAddT') {
    const i = $('#evNT'), t = i.value.trim(); if (!t) return;
    leerEvento(); await S.put('tareas', uid(), { t, done: false, quien: '', fecha: evEdit.fecha, eventoId: evEdit.id }).catch(() => {});
    return;
  }
  if (b.id === 'evDel') {
    const ts = tareasDe(evEdit.id);
    if (!(await ask(`¿Borrar “${tituloEv(evEdit)}”${ts.length ? ` y sus ${ts.length} tareas` : ''}? El guion no se borra.`))) return;
    const id = evEdit.id; $('#dlgEvento').close();
    try { await S.del('eventos', id); for (const t of ts) await S.del('tareas', t.id); toast('Evento borrado'); } catch (e) { /* aviso */ }
  }
});
$('#dlgEvento').addEventListener('close', () => render());
document.addEventListener('submit', ev => { if (ev.target.id === 'fEv') { ev.preventDefault(); guardarEvento(); } });
$('#dlgEvento').addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.id === 'evNT') { ev.preventDefault(); $('#evAddT').click(); } });
$('#dlgEvento').addEventListener('change', ev => { if (ev.target.id === 'evTipo' && evEdit.nuevo) { leerEvento(); pintarEvento(); } });

/* ---------- tareas ---------- */
let filtroT = 'todas';
function vTareas(forzar) {
  if (forzar || !$('#tLista')) {
    $('#vista').innerHTML = `<div class="cab"><div><h1>Tareas</h1><p>Lo que hay que hacer antes de cada programa, reunión o grabación.</p></div></div>
      <form class="nueva panel" id="fT"><div class="t1"><label for="tT">Nueva tarea</label><input id="tT" required maxlength="200" placeholder="Ej: Editar el clip del ping-pong"></div>
        <div><label for="tQ">Quién</label><select id="tQ"><option value="">Sin asignar</option>${M.map(m => `<option value="${m.id}"${m.id === YO ? ' selected' : ''}>${m.n}</option>`).join('')}</select></div>
        <div><label for="tF">Para cuándo</label><input id="tF" type="date"></div>
        <div><label for="tE">Evento</label><select id="tE"></select></div>
        <button class="btn">Agregar</button></form>
      <div class="filtros" id="tFil" role="group" aria-label="Filtrar"></div><div id="tLista"></div>`;
  }
  const sel = $('#tE'), v = sel.value;
  sel.innerHTML = '<option value="">Ninguno</option>' + D.eventos.filter(e => str(e.fecha) >= addDays(hoy(), -7)).sort(ordenEv).map(e => `<option value="${esc(e.id)}">${esc(fCorta(e.fecha))} · ${esc(tituloEv(e))}</option>`).join('');
  sel.value = v;
  $('#tFil').innerHTML = [['todas', 'Todas'], ...(YO ? [['mias', 'Mías']] : []), ...M.map(m => [m.id, m.n]), ['nadie', 'Sin asignar']]
    .map(([k, n]) => `<button type="button" data-fil="${k}" class="${filtroT === k ? 'on' : ''}" aria-pressed="${filtroT === k}">${n}</button>`).join('');
  const f = filtroT === 'todas' ? () => true : filtroT === 'mias' ? t => t.quien === YO : filtroT === 'nadie' ? t => !t.quien : t => t.quien === filtroT;
  const lista = D.tareas.filter(f).sort((a, b) => str(a.fecha || '9999').localeCompare(str(b.fecha || '9999')));
  const h = hoy(), sem = addDays(h, 7), pend = lista.filter(t => !t.done), hechas = lista.filter(t => t.done);
  const grupos = [['Vencidas', pend.filter(t => t.fecha && t.fecha < h)], ['Esta semana', pend.filter(t => t.fecha && t.fecha >= h && t.fecha <= sem)],
    ['Más adelante', pend.filter(t => t.fecha && t.fecha > sem)], ['Sin fecha', pend.filter(t => !t.fecha)]];
  $('#tLista').innerHTML = (pend.length ? grupos.filter(g => g[1].length).map(([n, ts]) => `<h2 class="grupo">${n} · ${ts.length}</h2>${ts.map(filaTarea).join('')}`).join('')
    : '<div class="vacio">No hay tareas pendientes acá.</div>')
    + (hechas.length ? `<details class="hechas" style="margin-top:18px"><summary>Hechas · ${hechas.length}</summary>${hechas.map(filaTarea).join('')}</details>` : '');
}
document.addEventListener('submit', async ev => {
  if (ev.target.id !== 'fT') return; ev.preventDefault();
  const t = $('#tT').value.trim(); if (!t) return;
  try { await S.put('tareas', uid(), { t, done: false, quien: $('#tQ').value, fecha: $('#tF').value, eventoId: $('#tE').value || null }); $('#tT').value = ''; $('#tT').focus(); } catch (e) { /* aviso */ }
});

/* ---------- guiones (tablero de notas) ---------- */
let busca = '';
const textoDe = html => new DOMParser().parseFromString(str(html).replace(/<(\/p|\/div|br|\/h[1-3]|\/li|\/blockquote)[^>]*>/gi, '$&\n'), 'text/html').body.textContent.replace(/\n{3,}/g, '\n\n').trim();
function vGuiones(forzar) {
  if (forzar || !$('#gNotas')) {
    $('#vista').innerHTML = `<div class="cab"><div><h1>Guiones</h1><p>Un guion por programa. Se guarda solo mientras escribís.</p></div>
      <div class="fila"><input class="buscar" id="gBus" type="search" placeholder="Buscar en los guiones" aria-label="Buscar" value="${esc(busca)}"><button class="btn" id="gNuevo">Nuevo guion</button></div></div><div id="gNotas"></div>`;
  }
  const q = busca.toLowerCase();
  const ls = D.guiones.map(g => ({ g, tx: textoDe(g.html) })).filter(({ g, tx }) => !q || (str(g.titulo) + ' ' + tx).toLowerCase().includes(q))
    .sort((a, b) => (b.g.editado || 0) - (a.g.editado || 0));
  const card = ({ g, tx }) => {
    const ev = g.eventoId && D.eventos.find(e => e.id === g.eventoId), col = COL_NOTA.find(c => c[0] === g.color);
    return `<button class="nota" data-guion="${esc(g.id)}" style="--nc:${col ? col[0] : '#fff'}">${g.fijado ? '<span class="pin" aria-label="Fijado">●</span>' : ''}
      <h3>${esc(str(g.titulo) || 'Sin título')}</h3><p>${esc(tx.slice(0, 600)) || '<span class="muted">Vacío</span>'}</p>
      <div class="pie">${ev ? `<span class="tipo" style="--c:${TIPOS[tipoDe(ev)].c}">${esc(fCorta(ev.fecha))}</span>` : ''}${mem(g.por) ? 'Editó ' + mem(g.por).n : ''}</div></button>`;
  };
  const fij = ls.filter(x => x.g.fijado), otros = ls.filter(x => !x.g.fijado);
  $('#gNotas').innerHTML = !ls.length ? (q ? '<div class="vacio">No encontré nada con eso.</div>' : '<div class="vacio">Todavía no hay guiones.<br><button class="btn" id="gNuevo2">Escribir el primero</button></div>')
    : (fij.length ? `<p class="sec">Fijados</p><div class="notas">${fij.map(card).join('')}</div>${otros.length ? '<p class="sec">Otros</p>' : ''}` : '') + `<div class="notas">${otros.map(card).join('')}</div>`;
}
document.addEventListener('input', ev => { if (ev.target.id === 'gBus') { busca = ev.target.value; vGuiones(); } });

/* plantilla del guion, basada en guion/plantilla-guion.md */
const PLANTILLA_GUION = `<h1>La Santa Siesta #__: (tema)</h1><p><b>Sábado</b> __ · 16:00 a 17:30 · <b>Mesa:</b> __ · <b>Técnica:</b> __</p>
<h2>0. Antes del vivo</h2><ul class="chk"><li>Prueba de sonido</li><li>Escenas de OBS listas</li><li>Encuesta cargada</li></ul>
<h2>1. Apertura (5 min)</h2><p>Elías saluda, presenta el tema y al panel.</p>
<h2>2. Ping-pong (10 min)</h2><ul><li>Pregunta rápida 1</li><li>Pregunta rápida 2</li></ul>
<h2>3. Debate (15 min)</h2><blockquote>Pregunta disparadora: …</blockquote><p>Postura A: … / Postura B: …</p>
<h2>4. Top 3 (10 min)</h2><ol><li>…</li><li>…</li><li>…</li></ol>
<h2>5. Confesiones (10 min)</h2><p>Mensajes del chat o anónimos.</p>
<h2>6. Encuesta y recap (5 min)</h2><p>Resultado de la encuesta y resumen en 3 frases.</p>
<h2>7. Cierre (5 min)</h2><p>Versículo o reflexión, agradecer, avisar el próximo programa.</p><p><i>Si el tema fue sensible: compartir a dónde pedir ayuda.</i></p>`;

/* limpieza de HTML: solo formato de texto */
const OK_TAGS = new Set('B STRONG I EM U S STRIKE H1 H2 H3 P DIV BR UL OL LI BLOCKQUOTE SPAN MARK FONT'.split(' '));
const FUERA = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'TEMPLATE', 'SVG', 'MATH', 'NOSCRIPT', 'TITLE', 'META', 'LINK']);
const colorOk = v => v && /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|[a-z]{3,20})$/i.test(v.trim());
function clean(html) {
  const src = new DOMParser().parseFromString('<body>' + str(html) + '</body>', 'text/html').body;
  const out = document.createElement('div');
  (function walk(a, b) {
    for (const n of a.childNodes) {
      if (n.nodeType === 3) { b.appendChild(document.createTextNode(n.nodeValue)); continue; }
      if (n.nodeType !== 1 || FUERA.has(n.tagName)) continue;
      if (!OK_TAGS.has(n.tagName)) { walk(n, b); continue; }
      const el = document.createElement(n.tagName === 'FONT' ? 'span' : n.tagName.toLowerCase());
      const col = n.tagName === 'FONT' ? n.getAttribute('color') : n.style && n.style.color, bg = n.style && n.style.backgroundColor;
      if (colorOk(col)) el.style.color = col;
      if (colorOk(bg)) el.style.backgroundColor = bg;
      if (n.tagName === 'UL' && n.classList.contains('chk')) el.className = 'chk';
      if (n.tagName === 'LI' && n.classList.contains('done')) el.className = 'done';
      walk(n, el); b.appendChild(el);
    }
  })(src, out);
  return out.innerHTML;
}

/* editor */
let ED = null; // {id, base, timer, ultimo, sucio}
const BARRA = [
  ['undo', '↶', 'Deshacer'], ['redo', '↷', 'Rehacer'], '|',
  ['h1', 'T1', 'Título'], ['h2', 'T2', 'Subtítulo'], ['p', '¶', 'Texto normal'], '|',
  ['bold', '<b>B</b>', 'Negrita'], ['italic', '<i>I</i>', 'Cursiva'], ['underline', '<u>U</u>', 'Subrayado'], ['strikeThrough', '<s>S</s>', 'Tachado'], '|',
  ['mark', '<span style="background:#FFF08A;padding:0 4px">M</span>', 'Resaltar'],
  ['c:#10301C', '<span class="sw" style="background:#10301C"></span>', 'Texto negro'], ['c:#E0127A', '<span class="sw" style="background:#E0127A"></span>', 'Texto rosa'],
  ['c:#1A8C3E', '<span class="sw" style="background:#1A8C3E"></span>', 'Texto verde'], ['c:#2F5FC4', '<span class="sw" style="background:#2F5FC4"></span>', 'Texto azul'], '|',
  ['insertUnorderedList', '•', 'Lista'], ['insertOrderedList', '1.', 'Lista numerada'], ['chk', '☑', 'Lista de casillas'], ['quote', '❝', 'Cita'], '|',
  ['removeFormat', '⌫', 'Quitar formato']
];
function abrirGuion(id) {
  const g = D.guiones.find(x => x.id === id); if (!g) return toast('Ese guion ya no existe.');
  if ($('#dlgEvento').open) $('#dlgEvento').close();
  ED = { id, base: { ...g }, timer: 0, ultimo: clean(g.html), sucio: false };
  const ed = $('#editor'), col = COL_NOTA.find(c => c[0] === g.color);
  ed.innerHTML = `<div class="ed" role="dialog" aria-modal="true" aria-label="Guion" style="--ec:${col ? col[0] : '#fff'}">
    <div class="ed-top"><input id="edTit" value="${esc(g.titulo)}" placeholder="Título" aria-label="Título" maxlength="140">
      <button class="ic${g.fijado ? ' on' : ''}" id="edPin" aria-pressed="${!!g.fijado}" title="Fijar arriba" aria-label="Fijar arriba">📌</button>
      <button class="btn chico" id="edCerrar">Listo</button></div>
    <div class="barra-ed" role="toolbar" aria-label="Formato">${BARRA.map(b => b === '|' ? '<span class="sep"></span>' : `<button class="ic" data-cmd="${b[0]}" title="${b[2]}" aria-label="${b[2]}">${b[1]}</button>`).join('')}</div>
    <div class="cambio" id="edCambio" hidden>Otra persona cambió este guion. <button class="btn chico" id="edTraer">Ver la versión nueva</button></div>
    <div class="texto" id="edTxt" contenteditable="true" spellcheck="true" aria-label="Texto del guion">${ED.ultimo}</div>
    <div class="ed-pie"><div class="colores" role="group" aria-label="Color de la nota">${COL_NOTA.map(([c, n]) => `<button style="--sw:${c}" data-col="${c}" title="${n}" aria-label="${n}" class="${(g.color || '#FFFFFF') === c ? 'on' : ''}"></button>`).join('')}</div>
      <select id="edEv" aria-label="Programa"><option value="">Sin programa</option>${D.eventos.slice().sort(ordenEv).map(e => `<option value="${esc(e.id)}"${e.id === g.eventoId ? ' selected' : ''}>${esc(fCorta(e.fecha))} · ${esc(tituloEv(e))}</option>`).join('')}</select>
      <button class="btn ghost chico" id="edPl">Pegar plantilla</button><button class="btn rojo chico" id="edDel">Borrar</button>
      <span class="estado" id="edEst">Guardado</span></div></div>`;
  ed.hidden = false; document.body.style.overflow = 'hidden';
  try { document.execCommand('styleWithCSS', false, true); } catch (e) { /* algunos navegadores no lo tienen */ }
  const t = $('#edTxt'); t.focus();
  if (!t.textContent.trim()) { /* nota vacía: el cursor queda listo para escribir */ }
}
function cambioGuion(campos) {
  if (!ED) return; Object.assign(ED.base, campos); ED.sucio = true;
  $('#edEst').textContent = 'Guardando…';
  clearTimeout(ED.timer); ED.timer = setTimeout(guardarGuion, 700);
}
async function guardarGuion() {
  if (!ED || !ED.sucio) return;
  clearTimeout(ED.timer); ED.sucio = false;
  const html = clean($('#edTxt').innerHTML);
  if (html.length > 200000) { $('#edEst').textContent = 'El guion es demasiado largo para guardarlo'; return; }
  ED.ultimo = html;
  const { id, ...datos } = ED.base; datos.html = html; datos.titulo = $('#edTit').value.trim(); datos.editado = Date.now(); datos.por = YO;
  ED.base.editado = datos.editado;
  try { await S.put('guiones', ED.id, datos); if (ED) $('#edEst').textContent = 'Guardado'; } catch (e) { if (ED) $('#edEst').textContent = 'Sin guardar'; }
}
async function cerrarGuion() {
  if (!ED) return;
  await guardarGuion();
  const g = D.guiones.find(x => x.id === ED.id);
  if (g && !str(g.titulo) && !textoDe(g.html)) S.del('guiones', g.id).catch(() => {});
  ED = null; $('#editor').hidden = true; $('#editor').innerHTML = ''; document.body.style.overflow = '';
  render();
}
async function nuevoGuion(eventoId) {
  const ev = eventoId && D.eventos.find(e => e.id === eventoId), id = uid();
  const d = { titulo: ev ? tituloEv(ev) : '', html: ev ? PLANTILLA_GUION : '', color: ev ? '#E3F9E8' : '#FFFFFF', fijado: false, eventoId: eventoId || null, editado: Date.now(), por: YO };
  try { await S.put('guiones', id, d); D.guiones.some(g => g.id === id) || D.guiones.push({ ...d, id }); abrirGuion(id); } catch (e) { /* aviso */ }
}
function alCambiarGuiones() {
  if (!ED) return;
  const g = D.guiones.find(x => x.id === ED.id);
  if (!g) { toast('Alguien borró este guion.'); ED = null; $('#editor').hidden = true; document.body.style.overflow = ''; return; }
  if ((g.editado || 0) > (ED.base.editado || 0) && clean(g.html) !== ED.ultimo) {
    if (!ED.sucio && document.activeElement !== $('#edTxt')) traerRemoto(g); else $('#edCambio').hidden = false;
  }
}
function traerRemoto(g) {
  ED.base = { ...g }; ED.ultimo = clean(g.html); ED.sucio = false;
  $('#edTxt').innerHTML = ED.ultimo; $('#edTit').value = str(g.titulo); $('#edCambio').hidden = true;
}
function listaActual() { const s = getSelection(); if (!s.rangeCount) return null; let n = s.anchorNode; n = n && (n.nodeType === 1 ? n : n.parentElement); return n && n.closest('#edTxt ul, #edTxt ol'); }
$('#editor').addEventListener('mousedown', ev => { if (ev.target.closest('[data-cmd]')) ev.preventDefault(); });
$('#editor').addEventListener('click', async ev => {
  const b = ev.target.closest('button');
  const li = ev.target.closest('#edTxt ul.chk > li');
  if (li && !b && ev.offsetX < 28) { li.classList.toggle('done'); cambioGuion({}); return; }
  if (ev.target === $('#editor')) { cerrarGuion(); return; }
  if (!b) return;
  const c = b.dataset.cmd;
  if (c) {
    $('#edTxt').focus();
    if (c === 'h1' || c === 'h2' || c === 'p') document.execCommand('formatBlock', false, '<' + c + '>');
    else if (c === 'quote') document.execCommand('formatBlock', false, '<blockquote>');
    else if (c === 'mark') document.execCommand('hiliteColor', false, '#FFF08A');
    else if (c.startsWith('c:')) document.execCommand('foreColor', false, c.slice(2));
    else if (c === 'chk') {
      let l = listaActual();
      if (!l || l.tagName !== 'UL') { document.execCommand('insertUnorderedList'); l = listaActual(); }
      if (l) l.classList.toggle('chk');
    } else document.execCommand(c);
    cambioGuion({}); return;
  }
  if (b.id === 'edCerrar') cerrarGuion();
  else if (b.id === 'edPin') { const f = !ED.base.fijado; b.classList.toggle('on', f); b.setAttribute('aria-pressed', f); cambioGuion({ fijado: f }); }
  else if (b.dataset.col) { $$('.colores button').forEach(x => x.classList.toggle('on', x === b)); $('.ed').style.setProperty('--ec', b.dataset.col); cambioGuion({ color: b.dataset.col }); }
  else if (b.id === 'edPl') { const t = $('#edTxt'); const np = document.createElement('p'); np.appendChild(document.createElement('br')); t.appendChild(np); t.focus(); const r = document.createRange(); r.setStart(np, 0); r.collapse(true); const s = getSelection(); s.removeAllRanges(); s.addRange(r); document.execCommand('insertHTML', false, PLANTILLA_GUION); cambioGuion({}); }
  else if (b.id === 'edTraer') { const g = D.guiones.find(x => x.id === ED.id); if (g) traerRemoto(g); }
  else if (b.id === 'edDel') {
    if (!(await ask('¿Borrar este guion? No se puede recuperar.'))) return;
    const id = ED.id; clearTimeout(ED.timer); ED = null; $('#editor').hidden = true; document.body.style.overflow = '';
    S.del('guiones', id).then(() => toast('Guion borrado')).catch(() => {});
  }
});
$('#editor').addEventListener('input', ev => {
  if (!ED) return;
  if (ev.target.id === 'edTxt' || ev.target.id === 'edTit') cambioGuion({});
});
$('#editor').addEventListener('change', ev => { if (ev.target.id === 'edEv') cambioGuion({ eventoId: ev.target.value || null }); });
$('#editor').addEventListener('paste', ev => {
  if (ev.target.closest('#edTxt')) { ev.preventDefault(); document.execCommand('insertText', false, ev.clipboardData.getData('text/plain')); }
});
$('#editor').addEventListener('keydown', ev => {
  if (ev.key === 'Escape') { ev.preventDefault(); cerrarGuion(); }
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 's') { ev.preventDefault(); guardarGuion(); }
});

/* ---------- pizarrón ---------- */
const PZ = { id: '', herr: 'lapiz', color: COL_LAPIZ[0], zoom: 1, notas: [], trazos: [], unsub: [], dibujando: null, timers: {} };
function salirPizarron() { PZ.unsub.forEach(f => f()); PZ.unsub = []; PZ.subId = ''; }
function vPizarron(forzar) {
  if (!PZ.id || !D.pizarras.some(p => p.id === PZ.id)) PZ.id = (D.pizarras.slice().sort((a, b) => (b.creado || 0) - (a.creado || 0))[0] || {}).id || '';
  if (!PZ.id) {
    salirPizarron();
    $('#vista').innerHTML = `<div class="cab"><div><h1>Pizarrón</h1><p>Para presentar proyectos y explicar ideas en la Meet: dibujá y pegá notitas, todos lo ven en vivo.</p></div></div>
      <div class="vacio">No hay pizarrones todavía.<br><button class="btn" id="pzNuevo">Crear el primer pizarrón</button></div>`;
    return;
  }
  if (forzar || !$('#wbIn') || PZ.subId !== PZ.id) {
    $('#vista').innerHTML = `<div class="cab"><div><h1>Pizarrón</h1><p>Todos ven los cambios en vivo. Compartí esta pestaña en la Meet para presentar.</p></div></div>
      <div class="wb-bar">
        <div class="wb-fila"><select id="pzSel" aria-label="Pizarrón"></select><button class="btn ghost chico" id="pzNuevo">+ Nuevo</button>
          <span class="wb-esp"></span><button class="btn ghost chico" id="pzLimpiar">Limpiar</button><button class="btn ghost chico" id="pzDel">Eliminar</button><button class="btn chico" id="pzPres">Presentar</button></div>
        <div class="wb-fila"><div class="herr" role="group" aria-label="Herramienta">
          <button class="ic" data-h="lapiz">✏️ Lápiz</button><button class="ic" data-h="nota">🗒 Nota</button><button class="ic" data-h="borrar">⌫ Goma</button><button class="ic" data-h="mano">✋ Mover</button></div>
          <div class="pal" role="group" aria-label="Color">${COL_LAPIZ.map(c => `<button data-pc="${c}" style="--sw:${c}" aria-label="Color ${c}"></button>`).join('')}</div>
          <div class="herr zoom"><button class="ic" data-z="-1" aria-label="Alejar">−</button><button class="ic" data-z="0" aria-label="Ajustar a la pantalla">⤢</button><button class="ic" data-z="1" aria-label="Acercar">+</button></div></div></div>
      <div class="wb-wrap" id="wbWrap"><button class="btn chico" id="pzSalir" hidden style="position:fixed;top:12px;right:12px;z-index:5">Salir de presentar</button>
        <div class="wb" id="wb"><div class="wb-in" id="wbIn"><svg id="wbSvg" viewBox="0 0 1600 1000" aria-hidden="true"></svg><div id="wbNotas"></div></div></div></div>`;
    if (PZ.subId !== PZ.id) {
      salirPizarron(); PZ.subId = PZ.id; PZ.notas = []; PZ.trazos = [];
      PZ.unsub.push(S.watch('pizarras/' + PZ.id + '/notas', d => { PZ.notas = d; pintarPizarra(); }));
      PZ.unsub.push(S.watch('pizarras/' + PZ.id + '/trazos', d => { PZ.trazos = d; pintarPizarra(); }));
    }
    ajustarZoom(0);
  }
  $('#pzSel').innerHTML = D.pizarras.slice().sort((a, b) => (b.creado || 0) - (a.creado || 0)).map(p => `<option value="${esc(p.id)}"${p.id === PZ.id ? ' selected' : ''}>${esc(str(p.titulo) || 'Sin título')}</option>`).join('');
  $$('[data-h]').forEach(b => b.classList.toggle('on', b.dataset.h === PZ.herr));
  $$('[data-pc]').forEach(b => b.classList.toggle('on', b.dataset.pc === PZ.color));
  $('#wbIn').classList.toggle('borrar', PZ.herr === 'borrar');
  $('#wbWrap').style.touchAction = PZ.herr === 'mano' ? 'auto' : 'none';
  pintarPizarra();
}
function pintarPizarra() {
  const svg = $('#wbSvg'), cont = $('#wbNotas'); if (!svg) return;
  const ids = new Set(PZ.trazos.map(t => t.id));
  $$('path[data-id]', svg).forEach(p => { if (!ids.has(p.dataset.id)) p.remove(); });
  for (const t of PZ.trazos) {
    if (svg.querySelector(`path[data-id="${CSS.escape(t.id)}"]`)) continue;
    const d = str(t.p); if (!/^[ML\d\s.\-]+$/.test(d)) continue;
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', d); p.setAttribute('stroke', colorOk(t.c) ? t.c : '#10301C'); p.setAttribute('stroke-width', Math.min(30, Math.max(1, +t.w || 4)));
    p.dataset.id = t.id; svg.appendChild(p);
  }
  const nids = new Set(PZ.notas.map(n => n.id));
  $$('.post', cont).forEach(el => { if (!nids.has(el.dataset.id)) el.remove(); });
  for (const n of PZ.notas) {
    let el = cont.querySelector(`.post[data-id="${CSS.escape(n.id)}"]`);
    if (!el) {
      el = document.createElement('div'); el.className = 'post'; el.dataset.id = n.id;
      el.innerHTML = '<div class="asa" title="Arrastrá para mover"><button type="button" aria-label="Borrar nota">✕</button></div><textarea aria-label="Nota" maxlength="500"></textarea>';
      cont.appendChild(el);
    }
    if (el.dataset.mov) continue;
    el.style.left = Math.max(0, Math.min(1390, +n.x || 0)) + 'px'; el.style.top = Math.max(0, Math.min(850, +n.y || 0)) + 'px';
    el.style.setProperty('--nc', COL_POST.includes(n.c) ? n.c : COL_POST[0]);
    const ta = el.querySelector('textarea');
    if (document.activeElement !== ta && !PZ.timers[n.id] && ta.value !== str(n.t)) ta.value = str(n.t);
  }
}
function ajustarZoom(dz) {
  const w = $('#wbWrap'); if (!w) return;
  PZ.zoom = dz === 0 ? Math.max(0.3, Math.min(1.5, (w.clientWidth - 4) / 1600)) : Math.max(0.3, Math.min(2, PZ.zoom + dz * 0.15));
  $('#wbIn').style.transform = `scale(${PZ.zoom})`;
  $('#wb').style.width = 1600 * PZ.zoom + 'px'; $('#wb').style.height = 1000 * PZ.zoom + 'px';
}
const puntoPZ = ev => { const r = $('#wbIn').getBoundingClientRect(); return [Math.round((ev.clientX - r.left) / PZ.zoom), Math.round((ev.clientY - r.top) / PZ.zoom)]; };
document.addEventListener('pointerdown', ev => {
  const wbIn = ev.target.closest && ev.target.closest('#wbIn'); if (!wbIn) return;
  const post = ev.target.closest('.post');
  if (post) {
    if (!ev.target.closest('.asa') || ev.target.closest('button')) return;
    ev.preventDefault(); const [x0, y0] = puntoPZ(ev), ox = parseFloat(post.style.left), oy = parseFloat(post.style.top);
    post.dataset.mov = '1'; post.setPointerCapture(ev.pointerId);
    const mover = e => { const [x, y] = puntoPZ(e); post.style.left = Math.max(0, Math.min(1390, ox + x - x0)) + 'px'; post.style.top = Math.max(0, Math.min(850, oy + y - y0)) + 'px'; };
    const soltar = () => {
      post.removeEventListener('pointermove', mover); delete post.dataset.mov;
      const n = PZ.notas.find(q => q.id === post.dataset.id);
      if (n) { const { id, ...d } = n; S.put('pizarras/' + PZ.id + '/notas', id, { ...d, x: parseFloat(post.style.left), y: parseFloat(post.style.top) }).catch(() => {}); }
    };
    post.addEventListener('pointermove', mover); post.addEventListener('pointerup', soltar, { once: true }); post.addEventListener('pointercancel', soltar, { once: true });
    return;
  }
  if (PZ.herr === 'borrar') { const p = ev.target.closest('path[data-id]'); if (p) { p.remove(); S.del('pizarras/' + PZ.id + '/trazos', p.dataset.id).catch(() => {}); } return; }
  if (PZ.herr === 'nota') {
    const [x, y] = puntoPZ(ev), id = uid();
    S.put('pizarras/' + PZ.id + '/notas', id, { x: Math.max(0, x - 100), y: Math.max(0, y - 20), t: '', c: COL_POST[PZ.notas.length % COL_POST.length] })
      .then(() => setTimeout(() => { const ta = $(`.post[data-id="${id}"] textarea`); ta && ta.focus(); }, 60)).catch(() => {});
    return;
  }
  if (PZ.herr !== 'lapiz') return;
  ev.preventDefault();
  const [x, y] = puntoPZ(ev), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('stroke', PZ.color); p.setAttribute('stroke-width', 4); $('#wbSvg').appendChild(p);
  PZ.dibujando = { p, d: `M${x} ${y}`, n: 1 }; p.setAttribute('d', PZ.dibujando.d + ` L${x} ${y}`);
  wbIn.setPointerCapture(ev.pointerId);
});
document.addEventListener('pointermove', ev => {
  const dd = PZ.dibujando; if (!dd) return;
  const [x, y] = puntoPZ(ev); dd.d += ` L${x} ${y}`; dd.n++; dd.p.setAttribute('d', dd.d);
});
function finTrazo() {
  const dd = PZ.dibujando; if (!dd) return; PZ.dibujando = null;
  if (dd.n < 2) dd.d += ' L' + dd.d.slice(1).trim().split(' ').map(v => +v + 1).join(' ');
  const id = uid(); dd.p.dataset.id = id;
  S.put('pizarras/' + PZ.id + '/trazos', id, { c: PZ.color, w: 4, p: dd.d.slice(0, 120000), t: Date.now() }).catch(() => dd.p.remove());
}
document.addEventListener('pointerup', finTrazo); document.addEventListener('pointercancel', finTrazo);
document.addEventListener('input', ev => {
  const ta = ev.target.closest && ev.target.closest('.post textarea'); if (!ta) return;
  const nid = ta.parentElement.dataset.id; clearTimeout(PZ.timers[nid]);
  PZ.timers[nid] = setTimeout(() => {
    delete PZ.timers[nid]; const n = PZ.notas.find(q => q.id === nid);
    if (n) { const { id, ...d } = n; S.put('pizarras/' + PZ.id + '/notas', id, { ...d, t: ta.value }).catch(() => {}); }
  }, 600);
});
function presentar(si) {
  const w = $('#wbWrap'); if (!w) return;
  w.classList.toggle('full', si); $('#pzSalir').hidden = !si; document.body.style.overflow = si ? 'hidden' : '';
  ajustarZoom(0);
}
async function nuevoPizarron() {
  const id = uid(), n = D.pizarras.length + 1;
  try { await S.put('pizarras', id, { titulo: 'Pizarrón ' + n + ' · ' + fCorta(hoy()), creado: Date.now(), por: YO }); PZ.id = id; render(true); } catch (e) { /* aviso */ }
}

/* ---------- clics generales ---------- */
document.addEventListener('click', async ev => {
  const a = ev.target.closest('a,button'); if (!a) return;
  const ds = a.dataset;
  if (a.id === 'meetTop' && ds.falta) { ev.preventDefault(); abrirYo(); return; }
  if (a.id === 'btnYo') return abrirYo();
  if (ds.ev) return abrirEvento(ds.ev);
  if ('crear' in ds) return abrirEvento(null, ds.crear || 'programa', ds.fecha);
  if (ds.guion) return abrirGuion(ds.guion);
  if (ds.nuevog) return nuevoGuion(ds.nuevog);
  if (a.id === 'gNuevo' || a.id === 'gNuevo2') return nuevoGuion(null);
  if (ds.tk) {
    const t = D.tareas.find(x => x.id === ds.tk); if (!t) return;
    const { id, ...d } = t; return S.put('tareas', id, { ...d, done: !t.done }).catch(() => {});
  }
  if (ds.tdel) {
    const t = D.tareas.find(x => x.id === ds.tdel); if (!t || !(await ask(`¿Borrar la tarea “${t.t}”?`))) return;
    return S.del('tareas', t.id).catch(() => {});
  }
  if (ds.fil) { filtroT = ds.fil; return vTareas(); }
  if (ds.dia) { calSel = ds.dia; const d = parse(calSel); if (d.getMonth() !== calMes.getMonth()) calMes = new Date(d.getFullYear(), d.getMonth(), 1); return vCalendario(); }
  if (ds.mes !== undefined) {
    if (ds.mes === '0') { const d = new Date(); calMes = new Date(d.getFullYear(), d.getMonth(), 1); calSel = hoy(); }
    else calMes = new Date(calMes.getFullYear(), calMes.getMonth() + +ds.mes, 1);
    return vCalendario();
  }
  if (a.id === 'pzNuevo') return nuevoPizarron();
  if (ds.h) { PZ.herr = ds.h; return vPizarron(); }
  if (ds.pc) { PZ.color = ds.pc; if (PZ.herr !== 'lapiz') PZ.herr = 'lapiz'; return vPizarron(); }
  if (ds.z !== undefined) return ajustarZoom(+ds.z);
  if (a.id === 'pzPres') return presentar(true);
  if (a.id === 'pzSalir') return presentar(false);
  if (a.id === 'pzLimpiar') {
    if (!PZ.trazos.length || !(await ask('¿Limpiar todos los dibujos de este pizarrón? Las notas quedan.'))) return;
    for (const t of PZ.trazos.slice()) await S.del('pizarras/' + PZ.id + '/trazos', t.id).catch(() => {});
    return;
  }
  if (a.id === 'pzDel') {
    const p = D.pizarras.find(x => x.id === PZ.id); if (!p || !(await ask(`¿Borrar “${str(p.titulo) || 'este pizarrón'}” con todo lo que tiene?`))) return;
    const id = PZ.id, ns = PZ.notas.slice(), ts = PZ.trazos.slice(); salirPizarron(); PZ.id = '';
    try { for (const n of ns) await S.del('pizarras/' + id + '/notas', n.id); for (const t of ts) await S.del('pizarras/' + id + '/trazos', t.id); await S.del('pizarras', id); toast('Pizarrón borrado'); } catch (e) { /* aviso */ }
    return;
  }
  const bp = a.closest('.post .asa button');
  if (bp) { const id = a.closest('.post').dataset.id; a.closest('.post').remove(); S.del('pizarras/' + PZ.id + '/notas', id).catch(() => {}); }
});
document.addEventListener('change', ev => {
  if (ev.target.id === 'pzSel') { PZ.id = ev.target.value; render(true); }
});
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && $('#wbWrap.full')) presentar(false); });
addEventListener('resize', () => { if ($('#wbWrap')) ajustarZoom(0); });

/* ---------- mi cuenta + link de Meet ---------- */
function abrirYo() {
  const d = $('#dlgYo'), m = mem(YO);
  const quien = S.local
    ? `<h2>¿Quién sos?</h2><p class="muted" style="margin-top:-6px">En modo prueba elegís a mano. Con Supabase lo sabe por tu mail.</p>
       <div class="soy">${M.map(x => `<button type="button" data-soy="${x.id}" class="${x.id === YO ? 'on' : ''}" aria-pressed="${x.id === YO}"><i style="--c:${x.c}">${x.n[0]}</i>${x.n}</button>`).join('')}</div>`
    : `<h2>Tu cuenta</h2><div class="fila">${m ? chip(m.id) : ''}<span class="muted">${esc(MAIL)}</span><span style="flex:1"></span><button type="button" class="btn ghost chico" id="yoSalir">Salir</button></div>`;
  d.innerHTML = `${quien}
    <div class="bloque"><label for="yoMeet">Link fijo de la Meet del grupo</label>
      <div class="fila"><input id="yoMeet" type="url" placeholder="https://meet.google.com/abc-defg-hij" value="${esc(D.ajustes.meet)}" style="flex:1"><button type="button" class="btn chico" id="yoMeetOk">Guardar link</button></div>
      <p class="muted" style="font-size:14px">Creen una reunión fija en Meet (la misma para siempre) y péguenla acá: aparece en el botón de arriba para todos.</p></div>
    <div class="fila fin"><button type="button" class="btn" id="yoOk">Listo</button></div>`;
  d.showModal();
}
$('#dlgYo').addEventListener('click', async ev => {
  const b = ev.target.closest('button'); if (!b) return;
  if (b.dataset.soy) { await guardarYo(b.dataset.soy); $$('#dlgYo [data-soy]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); }
  if (b.id === 'yoOk') $('#dlgYo').close();
  if (b.id === 'yoSalir') { await S.sb.auth.signOut(); location.replace(location.pathname); }
  if (b.id === 'yoMeetOk') {
    const v = $('#yoMeet').value.trim();
    if (v && !safeUrl(v)) return toast('El link tiene que empezar con https://');
    try { await S.put('ajustes', 'general', { ...D.ajustes, meet: v }); toast('Link de Meet guardado'); } catch (e) { /* aviso */ }
  }
});

/* ---------- arranque ---------- */
async function entrar() {
  /* vuelve del mail de "me olvidé la contraseña" */
  const recupera = /type=recovery/.test(location.hash);
  let quiereNueva = false;
  S.sb.auth.onAuthStateChange(ev => {
    if (ev === 'PASSWORD_RECOVERY') quiereNueva = true;
    if (ev === 'SIGNED_OUT' && entrar.listo) location.replace(location.pathname);
  });
  let { data: { session } } = await S.sb.auth.getSession();
  if (recupera || quiereNueva) { if (location.hash) history.replaceState(null, '', location.pathname); if (session) await pedirNueva(); }
  let msg = '';
  for (;;) {
    if (!session) session = await pedirLogin(msg);
    MAIL = str(session.user && session.user.email).toLowerCase();
    const { data, error } = await S.sb.from('miembros').select('email,integrante');
    if (error && /relation .* does not exist|schema cache/i.test(error.message)) { ocultarLogin(); aviso('Falta crear las tablas en Supabase: corré el archivo supabase.sql en el SQL Editor.'); return false; }
    const yo = (data || []).find(r => str(r.email).toLowerCase() === MAIL);
    if (yo && mem(yo.integrante)) { YO = yo.integrante; break; }
    await S.sb.auth.signOut(); session = null;
    msg = error ? 'No se pudo comprobar tu cuenta. Probá de nuevo.' : 'Tu mail no está en la lista del equipo. Pedile a Elías que lo agregue.';
  }
  ocultarLogin(); entrar.listo = true;
  return true;
}
(async function inicio() {
  try { await S.init(); } catch (e) { aviso('No se pudo cargar la conexión con la base. Recargá la página.'); $('#vista').innerHTML = ''; return; }
  if (S.local) {
    YO = localStorage.getItem('lss-yo') || '';
    aviso('Modo prueba: los datos se guardan solo en este navegador. Para compartirlos con el grupo, completá config.js con los datos de Supabase.');
  } else if (!(await entrar())) { $('#vista').innerHTML = ''; return; }
  let listos = 0; const total = 5;
  const espera = setTimeout(() => { if (listos < total) aviso('Todavía no pude traer los datos del grupo. Revisá la conexión; lo que ves puede estar desactualizado.'); }, 10000);
  const listo = e => { if (e) { clearTimeout(espera); return; } if (++listos === total) clearTimeout(espera); };
  let primero = true;
  const tras = () => { if (primero) return; pintarYo(); if (!ED && !$('#dlgEvento').open) render(); else if (ED) alCambiarGuiones(); if ($('#dlgEvento').open && !evEdit.nuevo) { const el = $('#evTs'); if (el) el.innerHTML = tareasDe(evEdit.id).sort((a, b) => str(a.fecha).localeCompare(str(b.fecha))).map(filaTarea).join('') || '<p class="muted">Sin tareas todavía.</p>'; } };
  S.watch('eventos', d => { D.eventos = d.filter(e => parse(e.fecha)); tras(); }, listo);
  S.watch('tareas', d => { D.tareas = d.filter(t => str(t.t)); tras(); }, listo);
  S.watch('guiones', d => { D.guiones = d; tras(); if (ED) alCambiarGuiones(); }, listo);
  S.watch('pizarras', d => { D.pizarras = d; tras(); }, listo);
  S.watch('ajustes', d => { D.ajustes = d.find(x => x.id === 'general') || {}; tras(); }, listo);
  primero = false;
  pintarYo(); render(true);
  if (S.local && !YO) abrirYo();
})();

/* ---------- aviso de versión nueva ----------
   GitHub Pages tarda unos minutos en mostrar los cambios. Cada 2 minutos la app
   pregunta por version.json (sin caché) y, si hay una versión más nueva, ofrece recargar. */
(function vigilarVersion() {
  const meta = document.querySelector('meta[name="lss-version"]'), mia = meta ? meta.content : '';
  if (!mia || location.protocol === 'file:') return;
  let avisado = false;
  const mirar = async () => {
    if (avisado || document.hidden) return;
    try {
      const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
      const v = str((await r.json()).v);
      if (v && v > mia) {
        avisado = true;
        const a = $('#aviso'); a.hidden = false;
        a.innerHTML = 'Hay una versión nueva de la app. <button class="btn chico" type="button" id="recargar">Actualizar</button>';
        $('#recargar').onclick = () => location.reload();
      }
    } catch (e) { /* sin conexión: se vuelve a probar */ }
  };
  setTimeout(mirar, 15000); setInterval(mirar, 120000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) mirar(); });
})();
