// 🏋️ Tope de máquina: si no hay más peso, se queda ahí y avanza con menos descanso.
// En una máquina sin tope conocido, al querer subir pregunta. La barra no pregunta.
//   node .claude/skills/probar-rutina/scripts/probar.mjs tests/e2e/tope-maquina.mjs <carpeta>
import { ayudas } from './ayudas.mjs';

export default async (p) => {
  const a = ayudas(p, 'Tope'), { paso, falla, tocarTexto } = a;
  const verTodo = async () => { if (await p.cuantos('[data-t=foco]')) { await tocarTexto('☰ Ver todo'); await a.dormir(300); } };
  const abrir = async (dia) => { await p.ir('gym'); await a.esperar('#vista h1'); await a.dormir(300); await tocarTexto(dia, undefined, false); await a.dormir(600); await verTodo(); };
  const abrirEj = async (nombre) => {
    const ya = await p.ev(`[...document.querySelectorAll('h3')].some(h => h.textContent.includes(${JSON.stringify(nombre)}))`);
    if (!ya) await tocarTexto(nombre, 'button, [role=button]', false);
    await a.dormir(400);
  };
  await p.computador();
  await p.ir('hoy');
  await a.esperar('#vista h1');
  if (await a.marcar('📋 Cargar el ejemplo (rutina, hábitos y fútbol)')) {
    await tocarTexto('📋 Cargar el ejemplo (rutina, hábitos y fútbol)');
    await a.dormir(500);
  }
  await p.ev(`(async()=>{
    const est = await import('/src/estado.js');
    const e = est.e();
    if (est.semanaActual() < 2) e.semanaAbierta = 2;
    const sem = est.semanaActual();
    const w = (e.semanas[sem - 1] ??= {});
    const fila = (nombre, i, peso, reps) => {
      for (const d of e.rutina) for (const ej of d.ejercicios) if (ej.nombre === nombre && ej.filas[i]) {
        w[ej.filas[i].id] = { peso: String(peso), unidad: 'kg', reps, rir: 2, rirs: String(reps).split(' ').map(() => 2) };
      }
    };
    for (const d of e.rutina) for (const ej of d.ejercicios) for (const f of ej.filas) {
      w[f.id] = { peso: '40', unidad: 'kg', reps: '6', rir: 2, rirs: [2] };
    }
    fila('Elevaciones de pantorrilla', 0, 134, '15 15 15');
    fila('Jalón al pecho', 0, 50, '12 12 12');
    fila('Press plano (barra/máquina)', 0, 80, '7');
    e.config.topesMaquina = {};
    e.config.futbol = []; // un partido ayer o mañana deja la pierna suave (hoy no sube) y aquí se mide solo el tope
    est.guardar();
  })()`);
  await p.recargar();

  await abrir('Sáb · Pierna B');
  await abrirEj('Elevaciones de pantorrilla');
  await a.dormir(400);
  const pan = await a.texto();
  falla(pan.includes('134 kg'), 'no se quedó en 134: ' + pan.slice(0, 500));
  falla(!pan.includes('136'), 'sigue pidiendo 136: ' + pan.slice(0, 500));
  falla(pan.includes('1:30') && pan.includes('antes 1:45'), 'no muestra el descanso más corto');
  falla(pan.includes('Sí tiene más peso'), 'falta el botón para corregir el tope');
  falla(!(await p.cuantos('[data-t=tope-maquina]')), 'preguntó en una máquina que ya tiene tope');
  falla((await p.cuantos('[data-t=tope-numero]')) > 0, 'falta la casilla del tope en el entreno');
  await paso('pantorrilla');
  await p.foto('tope-pantorrilla');
  falla(await p.sinDesborde(), 'se sale en el computador');
  await p.pantalla(320, 640, true);
  await a.dormir(300);
  falla(await p.sinDesborde(), 'se sale en el celular');
  await p.computador();

  await abrir('Vie · Torso A');
  await abrirEj('Jalón al pecho');
  await a.esperar('[data-t=tope-maquina]');
  falla((await a.texto()).includes('más de 50 kg'), 'la pregunta no dice el último peso');
  await tocarTexto('La máquina no tiene más peso');
  await a.dormir(400);
  falla(await p.cuantos('[data-t=tope-maquina]') === 0, 'la pregunta siguió después de decir que no hay más');
  const luego = await a.texto();
  falla(luego.includes('50 kg') && luego.includes('no da más'), 'no aplicó el plan B: ' + luego.slice(0, 400));
  falla(!luego.includes('55'), 'pidió el peso de más después del tope');
  await paso('pregunta');

  await abrir('Lun · Empuje + Bíceps');
  await abrirEj('Press plano (barra/máquina)');
  await a.dormir(400);
  falla(await p.cuantos('[data-t=tope-maquina]') === 0, 'preguntó en la barra');
  const barra = await a.texto();
  falla(barra.includes('82,5') || barra.includes('82.5'), 'la barra no pidió subir: ' + barra.slice(0, 300));
  await paso('barra');

  // Dijeron que sí había más: la tarjeta vuelve a pedir el kilo de más y queda la opción de corregirlo.
  await p.ev(`(async()=>{
    const est = await import('/src/estado.js');
    const e = est.e();
    for (const d of e.rutina) for (const ej of d.ejercicios) if (ej.nombre === 'Elevaciones de pantorrilla') (e.config.topesMaquina ??= {})[ej.id] = 0;
    const sem = est.semanaActual();
    for (const d of e.rutina) for (const ej of d.ejercicios) if (ej.nombre === 'Elevaciones de pantorrilla' && ej.filas[0]) {
      const reg = ((e.semanas[sem] ??= {})[ej.filas[0].id] ??= {});
      reg.peso = '136,5'; reg.unidad = 'kg'; delete reg.reps;
    }
    est.guardar();
  })()`);
  await p.recargar();
  await abrir('Sáb · Pierna B');
  await abrirEj('Elevaciones de pantorrilla');
  await a.dormir(400);
  const pide = await a.texto();
  falla(pide.includes('136'), 'con el tope anulado no pidió subir: ' + pide.slice(0, 300));
  falla(await p.cuantos('[data-t=tope-opcion]') === 1, 'falta «La máquina no tiene más peso»');
  await p.foto('tope-opcion-pc');
  falla(await p.sinDesborde(), 'la opción se sale en el computador');
  await p.pantalla(320, 640, true);
  await a.dormir(300);
  falla(await p.sinDesborde(), 'la opción se sale en el celular');
  await p.foto('tope-opcion-320');
  await p.computador();
  await tocarTexto('La máquina no tiene más peso');
  await a.dormir(500);
  const plan = await a.texto();
  falla(plan.includes('Plan B'), 'no dio el plan B: ' + plan.slice(0, 400));
  falla(plan.includes('1:30'), 'el plan B no bajó el descanso');
  falla(!plan.includes('136'), 'siguió pidiendo 136: ' + plan.slice(0, 300));
  await abrirEj('Elevaciones de pantorrilla');
  const peso = await p.ev(`(()=>{ const h = [...document.querySelectorAll('h3')].find(x => x.textContent.includes('Elevaciones de pantorrilla')); const art = h && h.closest('article'); const el = art && art.querySelector('[aria-label="Peso"]'); return el ? el.value : ''; })()`);
  falla(String(peso).replace(',', '.') === '134', 'el peso del campo quedó en ' + peso);
  await p.foto('tope-plan-b');
  await paso('opcion');
};
