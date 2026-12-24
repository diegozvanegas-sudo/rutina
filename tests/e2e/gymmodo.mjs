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
};
