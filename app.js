import {
  LONGITUDES, INTENTOS, NIVELES, plana, evaluar, coloresTeclado, leerPalabras,
  elegir, motivoRechazo, jugar, estadisticaVacia, anotar,
} from './logica.js';

const $ = id => document.getElementById(id);
const CLAVE = 'palabros.v1';
const ETIQUETAS = { max: { 0: 'Ilimitados' }, nivel: { comun: 'Común', amplia: 'Amplia', completo: 'Completo' } };
const VALORES = { longitud: LONGITUDES, max: INTENTOS, nivel: NIVELES };
const COLOR = { v: 'en su sitio', a: 'en otra casilla', g: 'no está' };

const estado = Object.assign(
  { opciones: { longitud: 5, max: 6, nivel: 'comun' }, partida: null, estadisticas: {}, recientes: {} },
  leerGuardado(),
);
const cache = {};      // palabras ya cargadas, por longitud
let palabras = null;   // las de la partida actual
let escrito = '';
let turno = 0;         // descarta cargas que ya no interesan
let reloj;

function leerGuardado() {
  try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch { return {}; }
}
function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify(estado)); } catch { /* sin almacenamiento: se juega igual */ }
}

async function cargar(n) {
  if (!cache[n]) {
    const r = await fetch(`datos/${n}.txt`);
    if (!r.ok) throw new Error(r.status);
    cache[n] = leerPalabras(await r.text());
  }
  return cache[n];
}

/* ---------- Partida ---------- */

async function empezar(opciones, reanudar = false) {
  const mio = ++turno;
  let lista;
  palabras = null;
  try { lista = await cargar(opciones.longitud); } catch {
    if (mio === turno) avisar('No se han podido cargar las palabras', true);
    return;
  }
  if (mio !== turno) return;
  palabras = lista;
  escrito = '';
  if (!reanudar) {
    const n = opciones.longitud, recientes = estado.recientes[n] || [];
    const solucion = elegir(lista[opciones.nivel], recientes);
    estado.recientes[n] = [solucion, ...recientes].slice(0, 100);
    estado.opciones = { ...opciones };
    estado.partida = { ...opciones, solucion, intentos: [], estado: 'juego' };
    guardar();
  }
  avisar('');
  pintar();
}

const enJuego = () => palabras && estado.partida?.estado === 'juego';

function escribir(letra) {
  if (!enJuego() || escrito.length >= estado.partida.longitud) return;
  escrito += letra;
  avisar('');
  pintarActual();
}
function borrar() {
  if (!enJuego()) return;
  escrito = escrito.slice(0, -1);
  avisar('');
  pintarActual();
}
function enviar() {
  const p = estado.partida;
  if (!palabras) return;
  if (p.estado !== 'juego') { empezar(estado.opciones); return; }
  const motivo = motivoRechazo(escrito, p, palabras.validas);
  if (motivo) { avisar(motivo); return; }
  jugar(p, escrito);
  escrito = '';
  if (p.estado !== 'juego') terminar();
  guardar();
  avisar('');
  pintar();
}
function terminar() {
  const p = estado.partida;
  anotar(estado.estadisticas[p.longitud] ||= estadisticaVacia(), p);
}
function rendirse() {
  if (!enJuego()) return;
  const b = $('rendirse');
  if (!b.dataset.seguro) {
    b.dataset.seguro = '1'; b.textContent = '¿Seguro?';
    setTimeout(() => { delete b.dataset.seguro; b.textContent = 'Rendirse'; }, 3000);
    return;
  }
  estado.partida.estado = 'perdida';
  escrito = '';
  terminar(); guardar(); avisar(''); pintar();
}

/* ---------- Pantalla ---------- */

function avisar(texto, fijo = false) {
  clearTimeout(reloj);
  const p = estado.partida;
  if (!texto && p && p.estado !== 'juego') {
    const s = p.solucion.toUpperCase(), n = p.intentos.length;
    texto = p.estado === 'ganada' ? `${s} · ${n} ${n === 1 ? 'intento' : 'intentos'}` : `La palabra era ${s}`;
    fijo = true;
  }
  $('mensaje').textContent = texto;
  if (texto && !fijo) reloj = setTimeout(() => avisar(''), 2500);
}

