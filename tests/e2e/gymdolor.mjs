// Recorrido de 🛡️ Gym → Dolor y plan de cuidado: con una molestia de codo sale 🔍 por qué te duele, el plan de 2 semanas
// se empieza con «Las dos», baja la meta (12-15 reps), se anota cómo amaneció (0-10) y se termina. En PC y celular.
//   node .claude/skills/probar-rutina/scripts/probar.mjs tests/e2e/gymdolor.mjs <carpeta de capturas>
import { ayudas } from './ayudas.mjs';
import { sembrar } from './gym.mjs';

export default async (p) => {
  const a = ayudas(p, 'Gym dolor'), { paso, falla, tocarTexto } = a;
  const abrirGym = async (dia) => { await p.ir('gym'); await a.esperar('#vista h1'); await a.dormir(400); if (dia) { await tocarTexto(dia); await a.dormir(700); } };
  await sembrar(p, a, abrirGym);
  const HOY = `(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')})()`;

  // ---------- Una molestia de codo en el predicador ----------
  await p.ev(`(()=>{const k=Object.keys(localStorage).find(k=>k.startsWith('rutina_v1')),s=JSON.parse(localStorage[k]),f=${HOY},d=(s.dias[f] ??= {});
    d.molestias={Predicador:1};d.molestiaZona={Predicador:'codo'};localStorage[k]=JSON.stringify(s)})()`);
  await p.recargar();
  await abrirGym('Lun · Empuje + Bíceps');
  falla(await p.cuantos('[data-t=dolor-codo]') === 1, 'con molestia de codo no salió la tarjeta del codo');
  falla(await p.cuantos('[data-t=dolor-causas] li') >= 1, 'no dice por qué te duele');
  falla((await a.texto()).includes('Te duele sobre todo tirando'), 'con la molestia en el predicador debería decir que es tirando');
  await paso('dolor');

  // ---------- Empezar el plan ----------
  await p.tocar('[data-t=dolor-empezar-ambos]');
  await a.dormir(400);
  const plan = (await p.estado()).cuidadoPlan;
  falla(plan && plan.codo && plan.codo.patron === 'ambos', 'no guardó el plan: ' + JSON.stringify(plan));
  falla(await p.cuantos('[data-t=dolor-plan-codo]') === 1, 'no se ve el plan activo');
  falla((await a.texto()).includes('× 12-15'), 'la meta del plan (12-15 reps) no salió en los ejercicios');
  falla((await a.texto()).includes('Plan del codo: 25 % menos'), 'no dice por qué bajó la meta');
  falla(await p.cuantos('[data-t=dolor-cambios]') === 1, 'no sugiere cambiar el predicador');

  // ---------- Cómo amaneció ----------
  await p.tocar('[data-t=dolor-manana] [aria-label="Dolor 3 de 10"]');
  await a.dormir(300);
  const est = await p.estado(), f = await p.ev(HOY);
  falla(((est.dias[f] || {}).dolorManana || {}).codo === 3, 'no guardó cómo amaneció');
  falla((await p.leer('[data-t=dolor-decision]')).includes('Sigue con el plan'), 'la decisión no se actualizó: ' + (await p.leer('[data-t=dolor-decision]')));
  await paso('plan');
  await p.celular();
  await abrirGym('Lun · Empuje + Bíceps');
  await p.ev(`document.querySelector('[data-t=dolor-plan-codo]').scrollIntoView()`);
  await a.dormir(300);
  await p.foto('gymdolor-cel');
  await p.pantalla(320, 700, true);
  await a.dormir(300);
  await p.ev(`document.querySelector('[data-t=dolor-terminar]').scrollIntoView({block:'center'})`);
  await a.dormir(300);
  await p.foto('gymdolor-320');
  await p.computador();

  // ---------- Terminar ----------
  await abrirGym('Lun · Empuje + Bíceps');
  await p.tocar('[data-t=dolor-terminar]');
  await a.dormir(400);
  falla(!(await p.estado()).cuidadoPlan, 'terminar no quitó el plan');
  falla(!(await a.texto()).includes('× 12-15'), 'sin plan la meta debería volver a la de siempre');
  await paso('terminar');

  // ---------- ⚖️ Veredicto en cada ejercicio (con historial sembrado) ----------
  falla(await p.cuantos('[data-t=decision]') >= 1, 'no salió la decisión (sube/suma reps/mantén/baja) en los ejercicios');

  // ---------- 🦵 Vuelta suave de la rodilla ----------
  await abrirGym('Mié · Pierna A');
  const visible = (sel) => p.ev(`(()=>{const x=document.querySelector('${sel}');if(!x)return false;const r=x.getBoundingClientRect();return r.height>0&&getComputedStyle(x).visibility!=='hidden'})()`);
  if (!(await visible('[data-t=dolor-y-plan]'))) { await tocarTexto('🛡️ Dolor y plan de cuidado'); await a.dormir(400); }
  { await tocarTexto((await a.texto()).includes('Me duele otra') ? 'Me duele otra' : '🤕 ¿Te duele algo? Empieza por ahí'); await a.dormir(400); }
  await p.tocar('[data-t=dolor-vuelta-rodilla]');
  await a.dormir(500);
  const r = ((await p.estado()).cuidadoPlan || {}).rodilla;
  falla(r && r.vuelta === true && r.hasta === null, 'no guardó la vuelta suave: ' + JSON.stringify(r));
  falla((await a.texto()).includes('Vuelta suave de la rodilla · semana'), 'no se ve la vuelta suave');
  if (await p.cuantos('[data-t=foco]')) { await tocarTexto('☰ Ver todo'); await a.dormir(400); }
  if (!(await a.texto()).includes('🦵 Vuelta suave de la rodilla:')) { await tocarTexto('Patrón de sentadilla', 'button, [role=button]', false); await a.dormir(500); }
  falla((await a.texto()).includes('🦵 Vuelta suave de la rodilla:'), 'la meta de pierna no pasa por la vuelta suave: ' + (await p.ev(`[...document.querySelectorAll('section')].map(x=>x.innerText.slice(0,160)).filter(t=>t.includes('Hoy:')).join(' | ')`)) + ' · día: ' + (await p.ev(`document.querySelector('#vista h1, #vista h2')?.innerText`)));
  await paso('vuelta');

  // ---------- 🧘 Movilidad: elegir la rutina de cadera y lumbar y marcarla ----------
  await p.ev(`document.querySelector('[data-t=movilidad]')?.scrollIntoView({block:'center'})`);
  if (!(await visible('[data-t=movilidad]'))) { await tocarTexto('🔥 Calentamiento'); await a.dormir(400); }
  falla(await p.cuantos('[data-t=movilidad]') === 1, 'no salió 🧘 Movilidad en el calentamiento');
  await tocarTexto('Cambiar mi lista');
  await a.dormir(300);
  await p.tocar('[data-t=movi-rutina-cadera-lumbar]');
  await a.dormir(300);
  falla(((await p.estado()).config.movilidad || {}).lista?.length === 7, 'no guardó la lista de cadera y lumbar');
  await p.tocar('[data-t=movi-todo]');
  await a.dormir(300);
  const hoyM = ((await p.estado()).dias[await p.ev(HOY)] || {}).movilidad || [];
  falla(hoyM.length === 7, '«Hice todo» no marcó los 7: ' + JSON.stringify(hoyM));
  falla((await p.leer('[data-t=movilidad]')).includes('7/7'), 'el contador no dice 7/7');
  await paso('movilidad');
  await p.celular();
  await abrirGym('Mié · Pierna A');
  await p.ev(`document.querySelector('[data-t=movilidad]')?.scrollIntoView()`);
  await a.dormir(300);
  await p.foto('gymdolor-movilidad-cel');
  await p.pantalla(320, 700, true);
  await a.dormir(300);
  await p.ev(`document.querySelector('[data-t=dolor-plan-rodilla]')?.scrollIntoView()`);
  await a.dormir(300);
  await p.foto('gymdolor-vuelta-320');
  await p.computador();
  console.log('✓ Gym dolor');
};
