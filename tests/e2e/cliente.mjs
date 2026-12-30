// Cuenta cliente: el menú es solo lo del gym (con dieta, suplementos, progreso y sesiones) y el día no trae el texto para aprender.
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
  falla(await menu('#suplementos') >= 1 && await menu('#progreso') >= 1 && await menu('#sesiones') >= 1 && await menu('#entrenador') >= 1, 'faltan Suplementos, Progreso, Sesiones o Mi entrenador');
  await paso('menu');

  // Suplementos, Progreso y Sesiones abren, solo con lo del gym y sin enlaces a lo que no se le abre
  const SUYAS = ['gym', 'dieta', 'suplementos', 'progreso', 'sesiones', 'entrenador', 'ajustes'];
  const soloGym = async () => {
    for (const s of ['suplementos', 'progreso', 'sesiones']) {
      await p.ir(s);
      await a.esperar('#vista h1');
      await a.dormir(500);
      falla((await p.ev(`document.getElementById('vista').dataset.vista`)) === s, 'el cliente no puede abrir ' + s);
      await p.ev(`document.querySelectorAll('#vista [data-plegable][data-estado=cerrada] [data-t=plegar]').forEach((b) => b.click())`);
      await a.dormir(400);
      const fuera = await p.ev(`[...document.querySelectorAll('#vista a[href^="#"]')].map((x) => x.getAttribute('href')).filter((h) => !${JSON.stringify(SUYAS)}.includes(h.slice(1).split('/')[0]))`);
      falla(!fuera.length, s + ' tiene enlaces que no se le abren: ' + fuera.join(', '));
      const t = await a.texto();
      if (s === 'progreso') {
        falla(!/Ingresos y gastos|💰|Retos|Cierre de la semana|Puntaje por día/.test(t), 'Progreso muestra lo que no es del gym');
        falla(t.includes('Series por semana') && t.includes('Fuerza') && t.includes('Predicciones'), 'a Progreso le falta lo del gym');
      }
      if (s === 'sesiones') falla(!t.includes('Checklists') && !t.includes('🧠 Mente') && t.includes('Calentamiento') && t.includes('Banco de ejercicios'), 'Sesiones no es solo del gym');
      falla(await p.sinDesborde(), s + ' se sale de la pantalla');
      await p.ev('window.scrollTo(0,0)');
      await p.foto('cliente-' + s + ((await p.ev('innerWidth')) < 700 ? '-cel' : ''));
    }
  };
  await soloGym();

  const abrirDia = async (dia) => { await p.ir('gym'); await a.esperar('#vista h1'); await a.dormir(400); await tocarTexto(dia); await a.dormir(700); };
  const unEjercicio = async () => {
    const texto = await a.texto();
    falla(await p.cuantos('[data-t=foco]') === 1, 'el cliente no abre en un ejercicio');
    falla(await p.cuantos('[data-t=foco-tarjeta] article') === 1, 'se ve más de un ejercicio');
    falla(await p.cuantos('[data-t=foco-tarjeta] [data-t=toque-rir] button') === 5, 'faltan los botones que guardan la serie');
    falla(texto.includes('Hoy:'), 'no dice el peso de hoy');
    falla(!texto.includes('Máquina ocupada') && !texto.includes('Buscar video') && !texto.includes('📈 Historial'), 'el extra sigue a la vista');
    falla(await p.cuantos('[data-t=foco-tarjeta] [data-t=mas-ejercicio]') === 1, 'falta Más');
    falla(await p.sinDesborde(), 'el ejercicio se sale');
  };
  await abrirDia('Lun · Empuje + Bíceps');
  await unEjercicio();
  const anotar = async () => {
    await tocarTexto('2', '[data-t=foco-tarjeta] [data-t=toque-rir] button');
    await a.dormir(900);
  };
  await anotar();
  await anotar();
  falla(await p.cuantos('[data-t=foco-descanso]') === 1, 'guardar la serie no abrió el descanso');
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
  await soloGym();
  await abrirDia('Lun · Empuje + Bíceps');
  await unEjercicio();
  await p.foto('cliente-uno-cel');
  await abrirGym('Lun · Empuje + Bíceps');
  falla(await p.sinDesborde(), 'el día del cliente se sale en el celular');
  await p.foto('cliente-cel');
  await paso('cel');

  // Un cliente que entra y no tiene nada: se le dice que le pida la rutina a su entrenador, y no se ve nada de otro
  await p.ev('window.rutinaPrueba.nuevo()');
  await a.dormir(500);
  const falta = () => p.ev(`document.querySelector('#vista [data-t=pide-entrenador]')?.dataset.falta || ''`);
  const conPlan = (lista) => p.ev(`import('/src/estado.js').then((m) => { m.e().miEntrenador = { lista: ${JSON.stringify(lista)}, aplicado: {}, checkins: [] }; m.guardar(); m.repintar(); })`);
  await p.ir('gym');
  await a.dormir(500);
  let t = await a.texto();
  falla(await falta() === 'codigo' && t.includes('Dile a tu entrenador que te suba la rutina'), 'al cliente sin nada no se le dice qué pedir');
  falla(!t.includes('Descansos') && !t.includes('Pierna') && !t.includes('Empuje'), 'el cliente sin nada ve otras cosas');
  falla(await p.sinDesborde(), 'el aviso se sale en el celular');
  await p.foto('cliente-sin-nada-cel');
  await p.ir('dieta');
  await a.dormir(500);
  falla((await a.texto()).includes('Dile a tu entrenador que te suba el plan de comidas'), 'Dieta no dice que pida las comidas');
  await p.foto('cliente-sin-comidas-cel');
  const correo = 'entrenador.con.un.correo.larguisimo.sin.espacios.para.probar@ejemplo.com';
  await conPlan([{ id: 'a1', entrenador: correo, plan: null, plan_version: null }]);
  await p.ir('gym');
  await a.dormir(500);
  falla(await falta() === 'plan' && (await a.texto()).includes('Dile a ' + correo), 'conectado y sin plan no dice a quién pedirle la rutina');
  falla(await p.sinDesborde(), 'el correo largo se sale');
  await p.foto('cliente-sin-plan-cel');
  await conPlan([{ id: 'a1', entrenador: 'ent@p.co', plan_version: 5, plan: { rutina: [{ id: 'd1', nombre: 'Lo mío', diaSemana: 1, ejercicios: [{ id: 'x1', nombre: 'Sentadilla de prueba', musculo: 'Cuádriceps', filas: [{ id: 'x1-1', reps: '8-10', descanso: 90 }] }] }], dieta: { planes: {} } } }]);
  await a.dormir(500);
  falla(await falta() === 'usar', 'con el plan recién llegado no invita a usarlo');
  await tocarTexto('Ver el plan →');
  await a.dormir(500);
  await tocarTexto('✓ Usar este plan');
  await a.dormir(500);
  await p.ir('gym');
  await a.dormir(500);
  falla(await falta() === '' && (await a.texto()).includes('Lo mío'), 'al usar el plan no aparece su rutina');
  await p.foto('cliente-con-lo-suyo-cel');
};
