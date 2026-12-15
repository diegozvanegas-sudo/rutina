// Corre los recorridos de punta a punta (tests/e2e/lista.mjs), cada uno en su propio Chrome con datos limpios.
// Si uno falla, se repite solo ese (una vez): un tropiezo de tiempos de la máquina no obliga a repetir todo.
//   node tools/e2e-grupos.mjs [--grupo 2/4] [--a-la-vez 3] [--capturas carpeta] [nombre nombre…]
//   --grupo i/N: solo la parte i de N (GitHub corre las N partes al mismo tiempo, en máquinas distintas)
//   --a-la-vez K: cuántos Chrome a la vez en este equipo (por defecto 1)
// Al terminar muestra cuánto tardó cada uno: sirve para actualizar los segundos de lista.mjs.
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { RECORRIDOS } from '../tests/e2e/lista.mjs';

const args = process.argv.slice(2);
const opcion = (n, def) => { const i = args.indexOf(n); if (i < 0) return def; const v = args[i + 1]; args.splice(i, 2); return v; };
const grupo = opcion('--grupo', '1/1');
const aLaVez = Math.max(1, Number(opcion('--a-la-vez', '1')) || 1);
const capturas = opcion('--capturas', 'capturas');
const [parte, partes] = grupo.split('/').map(Number);
if (!(parte >= 1 && parte <= partes)) { console.error('--grupo va como 2/4'); process.exit(2); }

const desconocidos = args.filter((n) => !(n in RECORRIDOS));
if (desconocidos.length) { console.error('No están en tests/e2e/lista.mjs: ' + desconocidos.join(', ')); process.exit(2); }

// Reparto parejo por segundos: el más largo primero, a la parte que lleve menos tiempo. Siempre da el mismo reparto
const cargas = Array.from({ length: partes }, () => ({ s: 0, nombres: [] }));
for (const [nombre, s] of Object.entries(RECORRIDOS).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))) {
  const menos = cargas.reduce((a, b) => (b.s < a.s ? b : a));
  menos.s += s; menos.nombres.push(nombre);
}
const mios = args.length ? args : cargas[parte - 1].nombres;
const CI = !!process.env.CI;
console.log(`Grupo ${grupo}: ${mios.length} recorridos (${mios.join(', ')})`);

const correr = (nombre) => new Promise((listo) => {
  const inicio = Date.now();
  const hijo = spawn(process.execPath, ['.claude/skills/probar-rutina/scripts/probar.mjs', 'tests/e2e/' + nombre + '.mjs', join(capturas, nombre)], { stdio: ['ignore', 'pipe', 'pipe'] });
  let salida = '';
  hijo.stdout.on('data', (d) => { salida += d; });
  hijo.stderr.on('data', (d) => { salida += d; });
  // Uno que se cuelga no se come los 30 minutos de GitHub: a los 5 min se corta, cuenta como falla y se repite
  const reloj = setTimeout(() => { salida += `\n❌ ${nombre}: se colgó (más de ${LIMITE / 60000} min); lo corto\n`; hijo.kill('SIGKILL'); }, LIMITE);
  hijo.on('close', (codigo) => { clearTimeout(reloj); listo({ nombre, ok: codigo === 0, s: Math.round((Date.now() - inicio) / 1000), salida }); });
});
const LIMITE = 5 * 60 * 1000;

const resultados = [];
const cola = [...mios];
const trabajador = async () => {
  for (let nombre; (nombre = cola.shift());) {
    let r = await correr(nombre);
    if (!r.ok) {
      console.log(`↻ ${nombre} falló (${r.s} s); lo repito una vez`);
      const primera = r.salida;
      r = await correr(nombre);
      r.reintento = true;
      if (!r.ok) r.salida = '--- 1.er intento ---\n' + primera + '--- 2.º intento ---\n' + r.salida;
      else console.log(`  (el 1.er intento de ${nombre}: ${primera.split('\n').filter((l) => /❌/.test(l)).join(' · ') || 'sin detalle'})`);
    }
    console.log(`${r.ok ? '✓' : '❌'} ${nombre} (${r.s} s${r.reintento ? ', al 2.º intento' : ''})`);
    if (!r.ok) {
      console.log(r.salida);
      // En GitHub, las líneas ❌ quedan como avisos de la ejecución (se leen sin iniciar sesión)
      if (CI) for (const l of r.salida.split('\n').filter((l) => /❌|Error/.test(l)).slice(0, 10)) console.log(`::error::${nombre}: ${l}`);
    }
    resultados.push(r);
  }
};
const inicio = Date.now();
await Promise.all(Array.from({ length: Math.min(aLaVez, mios.length) }, trabajador));

const malos = resultados.filter((r) => !r.ok);
console.log(`\nTiempos (segundos): ${resultados.sort((a, b) => b.s - a.s).map((r) => r.nombre + ' ' + r.s).join(', ')}`);
console.log(`${malos.length ? '❌ Fallaron: ' + malos.map((r) => r.nombre).join(', ') : '✓ Todos pasaron'} — ${Math.round((Date.now() - inicio) / 1000)} s en total`);
process.exit(malos.length ? 1 : 0);