function crearFila(n) {
  const f = document.createElement('div');
  f.className = 'fila';
  for (let i = 0; i < n; i++) {
    const c = document.createElement('div');
    c.className = 'casilla';
    f.append(c);
  }
  return f;
}

function filasVisibles(p) {
  if (p.max) return p.max;
  return Math.max(6, p.intentos.length + (p.estado === 'juego' ? 1 : 0));
}

function pintar() {
  const p = estado.partida, tablero = $('tablero');
  tablero.replaceChildren();
  for (let i = 0; i < filasVisibles(p); i++) {
    const f = crearFila(p.longitud), w = p.intentos[i];
    if (w) {
      const color = evaluar(w, p.solucion);
      const visible = w === plana(p.solucion) ? p.solucion : w;
      [...f.children].forEach((c, j) => { c.textContent = visible[j]; c.classList.add(color[j]); });
      f.setAttribute('role', 'img');
      f.setAttribute('aria-label', `Intento ${i + 1}: ` + color.map((c, j) => `${visible[j]} ${COLOR[c]}`).join(', '));
    }
    tablero.append(f);
  }
  const colores = coloresTeclado(p.intentos, p.solucion);
  for (const b of document.querySelectorAll('[data-letra]')) {
    const c = colores[b.dataset.letra];
    b.className = c || '';
    b.setAttribute('aria-label', b.dataset.letra + (c ? `, ${COLOR[c]}` : ''));
  }
  const fin = p.estado !== 'juego';
  $('enviar').textContent = fin ? 'Nueva partida' : 'Enviar';
  $('rendirse').hidden = fin || p.max !== 0;
  $('zona').classList.toggle('desplaza', p.max === 0);
  ajustar();
  pintarActual();
}

function pintarActual() {
  const p = estado.partida, f = $('tablero').children[p.intentos.length];
  if (f && p.estado === 'juego') {
    [...f.children].forEach((c, i) => {
      c.textContent = escrito[i] || '';
      c.classList.toggle('puesta', i < escrito.length);
    });
  }
  if (p.max === 0) seguirFila();
}

/** En ilimitado, mantiene a la vista la fila en la que se escribe. */
function seguirFila() {
  const p = estado.partida, z = $('zona');
  const f = $('tablero').children[Math.min(p.intentos.length, $('tablero').children.length - 1)];
  const a = f.getBoundingClientRect(), b = z.getBoundingClientRect();
  if (a.bottom > b.bottom - 2) z.scrollTop += a.bottom - b.bottom + 2;
  else if (a.top < b.top + 2) z.scrollTop += a.top - b.top - 2;
}

/** Tamaño de casilla: la mayor que cabe a lo ancho y, si los intentos son fijos, también a lo alto. */
function ajustar() {
  const p = estado.partida;
  if (!p) return;
  const z = $('zona'), filas = p.max || 6;
  const hueco = filas > 6 ? 4 : 5;
  const ancho = (Math.min(z.clientWidth, 520) - 8 - hueco * (p.longitud - 1)) / p.longitud;
  const alto = (z.clientHeight - 4 - hueco * (filas - 1)) / filas;
  const lado = p.max ? Math.min(ancho, alto, 60) : Math.min(ancho, Math.max(alto, 40), 52);
  $('tablero').style.setProperty('--lado', Math.max(14, Math.floor(lado)) + 'px');
  $('tablero').style.setProperty('--hueco', hueco + 'px');
}

function crearTeclado() {
  for (const letras of ['qwertyuiop', 'asdfghjklñ', 'zxcvbnm']) {
    const h = document.createElement('div');
    h.className = 'hilera';
    for (const l of letras) {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = l; b.dataset.letra = l; b.tabIndex = -1;
      b.onclick = () => escribir(l);
      h.append(b);
    }
    $('teclado').append(h);
  }
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'borrar'; b.textContent = 'Borrar'; b.tabIndex = -1;
  b.onclick = borrar;
  $('teclado').lastChild.append(b);
  // Los botones en pantalla no se quedan con el foco: así Intro siempre envía.
  for (const z of [$('teclado'), $('acciones')]) z.addEventListener('mousedown', e => e.preventDefault());
}

