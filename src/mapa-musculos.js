// 🗺️ Mapa muscular (📈 Progreso): qué zona del cuerpo es cada músculo de tu rutina y las formas del dibujo (frente y
// espalda, simplificados; cada figura mide 100 × 210). El estado de cada zona sale de src/revision-gym.js
// (revisionSemana: corto, va, listo, pasado). Es estimado: cada ejercicio cuenta solo para su músculo principal.
const sinTildes = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

// Nombre del músculo (como lo escribes en la rutina) → zona del dibujo. El orden importa: lo más específico primero
const ALIAS = [
  [/deltoide posterior|posterior|face pull/, 'posterior'],
  [/hombro|deltoide/, 'hombro'],
  [/pecho|pectoral/, 'pecho'],
  [/bicep/, 'biceps'],
  [/tricep/, 'triceps'],
  [/antebrazo/, 'antebrazo'],
  [/core|abdom|oblicu/, 'core'],
  [/lumbar/, 'lumbar'],
  [/espalda|dorsal|trapecio|remo/, 'espalda'],
  [/gluteo/, 'gluteo'],
  [/aductor/, 'aductores'],
  [/isquio|femoral/, 'isquios'],
  [/cuadricep|pierna/, 'cuadriceps'],
  [/pantorrilla|gemelo|soleo/, 'pantorrilla'],
];
export function zonaDe(musculo) {
  const s = sinTildes(musculo);
  for (const [re, z] of ALIAS) if (re.test(s)) return z;
  return null;
}

// Formas: [vista, tipo, ...medidas]. r = rectángulo redondeado (x, y, ancho, alto, radio), e = elipse (cx, cy, rx, ry).
// Las de los dos lados van en espejo (x → 100 − x).
const espejo = (f) => (f[1] === 'r' ? [f[0], 'r', 100 - f[2] - f[4], f[3], f[4], f[5], f[6]] : [f[0], 'e', 100 - f[2], f[3], f[4], f[5]]);
const par = (f) => [f, espejo(f)];
export const ZONAS = {
  hombro: { nombre: 'Hombro', formas: par(['frente', 'e', 26, 38, 7, 6]) },
  pecho: { nombre: 'Pecho', formas: par(['frente', 'r', 33, 34, 16, 15, 5]) },
  biceps: { nombre: 'Bíceps', formas: par(['frente', 'r', 18, 46, 9, 20, 4]) },
  antebrazo: { nombre: 'Antebrazo', formas: [...par(['frente', 'r', 15, 74, 9, 26, 4]), ...par(['espalda', 'r', 15, 74, 9, 26, 4])] },
  core: { nombre: 'Core', formas: [['frente', 'r', 40, 52, 20, 34, 6]] },
  cuadriceps: { nombre: 'Cuádriceps', formas: par(['frente', 'r', 32, 108, 14, 40, 6]) },
  aductores: { nombre: 'Aductores', formas: par(['frente', 'e', 47.5, 118, 2.2, 11]) },
  espalda: { nombre: 'Espalda', formas: [['espalda', 'r', 34, 34, 32, 36, 8]] },
  lumbar: { nombre: 'Lumbar', formas: [['espalda', 'r', 40, 72, 20, 14, 5]] },
  posterior: { nombre: 'Deltoide posterior', formas: par(['espalda', 'e', 26, 38, 7, 6]) },
  triceps: { nombre: 'Tríceps', formas: par(['espalda', 'r', 18, 46, 9, 20, 4]) },
  gluteo: { nombre: 'Glúteo', formas: par(['espalda', 'r', 32, 90, 17, 16, 7]) },
  isquios: { nombre: 'Isquios', formas: par(['espalda', 'r', 32, 108, 14, 40, 6]) },
  pantorrilla: { nombre: 'Pantorrilla', formas: par(['espalda', 'r', 34, 158, 11, 28, 5]) },
};
// La silueta (gris, debajo de los músculos)
export const SILUETA = [
  ['e', 50, 14, 10, 11], ['r', 45, 24, 10, 8, 2], ['r', 29, 30, 42, 62, 10],
  ...par(['', 'r', 16, 33, 13, 38, 6]).map((f) => f.slice(1)), ...par(['', 'r', 14, 70, 11, 34, 5]).map((f) => f.slice(1)),
  ['r', 30, 88, 40, 20, 8], ...par(['', 'r', 30, 104, 18, 52, 8]).map((f) => f.slice(1)), ...par(['', 'r', 32, 154, 14, 48, 6]).map((f) => f.slice(1)),
];

// Junta los músculos de la semana por zona. musculos: los de revisionSemana. Devuelve { zonas: { id: {...} }, otros: [] }
const PEOR = { corto: 3, pasado: 2, va: 1, listo: 0 };
export function mapaSemana(musculos = []) {
  const zonas = {}, otros = [];
  for (const m of musculos) {
    const z = zonaDe(m.musculo);
    if (!z) { otros.push(m); continue; }
    const x = (zonas[z] ??= { id: z, nombre: ZONAS[z].nombre, musculos: [], hechas: 0, plan: 0, min: 0, max: 0, estado: 'listo', consejos: [] });
    x.musculos.push(m.musculo); x.hechas += m.hechas; x.plan += m.plan; x.min += m.min; x.max += m.max;
    if (PEOR[m.estado] > PEOR[x.estado]) x.estado = m.estado;
    if (m.consejo) x.consejos.push(m.consejo);
  }
  return { zonas, otros };
}
