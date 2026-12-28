// Parte de `npm run tipos`: busca nombres que no existen en las acciones (src/vistas/*.js) y las reglas (src/*.js).
// El resto de avisos de tipos de esos archivos no se mira: son .js sin tipos y daría cientos que no son errores.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const NOMBRES = /error TS(2304|2305|2552|2724|18004):/; // nombre que no existe, o que el otro archivo no exporta
const raiz = fileURLToPath(new URL('..', import.meta.url)), config = process.argv[2] || 'tsconfig.nombres.json';
const r = spawnSync(process.execPath, ['node_modules/typescript/bin/tsc', '-p', config, '--pretty', 'false'], { cwd: raiz, encoding: 'utf8', maxBuffer: 1 << 26 });
const salida = (r.stdout || '') + (r.stderr || '');
// Un error sin archivo (configuración) significa que no se revisó nada: no se puede dar por bueno
if (r.error || (r.status && !/\(\d+,\d+\): error TS/.test(salida)) || /^error TS/m.test(salida)) { console.error('No se pudo revisar los nombres:\n' + (r.error || salida)); process.exit(1); }
const malos = salida.split('\n').filter((l) => NOMBRES.test(l));
if (malos.length) { console.error('❌ Nombres que no existen:\n' + malos.join('\n')); process.exit(1); }
console.log('✓ Nombres de acciones y reglas: todos existen');
