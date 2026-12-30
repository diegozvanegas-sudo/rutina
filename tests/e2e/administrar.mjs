// Recorrido de 🛡️ Administrar (solo el admin) con datos de prueba: sin la nube, lo que guarda en Supabase avisa
// "Inicia sesión en la nube"; aquí se prueba lo que se ve en cada pestaña, que cada control llame a su acción
// y "Ver como" (entrar y volver). No se prueba guardar de verdad (necesita Supabase).
//   node .claude/skills/probar-rutina/scripts/probar.mjs tests/e2e/administrar.mjs <carpeta de capturas>
import { ayudas } from './ayudas.mjs';

const DATOS = {
  roles: [{ id: 'admin', nombre: 'Administrador' }, { id: 'estudiante', nombre: 'Estudiante' }, { id: 'entrenador', nombre: 'Entrenador' }, { id: 'cliente', nombre: 'Cliente' }],
  usuarios: [
    { id: 'u1', correo: 'admin@prueba.co', rol: 'admin', ultima: '2026-11-10T15:00:00Z' },
    { id: 'u2', correo: 'ana@prueba.co', rol: 'estudiante', ultima: '2026-11-12T20:30:00Z' },
    { id: 'u3', correo: 'beto@prueba.co', rol: 'entrenador', ultima: null },
    { id: 'u4', correo: 'caro@prueba.co', rol: 'cliente', ultima: null },
  ],
  reglas: [{ tipo: 'seccion', id: 'finanzas', rol: 'estudiante', visible: false }, { tipo: 'seccion', id: 'gym', usuario: 'u2', visible: false }],
};

