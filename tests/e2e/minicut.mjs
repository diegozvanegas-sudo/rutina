// Recorrido del ⚡ minicut conectado con toda la app: se empieza en Dieta → 🔥 Corte y el Gym baja las series solo (día, resumen,
// Hoy, Progreso), nadie sube de peso y el cardio dice si toca inclinada; las imágenes de la semana y del mes traen sus comidas;
// al terminar, todo vuelve. En PC y a 320 px.
//   node .claude/skills/probar-rutina/scripts/probar.mjs tests/e2e/minicut.mjs <carpeta de capturas>
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ayudas } from './ayudas.mjs';
import { sembrar } from './gym.mjs';
import { iso, sumarDias, lunesDeFecha } from '../../src/fechas.js';

export default async (p) => {
  const a = ayudas(p, 'Minicut'), { paso, falla, tocarTexto } = a;
  const abrirGym = async (dia) => { await p.ir('gym'); await a.esperar('#vista h1'); await a.dormir(400); if (dia) { await tocarTexto(dia); await a.dormir(700); } };
  const sem = await sembrar(p, a, abrirGym), lunes = lunesDeFecha(iso());
  const a320 = async () => { await p.cdp('Emulation.setDeviceMetricsOverride', { width: 320, height: 800, deviceScaleFactor: 2, mobile: true }); await a.dormir(300); };
  const corte = async () => {
    await p.ir('dieta'); await a.esperar('#vista h1');
    const sel = '#vista [data-accion=dieta-pestana][data-p=corte]';
    if (!(await p.ev(`[...document.querySelectorAll(${JSON.stringify(sel)})].some((x) => x.checkVisibility({ visibilityProperty: true }))`))) { await p.tocar('#vista [data-t=pestanas-mas]'); await a.dormir(300); }
    await p.tocar(sel); await a.dormir(300);
  };
  // El plan de la semana: la primera cuenta de la pantalla («12 / 89 series»)
  const planSemana = async () => Number(((await a.texto()).match(/\/ (\d+) series/) || [])[1]);
  const planGuardado = async () => JSON.stringify((await p.estado()).rutina);

  await p.computador();
  await abrirGym('Lun · Empuje + Bíceps');
  const antes = await planSemana(), rutina = await planGuardado();
  falla(antes > 0, 'no leí las series de la semana');

  // Empezar hoy; para no depender del día en que corre la prueba, el inicio pasa al lunes
  await corte();
  await p.tocar('#vista [data-t=mini-empezar]');
  await p.tocar('#vista [data-t=mini-si]');
  await a.dormir(400);
  await p.ev(`(()=>{const k=Object.keys(localStorage).find(k=>k.startsWith('rutina_v1')),s=JSON.parse(localStorage[k]);Object.assign(s.dieta.corte,{inicio:${JSON.stringify(lunes)},fin:${JSON.stringify(sumarDias(lunes, 21))}});localStorage[k]=JSON.stringify(s)})()`);
  await p.recargar();

  // 🏋️ Gym: menos series en el día, con la marca ⚡; nada sube y la rutina guardada es la misma
  await abrirGym('Lun · Empuje + Bíceps');
  const ahora = await planSemana();
  falla(ahora < antes && ahora > antes / 2, 'la semana no bajó las series: ' + antes + ' → ' + ahora);
  falla(await p.cuantos('#vista [data-t=series-mini]') > 0, 'no salen las series del minicut en las filas');
  falla(await planGuardado() === rutina, 'el minicut cambió la rutina guardada');
  falla(await p.cuantos('#vista [data-t=toca-subir]') === 0, 'en el minicut sigue pidiendo subir de peso');
  falla(await p.cuantos('#vista [data-t=gym-mini]') === 1, 'no salió la fila del minicut');
  await p.tocar('#vista [data-t=gym-mini] button');
  falla((await p.leer('#vista [data-t=gym-mini]')).includes('de 4 a 3'), 'la fila no explica las series');
  await paso('gym-dia');
  await a320();
  falla(await p.sinDesborde(), 'el Gym en minicut se sale a 320 px');
  await p.ev(`document.querySelector('#vista [data-t=gym-mini]').scrollIntoView({block:'start'});scrollBy(0,-90)`);
  await p.foto('minicut-gym-320');
  await p.ev(`document.querySelector('#vista [data-t=series-mini]').scrollIntoView({block:'center'})`);
  await a.dormir(300);
  await p.foto('minicut-gym-fila-320');
  // 🚶 Cardio: algún día de la semana dice inclinada y los minutos
  await p.computador();
  const dias = await p.ev(`[...document.querySelectorAll('#vista [data-accion=ir-dia]')].map(x=>x.dataset.dia).filter(x=>x&&!['resumen','plan12','casa','core'].includes(x))`);
  let con = 0;
  for (const d of [...new Set(dias)]) {
    await p.tocar('#vista [data-accion=ir-dia][data-dia="' + d + '"]'); await a.dormir(400);
    if (!(await p.cuantos('#vista [data-t=cardio-mini]'))) await p.ev(`[...document.querySelectorAll('#vista button')].find(b=>b.textContent.includes('🏃')&&b.getAttribute('aria-expanded')==='false')?.click()`);
    await a.dormir(250);
    const t = await p.leer('#vista [data-t=cardio-mini]').catch(() => '') || '';
    if (/toca inclinada: \d/.test(t)) { con++; if (con === 1) { await p.ev(`document.querySelector('#vista [data-t=cardio-mini]').scrollIntoView({block:'center'})`); await p.foto('minicut-cardio'); } }
  }
  falla(con === 3, 'la inclinada no sale en 3 días del Gym: ' + con);
  await abrirGym('📊 Resumen');
  falla(!/Súmalas|suma \d+ serie/.test(await a.texto()), 'en el minicut el resumen manda sumar series');
  await paso('gym-resumen');
  await p.foto('minicut-resumen');
  // 🏠 Hoy cuenta las mismas series que el Gym (si hoy hay entreno)
  await p.ir('hoy'); await a.esperar('#vista h1, #vista section'); await a.dormir(400);
  const enHoy = Number(((await a.texto()).match(/ejercicios? · \d+\/(\d+) series/) || [])[1]);
  if (enHoy) {
    await p.tocar('#vista [data-accion=ir-dia]'); await a.dormir(700);
    // La última cuenta es la del día abierto; la primera es la de toda la semana
    const delDia = Number([...(await a.texto()).matchAll(/\d+ \/ (\d+) series(?! esta semana)/g)].pop()?.[1]);
    falla(delDia === enHoy, 'Hoy dice ' + enHoy + ' series y el Gym ' + delDia);
  }
  await abrirGym('📊 Resumen');
  // La semana pasada sigue con sus series completas
  await p.poner('[aria-label=Semana]', String(sem - 1));
  await a.dormir(400);
  falla(await p.cuantos('#vista [data-t=gym-mini]') === 0, 'la semana pasada sale como minicut');

  // 🖼️ Las comidas de la semana y del mes: cada una con su vista previa
  await p.ev(`window.__toBlob ??= HTMLCanvasElement.prototype.toBlob; HTMLCanvasElement.prototype.toBlob=function(...x){window.__imagen=this.toDataURL('image/png');window.__tam=[this.width,this.height];return window.__toBlob.apply(this,x)}`);
  await p.ir('dieta'); await a.esperar('#vista [data-accion=dieta-imagen-dias]');
  for (const modo of ['semana', 'mes']) {
    await p.tocar('#vista [data-accion=dieta-imagen-dias][data-modo=' + modo + ']');
    await a.esperar('[data-t=vista-previa] img');
    const [w, h] = await p.ev('window.__tam');
    falla(w === 1080 && h > 1500 && w * h < 16e6, 'la imagen de ' + modo + ' mide ' + w + '×' + h); // el iPhone no pinta más de 16 millones de puntos
    if (process.argv[3]) writeFileSync(join(process.argv[3], 'comidas-' + modo + '.png'), Buffer.from((await p.ev('window.__imagen')).split(',')[1], 'base64'));
    await p.foto('minicut-previa-' + modo);
    await tocarTexto('Cerrar', '[data-t=vista-previa] button', false);
    await a.dormir(400);
  }
  await a320();
  await p.ev(`document.querySelector('#vista [data-accion=dieta-imagen-dias]').scrollIntoView({block:'center'})`);
  falla(await p.sinDesborde(), 'Dieta → Hoy se sale a 320 px');
  await p.foto('minicut-botones-320');
  await p.computador();

  // Terminar: el Gym vuelve a sus series
  await corte();
  await p.tocar('#vista [data-t=corte-terminar]');
  await p.tocar('#vista [data-t=corte-terminar-si]');
  await a.dormir(400);
  const minis = (await p.estado()).dieta.minis;
  falla(iso() === lunes ? !minis : minis.length === 1 && minis[0].inicio === lunes && minis[0].fin === iso(), 'no quedó anotado qué días fueron de minicut: ' + JSON.stringify(minis));
  await p.ev(`(()=>{const k=Object.keys(localStorage).find(k=>k.startsWith('rutina_v1')),s=JSON.parse(localStorage[k]);delete s.dieta.minis;localStorage[k]=JSON.stringify(s)})()`);
  await p.recargar();
  await abrirGym('Lun · Empuje + Bíceps');
  falla(await planSemana() === antes && await p.cuantos('#vista [data-t=series-mini]') === 0, 'al terminar no volvieron las series');
  await paso('terminado');
};
