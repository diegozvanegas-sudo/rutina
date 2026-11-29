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
  falla(await p.cuantos('#vista [data-t=tema]') === 6, 'no salen los 6 temas');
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

  // Otro tema y el enlace directo a Compras
  await p.tocar('#vista [data-t=tema][data-id=energia]');
  falla(await p.cuantos('#vista [data-t=pomodoro]') === 1, 'no cambió a Sin agotarte');
  await p.ir('adulto/compras');
  await a.esperar('#vista [data-t=bloque][data-id=pb]');
  await p.tocar('#vista [data-plegable*="pb "] [data-t=plegar]');
  await p.tocar('#vista [data-t=item][data-id=pb2]');
  await p.tocar('#vista [data-t=al-mercado]');
  const lista = (((await p.estado()).compras || {}).lista || []).filter((x) => x.tipo === 'mercado' && !x.hecho).map((x) => x.nombre);
  falla(lista.includes('Avena') && !lista.includes('Huevos'), 'no pasó los básicos al mercado: ' + lista.join(', '));
  await paso('compras');

  falla(await p.sinDesborde(), 'se sale de la pantalla en el computador');
  await p.foto('adulto-pc');
  await p.celular();
  await p.ir('adulto/hogar');
  await a.esperar('#vista h1');
  falla(await p.sinDesborde(), 'se sale de la pantalla en el celular');
  await p.foto('adulto-cel');
  await p.computador();
  console.log('✓ Vida adulta');
};
