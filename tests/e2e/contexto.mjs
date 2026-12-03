// Recorrido del 🧾 contexto del deportista (src/contexto.js): 🏅 Tu perfil en 📈 Progreso (objetivo, lugar, sexo,
// nacimiento, años, estatura, lesiones → config.deportista), 📋 la calidad de los datos en 🧠 el motor, y estrés, dolor
// muscular y ganas en 🚦 Antes de entrenar (mucho dolor → hoy suave). Celular a 320 px.
//   node .claude/skills/probar-rutina/scripts/probar.mjs tests/e2e/contexto.mjs <carpeta de capturas>
import { ayudas } from './ayudas.mjs';
import { sembrar } from './gym.mjs';
import { iso } from '../../src/fechas.js';

export default async (p) => {
  const a = ayudas(p, 'Contexto'), { paso, falla, tocarTexto, escribirCampo } = a;
  const abrirGym = async (dia) => { await p.ir('gym'); await a.esperar('#vista h1'); await a.dormir(400); if (dia) { await tocarTexto(dia); await a.dormir(700); } };
  const sem = await sembrar(p, a, abrirGym), DIA = 'Lun · Empuje + Bíceps';
  // Perfil vacío para empezar
  await p.ev(`(()=>{const k=Object.keys(localStorage).find(k=>k.startsWith('rutina_v1')), s=JSON.parse(localStorage[k]); delete s.config.deportista; delete s.dieta.config.estatura; localStorage[k]=JSON.stringify(s)})()`);
  await p.recargar();
  await p.computador();
  await p.ir('progreso');
  await a.esperar('#vista [data-t=motor]');
  await a.dormir(500);

  // 📋 Calidad en el motor
  falla(await p.cuantos('#vista [data-t=motor-calidad]') === 1, 'no sale la calidad de los datos');
  const antes = Number((await p.ev(`document.querySelector('#vista [data-t=motor-calidad] b').textContent`)).match(/\d+/)[0]);

  // 🏅 Perfil: abierto porque falta todo
  falla(await p.cuantos('#vista [data-t=perfil]') === 1, 'el perfil no está abierto con datos faltantes');
  falla((await p.ev(`document.querySelector('#vista [data-t=perfil-llenos]').textContent`)) === '0 de 7', 'no cuenta 0 de 7');
  await tocarTexto('💪 Ganar músculo');
  await tocarTexto('🏢 Gimnasio');
  await tocarTexto('Hombre');
  await escribirCampo('Años entrenando', '3,5');
  await escribirCampo('Estatura (cm)', '176');
  await escribirCampo('Lesiones o zonas que cuidar', 'ninguna');
  const nac = await a.campo('Fecha de nacimiento');
  await p.ev(`(()=>{const c=document.querySelector('${nac}'); c.focus(); c.value='1995-05-20'; c.dispatchEvent(new Event('change',{bubbles:true}))})()`);
  await a.salir();
  const s = await p.estado(), d = s.config.deportista || {};
  falla(d.objetivo === 'musculo' && d.lugar === 'gym' && d.sexo === 'H', 'no guardó las opciones: ' + JSON.stringify(d));
  falla(d.experiencia === 3.5, 'no guardó los años: ' + d.experiencia);
  falla(d.lesiones === '' && d.nacimiento === '1995-05-20', 'no guardó lesiones o nacimiento: ' + JSON.stringify(d));
  falla(s.dieta.config.estatura === 176, 'no guardó la estatura');
  falla((await p.ev(`document.querySelector('#vista [data-t=perfil-llenos]').textContent`)) === '7 de 7', 'no llegó a 7 de 7');
  const despues = Number((await p.ev(`document.querySelector('#vista [data-t=motor-calidad] b').textContent`)).match(/\d+/)[0]);
  falla(despues > antes, 'la calidad no subió: ' + antes + ' → ' + despues);
  // Otra vez la misma opción la quita; una estatura imposible no se guarda
  await tocarTexto('Hombre');
  falla(!(await p.estado()).config.deportista.sexo, 'tocar otra vez no quitó el sexo');
  await escribirCampo('Estatura (cm)', '17');
  falla((await p.estado()).dieta.config.estatura === 176, 'guardó una estatura imposible');
  await p.foto('contexto-perfil-pc');
  await paso('perfil');

  // 🚦 Estrés, dolor y ganas antes de entrenar
  await abrirGym(DIA);
  falla(await p.cuantos('#vista [data-t=antes-mas]') === 1, 'no está ＋ Estrés, dolor muscular y ganas');
  await p.tocar('#vista [data-t=antes-mas]');
  await a.dormir(300);
  await p.tocar('#vista [aria-label="Dolor muscular"] [role=button]:nth-of-type(3)');
  await a.dormir(500);
  const l = (((await p.estado()).dias || {})[iso()] || {}).listo || {};
  falla(l.dolor === 3, 'no guardó el dolor: ' + JSON.stringify(l));
  falla((await p.ev(`document.querySelector('#vista [data-t=lectura]')?.textContent || ''`)).includes('Hoy suave'), 'con mucho dolor no dice hoy suave');
  await p.tocar('#vista [aria-label=Estrés] [role=button]:nth-of-type(3)');
  await p.tocar('#vista [aria-label=Ganas] [role=button]:nth-of-type(1)');
  await a.dormir(400);
  falla((await a.texto()).includes('Pocas ganas'), 'no sale el consejo de pocas ganas');
  await paso('antes de entrenar');

  // Celular
  await p.celular();
  await a.dormir(400);
  falla(await p.sinDesborde(), 'antes de entrenar se desborda en el celular');
  await p.foto('contexto-antes-cel');
  await p.ir('progreso');
  await a.esperar('#vista [data-t=motor]');
  await a.dormir(400);
  falla(await p.sinDesborde(), 'Progreso se desborda en el celular');
  await p.foto('contexto-progreso-cel');
  await p.computador();
  falla(sem > 0, 'sin semana');
  console.log('✓ Contexto');
};
