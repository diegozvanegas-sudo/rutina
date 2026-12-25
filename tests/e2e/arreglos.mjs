// Arreglos de la auditoría que solo se ven en pantalla: doble toque al cobrar y Deshacer, aviso de plan nuevo en Gym,
// el día escrito en ＋ Anotar, un solo descanso en Entrenando, ＋ Nuevo recordatorio en PC y el candado de primero en el celular
//   node .claude/skills/probar-rutina/scripts/probar.mjs tests/e2e/arreglos.mjs <carpeta de capturas>
import { ayudas } from './ayudas.mjs';

export default async (p) => {
  const a = ayudas(p, 'Arreglos'), { falla, tocarTexto } = a;
  // Lo guardado de verdad (con import() se puede leer otra copia del módulo si el servidor recargó algo)
  const leer = (codigo) => p.ev(`(()=>{const k=Object.keys(localStorage).find((x)=>/^rutina_v1(:[^:]+)?$/.test(x));const s=JSON.parse(localStorage.getItem(k));return JSON.stringify(${codigo})})()`).then(JSON.parse);
  const admin = () => p.ev(`window.rutinaPrueba.permisos({rol:'admin',reglas:[]})`);
  await p.ev(`(async()=>{window.rutinaPrueba.ejemplo();const E=await import('/src/estado.js');const s=E.e();
    s.clientes=[{id:'c1',nombre:'Ana de prueba',objetivo:'bajar',rutina:[],dieta:{planes:{}},checkins:[],valoraciones:[],cobro:{precio:150000,cada:'mes',inicio:'2026-01-10',pagos:[]}}];
    s.miEntrenador={lista:[{id:'x1',entrenador:'Entrenador de prueba',plan:{rutina:[],dieta:{planes:{}}},plan_version:'1'}],aplicado:{},checkins:[]};E.guardar()})()`);
  await p.pantalla(390, 844, true); await p.recargar(); await admin();

  // 💳 Dos toques seguidos: un pago. Deshacer quita el pago y su ingreso
  const pagos = () => leer(`[s.clientes[0].cobro.pagos.length, s.finanzas.movimientos.filter((m)=>m.nota==='Asesoría Ana de prueba').length]`);
  await p.ir('clientes/c1:cobro'); await a.esperar('[data-accion=cl-pagar]');
  falla(await p.cuantos('[data-t=recordar-pago]') === 1, 'con el pago vencido falta «Recordarle el pago»');
  await p.ev(`(async()=>{const b=()=>document.querySelector('[data-accion=cl-pagar]');b().click();await new Promise(r=>setTimeout(r,150));b().click()})()`);
  await a.dormir(300);
  falla(String(await pagos()) === '1,1', 'dos toques dejaron ' + await pagos());
  await tocarTexto('Deshacer');
  for (let i = 0; i < 20 && String(await pagos()) !== '0,0'; i++) await a.dormir(150);
  falla(String(await pagos()) === '0,0', 'Deshacer dejó ' + await pagos());

  // 📬 El cliente ve en Gym el plan nuevo
  await p.ir('gym'); await a.esperar('[data-t=plan-nuevo]');
  falla(await p.sinDesborde(), 'el aviso del plan nuevo se sale en el celular');
  // ⋯ de la semana: no queda montado sobre la lista, y abre una semana nueva que se puede quitar
  const montado = await p.ev(`(()=>{const s=document.querySelector('[aria-label=Semana]').closest('.MuiInputBase-root').getBoundingClientRect(),b=document.querySelector('[data-t=semana-mas]').getBoundingClientRect();return b.top<s.bottom&&b.right>s.left})()`);
  falla(!montado, '⋯ queda montado sobre la lista de semanas');
  const semana = () => p.ev(`import('/src/estado.js').then((E)=>E.semanaActual())`), sem0 = await semana();
  await p.tocar('[data-t=semana-mas]'); await a.dormir(400);
  falla(await p.cuantos('[data-t=descarga-activar]') === 1, 'en ⋯ falta la descarga');
  await p.foto('arreglos-semana-mas');
  await p.tocar('[data-t=semana-nueva]'); await a.dormir(500);
  falla(await semana() === sem0 + 1, 'no abrió la semana nueva');
  await p.tocar('[data-t=semana-mas]'); await a.dormir(400);
  await p.tocar('[data-t=semana-quitar]'); await a.dormir(500);
  falla(await semana() === sem0, 'no quitó la semana nueva');

  // ⏳ Entrenando: con el descanso grande a la vista, el flotante no sale; al bajar vuelve
  const dia = await leer(`s.rutina.find((d)=>d.id!=='core').id`);
  await p.ev(`(async()=>{const E=await import('/src/estado.js');(E.dia()).entreno={dia:'${dia}',inicio:Date.now()};E.guardar();const T=await import('/src/temporizador.js');T.iniciar('descanso',90,'Prueba')})()`);
  await p.ev(`document.querySelector('[data-accion=ir-dia][data-dia="${dia}"]').click()`);
  await a.esperar('[data-t=foco-descanso]'); await p.ev('window.scrollTo(0,0)'); await a.dormir(500);
  const flotante = () => p.ev(`document.getElementById('flotante').checkVisibility()`);
  falla(!(await flotante()), 'el descanso sale dos veces');
  await p.foto('arreglos-descanso');
  await p.ev('window.scrollTo(0,document.body.scrollHeight)'); await a.dormir(500);
  falla(await flotante(), 'al bajar no sale el descanso flotante');
  await p.ev(`document.querySelector('[data-accion=t-parar]').click()`);

  // 📅 El día escrito
  await p.ir('hoy'); await a.dormir(400);
  await p.ev(`document.querySelector('[data-t=anotar], .boton-notas, [aria-label*="Anotar"]').click()`); await a.esperar('#anotar-rec-texto'); await a.dormir(600); // la hoja sube despacio
  await a.escribir('#anotar-rec-texto', 'llamar al banco pasado mañana'); await a.dormir(200);
  await p.tocar('[data-t=anotar-rec-dicho]'); await a.dormir(300);
  const rec = await leer(`s.recordatorios.lista.at(-1)`);
  falla(/^llamar al banco$/i.test(rec.nombre) && /^\d{4}-\d\d-\d\d$/.test(rec.fecha || ''), 'no guardó el día escrito: ' + JSON.stringify(rec));

  // ＋ Nuevo recordatorio en PC: el nombre de cada idea tiene ancho para leerse
  await p.computador(); await p.ir('recordatorios'); await a.dormir(400);
  await tocarTexto('＋ Nuevo'); await a.esperar('[data-t=rec-panel-nuevo] section b'); await a.dormir(400);
  const ancho = await p.ev(`Math.min(...[...document.querySelectorAll('[data-t=rec-panel-nuevo] section b')].map(x=>x.getBoundingClientRect().width))`);
  falla(ancho > 200, 'los nombres de ＋ Nuevo quedan en ' + ancho + ' px');
  await p.foto('arreglos-nuevo-pc');

  // 🔒 Con el candado, en un celular chico «Desbloquear» se ve sin bajar
  await p.pantalla(320, 640, true);
  await p.ev(`window.rutinaPrueba.sesion({modo:'bloqueada'})`); await a.esperar('[data-accion=huella-abrir]'); await a.dormir(300);
  falla(await p.ev(`(()=>{const r=document.querySelector('[data-accion=huella-abrir]').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight})()`), 'hay que bajar para desbloquear');
  await p.foto('arreglos-candado');
  console.log('✓ Arreglos');
};
