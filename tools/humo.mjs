// Prueba de humo de las pantallas: abre cada sección en computador y en celular y falla si alguna queda vacía,
// se sale de la pantalla hacia los lados o deja errores en la consola. No reemplaza probar a mano lo que se cambió.
//   npm run humo · en partes, a la vez: TAMANOS=computador npm run humo (o celular, o «celular chico»)
const SECCIONES = ['hoy', 'calendario', 'progreso', 'energia', 'manana', 'metas', 'estudiar', 'libros', 'dieta', 'suplementos', 'finanzas', 'compras', 'recordatorios', 'adulto', 'lugares', 'gym', 'clientes', 'entrenador', 'sesiones', 'editar', 'ajustes', 'guia', 'hojas'];
// Solo las ve el admin (📄 Hojas de vida): se revisan con ese rol y después se quita
const DE_ADMIN = ['hojas'];
// Pestañas dentro de una sección (se abren con su botón)
const PESTANAS = {
  finanzas: ['fin-pestana', ['registrar', 'calcular', 'mes', 'viene', 'analizar', 'asesor', 'resumen', 'presupuesto', 'fijos', 'ahorro', 'deudas', 'prestamos', 'esperas', 'planb']],
  dieta: ['dieta-pestana', ['planes', 'peso', 'alimentos', 'equivalencias', 'corte', 'antojos', 'hoy']],
  editar: ['ed-pestana', ['rutina', 'habitos', 'sesiones', 'pantallas']],
};
// Además del celular normal (390), uno chico (320: iPhone SE y Android pequeños), donde se aplastan las filas con botones
const SOLO = (process.env.TAMANOS || '').split(',').filter(Boolean);
const PANTALLAS = (p) => [['computador', p.computador, null], ['celular', p.celular, 390], ['celular chico', () => p.pantalla(320, 640, true), 320]].filter(([t]) => !SOLO.length || SOLO.includes(t));

export default async (p) => {
  const fallas = [];
  const revisar = async (donde, nombre) => {
    // Las pantallas de React se descargan al abrirlas: la primera vez el servidor de pruebas tarda más; se espera hasta 4 s
    let largo = 0;
    for (let i = 0; i < 20 && largo < 20; i++) { largo = await p.ev(`document.getElementById('vista').innerText.trim().length`); if (largo < 20) await p.dormir(200); }
    if (largo < 20) fallas.push(donde + ' · ' + nombre + ': pantalla vacía');
    if (!(await p.sinDesborde())) fallas.push(donde + ' · ' + nombre + ': se sale de la pantalla hacia los lados');
    // En el celular, si algo no cabe el navegador agranda la página (innerWidth pasa de 390) en vez de desbordar: sinDesborde no lo ve
    if (ancho && (await p.ev('innerWidth')) !== ancho) fallas.push(donde + ' · ' + nombre + ': la página quedó más ancha que el celular (' + (await p.ev('innerWidth')) + ' px)');
    // Un botón o enlace aplastado (menos de 30 px de ancho y más de 60 de alto, con texto): el texto queda letra por letra
    if (ancho) { const aplastados = await p.ev(`[...document.querySelectorAll('#vista button, #vista a[href]')].filter((b) => { const r = b.getBoundingClientRect(); return r.width > 0 && r.width < 30 && r.height > 60 && b.innerText.trim().length > 3; }).map((b) => b.innerText.trim().slice(0, 30))`);
      if (aplastados.length) fallas.push(donde + ' · ' + nombre + ': botones aplastados (' + aplastados.slice(0, 3).join(' | ') + ')'); }
  };
  let ancho = null;
  for (const [donde, poner, a] of PANTALLAS(p)) {
    ancho = a;
    await poner();
    for (const s of SECCIONES) {
      if (DE_ADMIN.includes(s)) await p.ev(`window.rutinaPrueba.permisos({ rol: 'admin', reglas: [] })`);
      await p.ir(s);
      const en = await p.ev('location.hash.slice(1)');
      if (en !== s) fallas.push(donde + ' · ' + s + ': no abrió (quedó en "' + en + '")');
      await revisar(donde, s);
      if (DE_ADMIN.includes(s)) await p.ev(`window.rutinaPrueba.permisos(null)`);
      if (PESTANAS[s]) for (const t of PESTANAS[s][1]) {
        await p.ev(`document.querySelector('[data-accion=${PESTANAS[s][0]}][data-p=${t}]').click()`);
        await p.dormir(250);
        await revisar(donde, s + '/' + t);
        // Plan B tiene un segundo módulo (liderazgo)
        if (t === 'planb') { await p.ev(`document.querySelector('[data-accion=pb-modulo][data-v=lider]').click()`); await p.dormir(250); await revisar(donde, 'finanzas/planb/liderazgo'); await p.ev(`document.querySelector('[data-accion=pb-modulo][data-v=desempleo]').click()`); }
      }
    }
    // Gym por dentro: un día de entreno (con una serie anotada y el historial abierto) y las pestañas
    await p.ir('gym');
    await p.tocar('#vista [data-accion=ir-dia]');
    await p.dormir(700);
    // «＋ Serie» no guarda sin «Te quedaban» (salvo segundos). El chip va antes: al tocarlo la pantalla se vuelve a dibujar.
    // Si con esta serie el ejercicio se acaba, la app pasa al siguiente y ya no se ven los chips de «Te quedaban»:
    // la prueba mira si las reps guardadas de esa fila crecieron.
    const idSerie = await p.ev(`document.querySelector('[data-actual] [data-serie]')?.dataset.serie || ''`);
    const repsGuardadas = async () => p.ev(`(()=>{const id=${JSON.stringify(idSerie)};const k=Object.keys(localStorage).find(k=>/^rutina_v1(:[^:]+)?$/.test(k)&&!/:(antes|base)$/.test(k));const sem=(k?JSON.parse(localStorage[k]):{}).semanas||{};return Object.keys(sem).map(n=>(sem[n][id]||{}).reps||'').join('|')})()`);
    const antes = await repsGuardadas();
    await p.ev(`(()=>{const b=[...document.querySelectorAll('[data-actual] [data-rir-antes] button,[data-actual] [data-rir-antes] [role=button]')].find(x=>x.textContent.trim()==='2');if(b)b.click()})()`);
    await p.ev(`(()=>{const c=document.querySelector('[data-actual] [data-serie]');c.focus({preventScroll:true});c.value='8'})()`);
    await p.tocar('[data-actual] [data-accion=serie]');
    await p.dormir(500);
    if ((await repsGuardadas()) === antes) fallas.push(donde + ' · gym: la serie no quedó anotada');
    await revisar(donde, 'gym (día)');
    for (const dia of ['resumen', 'plan12', 'casa']) {
      await p.tocar('[data-accion=ir-dia][data-dia=' + dia + ']');
      await p.dormir(500);
      await revisar(donde, 'gym (' + dia + ')');
    }
  }
  if (fallas.length) throw new Error(fallas.length + ' falla(s):\n  ' + fallas.join('\n  '));
  console.log('✓ ' + SECCIONES.length + ' secciones y 4 vistas del Gym, en computador, celular (390) y celular chico (320)');
};
