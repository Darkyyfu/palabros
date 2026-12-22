// Reglas del juego, sin nada de pantalla. Los colores son: 'v' verde, 'a' amarillo, 'g' gris.

export const LONGITUDES = [4, 5, 6, 7, 8];
export const INTENTOS = [6, 8, 10, 0]; // 0 = ilimitados
export const NIVELES = ['comun', 'amplia', 'completo'];

const SIN_TILDE = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', ü: 'u' };

/** Minúsculas y sin tildes ni diéresis. La ñ se conserva. */
export function plana(s) {
  return s.normalize('NFC').toLowerCase().replace(/[áéíóúü]/g, c => SIN_TILDE[c]);
}

/** Colores de un intento. Una letra no se marca más veces de las que está en la solución. */
export function evaluar(intento, solucion) {
  const a = [...plana(intento)], b = [...plana(solucion)];
  const color = a.map((c, i) => (c === b[i] ? 'v' : 'g'));
  const quedan = {};
  b.forEach((c, i) => { if (color[i] !== 'v') quedan[c] = (quedan[c] || 0) + 1; });
  a.forEach((c, i) => {
    if (color[i] !== 'v' && quedan[c] > 0) { color[i] = 'a'; quedan[c]--; }
  });
  return color;
}

/** Mejor color conocido de cada letra probada. */
export function coloresTeclado(intentos, solucion) {
  const valor = { g: 1, a: 2, v: 3 }, r = {};
  for (const w of intentos) {
    evaluar(w, solucion).forEach((c, i) => {
      if (!r[w[i]] || valor[c] > valor[r[w[i]]]) r[w[i]] = c;
    });
  }
  return r;
}

/** Convierte un archivo de datos en los tres niveles y el conjunto de intentos válidos. */
export function leerPalabras(texto) {
  const [comun, extra, resto] = texto.trim().split('\n').map(l => l.trim().split(' '));
  const amplia = comun.concat(extra), completo = amplia.concat(resto);
  return { comun, amplia, completo, validas: new Set(completo.map(plana)) };
}

/** Elige solución evitando, si se puede, las recientes. */
export function elegir(lista, recientes = [], azar = Math.random) {
  const evitar = new Set(recientes);
  let w;
  for (let i = 0; i < 50; i++) {
    w = lista[Math.floor(azar() * lista.length)];
    if (!evitar.has(w)) break;
  }
  return w;
}

/** Devuelve null si el intento vale, o el motivo por el que no. */
export function motivoRechazo(intento, partida, validas) {
  if (intento.length < partida.longitud) return 'Faltan letras';
  if (!validas.has(intento)) return 'No está en la lista';
  if (partida.intentos.includes(intento)) return 'Ya la has probado';
  return null;
}

/** Añade un intento válido y actualiza el estado: 'juego', 'ganada' o 'perdida'. */
export function jugar(partida, intento) {
  partida.intentos.push(intento);
  if (intento === plana(partida.solucion)) partida.estado = 'ganada';
  else if (partida.max && partida.intentos.length >= partida.max) partida.estado = 'perdida';
}

export const estadisticaVacia = () => ({ jugadas: 0, ganadas: 0, racha: 0, mejor: 0, dist: {} });

/** Suma una partida terminada. En `dist`, la clave 11 agrupa "11 o más". */
export function anotar(e, partida) {
  e.jugadas++;
  if (partida.estado === 'ganada') {
    const n = Math.min(partida.intentos.length, 11);
    e.ganadas++; e.racha++; e.mejor = Math.max(e.mejor, e.racha);
    e.dist[n] = (e.dist[n] || 0) + 1;
  } else e.racha = 0;
}
