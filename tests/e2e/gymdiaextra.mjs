// Recorrido de ＋ Día extra en 🏋️ Gym (src/dia-extra.js): armar uno libre con un nombre larguísimo, anotar una serie, agregar y
// quitar ejercicios, quitar el día y deshacer, y repetir un día del plan. El plan no cambia y nada se sale de la pantalla.
//   node .claude/skills/probar-rutina/scripts/probar.mjs tests/e2e/gymdiaextra.mjs <carpeta de capturas>
import { ayudas } from './ayudas.mjs';
import { sembrar } from './gym.mjs';
import { iso } from '../../src/fechas.js';

const LARGO = 'Brazohttps://ejemplo.com/' + 'a'.repeat(50);
export default async (p) => {
  const a = ayudas(p, 'Gym día extra'), { paso, falla, tocarTexto } = a, hoy = iso();
  const abrirGym = async (dia) => { await p.ir('gym'); await a.esperar('#vista h1'); await a.dormir(400); if (dia) { await tocarTexto(dia); await a.dormir(700); } };
  const sem = await sembrar(p, a, abrirGym);
  const extra = async () => ((await p.estado()).dias[hoy] || {}).extra, plan = async () => JSON.stringify((await p.estado()).rutina), antes = await plan();
  const cabe = async (donde) => {
    const fuera = await p.ev(`(()=>{const w=document.documentElement.clientWidth;const corre=x=>{for(let y=x.parentElement;y;y=y.parentElement){if(/auto|scroll|hidden/.test(getComputedStyle(y).overflowX)&&y.id!=='vista'&&y!==document.body&&y!==document.documentElement)return true}return false};
      return JSON.stringify([...document.querySelectorAll('#vista *')].filter(x=>x.checkVisibility({visibilityProperty:true})&&x.getBoundingClientRect().right>w+1&&!corre(x)).slice(0,3).map(x=>x.tagName+' '+(x.textContent||'').slice(0,40)))})()`);
    falla(fuera === '[]', donde + ': algo se sale de la pantalla ' + fuera);
  };
  const clic = async (sel) => { falla(await p.cuantos(sel) > 0, 'no está ' + sel); await p.ev(`document.querySelector(${JSON.stringify(sel)}).scrollIntoView({block:'center'})`); await a.dormir(150); await p.tocar(sel); await a.dormir(400); };
  const lineaNueva = async (t) => { await a.escribir('#extra-linea', t); await clic('[data-t=extra-linea-ok]'); };

  // La tarjeta recuerda si quedó abierta: solo se toca si está cerrada
  const abrirCambiar = async () => {
    if (await a.marcar('☰ Ver todo')) { await tocarTexto('☰ Ver todo'); await a.dormir(300); }
    if (!(await p.ev(`!!document.querySelector('[data-t=extra-quitar]')?.checkVisibility({visibilityProperty:true}) && document.querySelector('[data-t=extra-quitar]').getBoundingClientRect().height>0 && !document.querySelector('[data-t=extra-quitar]').closest('[aria-hidden=true],[inert]') && [...document.querySelectorAll('[aria-expanded=true]')].some(x=>x.textContent.includes('Cambiar este día extra'))`))) { await tocarTexto('✏️ Cambiar este día extra'); await a.dormir(500); }
  };

  // Armar uno libre, en celular angosto
  await abrirGym();
  await p.pantalla(320, 700, true);
  await clic('[data-t=dia-extra-abrir]');
  await cabe('formulario 320');
  falla(await p.ev(`document.querySelector('[data-t=extra-crear]').disabled`), 'deja crear sin elegir nada');
  await tocarTexto('✏️ Armar uno libre');
  await a.dormir(300);
  await a.escribir('#extra-nombre', LARGO.slice(0, 60));
  await lineaNueva('sin series');
  falla(await p.cuantos('[data-t=extra-ej]') === 0, 'aceptó un renglón sin series');
  await lineaNueva('Remo ' + LARGO + ' 2x8-12 espalda');
  await p.poner('#extra-tuyo', await p.ev(`document.querySelector('#extra-tuyo').options[1].value`));
  await a.dormir(300);
  falla(await p.cuantos('[data-t=extra-ej]') === 2, 'no quedaron los 2 ejercicios: ' + await p.cuantos('[data-t=extra-ej]'));
  await cabe('libre 320');
  await p.foto('dia-extra-libre-320');
  await clic('[data-t=extra-crear]');
  await a.dormir(600);
  let x = await extra();
  falla(x && x.ejercicios.length === 2 && x.nombre === LARGO.slice(0, 60), 'no creó el día libre: ' + JSON.stringify(x));
  falla(await plan() === antes, 'el plan cambió al crear el extra');
  await cabe('día libre 320');
  await p.foto('dia-extra-dia-320');
  await paso('día libre creado');

  // Anotar una serie
  const f = x.ejercicios[0].filas[0].id;
  await p.ev(`[...document.querySelector('[data-serie="${f}"]').closest('article, section').querySelectorAll('[role=button]')].find(x=>x.textContent.trim()==='2').click()`);
  await a.dormir(300);
  await p.ev(`(()=>{const c=document.querySelector('[data-serie="${f}"]');c.focus()})()`);
  await p.cdp('Input.insertText', { text: '10' });
  await clic(`[data-accion=serie][data-fila="${f}"]`);
  await a.dormir(500);
  const reg = ((await p.estado()).semanas[sem] || {})[f];
  falla(reg && reg.reps === '10', 'no guardó la serie del extra: ' + JSON.stringify(reg));
  await tocarTexto('☰ Ver todo');
  await a.dormir(500);

  // Agregar uno, quitarlo y deshacer
  await tocarTexto('✏️ Cambiar este día extra');
  await a.dormir(300);
  await lineaNueva('Plancha 3x30s core');
  falla((await extra()).ejercicios.length === 3, 'no agregó el tercero');
  await cabe('cambiar 320');
  await p.celular(); await a.dormir(300); await cabe('cambiar 390');
  await clic('[aria-label="Quitar Plancha"]');
  falla((await extra()).ejercicios.length === 2, 'no quitó el tercero');

  // El resumen lo muestra aparte del plan
  await tocarTexto('📊 Resumen'); await a.dormir(500);
  falla(/· \+1 extra/.test(await a.texto()), 'el resumen no dice «+1 extra»');
  await cabe('resumen 390');
  await p.foto('dia-extra-resumen-390');

  // Quitar el día y deshacer; luego quitarlo de verdad y repetir uno del plan en PC
  await p.pantalla(1280, 900, false);
  await p.ev(`document.querySelector('[data-accion=ir-dia][data-dia="${x.id}"]').click()`); await a.dormir(600);
  await abrirCambiar();
  await cabe('día PC');
  await p.foto('dia-extra-pc');
  await clic('[data-t=extra-quitar]');
  falla(!(await extra()), 'no quitó el día extra');
  await p.ev(`document.querySelector('[data-accion=toast-deshacer]').click()`); await a.dormir(500);
  falla((await extra()).id === x.id, 'Deshacer no lo devolvió');
  await abrirCambiar();
  await clic('[data-t=extra-quitar]');
  await clic('[data-t=dia-extra-abrir]');
  const d = JSON.parse(antes).find((y) => y.id === 'd3');
  await tocarTexto('🔁 ' + d.nombre, '[role=button]'); await a.dormir(300);
  await cabe('repetir PC');
  await p.foto('dia-extra-repetir-pc');
  await clic('[data-t=extra-crear]');
  await a.dormir(600);
  x = await extra();
  falla(x && x.de === 'd3' && x.ejercicios.length === d.ejercicios.length && x.ejercicios.every((y) => !d.ejercicios.some((z) => z.id === y.id)), 'no repitió el día con ids propios');
  falla(await plan() === antes, 'el plan cambió');
  await paso('repetido');
};
