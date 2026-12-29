// Cuenta cliente: el menú es el gym (y Ajustes) y el día no trae el texto para aprender.
//   node .claude/skills/probar-rutina/scripts/probar.mjs tests/e2e/cliente.mjs <carpeta de capturas>
import { ayudas } from './ayudas.mjs';
import { sembrar } from './gym.mjs';

export default async (p) => {
  const a = ayudas(p, 'Cliente'), { paso, falla, tocarTexto } = a;
  const verTodo = async () => { if (await p.cuantos('[data-t=foco]')) { await tocarTexto('☰ Ver todo'); await a.dormir(300); } };
  const abrirGym = async (dia) => { await p.ir('gym'); await a.esperar('#vista h1'); await a.dormir(400); if (dia) { await tocarTexto(dia); await a.dormir(700); await verTodo(); } };
  const menu = (href) => p.cuantos('#lateral a[href="' + href + '"]');
  const abrirDecision = async () => {
    for (let i = 0; i < 8 && !(await p.cuantos('#vista [data-t=decision]')); i++) {
      const queda = await p.cuantos('#vista article [aria-expanded=false]');
      if (!queda) break;
      await p.ev(`document.querySelector('#vista article [aria-expanded=false]')?.click()`);
      await a.dormir(300);
    }
  };

  await sembrar(p, a, abrirGym);
  await p.ev(`window.rutinaPrueba.permisos({ rol: 'cliente', reglas: [] })`);
  await a.dormir(300);
  await p.ir('finanzas');
  await a.dormir(400);
  falla((await p.ev(`document.getElementById('vista').dataset.vista`)) === 'gym', 'una sección escondida no abre el gym');
  await p.ir('libros');
  await a.dormir(400);
  falla((await p.ev(`document.getElementById('vista').dataset.vista`)) === 'gym', 'el enlace de Libros abre otra pantalla');
  falla(await menu('#finanzas') === 0 && await menu('#hoy') === 0 && await menu('#vida') === 0, 'el menú sigue mostrando la vida');
  falla(await menu('#gym') >= 1 && await menu('#dieta') >= 1 && await menu('#ajustes') >= 1, 'faltan Gym, Dieta o Ajustes');
  falla(!(await a.texto()).includes('Conectar tu clave'), 'se ofrece la clave de IA');
  await p.ir('dieta');
  await a.dormir(500);
  falla((await p.ev(`document.getElementById('vista').dataset.vista`)) === 'dieta', 'el cliente no puede abrir sus comidas');
  await paso('menu');

  const abrirDia = async (dia) => { await p.ir('gym'); await a.esperar('#vista h1'); await a.dormir(400); await tocarTexto(dia); await a.dormir(700); };
  const unEjercicio = async () => {
    const texto = await a.texto();
    falla(await p.cuantos('[data-t=foco]') === 1, 'el cliente no abre en un ejercicio');
    falla(await p.cuantos('[data-t=foco-tarjeta] article') === 1, 'se ve más de un ejercicio');
    falla(await p.cuantos('[data-t=foco-tarjeta] [data-t=listo-serie]') >= 1, 'falta el botón Listo');
    falla(texto.includes('Hoy:'), 'no dice el peso de hoy');
    falla(!texto.includes('Máquina ocupada') && !texto.includes('Buscar video') && !texto.includes('📈 Historial'), 'el extra sigue a la vista');
    falla(await p.cuantos('[data-t=foco-tarjeta] [data-t=mas-ejercicio]') === 1, 'falta Más');
    falla(await p.sinDesborde(), 'el ejercicio se sale');
  };
  await abrirDia('Lun · Empuje + Bíceps');
  await unEjercicio();
  const anotar = async () => {
    await tocarTexto('2', '[data-t=foco-tarjeta] [data-rir-antes] button, [data-t=foco-tarjeta] [data-rir-antes] [role=button]');
    await p.tocar('[data-t=listo-serie]');
    await a.dormir(400);
  };
  await anotar();
  await anotar();
  falla(await p.cuantos('[data-t=foco-descanso]') === 1, 'Listo no abrió el descanso');
  await paso('un-ejercicio');
  await p.foto('cliente-uno');

  await abrirGym('Lun · Empuje + Bíceps');
  const texto = await a.texto();
  falla(await p.cuantos('#vista [data-t=dia-cliente]') === 1, 'el día no está en modo cliente');
  falla(!texto.includes('Cuida tus articulaciones') && !texto.includes('Análisis del entreno'), 'el día sigue explicando');
  falla(texto.includes('Antes de empezar'), 'faltan los datos de antes de entrenar');
  await abrirDecision();
  falla(await p.cuantos('#vista [data-t=decision]') >= 1, 'no salió la orden del ejercicio');
  falla(texto.includes('Hoy:') || (await a.texto()).includes('Hoy:'), 'la orden no dice qué hacer');
  falla(await p.sinDesborde(), 'el día del cliente se sale en el computador');
  await paso('dia');
  await p.foto('cliente-dia');

  await p.celular();
  await abrirDia('Lun · Empuje + Bíceps');
  await unEjercicio();
  await p.foto('cliente-uno-cel');
  await abrirGym('Lun · Empuje + Bíceps');
  falla(await p.sinDesborde(), 'el día del cliente se sale en el celular');
  await p.foto('cliente-cel');
  await paso('cel');
};
