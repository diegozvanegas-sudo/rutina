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
  console.log('✓ Gym dolor');
};