function crearGrupo(caja, nombre, valores, actual, alCambiar) {
  caja.replaceChildren(...valores.map(v => {
    const l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('span');
    i.type = 'radio'; i.name = nombre; i.value = v; i.checked = v === actual;
    if (alCambiar) i.onchange = () => alCambiar(v);
    s.textContent = ETIQUETAS[nombre]?.[v] ?? v;
    l.append(i, s);
    return l;
  }));
}

function abrirOpciones() {
  for (const caja of document.querySelectorAll('[data-op]')) {
    const k = caja.dataset.op;
    crearGrupo(caja, k, VALORES[k], estado.opciones[k]);
  }
  const p = estado.partida, aMedias = p && p.estado === 'juego' && p.intentos.length > 0;
  $('aviso').hidden = !aMedias;
  $('empezar').textContent = aMedias ? 'Descartar' : 'Nueva partida';
  $('opciones').returnValue = '';
  $('opciones').showModal();
  $('opciones').querySelector(':checked').focus();
}

function pintarEstadisticas(n) {
  const e = estado.estadisticas[n] || estadisticaVacia();
  const pct = e.jugadas ? Math.round(100 * e.ganadas / e.jugadas) : 0;
  $('est-cifras').innerHTML = [[e.jugadas, 'Jugadas'], [pct + '%', 'Ganadas'], [e.racha, 'Racha'], [e.mejor, 'Mejor racha']]
    .map(([v, t]) => `<div><b>${v}</b><span>${t}</span></div>`).join('');
  const max = Math.max(1, ...Object.values(e.dist));
  const tope = Math.max(6, ...Object.keys(e.dist).map(Number));
  $('est-dist').innerHTML = e.ganadas
    ? Array.from({ length: tope }, (_, i) => i + 1).map(i => {
      const v = e.dist[i] || 0;
      return `<div class="barra"><span>${i === 11 ? '11+' : i}</span><i style="width:${100 * v / max}%">${v}</i></div>`;
    }).join('')
    : '<p class="vacio">Aún no has ganado ninguna con esta longitud.</p>';
}

function abrirEstadisticas() {
  const n = estado.partida?.longitud ?? estado.opciones.longitud;
  crearGrupo($('est-longitud'), 'est', LONGITUDES, n, pintarEstadisticas);
  pintarEstadisticas(n);
  $('estadisticas').showModal();
  $('estadisticas').querySelector(':checked').focus();
}

/* ---------- Eventos ---------- */

$('enviar').onclick = enviar;
$('rendirse').onclick = rendirse;
$('abrir-opciones').onclick = abrirOpciones;
$('abrir-estadisticas').onclick = abrirEstadisticas;

$('opciones').addEventListener('close', () => {
  document.activeElement?.blur();
  if ($('opciones').returnValue !== 'empezar') return;
  const o = {};
  for (const k in VALORES) {
    const v = document.querySelector(`input[name="${k}"]:checked`).value;
    o[k] = k === 'nivel' ? v : Number(v);
  }
  empezar(o);
});
$('estadisticas').addEventListener('close', () => document.activeElement?.blur());

document.addEventListener('keydown', e => {
  if (e.ctrlKey && !e.altKey || e.metaKey || document.querySelector('dialog[open]')) return;
  if (e.key === 'Enter') {
    if (e.target.closest?.('button')) return; // botón enfocado con el tabulador
    e.preventDefault();
    if (!e.repeat) enviar();
  } else if (e.key === 'Backspace') {
    e.preventDefault(); borrar();
  } else if (e.key.length === 1) {
    const l = plana(e.key);
    if (/^[a-zñ]$/.test(l)) escribir(l);
  }
});

new ResizeObserver(() => { if (estado.partida) { ajustar(); if (estado.partida.max === 0) seguirFila(); } }).observe($('zona'));

crearTeclado();
empezar(estado.partida || estado.opciones, !!estado.partida);

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
navigator.storage?.persist?.().catch(() => {});