export default async (p) => {
  const a = ayudas(p, 'Administrar'), { paso, falla, tocarTexto } = a;
  // Cada aviso queda anotado en el momento en que sale (window.__avisos): después de muchos recorridos el navegador de prueba
  // va lento y, al mirar, el aviso ya pudo haberse escondido (dura 2,6 s). Se busca entre los que salieron desde la última vez
  await p.ev(`(()=>{window.__avisos=[];const t=document.getElementById('toast');new MutationObserver(()=>{if(!t.hidden)window.__avisos.push(t.textContent)}).observe(t,{attributes:true,childList:true,characterData:true,subtree:true})})()`);
  let vistos = 0;
  const aviso = async (t) => {
    await a.dormir(300);
    const nuevos = await p.ev(`window.__avisos.slice(${vistos})`), ahora = await a.aviso();
    vistos += nuevos.length;
    falla(nuevos.some((x) => x.includes(t)) || ahora.includes(t), 'no avisó «' + t + '»: ' + (nuevos.join(' | ') || ahora));
  };
  const pestana = async (k) => { await p.tocar('#vista [data-accion=adm-pestana][data-p=' + k + ']'); await a.dormir(300); };

  await p.computador();
  await p.ev(`window.rutinaPrueba.permisos({ rol: 'admin', reglas: [] })`);
  await p.ev(`window.rutinaPrueba.admin(${JSON.stringify(DATOS)})`);
  await p.ir('administrar');
  await a.esperar('#vista [data-accion=adm-pestana]');
  await paso('usuarios');

  // Excepciones de un usuario y cambiar su rol (sin nube avisa)
  await tocarTexto('Excepciones de este usuario (1)', 'summary, button, [role=button]');
  await paso('excepciones');
  await p.poner('#vista [data-cambio=adm-rol][data-u=u2]', 'entrenador');
  await aviso('Inicia sesión en la nube');
  await p.poner('#vista [data-cambio=adm-regla][data-u=u2][data-id=gym]', '');
  await aviso('Inicia sesión en la nube');

  // El Cliente es solo gym: se ofrece lo que sí se le abre y nada más
  await p.ev(`document.querySelector('#vista [data-cambio=adm-rol][data-u=u4]').scrollIntoView()`);
  await tocarTexto('Excepciones de este usuario (0)', '#vista section:has([data-u=u4]) button, #vista section:has([data-u=u4]) [role=button]');
  await a.dormir(400);
  const deCaro = await p.ev(`[...document.querySelectorAll('#vista [data-cambio=adm-regla][data-u=u4]')].map((x) => x.dataset.id).sort().join()`);
  falla(deCaro === 'dieta,entrenador,gym,progreso,sesiones,suplementos', 'al cliente se le ofrece otra cosa: ' + deCaro);
  falla((await a.texto()).includes('El rol Cliente es solo gym'), 'no explica que el cliente es solo gym');
  await p.foto('administrar-cliente');

  await pestana('porUsuario');
  await paso('por usuario');
  falla(await p.cuantos('#vista [data-u=u4][data-id=finanzas]') === 0 && await p.cuantos('#vista [data-u=u4][data-id=gym]') === 1, 'la tabla ofrece Finanzas al cliente');
  await p.tocar('#vista [data-cambio=adm-regla-usuario][data-u=u2][data-id=finanzas]');
  await aviso('Inicia sesión en la nube');

  await pestana('permisos');
  await paso('por rol');
  falla(await p.cuantos('#vista [data-rol=cliente][data-id=finanzas]') === 0 && await p.cuantos('#vista [data-rol=cliente][data-id=progreso]') === 1, 'la tabla de roles ofrece Finanzas al cliente');
  await p.tocar('#vista [data-cambio=adm-regla-rol][data-rol=estudiante][data-id=finanzas]');
  await aviso('Inicia sesión en la nube');

  await pestana('roles');
  await paso('roles');
  await tocarTexto('Crear');
  await aviso('Escribe el nombre del rol');
  await a.escribir('#adm-rol-nuevo', 'Estudiante');
  await tocarTexto('Crear');
  await aviso('Ya hay un rol con ese nombre');
  await a.escribir('#adm-rol-nuevo', 'Amigos del gym');
  await tocarTexto('Crear');
  await aviso('Inicia sesión en la nube');
  await p.tocar('#vista [data-accion=adm-rol-borrar][data-rol=entrenador]');
  await aviso('Inicia sesión en la nube');

  await pestana('entrenadores');
  await a.dormir(500);
  await paso('entrenadores');

  // Ver como: entra a Hoy con el banner y vuelve
  await pestana('ver');
  await paso('ver como');
  await p.poner('#vista [data-cambio=adm-ver]', 'rol:estudiante');
  await a.dormir(600);
  falla((await a.texto()).includes('Estás viendo la app como Estudiante'), 'no entró a ver como Estudiante');
  await tocarTexto('Volver a mi vista');
  await a.dormir(600);
  await a.esperar('#vista [data-accion=adm-pestana]');
  await paso('de vuelta');

  // Ver como Cliente: el menú corto de verdad, y se puede volver
  const menu = (k) => p.cuantos('#lateral a[href="#' + k + '"]');
  await pestana('ver');
  await p.poner('#vista [data-cambio=adm-ver]', 'rol:cliente');
  await a.dormir(800);
  falla((await p.ev(`document.getElementById('vista').dataset.vista`)) === 'gym', 'ver como Cliente no abre en el gym');
  falla(await menu('progreso') >= 1 && await menu('finanzas') === 0 && await menu('hoy') === 0 && await menu('administrar') === 0, 'ver como Cliente muestra otro menú');
  await p.foto('ver-como-cliente');
  await tocarTexto('Volver a mi vista');
  await a.dormir(600);
  await a.esperar('#vista [data-accion=adm-pestana]');
  falla(await p.cuantos('#lateral a[href="#administrar"]') >= 1, 'al volver no está el menú del admin');

  falla(await p.sinDesborde(), 'se sale de la pantalla en el computador');
  await pestana('usuarios');
  await p.foto('administrar-pc');
  await p.celular();
  for (const k of ['usuarios', 'porUsuario', 'roles']) { await pestana(k); falla(await p.sinDesborde(), 'se sale en el celular (' + k + ')'); await p.ev('window.scrollTo(0,0)'); await p.foto('administrar-cel-' + k); }
  await p.computador();
  console.log('✓ Administrar');
};
