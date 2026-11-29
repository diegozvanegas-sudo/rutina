// Recorrido de 📖 Guía de la app con clics reales: el mapa con las áreas, cada parte, abrir una sección y su enlace, en
// computador y celular.
//   node .claude/skills/probar-rutina/scripts/probar.mjs tests/e2e/guia.mjs <carpeta de capturas>
import { ayudas } from './ayudas.mjs';

export default async (p) => {
  const a = ayudas(p, 'Guía'), { paso, falla } = a;
  await p.computador();
  await p.ir('guia');
  await a.esperar('#vista [data-t=mapa]');
  falla(await p.cuantos('#vista [data-t=mapa] a[href="#gym"]') === 1, 'el mapa no lleva al Gym');
  await p.foto('guia-mapa-pc');
  await p.tocar('#vista [data-t=parte][data-id=conecta]');
  falla(await p.cuantos('#vista [data-t=flujo]') === 4, 'no salen los 4 diagramas');
  await p.foto('guia-conecta-pc');
  await p.tocar('#vista [data-t=parte][data-id=secciones]');
  await p.tocar('#vista [data-t=seccion-guia][data-id=dieta] button');
  falla((await p.leer('#vista [data-t=seccion-guia][data-id=dieta]')).includes('Equivalencias'), 'no abrió lo de Dieta');
  await paso('secciones');
  for (const k of ['dia', 'datos', 'roles', 'atajos']) { await p.tocar('#vista [data-t=parte][data-id=' + k + ']'); await a.esperar('#vista [data-t=' + k + ']'); }
  falla(await p.sinDesborde(), 'la guía se sale en el computador');
  await p.celular();
  for (const k of ['conecta', 'dia', 'datos']) {
    await p.ir('guia/' + k);
    await a.esperar('#vista [data-t=' + (k === 'conecta' ? 'flujo' : k) + ']');
    falla(await p.sinDesborde(), 'la guía (' + k + ') se sale en el celular');
    await p.foto('guia-' + k + '-cel');
  }
  await p.computador();
  console.log('✓ Guía');
};
