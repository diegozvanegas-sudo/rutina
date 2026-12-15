// Recorrido del 🧠 motor (src/motor.js + src/motor-equipo.js) en 📈 Progreso: con poco sueño y el codo que molesta seguido
// saca esas decisiones, ↻ Recalcular guarda e().motor, el interruptor de este equipo pasa a «completo» y se ve en el celular.
//   node .claude/skills/probar-rutina/scripts/probar.mjs tests/e2e/motor.mjs <carpeta de capturas>
import { ayudas } from './ayudas.mjs';
import { iso, sumarDias } from '../../src/fechas.js';

export default async (p) => {
  const a = ayudas(p, 'Motor'), { paso, falla, tocarTexto } = a;
  const hoy = iso();
  // 5 noches de 5,5 h y dos molestias en Press francés (codo) en los últimos días. Si la app guardaba justo en ese
  // momento, pisaba lo sembrado (pasó en GitHub, máquina lenta): se comprueba después de recargar y se repite
  const sembrar = async () => {
    await p.ev(`(()=>{
      const k=Object.keys(localStorage).find(k=>k.startsWith('rutina_v1')), s=JSON.parse(localStorage[k]);
      const d=(f)=>(s.dias[f] ??= {});
      ${JSON.stringify([0, 1, 2, 3, 4].map((i) => sumarDias(hoy, -i)))}.forEach((f)=>{d(f).sueno={acoste:'00:30',levante:'06:00'}});
      d(${JSON.stringify(sumarDias(hoy, -1))}).molestias={'Press francés':2}; d(${JSON.stringify(sumarDias(hoy, -1))}).molestiaZona={'Press francés':'codo'};
      d(${JSON.stringify(sumarDias(hoy, -3))}).molestias={'Press francés':1}; d(${JSON.stringify(sumarDias(hoy, -3))}).molestiaZona={'Press francés':'codo'};
      delete s.motor; localStorage[k]=JSON.stringify(s); localStorage.removeItem('rutina.motor')})()`);
    await p.recargar();
  };
  for (let k = 0; k < 3; k++) {
    await sembrar();
    await a.dormir(300);
    const s0 = await p.ev(`(()=>{const k=Object.keys(localStorage).find(k=>k.startsWith('rutina_v1'));return !!JSON.parse(localStorage[k]).dias[${JSON.stringify(hoy)}]?.sueno})()`);
    if (s0) break;
  }
  await p.computador();
  await p.ir('progreso');
  await a.esperar('#vista [data-t=motor]');
  await a.dormir(500);

  // ↻ Recalcular (dentro de ⚙️ Motor de este equipo)
  await tocarTexto('⚙️ Motor de este equipo');
  await a.dormir(400);
  await p.tocar('#vista [data-t=motor-calcular]');
  await a.dormir(800);
  const m = (await p.estado()).motor;
  falla(m && m.fecha === hoy && m.nivel === 'ligero', 'no guardó el cálculo ligero: ' + JSON.stringify(m && { f: m.fecha, n: m.nivel }));
  const ids = (m.decisiones || []).map((d) => d.id);
  falla(ids.includes('sueno'), 'no salió dormir más: ' + ids);
  falla(ids.includes('cuidar-codo'), 'no salió cuidar el codo: ' + ids);
  const txt = await p.ev(`document.querySelector('#vista [data-t=motor]').textContent`);
  falla(txt.includes('Duerme más') && txt.includes('Cuida el codo'), 'la tarjeta no muestra las decisiones');
  falla(txt.includes('ligero'), 'no dice que es ligero');
  falla(await p.cuantos('#vista [data-t=motor-decisiones] li') <= 3, 'muestra más de 3 decisiones a la vista');
  await p.foto('motor-pc');
  await paso('recalcular');

  // 🧪 Recomendaciones: ✓ Lo hago (dormir), ⏰ En 7 días (codo) y, a los 14 días, si funcionó
  const recos = async () => (await p.estado()).recomendaciones || [];
  const rec = async (tipo) => (await recos()).find((r) => r.tipo === tipo);
  falla((await rec('sueno'))?.estado === 'nueva' && (await rec('cuidar-codo'))?.estado === 'nueva', 'no creó las recomendaciones: ' + JSON.stringify(await recos()));
  falla(!(await rec('fase')), 'la fase no es una recomendación');
  const idS = (await rec('sueno')).id, idC = (await rec('cuidar-codo')).id;
  await p.ev(`document.querySelector('#vista [data-t=reco][data-id="${idS}"]').scrollIntoView({block:'center'})`);
  await p.tocar(`#vista [data-t=reco][data-id="${idS}"] [role=button]:nth-of-type(1)`);
  await a.dormir(500);
  const s1 = await rec('sueno');
  falla(s1.estado === 'aplicada' && s1.antes === 5.5 && s1.revisarEl > hoy, 'no quedó aplicada con la cifra de hoy: ' + JSON.stringify(s1));
  falla(await p.cuantos('#vista [data-t=reco-aplicada]') === 1, 'no dice que lo estás haciendo');
  await p.tocar(`#vista [data-t=reco][data-id="${idC}"] [role=button]:nth-of-type(2)`);
  await a.dormir(500);
  falla((await rec('cuidar-codo')).estado === 'pospuesta', 'no se pospuso');
  falla(!(await p.ev(`document.querySelector('#vista [data-t=motor-decisiones]').textContent`)).includes('Cuida el codo'), 'la pospuesta sigue a la vista');
  // Pasan 14 días: la fecha de revisar queda en el pasado y la de antes era 4 h (hoy 5,5) → funcionó
  await p.ev(`(()=>{const k=Object.keys(localStorage).find(k=>k.startsWith('rutina_v1')), s=JSON.parse(localStorage[k]); const r=s.recomendaciones.find(x=>x.tipo==='sueno'); r.revisarEl=${JSON.stringify(sumarDias(hoy, -1))}; r.antes=4; localStorage[k]=JSON.stringify(s)})()`);
  await p.recargar();
  await p.ir('progreso');
  await a.esperar('#vista [data-t=motor]');
  await tocarTexto('⚙️ Motor de este equipo');
  await a.dormir(300);
  await p.tocar('#vista [data-t=motor-calcular]');
  await a.dormir(800);
  const s2 = await rec('sueno');
  falla(s2.estado === 'evaluada' && s2.resultado === 'funciono', 'no evaluó: ' + JSON.stringify(s2));
  await tocarTexto('🧪 Lo que probaste (1) · ✅ 1 de 1');
  await a.dormir(400);
  falla((await p.ev(`document.querySelector('#vista [data-t=probadas]').textContent`)).includes('Funcionó'), 'no muestra que funcionó');
  falla((await p.estado()).motor.decisiones.length > 0, 'sin decisiones');
  await p.foto('motor-recos-pc');
  await paso('recomendaciones');
  // Recalcular otra vez para dejar el motor como antes del interruptor
  await p.tocar('#vista [data-t=motor-calcular]');
  await a.dormir(500);

  // Interruptor: prendido → cálculo completo y queda en este equipo
  await p.tocar('#vista [data-cambio=motor-prender]');
  await a.dormir(800);
  falla(await p.ev(`localStorage.getItem('rutina.motor')`) === '1', 'el interruptor no quedó prendido');
  falla((await p.estado()).motor.nivel === 'completo', 'prendido no calculó completo');
  falla((await p.ev(`document.querySelector('#vista [data-t=motor-cuando]').textContent`)).includes('completo'), 'no dice completo');
  await paso('prender');

  // Después de recargar sigue prendido
  await p.recargar();
  await p.ir('progreso');
  await a.esperar('#vista [data-t=motor]');
  await tocarTexto('⚙️ Motor de este equipo');
  await a.dormir(400);
  falla(await p.ev(`document.querySelector('#vista [data-cambio=motor-prender]').checked`) === true, 'tras recargar se apagó');

  // Celular
  await p.celular();
  await a.dormir(500);
  falla(await p.sinDesborde(), 'la tarjeta del motor se desborda en el celular');
  await p.foto('motor-cel');
  await p.tocar('#vista [data-cambio=motor-prender]');
  await a.dormir(500);
  falla(await p.ev(`localStorage.getItem('rutina.motor')`) === '0', 'no se apagó');
  await p.computador();
  await paso('celular y apagar');
  console.log('✓ Motor');
};
