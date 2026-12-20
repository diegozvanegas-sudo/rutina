// 🏋️ Gym de hoy: botón aparte del ＋ (un renglón por ejercicio, «Te quedaban» una vez, lo que no coincide se queda).
//   node .claude/skills/probar-rutina/scripts/probar.mjs tests/e2e/anotar.mjs <carpeta>
import { ayudas } from './ayudas.mjs';

export default async (p) => {
  const a = ayudas(p, 'Anotar'), { paso, falla } = a;
  const hoja = () => p.ev(`[...document.querySelectorAll('[aria-label="Gym de hoy"]')].map(x=>x.innerText).join(' ')`);
  await p.computador();
  await p.ir('hoy');
  await a.esperar('#vista h1');
  if (await a.marcar('📋 Cargar el ejemplo (rutina, hábitos y fútbol)')) {
    await a.tocarTexto('📋 Cargar el ejemplo (rutina, hábitos y fútbol)');
    await a.dormir(500);
  }
  // Jueves y domingo no hay sesión: se trae la de un día cercano, solo en este perfil de prueba
  await p.ev(`(async()=>{
    const est = await import('/src/estado.js');
    const fechas = await import('/src/fechas.js');
    const e = est.e(), hoy = fechas.iso();
    e.dias ??= {};
    const d = (e.dias[hoy] ??= {});
    delete d.descanso;
    if (!est.sesionesDeFecha(hoy).length) {
      const rut = e.rutina.find((x) => x.id !== 'core' && x.diaSemana);
      let delta = rut.diaSemana - fechas.diaSemana(hoy);
      if (delta > 3) delta -= 7; else if (delta < -3) delta += 7;
      const origen = fechas.sumarDias(hoy, delta);
      if (origen !== hoy) { (e.dias[origen] ??= {}).movido = hoy; }
    }
    est.guardar();
  })()`);
  await p.recargar();
  await p.ir('hoy');
  await a.esperar('#boton-gym');
  falla(!(await p.ev(`!!document.querySelector('#anotar-gym-texto')`)), 'el gym sigue dentro de Anotar rápido');
  await p.tocar('#boton-gym');
  await a.esperar('#anotar-gym-texto');
  await paso('hoja');
  const ej = await p.ev(`(async()=>{
    const { gymRapidoDeHoy } = await import('/src/vistas/gym.js');
    const plan = gymRapidoDeHoy();
    const x = plan.ejercicios.find((e) => !e.biserie && e.filas.some((f) => f.unidad !== 's'));
    return { nombre: x.nombre, filas: x.filas.filter((f) => f.unidad !== 's').map((f) => f.id) };
  })()`);
  const largo = 'https://ejemplo.com/enlace-larguisimo-sin-espacios-que-no-puede-salirse-de-la-hoja';
  await a.escribir('#anotar-gym-texto', ej.nombre + ' 40 8 8\nnoexiste ' + largo + ' 10 10');
  await a.dormir(200);
  const visto = await hoja();
  falla(visto.includes(ej.nombre.split(' ')[0]), 'no mostró cómo entendió el renglón: ' + visto.slice(0, 180));
  falla(visto.includes('no está en el día de hoy'), 'el renglón desconocido no avisó');
  await p.ev(`(()=>{const b=[...document.querySelectorAll('[data-t=anotar-gym-rir] button,[data-t=anotar-gym-rir] [role=button]')].find(x=>x.textContent.trim()==='2'); if(!b) return false; b.click(); return true})()`);
  await p.tocar('[data-t=anotar-gym-guardar]');
  await a.dormir(400);
  const regs = await p.ev(`(async()=>{
    const { e, semanaActual } = await import('/src/estado.js');
    const sem = (e().semanas || {})[semanaActual()] || {};
    const ids = ${JSON.stringify(ej.filas)};
    return ids.map((id) => sem[id] || null);
  })()`);
  const reps = regs.map((r) => (r && r.reps) || '').join(' ').trim();
  falla(reps === '8 8', 'no guardó las reps: ' + reps);
  falla(regs.some((r) => r && r.rir === 2), 'no guardó cuántas te quedaban');
  const caja = await p.ev(`document.querySelector('#anotar-gym-texto').value`);
  falla(caja.includes('noexiste') && caja.includes(largo), 'borró el renglón que no coincidía');
  falla(!caja.includes(' 40 '), 'el renglón guardado siguió en la caja');
  await paso('guardado');
  falla(await p.sinDesborde(), 'se sale en el computador');
  await p.pantalla(320, 640, true);
  await a.dormir(300);
  falla(await p.sinDesborde(), 'se sale en el celular chico');
  await paso('celular');
};
