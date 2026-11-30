// Recorrido de 📄 Hojas de vida (solo el admin) con clics reales: crear una, llenar datos, agregar una empresa con
// frases de ejemplo, importar un .json (datos inventados), cambiar entre 🎨 Diseño y 📄 Portales, el aviso de «no cabe»
// al agregar viñetas de más, sacar el PDF (Chrome imprime la página como lo haría «Guardar como PDF») y contar sus
// páginas, exportar, duplicar y borrar; en el celular, sin desborde; y que otro rol no la vea.
//   node .claude/skills/probar-rutina/scripts/probar.mjs tests/e2e/hojas.mjs <carpeta de capturas>
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ayudas } from './ayudas.mjs';

// Una hoja inventada (nada de datos reales en el repositorio), con un ascenso en la misma empresa
const PRUEBA = {
  tipo: 'rutina-hoja-de-vida', version: 1,
  hoja: {
    nombre: 'Prueba importada',
    datos: { nombre: 'Laura Ríos', apellidos: 'Castaño', ciudad: 'Bogotá', telefono: '300 111 2233', correo: 'laura@prueba.co' },
    titulo: 'Auxiliar administrativa', perfil: 'Auxiliar con experiencia en archivo & atención al cliente <sin cifras inventadas>.',
    experiencia: [
      { empresa: 'Empresa Uno', ciudad: 'Bogotá', cargos: [{ cargo: 'Auxiliar', desde: '2024-02', hasta: '', vinetas: ['Archivo de documentos.', 'Atención a clientes.'] }] },
      { empresa: 'Centro Dos', ciudad: 'Bogotá', nota: 'Ascenso', cargos: [
        { cargo: 'Supervisora', desde: '2023-01', hasta: '2024-01', duracion: true, vinetas: ['Equipo de asesores.'] },
        { cargo: 'Agente', desde: '2022-01', hasta: '2022-12', vinetas: ['Ventas por teléfono.'] }] },
    ],
    formacion: [{ titulo: 'Técnico', lugar: 'Instituto', fecha: '2021' }],
    herramientas: [{ nombre: 'Excel', nivel: 70 }], competencias: ['Orden', 'Comunicación'], idiomas: [{ nombre: 'Español', nivel: 'Nativo', pct: 100 }],
    fortalezas: ['Archivo', 'Atención'],
    referencias: [{ tipo: 'personal', nombre: 'Persona Dos', detalle: 'Operario', telefono: '1' }, { tipo: 'laboral', nombre: 'Persona Uno', detalle: 'Jefe · Empresa Uno', telefono: '2' }],
  },
};

