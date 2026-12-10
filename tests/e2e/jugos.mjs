// Recorrido de 🥤 Dieta → Jugos en computador y celular: abre la pestaña, salen los 10, filtra «Antes de dormir», abre
// uno (ingredientes y para qué sirve) y lo cierra, sin desbordes.
//   node .claude/skills/probar-rutina/scripts/probar.mjs tests/e2e/jugos.mjs <carpeta de capturas>
import { ayudas } from './ayudas.mjs';

export default async (p) => {
  const a = ayudas(p, 'Jugos'), { falla } = a;
  const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
  const hasta = async (f, ms = 6000) => { for (let t = 0; t < ms; t += 200) { if (await f()) return true; await dormir(200); } return false; };
  const esperar = (sel) => hasta(async () => (await p.cuantos(sel)) > 0);
  const filtro = async (nombre) => { await p.ev(`[...document.querySelectorAll('[aria-label="Cuándo tomarlo"] .MuiChip-root')].find(x=>x.innerText.includes(${JSON.stringify(nombre)})).click()`); await dormir(300); };

  for (const equipo of ['computador', 'celular']) {
    await p[equipo]();
    await p.ir('dieta/jugos');
    falla(await esperar('[data-t=jugos]'), 'no abrió la pestaña');
    falla(await p.cuantos('[data-jugo]') === 10, 'no salen los 10 jugos');

    await filtro('Antes de dormir');
    falla(await p.cuantos('[data-jugo=cereza]') === 1 && await p.cuantos('[data-jugo=remolacha]') === 0, 'el filtro «Antes de dormir» no filtró');
    await p.tocar('[data-jugo=cereza] button');
    falla(await esperar('[data-jugo=cereza] [data-t=jugo-detalle]'), 'no se abrió el jugo');
    const detalle = await p.leer('[data-jugo=cereza] [data-t=jugo-detalle]');
    falla(detalle.includes('Ingredientes') && detalle.includes('Para qué sirve'), 'al detalle le falta algo: ' + detalle.slice(0, 200));
    await p.foto('jugos-' + equipo);
    falla(await p.sinDesborde(), 'Jugos se desborda en ' + equipo);
    await p.tocar('[data-jugo=cereza] button');
    falla(await hasta(async () => (await p.cuantos('[data-jugo=cereza] [data-t=jugo-detalle]')) === 0), 'no se cerró el jugo');
    await filtro('Todos');
    falla(await p.cuantos('[data-jugo]') === 10, '«Todos» no volvió a mostrar los 10');
  }
  console.log('✓ Jugos');
};
