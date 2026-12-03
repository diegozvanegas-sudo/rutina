// Recorrido del 📊 tablero del deportista (src/tablero.js) arriba de 📈 Progreso: 6 fichas con cifra, estado y mini
// gráfico; con datos sembrados (peso, sueño, series) salen las líneas; los indicadores de siempre quedan plegados.
//   node .claude/skills/probar-rutina/scripts/probar.mjs tests/e2e/tablero.mjs <carpeta de capturas>
import { ayudas } from './ayudas.mjs';
import { sembrar } from './gym.mjs';
import { iso, sumarDias } from '../../src/fechas.js';

export default async (p) => {
  const a = ayudas(p, 'Tablero'), { paso, falla, tocarTexto } = a;
  const abrirGym = async (dia) => { await p.ir('gym'); await a.esperar('#vista h1'); await a.dormir(400); if (dia) { await tocarTexto(dia); await a.dormir(700); } };
  await sembrar(p, a, abrirGym);
  const hoy = iso(), fechas = Array.from({ length: 50 }, (_, i) => sumarDias(hoy, -i));
  await p.ev(`(()=>{
    const k=Object.keys(localStorage).find(k=>k.startsWith('rutina_v1')), s=JSON.parse(localStorage[k]);
    ${JSON.stringify(fechas)}.forEach((f,i)=>{const d=(s.dias[f] ??= {}); d.peso=78+i*0.03; d.sueno={acoste:'23:00',levante:'06:30'}; d.metas={...(d.metas||{}),pasos:8500}});
    localStorage[k]=JSON.stringify(s)})()`);
  await p.recargar();
  await p.computador();
  await p.ir('progreso');
  await a.esperar('#vista [data-t=tablero]');
  await a.dormir(500);

  falla(await p.cuantos('#vista [data-t=tablero-ficha]') === 6, 'no hay 6 fichas');
  const ficha = (id) => p.ev(`(()=>{const x=document.querySelector('#vista [data-t=tablero-ficha][data-id=${id}]'); return x ? { t: x.textContent, estado: x.dataset.estado, linea: !!x.querySelector('svg polyline') } : null})()`);
  const cuerpo = await ficha('cuerpo');
  falla(cuerpo.t.includes('kg') && cuerpo.linea, 'Cuerpo sin peso o sin línea: ' + JSON.stringify(cuerpo));
  const rec = await ficha('recuperacion');
  falla(rec.t.includes('7,5 h') && rec.linea, 'Recuperación sin sueño: ' + JSON.stringify(rec));
  const act = await ficha('actividad');
  falla(act.t.includes('8.500 pasos') && act.estado === 'bien', 'Actividad: ' + JSON.stringify(act));
  const ent = await ficha('entreno');
  falla(ent.estado !== 'sin-dato' && ent.linea, 'Entreno sin series: ' + JSON.stringify(ent));
  falla(await p.cuantos('#vista [data-t=tablero] [aria-label^="Estado: "]') === 6, 'falta el ícono de estado');
  // Los indicadores de siempre siguen, plegados
  const racha = () => p.ev(`[...document.querySelectorAll('#vista a')].some((x)=>x.textContent.includes('Racha mañana') && x.checkVisibility({visibilityProperty:true}))`);
  falla(!(await racha()), 'los indicadores de siempre no están plegados');
  await tocarTexto('📊 Más indicadores (puntaje, racha, ahorro)');
  await a.dormir(400);
  falla(await racha(), 'al abrir no salen los indicadores');
  await p.foto('tablero-pc');
  await paso('tablero con datos');

  // Tocar una ficha lleva a su sección
  await p.tocar('#vista [data-t=tablero-ficha][data-id=cuerpo]');
  await a.dormir(600);
  falla((await p.ev('location.hash')).startsWith('#dieta'), 'la ficha de Cuerpo no lleva a Dieta: ' + (await p.ev('location.hash')));

  await p.celular();
  await p.ir('progreso');
  await a.esperar('#vista [data-t=tablero]');
  await a.dormir(500);
  falla(await p.sinDesborde(), 'el tablero se desborda en el celular');
  await p.foto('tablero-cel');
  await p.computador();
  await paso('celular');
  console.log('✓ Tablero');
};
