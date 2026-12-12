// Recorrido de 🔔 Recordatorios con clics y teclado reales: 📋 Resumen (cifras que llevan a Todos, próximos 7 días),
// km de la moto, abrir una fila, "Otra fecha" con costo (va a Finanzas), historial y borrar, editar, cerrar con Escape y
// tocando afuera, "Hecho hoy" y deshacer, menú ⋯ (posponer, omitir, ⭐, pausar), ＋ Nuevo (ideas, descartar, buscador,
// duplicados), filtros, 🕘 Historial, eventos, círculo cercano con 🎂 y lecturas del odómetro.
//   node .claude/skills/probar-rutina/scripts/probar.mjs tests/e2e/recordatorios.mjs <carpeta de capturas>
import { ayudas } from './ayudas.mjs';
import { iso } from '../../src/fechas.js';

const masDias = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };

export default async (p) => {
  const a = ayudas(p, 'Recordatorios'), { paso, falla, tocarTexto, escribirCampo } = a;
  const r = async () => (await p.estado()).recordatorios;
  const aceite = async () => (await r()).lista.find((x) => x.id === 'aceite-moto');
  const abiertos = () => p.cuantos('#vista [data-accion=rec-abrir][aria-expanded=true]');

  await p.computador();
  await p.ir('recordatorios');
  await a.esperar('#vista h1');
  await paso('inicio');
  // 📋 Resumen: 4 cifras que llevan a Todos y los próximos 7 días; la cifra «Sin empezar» abre Todos con ese filtro
  falla(await p.cuantos('#vista [data-accion=rec-ir]') === 4, 'faltan las cifras del Resumen');
  falla((await a.texto()).includes('Próximos 7 días'), 'faltan los próximos 7 días');
  await p.tocar('#vista [data-accion=rec-ir][data-v=sin-dato]');
  falla(await p.cuantos('#vista [data-accion=rec-filtro][data-v=sin-dato][aria-pressed=true]') === 1, 'la cifra no llevó a Todos filtrado');
  await p.tocar('#vista [data-accion=rec-filtro][data-v=""]');
  await paso('todos');

  // ✓ en algo de km sin lectura del odómetro: abre "Otra fecha" y pide los km
  await p.tocar('#vista [data-accion=rec-hoy][data-id=aceite-moto]');
  falla((await a.aviso()).includes('Escribe los km de la moto'), 'no pidió los km');
  falla(await p.cuantos('#vista [data-rec=aceite-moto] [name=km]') === 1, 'no abrió el panel para escribir los km');
  await paso('pide km');
  await tocarTexto('Recordatorios', 'h1');
  falla(await abiertos() === 0, 'tocar afuera no cerró el panel');

  // Km del odómetro
  await escribirCampo('Km del odómetro hoy', '12000');
  falla((await r()).vehiculos[0].km.some((k) => k.km === 12000 && k.fecha === iso()), 'no guardó la lectura de km');
  falla((await a.aviso()).includes('12.000 km'), 'no avisó los km');
  await paso('km');

  // Abrir la fila y anotar otra fecha con costo
  await p.tocar('#vista [data-accion=rec-abrir][data-id=aceite-moto]');
  falla(await abiertos() === 1, 'no abrió la fila');
  await paso('detalle');
  await tocarTexto('📅 Otra fecha');
  falla(await a.valorCampo('Km de la moto') === '12000', 'el panel no trae los km actuales: ' + await a.valorCampo('Km de la moto'));
  await escribirCampo('Costo (opcional)', '45000');
  falla(await a.valorCampo('Costo (opcional)') === '45.000', 'el costo no quedó con puntos');
  await paso('otra fecha');
  await tocarTexto('Guardar');
  let x = await aceite();
  falla(x.hechos.length === 1 && x.hechos[0].km === 12000 && x.hechos[0].costo === 45000, 'no guardó el registro: ' + JSON.stringify(x.hechos));
  falla((await p.estado()).finanzas.movimientos.some((m) => m.monto === 45000 && m.nota === 'Cambio de aceite' && m.categoria === 'transporte'), 'el costo no quedó como gasto en Finanzas');
  falla(await abiertos() === 0, 'después de guardar la fila debía cerrarse');
  await paso('hecho con costo');

  // Historial: borrar lo anotado
  await p.tocar('#vista [data-accion=rec-abrir][data-id=aceite-moto]');
  await tocarTexto('🕘 Historial (1)');
  await paso('historial');
  await tocarTexto('Borrar registro del', 'button', false);
  falla((await aceite()).hechos.length === 0, 'no borró el registro');
  await paso('historial borrado');

  // Editar
  await tocarTexto('✏️ Editar');
  await paso('editar');
  await escribirCampo('Nombre', 'Aceite de la moto');
  await escribirCampo('Se repite cada (0 = sin fecha)', '3');
  x = await aceite();
  falla(x.nombre === 'Aceite de la moto' && x.cadaMeses === 3 && !x.cadaDias, 'no guardó nombre o frecuencia: ' + JSON.stringify([x.nombre, x.cadaMeses, x.cadaDias]));
  await p.poner('#vista [name=unidad]', 'dias');
  x = await aceite();
  falla(x.cadaDias === 3 && !x.cadaMeses, 'no cambió a días: ' + JSON.stringify([x.cadaMeses, x.cadaDias]));
  await escribirCampo('Cada cuántos km (0 = no)', '2500');
  await escribirCampo('Nota', 'Castrol 20W50');
  x = await aceite();
  falla(x.cadaKm === 2500 && x.nota === 'Castrol 20W50', 'no guardó km o nota');
  await p.tocar(await a.campo('📌 Todos los días'));
  falla((await aceite()).diario === true, 'no marcó "todos los días"');
  await paso('editado diario');
  await p.tocar(await a.campo('📌 Todos los días'));
  falla(!(await aceite()).diario, 'no desmarcó "todos los días"');
  await paso('editado');
  await a.tecla('Escape', 27);
  falla(await abiertos() === 0, 'Escape no cerró la fila');
  await paso('cerrado');

  // Hecho hoy y deshacer
  await p.tocar('#vista [data-accion=rec-hoy][data-id=aceite-moto]');
  x = await aceite();
  falla(x.hechos.length === 1 && x.hechos[0].fecha === iso() && x.hechos[0].km === 12000, 'no anotó hecho hoy: ' + JSON.stringify(x.hechos));
  falla((await a.aviso()).includes('· hoy'), 'no avisó hecho hoy');
  await paso('hecho hoy');
  await tocarTexto('Deshacer', '#toast button');
  falla((await aceite()).hechos.length === 0, 'deshacer no lo quitó');
  await paso('deshecho');

  // ＋ Nuevo: el panel con las ideas, el buscador y las plantillas
  await tocarTexto('＋ Nuevo');
  await a.esperar('#vista [data-accion=rec-agregar-alternar]');
  await paso('panel nuevo');
  await tocarTexto('Agregar Anotar los gastos del día');
  falla((await r()).lista.length === 2, 'no agregó el sugerido');
  falla(await abiertos() === 1, 'el sugerido nuevo debía quedar abierto');
  await paso('sugerido agregado');
  // Lo de hoy no sale dos veces: en esta pantalla no va la franja amarilla de arriba, y se llama «Toca ya»
  falla(await p.cuantos('[data-t=avisos-plegar]') === 0, 'la franja de arriba repite lo de hoy en Recordatorios');
  falla(await p.cuantos('#vista [data-accion=rec-filtro][data-v=ya]') === 1, 'no salió el filtro «Toca ya»');
  // 💸 Con valor: «✓ Pagado» anota el hecho y el gasto; deshacer quita los dos
  const gastos = async () => (await p.estado()).finanzas.movimientos.filter((m) => m.nota === 'Anotar los gastos del día').length;
  await escribirCampo('Valor si es un pago (opcional)', '20000');
  const nuevo = (await r()).lista.find((y) => y.nombre === 'Anotar los gastos del día');
  falla(nuevo.monto === 20000, 'no guardó el valor: ' + nuevo.monto);
  await p.tocar('#vista [data-accion=rec-hoy][data-id="' + nuevo.id + '"]');
  falla(await gastos() === 1, '«Pagado» no anotó el gasto');
  falla((await a.aviso()).includes('gasto anotado'), 'el aviso no dice que anotó el gasto');
  await paso('pagado');
  await tocarTexto('Deshacer', '#toast button');
  falla(await gastos() === 0 && (await r()).lista.find((y) => y.id === nuevo.id).hechos.length === 0, 'deshacer no quitó el gasto y el hecho');
  await tocarTexto('Recordatorios', 'h1');
  // ⋯ Menú: posponer 3 días (no avisa hasta entonces), quitar lo pospuesto, omitir, ⭐ y pausar, cada uno con deshacer o vuelta atrás
  const menu = async (texto) => { await p.tocar('#vista [data-rec-id="' + nuevo.id + '"] [data-t=rec-mas]'); await a.dormir(250); await tocarTexto(texto, '[role=menuitem]'); await a.dormir(200); };
  await menu('⏭️ Posponer 3 días');
  let g = (await r()).lista.find((y) => y.id === nuevo.id);
  falla(!!g.posponerHasta && g.registro.length === 1, 'no pospuso: ' + JSON.stringify([g.posponerHasta, g.registro]));
  falla(await p.cuantos('[data-t=avisos-plegar]') === 0, 'lo pospuesto no debe salir arriba');
  await paso('pospuesto');
  await menu('↩ Quitar lo pospuesto');
  falla(!(await r()).lista.find((y) => y.id === nuevo.id).posponerHasta, 'no quitó lo pospuesto');
  await menu('↷ Omitir esta vez');
  g = (await r()).lista.find((y) => y.id === nuevo.id);
  falla(g.hechos.length === 1 && g.hechos[0].omitido === true, 'no omitió: ' + JSON.stringify(g.hechos));
  await tocarTexto('Deshacer', '#toast button');
  falla((await r()).lista.find((y) => y.id === nuevo.id).hechos.length === 0, 'deshacer no quitó lo omitido');
  await menu('⭐ Importante');
  falla((await r()).lista.find((y) => y.id === nuevo.id).importante === true, 'no lo marcó importante');
  await menu('⏸️ Pausar');
  falla((await r()).lista.find((y) => y.id === nuevo.id).pausado === true, 'no lo pausó');
  falla(await p.cuantos('#vista [data-accion=rec-filtro][data-v=pausado]') === 1, 'no salió el filtro «En pausa»');
  await paso('pausado');
  await tocarTexto('⏸️ En pausa', 'button, [role=button]', false);
  // tocarTexto quita el ▶ del texto: «▶️ Reanudar» se toca por su acción
  await p.tocar('#vista [data-rec-id="' + nuevo.id + '"] [data-t=rec-mas]');
  await a.dormir(250);
  await p.tocar('[role=menuitem][data-accion=rec-pausar]');
  await a.dormir(200);
  falla(!(await r()).lista.find((y) => y.id === nuevo.id).pausado, 'no lo reanudó');
  await paso('menu');
  // Las ideas del panel: descartar, volver a ver, cambiar de grupo y «Ver las N»
  await tocarTexto('＋ Nuevo');
  await a.esperar('#vista [data-accion=rec-sug-quitar]');
  await p.tocar('#vista [data-accion=rec-sug-quitar]');
  falla(((await r()).descartados || []).length === 1, 'no descartó');
  await paso('descartado');
  await tocarTexto('Ver otra vez los', 'button', false);
  falla(!(await r()).descartados, 'no volvió a mostrar los descartados');
  await p.tocar('#vista [data-accion=rec-sug-vista][data-v=mes]');
  // Solo 3 ideas hasta tocar «Ver las N»
  falla(await p.cuantos('#vista [data-accion=rec-sug-quitar]:not([data-n=\"Rutina del hogar\"])') === 3, 'debían verse 3 ideas');
  await p.tocar('#vista [data-accion=rec-sug-todas]');
  falla(await p.cuantos('#vista [data-accion=rec-sug-quitar]:not([data-n=\"Rutina del hogar\"])') > 3, '«Ver las N» no mostró el resto');
  await paso('sugeridos del mes');
  // Lo que ya tienes no se duplica: «Anotar los gastos del día» desde las plantillas abre el que hay
  await a.escribir('#vista [aria-label="Buscar plantilla"]', 'anotar los gastos');
  await a.dormir(200);
  const kGastos = await p.ev(`[...document.querySelectorAll('#vista [data-plantillas] [data-accion=rec-agregar][data-k]')].find(b=>b.checkVisibility()).dataset.k`);
  await p.tocar('#vista [data-plantillas] [data-accion=rec-agregar][data-k="' + kGastos + '"]');
  falla((await r()).lista.filter((y) => y.nombre === 'Anotar los gastos del día').length === 1, 'duplicó el recordatorio');
  falla((await a.aviso()).includes('Ya tienes'), 'no avisó que ya lo tenías');
  await paso('sin duplicar');

  // Filtros
  await p.tocar('#vista [data-accion=rec-filtro][data-v=sin-dato]');
  await paso('filtro sin registro');
  await p.tocar('#vista [data-accion=rec-filtro][data-v=""]');
  await paso('filtro todos');

  // ⚙️ Más filtros: categoría y frecuencia se combinan con el estado
  await p.tocar('#vista [data-accion=rec-ver-filtros]');
  await p.tocar('#vista [data-accion=rec-filtro-frec][data-v=diario]');
  falla(await p.cuantos('#vista [data-accion=rec-hoy][data-id=aceite-moto], #vista [data-rec-id=aceite-moto]') === 0, 'el filtro de frecuencia no quitó la moto');
  await paso('filtro diario');
  await tocarTexto('Limpiar filtros');

  // Agregar desde plantilla con el buscador
  await tocarTexto('＋ Nuevo');
  falla(await p.ev(`document.activeElement && document.activeElement.getAttribute('aria-label')`) === 'Buscar plantilla', 'no dejó el cursor en el buscador');
  // La caja se abre con una animación: se espera a que termine y se confirma que lo escrito quedó en el buscador
  await a.dormir(500);
  await a.escribir('#vista [aria-label="Buscar plantilla"]', 'soat');
  if (await a.valor('#vista [aria-label="Buscar plantilla"]') !== 'soat') { await a.dormir(500); await a.escribir('#vista [aria-label="Buscar plantilla"]', 'soat'); }
  await a.dormir(200);
  const visibles = await p.ev(`[...document.querySelectorAll('#vista [data-plantillas] [data-accion=rec-agregar][data-k]')].filter(b=>b.checkVisibility()).map(b=>b.textContent.trim())`);
  falla(visibles.length >= 1 && visibles.every((t) => t.toLowerCase().includes('soat')), 'el buscador no filtró: ' + JSON.stringify(visibles));
  await p.tocar('#vista [data-plantillas] [data-accion=rec-agregar][data-k="' + (await p.ev(`[...document.querySelectorAll('#vista [data-plantillas] [data-accion=rec-agregar][data-k]')].find(b=>b.checkVisibility()).dataset.k`)) + '"]');
  falla((await r()).lista.some((y) => y.nombre === 'SOAT'), 'no agregó el SOAT');
  falla(await abiertos() === 1, 'el SOAT nuevo debía quedar abierto');
  await paso('plantilla agregada');
  // ✍️ Uno propio: la categoría sale sola; sin pista queda «Por asignar» y se puede elegir otra
  await tocarTexto('＋ Nuevo');
  await a.dormir(500);
  await a.escribir('#vista [aria-label="Buscar plantilla"]', 'pagar el agua cada mes');
  await a.dormir(200);
  falla((await p.leer('[data-t=rec-crear-grupo]')).includes('Pagos'), 'no adivinó Pagos: ' + (await p.leer('[data-t=rec-crear-grupo]')));
  await p.foto('recordatorios-crear');
  await p.tocar('[data-t=rec-crear-ok]');
  await a.dormir(300);
  const agua = (await r()).lista.find((y) => y.nombre === 'Pagar el agua');
  falla(agua && agua.grupo === 'pagos' && agua.cadaMeses === 1, 'no creó «Pagar el agua» en Pagos cada mes: ' + JSON.stringify(agua));
  await tocarTexto('＋ Nuevo');
  await a.dormir(500);
  await a.escribir('#vista [aria-label="Buscar plantilla"]', 'Xyz qwerty');
  await a.dormir(200);
  falla((await p.leer('[data-t=rec-crear-grupo]')).includes('Por asignar'), 'sin pista debía quedar Por asignar');
  await tocarTexto('Cambiar categoría');
  await p.tocar('[data-t=rec-crear] [role=button][aria-pressed=false]');
  await a.dormir(200);
  falla((await p.leer('[data-t=rec-crear-grupo]')).includes('lo elegiste tú'), 'no tomó la categoría elegida');
  await p.tocar('[data-t=rec-crear-ok]');
  await a.dormir(300);
  const xyz = (await r()).lista.find((y) => y.nombre === 'Xyz qwerty');
  falla(xyz && xyz.grupo !== 'otros', 'no guardó la categoría elegida: ' + JSON.stringify(xyz));
  await paso('crear propio');
  await tocarTexto('Recordatorios', 'h1');
  // 🕓 Sin empezar: el SOAT (nunca marcado) va en su grupo plegado; «Programar» le pone el primer día y se deshace
  await tocarTexto('🕓 Sin empezar', 'button, [role=button]', false);
  await p.tocar('#vista [data-accion=rec-programar]');
  const soat = async () => (await r()).lista.find((y) => y.nombre === 'SOAT');
  falla(!!(await soat()).empieza, 'Programar no le puso fecha al SOAT');
  await paso('programados');
  await tocarTexto('Deshacer', '#toast button');
  falla(!(await soat()).empieza, 'deshacer no quitó la fecha');

  // 🕘 Historial: lo hecho queda ahí
  await p.tocar('#vista [data-accion=rec-hoy][data-id="' + nuevo.id + '"]');
  await p.tocar('#vista [data-accion=rec-pestana][data-v=historial]');
  falla(await p.cuantos('#vista [data-t=rec-hist]') >= 1, 'el historial está vacío');
  await paso('historial general');
  await p.tocar('#vista [data-accion=rec-pestana][data-v=todos]');

  // Eventos
  await tocarTexto('＋ Agregar evento', 'button, [role=button]', false);
  await a.escribir('#evento-nombre', 'Concierto de prueba');
  await p.poner('#evento-fecha', masDias(5));
  await p.poner('#evento-aviso', '3');
  await p.tocar('#vista [data-accion=evento-agregar]');
  let ev = (await r()).eventos;
  falla(ev.length === 1 && ev[0].nombre === 'Concierto de prueba' && ev[0].fecha === masDias(5) && ev[0].avisarDias === 3, 'no agregó el evento: ' + JSON.stringify(ev));
  await paso('evento agregado');
  await a.escribir('#evento-nombre', 'Final de la liga');
  await p.poner('#evento-fecha', '');
  await p.tocar('#vista [data-accion=evento-agregar]');
  ev = (await r()).eventos;
  falla(ev.length === 2 && !ev[1].fecha, 'no agregó el evento sin fecha: ' + JSON.stringify(ev));
  await paso('evento sin fecha');
  await p.tocar('#vista [data-accion=rec-abrir][data-id="' + ev[1].id + '"]');
  falla(await p.cuantos('#vista a[href*="google.com/search"]') === 1, 'no ofreció buscar la fecha');
  await paso('evento por confirmar');
  await p.tocar('#vista [data-accion=rec-abrir][data-id="' + ev[0].id + '"]');
  await paso('evento detalle');
  await tocarTexto('✏️ Editar');
  await escribirCampo('Lugar', 'Atanasio Girardot');
  falla((await r()).eventos[0].lugar === 'Atanasio Girardot', 'no guardó el lugar');
  await paso('evento editado');
  await tocarTexto('🗑 Borrar evento');
  falla((await r()).eventos.length === 1, 'no borró el evento');
  await paso('evento borrado');

  // 👥 Círculo cercano
  await a.escribir('#circulo-nombre', 'Mamá');
  await p.poner('#circulo-relacion', 'Familia');
  await p.tocar('#vista [data-accion=circulo-agregar]');
  let c = (await p.estado()).circulo;
  falla(c.length === 1 && c[0].nombre === 'Mamá' && c[0].cadaDias === 7, 'no agregó la persona: ' + JSON.stringify(c));
  await paso('persona');
  await a.escribir('#vista [aria-label="Nota del contacto"]', 'Hablamos del viaje');
  await tocarTexto('✓ Hablamos');
  c = (await p.estado()).circulo;
  falla(c[0].contactos.length === 1 && c[0].contactos[0].nota === 'Hablamos del viaje', 'no guardó el contacto: ' + JSON.stringify(c[0].contactos));
  await paso('hablé');
  await tocarTexto('Editar', 'summary, button, [role=button]');
  await escribirCampo('Cada cuántos días', '10');
  falla((await p.estado()).circulo[0].cadaDias === 10, 'no guardó cada cuántos días');
  // 🎂 Cumpleaños en 2 días: se guarda como MM-DD y sale en la persona
  await p.poner('#vista [data-cambio=circulo-cumple]', masDias(2));
  falla((await p.estado()).circulo[0].cumple === masDias(2).slice(5), 'no guardó el cumpleaños: ' + (await p.estado()).circulo[0].cumple);
  await paso('persona editada');
  // La app vieja cerraba «Editar» al guardar un campo: se vuelve a abrir si hace falta
  if (!(await a.marcar('Borrar'))) await tocarTexto('Editar', 'summary, button, [role=button]');
  await tocarTexto('Borrar');
  falla((await p.estado()).circulo.length === 0, 'no borró la persona');

  // Lecturas del odómetro
  await tocarTexto('Editar vehículo', 'summary, button, [role=button]');
  await paso('vehículo');
  await tocarTexto('Borrar lectura del', 'button', false);
  falla((await r()).vehiculos[0].km.length === 0, 'no borró la lectura');
  await paso('lectura borrada');

  falla(await p.sinDesborde(), 'se sale de la pantalla en el computador');
  await p.foto('recordatorios-pc');
  await p.celular();
  await p.ir('recordatorios');
  await a.esperar('#vista h1');
  falla(await p.sinDesborde(), 'se sale de la pantalla en el celular');
  await p.tocar('#vista [data-accion=rec-pestana][data-v=resumen]');
  falla(await p.sinDesborde(), 'el Resumen se sale de la pantalla en el celular');
  await p.foto('recordatorios-resumen-cel');
  await p.tocar('#vista [data-accion=rec-pestana][data-v=todos]');
  await p.tocar('#vista [data-accion=rec-abrir][data-id=aceite-moto]');
  await p.foto('recordatorios-cel');
  // ✍️ Crear uno propio en el celular chico (320 px)
  await p.pantalla(320, 700, true);
  await tocarTexto('＋ Nuevo');
  await a.dormir(500);
  await a.escribir('#vista [aria-label="Buscar plantilla"]', 'Cita con el dentista cada 6 meses');
  await a.dormir(200);
  falla((await p.leer('[data-t=rec-crear-grupo]')).includes('Salud'), 'en el celular no adivinó Salud');
  falla(await p.sinDesborde(), 'crear propio se sale de la pantalla a 320 px');
  await p.foto('recordatorios-crear-320');
  await p.tocar('#vista [aria-label=Cerrar]');
  await p.computador();
  console.log('✓ Recordatorios');
};
