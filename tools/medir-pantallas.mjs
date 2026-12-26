// Mide y fotografía pantallas en celular (390) y PC. Deja medidas.json y las capturas en la carpeta.
//   PANTALLAS=hoy,finanzas/registrar node .claude/skills/probar-rutina/scripts/probar.mjs tools/medir-pantallas.mjs <carpeta>
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const PRINCIPALES = ['hoy', 'calendario', 'progreso', 'metas', 'gym', 'dieta/planes', 'finanzas/registrar', 'finanzas/resumen', 'recordatorios', 'editar/rutina', 'notas', 'ajustes'];
const ACCION = { finanzas: 'fin-pestana', dieta: 'dieta-pestana', editar: 'ed-pestana' };

// Corre dentro de la página. Lo que está en un desplegable cerrado no se cuenta
const MEDIR = `(() => {
  const v = document.getElementById('vista');
  const seVe = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && e.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true }); };
  const nombre = (e) => (e.getAttribute('aria-label') || e.innerText || e.title || '').trim();
  const controles = [...v.querySelectorAll('button, a[href], [role=button], select, input:not([type=hidden])')].filter(seVe);
  const chicos = controles.filter((e) => { if (e.matches('[type=checkbox], [type=radio], [type=file]')) return false; const r = e.getBoundingClientRect(); return r.height < 40 || r.width < 30; });
  const sinNombre = controles.filter((e) => e.matches('button, a, [role=button]') && !nombre(e) && !e.querySelector('img[alt]:not([alt=""])'));
  const sinEtiqueta = [...v.querySelectorAll('input:not([type=hidden]), select, textarea')].filter((e) => seVe(e) && !e.labels?.length && !e.getAttribute('aria-label') && !e.getAttribute('aria-labelledby'));
  let letraChica = 0;
  const textos = document.createTreeWalker(v, NodeFilter.SHOW_TEXT);
  while (textos.nextNode()) { const p = textos.currentNode.parentElement; if (textos.currentNode.data.trim() && !p.closest('svg') && seVe(p) && parseFloat(getComputedStyle(p).fontSize) < 12) letraChica++; }
  // Botones de la pantalla que quedan debajo de los botones redondos fijos
  const redondos = [...document.querySelectorAll('.boton-notas')].filter(seVe).map((e) => e.getBoundingClientRect());
  const fijos = controles.filter((e) => { let x = e; while (x && x !== v) { if (['sticky', 'fixed'].includes(getComputedStyle(x).position)) return true; x = x.parentElement; } return false; });
  const tapados = fijos.filter((e) => { const a = e.getBoundingClientRect(); return redondos.some((b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top); });
  return { pantallas: +(v.scrollHeight / innerHeight).toFixed(1), controles: controles.length, chicos: chicos.length, sinNombre: sinNombre.length, sinEtiqueta: sinEtiqueta.length,
    letraChica, tapados: tapados.length, desborde: Math.max(0, document.documentElement.scrollWidth - innerWidth), ejemplos: [...new Set([...tapados, ...sinNombre, ...chicos].map((e) => nombre(e).slice(0, 30) || e.outerHTML.slice(0, 60)))].slice(0, 4) };
})()`;

export default async (p) => {
  const carpeta = resolve(process.argv[3] || '.'), lista = (process.env.PANTALLAS || '').split(',').map((x) => x.trim()).filter(Boolean);
  const medidas = {};
  for (const [equipo, poner] of [['cel', p.celular], ['pc', p.computador]]) {
    await poner();
    for (const ruta of lista.length ? lista : PRINCIPALES) {
      const [seccion, pestana] = ruta.split('/');
      await p.ir(seccion);
      // Una sección que no existe deja la dirección pero pinta otra: se mira la pantalla, no la dirección
      let abierta = '';
      for (let i = 0; i < 25 && abierta !== seccion; i++) { abierta = await p.ev(`document.getElementById('raiz-react')?.dataset.pantalla || ''`); if (abierta !== seccion) await p.dormir(200); }
      if (abierta !== seccion) throw new Error('No abrió «' + seccion + '» (se ve «' + abierta + '»)');
      for (let i = 0; i < 25 && (await p.ev(`document.getElementById('vista').innerText.trim().length`)) < 20; i++) await p.dormir(200);
      if (pestana) {
        const boton = `document.querySelector('[data-accion=${ACCION[seccion]}][data-p=${pestana}]')`;
        if (!ACCION[seccion] || !(await p.ev(`!!${boton}`))) throw new Error('No encuentro la pestaña «' + ruta + '»');
        await p.ev(`${boton}.click()`);
      }
      await p.dormir(500);
      const clave = equipo + '-' + ruta.replace('/', '-');
      // Una pantalla que falló al abrir también «mide»: sin esto, comparar.mjs la vería más corta y diría que mejoró
      if (await p.ev(`[...document.querySelectorAll('#vista [role=alert]')].some((x) => x.innerText.includes('Algo falló'))`)) throw new Error('«' + ruta + '» se rompió al abrir (' + equipo + ')');
      medidas[clave] = await p.ev(MEDIR);
      await p.foto(clave);
    }
  }
  writeFileSync(join(carpeta, 'medidas.json'), JSON.stringify(medidas, null, 1));
  console.log('✓ ' + Object.keys(medidas).length + ' medidas en ' + join(carpeta, 'medidas.json'));
};
