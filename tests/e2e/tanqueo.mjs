// ⛽ Tanqueo de la moto: se anota en ＋ Anotar (km, galones, pago, lleno), queda el gasto en Finanzas y «Ver más →» abre la
// tarjeta de la moto con el rendimiento, el mes y la lista; borrar quita también el gasto.
//   node .claude/skills/probar-rutina/scripts/probar.mjs tests/e2e/tanqueo.mjs <carpeta>
import { ayudas } from './ayudas.mjs';

export default async (p) => {
  const a = ayudas(p, 'Tanqueo'), { paso, falla } = a;
  const texto = (s) => p.ev(`(document.querySelector(${JSON.stringify(s)}) || {}).innerText || ''`);
  const guardado = async () => { const s = await p.estado(), v = s.recordatorios.vehiculos[0]; return { v, movs: s.finanzas.movimientos.filter((m) => /^Tanqueo/.test(m.nota || '')) }; };
  // Nada pasa el borde de la pantalla, aunque no haya barra horizontal
  const salidos = (s) => p.ev(`[...document.querySelectorAll(${JSON.stringify(s)} + ' *')].filter((x) => { const r = x.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).length`);
  await p.computador();
  await p.ir('hoy');
  await a.esperar('#vista h1');
  await p.ev(`(async()=>{
    const est = await import('/src/estado.js'), { iso, sumarDias } = await import('/src/fechas.js'), e = est.e(), antes = sumarDias(iso(), -10);
    e.recordatorios.vehiculos = [{ id: 'moto', nombre: 'Moto', icono: '🏍️', km: [{ fecha: antes, km: 22690 }], tanqueos: [
      { id: 'a', fecha: sumarDias(iso(), -20), km: 22480, gal: 2, lleno: true, pago: 32000 }, { id: 'b', fecha: antes, km: 22690, gal: 2, lleno: true, pago: 32000 }] }];
    est.guardar();
  })()`);
  await p.recargar();
  await p.ir('hoy');
  await a.esperar('#vista h1');
  const abrir = async () => { await p.ev(`window.dispatchEvent(new CustomEvent('rutina:anotar'))`); await a.esperar('[data-t=anotar-km]'); await a.dormir(400); };
  await abrir();
  falla((await texto('[data-t=anotar-rinde]')).includes('Último: 105'), 'no muestra el último rendimiento: ' + await texto('[data-t=anotar-rinde]'));
  await a.escribir('[data-t=anotar-km]', '22921');
  falla((await texto('[data-t=anotar-tanqueo]')).includes('Guardar km'), 'con solo los km el botón no dice Guardar km');
  await a.escribir('[data-t=anotar-galones]', '2,1');
  await a.escribir('[data-t=anotar-pago]', '33600');
  falla((await texto('[data-t=anotar-rinde]')).includes('110 km por galón'), 'no calcula: ' + await texto('[data-t=anotar-rinde]'));
  await p.tocar('[data-t=anotar-lleno]');
  falla((await texto('[data-t=anotar-rinde]')).includes('sin calcular'), 'sin llenar no avisa');
  await p.tocar('[data-t=anotar-lleno]');
  await p.foto('tanqueo-pc');
  await p.pantalla(320, 700, true);
  await a.dormir(400);
  await p.ev(`document.querySelector('[data-t=anotar-tanqueo]').scrollIntoView({ block: 'center' })`);
  await a.dormir(200);
  falla(await p.sinDesborde() && (await salidos('[aria-label="Anotar rápido"]')) === 0, 'la hoja se sale en 320 px');
  await p.foto('tanqueo-cel');
  await p.tocar('[data-t=anotar-tanqueo]');
  await a.dormir(500);
  let g = await guardado();
  falla(g.v.tanqueos.length === 3 && g.v.km.at(-1).km === 22921, 'no guardó el tanqueo');
  falla(g.movs.length === 1 && g.movs[0].monto === 33600 && g.movs[0].categoria === 'gasolina', 'no quedó el gasto: ' + JSON.stringify(g.movs));
  falla(await p.ev(`['km','galones','pago'].every((k) => !document.querySelector('[data-t=anotar-' + k + ']').value)`), 'los campos no quedaron vacíos');
  await paso('guardar');

  await p.tocar('[data-t=anotar-moto-ver]');
  await a.esperar('#vista [data-t=tanqueos]');
  await a.dormir(1200);
  falla((await p.cuantos('[data-t=anotar-km]')) === 0, 'la hoja no se cerró');
  const t = await texto('#vista [data-t=tanqueos]');
  falla(t.includes('108') && t.includes('110') && t.includes('33.600'), 'la tarjeta no trae promedio, rendimiento o pago: ' + t);
  falla(await p.sinDesborde() && (await salidos('#vista [data-t=tanqueos]')) === 0, 'la tarjeta se sale en 320 px');
  falla(await p.ev(`(()=>{ const r = document.querySelector('#vista [data-t=tanqueos]').getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; })()`), 'la tarjeta no quedó a la vista');
  await p.foto('historial-cel');
  await p.computador();
  await a.dormir(300);
  await p.foto('historial-pc');
  await p.ev(`window.confirm = () => true`);
  await p.tocar('#vista [data-t=tanqueos] [data-accion=rec-borrar-tanqueo]');
  await a.dormir(500);
  g = await guardado();
  falla(g.v.tanqueos.length === 2 && g.movs.length === 0, 'borrar no quitó el tanqueo o su gasto');
  await paso('historial');

  // Solo los km y cerrar la hoja: no se pierden
  await p.ir('hoy');
  await abrir();
  await a.escribir('[data-t=anotar-km]', '22950');
  await p.tocar('[aria-label="Anotar rápido"] button[aria-label="Cerrar"]');
  await a.dormir(700);
  g = await guardado();
  falla(g.v.km.at(-1).km === 22950 && g.v.tanqueos.length === 2, 'los km escritos se perdieron al cerrar: ' + JSON.stringify(g.v.km));
  await paso('solo km');
};
