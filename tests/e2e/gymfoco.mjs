// Recorrido de 🎯 Gym → modo «Entrenando»: sin entreno se ve la lista; con ▶ Empezar solo el ejercicio en el que vas,
// anotar una serie pone el descanso grande en la tarjeta (−15 / +15 / Saltar), ‹ › cambian de ejercicio, «Ver todo»
// vuelve a la lista y «🎯 Solo el ejercicio actual» al foco; con todo hecho sale 🏁 Listo. En PC y celular.
//   node .claude/skills/probar-rutina/scripts/probar.mjs tests/e2e/gymfoco.mjs <carpeta de capturas>
import { ayudas } from './ayudas.mjs';
import { sembrar } from './gym.mjs';

export default async (p) => {
  const a = ayudas(p, 'Gym foco'), { paso, falla, tocarTexto } = a;
  const abrirGym = async (dia) => { await p.ir('gym'); await a.esperar('#vista h1'); await a.dormir(400); if (dia) { await tocarTexto(dia); await a.dormir(700); } };
  const sem = await sembrar(p, a, abrirGym);
  const enFoco = async () => (await p.cuantos('[data-t=foco]')) === 1;
  const tarjetas = () => p.cuantos('[data-t=foco-tarjeta] article');
  const activo = async () => (await p.estado()).activo;

  // ---------- Sin entreno: la lista de siempre ----------
  await abrirGym('Lun · Empuje + Bíceps');
  falla(!(await enFoco()), 'sin entreno no debe entrar al modo Entrenando');
  // ---------- ▶ Empezar: solo una tarjeta ----------
  await tocarTexto('Empezar ya');
  await a.dormir(400);
  falla(await enFoco(), 'con el entreno en marcha no entró al modo Entrenando');
  falla(await tarjetas() === 1, 'en foco debe verse una sola tarjeta: ' + (await tarjetas()));
  falla((await p.leer('[data-t=foco-posicion]')).startsWith('Ejercicio 1 de'), 'no dice en qué ejercicio vas: ' + (await p.leer('[data-t=foco-posicion]')));
  falla(!(await a.texto()).includes('✏️ Editar este día'), 'en foco no debe verse Editar este día');
  falla(await p.cuantos('[aria-label=Semana]') === 0, 'en foco no debe verse la cabecera de la semana');
  falla(await p.cuantos('[data-t=foco-sigue]') === 1, 'no dice cuál sigue');
  // 📋 Debajo de «Sigue», todos los ejercicios; tocar el 2.º lleva a ese y volver al 1.º
  const filas = await p.cuantos('[data-t=foco-lista] button');
  falla(filas > 1 && (await p.leer('[data-t=foco-posicion]')).endsWith('de ' + filas), 'la lista no trae todos los ejercicios: ' + filas);
  await p.tocar('[data-t=foco-lista] button:nth-child(2)');
  await a.dormir(300);
  falla((await p.leer('[data-t=foco-posicion]')).startsWith('Ejercicio 2 de'), 'tocar la fila 2 no llevó a ese ejercicio');
  await paso('foco-lista');
  await p.tocar('[data-t=foco-lista] button:nth-child(1)');
  await a.dormir(300);
  await paso('foco');

  // ---------- Una serie: el descanso grande en la tarjeta ----------
  // El top set es de 1 serie (sin descanso al terminarlo); la primera del back-off sí arranca el descanso
  const serie = async (reps) => {
    await a.escribir('[data-t=foco-tarjeta] [data-serie]', reps);
    await tocarTexto('2', '[data-t=foco-tarjeta] [data-rir-antes] button, [data-t=foco-tarjeta] [data-rir-antes] [role=button]');
    await p.ev(`document.querySelectorAll('[data-e2e]').forEach(x=>x.removeAttribute('data-e2e'));document.querySelector('[data-t=foco-tarjeta] [data-accion=serie]').setAttribute('data-e2e','1')`);
    await p.tocar('[data-e2e]');
    await a.dormir(400);
  };
  await serie('6');
  falla(await tarjetas() === 1, 'después de la serie sigue habiendo una sola tarjeta');
  await serie('10');
  falla(await p.cuantos('[data-t=foco-descanso]') === 1, 'no salió el descanso en la tarjeta');
  falla((await p.leer('[data-t=foco-descanso]')).includes('Ahora: Serie 3 de 3'),'el descanso no dice la serie que viene: ' + (await p.leer('[data-t=foco-descanso]')));
  const total = (await activo()).total;
  await tocarTexto('+15 s');
  falla((await activo()).total === total + 15, '+15 s no sumó');
  await tocarTexto('−15 s');
  falla((await activo()).total === total, '−15 s no restó');
  await p.foto('gymfoco-descanso');
  await tocarTexto('Saltar');
  falla(!(await activo()) && await p.cuantos('[data-t=foco-descanso]') === 0, 'Saltar no quitó el descanso');
  await paso('descanso');

  // ---------- ‹ › ----------
  await tocarTexto('Siguiente ›');
  falla((await p.leer('[data-t=foco-posicion]')).startsWith('Ejercicio 2 de'), '› no pasó al siguiente');
  falla(await tarjetas() === 1, 'después de › sigue habiendo una sola tarjeta');
  await tocarTexto('‹ Anterior');
  falla((await p.leer('[data-t=foco-posicion]')).startsWith('Ejercicio 1 de'), '‹ no volvió');
  await paso('cambiar');

  // ---------- Ver todo y volver ----------
  await tocarTexto('☰ Ver todo');
  falla(!(await enFoco()) && (await a.texto()).includes('✏️ Editar este día'), 'Ver todo no mostró la lista');
  await tocarTexto('🎯 Solo el ejercicio actual');
  falla(await enFoco(), 'no volvió al foco');
  await paso('ver todo');

  // ---------- Celular ----------
  await p.celular();
  await abrirGym('Lun · Empuje + Bíceps');
  falla(await enFoco(), 'en el celular no abrió en foco');
  falla(await p.sinDesborde(), 'el foco se desborda en el celular');
  await p.foto('gymfoco-cel');
  await p.computador();

  // ---------- Todo hecho: 🏁 Listo ----------
  await p.ev(`(()=>{const k=Object.keys(localStorage).find(k=>k.startsWith('rutina_v1')),s=JSON.parse(localStorage[k]),S=${sem},w=(s.semanas[S] ??= {});
    for(const ej of s.rutina.find(d=>d.id==='d3').ejercicios)for(const f of ej.filas)w[f.id]={peso:'50',unidad:'kg',reps:Array(f.series).fill(f.max||10).join(' ')};localStorage[k]=JSON.stringify(s)})()`);
  await p.recargar();
  await abrirGym('Lun · Empuje + Bíceps');
  falla(await p.cuantos('[data-t=foco-listo]') === 1, 'con todo hecho no salió 🏁 Listo');
  falla(await p.cuantos('[data-t=como-te-fue]') === 1, 'el cierre no pregunta cómo te fue');
  await p.foto('gymfoco-listo');
  await tocarTexto('☰ Ver todo el día');
  falla(await p.cuantos('[data-t=foco-listo]') === 0 && (await a.texto()).includes('✏️ Editar este día'), 'Ver todo el día no mostró la lista');
  await paso('listo');
  console.log('✓ Gym foco');
};