export default async (p) => {
  const a = ayudas(p, 'Hojas de vida'), { paso, falla } = a;
  const hojas = async () => Object.values(((await p.estado()) || {}).hojasVida || {});
  const vista = () => p.ev(`(()=>{const f=document.querySelector('[data-t=hv-vista]');return f&&f.contentDocument?f.contentDocument.body.innerText:''})()`);
  const esperarQue = async (f, msg, max = 8000) => { const t0 = Date.now(); while (!(await f()) && Date.now() - t0 < max) await a.dormir(150); falla(await f(), msg); };
  await p.computador();
  await p.ev(`window.rutinaPrueba.permisos({ rol: 'admin', reglas: [] })`);
  await p.ir('hojas');
  await a.esperar('#vista [data-t=hv-lista]');
  falla(await p.cuantos('#vista [data-t=vacio]') === 1, 'sin hojas no sale el vacío con qué hacer');
  await paso('vacia');

  // Nueva: el nombre se guarda al salir del campo
  await p.tocar('#vista [data-t=hv-nueva]');
  await a.esperar('#vista [data-t=hv-hoja]');
  await a.escribir('#hv-nombre', 'Ana Prueba');
  await a.salir();
  falla((await hojas()).some((h) => h.datos.nombre === 'Ana Prueba'), 'no guardó el nombre');
  await esperarQue(async () => (await vista()).includes('Ana Prueba'), 'la vista en vivo no muestra el nombre');

  // Experiencia: una empresa, su cargo y una frase de ejemplo
  await p.tocar('#vista [data-plegable*="Experiencia"] [data-t=plegar]');
  await p.tocar('#vista [data-t=hv-empresa-mas]');
  await a.escribirCampo('Empresa', 'Oficina Central');
  await a.escribirCampo('Cargo', 'Auxiliar administrativa');
  await p.tocar('#vista [data-t=hv-frases-cargo]');
  await a.esperar('[data-t=hv-frases] [data-t=hv-frase]');
  await p.tocar('[data-t=hv-frases] [data-t=hv-frase]');
  await a.tocarTexto('Listo');
  const exp = (await hojas()).find((h) => h.datos.nombre === 'Ana Prueba').experiencia[0];
  falla(exp.empresa === 'Oficina Central' && exp.cargos[0].cargo === 'Auxiliar administrativa', 'no guardó la empresa y el cargo: ' + JSON.stringify(exp));
  falla(exp.cargos[0].vinetas.length === 1 && exp.cargos[0].vinetas[0].t.length > 10, 'la frase no entró como viñeta');
  await paso('nueva');
  await p.foto('hojas-nueva-pc');

  // Volver a la lista e importar un .json por el mismo campo de archivo
  await p.tocar('#vista [data-t=hv-volver]');
  await a.esperar('#vista [data-t=hv-fila]');
  await p.ev(`(()=>{const i=document.querySelector('#vista [data-t=hv-archivo]'),d=new DataTransfer();d.items.add(new File([${JSON.stringify(JSON.stringify(PRUEBA))}],'prueba.json',{type:'application/json'}));i.files=d.files;i.dispatchEvent(new Event('change',{bubbles:true}))})()`);
  await a.esperar('#vista [data-t=hv-hoja]');
  falla((await hojas()).length === 2, 'no importó la hoja');
  await esperarQue(async () => (await vista()).includes('Laura Ríos'), 'la vista no muestra la hoja importada');
  const d = await vista();
  falla(d.includes('archivo & atención al cliente <sin cifras inventadas>'), 'el texto con < y & no se ve tal cual');
  falla(d.indexOf('Persona Uno') < d.indexOf('Persona Dos'), 'la referencia laboral no va primero');
  falla(/Supervisora\s*Ene 2023 – Ene 2024 · 1 año/.test(d), 'no muestra el ascenso con su duración');
  await a.esperar('#vista [data-t=hv-cabe]');

  // 📄 Portales: una columna, sin foto, cada cargo aparte
  await p.tocar('#vista [data-t=hv-formato][data-f=portales]');
  await esperarQue(async () => /PERFIL PROFESIONAL|Perfil profesional/.test(await vista()), 'no cambió a portales');
  falla(await p.ev(`document.querySelector('[data-t=hv-vista]').contentDocument.querySelectorAll('img,table,aside').length`) === 0, 'portales trae foto, tablas o columnas');
  falla((await vista()).includes('LAURA RÍOS CASTAÑO'), 'portales no pone el nombre completo en mayúsculas');
  await a.esperar('#vista [data-t=hv-cabe]');
  await paso('portales');

  // El PDF: la página queda solo con la hoja y Chrome la imprime (A4, con fondos) → una página
  const pdf = async (nombre) => {
    await p.ev(`window.__impreso=0; window.print=()=>{window.__impreso++}`);
    await p.tocar('#vista [data-t=hv-pdf]');
    await esperarQue(() => p.ev('window.__impreso > 0'), 'no abrió Imprimir');
    falla(await p.ev(`document.title`) === 'Laura Ríos - Hoja de vida (' + nombre + ')', 'el nombre del archivo (título) no es el esperado: ' + await p.ev('document.title'));
    const r = await p.cdp('Page.printToPDF', { preferCSSPageSize: true, printBackground: true, displayHeaderFooter: false });
    const bytes = Buffer.from(r.data, 'base64'), paginas = (bytes.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
    const ruta = join(tmpdir(), 'hojas-' + nombre.replace(/\s+/g, '-') + '.pdf');
    writeFileSync(ruta, bytes);
    console.log('📄', ruta, paginas + ' página(s)');
    await p.ev(`window.dispatchEvent(new Event('afterprint'))`);
    falla(!(await p.cuantos('#hv-imprimir')) && await p.ev(`document.title`) !== 'Laura Ríos - Hoja de vida (' + nombre + ')', 'no dejó la página como estaba después de imprimir');
    return paginas;
  };
  falla(await pdf('portales ATS') === 1, 'el PDF de portales no salió en una página');
  await p.tocar('#vista [data-t=hv-formato][data-f=diseno]');
  await esperarQue(async () => (await vista()).includes('Experiencia laboral') || (await vista()).includes('EXPERIENCIA LABORAL'), 'no volvió al diseño');
  falla(await pdf('diseño') === 1, 'el PDF de diseño no salió en una página');

  // Viñetas de más: avisa qué sección no cabe (y no lo corta sin decir)
  await p.ev(`(async()=>{const E=await import('/src/estado.js');const h=Object.values(E.e().hojasVida).find(x=>x.datos.nombre==='Laura Ríos');for(let i=0;i<30;i++)h.experiencia[0].cargos[0].vinetas.push({id:'x'+i,t:'Viñeta de más número '+i+' para llenar la hoja hasta que no quepa en una página.',en:'ambas'});E.guardar()})()`);
  await a.esperar('#vista [data-t=hv-aviso][data-grave="1"]');
  const aviso = await p.leer('#vista [data-t=hv-aviso][data-grave="1"]');
  falla(/columna derecha se pasa \d+[,\d]* mm y se cortaría desde «(Experiencia laboral|Formación|Fortalezas para el cargo)»/.test(aviso), 'el aviso no dice qué se pasa y por cuánto: ' + aviso);
  await paso('no-cabe');
  await p.foto('hojas-no-cabe-pc');
  // A una columna cabe más: para portales hacen falta más viñetas
  await p.ev(`(async()=>{const E=await import('/src/estado.js');const h=Object.values(E.e().hojasVida).find(x=>x.datos.nombre==='Laura Ríos');for(let i=30;i<60;i++)h.experiencia[0].cargos[0].vinetas.push({id:'x'+i,t:'Viñeta de más número '+i+' para llenar la hoja hasta que no quepa en una página.',en:'ambas'});E.guardar()})()`);
  await p.tocar('#vista [data-t=hv-formato][data-f=portales]');
  await a.esperar('#vista [data-t=hv-aviso][data-grave="1"]');
  falla(/segunda hoja/.test(await p.leer('#vista [data-t=hv-aviso][data-grave="1"]')), 'portales no avisa que pasa a otra hoja');
  await p.tocar('#vista [data-t=hv-formato][data-f=diseno]');

  // Exportar, duplicar y borrar (con confirmación)
  await p.tocar('#vista [data-t=hv-mas]');
  await p.tocar('[data-t=hv-exportar]');
  falla(/Respaldo descargado/.test(await a.aviso()), 'no exportó');
  await p.tocar('#vista [data-t=hv-mas]');
  await p.tocar('[data-t=hv-duplicar]');
  await esperarQue(async () => (await hojas()).length === 3, 'no duplicó');
  await esperarQue(async () => /\(copia\)/.test(await p.leer('#vista [data-t=hv-hoja]') || ''), 'no abrió la copia');
  await p.tocar('#vista [data-t=hv-mas]');
  await p.tocar('[data-t=hv-borrar]');
  await a.esperar('#vista [data-t=hv-lista]');
  falla((await hojas()).length === 2, 'no borró la copia');

  // 📱 Celular: la lista y la hoja sin desborde; «Ver la hoja» muestra la vista a escala
  await p.celular();
  await p.ir('hojas');
  await a.esperar('#vista [data-t=hv-fila]');
  falla(await p.sinDesborde(), 'la lista se sale en el celular');
  await p.foto('hojas-lista-cel');
  await p.tocar('#vista [data-t=hv-fila] [data-t=hv-abrir]');
  await a.esperar('#vista [data-t=hv-hoja]');
  falla(await p.sinDesborde(), 'la hoja se sale en el celular (editar)');
  await p.foto('hojas-editar-cel');
  await p.tocar('#vista [data-t=hv-modo][data-m=ver]');
  await a.esperar('#vista [data-t=hv-vista]');
  falla(await p.sinDesborde(), 'la vista se sale en el celular');
  await a.dormir(800);
  await p.foto('hojas-ver-cel');
  await p.tocar('#vista [data-t=hv-modo][data-m=editar]');
  await p.pantalla(320, 700, true);
  falla(await p.sinDesborde(), 'la hoja se sale a 320 px');
  await p.foto('hojas-editar-320');
  await p.computador();

  // Otro rol no la ve ni por enlace
  await p.ev(`window.rutinaPrueba.permisos({ rol: 'entrenador', reglas: [] })`);
  await p.ir('hojas');
  falla(!(await p.cuantos('#vista [data-t=hv-lista], #vista [data-t=hv-hoja]')), 'un entrenador abrió Hojas de vida');
  await p.ev(`window.rutinaPrueba.permisos(null)`);
  // Las hojas de prueba no quedan para las pruebas que siguen
  await p.ev(`(async()=>{const E=await import('/src/estado.js');delete E.e().hojasVida;E.guardar()})()`);
  await p.ir('hoy');
};
