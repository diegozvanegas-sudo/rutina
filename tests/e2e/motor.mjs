// Recorrido del 🧠 motor (src/motor.js + src/motor-equipo.js) en 📈 Progreso: con poco sueño y el codo que molesta seguido
// saca esas decisiones, ↻ Recalcular guarda e().motor, el interruptor de este equipo pasa a «completo» y se ve en el celular.
//   node .claude/skills/probar-rutina/scripts/probar.mjs tests/e2e/motor.mjs <carpeta de capturas>
import { ayudas } from './ayudas.mjs';
import { iso, sumarDias } from '../../src/fechas.js';

export default async (p) => {
  const a = ayudas(p, 'Motor'), { paso, falla, tocarTexto } = a;
  const hoy = iso();
  // 5 noches de 5,5 h y dos molestias en Press francés (codo) en los últimos días
  await p.ev(`(()=>{
    const k=Object.keys(localStorage).find(k=>k.startsWith('rutina_v1')), s=JSON.parse(localStorage[k]);
    const d=(f)=>(s.dias[f] ??= {});
    ${JSON.stringify([0, 1, 2, 3, 4].map((i) => sumarDias(hoy, -i)))}.forEach((f)=>{d(f).sueno={acoste:'00:30',levante:'06:00'}});
    d(${JSON.stringify(sumarDias(hoy, -1))}).molestias={'Press francés':2}; d(${JSON.stringify(sumarDias(hoy, -1))}).molestiaZona={'Press francés':'codo'};
    d(${JSON.stringify(sumarDias(hoy, -3))}).molestias={'Press francés':1}; d(${JSON.stringify(sumarDias(hoy, -3))}).molestiaZona={'Press francés':'codo'};
    delete s.motor; localStorage[k]=JSON.stringify(s); localStorage.removeItem('rutina.motor')})()`);
  await p.recargar();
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
