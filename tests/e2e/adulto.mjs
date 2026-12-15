// Recorrido de 🧭 Vida adulta con clics reales: abrir desde el menú, marcar una tarea del día y desmarcarla, cambiar de tema,
// abrir el enlace de una subsección (#adulto/compras), pasar los básicos a la lista del mercado y la rutina a Recordatorios.
//   node .claude/skills/probar-rutina/scripts/probar.mjs tests/e2e/adulto.mjs <carpeta de capturas>
import { ayudas } from './ayudas.mjs';

export default async (p) => {
  const a = ayudas(p, 'Vida adulta'), { paso, falla } = a;
  const marcas = async () => ((((await p.estado()) || {}).adulto || {}).marcas) || {};
  await p.computador();
  await p.ir('adulto');
  await a.esperar('#vista h1');
  falla(await p.cuantos('#vista [data-t=tema]') === 8, 'no salen los 8 temas');
  await paso('inicio');

  // Marcar y desmarcar «Hacer la cama» (se guarda con la fecha de hoy)
  await p.tocar('#vista [data-t=item][data-id=hd0]');
  falla(Object.entries(await marcas()).some(([k, v]) => k.startsWith('hd@') && v.hd0), 'no marcó la tarea');
  falla((await p.leer('#vista [data-t=tema][data-id=hogar]')).includes('1/20'), 'el tema no cuenta lo marcado');
  await p.tocar('#vista [data-t=item][data-id=hd0]');
  falla(!Object.keys(await marcas()).some((k) => k.startsWith('hd@')), 'no desmarcó la tarea');
  await paso('marcar');

  // A Recordatorios de un toque
  await p.tocar('#vista [data-t=a-recordatorios]');
  falla((((await p.estado()).recordatorios || {}).lista || []).some((x) => x.nombre === 'Rutina diaria del hogar'), 'no agregó la rutina a Recordatorios');
  // Deshacer: los recordatorios nuevos saldrían arriba en las pruebas que siguen (y su «✓ Listo» confunde a la de Diario)
  await p.tocar('#toast [data-accion=toast-deshacer]');
  falla(!(((await p.estado()).recordatorios || {}).lista || []).some((x) => x.nombre === 'Rutina diaria del hogar'), 'Deshacer no quitó la rutina de Recordatorios');

  // Otro tema y el enlace directo a Compras
  await p.tocar('#vista [data-t=tema][data-id=energia]');
  falla(await p.cuantos('#vista [data-t=pomodoro]') === 1, 'no cambió a Sin agotarte');
  await p.ir('adulto/compras');
  await a.esperar('#vista [data-plegable*="pb "]'); // la tarjeta (lo de adentro se pinta al abrirla)
  await p.tocar('#vista [data-plegable*="pb "] [data-t=plegar]');
  await p.tocar('#vista [data-t=item][data-id=pb2]');
  await p.tocar('#vista [data-t=al-mercado]');
  const lista = (((await p.estado()).compras || {}).lista || []).filter((x) => x.tipo === 'mercado' && !x.hecho).map((x) => x.nombre);
  falla(lista.includes('Avena') && !lista.includes('Huevos'), 'no pasó los básicos al mercado: ' + lista.join(', '));
  await paso('compras');

  // 🥗 El mercado del plan de Dieta: se abre, cambia a 3 días y pasa a la lista (con cantidades)
  await p.tocar('#vista [data-plegable*="mercado de tu plan"] [data-t=plegar]');
  await a.esperar('#vista [data-t=mercado-plan]');
  await p.tocar('#vista [data-t=mercado-plan] [role=group] div:nth-of-type(1)');
  await p.tocar('#vista [data-t=plan-al-mercado]');
  const pollo = (((await p.estado()).compras || {}).lista || []).find((x) => x.tipo === 'mercado' && !x.hecho && x.nombre === 'Pollo');
  falla(pollo && /kg|g$/.test(pollo.cant || ''), 'no pasó el pollo del plan con su cantidad: ' + JSON.stringify(pollo));
  await paso('mercado-plan');

  // 🆘 Emergencia: se guarda solo en el equipo, no en los datos de la app
  await p.tocar('#vista [data-t=tema][data-id=emergencia]');
  await a.esperar('#vista [data-t=emergencia]');
  await a.escribir('#em-sangre', 'O+');
  await p.ev("document.getElementById('em-sangre').blur()");
  const local = JSON.parse(await p.ev("localStorage.getItem('rutina_emergencia') || '{}'"));
  falla(local.sangre === 'O+', 'no guardó el tipo de sangre en el equipo: ' + JSON.stringify(local));
  falla(!JSON.stringify(await p.estado()).includes('"sangre"'), 'los datos de emergencia quedaron en los datos de la app');
  await paso('emergencia');

  // 💡 Trucos
  await p.tocar('#vista [data-t=tema][data-id=trucos]');
  // Cada grupo es una tarjeta (cerrada de inicio: lo de adentro se pinta al abrirla)
  falla(await p.cuantos('#vista [data-t=tarjeta]') === 7, 'no salen los 7 grupos de trucos: ' + (await p.cuantos('#vista [data-t=tarjeta]')));
  await p.foto('adulto-trucos-pc');

  falla(await p.sinDesborde(), 'se sale de la pantalla en el computador');
  await p.foto('adulto-pc');
  await p.celular();
  await p.ir('adulto/hogar');
  await a.esperar('#vista h1');
  falla(await p.sinDesborde(), 'se sale de la pantalla en el celular');
  await p.foto('adulto-cel');
  await p.ir('adulto/emergencia');
  await a.esperar('#vista [data-t=emergencia]');
  falla(await p.sinDesborde(), 'Emergencia se sale en el celular');
  await p.foto('adulto-emergencia-cel');

  // 🌧️ Día malo en Hoy: lo mínimo, y el gym de hoy queda de 30 min y suave
  await p.ir('hoy');
  await a.esperar('#vista [data-t=dia-malo]');
  await p.tocar('#vista [data-t=dia-malo]');
  await a.esperar('#vista [data-t=minimo]');
  const hoy = Object.values((await p.estado()).dias || {}).find((d) => d.malo);
  falla(hoy && hoy.listo && hoy.listo.min === 30 && hoy.listo.energia === 1, 'el día malo no dejó el gym en 30 min suave');
  await p.tocar('#vista [data-t=minimo-item]');
  falla((await p.leer('#vista [data-t=minimo]')).includes('(1/5)'), 'no marcó lo mínimo');
  falla(await p.sinDesborde(), 'Día malo se sale en el celular');
  await p.foto('dia-malo-cel');
  await p.tocar('#vista [data-t=minimo] button');
  falla(!Object.values((await p.estado()).dias || {}).some((d) => d.malo), 'no quitó el día malo');
  await paso('dia-malo');

  // 🛒 Compras también tiene el mercado del plan
  await p.ir('compras');
  await a.esperar('#vista h1');
  falla(await p.cuantos('#vista [data-plegable*="mercado de tu plan"]') === 1, 'Compras no tiene el mercado del plan');
  await p.computador();
  console.log('✓ Vida adulta');
};
