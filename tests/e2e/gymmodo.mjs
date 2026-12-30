// Modo del día de gym: una cuenta que no elige ve solo qué hacer. El admin ve Aprender / Directo y puede cambiarlo.
//   node .claude/skills/probar-rutina/scripts/probar.mjs tests/e2e/gymmodo.mjs <carpeta de capturas>
import { ayudas } from './ayudas.mjs';
import { sembrar } from './gym.mjs';

export default async (p) => {
  const a = ayudas(p, 'Gym modo'), { paso, falla, tocarTexto } = a;
  const verTodo = async () => { if (await p.cuantos('[data-t=foco]')) { await tocarTexto('☰ Ver todo'); await a.dormir(300); } };
  const abrirGym = async (dia) => { await p.ir('gym'); await a.esperar('#vista h1'); await a.dormir(400); if (dia) { await tocarTexto(dia); await a.dormir(700); await verTodo(); } };
  const abrirDecision = async () => {
    for (let i = 0; i < 8 && !(await p.cuantos('#vista [data-t=decision]')); i++) {
      const queda = await p.cuantos('#vista article [aria-expanded=false]');
      if (!queda) break;
      await p.ev(`document.querySelector('#vista article [aria-expanded=false]')?.click()`);
      await a.dormir(300);
    }
  };

  await sembrar(p, a, abrirGym);
  await p.ev(`window.rutinaPrueba.permisos({ rol: 'estudiante', reglas: [] })`);
  await abrirGym('Lun · Empuje + Bíceps');
  falla(await p.cuantos('#vista [data-t=gym-modo]') === 0, 'una cuenta que no elige ve el interruptor del modo');
  falla(await p.cuantos('#vista [data-t=toca-subir]') === 0, 'en Directo sigue el aviso de subir');
  await abrirDecision();
  falla(await p.cuantos('#vista [data-t=decision]') >= 1, 'no salió la orden del ejercicio');
  falla(await p.cuantos('#vista [data-t=decision-porque]') === 0, 'el porqué se ve sin pedirlo');
  falla((await a.texto()).includes('Hoy:'), 'la orden no dice qué hacer hoy');
  await tocarTexto('Ver por qué');
  falla(await p.cuantos('#vista [data-t=decision-detalle]') === 1, 'Ver por qué no abrió el detalle');
  falla(await p.sinDesborde(), 'Directo se sale en el computador');
  await paso('directo');
  await p.foto('gymmodo-directo');
  // Un día cansado: arriba dice «mismo peso» y el ejercicio no puede quedar solo con la orden de subir
  falla(await p.cuantos('#vista [data-t=decision][data-decision=sube]') >= 1, 'los datos de prueba no traen un ejercicio que suba');
  falla(await p.cuantos('#vista [data-t=suave]') === 0, 'dice que va suave sin estar cansado');
  await tocarTexto('🪫 Baja');
  await a.dormir(300);
  falla((await p.leer('#vista [data-t=lectura]') || '').includes('mismo peso'), 'con energía baja no dice que repita el peso');
  falla(await p.cuantos('#vista [data-t=suave]') >= 1, 'con energía baja el ejercicio sigue diciendo solo que suba');
  await p.foto('gymmodo-cansado');
  await tocarTexto('🔻 Descargar hoy (−15 %)');
  await a.dormir(300);
  falla((await p.leer('#vista [data-t=lectura]') || '').includes('15 % menos'), 'con la descarga de hoy sigue diciendo mismo peso');
  await tocarTexto('🔻 Descargar hoy (−15 %)');
  await tocarTexto('🪫 Baja');
  await a.dormir(300);

  // ---------- 👆 Anotar de un toque ----------
  const T = '#vista article[data-actual] ', sel = (s) => T + s, valor = (s) => p.ev(`document.querySelector(${JSON.stringify(s)})?.value`);
  const clave = await p.ev(`document.querySelector(${JSON.stringify(sel('[data-t=toque-rir]'))})?.closest('[data-fila-toque]')?.dataset.filaToque`);
  falla(!!clave, 'la tarjeta de Directo no trae los botones para guardar');
  const F = `#vista [data-fila-toque="${clave}"] `;
  const reg = async () => { const s = (await p.estado()).semanas, n = Math.max(...Object.keys(s).map(Number)); return (s[n] || {})[clave] || {}; };
  falla(await p.cuantos(sel('[data-serie]')) === 0 && await p.cuantos(sel('[data-rir-antes]')) === 0, 'siguen los campos de antes en la tarjeta corta');
  falla(await p.cuantos(sel('[data-t=mas-ejercicio]')) === 1 && !(await p.leer(T)).includes('Buscar video'), 'lo demás no quedó en Más');
  const R = F + '[data-toque-reps]', pesoAntes = await valor(F + '[data-cambio=peso]');
  const n0 = Number(await valor(R));
  falla(n0 > 0 && !!pesoAntes, 'peso o reps no vienen llenos: ' + pesoAntes + ' × ' + n0);
  await p.tocar(F + '[aria-label="Bajar Reps"]');
  falla(Number(await valor(R)) === n0 - 1, '− no bajó las reps');
  await p.tocar(F + '[aria-label="Subir Peso"]');
  await a.dormir(300);
  const pesoNuevo = await valor(F + '[data-cambio=peso]');
  falla(pesoNuevo !== pesoAntes && (await reg()).peso === pesoNuevo, '＋ no cambió el peso: ' + pesoNuevo);
  falla(Number(await valor(R)) === n0 - 1, 'al cambiar el peso se perdieron las reps que puse');
  await p.foto('gymmodo-toque');
  await tocarTexto('1', F + '[data-t=toque-rir] button');
  await a.dormir(300);
  falla((await p.leer(F)).includes('sin «te quedaban»') === false, 'la serie guardada sale sin «te quedaban»');
  let g = await reg();
  falla(g.reps === String(n0 - 1) && g.rir === 1, 'un toque no guardó la serie: ' + JSON.stringify(g));
  await p.tocar('#toast button');
  await a.dormir(400);
  falla(!(await reg()).reps && (await reg()).peso === pesoNuevo && !(await p.estado()).activo, 'Deshacer no quitó la serie: ' + JSON.stringify(await reg()));
  falla(!(((await p.estado()).dias || {})[await p.ev(`new Date().toLocaleDateString('sv')`)] || {}).entreno, 'Deshacer dejó el entreno en marcha');
  await a.dormir(500);
  await tocarTexto('2', F + '[data-t=toque-rir] button');
  await a.dormir(900);
  await paso('un toque');
  // Corregir y borrar una serie hecha: la del ejercicio que se ve (si el entreno arrancó, la tarjeta es la del foco)
  await verTodo();
  if (!(await p.cuantos(F + '[data-t=toque-serie]'))) await p.ev(`[...document.querySelectorAll('#vista article [aria-expanded=false]')][0]?.click()`);
  await a.dormir(300);
  await p.tocar(F + '[data-t=toque-serie]');
  await a.dormir(200);
  falla(await p.cuantos(F + '[data-t=toque-corrige]') === 1, 'tocar la serie no abre la corrección');
  await p.foto('gymmodo-corregir');
  const nC = Number(await valor(R));
  await p.tocar(F + '[aria-label="Subir Reps"]');
  await tocarTexto('4+', F + '[data-t=toque-rir] button');
  await a.dormir(300);
  g = await reg();
  falla(g.reps === String(nC + 1) && g.rir === 4, 'corregir no cambió la serie: ' + JSON.stringify(g));
  await p.tocar(F + '[data-t=toque-serie]');
  await a.dormir(200);
  await p.tocar(F + '[data-t=toque-borrar]');
  await a.dormir(300);
  falla(!(await reg()).reps, 'no borró la serie');
  falla(await p.sinDesborde(), 'la tarjeta de un toque se sale en el computador');
  await paso('corregir y borrar');

  await p.ev(`window.rutinaPrueba.permisos({ rol: 'admin', reglas: [] })`);
  await a.dormir(300);
  falla(await p.cuantos('#vista [data-t=gym-modo]') === 1, 'el admin no ve el modo');
  falla(await p.cuantos('#vista [data-t=gym-modo] [aria-pressed=true]') === 1, 'Aprender no queda elegido');
  await tocarTexto('Directo', '#vista [data-t=gym-modo] button, #vista [data-t=gym-modo] [role=button]');
  await a.dormir(300);
  falla(((await p.estado()).config || {}).gymModo === 'directo', 'no guardó Directo');
  falla(await p.cuantos('#vista [data-t=toca-subir]') === 0, 'al pasar a Directo quedó el aviso de subir');
  await tocarTexto('Aprender', '#vista [data-t=gym-modo] button, #vista [data-t=gym-modo] [role=button]');
  await a.dormir(300);
  falla(((await p.estado()).config || {}).gymModo === 'aprender', 'no volvió a Aprender');
  await paso('elegir');

  await p.celular();
  await abrirGym('Lun · Empuje + Bíceps');
  falla(await p.cuantos('#vista [data-t=gym-modo]') === 1, 'en el celular no se ve el modo');
  falla(await p.sinDesborde(), 'el modo se sale en el celular');
  await p.foto('gymmodo-cel');

  // Directo en el celular chico: nada se sale, botones para el dedo y el número completo a la vista
  await tocarTexto('Directo', '#vista [data-t=gym-modo] button, #vista [data-t=gym-modo] [role=button]');
  await p.pantalla(320, 700, true);
  await a.dormir(400);
  falla(await p.cuantos('#vista [data-t=toque-rir]') >= 1, 'en el celular chico no sale la tarjeta de un toque');
  falla(await p.sinDesborde(), 'la tarjeta de un toque se sale en 320 px');
  const chicos = await p.ev(`[...document.querySelectorAll('#vista [data-t=toque] button')].filter(b=>{const r=b.getBoundingClientRect();return r.height<44||r.width<40}).length`);
  falla(chicos === 0, 'hay ' + chicos + ' botones chicos para el dedo');
  await p.ev(`document.querySelector('#vista [data-t=toque-rir]').scrollIntoView({block:'center'})`);
  await a.dormir(200);
  await p.foto('gymmodo-toque-cel');
  await paso('un toque en el celular');
};
