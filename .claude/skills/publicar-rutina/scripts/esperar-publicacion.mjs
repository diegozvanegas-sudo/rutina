// Espera a que GitHub Pages termine de publicar el commit actual y comprueba que el sitio responda.
//   node .claude/skills/publicar-rutina/scripts/esperar-publicacion.mjs
import { execSync } from 'node:child_process';

const sh = (c) => execSync(c, { encoding: 'utf8' }).trim();
const sha = sh('git rev-parse HEAD');
const repo = sh('git remote get-url origin').replace(/^.*github\.com[/:]/, '').replace(/\.git$/, '');
const [dueno, nombre] = repo.split('/');
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

// Si el commit solo cambió textos (.md o docs/), GitHub no prueba ni publica (paths-ignore de github-pages.yml)
const archivos = sh('git diff-tree --no-commit-id --name-only -r HEAD').split('\n').filter(Boolean);
const soloTextos = archivos.length > 0 && archivos.every((a) => a.endsWith('.md') || a.startsWith('docs/'));

let run = null;
// Hasta 20 minutos (las pruebas en GitHub tardan unos 8)
for (let i = 0; i < 120; i++) {
  const r = await fetch('https://api.github.com/repos/' + repo + '/actions/runs?head_sha=' + sha);
  if (r.ok) run = (await r.json()).workflow_runs?.[0] || null;
  if (run && run.status === 'completed') break;
  if (!run && soloTextos && i >= 6) { console.log('Commit', sha.slice(0, 7), '· solo textos (.md o docs/): GitHub no publica nada, la app sigue igual'); process.exit(0); }
  await dormir(10000);
}
console.log('Commit', sha.slice(0, 7));
if (!run || run.status !== 'completed') { console.error('❌ No terminó en el tiempo de espera:', run ? run.html_url : 'no apareció la publicación'); process.exit(1); }
if (run.conclusion !== 'success') { console.error('❌ La publicación falló (' + run.conclusion + '):', run.html_url); process.exit(1); }
const sitio = 'https://' + dueno.toLowerCase() + '.github.io/' + nombre + '/', web = await fetch(sitio);
console.log('✓ Publicado:', sitio, '· sitio responde', web.status);
process.exit(web.ok ? 0 : 1);
