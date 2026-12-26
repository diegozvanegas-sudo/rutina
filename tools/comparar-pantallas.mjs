// Compara dos carpetas de medir-pantallas.mjs: qué empeoró, qué mejoró y qué capturas cambiaron.
//   node tools/comparar-pantallas.mjs <antes> <despues>     (sale con 1 si algo empeoró o falta una pantalla)
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const PEOR_SI_SUBE = ['chicos', 'sinNombre', 'sinEtiqueta', 'letraChica', 'tapados', 'desborde'];

export function comparar(antes, despues) {
  const r = { empeoro: [], mejoro: [], revisar: [], faltan: [], nuevas: [] };
  for (const k of Object.keys(antes)) {
    if (!despues[k]) { r.faltan.push(k); continue; }
    for (const m of PEOR_SI_SUBE) {
      const a = antes[k][m] ?? 0, d = despues[k][m] ?? 0;
      if (d !== a) r[d > a ? 'empeoro' : 'mejoro'].push(`${k} · ${m}: ${a} → ${d}`);
    }
    // Perder la mitad de los controles casi siempre es una pantalla rota o incompleta, o algo que ahora está plegado
    const ca = antes[k].controles ?? 0, cd = despues[k].controles ?? 0;
    if (cd < ca / 2) r.revisar.push(`${k} · controles: ${ca} → ${cd}`);
    // El largo cambia un poco solo con el texto: se avisa desde media pantalla
    const a = antes[k].pantallas ?? 0, d = despues[k].pantallas ?? 0;
    if (Math.abs(d - a) >= 0.5) r[d > a ? 'empeoro' : 'mejoro'].push(`${k} · largo en pantallas: ${a} → ${d}`);
  }
  r.nuevas = Object.keys(despues).filter((k) => !antes[k]);
  return r;
}

function leer(carpeta) {
  const f = join(carpeta, 'medidas.json');
  if (!existsSync(f)) { console.error('No está ' + f + ': corre antes medir.mjs en esa carpeta'); process.exit(2); }
  return JSON.parse(readFileSync(f, 'utf8'));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , a, d] = process.argv;
  if (!a || !d) { console.error('Uso: node tools/comparar-pantallas.mjs <antes> <despues>'); process.exit(2); }
  const antes = leer(a), despues = leer(d), r = comparar(antes, despues);
  const fotos = Object.keys(antes).filter((k) => despues[k]).filter((k) => {
    const [x, y] = [join(a, k + '.png'), join(d, k + '.png')];
    return !existsSync(x) || !existsSync(y) || !readFileSync(x).equals(readFileSync(y));
  });
  for (const [t, l] of [['❌ Empeoró', r.empeoro], ['❌ Falta', r.faltan], ['⚠️ Perdió la mitad de los controles, ábrela', r.revisar], ['✓ Mejoró', r.mejoro], ['＋ Nueva', r.nuevas], ['👀 Captura distinta, ábrela', fotos]]) l.forEach((x) => console.log(t + ': ' + x));
  if (!r.empeoro.length && !r.faltan.length) console.log('✓ Nada empeoró en ' + Object.keys(antes).length + ' medidas');
  process.exitCode = r.empeoro.length || r.faltan.length ? 1 : 0;
}
