// Revisa la versión de publicar (no la de desarrollo): la arma sin nube en una carpeta temporal y abre todas las secciones en
// Chrome con el celular de 390 px. Falla si la política de contenido (CSP, vite.config.js) bloquea algo, si hay errores en la
// consola o si el arranque pesa más de lo permitido. Muestra tiempos con el procesador 4 veces más lento, como un celular.
//   npm run dist:revisar               → arma y revisa
//   node tools/probar-dist.mjs <dist>  → revisa una ya armada sin nube
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const TOPE_ENTRADA = 750_000, TOPE_GUARDADO = 5_900_000; // bytes: si se pasan, revisar qué entró antes de subir el tope
const VITE = 'node_modules/vite/bin/vite.js', env = { ...process.env, VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '' };
const SECCIONES = ['hoy', 'calendario', 'progreso', 'energia', 'manana', 'metas', 'estudiar', 'libros', 'dieta', 'suplementos', 'finanzas', 'compras', 'recordatorios', 'adulto', 'lugares', 'gym', 'clientes', 'entrenador', 'sesiones', 'editar', 'ajustes', 'guia', 'notas', 'vida', 'voz', 'imagenes'];
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const libre = () => new Promise((r) => { const s = createServer().listen(0, () => { const { port } = s.address(); s.close(() => r(port)); }); });
const navegador = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/usr/bin/chromium-browser', '/usr/bin/chromium'].filter(Boolean).find(existsSync);
if (!navegador) { console.error('No encontré Chrome ni Edge'); process.exit(2); }

const tmp = mkdtempSync(join(tmpdir(), 'rutina-dist-')), fallas = [];
// Dos versiones al mismo tiempo: sin nube, para abrir las pantallas sin cuenta, y la que se publica, para medir su peso
const armar = (carpeta, entorno) => new Promise((ok, mal) => spawn(process.execPath, [VITE, 'build', '--outDir', carpeta, '--logLevel', 'error'], { env: entorno, stdio: 'inherit' }).on('close', (c) => (c ? mal(new Error('No se pudo armar')) : ok())));
let dist = process.argv[2], real = dist;
if (!dist) { dist = join(tmp, 'dist'); real = join(tmp, 'real'); await Promise.all([armar(dist, env), armar(real, process.env)]); }
const html = readFileSync(join(real, 'index.html'), 'utf8');
const entrada = statSync(join(real, html.match(/src="\.\/(assets\/index-[^"]+\.js)"/)[1])).size;
const guardado = [...readFileSync(join(real, 'sw.js'), 'utf8').matchAll(/url:"([^"]+)"/g)].reduce((s, m) => s + (existsSync(join(real, m[1])) ? statSync(join(real, m[1])).size : 0), 0);
console.log(`Archivo de entrada: ${Math.round(entrada / 1000)} KB · guardado en cada equipo: ${(guardado / 1e6).toFixed(1)} MB · archivos: ${readdirSync(join(real, 'assets')).length}`);
if (!process.argv[2]) {
  if (entrada > TOPE_ENTRADA) fallas.push('el archivo de entrada pasa de ' + TOPE_ENTRADA / 1000 + ' KB');
  if (guardado > TOPE_GUARDADO) fallas.push('lo guardado en cada equipo pasa de ' + TOPE_GUARDADO / 1e6 + ' MB');
  if (!html.includes('Content-Security-Policy')) fallas.push('la página no lleva la política de contenido');
}

const [web, dep] = [await libre(), await libre()];
const servidor = spawn(process.execPath, [VITE, 'preview', '--outDir', dist, '--port', String(web), '--strictPort'], { env, stdio: 'ignore' });
const chrome = spawn(navegador, ['--headless=new', '--remote-debugging-port=' + dep, '--user-data-dir=' + join(tmp, 'perfil'), '--no-first-run', ...(process.env.CI ? ['--no-sandbox', '--disable-dev-shm-usage'] : []), 'about:blank'], { stdio: 'ignore' });
try {
  let tabs;
  for (let i = 0; i < 80 && !tabs; i++) { await dormir(250); try { await fetch(`http://localhost:${web}/`); tabs = await (await fetch(`http://127.0.0.1:${dep}/json`)).json(); } catch {} }
  const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r) => { ws.onopen = r; });
  let n = 0; const espera = new Map();
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) return espera.get(m.id)?.(m.result ?? m);
    if (m.method === 'Runtime.exceptionThrown') fallas.push('error: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') fallas.push('consola: ' + m.params.entry.text);
  };
  const cdp = (method, params = {}) => new Promise((r) => { espera.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); });
  const ev = async (expression) => { const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result?.value; };
  for (const d of ['Page', 'Runtime', 'Log']) await cdp(d + '.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `window.__csp=[];document.addEventListener('securitypolicyviolation',e=>__csp.push(e.violatedDirective+' '+e.blockedURI));
    window.__m={lcp:0,cls:0,largas:0};new PerformanceObserver(l=>{for(const e of l.getEntries())__m.lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true});
    new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)__m.cls+=e.value}).observe({type:'layout-shift',buffered:true});
    new PerformanceObserver(l=>{for(const e of l.getEntries())__m.largas+=Math.max(0,e.duration-50)}).observe({type:'longtask',buffered:true});` });
  // Arranque: 3 veces, la primera sin nada guardado
  await cdp('Emulation.setCPUThrottlingRate', { rate: 4 });
  const arranques = [];
  for (let i = 0; i < 3; i++) {
    if (i) await cdp('Page.reload'); else await cdp('Page.navigate', { url: `http://localhost:${web}/` });
    await dormir(4500);
    arranques.push(await ev(`({ lcp: Math.round(__m.lcp), cls: +__m.cls.toFixed(3), bloqueo: Math.round(__m.largas) })`));
  }
  console.log('Arranque (procesador ÷4):', JSON.stringify(arranques));
  await cdp('Emulation.setCPUThrottlingRate', { rate: 1 });
  const altos = [];
  for (const s of SECCIONES) {
    const t = await ev(`(async()=>{const t0=performance.now();location.hash='#${s}';for(let i=0;i<100;i++){await new Promise(r=>setTimeout(r,50));if(document.getElementById('vista').innerText.trim().length>20&&location.hash==='#${s}')break}return Math.round(performance.now()-t0)})()`);
    await dormir(350);
    const x = await ev(`({ largo: document.getElementById('vista').innerText.trim().length, alto: document.documentElement.scrollHeight, hash: location.hash.slice(1) })`);
    if (x.hash !== s) fallas.push(s + ': no abrió (quedó en ' + x.hash + ')'); else if (x.largo < 20) fallas.push(s + ': vacía');
    altos.push([s, +(x.alto / 844).toFixed(1), t]);
  }
  console.log('Pantallas de alto en celular (y ms en abrir): ' + altos.sort((a, b) => b[1] - a[1]).map(([s, a, t]) => `${s} ${a} (${t})`).join(' · '));
  for (const v of new Set(await ev('__csp'))) fallas.push('CSP bloqueó: ' + v);
  ws.close();
} catch (err) { fallas.push(err.message); } finally {
  chrome.kill(); servidor.kill(); await dormir(400);
  try { rmSync(tmp, { recursive: true, force: true, maxRetries: 3 }); } catch {}
}
console.log(fallas.length ? '❌ ' + [...new Set(fallas)].join('\n❌ ') : '✓ La versión de publicar abre todo, sin errores ni bloqueos');
process.exit(fallas.length ? 1 : 0);
