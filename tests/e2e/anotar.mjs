// 🏋️ Gym de hoy: botón aparte. Casillas de peso y de cada serie. «Te quedaban» por serie.
//   node .claude/skills/probar-rutina/scripts/probar.mjs tests/e2e/anotar.mjs <carpeta>
import { ayudas } from './ayudas.mjs';

export default async (p) => {
  const a = ayudas(p, 'Anotar'), { paso, falla } = a;
  const hoja = () => p.ev(`[...document.querySelectorAll('[aria-label="Gym de hoy"]')].map(x=>x.innerText).join(' ')`);
  const largo = 'https://ejemplo.com/enlace-larguisimo-sin-espacios-que-no-puede-salirse-de-la-hoja';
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
  falla((await p.cuantos('[data-t=anotar-gym]')) === 0, 'la hoja del gym está abierta antes de tocarlo');
  falla(!(await p.ev(`!!document.querySelector('#anotar-gym-texto')`)), 'sigue la caja de texto');
  const ej = await p.ev(`(async()=>{
    const { e, guardar, semanaActual } = await import('/src/estado.js');
    const { gymRapidoDeHoy } = await import('/src/vistas/gym.js');
    const plan = gymRapidoDeHoy();
    const x = plan.ejercicios.find((z) => !z.biserie && !z.corporal && z.filas.some((f) => f.unidad !== 's' && (f.series || 1) >= 2));
    const fila = x.filas.find((f) => f.unidad !== 's' && (f.series || 1) >= 2);
    const otro = plan.ejercicios.find((z) => z.id !== x.id && !z.biserie && !z.corporal && z.filas.some((f) => f.unidad !== 's'));
    const real = e().rutina.flatMap((d) => d.ejercicios).find((z) => z.id === otro.id);
    real.nombre = ${JSON.stringify(largo)};
    const otraId = otro.filas.find((f) => f.unidad !== 's').id;
    const previa = ((e().semanas ??= {})[semanaActual() - 1] ??= {});
    previa[fila.id] = { ...(previa[fila.id] || {}), reps: '8 8', peso: '50', unidad: 'kg' };
    const iguales = e().rutina.flatMap((d) => d.ejercicios).filter((z) => z.nombre === real.nombre);
    for (const w of Object.values(e().semanas)) for (const z of iguales) for (const f of z.filas) delete w[f.id];
    previa[otraId] = { peso: '5', unidad: 'discos', reps: '8' };
    ((e().semanas[semanaActual()] ??= {})[otraId] = { peso: '5', unidad: 'kg' });
    guardar();
    return { nombre: x.nombre, fila: fila.id, otra: otraId, series: Math.min(8, fila.series || 1) };
  })()`);
  await p.tocar('#boton-gym');
  await a.esperar('[data-t=anotar-gym]');
  await paso('hoja');
  falla(!(await p.ev(`!!document.querySelector('#anotar-gym-texto')`)), 'la hoja sigue siendo una caja de texto');
  const abierto = await hoja();
  falla(abierto.includes(ej.nombre.split(' ')[0]), 'no mostró el ejercicio: ' + abierto.slice(0, 180));
  falla(abierto.includes(largo), 'no mostró el nombre largo');
  const sel = (aria) => '[data-fila="' + ej.fila + '"] input[aria-label^="' + aria + '"]';
  const orden = await p.ev(`(() => { const fila = document.querySelector('[data-fila=' + JSON.stringify(${JSON.stringify(ej.fila)}) + ']'); if (!fila) return ''; const ins = [...fila.querySelectorAll('input')].map((el) => el.getAttribute('aria-label') || ''); return ins.findIndex((t) => t.startsWith('Reps serie')) + ',' + ins.findIndex((t) => t.startsWith('Peso de')); })()`);
  falla(/^\d+,\d+$/.test(String(orden)) && Number(String(orden).split(',')[0]) < Number(String(orden).split(',')[1]), 'las reps no quedan delante del peso: ' + orden);
  const pesoAntes = await a.valor(sel('Peso de'));
  falla(pesoAntes != null && String(pesoAntes).trim() !== '', 'el peso de la última vez no vino puesto: ' + pesoAntes);
  let pasado = '';
  for (let i = 0; i < 20 && !String(pasado).trim(); i++) {
    pasado = await p.ev(`(async()=>{ const { e, semanaActual } = await import('/src/estado.js'); const sem = (e().semanas || {})[semanaActual()] || {}; return (sem[${JSON.stringify(ej.fila)}] || {}).peso || ''; })()`);
    if (!String(pasado).trim()) await a.dormir(100);
  }
  falla(String(pasado).replace(',', '.') === String(pesoAntes).replace(',', '.'), 'el peso no pasó al día: hoja ' + pesoAntes + ' día ' + pasado);
  const selOtra = '[data-fila="' + ej.otra + '"] input[aria-label^="Peso de"]';
  const selUnidad = '[data-fila="' + ej.otra + '"] select[aria-label^="Unidad de"]';
  const unidadGuardada = async () => p.ev(`(async()=>{ const { e, semanaActual } = await import('/src/estado.js'); const sem = (e().semanas || {})[semanaActual()] || {}; return (sem[${JSON.stringify(ej.otra)}] || {}).unidad || ''; })()`);
  let uHoja = '';
  for (let i = 0; i < 20 && uHoja !== 'discos'; i++) { uHoja = await a.valor(selUnidad); if (uHoja !== 'discos') await a.dormir(100); }
  falla(uHoja === 'discos', 'la fila en discos salió en ' + uHoja);
  let uDia = '';
  for (let i = 0; i < 20 && uDia !== 'discos'; i++) { uDia = await unidadGuardada(); if (uDia !== 'discos') await a.dormir(100); }
  falla(uDia === 'discos', 'el día se quedó en kg: ' + uDia);
  await a.escribir(selOtra, '33');
  await p.tocar('[aria-label="Gym de hoy"] button[aria-label="Cerrar"]');
  await a.dormir(400);
  falla((await p.cuantos('[data-t=anotar-gym]')) === 0, 'la hoja no se cerró');
  await p.tocar('#boton-gym');
  await a.esperar('[data-fila="' + ej.otra + '"]');
  const otraVez = await a.valor(selOtra);
  await p.ev(`document.querySelector(${JSON.stringify(selOtra)})?.scrollIntoView({block:'center'})`);
  await p.foto('gym-reabierto');
  falla(String(otraVez).replace(',', '.') === '33', 'al cerrar y abrir el peso no siguió: ' + otraVez);
  falla((await a.valor(selUnidad)) === 'discos', 'al cerrar y abrir la unidad no siguió en discos');
  await p.poner(selUnidad, 'kg');
  await a.dormir(300);
  falla((await unidadGuardada()) === 'kg', 'no guardó el cambio a kg');
  await p.tocar('[aria-label="Gym de hoy"] button[aria-label="Cerrar"]');
  await a.dormir(400);
  await p.tocar('#boton-gym');
  await a.esperar(selUnidad);
  falla((await a.valor(selUnidad)) === 'kg', 'al elegir kg, al cerrar y abrir volvió a discos');
  await a.escribir(sel('Peso de'), '40');
  await a.escribir(sel('Reps serie 1'), '8');
  await a.escribir(sel('Reps serie 2'), '8');
  await a.dormir(200);
  const eligio = await p.ev(`(()=>{
    const caja = document.querySelector('[data-fila="${ej.fila}"]');
    const grupos = [...caja.querySelectorAll('[data-t=anotar-gym-rir]')];
    if (grupos.length < 2) return 'grupos=' + grupos.length;
    for (const g of grupos) {
      const b = [...g.querySelectorAll('button,[role=button]')].find((x) => x.textContent.trim() === '2');
      if (!b) return 'sin 2';
      b.click();
    }
    return 'ok';
  })()`);
  falla(eligio === 'ok', 'no salió una reserva por serie: ' + eligio);
  const seSale = async () => {
    const mal = await p.ev(`(()=>{
      const tope = innerWidth + 1;
      return [...document.querySelectorAll('[data-t=anotar-gym-ej], [aria-label="Gym de hoy"]')].filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && (r.right > tope || r.left < -1);
      }).length;
    })()`);
    return (await p.sinDesborde()) && mal === 0;
  };
  falla(await seSale(), 'se sale en el computador');
  await p.tocar('[data-t=anotar-gym-guardar]');
  await a.dormir(500);
  falla((await p.cuantos('[aria-label="Gym de hoy"]')) > 0, 'se cerró la hoja y quedaban ejercicios');
  // Guardadas 2 series: si el plan pide más, la fila sigue con ✓ 2 de N y solo las casillas que faltan; si no, sin casillas
  const tras = await p.ev(`(()=>{
    const caja = document.querySelector('[data-fila="${ej.fila}"]');
    if (!caja) return { hay: false };
    return { hay: true, hechas: (caja.querySelector('[data-t=anotar-gym-hechas], [data-t=anotar-gym-completa]') || {}).textContent || '', vacias: [...caja.querySelectorAll('input[aria-label^="Reps serie"]')].filter((x) => !x.value).length };
  })()`);
  if (tras.hay) {
    falla(tras.hechas.includes('2 de ' + ej.series), 'la fila guardada no dice las series hechas: ' + JSON.stringify(tras));
    falla(tras.vacias === Math.max(0, ej.series - 2), 'no quedaron solo las casillas que faltan: ' + JSON.stringify(tras));
  } else falla(ej.series <= 2, 'el ejercicio a medias se fue de la hoja');
  falla((await hoja()).includes(largo), 'se fue el nombre largo');
  const regs = await p.ev(`(async()=>{
    const { e, semanaActual } = await import('/src/estado.js');
    const sem = (e().semanas || {})[semanaActual()] || {};
    return sem[${JSON.stringify(ej.fila)}] || null;
  })()`);
  falla(regs && String(regs.reps).trim() === '8 8', 'no guardó las reps: ' + JSON.stringify(regs && regs.reps));
  falla(String(regs.peso).replace(',', '.') === '40', 'no guardó el peso: ' + JSON.stringify(regs.peso));
  falla(regs.rir === 2 && Array.isArray(regs.rirs) && regs.rirs.length === 2 && regs.rirs.every((x) => x === 2), 'la reserva no quedó en cada serie: ' + JSON.stringify(regs.rirs));
  await paso('guardado');
  await p.pantalla(320, 640, true);
  await a.dormir(300);
  await p.foto('gym-cajas');
  falla(await seSale(), 'se sale en el celular chico');
  await paso('celular');
  // Fila completa: una sola línea ✓ con «＋ Otra con el peso», sin casillas sueltas
  if (ej.series > 2) {
    const falta = ej.series - 2;
    for (let i = 0; i < falta; i++) await a.escribir(sel('Reps serie ' + (3 + i)), '8');
    await a.dormir(200);
    await p.ev(`(()=>{ for (const g of document.querySelectorAll('[data-fila="${ej.fila}"] [data-t=anotar-gym-rir]')) { const b = [...g.querySelectorAll('button,[role=button]')].find((x) => x.textContent.trim() === '2'); if (b) b.click(); } })()`);
    await a.dormir(200);
    await p.tocar('[data-t=anotar-gym-guardar]');
    await a.dormir(500);
  }
  const completa = await p.ev(`(()=>{ const caja = document.querySelector('[data-fila="${ej.fila}"]'); if (!caja) return { hay: false }; return { hay: true, linea: !!caja.querySelector('[data-t=anotar-gym-completa]'), cajas: caja.querySelectorAll('input[aria-label^="Reps serie"]').length, peso: caja.querySelectorAll('input[aria-label^="Peso de"]').length }; })()`);
  if (completa.hay) {
    falla(completa.linea && completa.cajas === 0 && completa.peso === 0, 'la fila completa dejó cosas sueltas: ' + JSON.stringify(completa));
    await p.tocar('[data-fila="' + ej.fila + '"] [data-t=anotar-gym-completa] button');
    await a.dormir(200);
    falla((await p.cuantos(sel('Reps serie'))) === 1, '«＋ Otra» no abrió una casilla');
    await p.foto('gym-completa');
  }
  // Espera a que 🏋️ se pueda tocar (hasta 6 s): en GitHub, más lento, la hoja o la casilla enfocada lo tapaban más de 300 ms
  const libre = async () => {
    for (let i = 0; i < 60; i++) {
      if (await p.ev(`(()=>{const c=document.activeElement;if(c&&c!==document.body)c.blur();const b=document.querySelector('#boton-gym');if(!b)return false;const r=b.getBoundingClientRect();return r.width>0&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()`)) return;
      await a.dormir(100);
    }
  };
  // Abre la hoja: el día pone el cursor en la casilla de reps al terminar de pintarse y eso esconde 🏋️. En un equipo lento llega
  // después de mirar que estaba libre, así que se libera y se toca otra vez (hasta 5); si nunca se puede tocar, falla igual
  const abrirHoja = async () => {
    for (let i = 1; ; i++) {
      await libre();
      try { await p.tocar('#boton-gym'); break; } catch (err) { if (i >= 5 || !String(err.message).includes('Está tapado')) throw err; }
    }
    await a.esperar('[data-t=anotar-gym]');
  };
  // Abrir el día cierra la hoja (en #gym, ir-dia solo repintaba y la hoja tapaba el día)
  await p.ir('gym');
  await a.dormir(300);
  await abrirHoja();
  await p.tocar('[data-t=anotar-gym-dia]');
  await a.dormir(500);
  falla((await p.cuantos('[data-t=anotar-gym]')) === 0, '«Abrir el día» no cerró la hoja');
  await paso('abrir-dia');
  // ▶ Empezar el entreno desde la hoja arranca el contador
  // El día enfoca la casilla de reps y, con una casilla enfocada en el celular, los botones redondos se esconden
  await abrirHoja();
  if (await p.cuantos('[data-t=anotar-gym-empezar]')) {
    await p.tocar('[data-t=anotar-gym-empezar]');
    await a.dormir(300);
    const x = await p.ev(`(async()=>{ const { e } = await import('/src/estado.js'); const { iso } = await import('/src/fechas.js'); return ((e().dias || {})[iso()] || {}).entreno || null; })()`);
    falla(!!(x && x.inicio), 'el ▶ no arrancó el contador');
    falla((await p.cuantos('[data-t=anotar-gym-reloj]')) > 0, 'no dice que el entreno está en marcha');
  }
  await p.tocar('[aria-label="Gym de hoy"] button[aria-label="Cerrar"]');
  await a.dormir(400);
  // ＋ Anotar: «📋 Lo de cada día» plegado y los km de la moto
  await p.ev(`window.dispatchEvent(new CustomEvent('rutina:anotar'))`);
  await a.esperar('[data-t=anotar-dia]');
  falla(!(await p.ev(`!!document.querySelector('[aria-label="Anotar rápido"] [aria-label="Peso de hoy"]')`)), 'el peso no quedó dentro del desplegable');
  await p.ev(`document.activeElement && document.activeElement.blur(); document.querySelector('[data-t=anotar-dia]').scrollIntoView({block:'center'})`);
  await a.dormir(200);
  await p.tocar('[data-t=anotar-dia]');
  await a.dormir(300);
  const dentro = await p.ev(`[...document.querySelectorAll('[aria-label="Anotar rápido"]')].map(x=>x.innerText).join(' ')`);
  falla(dentro.includes('Sueño') && dentro.includes('Ánimo') && dentro.includes('Molestias'), 'faltan cosas en el desplegable: ' + dentro.slice(0, 200));
  if (await p.cuantos('[data-t=anotar-km]')) {
    await a.escribir('[data-t=anotar-km]', '12345');
    await a.dormir(200);
    await p.tocar('[data-t=anotar-tanqueo]');
    await a.dormir(300);
    const km = await p.ev(`(async()=>{ const { e } = await import('/src/estado.js'); const v = (e().recordatorios.vehiculos || [])[0]; return v ? (v.km.at(-1) || {}).km : null; })()`);
    falla(km === 12345, 'no guardó los km: ' + km);
  }
  await p.foto('anotar-dia');
  falla(await p.sinDesborde(), 'Anotar se sale en el celular chico');
  await paso('anotar-dia');
};
